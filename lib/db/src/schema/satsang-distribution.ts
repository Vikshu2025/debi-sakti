import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const satsangDistributionPlatforms = [
  "telegram",
  "facebook_page",
  "instagram",
  "whatsapp_business",
] as const;

export const satsangDistributionStatuses = [
  "draft",
  "pending_approval",
  "approved",
  "rejected",
  "scheduled",
  "queued",
  "sending",
  "accepted",
  "delivered",
  "failed",
  "cancelled",
  "needs_review",
] as const;

export const satsangDistributionPosts = pgTable("satsang_distribution_posts", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  status: text("status").notNull().default("draft"),
  createdByUserId: text("created_by_user_id").notNull(),
  updatedByUserId: text("updated_by_user_id").notNull(),
  contentVersion: integer("content_version").notNull().default(1),
  contentHash: text("content_hash"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  index("satsang_distribution_posts_status_created_idx").on(table.status, table.createdAt),
  index("satsang_distribution_posts_schedule_idx").on(table.scheduledAt, table.status),
  check("satsang_distribution_posts_title_check", sql`length(btrim(${table.title})) between 1 and 120`),
  check("satsang_distribution_posts_body_check", sql`length(btrim(${table.body})) between 1 and 1200`),
  check("satsang_distribution_posts_content_version_check", sql`${table.contentVersion} >= 1`),
  check(
    "satsang_distribution_posts_content_hash_check",
    sql`${table.contentHash} is null or ${table.contentHash} ~ '^[0-9a-f]{64}$'`,
  ),
  check(
    "satsang_distribution_posts_status_check",
    sql`${table.status} in ('draft', 'pending_approval', 'approved', 'rejected', 'scheduled', 'queued', 'sending', 'accepted', 'delivered', 'failed', 'cancelled', 'needs_review')`,
  ),
  check(
    "satsang_distribution_posts_schedule_state_check",
    sql`(${table.status} = 'scheduled' and ${table.scheduledAt} is not null)
      or (${table.status} <> 'scheduled')`,
  ),
]);

export const satsangDistributionDestinations = pgTable("satsang_distribution_destinations", {
  id: uuid("id").primaryKey().defaultRandom(),
  distributionId: uuid("distribution_id").notNull()
    .references(() => satsangDistributionPosts.id, { onDelete: "cascade" }),
  platform: text("platform").notNull(),
  status: text("status").notNull().default("draft"),
  lastResultCode: text("last_result_code"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex("satsang_distribution_destinations_post_platform_unique")
    .on(table.distributionId, table.platform),
  index("satsang_distribution_destinations_status_idx").on(table.status, table.updatedAt),
  check(
    "satsang_distribution_destinations_platform_check",
    sql`${table.platform} in ('telegram', 'facebook_page', 'instagram', 'whatsapp_business')`,
  ),
  check(
    "satsang_distribution_destinations_status_check",
    sql`${table.status} in ('draft', 'pending_approval', 'approved', 'rejected', 'scheduled', 'queued', 'sending', 'accepted', 'delivered', 'failed', 'cancelled', 'needs_review')`,
  ),
  check(
    "satsang_distribution_destinations_result_code_check",
    sql`${table.lastResultCode} is null or ${table.lastResultCode} ~ '^[a-z0-9_-]{1,80}$'`,
  ),
]);

export const satsangDistributionApprovals = pgTable("satsang_distribution_approvals", {
  id: uuid("id").primaryKey().defaultRandom(),
  distributionId: uuid("distribution_id").notNull()
    .references(() => satsangDistributionPosts.id, { onDelete: "restrict" }),
  decision: text("decision").notNull(),
  actorUserId: text("actor_user_id").notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  index("satsang_distribution_approvals_post_created_idx").on(table.distributionId, table.createdAt),
  check("satsang_distribution_approvals_decision_check", sql`${table.decision} in ('approved', 'rejected')`),
  check("satsang_distribution_approvals_reason_check", sql`length(btrim(${table.reason})) between 3 and 500`),
]);

export const satsangDistributionJobs = pgTable("satsang_distribution_jobs", {
  id: uuid("id").primaryKey().defaultRandom(),
  distributionId: uuid("distribution_id").notNull()
    .references(() => satsangDistributionPosts.id, { onDelete: "restrict" }),
  destinationId: uuid("destination_id").notNull()
    .references(() => satsangDistributionDestinations.id, { onDelete: "restrict" }),
  status: text("status").notNull().default("queued"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  attemptCount: integer("attempt_count").notNull().default(0),
  idempotencyKey: text("idempotency_key").notNull(),
  createdByUserId: text("created_by_user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  leaseExpiresAt: timestamp("lease_expires_at", { withTimezone: true }),
}, table => [
  uniqueIndex("satsang_distribution_jobs_idempotency_unique").on(table.idempotencyKey),
  uniqueIndex("satsang_distribution_jobs_open_destination_unique")
    .on(table.destinationId)
    .where(sql`${table.status} in ('scheduled', 'queued', 'sending')`),
  index("satsang_distribution_jobs_due_idx").on(table.status, table.scheduledAt),
  index("satsang_distribution_jobs_post_created_idx").on(table.distributionId, table.createdAt),
  index("satsang_distribution_jobs_sending_lease_idx").on(table.leaseExpiresAt)
    .where(sql`${table.status} = 'sending'`),
  check(
    "satsang_distribution_jobs_status_check",
    sql`${table.status} in ('scheduled', 'queued', 'sending', 'accepted', 'failed', 'cancelled', 'needs_review')`,
  ),
  check("satsang_distribution_jobs_attempt_count_check", sql`${table.attemptCount} between 0 and 3`),
  check("satsang_distribution_jobs_idempotency_check", sql`length(${table.idempotencyKey}) between 1 and 160`),
  check(
    "satsang_distribution_jobs_lease_check",
    sql`${table.leaseExpiresAt} is null or ${table.status} = 'sending'`,
  ),
  check(
    "satsang_distribution_jobs_cancelled_check",
    sql`(${table.status} = 'cancelled' and ${table.cancelledAt} is not null)
      or (${table.status} <> 'cancelled' and ${table.cancelledAt} is null)`,
  ),
]);

export const satsangDistributionAttempts = pgTable("satsang_distribution_attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  jobId: uuid("job_id").notNull()
    .references(() => satsangDistributionJobs.id, { onDelete: "restrict" }),
  destinationId: uuid("destination_id").notNull()
    .references(() => satsangDistributionDestinations.id, { onDelete: "restrict" }),
  platform: text("platform").notNull(),
  attemptNumber: integer("attempt_number").notNull(),
  status: text("status").notNull(),
  evidence: text("evidence").notNull().default("none"),
  resultCode: text("result_code"),
  idempotencyKey: text("idempotency_key").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
}, table => [
  uniqueIndex("satsang_distribution_attempts_job_number_unique").on(table.jobId, table.attemptNumber),
  uniqueIndex("satsang_distribution_attempts_idempotency_unique").on(table.idempotencyKey),
  index("satsang_distribution_attempts_destination_created_idx").on(table.destinationId, table.startedAt),
  check(
    "satsang_distribution_attempts_platform_check",
    sql`${table.platform} in ('telegram', 'facebook_page', 'instagram', 'whatsapp_business')`,
  ),
  check(
    "satsang_distribution_attempts_status_check",
    sql`${table.status} in ('sending', 'accepted', 'delivered', 'failed', 'needs_review')`,
  ),
  check(
    "satsang_distribution_attempts_evidence_check",
    sql`${table.evidence} in ('none', 'fake_acceptance', 'fake_failure', 'provider_acceptance', 'provider_delivery', 'provider_failure')`,
  ),
  check(
    "satsang_distribution_attempts_delivery_evidence_check",
    sql`${table.status} <> 'delivered' or ${table.evidence} = 'provider_delivery'`,
  ),
  check(
    "satsang_distribution_attempts_fake_truth_check",
    sql`${table.evidence} not in ('fake_acceptance', 'fake_failure')
      or ${table.status} in ('accepted', 'failed')`,
  ),
  check("satsang_distribution_attempts_attempt_number_check", sql`${table.attemptNumber} between 1 and 3`),
  check(
    "satsang_distribution_attempts_result_code_check",
    sql`${table.resultCode} is null or ${table.resultCode} ~ '^[a-z0-9_-]{1,80}$'`,
  ),
  check(
    "satsang_distribution_attempts_completed_check",
    sql`(${table.status} = 'sending' and ${table.completedAt} is null)
      or (${table.status} <> 'sending' and ${table.completedAt} is not null)`,
  ),
]);

export const satsangDistributionAuditEvents = pgTable("satsang_distribution_audit_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  distributionId: uuid("distribution_id").notNull()
    .references(() => satsangDistributionPosts.id, { onDelete: "restrict" }),
  actorUserId: text("actor_user_id").notNull(),
  action: text("action").notNull(),
  details: jsonb("details").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  index("satsang_distribution_audit_post_created_idx").on(table.distributionId, table.createdAt),
  check(
    "satsang_distribution_audit_action_check",
    sql`${table.action} in ('created', 'updated', 'submitted', 'approved', 'rejected', 'scheduled', 'cancelled', 'test_dispatch_started', 'test_dispatch_completed', 'retry_requested', 'test_dispatch_needs_review')`,
  ),
]);

export const satsangDistributionProviderEvents = pgTable("satsang_distribution_provider_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  distributionId: uuid("distribution_id").notNull()
    .references(() => satsangDistributionPosts.id, { onDelete: "restrict" }),
  destinationId: uuid("destination_id").notNull()
    .references(() => satsangDistributionDestinations.id, { onDelete: "restrict" }),
  attemptId: uuid("attempt_id")
    .references(() => satsangDistributionAttempts.id, { onDelete: "restrict" }),
  platform: text("platform").notNull(),
  eventType: text("event_type").notNull(),
  status: text("status").notNull(),
  evidence: text("evidence").notNull(),
  eventFingerprint: text("event_fingerprint").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex("satsang_distribution_provider_events_fingerprint_unique").on(table.eventFingerprint),
  index("satsang_distribution_provider_events_destination_received_idx").on(table.destinationId, table.receivedAt),
  check(
    "satsang_distribution_provider_events_platform_check",
    sql`${table.platform} in ('telegram', 'facebook_page', 'instagram', 'whatsapp_business')`,
  ),
  check(
    "satsang_distribution_provider_events_status_check",
    sql`${table.status} in ('accepted', 'delivered', 'failed', 'needs_review')`,
  ),
  check(
    "satsang_distribution_provider_events_evidence_check",
    sql`${table.evidence} in ('fake_acceptance', 'fake_failure', 'provider_acceptance', 'provider_delivery', 'provider_failure')`,
  ),
  check(
    "satsang_distribution_provider_events_truth_check",
    sql`(${table.status} <> 'delivered' or ${table.evidence} = 'provider_delivery')
      and (${table.evidence} not in ('fake_acceptance', 'fake_failure') or ${table.status} in ('accepted', 'failed'))`,
  ),
  check(
    "satsang_distribution_provider_events_fingerprint_check",
    sql`${table.eventFingerprint} ~ '^[0-9a-f]{64}$'`,
  ),
]);

export const insertSatsangDistributionPostSchema = createInsertSchema(satsangDistributionPosts)
  .omit({ id: true, createdAt: true, updatedAt: true });
export const insertSatsangDistributionDestinationSchema = createInsertSchema(satsangDistributionDestinations)
  .omit({ id: true, createdAt: true, updatedAt: true });

export type SatsangDistributionPost = typeof satsangDistributionPosts.$inferSelect;
export type SatsangDistributionDestination = typeof satsangDistributionDestinations.$inferSelect;
export type SatsangDistributionApproval = typeof satsangDistributionApprovals.$inferSelect;
export type SatsangDistributionJob = typeof satsangDistributionJobs.$inferSelect;
export type SatsangDistributionAttempt = typeof satsangDistributionAttempts.$inferSelect;
export type SatsangDistributionAuditEvent = typeof satsangDistributionAuditEvents.$inferSelect;
export type SatsangDistributionProviderEvent = typeof satsangDistributionProviderEvents.$inferSelect;
export type InsertSatsangDistributionPost = z.infer<typeof insertSatsangDistributionPostSchema>;
