import { NextRequest, NextResponse } from "next/server";
import { availability, claimDrop, findDrop } from "@/features/vault/drop-store";
import { siteOrigin } from "@/lib/request";
import { isValidShortSlug, validateShareTargetUrl } from "@/lib/url-security";

export const runtime = "nodejs";
const noIndex = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } as const;

function spentPage(state: string) {
  const title = state === "missing" ? "Drop not found" : `Drop ${state}`;
  const copy = state === "burned" ? "This link was opened its maximum number of times." : state === "revoked" ? "The creator revoked this drop and its encrypted object." : state === "expired" ? "Its retention window has ended. BlinkDrop does not restore expired drops." : "The short link is invalid or the drop has already been removed.";
  return new NextResponse(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width"><title>${title} · BlinkDrop</title><body style="margin:0;background:#09090b;color:#f4f4f5;font:16px system-ui;display:grid;place-items:center;min-height:100vh"><main style="max-width:480px;padding:40px"><p style="color:#a1a1aa;font:12px monospace;letter-spacing:.12em">BLINKDROP / ${state.toUpperCase()}</p><h1 style="font-size:36px;letter-spacing:-.04em">${title}</h1><p style="color:#a1a1aa;line-height:1.7">${copy}</p><a href="/" style="color:#f4f4f5">Create a new encrypted drop →</a></main></body></html>`, { status: state === "missing" ? 404 : 410, headers: { ...noIndex, "Content-Type": "text/html; charset=utf-8" } });
}

export async function GET(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  if (!isValidShortSlug(slug)) return spentPage("missing");
  const record = await findDrop(slug);
  if (!record) return spentPage("missing");
  let drop = record;
  if (!record.storagePath) {
    const claimed = await claimDrop(slug);
    if (!claimed.drop) return spentPage(claimed.state);
    drop = claimed.drop;
  } else if (availability(record) !== "available") return spentPage(availability(record));
  const validation = validateShareTargetUrl(drop.originalUrl, { siteOrigin: siteOrigin(request), supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL, allowedHosts: (process.env.ALLOWED_REDIRECT_HOSTS || "").split(",").filter(Boolean) });
  if (!validation.ok) return NextResponse.json({ error: "Stored redirect target failed security validation." }, { status: 403, headers: noIndex });
  return NextResponse.redirect(validation.url, { status: 302, headers: noIndex });
}
