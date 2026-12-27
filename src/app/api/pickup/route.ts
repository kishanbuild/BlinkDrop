import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { db } from "@/db";
import { shortUrls } from "@/db/schema";
import { availability } from "@/features/vault/drop-store";
import { clientIp, jsonError, siteOrigin } from "@/lib/request";
import { createRateLimiter } from "@/lib/url-security";
const limiter = createRateLimiter(12, 60_000);
export async function POST(request: NextRequest) {
  const rate = limiter.check(clientIp(request)); if (!rate.allowed) return jsonError("Too many pickup attempts.", 429);
  let code: unknown; try { code = (await request.json() as { code?: unknown }).code; } catch { return jsonError("Enter a six-digit pickup code."); }
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) return jsonError("Enter a six-digit pickup code.");
  const drop = (await db.select().from(shortUrls).where(eq(shortUrls.pickupCode, code)).limit(1))[0];
  if (!drop || drop.accessMode === "e2ee_fragment" || availability(drop) !== "available") return jsonError("No available drop matches that code.", 404);
  return Response.json({ shortUrl: `${siteOrigin(request)}/${drop.shortId}`, accessMode: drop.accessMode }, { headers: { "Cache-Control": "no-store" } });
}
