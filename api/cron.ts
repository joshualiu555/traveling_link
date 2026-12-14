import type { VercelRequest, VercelResponse } from "@vercel/node";
import { timingSafeEqual } from "node:crypto";
import { createClerkClient } from "@clerk/backend";
import { del } from "@vercel/blob";
import { prisma } from "./_lib/db.js";
import { isEnded } from "./_lib/journey.js";
import { sendResultsEmail } from "./_lib/email.js";

// Daily job, run by Vercel Cron (see vercel.json):
//   1. Email everyone in an ended journey a link to see where it traveled. Sending is tracked
//      per contribution, so anyone not reached today (daily cap, failed send) is retried tomorrow.
//   2. Delete ended journeys nobody joined, a few days after they ended.

// Resend's free plan allows 100 emails a day; keep some room for anything else
const MAX_EMAILS_PER_RUN = 90;
// How long a journey nobody joined is kept after it ends, so its creator can still see it
const WASTED_GRACE_DAYS = 3;
// Stay under Resend's per-second rate limit
const SEND_GAP_MS = 600;

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function authorized(req: VercelRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const given = Buffer.from(String(req.headers.authorization ?? ""));
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!authorized(req)) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const siteUrl = (process.env.SITE_URL ?? "").replace(/\/+$/, "");
  if (!siteUrl) {
    return res.status(500).json({ error: "SITE_URL is not set" });
  }

  // Journeys that may have ended and haven't had their results sent
  const now = new Date();
  const candidates = await prisma.journey.findMany({
    where: {
      resultsSentAt: null,
      OR: [{ endsAt: { lt: now } }, { maxHops: { not: null } }],
    },
    select: {
      id: true,
      prompt: true,
      endsAt: true,
      maxHops: true,
      _count: { select: { contributions: true } },
    },
    orderBy: { endsAt: "asc" },
  });
  const ended = candidates.filter((j) => isEnded(j, j._count.contributions));

  const contributions = await prisma.contribution.findMany({
    where: { journeyId: { in: ended.map((j) => j.id) } },
    select: {
      id: true,
      journeyId: true,
      token: true,
      userId: true,
      parentId: true,
      removed: true,
      photoUrl: true,
      resultsEmailedAt: true,
    },
    orderBy: { createdAt: "asc" },
  });
  const byJourney = new Map<string, typeof contributions>();
  for (const c of contributions) {
    const list = byJourney.get(c.journeyId) ?? [];
    list.push(c);
    byJourney.set(c.journeyId, list);
  }

  const { emailed, failed, remaining } = await emailResults(ended, byJourney, siteUrl);
  await deleteWasted(ended, byJourney, now);

  return res.json({ emailed, failed, remaining });
}

type EndedJourney = { id: string; prompt: string; endsAt: Date };
type JourneyContribution = {
  id: string;
  token: string;
  userId: string | null;
  parentId: string | null;
  removed: boolean;
  photoUrl: string | null;
  resultsEmailedAt: Date | null;
};

// ---------- Results emails ----------

// Email each eligible contribution its own link, one by one, oldest ended journeys first.
// Anything that can't be sent today stays pending and is picked up by the next run.
async function emailResults(
  ended: EndedJourney[],
  byJourney: Map<string, JourneyContribution[]>,
  siteUrl: string,
) {
  // Journeys someone besides the creator joined, and who in each still needs an email
  type Pending = JourneyContribution & { userId: string; journey: EndedJourney };
  const queue: Pending[] = [];
  const pendingIn = new Map<string, number>();
  for (const journey of ended) {
    const list = byJourney.get(journey.id) ?? [];
    if (!list.some((c) => c.parentId !== null)) continue;

    const waiting = list.filter(
      (c): c is JourneyContribution & { userId: string } =>
        !c.removed && !!c.userId && c.resultsEmailedAt === null,
    );
    pendingIn.set(journey.id, waiting.length);
    for (const c of waiting) queue.push({ ...c, journey });
  }

  let emailed = 0;
  let failed = 0;
  let first = true;

  const markDone = async (c: Pending) => {
    await prisma.contribution.update({
      where: { id: c.id },
      data: { resultsEmailedAt: new Date() },
    });
    pendingIn.set(c.journey.id, (pendingIn.get(c.journey.id) ?? 1) - 1);
  };

  // Look up emails 100 people at a time, only as far as today's budget reaches
  outer: for (let i = 0; i < queue.length; i += 100) {
    if (emailed + failed >= MAX_EMAILS_PER_RUN) break;
    const chunk = queue.slice(i, i + 100);

    const emailOf = new Map<string, string>();
    try {
      const ids = [...new Set(chunk.map((c) => c.userId))];
      const { data: users } = await clerk.users.getUserList({ userId: ids, limit: 100 });
      for (const user of users) {
        const address = user.primaryEmailAddress?.emailAddress;
        if (address) emailOf.set(user.id, address);
      }
    } catch (err) {
      // Clerk is unreachable: leave everyone pending for the next run
      console.error("Couldn't look up emails in Clerk:", err);
      break;
    }

    for (const c of chunk) {
      if (emailed + failed >= MAX_EMAILS_PER_RUN) break outer;

      const to = emailOf.get(c.userId);
      if (!to) {
        // The account is gone or has no email: nothing to send, so don't retry
        console.warn(`No email for user ${c.userId} (contribution ${c.id}); marking done`);
        await markDone(c);
        continue;
      }

      if (!first) await sleep(SEND_GAP_MS);
      first = false;
      try {
        await sendResultsEmail({
          to,
          prompt: c.journey.prompt,
          link: `${siteUrl}/r/${c.token}`,
          idempotencyKey: `results-${c.id}`,
        });
      } catch (err) {
        // Left pending, so the next run tries again
        console.error(`Results email failed for contribution ${c.id}:`, err);
        failed++;
        continue;
      }
      emailed++;
      await markDone(c);
    }
  }

  // A journey is finished once none of its people are still waiting
  for (const [journeyId, left] of pendingIn) {
    if (left > 0) continue;
    await prisma.journey.update({
      where: { id: journeyId },
      data: { resultsSentAt: new Date() },
    });
  }

  let remaining = 0;
  for (const left of pendingIn.values()) remaining += left;

  return { emailed, failed, remaining };
}

// ---------- Auto-delete journeys nobody joined ----------

async function deleteWasted(
  ended: EndedJourney[],
  byJourney: Map<string, JourneyContribution[]>,
  now: Date,
) {
  const cutoff = new Date(now.getTime() - WASTED_GRACE_DAYS * 24 * 60 * 60 * 1000);
  let deleted = 0;

  for (const journey of ended) {
    const list = byJourney.get(journey.id) ?? [];
    if (list.some((c) => c.parentId !== null)) continue;
    if (journey.endsAt >= cutoff) continue;

    // Photos first: if a file can't be deleted, keep the journey and try again tomorrow
    const photoUrls = list.map((c) => c.photoUrl).filter((u): u is string => !!u);
    if (photoUrls.length > 0) {
      try {
        await del(photoUrls);
      } catch (err) {
        console.error(`Couldn't delete photos for journey ${journey.id}; will retry:`, err);
        continue;
      }
    }
    const pathnames = photoUrls.map((u) => decodeURIComponent(new URL(u).pathname.slice(1)));

    try {
      await prisma.$transaction([
        prisma.report.deleteMany({ where: { contribution: { journeyId: journey.id } } }),
        prisma.upload.deleteMany({ where: { pathname: { in: pathnames } } }),
        // Only the creator's entry is left (nobody passed it on), so nothing points at it
        prisma.contribution.deleteMany({ where: { journeyId: journey.id } }),
        prisma.journey.delete({ where: { id: journey.id } }),
      ]);
      deleted++;
    } catch (err) {
      console.error(`Couldn't delete journey ${journey.id}:`, err);
    }
  }

  return deleted;
}
