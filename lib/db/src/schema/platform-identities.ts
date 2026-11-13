import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import {
  bigint,
  check,
  customType,
  foreignKey,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { communities } from "./community";

const binary = customType<{ data: Buffer; driverData: Buffer }>({
  dataType: () => "bytea",
});

/**
 * Shared DEBI SAKTI person/entity registry. dsNumber is allocated by one
 * database-owned sequence for both identity kinds and is never an auth key.
 */
export const platformIdentities = pgTable("platform_identities", {
  id: uuid("id").primaryKey().defaultRandom(),
  dsNumber: bigint("ds_number", { mode: "bigint" }).notNull().generatedAlwaysAsIdentity(),
  identityType: text("identity_type").notNull(),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
}, table => [
  uniqueIndex("platform_identities_ds_number_unique").on(table.dsNumber),
  uniqueIndex("platform_identities_id_type_unique").on(table.id, table.identityType),
  index("platform_identities_type_status_idx").on(table.identityType, table.status),
  check("platform_identities_type_check", sql`${table.identityType} in ('person', 'entity')`),
  check("platform_identities_status_check", sql`${table.status} in ('active', 'closed')`),
  check("platform_identities_lifecycle_check", sql`(${table.status} = 'active' and ${table.closedAt} is null) or (${table.status} = 'closed' and ${table.closedAt} is not null)`),
]);

export const platformPersonProfiles = pgTable("platform_person_profiles", {
  identityId: uuid("identity_id").primaryKey(),
  identityType: text("identity_type").notNull().default("person"),
  profileName: text("profile_name"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  foreignKey({
    name: "platform_person_profiles_identity_type_fk",
    columns: [table.identityId, table.identityType],
    foreignColumns: [platformIdentities.id, platformIdentities.identityType],
  }).onDelete("restrict"),
  index("platform_person_profiles_name_idx").on(table.profileName),
  check("platform_person_profiles_identity_type_check", sql`${table.identityType} = 'person'`),
  check("platform_person_profiles_name_length_check", sql`${table.profileName} is null or length(btrim(${table.profileName})) between 1 and 80`),
]);

export const platformProviderSubjects = pgTable("platform_provider_subjects", {
  id: uuid("id").primaryKey().defaultRandom(),
  personIdentityId: uuid("person_identity_id").notNull().references(() => platformPersonProfiles.identityId, { onDelete: "restrict" }),
  provider: text("provider").notNull(),
  providerSubject: text("provider_subject").notNull(),
  status: text("status").notNull().default("active"),
  linkedAt: timestamp("linked_at", { withTimezone: true }).notNull().defaultNow(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
}, table => [
  uniqueIndex("platform_provider_subject_provider_subject_unique").on(table.provider, table.providerSubject),
  index("platform_provider_subject_person_status_idx").on(table.personIdentityId, table.status),
  check("platform_provider_subject_provider_check", sql`length(btrim(${table.provider})) between 1 and 40`),
  check("platform_provider_subject_subject_check", sql`length(btrim(${table.providerSubject})) between 1 and 255`),
  check("platform_provider_subject_status_check", sql`${table.status} in ('active', 'revoked')`),
  check("platform_provider_subject_lifecycle_check", sql`(${table.status} = 'active' and ${table.revokedAt} is null) or (${table.status} = 'revoked' and ${table.revokedAt} is not null)`),
]);

/**
 * Contact values are encrypted and indexed only by a keyed lookup digest.
 * No contact values are copied from Clerk by the identity bootstrap.
 */
export const platformVerifiedContacts = pgTable("platform_verified_contacts", {
  id: uuid("id").primaryKey().defaultRandom(),
  personIdentityId: uuid("person_identity_id").notNull().references(() => platformPersonProfiles.identityId, { onDelete: "restrict" }),
  contactType: text("contact_type").notNull(),
  verificationStatus: text("verification_status").notNull().default("pending"),
  provider: text("provider").notNull(),
  providerContactRef: text("provider_contact_ref"),
  valueCiphertext: binary("value_ciphertext").notNull(),
  valueNonce: binary("value_nonce").notNull(),
  valueAuthTag: binary("value_auth_tag").notNull(),
  lookupHash: binary("lookup_hash").notNull(),
  keyVersion: text("key_version").notNull(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  index("platform_verified_contacts_owner_status_idx").on(table.personIdentityId, table.verificationStatus),
  uniqueIndex("platform_verified_contacts_verified_lookup_unique")
    .on(table.contactType, table.lookupHash)
    .where(sql`${table.verificationStatus} = 'verified' and ${table.revokedAt} is null`),
  check("platform_verified_contacts_type_check", sql`${table.contactType} in ('email', 'mobile')`),
  check("platform_verified_contacts_status_check", sql`${table.verificationStatus} in ('pending', 'verified', 'revoked')`),
  check("platform_verified_contacts_verified_at_check", sql`(${table.verificationStatus} = 'verified' and ${table.verifiedAt} is not null) or (${table.verificationStatus} <> 'verified' and ${table.verifiedAt} is null)`),
  check("platform_verified_contacts_revoked_at_check", sql`(${table.verificationStatus} = 'revoked' and ${table.revokedAt} is not null) or (${table.verificationStatus} <> 'revoked' and ${table.revokedAt} is null)`),
  check("platform_verified_contacts_nonce_length_check", sql`octet_length(${table.valueNonce}) = 12`),
  check("platform_verified_contacts_tag_length_check", sql`octet_length(${table.valueAuthTag}) = 16`),
  check("platform_verified_contacts_lookup_hash_length_check", sql`octet_length(${table.lookupHash}) = 32`),
]);

export const platformEntityProfiles = pgTable("platform_entity_profiles", {
  identityId: uuid("identity_id").primaryKey(),
  identityType: text("identity_type").notNull().default("entity"),
  entityType: text("entity_type").notNull(),
  verificationStatus: text("verification_status").notNull().default("pending"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  rejectedAt: timestamp("rejected_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  foreignKey({
    name: "platform_entity_profiles_identity_type_fk",
    columns: [table.identityId, table.identityType],
    foreignColumns: [platformIdentities.id, platformIdentities.identityType],
  }).onDelete("restrict"),
  index("platform_entity_profiles_type_idx").on(table.entityType),
  uniqueIndex("platform_entity_profiles_identity_type_unique").on(table.identityId, table.entityType),
  check("platform_entity_profiles_identity_type_check", sql`${table.identityType} = 'entity'`),
  check("platform_entity_profiles_type_check", sql`${table.entityType} in ('temple', 'organization', 'community', 'institution', 'other')`),
  check("platform_entity_profiles_verification_status_check", sql`${table.verificationStatus} in ('not_required', 'pending', 'verified', 'rejected')`),
  check("platform_entity_profiles_verified_at_check", sql`(${table.verificationStatus} = 'verified' and ${table.verifiedAt} is not null) or (${table.verificationStatus} <> 'verified' and ${table.verifiedAt} is null)`),
  check("platform_entity_profiles_rejected_at_check", sql`(${table.verificationStatus} = 'rejected' and ${table.rejectedAt} is not null) or (${table.verificationStatus} <> 'rejected' and ${table.rejectedAt} is null)`),
]);

export const platformIdentityRoles = pgTable("platform_identity_roles", {
  id: uuid("id").primaryKey().defaultRandom(),
  personIdentityId: uuid("person_identity_id").notNull().references(() => platformPersonProfiles.identityId, { onDelete: "restrict" }),
  roleCode: text("role_code").notNull(),
  scopeType: text("scope_type").notNull(),
  scopeIdentityId: uuid("scope_identity_id").references(() => platformEntityProfiles.identityId, { onDelete: "restrict" }),
  assignmentStatus: text("assignment_status").notNull().default("active"),
  verificationStatus: text("verification_status").notNull().default("pending"),
  assignedByIdentityId: uuid("assigned_by_identity_id").notNull().references(() => platformPersonProfiles.identityId, { onDelete: "restrict" }),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
}, table => [
  index("platform_identity_roles_person_status_idx").on(table.personIdentityId, table.assignmentStatus),
  index("platform_identity_roles_scope_idx").on(table.scopeType, table.scopeIdentityId, table.roleCode),
  uniqueIndex("platform_identity_roles_platform_active_unique")
    .on(table.personIdentityId, table.roleCode)
    .where(sql`${table.scopeType} = 'platform' and ${table.assignmentStatus} = 'active'`),
  uniqueIndex("platform_identity_roles_entity_active_unique")
    .on(table.personIdentityId, table.roleCode, table.scopeIdentityId)
    .where(sql`${table.scopeType} = 'entity' and ${table.assignmentStatus} = 'active'`),
  check("platform_identity_roles_code_check", sql`length(btrim(${table.roleCode})) between 1 and 80`),
  check("platform_identity_roles_scope_check", sql`(${table.scopeType} = 'platform' and ${table.scopeIdentityId} is null) or (${table.scopeType} = 'entity' and ${table.scopeIdentityId} is not null)`),
  check("platform_identity_roles_scope_type_check", sql`${table.scopeType} in ('platform', 'entity')`),
  check("platform_identity_roles_assignment_status_check", sql`${table.assignmentStatus} in ('active', 'revoked')`),
  check("platform_identity_roles_verification_status_check", sql`${table.verificationStatus} in ('not_required', 'pending', 'verified', 'rejected')`),
  check("platform_identity_roles_verified_at_check", sql`(${table.verificationStatus} = 'verified' and ${table.verifiedAt} is not null) or (${table.verificationStatus} <> 'verified' and ${table.verifiedAt} is null)`),
  check("platform_identity_roles_revoked_at_check", sql`(${table.assignmentStatus} = 'revoked' and ${table.revokedAt} is not null) or (${table.assignmentStatus} = 'active' and ${table.revokedAt} is null)`),
]);

export const platformIdentityRoleEvents = pgTable("platform_identity_role_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  roleAssignmentId: uuid("role_assignment_id").notNull().references(() => platformIdentityRoles.id, { onDelete: "restrict" }),
  actorIdentityId: uuid("actor_identity_id").notNull().references(() => platformPersonProfiles.identityId, { onDelete: "restrict" }),
  action: text("action").notNull(),
  previousVerificationStatus: text("previous_verification_status"),
  nextVerificationStatus: text("next_verification_status"),
  reason: text("reason").notNull(),
  changes: jsonb("changes").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  index("platform_identity_role_events_assignment_created_idx").on(table.roleAssignmentId, table.createdAt),
  check("platform_identity_role_events_reason_check", sql`length(btrim(${table.reason})) between 1 and 1000`),
]);

/**
 * Typed link to the existing Community entity row. Other entity domains should
 * add their own FK-backed link table rather than using an unchecked polymorphic ID.
 */
export const platformCommunityEntityLinks = pgTable("platform_community_entity_links", {
  communityId: uuid("community_id").primaryKey().references(() => communities.id, { onDelete: "restrict" }),
  identityId: uuid("identity_id").notNull().unique(),
  entityType: text("entity_type").notNull().default("community"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  foreignKey({
    name: "platform_community_entity_links_type_fk",
    columns: [table.identityId, table.entityType],
    foreignColumns: [platformEntityProfiles.identityId, platformEntityProfiles.entityType],
  }).onDelete("restrict"),
  index("platform_community_entity_links_identity_idx").on(table.identityId),
  check("platform_community_entity_links_type_check", sql`${table.entityType} = 'community'`),
]);

export const insertPlatformIdentitySchema = createInsertSchema(platformIdentities)
  .omit({ id: true, createdAt: true, closedAt: true });
export const insertPlatformPersonProfileSchema = createInsertSchema(platformPersonProfiles)
  .omit({ createdAt: true, updatedAt: true });
export const insertPlatformProviderSubjectSchema = createInsertSchema(platformProviderSubjects)
  .omit({ id: true, linkedAt: true, revokedAt: true });
export const insertPlatformVerifiedContactSchema = createInsertSchema(platformVerifiedContacts)
  .omit({ id: true, createdAt: true, updatedAt: true });
export const insertPlatformEntityProfileSchema = createInsertSchema(platformEntityProfiles)
  .omit({ createdAt: true, updatedAt: true });
export const insertPlatformIdentityRoleSchema = createInsertSchema(platformIdentityRoles)
  .omit({ id: true, assignedAt: true, verifiedAt: true, revokedAt: true });
export const insertPlatformIdentityRoleEventSchema = createInsertSchema(platformIdentityRoleEvents)
  .omit({ id: true, createdAt: true });
export const insertPlatformCommunityEntityLinkSchema = createInsertSchema(platformCommunityEntityLinks)
  .omit({ createdAt: true });

export type PlatformIdentity = typeof platformIdentities.$inferSelect;
export type PlatformPersonProfile = typeof platformPersonProfiles.$inferSelect;
export type PlatformProviderSubject = typeof platformProviderSubjects.$inferSelect;
export type PlatformVerifiedContact = typeof platformVerifiedContacts.$inferSelect;
export type PlatformEntityProfile = typeof platformEntityProfiles.$inferSelect;
export type PlatformIdentityRole = typeof platformIdentityRoles.$inferSelect;
export type PlatformIdentityRoleEvent = typeof platformIdentityRoleEvents.$inferSelect;
export type InsertPlatformIdentity = z.infer<typeof insertPlatformIdentitySchema>;
export type InsertPlatformPersonProfile = z.infer<typeof insertPlatformPersonProfileSchema>;
export type InsertPlatformProviderSubject = z.infer<typeof insertPlatformProviderSubjectSchema>;
export type InsertPlatformVerifiedContact = z.infer<typeof insertPlatformVerifiedContactSchema>;
export type InsertPlatformEntityProfile = z.infer<typeof insertPlatformEntityProfileSchema>;
export type InsertPlatformIdentityRole = z.infer<typeof insertPlatformIdentityRoleSchema>;
export type InsertPlatformIdentityRoleEvent = z.infer<typeof insertPlatformIdentityRoleEventSchema>;
export type InsertPlatformCommunityEntityLink = z.infer<typeof insertPlatformCommunityEntityLinkSchema>;
