import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { getUserId } from "./_lib/auth.js";
import { isEnded } from "./_lib/journey.js";
import { idString } from "./_lib/validate.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const userId = await getUserId(req);
  if (!userId) {
    return res.status(401).json({ error: "signin" });
  }

  const journeyId = idString(req.body?.journeyId);
  if (!journeyId) {
    return res.status(400).json({ error: "journeyId is required" });
  }

  // Only the creator can end it: they own the contribution with no parent
  const creatorEntry = await prisma.contribution.findFirst({
    where: { journeyId, userId, parentId: null },
    include: { journey: true },
  });
  if (!creatorEntry) {
    return res.status(403).json({ error: "Only the creator can end this journey" });
  }

  // Already over? Leave its end date as it was.
  const count = await prisma.contribution.count({ where: { journeyId } });
  if (isEnded(creatorEntry.journey, count)) {
    return res.json({ ok: true });
  }

  await prisma.journey.update({
    where: { id: journeyId },
    data: { endsAt: new Date() },
  });

  return res.json({ ok: true });
}
