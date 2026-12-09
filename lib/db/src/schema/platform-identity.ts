import { sql } from "drizzle-orm";
import {
  check,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  integer,
} from "drizzle-orm/pg-core";

/**
 * DEBI SAKTI owns the durable identity. Authentication providers are optional
 * mappings; neither a provider subject nor a public dsId is a database key.
 */
export const platformIdentities = pgTable("platform_identities", {
  id: uuid("id").primaryKey().defaultRandom(),
  dsId: text("ds_id").notNull(),
  profileName: text("profile_name"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletionRequestedAt: timestamp("deletion_requested_at", { withTimezone: true }),
  deletionScheduledAt: timestamp("deletion_scheduled_at", { withTimezone: true }),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, table => [
  uniqueIndex("platform_identities_ds_id_unique").on(table.dsId),
  index("platform_identities_status_created_idx").on(table.status, table.createdAt),
  check("platform_identities_ds_id_format_check", sql`${table.dsId} ~ '^DS-[A-F0-9]{24}$'`),
  check(
    "platform_identities_profile_name_length_check",
    sql`${table.profileName} is null or length(${table.profileName}) <= 80`,
  ),
  check(
    "platform_identities_status_check",
    sql`${table.status} in ('active', 'deactivated', 'pending_deletion', 'deleted')`,
  ),
  check(
    "platform_identities_deletion_window_check",
    sql`(${table.status} = 'pending_deletion' and ${table.deletionRequestedAt} is not null and ${table.deletionScheduledAt} is not null)
      or (${table.status} <> 'pending_deletion' and ${table.deletionScheduledAt} is null)`,
  ),
]);

export const platformAuthCredentials = pgTable("platform_auth_credentials", {
  identityId: uuid("identity_id")
    .primaryKey()
    .references(() => platformIdentities.id, { onDelete: "restrict" }),
  username: text("username").notNull(),
  usernameKey: text("username_key").notNull(),
  passwordHash: text("password_hash").notNull(),
  passwordChangedAt: timestamp("password_changed_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex("platform_auth_credentials_username_key_unique").on(table.usernameKey),
  check("platform_auth_credentials_username_check", sql`length(${table.username}) between 3 and 30`),
  check("platform_auth_credentials_username_key_check", sql`${table.usernameKey} = lower(${table.usernameKey})`),
]);

export const platformAuthAccounts = pgTable("platform_auth_accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  identityId: uuid("identity_id")
    .notNull()
    .references(() => platformIdentities.id, { onDelete: "restrict" }),
  provider: text("provider").notNull(),
  providerSubject: text("provider_subject").notNull(),
  linkedAt: timestamp("linked_at", { withTimezone: true }).notNull().defaultNow(),
  unlinkedAt: timestamp("unlinked_at", { withTimezone: true }),
}, table => [
  uniqueIndex("platform_auth_accounts_provider_subject_unique").on(table.provider, table.providerSubject),
  uniqueIndex("platform_auth_accounts_identity_provider_unique").on(table.identityId, table.provider),
  index("platform_auth_accounts_identity_idx").on(table.identityId),
  check("platform_auth_accounts_provider_check", sql`length(${table.provider}) between 1 and 40`),
  check("platform_auth_accounts_subject_check", sql`length(${table.providerSubject}) between 1 and 255`),
]);

export const platformAuthSessions = pgTable("platform_auth_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  identityId: uuid("identity_id")
    .notNull()
    .references(() => platformIdentities.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull(),
  deviceLabel: text("device_label"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
}, table => [
  uniqueIndex("platform_auth_sessions_token_hash_unique").on(table.tokenHash),
  index("platform_auth_sessions_identity_active_idx").on(table.identityId, table.revokedAt, table.expiresAt),
  index("platform_auth_sessions_expiry_idx").on(table.expiresAt),
]);

export const platformRecoveryContacts = pgTable("platform_recovery_contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  identityId: uuid("identity_id")
    .notNull()
    .references(() => platformIdentities.id, { onDelete: "cascade" }),
  contactType: text("contact_type").notNull(),
  encryptedValue: text("encrypted_value").notNull(),
  lookupHash: text("lookup_hash").notNull(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex("platform_recovery_contacts_type_lookup_unique").on(table.contactType, table.lookupHash),
  index("platform_recovery_contacts_identity_idx").on(table.identityId),
  check("platform_recovery_contacts_type_check", sql`${table.contactType} in ('email', 'mobile')`),
]);

export const platformAuthFailures = pgTable("platform_auth_failures", {
  identifierHash: text("identifier_hash").primaryKey(),
  failureCount: integer("failure_count").notNull().default(0),
  firstFailedAt: timestamp("first_failed_at", { withTimezone: true }).notNull().defaultNow(),
  lastFailedAt: timestamp("last_failed_at", { withTimezone: true }).notNull().defaultNow(),
  blockedUntil: timestamp("blocked_until", { withTimezone: true }),
}, table => [
  index("platform_auth_failures_blocked_until_idx").on(table.blockedUntil),
  check("platform_auth_failures_count_check", sql`${table.failureCount} >= 0`),
]);

export const platformAccountDeletionRequests = pgTable("platform_account_deletion_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  identityId: uuid("identity_id")
    .notNull()
    .references(() => platformIdentities.id, { onDelete: "restrict" }),
  requestedAt: timestamp("requested_at", { withTimezone: true }).notNull().defaultNow(),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
  cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, table => [
  index("platform_account_deletion_requests_pending_idx").on(table.scheduledAt, table.completedAt),
  index("platform_account_deletion_requests_identity_idx").on(table.identityId, table.requestedAt),
  check(
    "platform_account_deletion_requests_window_check",
    sql`${table.scheduledAt} >= ${table.requestedAt} + interval '30 days'`,
  ),
  check(
    "platform_account_deletion_requests_terminal_check",
    sql`not (${table.cancelledAt} is not null and ${table.completedAt} is not null)`,
  ),
]);

export const platformAccountAuditEvents = pgTable("platform_account_audit_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  identityId: uuid("identity_id").references(() => platformIdentities.id, { onDelete: "restrict" }),
  eventType: text("event_type").notNull(),
  details: jsonb("details").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  index("platform_account_audit_events_identity_created_idx").on(table.identityId, table.createdAt),
  check("platform_account_audit_events_type_check", sql`length(${table.eventType}) between 1 and 80`),
]);

export type PlatformIdentity = typeof platformIdentities.$inferSelect;
export type PlatformAuthCredential = typeof platformAuthCredentials.$inferSelect;
export type PlatformAuthSession = typeof platformAuthSessions.$inferSelect;
