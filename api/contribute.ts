import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { makeToken } from "./_lib/tokens.js";
import { isEnded } from "./_lib/journey.js";
import { getUserId } from "./_lib/auth.js";
import { del } from "@vercel/blob";
import { checkContent } from "./_lib/automod.js";

function clean(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, 80) : null;
}

function countryCode(value: unknown) {
  return typeof value === "string" && /^[A-Z]{2}$/.test(value) ? value : null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const userId = await getUserId(req);
  if (!userId) {
    return res.status(401).json({ error: "signin" });
  }

  const { token, name, text, photoUrl, city, country, anonymous } = req.body ?? {};

  const isAnonymous = anonymous === true;
  const displayName = isAnonymous ? "Anonymous" : clean(name);
  if (!token || !displayName) {
    return res.status(400).json({ error: "Add your name, or post anonymously" });
  }
  if (!text && !photoUrl) {
    return res.status(400).json({ error: "Add some text or a photo" });
  }
  if (photoUrl && !String(photoUrl).includes(".blob.vercel-storage.com/")) {
    return res.status(400).json({ error: "That photo couldn't be used. Try uploading it again." });
  }

  const parent = await prisma.contribution.findUnique({ where: { token } });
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

  // Automatic check before anything is saved
  const verdict = await checkContent({
    text: [displayName, text].filter(Boolean).join("\n"),
    imageUrl: photoUrl || null,
  });
  if (verdict.flagged) {
    if (photoUrl) {
      try {
        await del(photoUrl);
      } catch {
        // already gone
      }
    }
    console.log("Blocked contribution:", verdict.categories.join(", "));
    return res.status(400).json({
      error: "This can't be posted because it may break our community guidelines. Please change it and try again.",
    });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      // Lock this journey: other submissions to it wait here until we're done
      await tx.$queryRaw`SELECT id FROM "Journey" WHERE id = ${parent.journeyId} FOR UPDATE`;

      // Read everything fresh, now that nobody else can change it mid-check
      const journey = await tx.journey.findUniqueOrThrow({ where: { id: parent.journeyId } });

      const count = await tx.contribution.count({
        where: { journeyId: journey.id, skipped: false },
      });
      if (isEnded(journey, count)) {
        return { status: 400, error: "This journey has ended" } as const;
      }

      const used = await tx.contribution.count({ where: { parentId: parent.id } });
      if (journey.maxChildren !== null && used >= journey.maxChildren) {
        return {
          status: 400,
          error: "This link has already been passed on to the maximum number of people",
        } as const;
      }

      const child = await tx.contribution.create({
        data: {
          token: makeToken(),
          journeyId: journey.id,
          parentId: parent.id,
          userId,
          name: displayName,
          anonymous: isAnonymous,
          text: text || null,
          photoUrl: photoUrl || null,
          city: clean(city),
          country: countryCode(country),
        },
      });

      return { status: 201, token: child.token } as const;
    });

    if ("error" in result) {
      return res.status(result.status).json({ error: result.error });
    }
    return res.status(201).json({ token: result.token });
  } catch (err: any) {
    // Two submits from the same person at the same instant: the database blocked the second
    if (err?.code === "P2002") {
      const mine = await prisma.contribution.findUnique({
        where: { journeyId_userId: { journeyId: parent.journeyId, userId } },
      });
      return res.status(409).json({ error: "already", token: mine?.token });
    }
    throw err;
  }
}