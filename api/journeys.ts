import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { makeToken } from "./_lib/tokens.js";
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

  const { prompt, name, text, maxHops, endsAt, maxChildren, photoUrl, hideUntilEnd, city, country, anonymous } = req.body ?? {};
  const isAnonymous = anonymous === true;
  const displayName = isAnonymous ? "Anonymous" : clean(name);
  if (!prompt || !displayName) {
    return res.status(400).json({ error: "Add a prompt and your name, or post anonymously" });
  }
  if (!text && !photoUrl) {
    return res.status(400).json({ error: "add some text or a photo" });
  }
  if (photoUrl && !String(photoUrl).includes(".blob.vercel-storage.com/")) {
    return res.status(400).json({ error: "invalid photo" });
  }
  if (!endsAt) {
    return res.status(400).json({ error: "pick an end date" });
  }
  if (new Date(endsAt) <= new Date()) {
    return res.status(400).json({ error: "end date must be in the future" });
  }
  if (maxHops && Number(maxHops) < 2) {
    return res.status(400).json({ error: "max people must be at least 2" });
  }
  const unlimited = maxChildren === "unlimited";
  const branches = unlimited ? null : Number(maxChildren ?? 1);
  if (branches !== null && (branches < 1 || branches > 5)) {
    return res.status(400).json({ error: "each person can pass it to 1–5 people, or unlimited" });
  }

  const verdict = await checkContent({
    text: [prompt, displayName, text].filter(Boolean).join("\n"),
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
    console.log("Blocked journey:", verdict.categories.join(", "));
    return res.status(400).json({
      error: "This can't be posted because it may break our community guidelines. Please change it and try again.",
    });
  }

  const journey = await prisma.journey.create({
    data: {
      prompt,
      maxHops: maxHops ? Number(maxHops) : null,
      endsAt: new Date(endsAt),
      maxChildren: branches,
      contributions: {
        create: {
          name: displayName,
          anonymous: isAnonymous,
          text: text || null,
          photoUrl: photoUrl || null,
          token: makeToken(),
          userId,
          city: clean(city),
          country: countryCode(country),
        },
      },
      hideUntilEnd: hideUntilEnd !== false,
    },
    include: { contributions: true },
  });

  const token = journey.contributions[0].token;
  return res.status(201).json({ link: `/j/${token}` });
}
