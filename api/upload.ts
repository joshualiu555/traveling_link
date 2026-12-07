import type { VercelRequest, VercelResponse } from "@vercel/node";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { prisma } from "./_lib/db.js";
import { isEnded } from "./_lib/journey.js";
import { getUserId } from "./_lib/auth.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const body = req.body as HandleUploadBody;

  try {
    const jsonResponse = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        // Everyone uploading must be signed in
        const userId = await getUserId(req);
        if (!userId) throw new Error("Please sign in first");

        // Joining an existing journey: make sure the link is real and still running
        if (clientPayload && clientPayload !== "new") {
          const contribution = await prisma.contribution.findUnique({
            where: { token: clientPayload },
            include: { journey: true },
          });
          if (!contribution) throw new Error("Invalid link");

          const count = await prisma.contribution.count({
            where: { journeyId: contribution.journeyId, skipped: false },
          });
          if (isEnded(contribution.journey, count)) throw new Error("This journey has ended");
        }

        return {
          allowedContentTypes: ["image/jpeg", "image/png", "image/webp"],
          maximumSizeInBytes: 10 * 1024 * 1024, // 10 MB
          addRandomSuffix: true,
        };
      },
      onUploadCompleted: async () => {
        // nothing to do; we save the URL when the contribution is submitted
      },
    });

    return res.status(200).json(jsonResponse);
  } catch (error) {
    return res.status(400).json({ error: (error as Error).message });
  }
}