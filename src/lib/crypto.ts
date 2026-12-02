/**
 * Client-side Web Crypto AES-256-GCM envelope encryption for BlinkDrop.
 *
 * Binary format (v1):
 * - bytes [0..3]:  Magic "BLKD" (0x42 0x4C 0x4B 0x44)
 * - byte  [4]:     Version 0x01
 * - byte  [5]:     Mode: 0x01 = raw 256-bit URL-fragment key, 0x02 = PBKDF2-SHA256 passphrase
 * - bytes [6..21]: 16-byte salt (all zero when mode === 0x01)
 * - bytes [22..33]: 12-byte random AES-GCM IV
 * - bytes [34..]:  AES-256-GCM ciphertext + 16-byte auth tag over:
 *                  [uint32BE metaLen][UTF-8 JSON { name, type }][payload bytes]
 */

const MAGIC = new Uint8Array([0x42, 0x4c, 0x4b, 0x44]); // "BLKD"
const VERSION = 1;
const MODE_RAW_KEY = 1;
const MODE_PASSPHRASE = 2;
const HEADER_LENGTH = 34;
const PBKDF2_ITERATIONS = 210_000;

export interface EncryptedMetadata {
  name: string;
  type: string;
}

export type EncryptionMode = "key" | "passphrase";

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function fromBase64Url(encoded: string): Uint8Array {
  const padded = encoded.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (encoded.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function derivePassphraseKey(
  passphrase: string,
  salt: Uint8Array
): Promise<CryptoKey> {
  const subtle = globalThis.crypto.subtle;
  const baseKey = await subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: new Uint8Array(salt),
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/**
 * Encrypts file/note bytes + metadata in the browser using AES-256-GCM.
 */
export async function encryptPayload(
  payload: Uint8Array,
  meta: EncryptedMetadata,
  passphrase?: string
): Promise<{
  encryptedBytes: Uint8Array;
  shareKey?: string;
  mode: EncryptionMode;
}> {
  const subtle = globalThis.crypto.subtle;
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const salt = new Uint8Array(16);

  let mode: EncryptionMode = "key";
  let cryptoKey: CryptoKey;
  let shareKey: string | undefined;

  if (passphrase && passphrase.length > 0) {
    mode = "passphrase";
    globalThis.crypto.getRandomValues(salt);
    cryptoKey = await derivePassphraseKey(passphrase, salt);
  } else {
    const rawKey = globalThis.crypto.getRandomValues(new Uint8Array(32));
    shareKey = toBase64Url(rawKey);
    cryptoKey = await subtle.importKey(
      "raw",
      rawKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  const metaBytes = new TextEncoder().encode(
    JSON.stringify({
      name: meta.name || "file",
      type: meta.type || "application/octet-stream",
    })
  );

  const plaintext = new Uint8Array(4 + metaBytes.length + payload.length);
  const view = new DataView(plaintext.buffer);
  view.setUint32(0, metaBytes.length, false);
  plaintext.set(metaBytes, 4);
  plaintext.set(payload, 4 + metaBytes.length);

  const ciphertext = new Uint8Array(
    await subtle.encrypt({ name: "AES-GCM", iv }, cryptoKey, plaintext)
  );

  const out = new Uint8Array(HEADER_LENGTH + ciphertext.length);
  out.set(MAGIC, 0);
  out[4] = VERSION;
  out[5] = mode === "passphrase" ? MODE_PASSPHRASE : MODE_RAW_KEY;
  out.set(salt, 6);
  out.set(iv, 22);
  out.set(ciphertext, HEADER_LENGTH);

  return { encryptedBytes: out, shareKey, mode };
}

export function inspectEncryptedHeader(bytes: Uint8Array): {
  version: number;
  mode: EncryptionMode;
  salt: Uint8Array;
  iv: Uint8Array;
} {
  if (bytes.length < HEADER_LENGTH + 16) {
    throw new Error("Encrypted package is incomplete or corrupted.");
  }

  for (let i = 0; i < MAGIC.length; i++) {
    if (bytes[i] !== MAGIC[i]) {
      throw new Error("Not a valid BlinkDrop encrypted package.");
    }
  }

  const version = bytes[4];
  if (version !== VERSION) {
    throw new Error(`Unsupported BlinkDrop encryption version: ${version}`);
  }

  const rawMode = bytes[5];
  if (rawMode !== MODE_RAW_KEY && rawMode !== MODE_PASSPHRASE) {
    throw new Error("Unknown BlinkDrop encryption key mode.");
  }

  return {
    version,
    mode: rawMode === MODE_PASSPHRASE ? "passphrase" : "key",
    salt: bytes.slice(6, 22),
    iv: bytes.slice(22, 34),
  };
}

/**
 * Decrypts a BlinkDrop AES-256-GCM envelope and restores original bytes + metadata.
 */
export async function decryptPayload(
  encryptedBytes: Uint8Array,
  secret: { key?: string; passphrase?: string }
): Promise<{ bytes: Uint8Array; meta: EncryptedMetadata }> {
  const header = inspectEncryptedHeader(encryptedBytes);
  const subtle = globalThis.crypto.subtle;

  let cryptoKey: CryptoKey;
  if (header.mode === "passphrase") {
    if (!secret.passphrase) {
      throw new Error("A passphrase is required to decrypt this file.");
    }
    cryptoKey = await derivePassphraseKey(secret.passphrase, header.salt);
  } else {
    if (!secret.key) {
      throw new Error("Decryption key is missing from the link fragment (#k=...).");
    }
    const rawKey = fromBase64Url(secret.key.trim());
    if (rawKey.length !== 32) {
      throw new Error("Invalid decryption key length.");
    }
    cryptoKey = await subtle.importKey(
      "raw",
      new Uint8Array(rawKey),
      { name: "AES-GCM", length: 256 },
      false,
      ["decrypt"]
    );
  }

  const ciphertext = encryptedBytes.slice(HEADER_LENGTH);
  let plaintextBuffer: ArrayBuffer;
  try {
    plaintextBuffer = await subtle.decrypt(
      { name: "AES-GCM", iv: new Uint8Array(header.iv) },
      cryptoKey,
      ciphertext
    );
  } catch {
    throw new Error(
      header.mode === "passphrase"
        ? "Incorrect passphrase or corrupted encrypted file."
        : "Invalid decryption key or tampered encrypted file."
    );
  }

  const plaintext = new Uint8Array(plaintextBuffer);
  if (plaintext.length < 4) {
    throw new Error("Decrypted envelope header is malformed.");
  }

  const metaLength = new DataView(plaintext.buffer).getUint32(0, false);
  if (4 + metaLength > plaintext.length) {
    throw new Error("Decrypted metadata bounds are invalid.");
  }

  const metaJson = new TextDecoder().decode(plaintext.slice(4, 4 + metaLength));
  const parsed = JSON.parse(metaJson) as Partial<EncryptedMetadata>;
  const payload = plaintext.slice(4 + metaLength);

  return {
    bytes: payload,
    meta: {
      name: typeof parsed.name === "string" ? parsed.name : "download",
      type:
        typeof parsed.type === "string"
          ? parsed.type
          : "application/octet-stream",
    },
  };
}
