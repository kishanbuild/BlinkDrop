import { timingSafeEqual } from "node:crypto";
import { and, desc, eq, gt } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { accessChallenges } from "@/db/schema";
import { findDrop } from "@/features/vault/drop-store";
import { accessCookieName, mintAccessTicket } from "@/features/access/tickets";
import { clientIp, jsonError } from "@/lib/request";
import { createRateLimiter, sha256Hex } from "@/lib/url-security";

export const runtime = "nodejs";
const limiter = createRateLimiter(8, 60_000);
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const rate = limiter.check(clientIp(request)); if (!rate.allowed) return jsonError("Too many verification attempts.", 429);
  const { id } = await context.params; const drop = await findDrop(id); if (!drop || drop.accessMode !== "invite_only") return jsonError("Invite-only drop not found.", 404);
  let body: { email?: unknown; code?: unknown }; try { body = await request.json(); } catch { return jsonError("Email and code are required."); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : ""; const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!email || !/^\d{6}$/.test(code) || !drop.allowedEmails?.includes(email)) return jsonError("The email or verification code is invalid.", 403);
  const challenges = await db.select().from(accessChallenges).where(and(eq(accessChallenges.dropId, drop.shortId), eq(accessChallenges.email, email), eq(accessChallenges.kind, "email"), eq(accessChallenges.consumed, false), gt(accessChallenges.expiresAt, new Date()))).orderBy(desc(accessChallenges.createdAt)).limit(1);
  const challenge = challenges[0]; if (!challenge) return jsonError("The verification code expired. Request a new one.", 403);
  const expected = Buffer.from(challenge.challengeHash); const actual = Buffer.from(await sha256Hex(`${drop.id}:${email}:${code}`));
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return jsonError("The verification code is invalid.", 403);
  await db.update(accessChallenges).set({ consumed: true }).where(eq(accessChallenges.id, challenge.id));
  const response = NextResponse.json({ verified: true, expiresIn: 300 });
  response.cookies.set(accessCookieName(id), mintAccessTicket(id), { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", maxAge: 300, path: `/api/drops/${id}/content` });
  return response;
}
