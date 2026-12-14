import { del } from "@vercel/blob";
import { prisma } from "./db.js";

export const HIDE_AFTER_REPORTS = 3;

export const REPORT_REASONS = [
  "inappropriate",
  "harassment",
  "spam",
  "copyright",
  "illegal",
] as const;

// Wipe a contribution's content for good, including its photo file.
// The row stays so the route still connects the people before and after it.
export async function removeContribution(id: string, photoUrl: string | null) {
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
      city: null,
      country: null,
    },
  });
}