import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { makeToken } from "./_lib/tokens.js";
import { getUserId } from "./_lib/auth.js";
import { checkContent } from "./_lib/automod.js";
import { claimPhoto, discardPhoto, type ClaimedPhoto } from "./_lib/photos.js";
import { MAX_PROMPT, MAX_TEXT, clean, countryCode, longText } from "./_lib/validate.js";

const MAX_HOPS_LIMIT = 1_000_000;

const FLAGGED =
  "This can't be posted because it may break our community guidelines. Please change it and try again.";

// "" / null / undefined mean no limit; otherwise a whole number of at least 2
function parseMaxHops(value: unknown): number | null | "invalid" {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  return Number.isInteger(n) && n >= 2 && n <= MAX_HOPS_LIMIT ? n : "invalid";
}

// "unlimited" means no limit; otherwise a whole number from 1 to 5 (default 1)
function parseMaxChildren(value: unknown): number | null | "invalid" {
  if (value === "unlimited") return null;
  const n = Number(value ?? 1);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : "invalid";
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const userId = await getUserId(req);
  if (!userId) {
    return res.status(401).json({ error: "signin" });
  }

  const body = req.body ?? {};
  const prompt = longText(body.prompt);
  const text = longText(body.text);
  const isAnonymous = body.anonymous === true;
  const displayName = isAnonymous ? "Anonymous" : clean(body.name);
  const photoPath = body.photoPath ?? null;

  if (!prompt || !displayName) {
    return res.status(400).json({ error: "Add a prompt and your name, or post anonymously" });
  }
  if (prompt.length > MAX_PROMPT) {
    return res.status(400).json({ error: `Please keep the prompt under ${MAX_PROMPT} characters` });
  }
  if (text.length > MAX_TEXT) {
    return res.status(400).json({ error: `Please keep it under ${MAX_TEXT.toLocaleString()} characters` });
  }
  if (!text && !photoPath) {
    return res.status(400).json({ error: "Add some text or a photo" });
  }

  const endsAt = new Date(typeof body.endsAt === "string" ? body.endsAt : NaN);
  if (isNaN(endsAt.getTime())) {
    return res.status(400).json({ error: "Pick an end date" });
  }
  if (endsAt <= new Date()) {
    return res.status(400).json({ error: "The end date must be in the future" });
  }

  const maxHops = parseMaxHops(body.maxHops);
  if (maxHops === "invalid") {
    return res.status(400).json({ error: "The number of contributions must be a whole number of at least 2" });
  }
  const maxChildren = parseMaxChildren(body.maxChildren);
  if (maxChildren === "invalid") {
    return res.status(400).json({ error: "Each person can pass it to 1–5 people, or unlimited" });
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
  async function fail(status: number, error: string) {
    if (photo) await discardPhoto(photo.pathname);
    return res.status(status).json({ error });
  }

  const verdict = await checkContent({
    text: [prompt, displayName, text].filter(Boolean).join("\n"),
    imageUrl: photo?.url ?? null,
  });
  if (verdict.flagged) {
    console.log("Blocked journey:", verdict.categories.join(", "));
    return fail(400, FLAGGED);
  }

  try {
    const token = await prisma.$transaction(async (tx) => {
      if (photo) {
        const claimed = await tx.upload.updateMany({
          where: { pathname: photo.pathname, userId, used: false },
          data: { used: true },
        });
        if (claimed.count !== 1) return null;
      }

      const journey = await tx.journey.create({
        data: {
          prompt,
          maxHops,
          endsAt,
          maxChildren,
          hideUntilEnd: body.hideUntilEnd !== false,
          contributions: {
            create: {
              name: displayName,
              anonymous: isAnonymous,
              text: text || null,
              photoUrl: photo?.url ?? null,
              token: makeToken(),
              userId,
              city: clean(body.city),
              country: countryCode(body.country),
            },
          },
        },
        include: { contributions: true },
      });
      return journey.contributions[0].token;
    });

    if (!token) {
      return fail(400, "That photo couldn't be used. Try uploading it again.");
    }
    return res.status(201).json({ link: `/j/${token}` });
  } catch (err) {
    console.error("Create journey failed:", err);
    return fail(500, "Something went wrong. Please try again.");
  }
}
