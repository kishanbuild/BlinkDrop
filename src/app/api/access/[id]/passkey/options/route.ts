import { eq } from "drizzle-orm";
import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { NextRequest,NextResponse } from "next/server";
import { db } from "@/db";
import { dropPasskeys } from "@/db/schema";
import { findDrop } from "@/features/vault/drop-store";
import { mintAccessTicket } from "@/features/access/tickets";
import { clientIp,jsonError } from "@/lib/request";
import { createRateLimiter } from "@/lib/url-security";
export const runtime="nodejs";
const limiter=createRateLimiter(10,60_000);
export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}){
  const rate=limiter.check(clientIp(request));if(!rate.allowed)return jsonError("Too many passkey attempts.",429);
  const {id}=await context.params;const drop=await findDrop(id);if(!drop||drop.accessMode!=="passkey")return jsonError("Passkey drop not found.",404);
  const credentials=await db.select().from(dropPasskeys).where(eq(dropPasskeys.dropId,drop.shortId));if(!credentials.length)return jsonError("No creator passkey is registered for this drop.",410);
  const options=await generateAuthenticationOptions({rpID:process.env.WEBAUTHN_RP_ID||request.nextUrl.hostname,allowCredentials:credentials.map((credential)=>({id:credential.credentialId,transports:(credential.transports||[]) as ("usb"|"nfc"|"ble"|"internal"|"cable"|"hybrid")[]})),userVerification:"required",timeout:60_000});
  const response=NextResponse.json({options});response.cookies.set(`blinkdrop_webauthn_${id}`,mintAccessTicket(options.challenge,300),{httpOnly:true,sameSite:"strict",secure:process.env.NODE_ENV==="production",maxAge:300,path:"/"});return response;
}
