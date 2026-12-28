import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const SAFE_STORAGE_KEY = /^public\/[A-Za-z0-9_.-]+$/;
const bucket = () => process.env.SUPABASE_STORAGE_BUCKET || "files";
export const isServerlessReadOnly = () =>
  process.env.VERCEL === "1" || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);

export const storageProvider = () =>
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? ("supabase" as const)
    : ("local" as const);

export function assertLocalStorageWritable(): void {
  if (isServerlessReadOnly()) {
    throw new Error(
      "Cloud storage is not configured on this deployment. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel Environment Variables and redeploy.",
    );
  }
}

export function assertSafeStoragePath(storagePath: string): string {
  if (!SAFE_STORAGE_KEY.test(storagePath) || storagePath.includes("..")) {
    throw new Error("Invalid storage key.");
  }
  return storagePath;
}

function supabaseHeaders() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Supabase service role is not configured.");
  return { Authorization: `Bearer ${key}`, apikey: key };
}

export async function putObject(
  storagePath: string,
  bytes: Uint8Array,
  provider = storageProvider(),
): Promise<void> {
  const safePath = assertSafeStoragePath(storagePath);
  if (provider === "supabase") {
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const response = await fetch(`${base}/storage/v1/object/${bucket()}/${safePath}`, {
      method: "POST",
      headers: {
        ...supabaseHeaders(),
        "Content-Type": "application/octet-stream",
        "x-upsert": "false",
      },
      body: new Uint8Array(bytes),
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(
        `Storage upload failed (${response.status}). Apply the Supabase schema and storage policies.`,
      );
    }
    return;
  }
  assertLocalStorageWritable();
  const target = path.join(process.cwd(), ".blinkdrop-data", safePath);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
}

export async function getLocalObject(storagePath: string): Promise<Uint8Array> {
  const safePath = assertSafeStoragePath(storagePath);
  return readFile(path.join(process.cwd(), ".blinkdrop-data", safePath));
}

export function normalizeSignedStorageUrl(signed: string, base: string): string {
  const cleanBase = base.replace(/\/+$/, "");
  if (/^https?:\/\//i.test(signed)) return signed;
  if (signed.startsWith("/storage/v1/")) return `${cleanBase}${signed}`;
  if (signed.startsWith("/object/")) return `${cleanBase}/storage/v1${signed}`;
  return new URL(signed, `${cleanBase}/storage/v1/`).toString();
}

export async function createSignedObjectUrl(
  storagePath: string,
  expiresIn = 60,
): Promise<string> {
  const safePath = assertSafeStoragePath(storagePath);
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base) throw new Error("Supabase URL is not configured.");
  const response = await fetch(`${base}/storage/v1/object/sign/${bucket()}/${safePath}`, {
    method: "POST",
    headers: { ...supabaseHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ expiresIn }),
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error("Could not authorize the encrypted object download.");
  }
  const data = (await response.json()) as { signedURL?: string; signedUrl?: string };
  const signed = data.signedURL || data.signedUrl;
  if (!signed) throw new Error("Storage returned no signed URL.");
  return normalizeSignedStorageUrl(signed, base);
}

export async function deleteObject(
  storagePath: string,
  provider = storageProvider(),
): Promise<void> {
  const safePath = assertSafeStoragePath(storagePath);
  if (provider === "supabase") {
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    await fetch(`${base}/storage/v1/object/${bucket()}/${safePath}`, {
      method: "DELETE",
      headers: supabaseHeaders(),
      cache: "no-store",
    });
    return;
  }
  await unlink(path.join(process.cwd(), ".blinkdrop-data", safePath)).catch(() => undefined);
}
