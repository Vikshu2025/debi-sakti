import { customType, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { pujaCheckoutSessions } from "./puja-checkout-sessions";

const binary = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

/** Immutable, encrypted address confirmation scoped to one pre-payment checkout. */
export const pujaCheckoutDeliveryAddresses = pgTable("puja_checkout_delivery_addresses", {
  id: uuid("id").primaryKey().defaultRandom(),
  checkoutId: uuid("checkout_id")
    .notNull()
    .references(() => pujaCheckoutSessions.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  confirmationKeyHash: text("confirmation_key_hash").notNull(),
  requestHash: text("request_hash").notNull(),
  ciphertext: binary("ciphertext").notNull(),
  nonce: binary("nonce").notNull(),
  authTag: binary("auth_tag").notNull(),
  keyVersion: text("key_version").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex("puja_checkout_delivery_addresses_checkout_unique").on(table.checkoutId),
  uniqueIndex("puja_checkout_delivery_addresses_owner_confirmation_unique")
    .on(table.userId, table.confirmationKeyHash),
  index("puja_checkout_delivery_addresses_owner_idx").on(table.userId, table.checkoutId),
]);

export type PujaCheckoutDeliveryAddressRecord =
  typeof pujaCheckoutDeliveryAddresses.$inferSelect;
