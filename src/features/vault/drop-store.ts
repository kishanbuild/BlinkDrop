import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { shortUrls } from "@/db/schema";
import { canOpenDrop } from "@/lib/url-security";

export const ACCESS_MODES = [
  "e2ee_fragment",
  "e2ee_passphrase",
  "passkey",
  "invite_only",
  "public",
] as const;

export type AccessMode = (typeof ACCESS_MODES)[number];
export type DropRecord = typeof shortUrls.$inferSelect;
export type NewDrop = typeof shortUrls.$inferInsert;

export const hasDatabase = () => Boolean(process.env.DATABASE_URL?.trim());
const isServerlessReadOnly = () =>
  process.env.VERCEL === "1" || Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);

function assertLocalStoreWritable(): void {
  if (isServerlessReadOnly()) {
    throw new Error(
      "Database is not configured on this deployment. Add DATABASE_URL (Supabase Session pooler URI) in Vercel Environment Variables and redeploy.",
    );
  }
}

type SerializedDrop = Omit<DropRecord, "createdAt" | "expiresAt" | "revokedAt"> & {
  createdAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
};

const LOCAL_STORE_PATH = path.join(process.cwd(), ".blinkdrop-data", "drops.json");
let writeQueue: Promise<unknown> = Promise.resolve();

function serializeDrop(record: DropRecord): SerializedDrop {
  return {
    ...record,
    createdAt: record.createdAt.toISOString(),
    expiresAt: record.expiresAt ? record.expiresAt.toISOString() : null,
    revokedAt: record.revokedAt ? record.revokedAt.toISOString() : null,
  };
}

function deserializeDrop(raw: SerializedDrop): DropRecord {
  return {
    ...raw,
    createdAt: new Date(raw.createdAt),
    expiresAt: raw.expiresAt ? new Date(raw.expiresAt) : null,
    revokedAt: raw.revokedAt ? new Date(raw.revokedAt) : null,
  };
}

async function readLocalDrops(): Promise<DropRecord[]> {
  try {
    const raw = await readFile(LOCAL_STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as SerializedDrop[]).map(deserializeDrop) : [];
  } catch {
    return [];
  }
}

async function writeLocalDrops(drops: DropRecord[]): Promise<void> {
  assertLocalStoreWritable();
  const dir = path.dirname(LOCAL_STORE_PATH);
  await mkdir(dir, { recursive: true });
  const tempPath = `${LOCAL_STORE_PATH}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tempPath, JSON.stringify(drops.map(serializeDrop), null, 2), "utf8");
  await rename(tempPath, LOCAL_STORE_PATH);
}

function withLocalLock<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export async function createDrop(input: NewDrop): Promise<DropRecord> {
  if (!hasDatabase()) {
    return withLocalLock(async () => {
      const drops = await readLocalDrops();
      if (drops.some((item) => item.shortId === input.shortId)) {
        throw new Error("Short link slug collision.");
      }
      if (input.pickupCode && drops.some((item) => item.pickupCode === input.pickupCode)) {
        throw new Error("Pickup code collision.");
      }
      const record: DropRecord = {
        id: input.id ?? randomUUID(),
        shortId: input.shortId,
        originalUrl: input.originalUrl,
        createdAt: input.createdAt ?? new Date(),
        expiresAt: input.expiresAt ?? null,
        maxOpens: input.maxOpens ?? null,
        openCount: input.openCount ?? 0,
        storagePath: input.storagePath ?? null,
        storageProvider: input.storageProvider ?? "local",
        deleteTokenHash: input.deleteTokenHash ?? null,
        pickupCode: input.pickupCode ?? null,
        accessMode: input.accessMode ?? "e2ee_fragment",
        allowedEmails: input.allowedEmails ?? null,
        wrappedKeyOrPolicy: input.wrappedKeyOrPolicy ?? null,
        revokedAt: input.revokedAt ?? null,
      };
      drops.push(record);
      await writeLocalDrops(drops);
      return record;
    });
  }

  const [drop] = await db.insert(shortUrls).values(input).returning();
  if (!drop) throw new Error("Could not persist the drop.");
  return drop;
}

export async function findDrop(shortId: string): Promise<DropRecord | undefined> {
  if (!hasDatabase()) {
    const drops = await readLocalDrops();
    return drops.find((item) => item.shortId === shortId);
  }

  const rows = await db.select().from(shortUrls).where(eq(shortUrls.shortId, shortId)).limit(1);
  return rows[0];
}

export async function findDropByPickupCode(code: string): Promise<DropRecord | undefined> {
  if (!hasDatabase()) {
    const drops = await readLocalDrops();
    return drops.find((item) => item.pickupCode === code);
  }

  const rows = await db.select().from(shortUrls).where(eq(shortUrls.pickupCode, code)).limit(1);
  return rows[0];
}

export async function revokeDrop(shortId: string): Promise<void> {
  if (!hasDatabase()) {
    await withLocalLock(async () => {
      const drops = await readLocalDrops();
      const target = drops.find((item) => item.shortId === shortId);
      if (!target) return;
      target.revokedAt = new Date();
      await writeLocalDrops(drops);
    });
    return;
  }

  await db.update(shortUrls).set({ revokedAt: new Date() }).where(eq(shortUrls.shortId, shortId));
}

export function availability(drop: DropRecord): "available" | "expired" | "burned" | "revoked" {
  if (drop.revokedAt) return "revoked";
  if (drop.expiresAt && drop.expiresAt.getTime() <= Date.now()) return "expired";
  if (drop.maxOpens !== null && drop.openCount >= drop.maxOpens) return "burned";
  return "available";
}

/** Atomic compare-and-increment prevents concurrent views bypassing burn limits. */
export async function claimDrop(
  shortId: string,
): Promise<{ drop?: DropRecord; state: ReturnType<typeof availability> | "missing" }> {
  if (!hasDatabase()) {
    return withLocalLock(async () => {
      const drops = await readLocalDrops();
      const current = drops.find((item) => item.shortId === shortId);
      if (!current) return { state: "missing" };
      const state = availability(current);
      if (state !== "available") return { state };
      current.openCount += 1;
      await writeLocalDrops(drops);
      return { drop: { ...current }, state: "available" };
    });
  }

  const current = await findDrop(shortId);
  if (!current) return { state: "missing" };
  const state = availability(current);
  if (state !== "available") return { state };
  const [claimed] = await db
    .update(shortUrls)
    .set({ openCount: sql`${shortUrls.openCount} + 1` })
    .where(
      and(
        eq(shortUrls.shortId, shortId),
        isNull(shortUrls.revokedAt),
        or(isNull(shortUrls.expiresAt), gt(shortUrls.expiresAt, new Date())),
        or(isNull(shortUrls.maxOpens), sql`${shortUrls.openCount} < ${shortUrls.maxOpens}`),
      ),
    )
    .returning();
  return claimed ? { drop: claimed, state: "available" } : { state: "burned" };
}

export function isServerGated(mode: string): boolean {
  return mode === "passkey" || mode === "invite_only";
}

export function publicDropState(drop: DropRecord) {
  return {
    id: drop.shortId,
    accessMode: drop.accessMode,
    expiresAt: drop.expiresAt?.toISOString() ?? null,
    maxOpens: drop.maxOpens,
    openCount: drop.openCount,
    remainingOpens: drop.maxOpens === null ? null : Math.max(0, drop.maxOpens - drop.openCount),
    state: availability(drop),
    pickupCodeRequired: false,
    canOpen: canOpenDrop({
      expiresAt: drop.expiresAt,
      maxOpens: drop.maxOpens,
      openCount: drop.openCount,
      revokedAt: drop.revokedAt,
    }),
  };
}
