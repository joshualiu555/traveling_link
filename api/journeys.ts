import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";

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
      prompt: prompt ?? "",
      contributions: { create: { name, text } },
    },
  });

  return res.status(201).json({ id: journey.id, link: `/j/${journey.id}` });
}
