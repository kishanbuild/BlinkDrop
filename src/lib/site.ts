const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const SITE_URL =
  rawSiteUrl && /^https?:\/\//.test(rawSiteUrl)
    ? rawSiteUrl.replace(/\/+$/, "")
    : "https://blinkdrop.kishanbuild.com";

export const SITE_HOST = (() => {
  try {
    return new URL(SITE_URL).host;
  } catch {
    return "blinkdrop.kishanbuild.com";
  }
})();

export const SITE_NAME = "BlinkDrop";
export const SITE_TAGLINE = "Direct P2P & Encrypted File Sharing";
export const SITE_DESCRIPTION =
  "Cross-platform WebRTC P2P file sharing and zero-signup AES-256-GCM encrypted drops for files, folders, code, and Markdown. No account required.";

export const AUTHOR_NAME = "Kishan Patel";
export const AUTHOR_HANDLE = "@kishanbuild";
export const GITHUB_PROFILE_URL = "https://github.com/kishanbuild/";
export const GITHUB_REPO_URL = "https://github.com/kishanbuild/BlinkDrop";
export const X_PROFILE_URL = "https://x.com/kishanbuild";

export function absoluteUrl(pathname: string): string {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${SITE_URL}${normalized}`;
}
