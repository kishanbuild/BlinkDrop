/** BlinkDrop BLKD v1 — client-side AES-256-GCM envelope. */
const MAGIC = new Uint8Array([0x42, 0x4c, 0x4b, 0x44]);
const VERSION = 1;
const HEADER_LENGTH = 34;
export const PBKDF2_ITERATIONS = 210_000;

export interface EncryptedMetadata { name: string; type: string }
export type EncryptionMode = "key" | "passphrase";
export interface EncryptionResult {
  encryptedBytes: Uint8Array;
  shareKey?: string;
  mode: EncryptionMode;
}

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 1) binary += String.fromCharCode(bytes[index] ?? 0);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function fromBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

async function derivePassphraseKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const subtle = globalThis.crypto.subtle;
  const baseKey = await subtle.importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return subtle.deriveKey(
    { name: "PBKDF2", salt: new Uint8Array(salt), iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptPayload(payload: Uint8Array, meta: EncryptedMetadata, passphrase?: string): Promise<EncryptionResult> {
  const subtle = globalThis.crypto.subtle;
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const salt = new Uint8Array(16);
  let cryptoKey: CryptoKey;
  let shareKey: string | undefined;
  let mode: EncryptionMode = "key";
  if (passphrase) {
    mode = "passphrase";
    globalThis.crypto.getRandomValues(salt);
    cryptoKey = await derivePassphraseKey(passphrase, salt);
  } else {
    const rawKey = globalThis.crypto.getRandomValues(new Uint8Array(32));
    shareKey = toBase64Url(rawKey);
    cryptoKey = await subtle.importKey("raw", rawKey, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  const metaBytes = new TextEncoder().encode(JSON.stringify({ name: meta.name || "file", type: meta.type || "application/octet-stream" }));
  const plaintext = new Uint8Array(4 + metaBytes.length + payload.length);
  new DataView(plaintext.buffer).setUint32(0, metaBytes.length, false);
  plaintext.set(metaBytes, 4);
  plaintext.set(payload, 4 + metaBytes.length);
  const ciphertext = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv: new Uint8Array(iv) }, cryptoKey, plaintext));
  const encryptedBytes = new Uint8Array(HEADER_LENGTH + ciphertext.length);
  encryptedBytes.set(MAGIC, 0);
  encryptedBytes[4] = VERSION;
  encryptedBytes[5] = mode === "passphrase" ? 2 : 1;
  encryptedBytes.set(salt, 6);
  encryptedBytes.set(iv, 22);
  encryptedBytes.set(ciphertext, HEADER_LENGTH);
  return { encryptedBytes, shareKey, mode };
}

export function inspectEncryptedHeader(bytes: Uint8Array): { version: number; mode: EncryptionMode; salt: Uint8Array; iv: Uint8Array } {
  if (bytes.length < HEADER_LENGTH + 16) throw new Error("Encrypted payload is too short.");
  for (let index = 0; index < MAGIC.length; index += 1) {
    if (bytes[index] !== MAGIC[index]) throw new Error("Not a BlinkDrop BLKD payload.");
  }
  if (bytes[4] !== VERSION) throw new Error(`Unsupported BLKD version: ${bytes[4] ?? "unknown"}.`);
  const modeByte = bytes[5];
  if (modeByte !== 1 && modeByte !== 2) throw new Error("Unsupported BlinkDrop encryption mode.");
  return { version: VERSION, mode: modeByte === 2 ? "passphrase" : "key", salt: bytes.slice(6, 22), iv: bytes.slice(22, 34) };
}

export async function decryptPayload(encryptedBytes: Uint8Array, secret: { key?: string; passphrase?: string }): Promise<{ bytes: Uint8Array; meta: EncryptedMetadata }> {
  const header = inspectEncryptedHeader(encryptedBytes);
  const subtle = globalThis.crypto.subtle;
  let cryptoKey: CryptoKey;
  if (header.mode === "passphrase") {
    if (!secret.passphrase) throw new Error("A passphrase is required to decrypt this file.");
    cryptoKey = await derivePassphraseKey(secret.passphrase, header.salt);
  } else {
    if (!secret.key) throw new Error("Decryption key is missing from the link fragment (#k=...).");
    const rawKey = fromBase64Url(secret.key.trim());
    if (rawKey.length !== 32) throw new Error("Invalid decryption key length.");
    cryptoKey = await subtle.importKey("raw", new Uint8Array(rawKey), { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  }
  let plaintextBuffer: ArrayBuffer;
  try {
    plaintextBuffer = await subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(header.iv) }, cryptoKey, encryptedBytes.slice(HEADER_LENGTH));
  } catch {
    throw new Error(header.mode === "passphrase" ? "Incorrect passphrase or corrupted encrypted file." : "Invalid decryption key or tampered encrypted file.");
  }
  const plaintext = new Uint8Array(plaintextBuffer);
  if (plaintext.length < 4) throw new Error("Decrypted payload is malformed.");
  const metaLength = new DataView(plaintext.buffer, plaintext.byteOffset, plaintext.byteLength).getUint32(0, false);
  if (metaLength > plaintext.length - 4) throw new Error("Decrypted metadata bounds are invalid.");
  const parsed = JSON.parse(new TextDecoder().decode(plaintext.slice(4, 4 + metaLength))) as Partial<EncryptedMetadata>;
  return {
    bytes: plaintext.slice(4 + metaLength),
    meta: { name: typeof parsed.name === "string" ? parsed.name : "download", type: typeof parsed.type === "string" ? parsed.type : "application/octet-stream" },
  };
}
