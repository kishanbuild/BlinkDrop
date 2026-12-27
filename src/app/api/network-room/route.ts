import { NextRequest } from "next/server";
import { clientIp, jsonError } from "@/lib/request";
import { createRateLimiter, deriveNetworkRoom } from "@/lib/url-security";
const limiter = createRateLimiter(20, 60_000);
export async function GET(request: NextRequest) {
  const rate = limiter.check(clientIp(request)); if (!rate.allowed) return jsonError("Too many room lookups.", 429);
  const room = await deriveNetworkRoom(clientIp(request), process.env.ROOM_HASH_SECRET || "local-development-room-salt");
  return Response.json({ room, realtime: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY), notice: "Only a salted network hash is returned; raw IP addresses are never sent to peers." }, { headers: { "Cache-Control": "private, no-store" } });
}
