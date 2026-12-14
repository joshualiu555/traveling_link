import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClerkClient } from "@clerk/backend";
import { prisma } from "./_lib/db.js";
import { getUserId } from "./_lib/auth.js";
import { isAdmin } from "./_lib/admin.js";
import { removeContribution } from "./_lib/moderation.js";
import { idString } from "./_lib/validate.js";

// Everything the admin page does, in one function (the Hobby plan allows 12 functions in total).
//   GET  /api/admin?op=reports    contributions that were reported or hidden
//   GET  /api/admin?op=feedback   open feedback messages
//   POST /api/admin?op=action     { contributionId, action: "restore" | "remove" | "ban" }
//   POST /api/admin?op=resolve    { id } marks a feedback message as done

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const userId = await getUserId(req);
  if (!isAdmin(userId)) {
    return res.status(403).json({ error: "Not allowed" });
  }

  const op = req.query.op;

  if (req.method === "GET" && op === "reports") return listReports(res);
  if (req.method === "GET" && op === "feedback") return listFeedback(res);
  if (req.method === "POST" && op === "action") return moderate(req, res);
  if (req.method === "POST" && op === "resolve") return resolveFeedback(req, res);

  return res.status(400).json({ error: "Unknown request" });
}

// ---------- Reports ----------

async function listReports(res: VercelResponse) {
  const items = await prisma.contribution.findMany({
    where: {
      removed: false,
      OR: [{ hidden: true }, { reports: { some: {} } }],
    },
    include: {
      reports: { select: { reason: true } },
      journey: { select: { prompt: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return res.json({
    items: items.map((c) => {
      const reasons: Record<string, number> = {};
      for (const r of c.reports) reasons[r.reason] = (reasons[r.reason] ?? 0) + 1;
      return {
        id: c.id,
        name: c.name,
        anonymous: c.anonymous,
        text: c.text,
        photoUrl: c.photoUrl,
        hidden: c.hidden,
        userId: c.userId,
        prompt: c.journey.prompt,
        reportCount: c.reports.length,
        reasons,
        createdAt: c.createdAt,
      };
    }),
  });
}

async function moderate(req: VercelRequest, res: VercelResponse) {
  const contributionId = idString(req.body?.contributionId);
  const action = req.body?.action;
  if (!contributionId) {
    return res.status(400).json({ error: "contributionId is required" });
  }

  const c = await prisma.contribution.findUnique({ where: { id: contributionId } });
  if (!c) {
    return res.status(404).json({ error: "That contribution no longer exists" });
  }

  if (action === "restore") {
    await prisma.report.deleteMany({ where: { contributionId: c.id } });
    await prisma.contribution.update({ where: { id: c.id }, data: { hidden: false } });
    return res.json({ ok: true });
  }

  if (action === "remove") {
    await removeContribution(c.id, c.photoUrl);
    return res.json({ ok: true });
  }

  if (action === "ban") {
    if (!c.userId) {
      await removeContribution(c.id, c.photoUrl);
      return res.json({ ok: true });
    }

    // Remove everything this account has posted, in every journey
    const theirs = await prisma.contribution.findMany({
      where: { userId: c.userId, removed: false },
      select: { id: true, photoUrl: true },
    });
    for (const t of theirs) {
      await removeContribution(t.id, t.photoUrl);
    }

    try {
      await clerk.users.banUser(c.userId);
    } catch (err) {
      console.error("Ban failed:", err);
      return res.status(502).json({
        error: "Their posts were removed, but the ban didn't go through. Please try again.",
      });
    }
    return res.json({ ok: true });
  }

  return res.status(400).json({ error: "Unknown action" });
}

// ---------- Feedback ----------

async function listFeedback(res: VercelResponse) {
  const items = await prisma.feedback.findMany({
    where: { resolved: false },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return res.json({ items });
}

async function resolveFeedback(req: VercelRequest, res: VercelResponse) {
  const id = idString(req.body?.id);
  if (!id) {
    return res.status(400).json({ error: "id is required" });
  }
  await prisma.feedback.updateMany({ where: { id }, data: { resolved: true } });
  return res.json({ ok: true });
}
