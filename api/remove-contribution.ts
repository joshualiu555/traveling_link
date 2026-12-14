import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { getUserId } from "./_lib/auth.js";
import { removeContribution } from "./_lib/moderation.js";
import { idString } from "./_lib/validate.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const userId = await getUserId(req);
  if (!userId) {
    return res.status(401).json({ error: "signin" });
  }

  const contributionId = idString(req.body?.contributionId);
  if (!contributionId) {
    return res.status(400).json({ error: "contributionId is required" });
  }
  const target = await prisma.contribution.findUnique({ where: { id: contributionId } });
  if (!target) {
    return res.status(404).json({ error: "That contribution no longer exists" });
  }
  if (target.removed) {
    return res.json({ ok: true });
  }

  // Allowed if it's your own contribution...
  const isOwner = target.userId === userId;

  // ...or if you started this journey
  const creator = await prisma.contribution.findFirst({
    where: { journeyId: target.journeyId, parentId: null, userId },
  });
  const isCreator = !!creator;

  if (!isOwner && !isCreator) {
    return res.status(403).json({ error: "You can only remove your own contribution" });
  }

  await removeContribution(target.id, target.photoUrl);
  return res.json({ ok: true });
}