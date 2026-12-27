import { generateRegistrationOptions } from "@simplewebauthn/server";
import { NextRequest, NextResponse } from "next/server";
import { mintAccessTicket } from "@/features/access/tickets";
import { clientIp, jsonError } from "@/lib/request";
import { createRateLimiter, generateShortId } from "@/lib/url-security";
export const runtime="nodejs";
const limiter=createRateLimiter(8,60_000);
export async function POST(request:NextRequest){
  const rate=limiter.check(clientIp(request));if(!rate.allowed)return jsonError("Too many passkey ceremonies.",429);
  if(process.env.NEXT_PUBLIC_ENABLE_WEBAUTHN_GATING!=="true"||!process.env.WEBAUTHN_RP_ID||!process.env.WEBAUTHN_ORIGIN)return jsonError("Passkey gating requires WebAuthn RP env vars and the access migration.",503);
  const options=await generateRegistrationOptions({rpName:process.env.WEBAUTHN_RP_NAME||"BlinkDrop",rpID:process.env.WEBAUTHN_RP_ID,userName:`creator-${generateShortId(8)}@blinkdrop.local`,userID:new TextEncoder().encode(generateShortId(16)),attestationType:"none",authenticatorSelection:{residentKey:"preferred",userVerification:"required"},timeout:60_000});
  const response=NextResponse.json({options});
  response.cookies.set("blinkdrop_webauthn_register",mintAccessTicket(options.challenge,300),{httpOnly:true,sameSite:"strict",secure:process.env.NODE_ENV==="production",maxAge:300,path:"/"});
  return response;
}
