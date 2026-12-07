import type { VercelRequest } from "@vercel/node";
import { verifyToken } from "@clerk/backend";

export async function getUserId(req: VercelRequest): Promise<string | null> {
  // Clerk keeps the sign-in in a cookie called __session on your site
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ")
    ? header.slice(7)
    : req.cookies?.__session;
  if (!token) return null;

  try {
    const result: any = await verifyToken(token, {
      secretKey: process.env.CLERK_SECRET_KEY,
    });
    // Depending on the version, the claims are returned directly or under .data
    const claims = result?.data ?? result;
    if (result?.errors) return null;
    return claims?.sub ?? null;
  } catch {
    return null;
  }
}