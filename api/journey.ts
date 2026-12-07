import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const token = req.query.token as string;

  const contribution = await prisma.contribution.findUnique({
    where: { token },
    include: { journey: true },
  });

  if (!contribution) {
    return res.status(404).json({ error: "Journey not found" });
  }

  const count = await prisma.contribution.count({
    where: { journeyId: contribution.journeyId },
  });

  return res.json({ prompt: contribution.journey.prompt, count });
}