import type { NextRequest } from "next/server";

export function clientIp(request: NextRequest): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

export function siteOrigin(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured && /^https?:\/\//.test(configured)) return configured.replace(/\/+$/, "");
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host") || request.nextUrl.host;
  const forwardedProtocol = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol = forwardedProtocol || (["localhost", "127.0.0.1", "0.0.0.0"].some((local) => host.startsWith(local)) ? "http" : "https");
  return `${protocol}://${host}`.replace(/\/+$/, "");
}

export function jsonError(error: string, status = 400, headers?: HeadersInit) {
  return Response.json({ error }, { status, headers });
}
