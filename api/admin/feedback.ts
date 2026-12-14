import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "../_lib/db.js";
import { getUserId } from "../_lib/auth.js";
import { isAdmin } from "../_lib/admin.js";
import { idString } from "../_lib/validate.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const userId = await getUserId(req);
  if (!isAdmin(userId)) {
    return res.status(403).json({ error: "Not allowed" });
  }

  // Mark a message as done
  if (req.method === "POST") {
    const id = idString(req.body?.id);
    if (!id) {
      return res.status(400).json({ error: "id is required" });
    }
    await prisma.feedback.updateMany({ where: { id }, data: { resolved: true } });
    return res.json({ ok: true });
  }

  // List open messages, newest first
  const items = await prisma.feedback.findMany({
    where: { resolved: false },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return res.json({ items });
}