import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { makeToken } from "./_lib/tokens.js";
import { isEnded } from "./_lib/journey.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { token, name, text, skip, photoUrl } = req.body ?? {};
  if (!token || !name) {
    return res.status(400).json({ error: "name is required" });
  }
  if (!skip && !text && !photoUrl) {
    return res.status(400).json({ error: "add some text or a photo, or skip" });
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

  const count = await prisma.contribution.count({
    where: { journeyId: parent.journeyId, skipped: false },
  });
  if (isEnded(parent.journey, count)) {
    return res.status(400).json({ error: "This journey has ended" });
  }

  const used = await prisma.contribution.count({
    where: { parentId: parent.id },
  });
  if (used >= parent.journey.maxChildren) {
    return res.status(400).json({
      error: "This link has already been passed on to the maximum number of people",
    });
  }

  const child = await prisma.contribution.create({
    data: {
      token: makeToken(),
      journeyId: parent.journeyId,
      parentId: parent.id,
      name,
      text: skip ? null : text || null,
      photoUrl: skip ? null : photoUrl || null,
      skipped: !!skip,
    },
  });

  return res.status(201).json({ token: child.token });
}