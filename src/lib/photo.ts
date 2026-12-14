import { upload } from "@vercel/blob/client";
import { nanoid } from "nanoid";

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// Upload a photo under a random name. The server records that this person owns it,
// and the returned pathname is what gets sent with the post.
// `journey` is the link's token when joining, or "new" when starting a journey.
export async function uploadPhoto(
  file: File,
  journey: string,
  headers: Record<string, string>
): Promise<string> {
  const ext = EXTENSIONS[file.type];
  if (!ext) throw new Error("Please choose a JPEG, PNG or WebP photo");

  const blob = await upload(`photos/${nanoid()}.${ext}`, file, {
    access: "public",
    handleUploadUrl: "/api/upload",
    clientPayload: journey,
    headers,
  });
  return blob.pathname;
}
