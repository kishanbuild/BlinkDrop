const BASE62_ALPHABET =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

export const RESERVED_SLUGS = new Set([
  "api",
  "code-snippets",
  "txt-share",
  "open",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
  "site.webmanifest",
  "enc.js",
  "_next",
]);

/**
 * Generates a cryptographically random URL-safe base62 slug without external deps.
 */
export function generateShortId(length = 7): string {
  const bytes = new Uint8Array(length * 2);
  let result = "";

  while (result.length < length) {
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < bytes.length && result.length < length; i++) {
      // Rejection sampling below 248 (4 * 62) eliminates modulo bias.
      if (bytes[i] < 248) {
        result += BASE62_ALPHABET[bytes[i] % 62];
      }
    }
  }

  return result;
}

export function isValidShortSlug(slug: string | undefined | null): slug is string {
  if (!slug || typeof slug !== "string") return false;
  if (RESERVED_SLUGS.has(slug.toLowerCase())) return false;
  return /^[A-Za-z0-9_-]{4,16}$/.test(slug);
}

/**
 * Blocks loopback, RFC1918 private networks, link-local metadata endpoints, and .local/.internal names.
 */
export function isPrivateOrReservedHost(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();

  if (
    host === "localhost" ||
    host === "::1" ||
    host === "::" ||
    host === "0.0.0.0" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }

  // IPv6 private / link-local / ULA / IPv4-mapped ranges
  if (host.includes(":")) {
    if (
      host.startsWith("fe80:") ||
      host.startsWith("fc") ||
      host.startsWith("fd") ||
      host.startsWith("::ffff:127.") ||
      host.startsWith("::ffff:10.") ||
      host.startsWith("::ffff:192.168.") ||
      host.startsWith("::ffff:169.254.")
    ) {
      return true;
    }
    return false;
  }

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!ipv4Match) return false;

  const octets = ipv4Match.slice(1).map((n) => Number(n));
  if (octets.some((n) => Number.isNaN(n) || n > 255)) return true;

  const [a, b] = octets;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;

  return false;
}

export interface ShareTargetValidationOptions {
  siteOrigin?: string;
  supabaseUrl?: string;
  allowedHosts?: string[];
}

export type ShareTargetValidationResult =
  | { ok: true; url: string }
  | { ok: false; error: string };

function safeParseUrl(value: string | undefined): URL | null {
  if (!value) return null;
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

/**
 * Validates and restricts URLs accepted by `/api/short-url` and redirected by `/[slug]`
 * to prevent open redirects, `javascript:` XSS URIs, credential smuggling, and SSRF.
 */
export function validateShareTargetUrl(
  rawUrl: string,
  options: ShareTargetValidationOptions = {}
): ShareTargetValidationResult {
  if (typeof rawUrl !== "string") {
    return { ok: false, error: "Target URL must be a string." };
  }

  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) {
    return { ok: false, error: "Target URL is empty or exceeds 2048 characters." };
  }

  const siteUrl = safeParseUrl(options.siteOrigin);
  const supabaseUrl = safeParseUrl(options.supabaseUrl);

  let parsed: URL;
  try {
    parsed = trimmed.startsWith("/")
      ? siteUrl
        ? new URL(trimmed, siteUrl)
        : (() => {
            throw new Error("Relative URL requires siteOrigin");
          })()
      : new URL(trimmed);
  } catch {
    return { ok: false, error: "Invalid target URL format." };
  }

  const isLocalSiteOrigin =
    Boolean(siteUrl) &&
    (siteUrl!.hostname === "localhost" || siteUrl!.hostname === "127.0.0.1");

  const allowedProtocol =
    parsed.protocol === "https:" ||
    (parsed.protocol === "http:" &&
      isLocalSiteOrigin &&
      parsed.hostname === siteUrl!.hostname);

  if (!allowedProtocol) {
    return { ok: false, error: "Only HTTPS share URLs are permitted." };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: "Embedded credentials are not allowed in URLs." };
  }

  const targetHost = parsed.hostname.toLowerCase();
  const sameSiteOrigin = Boolean(siteUrl && targetHost === siteUrl.hostname.toLowerCase());

  if (isPrivateOrReservedHost(targetHost) && !(isLocalSiteOrigin && sameSiteOrigin)) {
    return { ok: false, error: "Private or loopback target hosts are not permitted." };
  }

  const extraAllowedHosts = new Set(
    (options.allowedHosts ?? []).map((h) => h.trim().toLowerCase()).filter(Boolean)
  );

  if (supabaseUrl && targetHost === supabaseUrl.hostname.toLowerCase()) {
    if (!parsed.pathname.includes("/storage/v1/object/")) {
      return { ok: false, error: "Supabase URLs must target storage objects." };
    }
    return { ok: true, url: parsed.toString() };
  }

  if (sameSiteOrigin && parsed.pathname === "/open") {
    return { ok: true, url: parsed.toString() };
  }

  if (extraAllowedHosts.has(targetHost)) {
    return { ok: true, url: parsed.toString() };
  }

  // Fallback for standard Supabase storage URLs when NEXT_PUBLIC_SUPABASE_URL isn't passed explicitly
  if (
    !supabaseUrl &&
    targetHost.endsWith(".supabase.co") &&
    parsed.pathname.startsWith("/storage/v1/object/public/")
  ) {
    return { ok: true, url: parsed.toString() };
  }

  return {
    ok: false,
    error: "Target URL host is not in the allowed storage or viewer origins.",
  };
}

/**
 * Generates a collision-resistant, path-safe storage filename that works cleanly even for extensionless files.
 */
export function sanitizeStorageFilename(originalName: string, randomTag?: string): string {
  const leaf = originalName.split(/[\\/]/).pop()?.trim() || "file";
  const lastDot = leaf.lastIndexOf(".");
  const hasExt = lastDot > 0 && lastDot < leaf.length - 1;

  const rawBase = hasExt ? leaf.slice(0, lastDot) : leaf;
  const rawExt = hasExt ? leaf.slice(lastDot + 1) : "";

  const cleanBase = rawBase
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "file";

  const cleanExt = rawExt
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 12);

  const suffix = randomTag || generateShortId(8);
  const dateStamp = new Date().toISOString().split("T")[0];

  return cleanExt
    ? `${cleanBase}-${suffix}-${dateStamp}.${cleanExt}`
    : `${cleanBase}-${suffix}-${dateStamp}`;
}

export interface RateLimiter {
  check(key: string): { allowed: boolean; remaining: number; retryAfterSeconds: number };
}

/**
 * Lightweight sliding-window in-memory rate limiter suitable for edge/serverless instances.
 */
export function createRateLimiter(maxRequests: number, windowMs: number): RateLimiter {
  const hits = new Map<string, number[]>();

  return {
    check(key: string) {
      const now = Date.now();
      const cutoff = now - windowMs;
      const recent = (hits.get(key) ?? []).filter((ts) => ts > cutoff);

      if (recent.length >= maxRequests) {
        const retryAfterMs = Math.max(1000, recent[0] + windowMs - now);
        hits.set(key, recent);
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
        };
      }

      recent.push(now);
      hits.set(key, recent);
      return {
        allowed: true,
        remaining: maxRequests - recent.length,
        retryAfterSeconds: 0,
      };
    },
  };
}
