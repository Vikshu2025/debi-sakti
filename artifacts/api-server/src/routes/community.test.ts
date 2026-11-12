import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import path from "node:path";
import express, { type RequestHandler } from "express";
import { test } from "node:test";
import { and, eq, inArray } from "drizzle-orm";
import {
  communityMemberships,
  communityModerationActions,
  communityPlatformAdmins,
  communityProfiles,
  communityReactions,
  communities,
  db,
} from "@workspace/db";
import { createCommunityRouter } from "./community";

const testAuthentication: RequestHandler = (req, res, next) => {
  const userId = req.get("x-test-user");
  if (!userId) {
    res.status(401).json({ message: "Sign in to continue." });
    return;
  }
  res.locals.platformUserId = userId;
  next();
};

type ApiResult = { status: number; body: any };

test("Community storage and API remain separate from Puja, Samagri, payments, addresses, and event registrations", () => {
  const routeSource = readFileSync(path.resolve(process.cwd(), "artifacts/api-server/src/routes/community.ts"), "utf8");
  const schemaSource = readFileSync(path.resolve(process.cwd(), "lib/db/src/schema/community.ts"), "utf8");
  assert.doesNotMatch(routeSource, /\b(pujaBookingDrafts|pujaBookings|samagriOrders|eventRegistrations|cashfree|paymentIntents)\b/i);
  assert.doesNotMatch(schemaSource, /references\(\(\)\s*=>\s*(puja|samagri|payment|address|event)/i);
  assert.match(schemaSource, /Community feature records use the Clerk subject directly/);
});

test("disabled Community API returns 503 without opening Community endpoints", async () => {
  const app = express();
  app.use("/api/community", createCommunityRouter({ enabled: false }));
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/community/communities`);
    assert.equal(response.status, 503);
    assert.equal((await response.json() as { code: string }).code, "COMMUNITY_DISABLED");
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test("Community backend persistence, approval, owner isolation, and moderation", {
  // Writes only uniquely named synthetic rows and removes them in finally.
  // Keep database integration opt-in so a normal test run never mutates a DB.
  skip: process.env.RUN_COMMUNITY_DB_TESTS !== "1" || !process.env.DATABASE_URL,
}, async t => {
  const ownerId = `community-test-owner-${randomUUID()}`;
  const memberId = `community-test-member-${randomUUID()}`;
  const adminId = `community-test-admin-${randomUUID()}`;
  const communityIds = new Set<string>();
  const profileIds = new Set<string>();
  const auditActorIds = [ownerId, memberId, adminId];
  let createdPostId = "";
  let createdCommentId = "";

  const app = express();
  app.use(express.json({ limit: "32kb" }));
  app.use("/api/community", (req, res, next) => {
    res.locals.platformUserId = req.get("x-test-user") ?? null;
    next();
  });
  app.use("/api/community", createCommunityRouter({
    authenticate: testAuthentication,
    verifiedEmailLookup: async userId => userId !== "community-test-unverified",
    enabled: true,
  }));
  const server = app.listen(0);
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = `http://127.0.0.1:${address.port}/api/community`;

  const request = async (
    userId: string | null,
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
    path: string,
    body?: unknown,
  ): Promise<ApiResult> => {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(userId ? { "x-test-user": userId } : {}),
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = response.status === 204 ? "" : await response.text();
    let parsed: unknown = null;
    if (text) {
      try { parsed = JSON.parse(text); } catch { parsed = text; }
    }
    return { status: response.status, body: parsed as any };
  };

  try {
    await t.test("rejects guests and unverified email for interactions", async () => {
      const guest = await request(null, "PUT", "/profile", {
        displayName: "Synthetic Guest", bio: "", visibility: "private",
      });
      assert.equal(guest.status, 401);
      const unverified = await request("community-test-unverified", "PUT", "/profile", {
        displayName: "Synthetic Unverified", bio: "", visibility: "private",
      });
      assert.equal(unverified.status, 403);
    });

    const ownerProfile = await request(ownerId, "PUT", "/profile", {
      displayName: "Synthetic Community Owner", bio: "A test profile", visibility: "private",
    });
    assert.equal(ownerProfile.status, 200);
    profileIds.add(ownerProfile.body.profile.id);
    const memberProfile = await request(memberId, "PUT", "/profile", {
      displayName: "Synthetic Community Member", bio: "", visibility: "private",
    });
    assert.equal(memberProfile.status, 200);
    profileIds.add(memberProfile.body.profile.id);

    let createdCommunityId = "";
    await t.test("community creation is persistent but remains pending and undiscoverable", async () => {
      const created = await request(ownerId, "POST", "/communities", {
        name: `Synthetic Temple ${randomUUID().slice(0, 8)}`,
        description: "Synthetic community for an authorization test.",
        communityType: "temple",
        category: "temple",
        topics: ["Synthetic"],
        guidelines: ["Be respectful."],
        visibility: "public",
        joinPolicy: "approval",
      });
      assert.equal(created.status, 201);
      assert.equal(created.body.community.approvalStatus, "pending");
      assert.equal(created.body.community.verificationStatus, "pending");
      createdCommunityId = created.body.community.id;
      communityIds.add(createdCommunityId);
      const publicList = await request(null, "GET", "/communities");
      assert.equal(publicList.status, 200);
      assert.equal(publicList.body.communities.some((item: { id: string }) => item.id === createdCommunityId), false);
      const ownerList = await request(ownerId, "GET", "/my/communities");
      assert.equal(ownerList.status, 200);
      assert.equal(ownerList.body.owned.some((item: { id: string }) => item.id === createdCommunityId), true);
      const deniedAdmin = await request(ownerId, "GET", "/admin/communities");
      assert.equal(deniedAdmin.status, 403);
    });

    await t.test("only a platform administrator can approve and temple verification is required", async () => {
      await db.insert(communityPlatformAdmins).values({ userId: adminId, grantedByUserId: adminId });
      const cannotSkipVerification = await request(adminId, "PATCH", `/admin/communities/${createdCommunityId}`, {
        approvalStatus: "approved",
        verificationStatus: "pending",
        reason: "Synthetic review",
      });
      assert.equal(cannotSkipVerification.status, 400);
      const approved = await request(adminId, "PATCH", `/admin/communities/${createdCommunityId}`, {
        approvalStatus: "approved",
        verificationStatus: "verified",
        reason: "Synthetic verification completed.",
      });
      assert.equal(approved.status, 200);
      assert.equal(approved.body.community.approvalStatus, "approved");
      assert.equal(approved.body.community.verificationStatus, "verified");
      const publicList = await request(null, "GET", "/communities");
      assert.equal(publicList.body.communities.some((item: { id: string }) => item.id === createdCommunityId), true);
    });

    await t.test("follow is separate from membership; owners alone approve joins and edit the community", async () => {
      const follow = await request(memberId, "POST", `/communities/${createdCommunityId}/follow`, {});
      assert.equal(follow.status, 200);
      const postBeforeJoin = await request(memberId, "POST", `/communities/${createdCommunityId}/posts`, {
        body: "This must not post before membership.",
        externalUrl: null,
      });
      assert.equal(postBeforeJoin.status, 403);
      const join = await request(memberId, "POST", `/communities/${createdCommunityId}/join`, {});
      assert.equal(join.status, 200);
      assert.equal(join.body.result, "request_pending");
      const memberCannotEdit = await request(memberId, "PATCH", `/communities/${createdCommunityId}`, {
        name: "Tampered community",
        description: "No",
        topics: [],
        guidelines: ["Be respectful."],
        visibility: "public",
        joinPolicy: "approval",
      });
      assert.equal(memberCannotEdit.status, 403);
      const requests = await request(ownerId, "GET", `/communities/${createdCommunityId}/join-requests`);
      assert.equal(requests.status, 200);
      assert.equal(requests.body.requests.length, 1);
      const requestId = requests.body.requests[0].id as string;
      assert.equal(requests.body.requests[0].displayName, "Community member");
      const memberCannotReview = await request(memberId, "GET", `/communities/${createdCommunityId}/join-requests`);
      assert.equal(memberCannotReview.status, 403);
      const decided = await request(ownerId, "PATCH", `/communities/${createdCommunityId}/join-requests/${requestId}`, {
        decision: "approved",
        reason: "Synthetic rehearsal approval.",
      });
      assert.equal(decided.status, 200);
      const postAfterJoin = await request(memberId, "POST", `/communities/${createdCommunityId}/posts`, {
        body: "Synthetic member post.",
        externalUrl: "https://example.invalid/community-resource",
      });
      assert.equal(postAfterJoin.status, 201);
      assert.equal(postAfterJoin.body.post.body, "Synthetic member post.");
      createdPostId = postAfterJoin.body.post.id;
      const memberCannotAppoint = await request(memberId, "POST", `/communities/${createdCommunityId}/moderators`, {
        profileId: memberProfile.body.profile.id,
        reason: "Attempted synthetic privilege escalation.",
      });
      assert.equal(memberCannotAppoint.status, 403);
    });

    await t.test("persistent feed enforces public/member visibility, ownership, comments, reactions, and blocking", async () => {
      assert.ok(createdPostId);
      const guestFeed = await request(null, "GET", `/posts?communityId=${createdCommunityId}&limit=20`);
      assert.equal(guestFeed.status, 200);
      const publicPost = guestFeed.body.posts.find((post: { id: string }) => post.id === createdPostId);
      assert.ok(publicPost);
      assert.equal(publicPost.authorDisplayName, "Community member");
      assert.equal("authorUserId" in publicPost, false);
      assert.equal(publicPost.viewerCanInteract, false);
      assert.equal(publicPost.viewerIsAuthor, false);

      const outsiderFeed = await request("community-test-outsider", "GET", `/posts?communityId=${createdCommunityId}&limit=20`);
      assert.equal(outsiderFeed.status, 200);
      const outsiderView = outsiderFeed.body.posts.find((post: { id: string }) => post.id === createdPostId);
      assert.equal(outsiderView.viewerCanInteract, false);
      const outsiderComment = await request("community-test-outsider", "POST", `/posts/${createdPostId}/comments`, { body: "Not a member." });
      assert.equal(outsiderComment.status, 403, JSON.stringify(outsiderComment.body));
      assert.equal((await request("community-test-outsider", "PUT", `/posts/${createdPostId}/reaction`)).status, 403);

      const tamperedOwner = await request(memberId, "POST", `/communities/${createdCommunityId}/posts`, {
        body: "Should reject client ownership fields.",
        authorUserId: ownerId,
      });
      assert.equal(tamperedOwner.status, 400);

      const reactFirst = await request(memberId, "PUT", `/posts/${createdPostId}/reaction`);
      const reactReplay = await request(memberId, "PUT", `/posts/${createdPostId}/reaction`);
      assert.equal(reactFirst.status, 204);
      assert.equal(reactReplay.status, 204);
      const reactionRows = await db.select().from(communityReactions)
        .where(and(eq(communityReactions.postId, createdPostId), eq(communityReactions.userId, memberId)));
      assert.equal(reactionRows.length, 1);

      const comment = await request(memberId, "POST", `/posts/${createdPostId}/comments`, {
        body: "A persistent synthetic comment.",
      });
      assert.equal(comment.status, 201);
      const commentId = comment.body.comment.id as string;
      createdCommentId = commentId;
      const commentList = await request(null, "GET", `/comments?postId=${createdPostId}&limit=20`);
      assert.equal(commentList.status, 200);
      assert.ok(commentList.body.comments.some((entry: { id: string }) => entry.id === commentId));

      const ownerCannotEdit = await request(ownerId, "PATCH", `/posts/${createdPostId}`, {
        body: "Attempted edit by a different member.",
      });
      assert.equal(ownerCannotEdit.status, 403);
      const invalidUrl = await request(memberId, "PATCH", `/posts/${createdPostId}`, {
        externalUrl: "https://user:pass@example.invalid/private",
      });
      assert.equal(invalidUrl.status, 400);
      const edited = await request(memberId, "PATCH", `/posts/${createdPostId}`, {
        body: "Edited synthetic member post.",
        externalUrl: "https://example.invalid/updated",
      });
      assert.equal(edited.status, 200);
      assert.equal(edited.body.post.body, "Edited synthetic member post.");
      assert.equal(edited.body.post.externalUrl, "https://example.invalid/updated");
      assert.equal(edited.body.post.viewerIsAuthor, true);

      const ownerPost = await request(ownerId, "POST", `/communities/${createdCommunityId}/posts`, {
        body: "Synthetic post used to verify block filtering.",
        externalUrl: null,
      });
      assert.equal(ownerPost.status, 201);
      const ownerPostId = ownerPost.body.post.id as string;
      const block = await request(memberId, "POST", `/blocks/${ownerProfile.body.profile.id}`, {});
      assert.equal(block.status, 204);
      const memberFeedAfterBlock = await request(memberId, "GET", `/posts?communityId=${createdCommunityId}&limit=20`);
      assert.equal(memberFeedAfterBlock.body.posts.some((post: { id: string }) => post.id === ownerPostId), false);
      const guestFeedAfterBlock = await request(null, "GET", `/posts?communityId=${createdCommunityId}&limit=20`);
      assert.equal(guestFeedAfterBlock.body.posts.some((post: { id: string }) => post.id === ownerPostId), true);
      assert.equal((await request(memberId, "PUT", `/posts/${ownerPostId}/reaction`)).status, 403);

      const deleteCandidate = await request(memberId, "POST", `/communities/${createdCommunityId}/posts`, {
        body: "Synthetic post deletion test.",
      });
      assert.equal(deleteCandidate.status, 201);
      const deleteId = deleteCandidate.body.post.id as string;
      assert.equal((await request(ownerId, "DELETE", `/posts/${deleteId}`)).status, 403);
      assert.equal((await request(memberId, "DELETE", `/posts/${deleteId}`)).status, 204);
      const deletedFeed = await request(null, "GET", `/posts?communityId=${createdCommunityId}&limit=20`);
      assert.equal(deletedFeed.body.posts.some((post: { id: string }) => post.id === deleteId), false);

      const [privateCommunity] = await db.insert(communities).values({
        name: `Synthetic Private Group ${randomUUID().slice(0, 8)}`,
        description: "Synthetic private group for feed access tests.",
        communityType: "group",
        category: "interest",
        topics: ["Synthetic"],
        guidelines: ["Be respectful."],
        visibility: "private",
        joinPolicy: "approval",
        approvalStatus: "approved",
        verificationStatus: "not_required",
        ownerUserId: ownerId,
      }).returning({ id: communities.id });
      const privateCommunityId = privateCommunity.id;
      communityIds.add(privateCommunityId);
      await db.insert(communityMemberships).values([
        { communityId: privateCommunityId, userId: ownerId },
        { communityId: privateCommunityId, userId: memberId },
      ]);
      const privatePost = await request(ownerId, "POST", `/communities/${privateCommunityId}/posts`, {
        body: "Private synthetic member-only post.",
      });
      assert.equal(privatePost.status, 201);
      const privatePostId = privatePost.body.post.id as string;
      assert.equal((await request(null, "GET", `/posts?communityId=${privateCommunityId}`)).status, 404);
      const nonmemberPrivateFeed = await request("community-test-outsider", "GET", "/posts?limit=20");
      assert.equal(nonmemberPrivateFeed.body.posts.some((post: { id: string }) => post.id === privatePostId), false);
      const memberPrivateFeed = await request(memberId, "GET", `/posts?communityId=${privateCommunityId}&limit=20`);
      assert.equal(memberPrivateFeed.status, 200);
      assert.ok(memberPrivateFeed.body.posts.some((post: { id: string }) => post.id === privatePostId));

      assert.equal((await request(null, "POST", `/posts/${createdPostId}/comments`, { body: "Guest comment." })).status, 401);
    });

    await t.test("moderation actions are scoped, auditable, and not user-editable", async () => {
      assert.ok(createdPostId);
      const report = await request(memberId, "POST", "/reports", {
        targetType: "post",
        targetId: createdPostId,
        reason: "privacy",
        details: "Synthetic report for moderation audit test.",
      });
      assert.equal(report.status, 201);
      const outsiderReports = await request("community-test-outsider", "GET", "/reports");
      assert.equal(outsiderReports.status, 403);
      assert.ok(createdCommentId);
      const commentReport = await request(memberId, "POST", "/reports", {
        targetType: "comment",
        targetId: createdCommentId,
        reason: "harassment",
        details: "Synthetic comment moderation report.",
      });
      assert.equal(commentReport.status, 201);
      const commentActed = await request(ownerId, "PATCH", `/reports/${commentReport.body.report.id}`, {
        status: "resolved",
        action: "remove_content",
        reason: "Synthetic comment was removed after review.",
      });
      assert.equal(commentActed.status, 200);
      const commentsAfterModeration = await request(null, "GET", `/comments?postId=${createdPostId}`);
      assert.equal(commentsAfterModeration.body.comments.some((entry: { id: string }) => entry.id === createdCommentId), false);
      const acted = await request(ownerId, "PATCH", `/reports/${report.body.report.id}`, {
        status: "resolved",
        action: "hide_content",
        reason: "Synthetic report reviewed and hidden.",
      });
      assert.equal(acted.status, 200);
      const hiddenFeed = await request(null, "GET", `/posts?communityId=${createdCommunityId}&limit=20`);
      assert.equal(hiddenFeed.body.posts.some((post: { id: string }) => post.id === createdPostId), false);
      const profileId = memberProfile.body.profile.id as string;
      const appoint = await request(ownerId, "POST", `/communities/${createdCommunityId}/moderators`, {
        profileId,
        reason: "Synthetic owner appointment.",
      });
      assert.equal(appoint.status, 204);
      const memberAudit = await request(memberId, "GET", `/communities/${createdCommunityId}/audit`);
      assert.equal(memberAudit.status, 200);
      assert.ok(memberAudit.body.actions.some((action: { action: string }) => action.action === "moderator_appointed"));
      const auditMutation = await request(memberId, "PATCH", `/communities/${createdCommunityId}/audit`, {
        actions: [],
      });
      assert.equal(auditMutation.status, 404);
      const storedAuditCount = await db.select().from(communityModerationActions)
        .where(eq(communityModerationActions.communityId, createdCommunityId));
      assert.ok(storedAuditCount.length >= 3);
    });
  } finally {
    await db.delete(communityModerationActions).where(inArray(communityModerationActions.actorUserId, auditActorIds));
    if (communityIds.size) {
      await db.delete(communities).where(inArray(communities.id, [...communityIds]));
    }
    await db.delete(communityPlatformAdmins).where(eq(communityPlatformAdmins.userId, adminId));
    if (profileIds.size) {
      await db.delete(communityProfiles).where(inArray(communityProfiles.id, [...profileIds]));
    }
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
