import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { isEnded } from "./_lib/journey.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const token = req.query.token as string;

  const contribution = await prisma.contribution.findUnique({
    where: { token },
    include: { journey: true },
  });

  if (!contribution) {
    return res.status(404).json({ error: "Journey not found" });
  }

  const journey = contribution.journey;
  const count = await prisma.contribution.count({
    where: { journeyId: journey.id, skipped: false },
  });

  const used = await prisma.contribution.count({
    where: { parentId: contribution.id },
  });

  return res.json({
    prompt: journey.prompt,
    count,
    maxHops: journey.maxHops,
    endsAt: journey.endsAt,
    ended: isEnded(journey, count),
    maxChildren: journey.maxChildren,
    linkFull: journey.maxChildren !== null && used >= journey.maxChildren,
    hideUntilEnd: journey.hideUntilEnd,
  });
}