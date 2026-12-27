import { eq } from "drizzle-orm";
import { verifyAuthenticationResponse } from "@simplewebauthn/server";
import type { AuthenticationResponseJSON } from "@simplewebauthn/browser";
import { NextRequest,NextResponse } from "next/server";
import { db } from "@/db";
import { dropPasskeys } from "@/db/schema";
import { findDrop } from "@/features/vault/drop-store";
import { accessCookieName,mintAccessTicket,verifyAccessTicket } from "@/features/access/tickets";
import { clientIp,jsonError } from "@/lib/request";
import { createRateLimiter } from "@/lib/url-security";
export const runtime="nodejs";
const limiter=createRateLimiter(10,60_000);
export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}){
  const rate=limiter.check(clientIp(request));if(!rate.allowed)return jsonError("Too many passkey attempts.",429);
  const {id}=await context.params;const drop=await findDrop(id);if(!drop||drop.accessMode!=="passkey")return jsonError("Passkey drop not found.",404);
  const ticket=request.cookies.get(`blinkdrop_webauthn_${id}`)?.value;const expectedChallenge=ticket?.split(".")[0];if(!ticket||!expectedChallenge||!verifyAccessTicket(ticket,expectedChallenge))return jsonError("The WebAuthn challenge is missing or expired.",403);
  let assertion:AuthenticationResponseJSON;try{assertion=await request.json() as AuthenticationResponseJSON;}catch{return jsonError("Invalid WebAuthn assertion.");}
  const credential=(await db.select().from(dropPasskeys).where(eq(dropPasskeys.credentialId,assertion.id)).limit(1))[0];if(!credential||credential.dropId!==drop.shortId)return jsonError("This passkey is not registered for the drop.",403);
  try{
    const verification=await verifyAuthenticationResponse({response:assertion,expectedChallenge,expectedOrigin:process.env.WEBAUTHN_ORIGIN||request.nextUrl.origin,expectedRPID:process.env.WEBAUTHN_RP_ID||request.nextUrl.hostname,credential:{id:credential.credentialId,publicKey:new Uint8Array(Buffer.from(credential.publicKey,"base64url")),counter:credential.counter,transports:(credential.transports||[]) as ("usb"|"nfc"|"ble"|"internal"|"cable"|"hybrid")[]},requireUserVerification:true});
    if(!verification.verified)return jsonError("The passkey assertion was not verified.",403);
    await db.update(dropPasskeys).set({counter:verification.authenticationInfo.newCounter}).where(eq(dropPasskeys.id,credential.id));
    const response=NextResponse.json({verified:true,expiresIn:300});response.cookies.set(accessCookieName(id),mintAccessTicket(id),{httpOnly:true,sameSite:"strict",secure:process.env.NODE_ENV==="production",maxAge:300,path:`/api/drops/${id}/content`});return response;
  }catch{return jsonError("The passkey assertion could not be verified.",403);}
}
