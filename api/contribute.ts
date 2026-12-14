import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { makeToken } from "./_lib/tokens.js";
import { isEnded } from "./_lib/journey.js";
import { getUserId } from "./_lib/auth.js";
import { checkContent } from "./_lib/automod.js";
import { claimPhoto, discardPhoto, type ClaimedPhoto } from "./_lib/photos.js";
import { MAX_TEXT, clean, countryCode, idString, longText } from "./_lib/validate.js";

const FLAGGED =
  "This can't be posted because it may break our community guidelines. Please change it and try again.";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const userId = await getUserId(req);
  if (!userId) {
    return res.status(401).json({ error: "signin" });
  }

  const body = req.body ?? {};
  const token = idString(body.token);
  const isAnonymous = body.anonymous === true;
  const displayName = isAnonymous ? "Anonymous" : clean(body.name);
  const text = longText(body.text);
  const photoPath = body.photoPath ?? null;

  if (!token) {
    return res.status(404).json({ error: "Journey not found" });
  }
  if (!displayName) {
    return res.status(400).json({ error: "Add your name, or post anonymously" });
  }
  if (text.length > MAX_TEXT) {
    return res.status(400).json({ error: `Please keep it under ${MAX_TEXT.toLocaleString()} characters` });
  }
  if (!text && !photoPath) {
    return res.status(400).json({ error: "Add some text or a photo" });
  }

  const parent = await prisma.contribution.findUnique({ where: { token } });
  if (!parent) {
    return res.status(404).json({ error: "Journey not found" });
  }

  // The photo must be one this person uploaded and hasn't posted yet
  let photo: ClaimedPhoto | null = null;
  if (photoPath) {
    photo = await claimPhoto(userId, photoPath);
    if (!photo) {
      return res.status(400).json({ error: "That photo couldn't be used. Try uploading it again." });
    }
  }

  // From here on, a failed post deletes the photo it uploaded
  async function fail(status: number, payload: Record<string, unknown>) {
    if (photo) await discardPhoto(photo.pathname);
    return res.status(status).json(payload);
  }

  // Already in this journey? Give them back their own link.
  const existing = await prisma.contribution.findUnique({
    where: { journeyId_userId: { journeyId: parent.journeyId, userId } },
  });
  if (existing) {
    return fail(409, { error: "already", token: existing.token });
  }

  // Automatic check before anything is saved
  const verdict = await checkContent({
    text: [displayName, text].filter(Boolean).join("\n"),
    imageUrl: photo?.url ?? null,
  });
  if (verdict.flagged) {
    console.log("Blocked contribution:", verdict.categories.join(", "));
    return fail(400, { error: FLAGGED });
  }

  try {
    const result = await prisma.$transaction(
      async (tx) => {
        // Lock this journey: other submissions to it wait here until we're done
        await tx.$queryRaw`SELECT id FROM "Journey" WHERE id = ${parent.journeyId} FOR UPDATE`;

        // Read everything fresh, now that nobody else can change it mid-check
        const journey = await tx.journey.findUniqueOrThrow({ where: { id: parent.journeyId } });

        const count = await tx.contribution.count({ where: { journeyId: journey.id } });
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

        if (photo) {
          const claimed = await tx.upload.updateMany({
            where: { pathname: photo.pathname, userId, used: false },
            data: { used: true },
          });
          if (claimed.count !== 1) {
            return { status: 400, error: "That photo couldn't be used. Try uploading it again." } as const;
          }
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
            photoUrl: photo?.url ?? null,
            city: clean(body.city),
            country: countryCode(body.country),
          },
        });

        return { status: 201, token: child.token } as const;
      },
      // Busy journeys queue up on the lock above, so allow some waiting
      { maxWait: 5000, timeout: 10000 }
    );

    if ("error" in result) {
      return fail(result.status, { error: result.error });
    }
    return res.status(201).json({ token: result.token });
  } catch (err: any) {
    // Two submits from the same person at the same instant: the database blocked the second
    if (err?.code === "P2002") {
      const mine = await prisma.contribution.findUnique({
        where: { journeyId_userId: { journeyId: parent.journeyId, userId } },
      });
      return fail(409, { error: "already", token: mine?.token });
    }
    // Lots of people posting to this journey at once
    if (err?.code === "P2028") {
      return fail(503, { error: "Lots of people are adding to this journey right now. Please try again." });
    }
    console.error("Contribute failed:", err);
    return fail(500, { error: "Something went wrong. Please try again." });
  }
}
