import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { isEnded } from "./_lib/journey.js";
import { getUserId } from "./_lib/auth.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const userId = await getUserId(req);
  if (!userId) {
    return res.status(401).json({ error: "signin" });
  }

  const mine = await prisma.contribution.findMany({
    where: { userId },
    include: { journey: true },
    orderBy: { createdAt: "desc" },
  });

  const journeys = await Promise.all(
    mine.map(async (c) => {
      const count = await prisma.contribution.count({
        where: { journeyId: c.journeyId, skipped: false },
      });
      return {
        id: c.journeyId,
        prompt: c.journey.prompt,
        myToken: c.token,
        isCreator: c.parentId === null,
        count,
        endsAt: c.journey.endsAt,
        ended: isEnded(c.journey, count),
        hideUntilEnd: c.journey.hideUntilEnd,
      };
    })
  );

  return res.json({ journeys });
}