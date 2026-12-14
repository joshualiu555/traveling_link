import type { VercelRequest, VercelResponse } from "@vercel/node";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { prisma } from "./_lib/db.js";
import { isEnded } from "./_lib/journey.js";
import { getUserId } from "./_lib/auth.js";
import { PHOTO_PATH, UPLOADS_PER_HOUR, sweepUnusedUploads } from "./_lib/photos.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const body = req.body as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        // Everyone uploading must be signed in
        const userId = await getUserId(req);
        if (!userId) throw new Error("Please sign in first");

        if (!PHOTO_PATH.test(pathname)) {
          throw new Error("That photo couldn't be uploaded. Please try again.");
        }

        const recent = await prisma.upload.count({
          where: { userId, createdAt: { gt: new Date(Date.now() - 60 * 60 * 1000) } },
        });
        if (recent >= UPLOADS_PER_HOUR) {
          throw new Error("You've uploaded a lot of photos recently. Please try again later.");
        }

        // Joining an existing journey: make sure this person can actually post there
        if (clientPayload && clientPayload !== "new") {
          const contribution = await prisma.contribution.findUnique({
            where: { token: clientPayload },
            include: { journey: true },
          });
          if (!contribution) throw new Error("Invalid link");

          const journey = contribution.journey;
          const count = await prisma.contribution.count({ where: { journeyId: journey.id } });
          if (isEnded(journey, count)) throw new Error("This journey has ended");

          const mine = await prisma.contribution.findUnique({
            where: { journeyId_userId: { journeyId: journey.id, userId } },
          });
          if (mine) throw new Error("You're already part of this journey");

          const used = await prisma.contribution.count({ where: { parentId: contribution.id } });
          if (journey.maxChildren !== null && used >= journey.maxChildren) {
            throw new Error("This link has already been passed on to the maximum number of people");
          }
        }

        // Remember who this file belongs to, so only they can post it
        await prisma.upload.create({ data: { pathname, userId } });

        // Tidy up photos other people uploaded but never posted
        await sweepUnusedUploads().catch((err) => console.error("Upload sweep failed:", err));

        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],
          maximumSizeInBytes: 10 * 1024 * 1024, // 10 MB
          addRandomSuffix: false,
          allowOverwrite: false,
          validUntil: Date.now() + 10 * 60 * 1000,
        };
      },
      onUploadCompleted: async () => {
        // nothing to do; we save the URL when the contribution is submitted
      },
    });

    return res.status(200).json(jsonResponse);
  } catch (error) {
    const message =
      (error as { code?: string })?.code === "P2002"
        ? "That photo couldn't be uploaded. Please try again."
        : (error as Error).message;
    return res.status(400).json({ error: message });
  }
}
