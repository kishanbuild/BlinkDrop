import { timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { db } from "@/db";
import { shortUrls } from "@/db/schema";
import { findDrop } from "@/features/vault/drop-store";
import { deleteObject } from "@/features/vault/storage";
import { clientIp, jsonError } from "@/lib/request";
import { createRateLimiter, sha256Hex } from "@/lib/url-security";

export const runtime = "nodejs";
const limiter = createRateLimiter(10, 60_000);
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const rate = limiter.check(clientIp(request));
  if (!rate.allowed) return jsonError("Too many revoke attempts.", 429, { "Retry-After": String(rate.retryAfterSeconds) });
  const { id } = await context.params;
  const drop = await findDrop(id);
  if (!drop?.deleteTokenHash) return jsonError("Drop not found or cannot be revoked.", 404);
  let token: unknown;
  try { token = (await request.json() as { deleteToken?: unknown }).deleteToken; } catch { return jsonError("A creator delete token is required."); }
  if (typeof token !== "string") return jsonError("A creator delete token is required.");
  const actual = Buffer.from(await sha256Hex(token)); const expected = Buffer.from(drop.deleteTokenHash);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return jsonError("The creator delete token is invalid.", 403);
  await db.update(shortUrls).set({ revokedAt: new Date() }).where(eq(shortUrls.shortId, id));
  if (drop.storagePath) await deleteObject(drop.storagePath, drop.storageProvider === "supabase" ? "supabase" : "local");
  return Response.json({ revoked: true }, { headers: { "Cache-Control": "no-store" } });
}
