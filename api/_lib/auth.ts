import type { VercelRequest } from "@vercel/node";
import { verifyToken } from "@clerk/backend";

// Only accept sign-in tokens issued to pages on this same site
function authorizedParties(req: VercelRequest) {
  const raw = req.headers["x-forwarded-host"] ?? req.headers.host;
  const host = String(Array.isArray(raw) ? raw[0] : raw ?? "").split(",")[0].trim();
  return host ? [`https://${host}`, `http://${host}`] : undefined;
}

export async function getUserId(req: VercelRequest): Promise<string | null> {
  // The browser sends a fresh token in the Authorization header; Clerk's __session cookie is the fallback
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ")
    ? header.slice(7)
    : req.cookies?.__session;
  if (!token) return null;

  try {
    const claims = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY,
      authorizedParties: authorizedParties(req),
    });
    return claims.sub ?? null;
  } catch {
    return null;
  }
}
