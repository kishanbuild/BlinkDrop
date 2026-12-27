import { NextRequest, NextResponse } from "next/server";
export async function GET(request: NextRequest) {
  return NextResponse.rewrite(new URL(`/share-target-ui${request.nextUrl.search}`, request.url));
}
export async function POST() {
  return Response.json({ error: "OS file sharing requires the production service worker. Install the production PWA, then share again. In development, use the file picker instead." }, { status: 503, headers: { "Cache-Control": "no-store" } });
}
