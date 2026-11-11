import {
  customType,
  index,
  pgTable,
  boolean,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const binary = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

/**
 * Optional reusable Profile addresses. The label and address are encrypted
 * together; only the owner ID and encryption metadata remain queryable.
 */
export const profileSavedAddresses = pgTable(
  "profile_saved_addresses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    isPreferred: boolean("is_preferred").notNull().default(false),
    ciphertext: binary("ciphertext").notNull(),
    nonce: binary("nonce").notNull(),
    authTag: binary("auth_tag").notNull(),
    keyVersion: text("key_version").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index("profile_saved_addresses_owner_updated_idx").on(table.userId, table.updatedAt),
    uniqueIndex("profile_saved_addresses_owner_preferred_unique")
      .on(table.userId)
      .where(sql`${table.isPreferred}`),
  ],
);

export type ProfileSavedAddressRecord = typeof profileSavedAddresses.$inferSelect;
