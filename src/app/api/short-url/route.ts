import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase-server";
import {
  createRateLimiter,
  generateShortId,
  validateShareTargetUrl,
} from "@/lib/url-security";

const limiter = createRateLimiter(30, 60_000);

function resolveClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

function resolveShortBaseUrl(req: NextRequest): string {
  const configured =
    process.env.NEXT_PUBLIC_SHORT_URL_BASE?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured && /^https?:\/\//.test(configured)) {
    return configured.replace(/\/+$/, "");
  }
  return req.nextUrl.origin.replace(/\/+$/, "");
}

export async function POST(req: NextRequest) {
  const ip = resolveClientIp(req);
  const rateCheck = limiter.check(ip);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
      }
    );
  }

  let body: { publicUrl?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof body.publicUrl !== "string") {
    return NextResponse.json(
      { error: "publicUrl must be a valid URL string." },
      { status: 400 }
    );
  }

  const extraHosts = (process.env.ALLOWED_REDIRECT_HOSTS || "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);

  const validation = validateShareTargetUrl(body.publicUrl, {
    siteOrigin:
      process.env.NEXT_PUBLIC_SITE_URL?.trim() || req.nextUrl.origin,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim(),
    allowedHosts: extraHosts,
  });

  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const supabase = createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Short URL database is not configured." },
      { status: 503 }
    );
  }

  const baseUrl = resolveShortBaseUrl(req);

  for (let attempt = 0; attempt < 3; attempt++) {
    const shortId = generateShortId(7);
    const { error } = await supabase
      .from("short_urls")
      .insert([{ short_id: shortId, original_url: validation.url }]);

    if (!error) {
      return NextResponse.json({ shortUrl: `${baseUrl}/${shortId}` });
    }

    // Retry only on unique constraint collisions
    if (error.code !== "23505") {
      return NextResponse.json(
        { error: "Failed to persist short URL." },
        { status: 500 }
      );
    }
  }

  return NextResponse.json(
    { error: "Could not allocate a unique short URL slug. Please retry." },
    { status: 500 }
  );
}
