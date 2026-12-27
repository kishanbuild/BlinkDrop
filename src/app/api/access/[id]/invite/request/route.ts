import { NextRequest } from "next/server";
import { db } from "@/db";
import { accessChallenges } from "@/db/schema";
import { findDrop } from "@/features/vault/drop-store";
import { clientIp, jsonError } from "@/lib/request";
import { createRateLimiter, generatePickupCode, sha256Hex } from "@/lib/url-security";

export const runtime = "nodejs";
const limiter = createRateLimiter(5, 60_000);
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const rate = limiter.check(clientIp(request)); if (!rate.allowed) return jsonError("Too many code requests.", 429, { "Retry-After": String(rate.retryAfterSeconds) });
  if (process.env.NEXT_PUBLIC_ENABLE_EMAIL_INVITES !== "true" || !process.env.RESEND_API_KEY || !process.env.INVITE_FROM_EMAIL) return jsonError("Email invites require RESEND_API_KEY, INVITE_FROM_EMAIL and the access migration.", 503);
  const { id } = await context.params; const drop = await findDrop(id);
  if (!drop || drop.accessMode !== "invite_only") return jsonError("Invite-only drop not found.", 404);
  let email: unknown; try { email = (await request.json() as { email?: unknown }).email; } catch { return jsonError("Enter your invited email."); }
  if (typeof email !== "string") return jsonError("Enter your invited email.");
  const normalized = email.trim().toLowerCase();
  if (!drop.allowedEmails?.includes(normalized)) return jsonError("If that address is invited, a verification code has been sent.");
  const code = generatePickupCode(); const challengeHash = await sha256Hex(`${drop.id}:${normalized}:${code}`);
  await db.insert(accessChallenges).values({ dropId: drop.shortId, kind: "email", email: normalized, challengeHash, expiresAt: new Date(Date.now() + 600_000) });
  const response = await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: process.env.INVITE_FROM_EMAIL, to: [normalized], subject: `${code} · Your BlinkDrop verification code`, text: `Your BlinkDrop code is ${code}. It expires in 10 minutes. It authorizes one invited drop; BlinkDrop staff cannot decrypt #k= drops.` }) });
  if (!response.ok) return jsonError("The email provider rejected the verification message. No access was granted.", 502);
  return Response.json({ sent: true, expiresIn: 600 }, { headers: { "Cache-Control": "no-store" } });
}
