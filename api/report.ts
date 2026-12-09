import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { getUserId } from "./_lib/auth.js";
import { HIDE_AFTER_REPORTS, REPORT_REASONS } from "./_lib/moderation.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const userId = await getUserId(req);
  if (!userId) {
    return res.status(401).json({ error: "signin" });
  }

  const { contributionId, reason } = req.body ?? {};
  if (!contributionId || !REPORT_REASONS.includes(reason)) {
    return res.status(400).json({ error: "Choose a reason for the report" });
  }

  const contribution = await prisma.contribution.findUnique({ where: { id: contributionId } });
  if (!contribution) {
    return res.status(404).json({ error: "That contribution no longer exists" });
  }

  // You can't report your own contribution
  if (contribution.userId === userId) {
    return res.status(400).json({ error: "You can't report your own contribution" });
  }

  try {
    await prisma.report.create({
      data: { contributionId, reporterId: userId, reason },
    });
  } catch (err: any) {
    // Already reported by this person: treat it as done
    if (err?.code !== "P2002") throw err;
  }

  // Hide it once enough different people have reported it
  const reportCount = await prisma.report.count({ where: { contributionId } });
  if (reportCount >= HIDE_AFTER_REPORTS && !contribution.hidden) {
    await prisma.contribution.update({
      where: { id: contributionId },
      data: { hidden: true },
    });
  }

  return res.json({ ok: true });
}