import { boolean, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const shortUrls = pgTable("short_urls", {
  id: uuid("id").defaultRandom().primaryKey(),
  shortId: text("short_id").notNull().unique(),
  originalUrl: text("original_url").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  maxOpens: integer("max_opens"),
  openCount: integer("open_count").default(0).notNull(),
  storagePath: text("storage_path"),
  storageProvider: text("storage_provider").default("local").notNull(),
  deleteTokenHash: text("delete_token_hash"),
  pickupCode: text("pickup_code").unique(),
  accessMode: text("access_mode").default("e2ee_fragment").notNull(),
  allowedEmails: text("allowed_emails").array(),
  wrappedKeyOrPolicy: jsonb("wrapped_key_or_policy"),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
});

export const dropPasskeys = pgTable("drop_passkeys", {
  id: uuid("id").defaultRandom().primaryKey(),
  dropId: text("drop_id").notNull(),
  credentialId: text("credential_id").notNull().unique(),
  publicKey: text("public_key").notNull(),
  counter: integer("counter").default(0).notNull(),
  rpId: text("rp_id").notNull(),
  transports: text("transports").array(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const accessChallenges = pgTable("access_challenges", {
  id: uuid("id").defaultRandom().primaryKey(),
  dropId: text("drop_id").notNull(),
  kind: text("kind").notNull(),
  challengeHash: text("challenge_hash").notNull(),
  email: text("email"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  consumed: boolean("consumed").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
