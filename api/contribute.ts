import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { journeyId, name, text } = req.body ?? {};
  if (!journeyId || !name || !text) {
    return res.status(400).json({ error: "name and text are required" });
  }

  const journey = await prisma.journey.findUnique({ where: { id: journeyId } });
  if (!journey) {
    return res.status(404).json({ error: "Journey not found" });
  }

  await prisma.contribution.create({
    data: { journeyId, name, text },
  });

  return res.status(201).json({ ok: true });
}