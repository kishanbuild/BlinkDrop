import { NextRequest } from "next/server";
import { createDrop } from "@/features/vault/drop-store";
import { clientIp, jsonError, siteOrigin } from "@/lib/request";
import { createRateLimiter, generateShortId, validateShareTargetUrl } from "@/lib/url-security";

export const runtime = "nodejs";
const limiter = createRateLimiter(30, 60_000);

export async function POST(request: NextRequest) {
  const rate = limiter.check(clientIp(request));
  if (!rate.allowed) return jsonError("Rate limit exceeded. Please try again shortly.", 429, { "Retry-After": String(rate.retryAfterSeconds) });
  let body: { publicUrl?: unknown };
  try { body = await request.json(); } catch { return jsonError("Invalid JSON body."); }
  if (typeof body.publicUrl !== "string") return jsonError("publicUrl must be a valid URL string.");
  const validation = validateShareTargetUrl(body.publicUrl, { siteOrigin: siteOrigin(request), supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL, allowedHosts: (process.env.ALLOWED_REDIRECT_HOSTS || "").split(",").filter(Boolean) });
  if (!validation.ok) return jsonError(validation.error);
  const origin = siteOrigin(request);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const shortId = generateShortId(7);
    try {
      const drop = await createDrop({ shortId, originalUrl: validation.url, accessMode: "public" });
      return Response.json({ shortUrl: `${origin}/${drop.shortId}` });
    } catch (error) {
      if (attempt === 2) return jsonError(error instanceof Error ? error.message : "Failed to persist short URL.", 500);
    }
  }
  return jsonError("Could not allocate a unique short URL slug.", 500);
}
