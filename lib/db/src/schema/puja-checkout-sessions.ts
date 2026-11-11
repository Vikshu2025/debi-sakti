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
 * Pre-payment checkout state only. This is not a submitted Puja booking.
 * It intentionally stores a draft fingerprint and quote, not participant,
 * Gotra, Sankalp, or other draft details.
 */
export const pujaCheckoutSessions = pgTable("puja_checkout_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  sourceDraftId: uuid("source_draft_id").notNull(),
  idempotencyKeyHash: text("idempotency_key_hash").notNull(),
  requestHash: text("request_hash").notNull(),
  deitySlug: text("deity_slug").notNull(),
  deityName: text("deity_name").notNull(),
  category: text("category").notNull(),
  packageId: text("package_id").notNull(),
  pujaDate: date("puja_date", { mode: "string" }).notNull(),
  fulfilment: text("fulfilment").notNull(),
  quote: jsonb("quote").$type<Record<string, unknown>>().notNull(),
  grandTotal: numeric("grand_total", { precision: 12, scale: 2, mode: "number" }).notNull(),
  currency: text("currency").notNull().default("INR"),
  pricingVersion: text("pricing_version").notNull(),
  rulesVersion: text("rules_version").notNull(),
  checkoutStatus: text("checkout_status").notNull(),
  bookingStatus: text("booking_status").notNull().default("not_submitted"),
  paymentStatus: text("payment_status").notNull().default("not_started"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, table => [
  uniqueIndex("puja_checkout_sessions_owner_idempotency_unique")
    .on(table.userId, table.idempotencyKeyHash),
  index("puja_checkout_sessions_owner_created_idx").on(table.userId, table.createdAt),
  index("puja_checkout_sessions_expiry_idx").on(table.expiresAt),
  check(
    "puja_checkout_sessions_deity_check",
    sql`(${table.deitySlug} = 'kali' AND ${table.deityName} = 'Kali')
      OR (${table.deitySlug} = 'tara' AND ${table.deityName} = 'Maa Tara')
      OR (${table.deitySlug} = 'bhavatarini' AND ${table.deityName} = 'Maa Bhavatarini')
      OR (${table.deitySlug} = 'adya' AND ${table.deityName} = 'Maa Adya')`,
  ),
  check("puja_checkout_sessions_category_check", sql`${table.category} IN ('Regular', 'Special')`),
  check(
    "puja_checkout_sessions_package_check",
    sql`${table.packageId} IN ('single', 'two-persons', 'family', 'large-family')`,
  ),
  check(
    "puja_checkout_sessions_fulfilment_check",
    sql`${table.fulfilment} IN ('delivered', 'temple', 'distressed')`,
  ),
  check(
    "puja_checkout_sessions_status_check",
    sql`${table.checkoutStatus} IN ('awaiting_address', 'ready_for_payment', 'expired', 'cancelled')`,
  ),
  check("puja_checkout_sessions_booking_status_check", sql`${table.bookingStatus} = 'not_submitted'`),
  check("puja_checkout_sessions_payment_status_check", sql`${table.paymentStatus} = 'not_started'`),
  check("puja_checkout_sessions_currency_check", sql`${table.currency} = 'INR'`),
]);

export type PujaCheckoutSession = typeof pujaCheckoutSessions.$inferSelect;
