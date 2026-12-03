import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Community feature records use the Clerk subject directly as user_id.
 * There is deliberately no duplicate application user registry and no
 * relationship to Puja, Samagri, payment, checkout, or address tables.
 */
export const communityProfiles = pgTable("community_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull(),
  displayName: text("display_name").notNull(),
  bio: text("bio").notNull().default(""),
    visibility: text("visibility").notNull().default("private"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex("community_profiles_user_unique").on(table.userId),
  check("community_profiles_visibility_check", sql`${table.visibility} in ('public', 'private')`),
]);

export const communities = pgTable("communities", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  communityType: text("community_type").notNull(),
  category: text("category").notNull(),
  topics: text("topics").array().notNull().default(sql`'{}'::text[]`),
  guidelines: text("guidelines").array().notNull().default(sql`'{}'::text[]`),
  visibility: text("visibility").notNull().default("public"),
  joinPolicy: text("join_policy").notNull().default("open"),
  approvalStatus: text("approval_status").notNull().default("pending"),
  verificationStatus: text("verification_status").notNull().default("not_required"),
  ownerUserId: text("owner_user_id").notNull(),
  approvedByUserId: text("approved_by_user_id"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  index("communities_public_discovery_idx").on(table.approvalStatus, table.visibility, table.category),
  index("communities_owner_created_idx").on(table.ownerUserId, table.createdAt),
  check("communities_type_check", sql`${table.communityType} in ('individual', 'organization', 'temple', 'group')`),
  check("communities_visibility_check", sql`${table.visibility} in ('public', 'unlisted', 'private')`),
  check("communities_join_policy_check", sql`${table.joinPolicy} in ('open', 'approval')`),
  check("communities_approval_status_check", sql`${table.approvalStatus} in ('pending', 'approved', 'rejected', 'suspended', 'withdrawn')`),
  check("communities_verification_status_check", sql`${table.verificationStatus} in ('not_required', 'pending', 'verified', 'rejected')`),
]);

export const communityFollows = pgTable("community_follows", {
  id: uuid("id").primaryKey().defaultRandom(),
  communityId: uuid("community_id").notNull().references(() => communities.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex("community_follows_community_user_unique").on(table.communityId, table.userId),
  index("community_follows_user_created_idx").on(table.userId, table.createdAt),
]);

export const communityMemberships = pgTable("community_memberships", {
  id: uuid("id").primaryKey().defaultRandom(),
  communityId: uuid("community_id").notNull().references(() => communities.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  role: text("role").notNull().default("member"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex("community_memberships_community_user_unique").on(table.communityId, table.userId),
  index("community_memberships_user_created_idx").on(table.userId, table.createdAt),
  check("community_memberships_role_check", sql`${table.role} in ('member', 'moderator')`),
]);

export const communityJoinRequests = pgTable("community_join_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  communityId: uuid("community_id").notNull().references(() => communities.id, { onDelete: "cascade" }),
  requesterUserId: text("requester_user_id").notNull(),
  status: text("status").notNull().default("pending"),
  reviewedByUserId: text("reviewed_by_user_id"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex("community_join_requests_community_user_unique").on(table.communityId, table.requesterUserId),
  index("community_join_requests_community_status_idx").on(table.communityId, table.status, table.createdAt),
  check("community_join_requests_status_check", sql`${table.status} in ('pending', 'approved', 'declined', 'cancelled')`),
]);

export const communityPosts = pgTable("community_posts", {
  id: uuid("id").primaryKey().defaultRandom(),
  communityId: uuid("community_id").notNull().references(() => communities.id, { onDelete: "cascade" }),
  authorUserId: text("author_user_id").notNull(),
  body: text("body").notNull().default(""),
  externalUrl: text("external_url"),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  index("community_posts_community_created_idx").on(table.communityId, table.status, table.createdAt),
  index("community_posts_author_created_idx").on(table.authorUserId, table.createdAt),
  check("community_posts_status_check", sql`${table.status} in ('published', 'hidden', 'removed', 'deleted')`),
]);

export const communityComments = pgTable("community_comments", {
  id: uuid("id").primaryKey().defaultRandom(),
  postId: uuid("post_id").notNull().references(() => communityPosts.id, { onDelete: "cascade" }),
  authorUserId: text("author_user_id").notNull(),
  body: text("body").notNull(),
  status: text("status").notNull().default("published"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  index("community_comments_post_created_idx").on(table.postId, table.status, table.createdAt),
  check("community_comments_status_check", sql`${table.status} in ('published', 'hidden', 'removed')`),
]);

export const communityReactions = pgTable("community_reactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  postId: uuid("post_id").notNull().references(() => communityPosts.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  reaction: text("reaction").notNull().default("appreciate"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex("community_reactions_post_user_unique").on(table.postId, table.userId),
  check("community_reactions_kind_check", sql`${table.reaction} = 'appreciate'`),
]);

export const communityBlocks = pgTable("community_blocks", {
  id: uuid("id").primaryKey().defaultRandom(),
  blockerUserId: text("blocker_user_id").notNull(),
  blockedUserId: text("blocked_user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex("community_blocks_pair_unique").on(table.blockerUserId, table.blockedUserId),
  check("community_blocks_not_self_check", sql`${table.blockerUserId} <> ${table.blockedUserId}`),
]);

export const communityReports = pgTable("community_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  reporterUserId: text("reporter_user_id").notNull(),
  communityId: uuid("community_id").references(() => communities.id, { onDelete: "cascade" }),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  reason: text("reason").notNull(),
  details: text("details").notNull().default(""),
  status: text("status").notNull().default("open"),
  reviewedByUserId: text("reviewed_by_user_id"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  index("community_reports_open_created_idx").on(table.status, table.createdAt),
  index("community_reports_scope_created_idx").on(table.communityId, table.status, table.createdAt),
  check("community_reports_target_type_check", sql`${table.targetType} in ('profile', 'community', 'post', 'comment')`),
  check("community_reports_status_check", sql`${table.status} in ('open', 'reviewing', 'resolved', 'dismissed')`),
]);

export const communityPlatformAdmins = pgTable("community_platform_admins", {
  userId: text("user_id").primaryKey(),
  grantedByUserId: text("granted_by_user_id"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
}, table => [
  index("community_platform_admins_active_idx").on(table.active),
]);

export const communityModerationActions = pgTable("community_moderation_actions", {
  id: uuid("id").primaryKey().defaultRandom(),
  actorUserId: text("actor_user_id").notNull(),
  communityId: uuid("community_id").references(() => communities.id, { onDelete: "set null" }),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  action: text("action").notNull(),
  reason: text("reason").notNull(),
  changes: jsonb("changes").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  index("community_moderation_actions_community_created_idx").on(table.communityId, table.createdAt),
  index("community_moderation_actions_target_created_idx").on(table.targetType, table.targetId, table.createdAt),
]);

export type CommunityProfile = typeof communityProfiles.$inferSelect;
export type Community = typeof communities.$inferSelect;
export type CommunityMembership = typeof communityMemberships.$inferSelect;
export type CommunityPost = typeof communityPosts.$inferSelect;
export type CommunityReport = typeof communityReports.$inferSelect;
export type CommunityModerationAction = typeof communityModerationActions.$inferSelect;
