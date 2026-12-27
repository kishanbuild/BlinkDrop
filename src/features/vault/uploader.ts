"use client";
import { encryptPayload } from "@/lib/crypto";

export type Expiry = "1h" | "24h" | "7d" | "30d";
export type DropOptions = {
  encrypted: boolean; passphraseEnabled: boolean; passphrase: string; passkeyEnabled: boolean;
  inviteEnabled: boolean; allowedEmails: string; ttl: Expiry; burn: boolean;
};
export const defaultDropOptions: DropOptions = { encrypted: true, passphraseEnabled: false, passphrase: "", passkeyEnabled: false, inviteEnabled: false, allowedEmails: "", ttl: "24h", burn: false };
export type UploadStage = "zipping" | "sealing" | "uploading" | "linking";
export type UploadTelemetry = { stage: UploadStage; progress: number; loaded: number; total: number; speed?: number; eta?: number };
export type SealedDrop = { id: string; shortUrl: string; sourceUrl: string; expiresAt: string | null; accessMode: string; deleteToken: string; pickupCode: string | null; storageProvider: string };

export async function sealAndUpload(bytes: Uint8Array, name: string, type: string, options: DropOptions, onProgress: (telemetry: UploadTelemetry) => void): Promise<SealedDrop> {
  const passphrase = options.encrypted && options.passphraseEnabled ? options.passphrase : undefined;
  if (passphrase && passphrase.length < 8) throw new Error("Use at least 8 characters for the passphrase.");
  const accessMode = options.passkeyEnabled ? "passkey" : options.inviteEnabled ? "invite_only" : options.encrypted ? passphrase ? "e2ee_passphrase" : "e2ee_fragment" : "public";
  let uploadBytes = bytes;
  let shareKey: string | undefined;
  onProgress({ stage: "sealing", progress: 0, loaded: 0, total: bytes.byteLength });
  if (options.encrypted && !options.passkeyEnabled && !options.inviteEnabled) {
    const encrypted = await encryptPayload(bytes, { name, type: type || "application/octet-stream" }, passphrase);
    uploadBytes = encrypted.encryptedBytes; shareKey = encrypted.shareKey;
  }
  onProgress({ stage: "uploading", progress: 0, loaded: 0, total: uploadBytes.byteLength });
  const form = new FormData();
  const uploadName = options.encrypted && !options.passkeyEnabled && !options.inviteEnabled ? "sealed.blinkdrop" : name;
  form.append("file", new File([new Uint8Array(uploadBytes)], uploadName, { type: "application/octet-stream" }));
  form.append("encrypted", String(options.encrypted && !options.passkeyEnabled && !options.inviteEnabled));
  form.append("accessMode", accessMode); form.append("ttl", options.ttl); form.append("burn", String(options.burn)); form.append("allowedEmails", options.allowedEmails);
  if (options.passkeyEnabled) {
    const ceremony = await fetch("/api/access/passkey/register-options", { method: "POST", credentials: "same-origin" });
    const body = await ceremony.json() as { options?: import("@simplewebauthn/browser").PublicKeyCredentialCreationOptionsJSON; error?: string };
    if (!ceremony.ok || !body.options) throw new Error(body.error || "Could not begin passkey registration.");
    const { startRegistration } = await import("@simplewebauthn/browser");
    const registration = await startRegistration({ optionsJSON: body.options });
    form.append("passkeyRegistration", JSON.stringify(registration));
  }
  const started = performance.now();
  const result = await new Promise<SealedDrop>((resolve, reject) => {
    const xhr = new XMLHttpRequest(); xhr.open("POST", "/api/drops");
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      const elapsed = Math.max(.05, (performance.now() - started) / 1000); const speed = event.loaded / elapsed;
      onProgress({ stage: "uploading", progress: event.loaded / event.total, loaded: event.loaded, total: event.total, speed, eta: speed > 0 ? (event.total - event.loaded) / speed : undefined });
    };
    xhr.onerror = () => reject(new Error("Network upload failed. Your local files have not been shared."));
    xhr.onabort = () => reject(new Error("Upload cancelled."));
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText) as SealedDrop & { error?: string };
        if (xhr.status < 200 || xhr.status >= 300) reject(new Error(body.error || "The drop could not be created."));
        else resolve(body);
      } catch { reject(new Error("The server returned an invalid upload response.")); }
    };
    onProgress({ stage: "linking", progress: 1, loaded: uploadBytes.byteLength, total: uploadBytes.byteLength });
    xhr.send(form);
  });
  return { ...result, shortUrl: shareKey ? `${result.shortUrl}#k=${shareKey}` : result.shortUrl };
}
