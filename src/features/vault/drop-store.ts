import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { shortUrls } from "@/db/schema";
import { canOpenDrop } from "@/lib/url-security";

export const ACCESS_MODES = ["e2ee_fragment", "e2ee_passphrase", "passkey", "invite_only", "public"] as const;
export type AccessMode = typeof ACCESS_MODES[number];
export type DropRecord = typeof shortUrls.$inferSelect;
export type NewDrop = typeof shortUrls.$inferInsert;

export async function createDrop(input: NewDrop): Promise<DropRecord> {
  const [drop] = await db.insert(shortUrls).values(input).returning();
  if (!drop) throw new Error("Could not persist the drop.");
  return drop;
}

export async function findDrop(shortId: string): Promise<DropRecord | undefined> {
  const rows = await db.select().from(shortUrls).where(eq(shortUrls.shortId, shortId)).limit(1);
  return rows[0];
}

export function availability(drop: DropRecord): "available" | "expired" | "burned" | "revoked" {
  if (drop.revokedAt) return "revoked";
  if (drop.expiresAt && drop.expiresAt.getTime() <= Date.now()) return "expired";
  if (drop.maxOpens !== null && drop.openCount >= drop.maxOpens) return "burned";
  return "available";
}

/** Atomic compare-and-increment prevents concurrent views bypassing burn limits. */
export async function claimDrop(shortId: string): Promise<{ drop?: DropRecord; state: ReturnType<typeof availability> | "missing" }> {
  const current = await findDrop(shortId);
  if (!current) return { state: "missing" };
  const state = availability(current);
  if (state !== "available") return { state };
  const [claimed] = await db.update(shortUrls).set({ openCount: sql`${shortUrls.openCount} + 1` }).where(and(
    eq(shortUrls.shortId, shortId),
    isNull(shortUrls.revokedAt),
    or(isNull(shortUrls.expiresAt), gt(shortUrls.expiresAt, new Date())),
    or(isNull(shortUrls.maxOpens), sql`${shortUrls.openCount} < ${shortUrls.maxOpens}`),
  )).returning();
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
    canOpen: canOpenDrop({ expiresAt: drop.expiresAt, maxOpens: drop.maxOpens, openCount: drop.openCount, revokedAt: drop.revokedAt }),
  };
}
