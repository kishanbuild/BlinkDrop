import { requireBrowserClient } from "@/lib/client";
import { encryptPayload, type EncryptionMode } from "@/lib/crypto";
import generateShortUrl from "@/lib/actionShortUrl";
import { sanitizeStorageFilename } from "@/lib/url-security";

export interface ShareUploadInput {
  blob: Blob;
  filename: string;
  mimeType: string;
  encrypt?: boolean;
  passphrase?: string;
}

export interface ShareUploadOutput {
  shareUrl: string;
  shortUrl: string;
  rawUrl: string;
  encrypted: boolean;
  encryptionMode?: EncryptionMode;
  shortLinkWarning?: string;
}

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

/**
 * Shared client pipeline for uploading files, code snippets, and notes.
 * Performs optional browser-side AES-256-GCM encryption before upload and builds short/QR links.
 */
export async function uploadAndShare({
  blob,
  filename,
  mimeType,
  encrypt = true,
  passphrase,
}: ShareUploadInput): Promise<ShareUploadOutput> {
  if (blob.size <= 0) {
    throw new Error("Cannot share empty content.");
  }
  if (blob.size > MAX_UPLOAD_BYTES) {
    throw new Error("Payload exceeds the 50 MB upload limit.");
  }

  const supabase = requireBrowserClient();

  let payloadToUpload: Blob = blob;
  let storageName = sanitizeStorageFilename(filename);
  let contentType = mimeType || "application/octet-stream";
  let shareKey: string | undefined;
  let encryptionMode: EncryptionMode | undefined;

  if (encrypt) {
    const buffer = await blob.arrayBuffer();
    const encrypted = await encryptPayload(
      new Uint8Array(buffer),
      { name: filename, type: contentType },
      passphrase?.trim() || undefined
    );
    const cipherBytes = new Uint8Array(encrypted.encryptedBytes);
    payloadToUpload = new Blob([cipherBytes], { type: "application/octet-stream" });
    storageName = `${sanitizeStorageFilename(filename).replace(/\.[^/.]+$/, "")}.blinkdrop`;
    contentType = "application/octet-stream";
    shareKey = encrypted.shareKey;
    encryptionMode = encrypted.mode;
  }

  const filePath = `public/${storageName}`;
  const { error: uploadError } = await supabase.storage
    .from("files")
    .upload(filePath, payloadToUpload, {
      cacheControl: "3600",
      upsert: false,
      contentType,
    });

  if (uploadError) {
    const message = uploadError.message || "Storage upload failed.";
    if (message.toLowerCase().includes("bucket") || message.toLowerCase().includes("not found")) {
      throw new Error(
        "Supabase storage bucket 'files' was not found. Apply supabase/schema.sql first."
      );
    }
    if (message.toLowerCase().includes("permission") || message.toLowerCase().includes("policy")) {
      throw new Error("Storage upload permission denied. Verify bucket RLS policies.");
    }
    throw new Error(message);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("files").getPublicUrl(filePath);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";

  const viewerTarget = encrypt
    ? `${origin}/open?src=${encodeURIComponent(publicUrl)}`
    : publicUrl;

  const fragment =
    encrypt && shareKey ? `#k=${encodeURIComponent(shareKey)}` : "";

  let shortBaseUrl = viewerTarget;
  let shortLinkWarning: string | undefined;

  try {
    shortBaseUrl = await generateShortUrl(viewerTarget);
  } catch (err) {
    shortLinkWarning =
      err instanceof Error
        ? err.message
        : "Short link service unavailable; using direct viewer URL.";
  }

  const finalShareUrl = `${shortBaseUrl}${fragment}`;

  return {
    shareUrl: finalShareUrl,
    shortUrl: finalShareUrl,
    rawUrl: `${viewerTarget}${fragment}`,
    encrypted: encrypt,
    encryptionMode,
    shortLinkWarning,
  };
}
