import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { makeToken } from "./_lib/tokens.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { prompt, name, text, maxHops, endsAt } = req.body ?? {};
  if (!prompt || !name || !text) {
    return res.status(400).json({ error: "prompt, name and text are required" });
  }
  if (!maxHops && !endsAt) {
    return res.status(400).json({ error: "pick an end date, a max number of people, or both" });
  }
  if (maxHops && Number(maxHops) < 2) {
    return res.status(400).json({ error: "max people must be at least 2" });
  }
  if (endsAt && new Date(endsAt) <= new Date()) {
    return res.status(400).json({ error: "end date must be in the future" });
  }

  const journey = await prisma.journey.create({
    data: {
      prompt,
      maxHops: maxHops ? Number(maxHops) : null,
      endsAt: endsAt ? new Date(endsAt) : null,
      contributions: { create: { name, text, token: makeToken() } },
    },
    include: { contributions: true },
  });

  const token = journey.contributions[0].token;
  return res.status(201).json({ link: `/j/${token}` });
}
