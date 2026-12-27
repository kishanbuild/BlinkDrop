import { generateShortId, sanitizeStorageFilename } from "@/lib/url-security";

/** Encrypted payloads never disclose their original filename in object storage. */
export function createStoragePath(filename: string, encrypt: boolean): string {
  return encrypt ? `public/${generateShortId(16)}.blinkdrop` : `public/${sanitizeStorageFilename(filename)}`;
}

export const GLOBAL_DROP_LIMIT = 50 * 1024 * 1024;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit += 1; }
  return `${value >= 100 ? value.toFixed(0) : value >= 10 ? value.toFixed(1) : value.toFixed(2)} ${units[unit]}`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "—";
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${Math.round(seconds % 60)}s`;
}
