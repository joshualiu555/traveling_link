import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "./_lib/db.js";
import { getUserId } from "./_lib/auth.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { message, page } = req.body ?? {};
  const text = typeof message === "string" ? message.trim() : "";

  if (text.length < 5) {
    return res.status(400).json({ error: "Tell us a little more about what happened" });
  }
  if (text.length > 2000) {
    return res.status(400).json({ error: "Please keep it under 2,000 characters" });
  }

  // Signed in? Link it to their account. Not signed in? That's fine too.
  const userId = await getUserId(req);

  // Light spam protection: at most 10 messages per account per hour,
  // and at most 30 per hour from everyone who isn't signed in, combined
  const recent = await prisma.feedback.count({
    where: { userId, createdAt: { gt: new Date(Date.now() - 60 * 60 * 1000) } },
  });
  if (recent >= (userId ? 10 : 30)) {
    return res.status(429).json({ error: "Thanks! You've sent a lot recently. Please try again later." });
  }

  await prisma.feedback.create({
    data: {
      userId,
      message: text,
      page: typeof page === "string" ? page.slice(0, 200) : null,
      device: String(req.headers["user-agent"] ?? "").slice(0, 300) || null,
    },
  });

  return res.json({ ok: true });
}