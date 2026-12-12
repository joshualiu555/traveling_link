import type { VercelRequest, VercelResponse } from "@vercel/node";
import { prisma } from "../_lib/db.js";
import { getUserId } from "../_lib/auth.js";
import { isAdmin } from "../_lib/admin.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const userId = await getUserId(req);
  if (!isAdmin(userId)) {
    return res.status(403).json({
      error: "Not allowed",
      you: JSON.stringify(userId),
      admins: JSON.stringify(process.env.ADMIN_USER_ID ?? "(not set)"),
    });
  }

  const items = await prisma.contribution.findMany({
    where: {
      removed: false,
      OR: [{ hidden: true }, { reports: { some: {} } }],
    },
    include: {
      reports: { select: { reason: true } },
      journey: { select: { prompt: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return res.json({
    items: items.map((c) => {
      const reasons: Record<string, number> = {};
      for (const r of c.reports) reasons[r.reason] = (reasons[r.reason] ?? 0) + 1;
      return {
        id: c.id,
        name: c.name,
        anonymous: c.anonymous,
        text: c.text,
        photoUrl: c.photoUrl,
        hidden: c.hidden,
        userId: c.userId,
        prompt: c.journey.prompt,
        reportCount: c.reports.length,
        reasons,
        createdAt: c.createdAt,
      };
    }),
  });
}