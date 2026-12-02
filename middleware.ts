import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  // Ensure short links and decrypt viewer responses are never cached across shared proxies
  if (request.nextUrl.pathname === "/open") {
    response.headers.set("Cache-Control", "no-store");
  }
  return response;
}

export const config = {
  matcher: ["/open"],
};
