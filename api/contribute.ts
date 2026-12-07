import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { makeToken } from "./_lib/tokens.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { token, name, text } = req.body ?? {};
  if (!token || !name || !text) {
    return res.status(400).json({ error: "name and text are required" });
  }

  const parent = await prisma.contribution.findUnique({ where: { token } });
  if (!parent) {
    return res.status(404).json({ error: "Journey not found" });
  }

  const child = await prisma.contribution.create({
    data: {
      token: makeToken(),
      journeyId: parent.journeyId,
      parentId: parent.id,
      name,
      text,
    },
  });

  return res.status(201).json({ token: child.token });
}