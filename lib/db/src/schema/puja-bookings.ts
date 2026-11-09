import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Immutable submission-time details and quote live here, not in the draft.
 * The source draft may continue to be edited or deleted independently.
 */
export const pujaBookings = pgTable("puja_bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  bookingReference: text("booking_reference").notNull(),
  userId: text("user_id").notNull(),
  // Historical provenance only: deleting a saved draft must not delete or
  // rewrite an already submitted booking snapshot.
  sourceDraftId: uuid("source_draft_id").notNull(),
  idempotencyKeyHash: text("idempotency_key_hash").notNull(),
  deitySlug: text("deity_slug").notNull(),
  deityName: text("deity_name").notNull(),
  category: text("category").notNull(),
  packageId: text("package_id").notNull(),
  pujaDate: date("puja_date", { mode: "string" }).notNull(),
  bookingDetails: jsonb("booking_details").$type<Record<string, unknown>>().notNull(),
  quote: jsonb("quote").$type<Record<string, unknown>>().notNull(),
  grandTotal: numeric("grand_total", { precision: 12, scale: 2, mode: "number" }).notNull(),
  currency: text("currency").notNull().default("INR"),
  pricingVersion: text("pricing_version").notNull(),
  rulesVersion: text("rules_version").notNull(),
  snapshotHash: text("snapshot_hash").notNull(),
  bookingStatus: text("booking_status").notNull().default("pending_verification"),
  paymentStatus: text("payment_status").notNull().default("not_started"),
  submissionAcknowledgedAt: timestamp("submission_acknowledged_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex("puja_bookings_reference_unique").on(table.bookingReference),
  uniqueIndex("puja_bookings_owner_idempotency_unique").on(table.userId, table.idempotencyKeyHash),
  uniqueIndex("puja_bookings_owner_source_draft_unique").on(table.userId, table.sourceDraftId),
  index("puja_bookings_owner_created_idx").on(table.userId, table.createdAt),
  index("puja_bookings_status_created_idx").on(table.bookingStatus, table.createdAt),
  check(
    "puja_bookings_deity_check",
    sql`(${table.deitySlug} = 'kali' AND ${table.deityName} = 'Kali')
      OR (${table.deitySlug} = 'tara' AND ${table.deityName} = 'Maa Tara')
      OR (${table.deitySlug} = 'bhavatarini' AND ${table.deityName} = 'Maa Bhavatarini')
      OR (${table.deitySlug} = 'adya-maa' AND ${table.deityName} = 'Maa Adya')`,
  ),
  check("puja_bookings_category_check", sql`${table.category} IN ('Regular', 'Special')`),
  check(
    "puja_bookings_package_check",
    sql`${table.packageId} IN ('single', 'two-persons', 'family', 'large-family')`,
  ),
  check(
    "puja_bookings_status_check",
    sql`${table.bookingStatus} IN ('pending_verification', 'confirmed', 'declined', 'cancelled')`,
  ),
  check(
    "puja_bookings_payment_status_check",
    sql`${table.paymentStatus} IN ('not_started', 'pending', 'successful', 'failed', 'refunded')`,
  ),
  check("puja_bookings_currency_check", sql`${table.currency} = 'INR'`),
]);

export type PujaBooking = typeof pujaBookings.$inferSelect;
