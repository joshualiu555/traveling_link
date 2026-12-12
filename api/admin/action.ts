import type { VercelRequest, VercelResponse } from "@vercel/node";
import { del } from "@vercel/blob";
import { createClerkClient } from "@clerk/backend";
import { prisma } from "../_lib/db.js";
import { getUserId } from "../_lib/auth.js";
import { isAdmin } from "../_lib/admin.js";

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

async function removeContribution(id: string, photoUrl: string | null) {
  // Delete the photo file itself, not just the link to it
  if (photoUrl) {
    try {
      await del(photoUrl);
    } catch {
      // already gone; carry on
    }
  }
  await prisma.contribution.update({
    where: { id },
    data: {
      removed: true,
      hidden: true,
      text: null,
      photoUrl: null,
      name: "Someone",
    },
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const userId = await getUserId(req);
  if (!isAdmin(userId)) {
    return res.status(403).json({ error: "Not allowed" });
  }

  const { contributionId, action } = req.body ?? {};
  const c = await prisma.contribution.findUnique({ where: { id: contributionId } });
  if (!c) {
    return res.status(404).json({ error: "That contribution no longer exists" });
  }

  if (action === "restore") {
    await prisma.report.deleteMany({ where: { contributionId: c.id } });
    await prisma.contribution.update({ where: { id: c.id }, data: { hidden: false } });
    return res.json({ ok: true });
  }

  if (action === "remove") {
    await removeContribution(c.id, c.photoUrl);
    return res.json({ ok: true });
  }

  if (action === "ban") {
    await removeContribution(c.id, c.photoUrl);
    if (c.userId) await clerk.users.banUser(c.userId);
    return res.json({ ok: true });
  }

  return res.status(400).json({ error: "Unknown action" });
}