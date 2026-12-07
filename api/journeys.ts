import type { VercelRequest, VercelResponse } from "@vercel/node";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { title, prompt, name, text } = req.body ?? {};
  if (!title || !name || !text) {
    return res.status(400).json({ error: "title, name and text are required" });
  }

  const journey = await prisma.journey.create({
    data: {
      title,
      prompt: prompt ?? "",
      contributions: { create: { name, text } },
    },
  });

  return res.status(201).json({ id: journey.id, link: `/j/${journey.id}` });
}
