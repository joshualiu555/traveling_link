import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const id = req.query.id as string;

  const journey = await prisma.journey.findUnique({
    where: { id },
    include: { _count: { select: { contributions: true } } },
  });

  if (!journey) {
    return res.status(404).json({ error: "Journey not found" });
  }

  return res.json({
    prompt: journey.prompt,
    count: journey._count.contributions,
  });
}