import OpenAI from "openai";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

type CheckResult = { flagged: boolean; categories: string[] };

// Check text and/or a photo. Returns whether it was flagged, and why.
export async function checkContent({
  text,
  imageUrl,
}: {
  text?: string | null;
  imageUrl?: string | null;
}): Promise<CheckResult> {
  const input: OpenAI.Moderations.ModerationMultiModalInput[] = [];
  if (text && text.trim()) input.push({ type: "text", text });
  if (imageUrl) input.push({ type: "image_url", image_url: { url: imageUrl } });
  if (input.length === 0) return { flagged: false, categories: [] };

  try {
    const res = await client.moderations.create({
      model: "omni-moderation-latest",
      input,
    });

    const categories = new Set<string>();
    for (const result of res.results) {
      for (const [name, isFlagged] of Object.entries(result.categories)) {
        if (isFlagged) categories.add(name);
      }
    }
    return {
      flagged: res.results.some((r) => r.flagged),
      categories: [...categories],
    };
  } catch (err) {
    // If the check itself fails (outage, bad key), let the post through.
    // Reports and your admin page are the backup.
    console.error("Moderation check failed:", err);
    return { flagged: false, categories: [] };
  }
}