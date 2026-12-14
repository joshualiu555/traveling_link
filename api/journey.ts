import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { isEnded } from "./_lib/journey.js";
import { getUserId } from "./_lib/auth.js";
import { idString } from "./_lib/validate.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const token = idString(req.query.token);
  if (!token) {
    return res.status(404).json({ error: "Journey not found" });
  }

  const contribution = await prisma.contribution.findUnique({
    where: { token },
    include: { journey: true },
  });
  if (!contribution) {
    return res.status(404).json({ error: "Journey not found" });
  }

  const journey = contribution.journey;
  const count = await prisma.contribution.count({ where: { journeyId: journey.id } });
  const used = await prisma.contribution.count({
    where: { parentId: contribution.id },
  });

  // If signed in, find this person's own spot in the journey
  const userId = await getUserId(req);
  const mine = userId
    ? await prisma.contribution.findUnique({
        where: { journeyId_userId: { journeyId: journey.id, userId } },
      })
    : null;

  return res.json({
    prompt: journey.prompt,
    count,
    maxHops: journey.maxHops,
    endsAt: journey.endsAt,
    ended: isEnded(journey, count),
    maxChildren: journey.maxChildren,
    linkFull: journey.maxChildren !== null && used >= journey.maxChildren,
    hideUntilEnd: journey.hideUntilEnd,
    myToken: mine?.token ?? null,
  });
}