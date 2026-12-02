import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import {
  isValidShortSlug,
  validateShareTargetUrl,
} from "@/lib/url-security";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  if (!isValidShortSlug(slug)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const supabase = createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Short URL storage is not configured." },
      { status: 503 }
    );
  }

  try {
    const { data, error } = await supabase
      .from("short_urls")
      .select("original_url")
      .eq("short_id", slug)
      .single();

    if (error || !data?.original_url) {
      return NextResponse.json(
        { error: "Short URL not found" },
        { status: 404 }
      );
    }

    const extraHosts = (process.env.ALLOWED_REDIRECT_HOSTS || "")
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean);

    const validation = validateShareTargetUrl(data.original_url, {
      siteOrigin:
        process.env.NEXT_PUBLIC_SITE_URL?.trim() || req.nextUrl.origin,
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim(),
      allowedHosts: extraHosts,
    });

    if (!validation.ok) {
      return NextResponse.json(
        { error: "Stored redirect target failed security validation." },
        { status: 403 }
      );
    }

    return NextResponse.redirect(validation.url, {
      status: 302,
      headers: {
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to resolve short URL" },
      { status: 500 }
    );
  }
}
