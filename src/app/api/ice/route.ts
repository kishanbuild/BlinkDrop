export const dynamic = "force-dynamic";
export async function GET() {
  const iceServers: RTCIceServer[] = [{ urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] }];
  const turn = process.env.NEXT_PUBLIC_TURN_URLS?.split(",").map((value) => value.trim()).filter(Boolean);
  if (turn?.length && process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL) iceServers.push({ urls: turn, username: process.env.TURN_USERNAME, credential: process.env.TURN_CREDENTIAL });
  return Response.json({ iceServers, relayConfigured: iceServers.length > 1, notice: iceServers.length > 1 ? "TURN credentials are short-lived only if your provider makes them so; rotate static credentials." : "Public STUN only. Strict NATs may require a TURN relay." }, { headers: { "Cache-Control": "private, no-store" } });
}
