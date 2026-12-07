import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const token = req.query.token as string;

  const mine = await prisma.contribution.findUnique({
    where: { token },
    include: { journey: true },
  });

  if (!mine) {
    return res.status(404).json({ error: "Journey not found" });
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
    })),
  });
}