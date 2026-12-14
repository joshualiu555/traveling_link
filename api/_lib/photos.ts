import { del, head } from "@vercel/blob";
import { prisma } from "./db.js";

// The browser picks a random name in this shape; the server records who asked for it
export const PHOTO_PATH = /^photos\/[A-Za-z0-9_-]{21}\.(jpg|png|webp)$/;

export const UPLOADS_PER_HOUR = 20;
const UNUSED_UPLOAD_LIFETIME_MS = 24 * 60 * 60 * 1000;

export type ClaimedPhoto = { pathname: string; url: string };

// Check that a photo was uploaded by this person, to our own store, and hasn't been
// used in a post yet. Returns the real URL of the file, or null if it can't be used.
export async function claimPhoto(userId: string, rawPath: unknown): Promise<ClaimedPhoto | null> {
  if (typeof rawPath !== "string") return null;
  const photoPath = rawPath.replace(/^\//, "");
  if (!PHOTO_PATH.test(photoPath)) return null;

  const upload = await prisma.upload.findUnique({ where: { pathname: photoPath } });
  if (!upload || upload.userId !== userId || upload.used) return null;

  try {
    const blob = await head(photoPath);
    return { pathname: photoPath, url: blob.url };
  } catch {
    // The upload never finished
    return null;
  }
}

// Delete a photo that won't be posted after all. If another request has
// already posted it, its record is marked used and the file is left alone.
export async function discardPhoto(pathname: string) {
  const unused = await prisma.upload.deleteMany({ where: { pathname, used: false } });
  if (unused.count === 0) return;
  try {
    await del(pathname);
  } catch {
    // already gone
  }
}

// Delete a batch of photos that were uploaded but never posted
export async function sweepUnusedUploads() {
  const stale = await prisma.upload.findMany({
    where: { used: false, createdAt: { lt: new Date(Date.now() - UNUSED_UPLOAD_LIFETIME_MS) } },
    select: { pathname: true },
    take: 20,
  });
  if (stale.length === 0) return;

  // Re-check "unused" as we delete the records, in case one was just posted
  const pathnames = stale.map((u) => u.pathname);
  const gone: string[] = [];
  for (const pathname of pathnames) {
    const unused = await prisma.upload.deleteMany({ where: { pathname, used: false } });
    if (unused.count === 1) gone.push(pathname);
  }
  if (gone.length === 0) return;
  try {
    await del(gone);
  } catch (err) {
    console.error("Couldn't delete unused uploads:", err);
  }
}
