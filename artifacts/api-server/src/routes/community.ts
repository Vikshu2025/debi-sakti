import { randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { Router, type Request, type RequestHandler } from "express";
import { and, desc, eq, inArray, lt, or, sql } from "drizzle-orm";
import {
  CreateCommunityApplicationResponse,
  CreateCommunityCommentResponse,
  CreateCommunityPostResponse,
  CreateCommunityCommentParams,
  CreateCommunityPostParams,
  GetCommunityProfileResponse,
  GetPublicCommunityProfileResponse,
  JoinCommunityResponse,
  ListCommunityApplicationsResponse,
  ListCommunityJoinRequestsResponse,
  ListCommunityPostsResponse,
  ListCommunityPostCommentsResponse,
  ListCommunityReportsResponse,
  ListPublicCommunitiesResponse,
  ReportCommunityContentResponse,
  ActOnCommunityReportResponse,
  ReviewCommunityApplicationResponse,
  UpdateCommunityProfileResponse,
  FollowCommunityResponse,
  UnfollowCommunityResponse,
  ListMyCommunitiesResponse,
  UpdateOwnedCommunityBody,
  UpdateOwnedCommunityParams,
  UpdateOwnedCommunityResponse,
  ListCommunityAuditParams,
  ListCommunityAuditResponse,
  CreateCommunityApplicationBody,
  CreateCommunityCommentBody,
  CreateCommunityPostBody,
  UpdateCommunityPostBody,
  UpdateCommunityPostParams,
  UpdateCommunityPostResponse,
  DeleteCommunityPostParams,
  GetPublicCommunityProfileParams,
  ListCommunityJoinRequestsParams,
  ListCommunityPostsQueryParams,
  ListCommunityPostCommentsQueryParams,
  AppointCommunityModeratorBody,
  AppointCommunityModeratorParams,
  RemoveCommunityModeratorParams,
  ReviewCommunityApplicationBody,
  ReviewCommunityApplicationParams,
  WithdrawCommunityApplicationParams,
  WithdrawCommunityApplicationResponse,
  ReportCommunityContentBody,
  ActOnCommunityReportBody,
  ActOnCommunityReportParams,
  UpdateCommunityProfileBody,
  FollowCommunityParams,
  UnfollowCommunityParams,
  JoinCommunityParams,
  DecideCommunityJoinRequestParams,
  DecideCommunityJoinRequestBody,
  DecideCommunityJoinRequestResponse,
  SetCommunityReactionParams,
  RemoveCommunityReactionParams,
  BlockCommunityProfileParams,
  UnblockCommunityProfileParams,
  COMMUNITY_MAX_PENDING_APPLICATIONS,
} from "@workspace/api-zod";
import {
  communityBlocks,
  communityComments,
  communityFollows,
  communityJoinRequests,
  communityMemberships,
  communityModerationActions,
  communityPlatformAdmins,
  communityPosts,
  communityProfiles,
  communityReactions,
  communityReports,
  communities,
  db,
} from "@workspace/db";
import { z } from "zod";
import {
  getPlatformUserId,
  requireVerifiedPlatformEmail,
  type VerifiedEmailLookup,
} from "../lib/platform-identity";
import {
  getDistinctSatsangDisplayName,
  publicSatsangProfileFields,
  resolveEffectiveSatsangDisplayName,
} from "../lib/community-profile-domain";
import { currentSatsangDistributionTestModeDecision } from "../lib/satsang-distribution-gate";
import { createPostgresSatsangDistributionRepository } from "../lib/satsang-distribution-postgres-repository";
import { createSatsangDistributionRouter } from "./satsang-distribution";

const uuidSchema = z.string().uuid();
const reportStatusSchema = z.enum(["reviewing", "resolved", "dismissed"]);
const reportActionSchema = z.enum(["hide_content", "remove_content", "warn_owner", "no_action"]);

export type CommunityAccessRecord = {
  id: string;
  ownerUserId: string;
  approvalStatus: string;
  verificationStatus: string;
  visibility: string;
  communityType: string;
};

export function isCommunityPubliclyVisible(community: CommunityAccessRecord) {
  return isCommunityApprovedForContent(community) && community.visibility === "public";
}

function isCommunityApprovedForContent(community: CommunityAccessRecord) {
  return community.approvalStatus === "approved"
    && ((community.communityType !== "organization" && community.communityType !== "temple")
      || community.verificationStatus === "verified");
}

export function canManageCommunity(
  userId: string,
  community: CommunityAccessRecord,
  moderatorUserIds: readonly string[],
) {
  return community.ownerUserId === userId || moderatorUserIds.includes(userId);
}

export function canAppointCommunityModerators(userId: string, community: CommunityAccessRecord) {
  return community.ownerUserId === userId;
}

function profilePublic(profile: typeof communityProfiles.$inferSelect | undefined) {
  return publicSatsangProfileFields(profile);
}

function profilePrivate(profile: typeof communityProfiles.$inferSelect | undefined) {
  if (!profile) return null;
  return {
    id: profile.id,
    displayName: profile.displayName,
    bio: profile.bio,
    visibility: profile.visibility as "public" | "private",
    createdAt: profile.createdAt.toISOString(),
    updatedAt: profile.updatedAt.toISOString(),
  };
}

function privateProfileView(
  profile: typeof communityProfiles.$inferSelect | undefined,
  mainProfileName: string | null,
) {
  if (!profile) return null;
  const satsangDisplayName = getDistinctSatsangDisplayName(profile.displayName, mainProfileName);
  return {
    ...profilePrivate(profile),
    useSatsangDisplayName: Boolean(satsangDisplayName),
    satsangDisplayName,
  };
}

async function communityRow(id: string) {
  const [row] = await db.select().from(communities).where(eq(communities.id, id)).limit(1);
  return row ?? null;
}

async function profileRow(userId: string) {
  const [row] = await db.select().from(communityProfiles).where(eq(communityProfiles.userId, userId)).limit(1);
  return row ?? null;
}

async function profileIdRow(profileId: string) {
  const [row] = await db.select().from(communityProfiles).where(eq(communityProfiles.id, profileId)).limit(1);
  return row ?? null;
}

async function isPlatformAdmin(userId: string) {
  const [row] = await db.select({ userId: communityPlatformAdmins.userId })
    .from(communityPlatformAdmins)
    .where(and(eq(communityPlatformAdmins.userId, userId), eq(communityPlatformAdmins.active, true)))
    .limit(1);
  return !!row;
}

async function moderatorIds(communityId: string) {
  const rows = await db.select({ userId: communityMemberships.userId })
    .from(communityMemberships)
    .where(and(
      eq(communityMemberships.communityId, communityId),
      eq(communityMemberships.role, "moderator"),
    ));
  return rows.map(row => row.userId);
}

async function canModerate(userId: string, communityId: string | null) {
  if (await isPlatformAdmin(userId)) return true;
  if (!communityId) return false;
  const community = await communityRow(communityId);
  return !!community && canManageCommunity(userId, community, await moderatorIds(communityId));
}

async function communitySummary(row: typeof communities.$inferSelect) {
  const [follows, memberships] = await Promise.all([
    db.select({ value: sql<number>`count(*)::int` }).from(communityFollows)
      .where(eq(communityFollows.communityId, row.id)),
    db.select({ value: sql<number>`count(*)::int` }).from(communityMemberships)
      .where(eq(communityMemberships.communityId, row.id)),
  ]);
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    communityType: row.communityType as "individual" | "organization" | "temple" | "group",
    category: row.category as "deity" | "temple" | "organization" | "festival" | "interest",
    topics: row.topics,
    guidelines: row.guidelines,
    visibility: row.visibility as "public" | "unlisted" | "private",
    joinPolicy: row.joinPolicy as "open" | "approval",
    approvalStatus: row.approvalStatus as "pending" | "approved" | "rejected" | "suspended",
    verificationStatus: row.verificationStatus as "not_required" | "pending" | "verified" | "rejected",
    followerCount: Number(follows[0]?.value ?? 0),
    memberCount: Number(memberships[0]?.value ?? 0),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function postForViewer(
  post: typeof communityPosts.$inferSelect,
  community: typeof communities.$inferSelect,
  viewerId: string | null,
) {
  const [author, reactionCountRows, commentCountRows, viewerReactionRows, membershipRows] = await Promise.all([
    db.select().from(communityProfiles).where(eq(communityProfiles.userId, post.authorUserId)).limit(1),
    db.select({ count: sql<number>`count(*)::int` }).from(communityReactions)
      .where(eq(communityReactions.postId, post.id)),
    db.select({ count: sql<number>`count(*)::int` }).from(communityComments)
      .where(and(eq(communityComments.postId, post.id), eq(communityComments.status, "published"))),
    viewerId
      ? db.select({ id: communityReactions.id }).from(communityReactions)
        .where(and(eq(communityReactions.postId, post.id), eq(communityReactions.userId, viewerId))).limit(1)
      : Promise.resolve([]),
    viewerId && community.ownerUserId !== viewerId
      ? db.select({ id: communityMemberships.id }).from(communityMemberships)
        .where(and(
          eq(communityMemberships.communityId, community.id),
          eq(communityMemberships.userId, viewerId),
        )).limit(1)
      : Promise.resolve([]),
  ]);
  return {
    id: post.id,
    communityId: post.communityId,
    communityName: community.name,
    authorProfileId: author[0]?.visibility === "public" ? author[0].id : null,
    authorDisplayName: author[0]?.visibility === "public" ? author[0].displayName : "Satsang member",
    body: post.body,
    externalUrl: post.externalUrl,
    createdAt: post.createdAt.toISOString(),
    updatedAt: post.updatedAt.toISOString(),
    reactionCount: Number(reactionCountRows[0]?.count ?? 0),
    commentCount: Number(commentCountRows[0]?.count ?? 0),
    viewerHasReacted: viewerReactionRows.length > 0,
    viewerIsAuthor: viewerId === post.authorUserId,
    viewerCanInteract: !!viewerId && (community.ownerUserId === viewerId || membershipRows.length > 0),
  };
}

async function publicComment(comment: typeof communityComments.$inferSelect) {
  const [author] = await db.select().from(communityProfiles)
    .where(eq(communityProfiles.userId, comment.authorUserId)).limit(1);
  return {
    id: comment.id,
    postId: comment.postId,
    authorProfileId: author?.visibility === "public" ? author.id : null,
    authorDisplayName: author?.visibility === "public" ? author.displayName : "Satsang member",
    body: comment.body,
    createdAt: comment.createdAt.toISOString(),
  };
}

function authUser(req: Request) {
  return String(req.res?.locals.platformUserId ?? getPlatformUserId(req) ?? "");
}

function viewerUserId(req: Request): string | null {
  if (req.res?.locals && Object.prototype.hasOwnProperty.call(req.res.locals, "platformUserId")) {
    const userId = req.res.locals.platformUserId;
    return typeof userId === "string" && userId.length > 0 ? userId : null;
  }
  try {
    return getPlatformUserId(req);
  } catch {
    return null;
  }
}

async function canReadCommunity(userId: string | null, community: typeof communities.$inferSelect) {
  if (!isCommunityApprovedForContent(community)) return false;
  if (community.visibility === "public") return true;
  if (!userId) return false;
  if (community.ownerUserId === userId) return true;
  const [membership] = await db.select({ id: communityMemberships.id }).from(communityMemberships)
    .where(and(
      eq(communityMemberships.communityId, community.id),
      eq(communityMemberships.userId, userId),
    )).limit(1);
  return !!membership;
}

async function isBlockedBetween(firstUserId: string, secondUserId: string) {
  const [blocked] = await db.select({ id: communityBlocks.id }).from(communityBlocks).where(or(
    and(eq(communityBlocks.blockerUserId, firstUserId), eq(communityBlocks.blockedUserId, secondUserId)),
    and(eq(communityBlocks.blockerUserId, secondUserId), eq(communityBlocks.blockedUserId, firstUserId)),
  )).limit(1);
  return !!blocked;
}

function safeCommunitySlugText(value: string) {
  // Avoid obvious contact details in public profile/community copy. This is a
  // basic safeguard, not a substitute for moderation or user reporting.
  const hasEmail = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(value);
  const hasPhone = /(?:\+?\d[\d\s().-]{7,}\d)/.test(value);
  return !hasEmail && !hasPhone;
}

function safeExternalUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (url.protocol !== "https:" || url.username || url.password
      || !host.includes(".") || host === "localhost"
      || host.endsWith(".localhost") || host.endsWith(".local")
      || isIP(host)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function requireUser(req: Request, res: Parameters<RequestHandler>[1], next: Parameters<RequestHandler>[2]) {
  const userId = getPlatformUserId(req);
  if (!userId) {
    res.status(401).json({ code: "AUTHENTICATION_REQUIRED", message: "Sign in to continue." });
    return;
  }
  res.locals.platformUserId = userId;
  next();
}

const verifiedAccount: RequestHandler[] = [
  requireUser,
  requireVerifiedPlatformEmail(),
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    const hasBody = Number(req.get("content-length") ?? 0) > 0 || !!req.get("transfer-encoding");
    const mutatingMethod = ["POST", "PUT", "PATCH", "DELETE"].includes(req.method);
    if (req.get("sec-fetch-site") === "cross-site"
      || (mutatingMethod && hasBody && !req.is("application/json"))) {
      res.status(400).json({ message: "Please use the signed-in DEBI SAKTI Satsang page." });
      return;
    }
    next();
  },
];

export function createCommunityRouter(options: {
  authenticate?: RequestHandler;
  verifiedEmailLookup?: VerifiedEmailLookup;
  enabled?: boolean;
} = {}) {
  const router = Router();
  const enabled = options.enabled === true;
  const auth = options.authenticate ?? requireUser;
  const verified = options.verifiedEmailLookup
    ? [auth, requireVerifiedPlatformEmail(options.verifiedEmailLookup), verifiedAccount[2]]
    : [auth, ...verifiedAccount.slice(1)];

  router.use((_req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Cache-Control", "no-store");
    if (!enabled) {
      res.status(503).json({ code: "COMMUNITY_DISABLED", message: "Satsang services are not enabled in this environment." });
      return;
    }
    next();
  });

  router.use("/admin/distributions", createSatsangDistributionRouter({
    beforeAdmin: verified,
    getActorId: req => getPlatformUserId(req) ?? "",
    isPlatformAdmin,
    repository: createPostgresSatsangDistributionRepository(),
    testModeDecision: currentSatsangDistributionTestModeDecision,
  }));

  router.get("/communities", async (req, res): Promise<void> => {
    const query = z.object({
      search: z.string().trim().max(100).optional(),
      category: z.enum(["all", "deity", "temple", "organization", "festival", "interest"]).optional(),
    }).safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ message: "Invalid Satsang search filters." });
      return;
    }
    const search = query.data.search?.trim();
    const rows = await db.select().from(communities)
      .where(and(
        eq(communities.approvalStatus, "approved"),
        eq(communities.visibility, "public"),
        query.data.category && query.data.category !== "all" ? eq(communities.category, query.data.category) : undefined,
        search ? sql`lower(${communities.name} || ' ' || ${communities.description}) like ${`%${search.toLowerCase()}%`}` : undefined,
      ))
      .orderBy(desc(communities.createdAt))
      .limit(50);
    const visible = rows.filter(isCommunityPubliclyVisible);
    res.json(ListPublicCommunitiesResponse.parse({ communities: await Promise.all(visible.map(communitySummary)) }));
  });

  router.get("/profiles/:profileId", async (req, res): Promise<void> => {
    const parsed = GetPublicCommunityProfileParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(404).json({ message: "Profile not found." });
      return;
    }
    const row = await profileIdRow(parsed.data.profileId);
    const profile = profilePublic(row ?? undefined);
    if (!profile) {
      res.status(404).json({ message: "Profile not found." });
      return;
    }
    const viewerId = getPlatformUserId(req);
    if (viewerId && row && row.userId !== viewerId) {
      const [blocked] = await db.select({ id: communityBlocks.id }).from(communityBlocks).where(or(
        and(eq(communityBlocks.blockerUserId, viewerId), eq(communityBlocks.blockedUserId, row.userId)),
        and(eq(communityBlocks.blockerUserId, row.userId), eq(communityBlocks.blockedUserId, viewerId)),
      )).limit(1);
      if (blocked) {
        res.status(404).json({ message: "Profile not found." });
        return;
      }
    }
    res.json(GetPublicCommunityProfileResponse.parse({ profile }));
  });

  router.get("/profile", ...verified, async (_req, res): Promise<void> => {
    const userId = authUser(_req);
    const row = await profileRow(userId);
    res.json(GetCommunityProfileResponse.parse({
      profile: privateProfileView(row ?? undefined, null),
    }));
  });

  router.put("/profile", ...verified, async (req, res): Promise<void> => {
    const parsed = UpdateCommunityProfileBody.safeParse(req.body);
    if (!parsed.success || !safeCommunitySlugText([
      parsed.data.displayName,
      parsed.data.satsangDisplayName ?? "",
      parsed.data.bio,
    ].join(" "))) {
      res.status(400).json({ message: "Check the display name and bio. Do not include personal contact details." });
      return;
    }
    const userId = authUser(req);
    const effectiveDisplayName = resolveEffectiveSatsangDisplayName({
      useSatsangDisplayName: parsed.data.useSatsangDisplayName === true,
      satsangDisplayName: parsed.data.satsangDisplayName ?? "",
      profileName: null,
      legacyDisplayName: parsed.data.displayName,
    });
    if (!effectiveDisplayName || effectiveDisplayName.length > 80) {
      res.status(400).json({ message: "Add a Profile Name or a Satsang Display Name before saving." });
      return;
    }
    const [saved] = await db.insert(communityProfiles).values({
      userId,
      displayName: effectiveDisplayName,
      bio: parsed.data.bio.trim(),
      visibility: parsed.data.visibility,
    }).onConflictDoUpdate({
      target: communityProfiles.userId,
      set: {
        displayName: effectiveDisplayName,
        bio: parsed.data.bio.trim(),
        visibility: parsed.data.visibility,
        updatedAt: new Date(),
      },
    }).returning();
    res.json(UpdateCommunityProfileResponse.parse({
      profile: privateProfileView(saved, null),
    }));
  });

  router.post("/communities", ...verified, async (req, res): Promise<void> => {
    const parsed = CreateCommunityApplicationBody.safeParse(req.body);
    if (!parsed.success || !safeCommunitySlugText(parsed.data.name + " " + parsed.data.description)) {
      res.status(400).json({ message: "Check the Satsang name and description. Do not include contact details." });
      return;
    }
    const now = new Date();
    const type = parsed.data.communityType;
    const ownerUserId = authUser(req);
    const normalizedName = parsed.data.name.trim().toLowerCase();
    const result = await db.transaction(async tx => {
      // Serialize application creation/withdrawal per Clerk owner so the
      // pending-count check and insert cannot race across API workers.
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${ownerUserId}, 0))`);
      const [duplicate] = await tx.select({ id: communities.id }).from(communities).where(and(
        eq(communities.ownerUserId, ownerUserId),
        eq(communities.communityType, type),
        inArray(communities.approvalStatus, ["pending", "approved", "suspended"]),
        sql`lower(trim(${communities.name})) = ${normalizedName}`,
      )).limit(1);
      if (duplicate) return { kind: "duplicate" as const };

      const [pending] = await tx.select({ count: sql<number>`count(*)::int` }).from(communities).where(and(
        eq(communities.ownerUserId, ownerUserId),
        eq(communities.approvalStatus, "pending"),
      ));
      const pendingCount = pending?.count ?? 0;
      if (pendingCount >= COMMUNITY_MAX_PENDING_APPLICATIONS) {
        return { kind: "limit" as const, pendingCount };
      }

      const [community] = await tx.insert(communities).values({
        ...parsed.data,
        name: parsed.data.name.trim(),
        ownerUserId,
        approvalStatus: "pending",
        verificationStatus: type === "organization" || type === "temple" ? "pending" : "not_required",
        createdAt: now,
        updatedAt: now,
      }).returning();
      await tx.insert(communityMemberships).values({
        communityId: community.id,
        userId: ownerUserId,
        role: "member",
      }).onConflictDoNothing();
      await tx.insert(communityModerationActions).values({
        actorUserId: ownerUserId,
        communityId: community.id,
        targetType: "community",
        targetId: community.id,
        action: "community_application_submitted",
        reason: "New community application submitted for platform review.",
        changes: { approvalStatus: "pending", verificationStatus: community.verificationStatus },
      });
      return { kind: "created" as const, community, pendingCount: pendingCount + 1 };
    });
    if (result.kind === "limit") {
      res.status(409).json({
        code: "PENDING_COMMUNITY_APPLICATION_LIMIT",
        message: "You have reached the maximum limit of 3 pending Satsang applications. You may submit another application when one of your pending applications is approved, rejected, or withdrawn.",
        pendingCount: result.pendingCount,
        limit: COMMUNITY_MAX_PENDING_APPLICATIONS,
      });
      return;
    }
    if (result.kind === "duplicate") {
      res.status(409).json({
        code: "DUPLICATE_COMMUNITY_APPLICATION",
        message: "A Satsang with this name and type is already pending or active in your account. Withdraw or resolve the existing application before submitting a duplicate.",
      });
      return;
    }
    res.status(201).json(CreateCommunityApplicationResponse.parse({ community: await communitySummary(result.community) }));
  });

  router.get("/my/communities", ...verified, async (req, res): Promise<void> => {
    const userId = authUser(req);
    const [ownedRows, followRows, membershipRows, requestRows] = await Promise.all([
      db.select().from(communities).where(eq(communities.ownerUserId, userId)),
      db.select({ communityId: communityFollows.communityId }).from(communityFollows)
        .where(eq(communityFollows.userId, userId)),
      db.select({ communityId: communityMemberships.communityId }).from(communityMemberships)
        .where(eq(communityMemberships.userId, userId)),
      db.select({ communityId: communityJoinRequests.communityId }).from(communityJoinRequests)
        .where(and(
          eq(communityJoinRequests.requesterUserId, userId),
          eq(communityJoinRequests.status, "pending"),
        )),
    ]);
    const load = async (rawIds: string[]) => {
      const ids = [...new Set(rawIds)];
      if (!ids.length) return [];
      const rows = await db.select().from(communities).where(inArray(communities.id, ids));
      return Promise.all(rows.map(communitySummary));
    };
    res.json(ListMyCommunitiesResponse.parse({
      owned: await Promise.all(ownedRows.map(communitySummary)),
      memberships: await load(membershipRows.map(row => row.communityId)),
      followed: await load(followRows.map(row => row.communityId)),
      joinRequests: await load(requestRows.map(row => row.communityId)),
    }));
  });

  router.post("/communities/:communityId/withdraw", ...verified, async (req, res): Promise<void> => {
    const params = WithdrawCommunityApplicationParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ message: "Invalid Satsang application." });
      return;
    }
    const ownerUserId = authUser(req);
    const now = new Date();
    const result = await db.transaction(async tx => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${ownerUserId}, 0))`);
      const [existing] = await tx.select().from(communities)
        .where(eq(communities.id, params.data.communityId)).for("update").limit(1);
      if (!existing) return { kind: "not_found" as const };
      if (existing.ownerUserId !== ownerUserId) return { kind: "forbidden" as const };
      if (existing.approvalStatus !== "pending") return { kind: "not_pending" as const };

      const [updated] = await tx.update(communities).set({
        approvalStatus: "withdrawn",
        approvedByUserId: null,
        approvedAt: null,
        updatedAt: now,
      }).where(and(
        eq(communities.id, existing.id),
        eq(communities.approvalStatus, "pending"),
      )).returning();
      if (!updated) return { kind: "not_pending" as const };
      await tx.insert(communityModerationActions).values({
        actorUserId: ownerUserId,
        communityId: existing.id,
        targetType: "community",
        targetId: existing.id,
        action: "community_application_withdrawn",
        reason: "Application withdrawn by its owner.",
        changes: { approvalStatus: "pending", nextApprovalStatus: "withdrawn" },
      });
      return { kind: "withdrawn" as const, community: updated };
    });
    if (result.kind === "not_found") {
      res.status(404).json({ message: "Satsang application not found." });
      return;
    }
    if (result.kind === "forbidden") {
      res.status(403).json({ message: "Only the application owner may withdraw it." });
      return;
    }
    if (result.kind === "not_pending") {
      res.status(409).json({ message: "Only a pending Satsang application can be withdrawn." });
      return;
    }
    res.status(200).json(WithdrawCommunityApplicationResponse.parse({
      community: await communitySummary(result.community),
    }));
  });

  router.patch("/communities/:communityId", ...verified, async (req, res): Promise<void> => {
    const params = UpdateOwnedCommunityParams.safeParse(req.params);
    const body = UpdateOwnedCommunityBody.safeParse(req.body);
    if (!params.success || !body.success
      || !safeCommunitySlugText(body.data.name + " " + body.data.description)) {
      res.status(400).json({ message: "Check the Satsang details. Do not include personal contact details." });
      return;
    }
    const existing = await communityRow(params.data.communityId);
    if (!existing) {
      res.status(404).json({ message: "Satsang not found." });
      return;
    }
    if (existing.ownerUserId !== authUser(req)) {
      res.status(403).json({ message: "Only the Satsang owner can edit it." });
      return;
    }
    const now = new Date();
    const [updated] = await db.transaction(async tx => {
      const rows = await tx.update(communities).set({
        name: body.data.name.trim(),
        description: body.data.description.trim(),
        topics: body.data.topics,
        guidelines: body.data.guidelines,
        visibility: body.data.visibility,
        joinPolicy: body.data.joinPolicy,
        updatedAt: now,
      }).where(and(
        eq(communities.id, existing.id),
        eq(communities.ownerUserId, authUser(req)),
      )).returning();
      await tx.insert(communityModerationActions).values({
        actorUserId: authUser(req),
        communityId: existing.id,
        targetType: "community",
        targetId: existing.id,
        action: "community_details_updated",
        reason: "Satsang owner updated descriptive or participation settings.",
        changes: {
          name: [existing.name, body.data.name.trim()],
          visibility: [existing.visibility, body.data.visibility],
          joinPolicy: [existing.joinPolicy, body.data.joinPolicy],
        },
      });
      return rows;
    });
    if (!updated) {
      res.status(404).json({ message: "Satsang not found." });
      return;
    }
    res.json(UpdateOwnedCommunityResponse.parse({ community: await communitySummary(updated) }));
  });

  router.post("/communities/:communityId/follow", ...verified, async (req, res): Promise<void> => {
    const parsed = FollowCommunityParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(404).json({ message: "Satsang not found." });
      return;
    }
    const community = await communityRow(parsed.data.communityId);
    if (!community || !isCommunityPubliclyVisible(community)) {
      res.status(404).json({ message: "Satsang not found." });
      return;
    }
    await db.insert(communityFollows).values({
      communityId: community.id, userId: authUser(req),
    }).onConflictDoNothing();
    res.json(FollowCommunityResponse.parse({ following: true }));
  });

  router.delete("/communities/:communityId/follow", ...verified, async (req, res): Promise<void> => {
    const parsed = UnfollowCommunityParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(404).json({ message: "Satsang not found." });
      return;
    }
    await db.delete(communityFollows).where(and(
      eq(communityFollows.communityId, parsed.data.communityId),
      eq(communityFollows.userId, authUser(req)),
    ));
    res.json(UnfollowCommunityResponse.parse({ following: false }));
  });

  router.post("/communities/:communityId/join", ...verified, async (req, res): Promise<void> => {
    const parsed = JoinCommunityParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(404).json({ message: "Satsang not found." });
      return;
    }
    const community = await communityRow(parsed.data.communityId);
    if (!community || !isCommunityApprovedForContent(community)) {
      res.status(404).json({ message: "Satsang not found." });
      return;
    }
    const userId = authUser(req);
    const [existing] = await db.select({ id: communityMemberships.id })
      .from(communityMemberships).where(and(
        eq(communityMemberships.communityId, community.id),
        eq(communityMemberships.userId, userId),
      )).limit(1);
    if (existing) {
      res.json(JoinCommunityResponse.parse({ result: "already_joined" }));
      return;
    }
    if (community.joinPolicy === "open") {
      await db.insert(communityMemberships).values({ communityId: community.id, userId })
        .onConflictDoNothing();
      res.json(JoinCommunityResponse.parse({ result: "joined" }));
      return;
    }
    await db.insert(communityJoinRequests).values({ communityId: community.id, requesterUserId: userId })
      .onConflictDoUpdate({
        target: [communityJoinRequests.communityId, communityJoinRequests.requesterUserId],
        set: { status: "pending", reviewedByUserId: null, reviewedAt: null, createdAt: new Date() },
      });
    res.json(JoinCommunityResponse.parse({ result: "request_pending" }));
  });

  router.get("/communities/:communityId/join-requests", ...verified, async (req, res): Promise<void> => {
    const parsed = ListCommunityJoinRequestsParams.safeParse(req.params);
    if (!parsed.success) {
      res.status(404).json({ message: "Satsang not found." });
      return;
    }
    const community = await communityRow(parsed.data.communityId);
    if (!community) {
      res.status(404).json({ message: "Satsang not found." });
      return;
    }
    if (!canManageCommunity(authUser(req), community, await moderatorIds(community.id))) {
      res.status(403).json({ message: "Only this Satsang's owner or moderator can review join requests." });
      return;
    }
    const rows = await db.select().from(communityJoinRequests).where(and(
      eq(communityJoinRequests.communityId, community.id),
      eq(communityJoinRequests.status, "pending"),
    )).orderBy(desc(communityJoinRequests.createdAt));
    const requests = await Promise.all(rows.map(async row => {
      const profile = await profileRow(row.requesterUserId);
      return {
        id: row.id,
        profileId: profile?.id ?? null,
        displayName: profile?.visibility === "public" ? profile.displayName : "Satsang member",
        status: row.status as "pending" | "approved" | "declined" | "cancelled",
        createdAt: row.createdAt.toISOString(),
      };
    }));
    res.json(ListCommunityJoinRequestsResponse.parse({ requests }));
  });

  router.patch("/communities/:communityId/join-requests/:requestId", ...verified, async (req, res): Promise<void> => {
    const params = DecideCommunityJoinRequestParams.safeParse(req.params);
    const body = DecideCommunityJoinRequestBody.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json({ message: "Invalid join-request decision." });
      return;
    }
    const community = await communityRow(params.data.communityId);
    if (!community) {
      res.status(404).json({ message: "Request not found." });
      return;
    }
    const actorId = authUser(req);
    if (!canManageCommunity(actorId, community, await moderatorIds(community.id))) {
      res.status(403).json({ message: "Not authorized to review this Satsang's requests." });
      return;
    }
    const result = await db.transaction(async tx => {
      const [request] = await tx.select().from(communityJoinRequests).where(and(
        eq(communityJoinRequests.id, params.data.requestId),
        eq(communityJoinRequests.communityId, community.id),
        eq(communityJoinRequests.status, "pending"),
      )).for("update").limit(1);
      if (!request) return null;
      const now = new Date();
      const [updated] = await tx.update(communityJoinRequests).set({
        status: body.data.decision,
        reviewedByUserId: actorId,
        reviewedAt: now,
      }).where(eq(communityJoinRequests.id, request.id)).returning();
      if (body.data.decision === "approved") {
        await tx.insert(communityMemberships).values({
          communityId: community.id, userId: request.requesterUserId,
        }).onConflictDoNothing();
      }
      await tx.insert(communityModerationActions).values({
        actorUserId: actorId,
        communityId: community.id,
        targetType: "join_request",
        targetId: request.id,
        action: `join_request_${body.data.decision}`,
        reason: body.data.reason.trim(),
        changes: { status: body.data.decision, previousStatus: request.status },
      });
      return updated;
    });
    if (!result) {
      res.status(404).json({ message: "Pending join request not found." });
      return;
    }
    const profile = await profileRow(result.requesterUserId);
    res.json(DecideCommunityJoinRequestResponse.parse({
      request: {
        id: result.id,
        profileId: profile?.id ?? null,
        displayName: profile?.visibility === "public" ? profile.displayName : "Satsang member",
        status: result.status,
        createdAt: result.createdAt.toISOString(),
      },
    }));
  });

  router.post("/communities/:communityId/moderators", ...verified, async (req, res): Promise<void> => {
    const params = AppointCommunityModeratorParams.safeParse(req.params);
    const body = AppointCommunityModeratorBody.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json({ message: "Invalid moderator assignment." });
      return;
    }
    const community = await communityRow(params.data.communityId);
    if (!community) {
      res.status(404).json({ message: "Satsang or profile not found." });
      return;
    }
    const actorId = authUser(req);
    if (!canAppointCommunityModerators(actorId, community)) {
      res.status(403).json({ message: "Only the Satsang owner can appoint moderators." });
      return;
    }
    const profile = await profileIdRow(body.data.profileId);
    if (!profile) {
      res.status(404).json({ message: "Satsang or profile not found." });
      return;
    }
    const [membership] = await db.select({ id: communityMemberships.id })
      .from(communityMemberships).where(and(
        eq(communityMemberships.communityId, community.id),
        eq(communityMemberships.userId, profile.userId),
      )).limit(1);
    if (!membership) {
      res.status(400).json({ message: "Only an existing member can be appointed moderator." });
      return;
    }
    await db.transaction(async tx => {
      await tx.update(communityMemberships).set({ role: "moderator", updatedAt: new Date() })
        .where(eq(communityMemberships.id, membership.id));
      await tx.insert(communityModerationActions).values({
        actorUserId: actorId, communityId: community.id, targetType: "membership",
        targetId: membership.id, action: "moderator_appointed", reason: body.data.reason,
        changes: { role: "member", nextRole: "moderator" },
      });
    });
    res.sendStatus(204);
  });

  router.delete("/communities/:communityId/moderators/:profileId", ...verified, async (req, res): Promise<void> => {
    const params = RemoveCommunityModeratorParams.safeParse(req.params);
    if (!params.success) {
      res.status(404).json({ message: "Satsang or profile not found." });
      return;
    }
    const community = await communityRow(params.data.communityId);
    const profile = await profileIdRow(params.data.profileId);
    if (!community || !profile) {
      res.status(404).json({ message: "Satsang or profile not found." });
      return;
    }
    const actorId = authUser(req);
    if (!canAppointCommunityModerators(actorId, community)) {
      res.status(403).json({ message: "Only the Satsang owner can remove moderators." });
      return;
    }
    const [membership] = await db.select({ id: communityMemberships.id, role: communityMemberships.role })
      .from(communityMemberships).where(and(
        eq(communityMemberships.communityId, community.id),
        eq(communityMemberships.userId, profile.userId),
      )).limit(1);
    if (!membership || membership.role !== "moderator") {
      res.status(404).json({ message: "Moderator not found." });
      return;
    }
    await db.transaction(async tx => {
      await tx.update(communityMemberships).set({ role: "member", updatedAt: new Date() })
        .where(eq(communityMemberships.id, membership.id));
      await tx.insert(communityModerationActions).values({
        actorUserId: actorId, communityId: community.id, targetType: "membership",
        targetId: membership.id, action: "moderator_removed",
        reason: "Satsang owner removed moderator.",
        changes: { role: "moderator", nextRole: "member" },
      });
    });
    res.sendStatus(204);
  });

  router.get("/communities/:communityId/audit", ...verified, async (req, res): Promise<void> => {
    const params = ListCommunityAuditParams.safeParse(req.params);
    if (!params.success) {
      res.status(404).json({ message: "Satsang not found." });
      return;
    }
    const community = await communityRow(params.data.communityId);
    if (!community) {
      res.status(404).json({ message: "Satsang not found." });
      return;
    }
    const actorId = authUser(req);
    if (!canManageCommunity(actorId, community, await moderatorIds(community.id))
      && !(await isPlatformAdmin(actorId))) {
      res.status(403).json({ message: "Only this Satsang's owner, moderator, or a platform administrator can view its audit history." });
      return;
    }
    const rows = await db.select().from(communityModerationActions)
      .where(eq(communityModerationActions.communityId, community.id))
      .orderBy(desc(communityModerationActions.createdAt)).limit(200);
    const actions = await Promise.all(rows.map(async row => {
      const [profile] = await db.select().from(communityProfiles)
        .where(eq(communityProfiles.userId, row.actorUserId)).limit(1);
      return {
        id: row.id,
        actorProfileId: profile?.visibility === "public" ? profile.id : null,
        actorDisplayName: profile?.visibility === "public" ? profile.displayName : "Satsang administrator",
        targetType: row.targetType,
        targetId: row.targetId,
        action: row.action,
        reason: row.reason,
        changes: row.changes,
        createdAt: row.createdAt.toISOString(),
      };
    }));
    res.json(ListCommunityAuditResponse.parse({ actions }));
  });

  router.get("/admin/communities", ...verified, async (req, res): Promise<void> => {
    if (!(await isPlatformAdmin(authUser(req)))) {
      res.status(403).json({ message: "Platform administrator access required." });
      return;
    }
    const rows = await db.select().from(communities).where(eq(communities.approvalStatus, "pending"))
      .orderBy(desc(communities.createdAt)).limit(100);
    res.json(ListCommunityApplicationsResponse.parse({
      communities: await Promise.all(rows.map(communitySummary)),
    }));
  });

  router.patch("/admin/communities/:communityId", ...verified, async (req, res): Promise<void> => {
    const params = ReviewCommunityApplicationParams.safeParse(req.params);
    const body = ReviewCommunityApplicationBody.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json({ message: "Invalid Satsang review." });
      return;
    }
    const actorId = authUser(req);
    if (!(await isPlatformAdmin(actorId))) {
      res.status(403).json({ message: "Platform administrator access required." });
      return;
    }
    const existing = await communityRow(params.data.communityId);
    if (!existing) {
      res.status(404).json({ message: "Satsang not found." });
      return;
    }
    if ((existing.communityType === "organization" || existing.communityType === "temple")
      && body.data.approvalStatus === "approved"
      && body.data.verificationStatus !== "verified") {
      res.status(400).json({ message: "Verify the organization or temple before approving it for public discovery." });
      return;
    }
    if ((existing.communityType === "individual" || existing.communityType === "group")
      && body.data.verificationStatus !== "not_required") {
      res.status(400).json({ message: "This Satsang type does not use organization verification." });
      return;
    }
    const now = new Date();
    const updated = await db.transaction(async tx => {
      const [row] = await tx.update(communities).set({
        approvalStatus: body.data.approvalStatus,
        verificationStatus: body.data.verificationStatus,
        approvedByUserId: actorId,
        approvedAt: body.data.approvalStatus === "approved" ? now : null,
        updatedAt: now,
      }).where(and(
        eq(communities.id, existing.id),
        eq(communities.approvalStatus, "pending"),
      )).returning();
      if (!row) return null;
      await tx.insert(communityModerationActions).values({
        actorUserId: actorId, communityId: existing.id, targetType: "community",
        targetId: existing.id, action: "community_reviewed", reason: body.data.reason,
        changes: {
          approvalStatus: existing.approvalStatus,
          nextApprovalStatus: body.data.approvalStatus,
          verificationStatus: existing.verificationStatus,
          nextVerificationStatus: body.data.verificationStatus,
        },
      });
      return row;
    });
    if (!updated) {
      res.status(409).json({ message: "This application is no longer pending review." });
      return;
    }
    res.json(ReviewCommunityApplicationResponse.parse({ community: await communitySummary(updated) }));
  });

  router.get("/posts", async (req, res): Promise<void> => {
    const query = ListCommunityPostsQueryParams.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ message: "Invalid post query." });
      return;
    }
    const viewerId = viewerUserId(req);
    const conditions = [
      eq(communityPosts.status, "published"),
      eq(communities.approvalStatus, "approved"),
    ];
    if (query.data.communityId) {
      const selectedCommunity = await communityRow(query.data.communityId);
      if (!selectedCommunity || !(await canReadCommunity(viewerId, selectedCommunity))) {
        res.status(404).json({ message: "Satsang not found or unavailable." });
        return;
      }
      conditions.push(eq(communityPosts.communityId, query.data.communityId));
    } else {
      let accessibleCommunityIds: string[] = [];
      if (viewerId) {
        const [memberships, owned] = await Promise.all([
          db.select({ communityId: communityMemberships.communityId }).from(communityMemberships)
            .where(eq(communityMemberships.userId, viewerId)),
          db.select({ communityId: communities.id }).from(communities)
            .where(eq(communities.ownerUserId, viewerId)),
        ]);
        accessibleCommunityIds = [...new Set([
          ...memberships.map(row => row.communityId),
          ...owned.map(row => row.communityId),
        ])];
      }
      const visibilityCondition = accessibleCommunityIds.length
        ? or(eq(communities.visibility, "public"), inArray(communities.id, accessibleCommunityIds))
        : eq(communities.visibility, "public");
      conditions.push(visibilityCondition!);
    }
    if (query.data.cursor) {
      const [anchor] = await db.select().from(communityPosts)
        .where(eq(communityPosts.id, query.data.cursor)).limit(1);
      if (!anchor || anchor.status !== "published"
        || (query.data.communityId && anchor.communityId !== query.data.communityId)) {
        res.status(400).json({ message: "Invalid feed cursor." });
        return;
      }
      const [anchorCommunity] = await db.select().from(communities)
        .where(eq(communities.id, anchor.communityId)).limit(1);
      if (!anchorCommunity || !(await canReadCommunity(viewerId, anchorCommunity))) {
        res.status(400).json({ message: "Invalid feed cursor." });
        return;
      }
      conditions.push(or(
        lt(communityPosts.createdAt, anchor.createdAt),
        and(eq(communityPosts.createdAt, anchor.createdAt), lt(communityPosts.id, anchor.id)),
      )!);
    }
    const rows = await db.select({ post: communityPosts, community: communities })
      .from(communityPosts).innerJoin(communities, eq(communityPosts.communityId, communities.id))
      .where(and(...conditions))
      .orderBy(desc(communityPosts.createdAt), desc(communityPosts.id))
      .limit(query.data.limit + 1);
    const hasMore = rows.length > query.data.limit;
    const pageRows = rows.slice(0, query.data.limit)
      .filter(row => isCommunityApprovedForContent(row.community));
    const blockRows = viewerId ? await db.select({
      blockerUserId: communityBlocks.blockerUserId,
      blockedUserId: communityBlocks.blockedUserId,
    }).from(communityBlocks).where(or(
      eq(communityBlocks.blockerUserId, viewerId),
      eq(communityBlocks.blockedUserId, viewerId),
    )) : [];
    const hiddenIds = new Set(blockRows.map(row =>
      row.blockerUserId === viewerId ? row.blockedUserId : row.blockerUserId,
    ));
    const visible = pageRows.filter(row => !viewerId || !hiddenIds.has(row.post.authorUserId));
    const nextCursor = hasMore ? rows[query.data.limit - 1]!.post.id : null;
    res.json(ListCommunityPostsResponse.parse({
      posts: await Promise.all(visible.map(row => postForViewer(row.post, row.community, viewerId))),
      nextCursor,
    }));
  });

  router.post("/communities/:communityId/posts", ...verified, async (req, res): Promise<void> => {
    const params = CreateCommunityPostParams.safeParse(req.params);
    const body = CreateCommunityPostBody.safeParse(req.body);
    const unexpectedKeys = req.body && typeof req.body === "object"
      ? Object.keys(req.body).some(key => !["body", "externalUrl"].includes(key))
      : false;
    if (!params.success || !body.success || unexpectedKeys) {
      res.status(400).json({ message: "Invalid post." });
      return;
    }
    const text = body.data.body.trim();
    const externalUrl = safeExternalUrl(body.data.externalUrl);
    if ((!text && !externalUrl) || (body.data.externalUrl && !externalUrl)
      || !safeCommunitySlugText(text)) {
      res.status(400).json({ message: "Add post text or a safe HTTPS link; avoid phone, email, and private contact details." });
      return;
    }
    const community = await communityRow(params.data.communityId);
    if (!community || !isCommunityApprovedForContent(community)) {
      res.status(404).json({ message: "Satsang not found or unavailable." });
      return;
    }
    const userId = authUser(req);
    const [member] = await db.select({ id: communityMemberships.id }).from(communityMemberships)
      .where(and(
        eq(communityMemberships.communityId, community.id),
        eq(communityMemberships.userId, userId),
      )).limit(1);
    if (!member && community.ownerUserId !== userId) {
      res.status(403).json({ message: "Join this approved Satsang before posting." });
      return;
    }
    const [post] = await db.insert(communityPosts).values({
      communityId: community.id,
      authorUserId: userId,
      body: text,
      externalUrl,
    }).returning();
    res.status(201).json(CreateCommunityPostResponse.parse({
      post: await postForViewer(post, community, userId),
    }));
  });

  router.patch("/posts/:postId", ...verified, async (req, res): Promise<void> => {
    const params = UpdateCommunityPostParams.safeParse(req.params);
    const body = UpdateCommunityPostBody.safeParse(req.body);
    const unexpectedKeys = req.body && typeof req.body === "object"
      ? Object.keys(req.body).some(key => !["body", "externalUrl"].includes(key))
      : false;
    if (!params.success || !body.success || unexpectedKeys || Object.keys(body.data).length === 0) {
      res.status(400).json({ message: "Provide valid post text or a safe external link to update." });
      return;
    }
    const [record] = await db.select({ post: communityPosts, community: communities })
      .from(communityPosts).innerJoin(communities, eq(communityPosts.communityId, communities.id))
      .where(and(eq(communityPosts.id, params.data.postId), eq(communityPosts.status, "published")))
      .limit(1);
    const userId = authUser(req);
    if (!record || !(await canReadCommunity(userId, record.community))) {
      res.status(404).json({ message: "Post not found or unavailable." });
      return;
    }
    if (record.post.authorUserId !== userId) {
      res.status(403).json({ message: "Only the author can edit this post." });
      return;
    }
    const text = body.data.body === undefined ? record.post.body : body.data.body.trim();
    const hasExternalUrl = Object.prototype.hasOwnProperty.call(body.data, "externalUrl");
    const externalUrl = hasExternalUrl ? safeExternalUrl(body.data.externalUrl) : record.post.externalUrl;
    if ((body.data.externalUrl && !externalUrl) || (!text && !externalUrl) || !safeCommunitySlugText(text)) {
      res.status(400).json({ message: "Add post text or a safe HTTPS link; avoid phone, email, and private contact details." });
      return;
    }
    const [updated] = await db.update(communityPosts).set({
      body: text,
      externalUrl,
      updatedAt: new Date(),
    }).where(and(
      eq(communityPosts.id, record.post.id),
      eq(communityPosts.authorUserId, userId),
      eq(communityPosts.status, "published"),
    )).returning();
    if (!updated) {
      res.status(404).json({ message: "Post not found or unavailable." });
      return;
    }
    res.json(UpdateCommunityPostResponse.parse({
      post: await postForViewer(updated, record.community, userId),
    }));
  });

  router.delete("/posts/:postId", ...verified, async (req, res): Promise<void> => {
    const params = DeleteCommunityPostParams.safeParse(req.params);
    if (!params.success) {
      res.status(404).json({ message: "Post not found." });
      return;
    }
    const [record] = await db.select({ post: communityPosts, community: communities })
      .from(communityPosts).innerJoin(communities, eq(communityPosts.communityId, communities.id))
      .where(and(eq(communityPosts.id, params.data.postId), eq(communityPosts.status, "published")))
      .limit(1);
    const userId = authUser(req);
    if (!record || !(await canReadCommunity(userId, record.community))) {
      res.status(404).json({ message: "Post not found or unavailable." });
      return;
    }
    if (record.post.authorUserId !== userId) {
      res.status(403).json({ message: "Only the author can delete this post." });
      return;
    }
    await db.update(communityPosts).set({
      status: "deleted",
      body: "",
      externalUrl: null,
      updatedAt: new Date(),
    }).where(and(
      eq(communityPosts.id, record.post.id),
      eq(communityPosts.authorUserId, userId),
      eq(communityPosts.status, "published"),
    ));
    res.sendStatus(204);
  });

  router.get("/comments", async (req, res): Promise<void> => {
    const query = ListCommunityPostCommentsQueryParams.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({ message: "Invalid comment query." });
      return;
    }
    const [postRecord] = await db.select({ post: communityPosts, community: communities })
      .from(communityPosts).innerJoin(communities, eq(communityPosts.communityId, communities.id))
      .where(and(
        eq(communityPosts.id, query.data.postId),
        eq(communityPosts.status, "published"),
      )).limit(1);
    const viewerId = viewerUserId(req);
    if (!postRecord || !(await canReadCommunity(viewerId, postRecord.community))) {
      res.status(404).json({ message: "Post not found or unavailable." });
      return;
    }
    const conditions = [
      eq(communityComments.postId, postRecord.post.id),
      eq(communityComments.status, "published"),
    ];
    if (query.data.cursor) {
      const [anchor] = await db.select().from(communityComments)
        .where(and(
          eq(communityComments.id, query.data.cursor),
          eq(communityComments.postId, postRecord.post.id),
          eq(communityComments.status, "published"),
        )).limit(1);
      if (!anchor) {
        res.status(400).json({ message: "Invalid comment cursor." });
        return;
      }
      conditions.push(or(
        lt(communityComments.createdAt, anchor.createdAt),
        and(eq(communityComments.createdAt, anchor.createdAt), lt(communityComments.id, anchor.id)),
      )!);
    }
    const rows = await db.select().from(communityComments)
      .where(and(...conditions))
      .orderBy(desc(communityComments.createdAt), desc(communityComments.id))
      .limit(query.data.limit + 1);
    const hasMore = rows.length > query.data.limit;
    const page = rows.slice(0, query.data.limit);
    const blockRows = viewerId ? await db.select({
      blockerUserId: communityBlocks.blockerUserId,
      blockedUserId: communityBlocks.blockedUserId,
    }).from(communityBlocks).where(or(
      eq(communityBlocks.blockerUserId, viewerId),
      eq(communityBlocks.blockedUserId, viewerId),
    )) : [];
    const hiddenIds = new Set(blockRows.map(row =>
      row.blockerUserId === viewerId ? row.blockedUserId : row.blockerUserId,
    ));
    const visible = page.filter(comment => !viewerId || (
      !hiddenIds.has(comment.authorUserId) && !hiddenIds.has(postRecord.post.authorUserId)
    ));
    res.json(ListCommunityPostCommentsResponse.parse({
      comments: await Promise.all(visible.map(publicComment)),
      nextCursor: hasMore ? page[page.length - 1]?.id ?? null : null,
    }));
  });

  router.post("/posts/:postId/comments", ...verified, async (req, res): Promise<void> => {
    const params = CreateCommunityCommentParams.safeParse(req.params);
    const body = CreateCommunityCommentBody.safeParse(req.body);
    if (!params.success || !body.success || !safeCommunitySlugText(body.data.body)) {
      res.status(400).json({ message: "Invalid comment. Avoid phone, email, and private contact details." });
      return;
    }
    const [post] = await db.select({ post: communityPosts, community: communities })
      .from(communityPosts).innerJoin(communities, eq(communityPosts.communityId, communities.id))
      .where(and(eq(communityPosts.id, params.data.postId), eq(communityPosts.status, "published")))
      .limit(1);
    const userId = authUser(req);
    if (!post || !(await canReadCommunity(userId, post.community))) {
      res.status(404).json({ message: "Post not found or unavailable." });
      return;
    }
    const [member] = await db.select({ id: communityMemberships.id }).from(communityMemberships)
      .where(and(
        eq(communityMemberships.communityId, post.community.id),
        eq(communityMemberships.userId, userId),
      )).limit(1);
    if (!member && post.community.ownerUserId !== userId) {
      res.status(403).json({ message: "Join this Satsang before commenting." });
      return;
    }
    if (await isBlockedBetween(userId, post.post.authorUserId)) {
      res.status(403).json({ message: "This Satsang interaction is unavailable." });
      return;
    }
    const text = body.data.body.trim();
    if (!text || !safeCommunitySlugText(text)) {
      res.status(400).json({ message: "Comment text is required. Avoid phone, email, and private contact details." });
      return;
    }
    const [comment] = await db.insert(communityComments).values({
      postId: post.post.id, authorUserId: userId, body: text,
    }).returning();
    res.status(201).json(CreateCommunityCommentResponse.parse({ comment: await publicComment(comment) }));
  });

  router.put("/posts/:postId/reaction", ...verified, async (req, res): Promise<void> => {
    const params = SetCommunityReactionParams.safeParse(req.params);
    if (!params.success) {
      res.status(404).json({ message: "Post not found." });
      return;
    }
    const [post] = await db.select({ post: communityPosts, community: communities })
      .from(communityPosts).innerJoin(communities, eq(communityPosts.communityId, communities.id))
      .where(and(eq(communityPosts.id, params.data.postId), eq(communityPosts.status, "published")))
      .limit(1);
    const userId = authUser(req);
    if (!post || !(await canReadCommunity(userId, post.community))) {
      res.status(404).json({ message: "Post not found." });
      return;
    }
    const [member] = await db.select({ id: communityMemberships.id }).from(communityMemberships)
      .where(and(
        eq(communityMemberships.communityId, post.community.id),
        eq(communityMemberships.userId, userId),
      )).limit(1);
    if (!member && post.community.ownerUserId !== userId) {
      res.status(403).json({ message: "Join this Satsang before reacting." });
      return;
    }
    if (await isBlockedBetween(userId, post.post.authorUserId)) {
      res.status(403).json({ message: "This Satsang interaction is unavailable." });
      return;
    }
    await db.insert(communityReactions).values({ postId: post.post.id, userId })
      .onConflictDoNothing();
    res.sendStatus(204);
  });

  router.delete("/posts/:postId/reaction", ...verified, async (req, res): Promise<void> => {
    const params = RemoveCommunityReactionParams.safeParse(req.params);
    if (!params.success) {
      res.status(404).json({ message: "Post not found." });
      return;
    }
    const [post] = await db.select({ post: communityPosts, community: communities })
      .from(communityPosts).innerJoin(communities, eq(communityPosts.communityId, communities.id))
      .where(and(
        eq(communityPosts.id, params.data.postId),
        eq(communityPosts.status, "published"),
      )).limit(1);
    const userId = authUser(req);
    if (!post || !(await canReadCommunity(userId, post.community))) {
      res.status(404).json({ message: "Post not found or unavailable." });
      return;
    }
    const [member] = await db.select({ id: communityMemberships.id }).from(communityMemberships)
      .where(and(
        eq(communityMemberships.communityId, post.community.id),
        eq(communityMemberships.userId, userId),
      )).limit(1);
    if (!member && post.community.ownerUserId !== userId) {
      res.status(403).json({ message: "Join this Satsang before changing a reaction." });
      return;
    }
    if (await isBlockedBetween(userId, post.post.authorUserId)) {
      res.status(403).json({ message: "This Satsang interaction is unavailable." });
      return;
    }
    await db.delete(communityReactions).where(and(
      eq(communityReactions.postId, params.data.postId),
      eq(communityReactions.userId, userId),
    ));
    res.sendStatus(204);
  });

  router.post("/reports", ...verified, async (req, res): Promise<void> => {
    const body = ReportCommunityContentBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ message: "Check the report reason and details." });
      return;
    }
    const targetId = body.data.targetId;
    const reporterId = authUser(req);
    let communityId: string | null = null;
    if (body.data.targetType === "community") {
      const target = await communityRow(targetId);
      if (!target) {
        res.status(404).json({ message: "Report target not found." });
        return;
      }
      communityId = target.id;
    } else if (body.data.targetType === "profile") {
      const target = await profileIdRow(targetId);
      if (!target || !profilePublic(target)) {
        res.status(404).json({ message: "Report target not found." });
        return;
      }
    } else if (body.data.targetType === "post") {
      const [target] = await db.select({ post: communityPosts, community: communities })
        .from(communityPosts).innerJoin(communities, eq(communityPosts.communityId, communities.id))
        .where(and(eq(communityPosts.id, targetId), eq(communityPosts.status, "published"))).limit(1);
      if (!target || !(await canReadCommunity(reporterId, target.community))) {
        res.status(404).json({ message: "Report target not found." });
        return;
      }
      communityId = target.community.id;
    } else {
      const [target] = await db.select({ comment: communityComments, post: communityPosts, community: communities })
        .from(communityComments)
        .innerJoin(communityPosts, eq(communityComments.postId, communityPosts.id))
        .innerJoin(communities, eq(communityPosts.communityId, communities.id))
        .where(and(
          eq(communityComments.id, targetId),
          eq(communityComments.status, "published"),
          eq(communityPosts.status, "published"),
        )).limit(1);
      if (!target || !(await canReadCommunity(reporterId, target.community))) {
        res.status(404).json({ message: "Report target not found." });
        return;
      }
      communityId = target.community.id;
    }
    const [report] = await db.insert(communityReports).values({
      reporterUserId: reporterId,
      communityId,
      targetType: body.data.targetType,
      targetId,
      reason: body.data.reason,
      details: body.data.details.trim(),
    }).returning();
    res.status(201).json(ReportCommunityContentResponse.parse({
      report: {
        id: report.id, communityId: report.communityId, targetType: report.targetType,
        targetId: report.targetId, reason: report.reason, details: report.details,
        status: report.status, createdAt: report.createdAt.toISOString(),
      },
    }));
  });

  router.get("/reports", ...verified, async (req, res): Promise<void> => {
    const userId = authUser(req);
    const admin = await isPlatformAdmin(userId);
    const moderatorMemberships = await db.select({ communityId: communityMemberships.communityId })
      .from(communityMemberships).where(and(
        eq(communityMemberships.userId, userId),
        eq(communityMemberships.role, "moderator"),
      ));
    const owned = await db.select({ id: communities.id }).from(communities)
      .where(eq(communities.ownerUserId, userId));
    const scope = [...new Set([...moderatorMemberships.map(row => row.communityId), ...owned.map(row => row.id)])];
    if (!admin && !scope.length) {
      res.status(403).json({ message: "Satsang moderator access required." });
      return;
    }
    const rows = await db.select().from(communityReports)
      .where(admin ? undefined : inArray(communityReports.communityId, scope))
      .orderBy(desc(communityReports.createdAt)).limit(100);
    res.json(ListCommunityReportsResponse.parse({
      reports: rows.map(row => ({
        id: row.id,
        communityId: row.communityId,
        targetType: row.targetType,
        targetId: row.targetId,
        reason: row.reason,
        details: row.details,
        status: row.status,
        createdAt: row.createdAt.toISOString(),
      })),
    }));
  });

  router.patch("/reports/:reportId", ...verified, async (req, res): Promise<void> => {
    const params = ActOnCommunityReportParams.safeParse(req.params);
    const body = ActOnCommunityReportBody.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json({ message: "Invalid report action." });
      return;
    }
    const [report] = await db.select().from(communityReports)
      .where(eq(communityReports.id, params.data.reportId)).limit(1);
    if (!report) {
      res.status(404).json({ message: "Report not found." });
      return;
    }
    const actorId = authUser(req);
    if (!(await canModerate(actorId, report.communityId))) {
      res.status(403).json({ message: "Not authorized to handle this report." });
      return;
    }
    const status = reportStatusSchema.parse(body.data.status);
    const action = reportActionSchema.parse(body.data.action);
    await db.transaction(async tx => {
      await tx.update(communityReports).set({
        status, reviewedByUserId: actorId, reviewedAt: new Date(),
      }).where(eq(communityReports.id, report.id));
      if (["post", "comment"].includes(report.targetType) && ["hide_content", "remove_content"].includes(action)) {
        if (report.targetType === "post") {
          await tx.update(communityPosts).set({ status: action === "hide_content" ? "hidden" : "removed", updatedAt: new Date() })
            .where(eq(communityPosts.id, report.targetId));
        } else {
          await tx.update(communityComments).set({ status: action === "hide_content" ? "hidden" : "removed", updatedAt: new Date() })
            .where(eq(communityComments.id, report.targetId));
        }
      }
      await tx.insert(communityModerationActions).values({
        actorUserId: actorId,
        communityId: report.communityId,
        targetType: report.targetType,
        targetId: report.targetId,
        action: `report_${status}_${action}`,
        reason: body.data.reason,
        changes: { reportStatus: status, moderationAction: action },
      });
    });
    res.json(ActOnCommunityReportResponse.parse({
      report: {
        id: report.id, communityId: report.communityId, targetType: report.targetType,
        targetId: report.targetId, reason: report.reason, details: report.details,
        status, createdAt: report.createdAt.toISOString(),
      },
    }));
  });

  router.post("/blocks/:profileId", ...verified, async (req, res): Promise<void> => {
    const params = BlockCommunityProfileParams.safeParse(req.params);
    if (!params.success) {
      res.status(404).json({ message: "Profile not found." });
      return;
    }
    const target = await profileIdRow(params.data.profileId);
    const userId = authUser(req);
    if (!target || target.userId === userId) {
      res.status(404).json({ message: "Profile not found." });
      return;
    }
    await db.insert(communityBlocks).values({
      blockerUserId: userId, blockedUserId: target.userId,
    }).onConflictDoNothing();
    res.sendStatus(204);
  });

  router.delete("/blocks/:profileId", ...verified, async (req, res): Promise<void> => {
    const params = UnblockCommunityProfileParams.safeParse(req.params);
    if (!params.success) {
      res.status(404).json({ message: "Profile not found." });
      return;
    }
    const target = await profileIdRow(params.data.profileId);
    if (!target) {
      res.status(404).json({ message: "Profile not found." });
      return;
    }
    await db.delete(communityBlocks).where(and(
      eq(communityBlocks.blockerUserId, authUser(req)),
      eq(communityBlocks.blockedUserId, target.userId),
    ));
    res.sendStatus(204);
  });

  return router;
}

export const communityRouteInternals = {
  safeCommunitySlugText,
  safeExternalUrl,
  isCommunityPubliclyVisible,
  canManageCommunity,
  canAppointCommunityModerators,
};
