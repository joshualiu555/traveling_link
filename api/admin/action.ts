import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClerkClient } from "@clerk/backend";
import { prisma } from "../_lib/db.js";
import { getUserId } from "../_lib/auth.js";
import { isAdmin } from "../_lib/admin.js";
import { removeContribution } from "../_lib/moderation.js";
import { idString } from "../_lib/validate.js";

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const userId = await getUserId(req);
  if (!isAdmin(userId)) {
    return res.status(403).json({ error: "Not allowed" });
  }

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
