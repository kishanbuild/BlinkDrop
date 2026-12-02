export interface ShortenResult {
  shortUrl: string | null;
  warning?: string;
}

/**
 * Requests a shortened URL via `/api/short-url`. Falls back gracefully to `null`
 * if short-link persistence is unavailable so direct uploads remain usable.
 */
export default async function generateShortUrl(
  publicUrl: string
): Promise<string> {
  const response = await fetch("/api/short-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ publicUrl }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    shortUrl?: string;
    error?: string;
  };

  if (!response.ok || !data.shortUrl) {
    throw new Error(data.error || "Failed to generate short URL");
  }

  return data.shortUrl;
}
