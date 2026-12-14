import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { isEnded } from "./_lib/journey.js";
import { getUserId } from "./_lib/auth.js";
import { idString } from "./_lib/validate.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const token = idString(req.query.token);
  if (!token) {
    return res.status(404).json({ error: "Journey not found" });
  }

  const link = await prisma.contribution.findUnique({
    where: { token },
    include: { journey: true },
  });
  if (!link) {
    return res.status(404).json({ error: "Journey not found" });
  }

  const count = await prisma.contribution.count({ where: { journeyId: link.journeyId } });
  const ended = isEnded(link.journey, count);

  if (link.journey.hideUntilEnd && !ended) {
    return res.status(403).json({
      error: "locked",
      prompt: link.journey.prompt,
      endsAt: link.journey.endsAt,
    });
  }

  const contributions = await prisma.contribution.findMany({
    where: { journeyId: link.journeyId },
    orderBy: { createdAt: "asc" },
    include: { parent: { select: { name: true } } },
  });

  // "You" and "creator" come from who is signed in, not from whose link this is,
  // because links are passed around to other people
  const userId = await getUserId(req);
  const creator = contributions.find((c) => c.parentId === null);

  return res.json({
    prompt: link.journey.prompt,
    ended,
    iAmCreator: !!userId && creator?.userId === userId,
    contributions: contributions.map((c) => ({
      id: c.id,
      parentId: c.parentId,
      isMine: !!userId && c.userId === userId,
      name: c.name,
      hidden: c.hidden,
      removed: c.removed,
      text: c.hidden ? null : c.text,
      photoUrl: c.hidden ? null : c.photoUrl,
      city: c.removed ? null : c.city,
      country: c.removed ? null : c.country,
      from: c.parent?.name ?? null,
      createdAt: c.createdAt,
    })),
  });
}
