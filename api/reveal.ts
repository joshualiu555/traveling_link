import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { isEnded } from "./_lib/journey.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const token = req.query.token as string;

  const mine = await prisma.contribution.findUnique({
    where: { token },
    include: { journey: true },
  });

  if (!mine) {
    return res.status(404).json({ error: "Journey not found" });
  }

  const count = await prisma.contribution.count({
    where: { journeyId: mine.journeyId, skipped: false },
  });

  if (!isEnded(mine.journey, count)) {
    return res.status(403).json({
      error: "locked",
      prompt: mine.journey.prompt,
      endsAt: mine.journey.endsAt,
    });
  }

  const contributions = await prisma.contribution.findMany({
    where: { journeyId: mine.journeyId },
    orderBy: { createdAt: "asc" },
    include: { parent: { select: { name: true } } },
  });

  return res.json({
    prompt: mine.journey.prompt,
    contributions: contributions.map((c) => ({
      id: c.id,
      name: c.name,
      text: c.text,
      skipped: c.skipped,
      from: c.parent?.name ?? null,
      createdAt: c.createdAt,
      photoUrl: c.photoUrl,
    })),
  });
}