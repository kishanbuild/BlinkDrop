import { NextRequest } from "next/server";
import { verifyRegistrationResponse } from "@simplewebauthn/server";
import type { RegistrationResponseJSON } from "@simplewebauthn/browser";
import { db } from "@/db";
import { dropPasskeys } from "@/db/schema";
import { verifyAccessTicket } from "@/features/access/tickets";
import { createDrop, hasDatabase, ACCESS_MODES, type AccessMode } from "@/features/vault/drop-store";
import { isServerlessReadOnly, putObject, storageProvider } from "@/features/vault/storage";
import { createStoragePath, GLOBAL_DROP_LIMIT } from "@/lib/share";
import { clientIp, jsonError, siteOrigin } from "@/lib/request";
import { createRateLimiter, generatePickupCode, generateShortId, sha256Hex } from "@/lib/url-security";

export const runtime = "nodejs";
const limiter = createRateLimiter(12, 60_000);
const TTL: Record<string, number | null> = { "1h": 3_600_000, "24h": 86_400_000, "7d": 604_800_000, "30d": 2_592_000_000, never: null };

export async function POST(request: NextRequest) {
  const rate = limiter.check(clientIp(request));
  if (!rate.allowed) return jsonError("Upload rate limit reached. Try again shortly.", 429, { "Retry-After": String(rate.retryAfterSeconds) });
  let form: FormData;
  try { form = await request.formData(); } catch { return jsonError("Expected an encrypted multipart envelope."); }
  const file = form.get("file");
  if (!(file instanceof File)) return jsonError("No payload was provided.");
  if (file.size <= 0 || file.size > GLOBAL_DROP_LIMIT + 1024) return jsonError("The Global Link ceiling is 50 MB.", 413);
  const encrypted = form.get("encrypted") === "true";
  const accessMode = String(form.get("accessMode") || (encrypted ? "e2ee_fragment" : "public")) as AccessMode;
  if (!ACCESS_MODES.includes(accessMode)) return jsonError("Unsupported access mode.");
  if (accessMode === "passkey" && process.env.NEXT_PUBLIC_ENABLE_WEBAUTHN_GATING !== "true") return jsonError("Passkey gating is not configured on this deployment.", 503);
  if (accessMode === "invite_only" && (process.env.NEXT_PUBLIC_ENABLE_EMAIL_INVITES !== "true" || !process.env.RESEND_API_KEY)) return jsonError("Email invites are not configured on this deployment.", 503);
  const ttl = String(form.get("ttl") || "24h");
  if (!(ttl in TTL)) return jsonError("Unsupported expiration.");
  const burn = form.get("burn") === "true";
  const encryptedName = encrypted ? "sealed.blinkdrop" : file.name;
  const storagePath = createStoragePath(encryptedName, encrypted);
  const provider = storageProvider();
  if (isServerlessReadOnly() && (!hasDatabase() || provider !== "supabase")) {
    return jsonError(
      "Cloud storage or database is not configured on this deployment. Add DATABASE_URL, NEXT_PUBLIC_SUPABASE_URL, and SUPABASE_SERVICE_ROLE_KEY in Vercel Environment Variables and redeploy.",
      503,
    );
  }
  let registeredPasskey: { id: string; publicKey: Uint8Array; counter: number; transports?: string[] } | undefined;
  if (accessMode === "passkey") {
    const ticket = request.cookies.get("blinkdrop_webauthn_register")?.value; const expectedChallenge = ticket?.split(".")[0];
    if (!ticket || !expectedChallenge || !verifyAccessTicket(ticket, expectedChallenge)) return jsonError("The creator passkey challenge is missing or expired.", 403);
    try {
      const credential = JSON.parse(String(form.get("passkeyRegistration") || "")) as RegistrationResponseJSON;
      const verification = await verifyRegistrationResponse({ response: credential, expectedChallenge, expectedOrigin: process.env.WEBAUTHN_ORIGIN || request.nextUrl.origin, expectedRPID: process.env.WEBAUTHN_RP_ID || request.nextUrl.hostname, requireUserVerification: true });
      if (!verification.verified || !verification.registrationInfo) return jsonError("The creator passkey was not verified.", 403);
      registeredPasskey = verification.registrationInfo.credential;
    } catch { return jsonError("Creator passkey registration failed. No drop was uploaded.", 403); }
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  try { await putObject(storagePath, bytes, provider); } catch (error) { return jsonError(error instanceof Error ? error.message : "Storage upload failed.", 503); }
  const shortId = generateShortId(7);
  const deleteToken = generateShortId(32);
  const deleteTokenHash = await sha256Hex(deleteToken);
  const expiresAt = TTL[ttl] === null ? null : new Date(Date.now() + (TTL[ttl] ?? 86_400_000));
  const pickupCode = accessMode === "e2ee_fragment" ? null : generatePickupCode();
  const allowedEmails = accessMode === "invite_only" ? String(form.get("allowedEmails") || "").split(",").map((value) => value.trim().toLowerCase()).filter((value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) : null;
  if (accessMode === "invite_only" && !allowedEmails?.length) return jsonError("Add at least one valid invited email.", 400);
  const origin = siteOrigin(request);
  const originalUrl = `${origin}/open?src=${encodeURIComponent(`${origin}/api/drops/${shortId}/content`)}`;
  try {
    const drop = await createDrop({ shortId, originalUrl, expiresAt, maxOpens: burn ? 1 : null, storagePath, storageProvider: provider, deleteTokenHash, pickupCode, accessMode, allowedEmails, wrappedKeyOrPolicy: encrypted ? null : { name: file.name, type: file.type || "application/octet-stream" } });
    if (registeredPasskey) await db.insert(dropPasskeys).values({ dropId: drop.shortId, credentialId: registeredPasskey.id, publicKey: Buffer.from(registeredPasskey.publicKey).toString("base64url"), counter: registeredPasskey.counter, rpId: process.env.WEBAUTHN_RP_ID || request.nextUrl.hostname, transports: registeredPasskey.transports || null });
    return Response.json({ id: drop.shortId, shortUrl: `${origin}/${drop.shortId}`, sourceUrl: `${origin}/api/drops/${drop.shortId}/content`, expiresAt: drop.expiresAt?.toISOString() ?? null, accessMode: drop.accessMode, deleteToken, pickupCode: drop.pickupCode, storageProvider: provider }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message =
      error instanceof Error && messageIsConfig(error.message)
        ? error.message
        : "The object uploaded, but short-link persistence failed. Verify the database migration and retry.";
    return jsonError(message, messageIsConfig(message) ? 503 : 500);
  }
}

function messageIsConfig(message: string): boolean {
  return message.includes("not configured on this deployment");
}
