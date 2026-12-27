import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const bucket = () => process.env.SUPABASE_STORAGE_BUCKET || "files";
export const storageProvider = () => process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? "supabase" as const : "local" as const;

function supabaseHeaders() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Supabase service role is not configured.");
  return { Authorization: `Bearer ${key}`, apikey: key };
}

export async function putObject(storagePath: string, bytes: Uint8Array, provider = storageProvider()): Promise<void> {
  if (provider === "supabase") {
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const response = await fetch(`${base}/storage/v1/object/${bucket()}/${storagePath}`, {
      method: "POST",
      headers: { ...supabaseHeaders(), "Content-Type": "application/octet-stream", "x-upsert": "false" },
      body: new Uint8Array(bytes),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Storage upload failed (${response.status}). Apply the Supabase schema and storage policies.`);
    return;
  }
  const target = path.join(process.cwd(), ".blinkdrop-data", storagePath);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, bytes);
}

export async function getLocalObject(storagePath: string): Promise<Uint8Array> {
  if (!/^public\/[A-Za-z0-9_.-]+$/.test(storagePath)) throw new Error("Invalid storage key.");
  return readFile(path.join(process.cwd(), ".blinkdrop-data", storagePath));
}

export async function createSignedObjectUrl(storagePath: string, expiresIn = 60): Promise<string> {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const response = await fetch(`${base}/storage/v1/object/sign/${bucket()}/${storagePath}`, {
    method: "POST", headers: { ...supabaseHeaders(), "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn }), cache: "no-store",
  });
  if (!response.ok) throw new Error("Could not authorize the encrypted object download.");
  const data = await response.json() as { signedURL?: string; signedUrl?: string };
  const signed = data.signedURL || data.signedUrl;
  if (!signed) throw new Error("Storage returned no signed URL.");
  return new URL(signed, base).toString();
}

export async function deleteObject(storagePath: string, provider = storageProvider()): Promise<void> {
  if (provider === "supabase") {
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    await fetch(`${base}/storage/v1/object/${bucket()}/${storagePath}`, { method: "DELETE", headers: supabaseHeaders(), cache: "no-store" });
    return;
  }
  await unlink(path.join(process.cwd(), ".blinkdrop-data", storagePath)).catch(() => undefined);
}
