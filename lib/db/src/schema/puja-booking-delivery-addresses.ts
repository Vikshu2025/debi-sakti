import {
  customType,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { pujaBookings } from "./puja-bookings";

const binary = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

/**
 * Checkout-only recipient details. Address fields are encrypted as one
 * authenticated payload; only identifiers and ciphertext are stored here.
 */
export const pujaBookingDeliveryAddresses = pgTable(
  "puja_booking_delivery_addresses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => pujaBookings.id, { onDelete: "restrict" }),
    userId: text("user_id").notNull(),
    ciphertext: binary("ciphertext").notNull(),
    nonce: binary("nonce").notNull(),
    authTag: binary("auth_tag").notNull(),
    keyVersion: text("key_version").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    uniqueIndex("puja_booking_delivery_addresses_booking_unique").on(table.bookingId),
    index("puja_booking_delivery_addresses_owner_idx").on(table.userId, table.bookingId),
  ],
);

export type PujaBookingDeliveryAddressRecord =
  typeof pujaBookingDeliveryAddresses.$inferSelect;
