const BASE62_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
export const RESERVED_SLUGS = new Set(["api", "code-snippets", "txt-share", "open", "nearby", "security", "offline", "share-target", "transfer", "alternatives", "use-cases", "favicon.ico", "robots.txt", "sitemap.xml", "manifest.webmanifest", "site.webmanifest", "sw.js", "_next"]);

export function generateShortId(length = 7): string {
  const bytes = new Uint8Array(length * 2);
  let result = "";
  while (result.length < length) {
    globalThis.crypto.getRandomValues(bytes);
    for (const byte of bytes) {
      if (byte < 248 && result.length < length) result += BASE62_ALPHABET[byte % 62];
    }
  }
  return result;
}

export function isValidShortSlug(slug: string): boolean {
  return /^[A-Za-z0-9_-]{4,16}$/.test(slug) && !RESERVED_SLUGS.has(slug.toLowerCase());
}

export function isPrivateOrReservedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (["localhost", "localhost.localdomain", "metadata.google.internal"].includes(host) || host.endsWith(".local") || host.endsWith(".internal")) return true;
  if (host === "::1" || host === "::" || host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd")) return true;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    const octets = host.split(".").map(Number);
    if (octets.some((part) => Number.isNaN(part) || part > 255)) return true;
    const [a = 0, b = 0] = octets;
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
  }
  return false;
}

export function validateShareTargetUrl(input: string, options: { siteOrigin?: string; supabaseUrl?: string; allowedHosts?: string[] }): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > 2048) return { ok: false, error: "Target URL is empty or exceeds 2048 characters." };
  let siteUrl: URL | undefined;
  let supabaseUrl: URL | undefined;
  try { if (options.siteOrigin) siteUrl = new URL(options.siteOrigin); } catch { siteUrl = undefined; }
  try { if (options.supabaseUrl) supabaseUrl = new URL(options.supabaseUrl); } catch { supabaseUrl = undefined; }
  let parsed: URL;
  try {
    if (trimmed.startsWith("/")) {
      if (!siteUrl) throw new Error("Relative URL requires siteOrigin");
      parsed = new URL(trimmed, siteUrl);
    } else parsed = new URL(trimmed);
  } catch { return { ok: false, error: "Invalid target URL format." }; }
  const localSite = Boolean(siteUrl && ["localhost", "127.0.0.1"].includes(siteUrl.hostname));
  const protocolOk = parsed.protocol === "https:" || (parsed.protocol === "http:" && localSite && parsed.hostname === siteUrl?.hostname);
  if (!protocolOk) return { ok: false, error: "Only HTTPS share URLs are permitted." };
  if (parsed.username || parsed.password) return { ok: false, error: "Embedded credentials are not allowed in URLs." };
  const host = parsed.hostname.toLowerCase();
  const sameSite = Boolean(siteUrl && host === siteUrl.hostname.toLowerCase());
  if (isPrivateOrReservedHost(host) && !(localSite && sameSite)) return { ok: false, error: "Private or loopback target hosts are not permitted." };
  const extras = new Set((options.allowedHosts ?? []).map((item) => item.trim().toLowerCase()).filter(Boolean));
  if (supabaseUrl && host === supabaseUrl.hostname.toLowerCase()) {
    if (!parsed.pathname.includes("/storage/v1/object/")) return { ok: false, error: "Supabase URLs must target storage objects." };
    return { ok: true, url: parsed.toString() };
  }
  if (sameSite && parsed.pathname === "/open") return { ok: true, url: parsed.toString() };
  if (extras.has(host)) return { ok: true, url: parsed.toString() };
  if (!supabaseUrl && host.endsWith(".supabase.co") && parsed.pathname.startsWith("/storage/v1/object/public/")) return { ok: true, url: parsed.toString() };
  return { ok: false, error: "Target URL host is not in the allowed storage or viewer origins." };
}

export function sanitizeStorageFilename(originalName: string, randomTag = generateShortId(7)): string {
  const leaf = originalName.split(/[\\/]/).pop()?.trim() || "file";
  const lastDot = leaf.lastIndexOf(".");
  const hasExt = lastDot > 0 && lastDot < leaf.length - 1;
  const base = (hasExt ? leaf.slice(0, lastDot) : leaf).replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "file";
  const extension = hasExt ? `.${leaf.slice(lastDot + 1).toLowerCase().replace(/[^a-z0-9]/g, "")}` : "";
  const date = new Date().toISOString().slice(0, 10);
  return `${base}-${randomTag}-${date}${extension}`;
}

export function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return {
    check(key: string) {
      const now = Date.now();
      const cutoff = now - windowMs;
      const recent = (hits.get(key) ?? []).filter((timestamp) => timestamp > cutoff);
      if (recent.length >= maxRequests) {
        const retryAfterMs = Math.max(1000, (recent[0] ?? now) + windowMs - now);
        hits.set(key, recent);
        return { allowed: false, remaining: 0, retryAfterSeconds: Math.ceil(retryAfterMs / 1000) };
      }
      recent.push(now);
      hits.set(key, recent);
      return { allowed: true, remaining: maxRequests - recent.length, retryAfterSeconds: 0 };
    },
  };
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function normalizeIpForRoom(ip: string): string {
  const cleaned = ip.trim().toLowerCase().replace(/^::ffff:/, "").split("%")[0] || "unknown";
  if (!cleaned.includes(":")) return cleaned;
  // Expand compressed IPv6 notation so devices sharing a /64 Wi-Fi subnet derive the same room.
  const parts = cleaned.split("::");
  if (parts.length > 2) return cleaned;
  const head = parts[0] ? parts[0].split(":").filter(Boolean) : [];
  const tail = parts.length === 2 && parts[1] ? parts[1].split(":").filter(Boolean) : [];
  const missing = 8 - (head.length + tail.length);
  const full = parts.length === 2 && missing >= 0
    ? [...head, ...Array<string>(missing).fill("0"), ...tail]
    : head;
  if (full.length !== 8) return cleaned;
  return `${full.slice(0, 4).map((group) => group.padStart(4, "0")).join(":")}::/64`;
}

export async function deriveNetworkRoom(ip: string, secret: string): Promise<string> {
  const normalized = normalizeIpForRoom(ip);
  const digest = await sha256Hex(`${secret}:${normalized}:blinkdrop-network-v1`);
  return `lan_${digest.slice(0, 24)}`;
}

export function generatePickupCode(): string {
  const values = globalThis.crypto.getRandomValues(new Uint32Array(1));
  return String((values[0] ?? 0) % 1_000_000).padStart(6, "0");
}

export function isDropExpired(expiresAt: Date | string | null, now = Date.now()): boolean {
  return Boolean(expiresAt && new Date(expiresAt).getTime() <= now);
}

export function canOpenDrop(drop: { expiresAt: Date | string | null; maxOpens: number | null; openCount: number; revokedAt?: Date | string | null }, now = Date.now()): boolean {
  return !drop.revokedAt && !isDropExpired(drop.expiresAt, now) && (drop.maxOpens === null || drop.openCount < drop.maxOpens);
}
