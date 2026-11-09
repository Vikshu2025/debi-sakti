import { pgTable, text, timestamp, uuid, jsonb, uniqueIndex, index } from "drizzle-orm/pg-core";

export const pujaBookingDrafts = pgTable("puja_booking_drafts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  idempotencyKeyHash: text("idempotency_key_hash").notNull(),
  draftData: jsonb("draft_data").$type<Record<string, unknown>>().notNull(),
  quote: jsonb("quote").$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastActivityAt: timestamp("last_activity_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, table => [
  uniqueIndex("puja_booking_drafts_user_idempotency_unique").on(table.userId, table.idempotencyKeyHash),
  index("puja_booking_drafts_user_activity_idx").on(table.userId, table.lastActivityAt),
  index("puja_booking_drafts_expiry_idx").on(table.expiresAt),
]);

export type PujaBookingDraft = typeof pujaBookingDrafts.$inferSelect;
