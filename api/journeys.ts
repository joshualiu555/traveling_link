import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { makeToken } from "./_lib/tokens.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { prompt, name, text } = req.body ?? {};
  if (!prompt || !name || !text) {
    return res.status(400).json({ error: "prompt, name and text are required" });
  }

  const journey = await prisma.journey.create({
    data: {
      prompt,
      contributions: { create: { name, text, token: makeToken() } },
    },
    include: { contributions: true },
  });

  const token = journey.contributions[0].token;
  return res.status(201).json({ link: `/j/${token}` });
}
