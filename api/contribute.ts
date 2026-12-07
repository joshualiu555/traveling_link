import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { makeToken } from "./_lib/tokens.js";
import { isEnded } from "./_lib/journey.js";
import { getUserId } from "./_lib/auth.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const userId = await getUserId(req);
  if (!userId) {
    return res.status(401).json({ error: "signin" });
  }

  const { token, name, text, photoUrl } = req.body ?? {};
  if (!token || !name) {
    return res.status(400).json({ error: "name is required" });
  }
  if (!text && !photoUrl) {
    return res.status(400).json({ error: "add some text or a photo" });
  }
  if (photoUrl && !String(photoUrl).includes(".blob.vercel-storage.com/")) {
    return res.status(400).json({ error: "invalid photo" });
  }

  const parent = await prisma.contribution.findUnique({
    where: { token },
    include: { journey: true },
  });
  if (!parent) {
    return res.status(404).json({ error: "Journey not found" });
  }

  // Already in this journey? Give them back their own link.
  const existing = await prisma.contribution.findUnique({
    where: { journeyId_userId: { journeyId: parent.journeyId, userId } },
  });
  if (existing) {
    return res.status(409).json({ error: "already", token: existing.token });
  }

  const count = await prisma.contribution.count({
    where: { journeyId: parent.journeyId, skipped: false },
  });
  if (isEnded(parent.journey, count)) {
    return res.status(400).json({ error: "This journey has ended" });
  }

  const used = await prisma.contribution.count({
    where: { parentId: parent.id },
  });
  if (parent.journey.maxChildren !== null && used >= parent.journey.maxChildren) {
    return res.status(400).json({
      error: "This link has already been passed on to the maximum number of people",
    });
  }

  try {
    const child = await prisma.contribution.create({
      data: {
        token: makeToken(),
        journeyId: parent.journeyId,
        parentId: parent.id,
        userId,
        name,
        text: text || null,
        photoUrl: photoUrl || null,
      },
    });
    return res.status(201).json({ token: child.token });
  } catch (err: any) {
    // Two submits at the same instant: the database blocked the second one
    if (err?.code === "P2002") {
      const mine = await prisma.contribution.findUnique({
        where: { journeyId_userId: { journeyId: parent.journeyId, userId } },
      });
      return res.status(409).json({ error: "already", token: mine?.token });
    }
    throw err;
  }
}