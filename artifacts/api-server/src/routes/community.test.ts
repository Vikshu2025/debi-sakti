import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import path from "node:path";
import express, { type RequestHandler } from "express";
import { test } from "node:test";
import { and, eq, inArray, or } from "drizzle-orm";
import {
  communityBlocks,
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
  const privateMemberId = `community-test-private-member-${randomUUID()}`;
  const privateRequesterId = `community-test-private-requester-${randomUUID()}`;
  const adminId = `community-test-admin-${randomUUID()}`;
  const applicationAdminId = `community-test-application-admin-${randomUUID()}`;
  const quotaOwnerIds = Array.from({ length: 7 }, () => `community-test-quota-owner-${randomUUID()}`);
  const communityIds = new Set<string>();
  const profileIds = new Set<string>();
  const auditActorIds = [
    ownerId, memberId, privateMemberId, privateRequesterId, adminId,
    applicationAdminId, ...quotaOwnerIds,
  ];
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
  const applicationPayload = (name: string) => ({
    name,
    description: "Synthetic community application for the pending-limit test.",
    communityType: "individual",
    category: "interest",
    topics: ["Synthetic"],
    guidelines: ["Be respectful."],
    visibility: "private",
    joinPolicy: "open",
  });
  const ownerPendingCount = async (userId: string) => {
    const result = await request(userId, "GET", "/my/communities");
    assert.equal(result.status, 200);
    return result.body.owned.filter((item: { approvalStatus: string }) => item.approvalStatus === "pending").length;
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
    const privateMemberProfile = await request(privateMemberId, "PUT", "/profile", {
      displayName: "Synthetic Private Member", bio: "", visibility: "private",
    });
    assert.equal(privateMemberProfile.status, 200);
    profileIds.add(privateMemberProfile.body.profile.id);

    await t.test("enforces zero-to-three pending slots and excludes resolved applications", async () => {
      for (let initialCount = 0; initialCount <= 3; initialCount++) {
        const testOwnerId = quotaOwnerIds[initialCount];
        for (let index = 0; index < initialCount; index++) {
          const created = await request(testOwnerId, "POST", "/communities", applicationPayload(
            `Synthetic quota ${initialCount}-${index}-${randomUUID().slice(0, 6)}`,
          ));
          assert.equal(created.status, 201);
          communityIds.add(created.body.community.id);
        }
        assert.equal(await ownerPendingCount(testOwnerId), initialCount);
        const attempted = await request(testOwnerId, "POST", "/communities", applicationPayload(
          `Synthetic quota attempt ${initialCount}-${randomUUID().slice(0, 6)}`,
        ));
        if (initialCount < 3) {
          assert.equal(attempted.status, 201);
          communityIds.add(attempted.body.community.id);
          assert.equal(await ownerPendingCount(testOwnerId), initialCount + 1);
        } else {
          assert.equal(attempted.status, 409);
          assert.equal(attempted.body.code, "PENDING_COMMUNITY_APPLICATION_LIMIT");
          assert.equal(await ownerPendingCount(testOwnerId), 3);
        }
      }
    });

    await t.test("same-owner concurrent submissions cannot exceed three pending applications", async () => {
      const concurrencyOwnerId = quotaOwnerIds[4];
      const results = await Promise.all(Array.from({ length: 8 }, (_, index) => request(
        concurrencyOwnerId,
        "POST",
        "/communities",
        applicationPayload(`Synthetic concurrent ${index}-${randomUUID().slice(0, 6)}`),
      )));
      const created = results.filter(result => result.status === 201);
      const limited = results.filter(result => result.status === 409
        && result.body.code === "PENDING_COMMUNITY_APPLICATION_LIMIT");
      created.forEach(result => communityIds.add(result.body.community.id));
      assert.equal(created.length, 3);
      assert.equal(limited.length, 5);
      assert.equal(await ownerPendingCount(concurrencyOwnerId), 3);
    });

    await t.test("duplicate pending applications are blocked and terminal statuses free slots", async () => {
      const duplicateOwnerId = quotaOwnerIds[5];
      const first = await request(duplicateOwnerId, "POST", "/communities", applicationPayload("Synthetic Duplicate Community"));
      assert.equal(first.status, 201);
      communityIds.add(first.body.community.id);
      const duplicate = await request(duplicateOwnerId, "POST", "/communities", applicationPayload(" synthetic duplicate community "));
      assert.equal(duplicate.status, 409);
      assert.equal(duplicate.body.code, "DUPLICATE_COMMUNITY_APPLICATION");
      assert.equal(await ownerPendingCount(duplicateOwnerId), 1);

      await db.insert(communityPlatformAdmins).values({ userId: applicationAdminId, grantedByUserId: applicationAdminId });
      const transitionOwnerId = quotaOwnerIds[6];
      const applications = await Promise.all(["Synthetic approved slot", "Synthetic rejected slot", "Synthetic withdrawn slot"].map(
        name => request(transitionOwnerId, "POST", "/communities", applicationPayload(name)),
      ));
      applications.forEach(result => {
        assert.equal(result.status, 201);
        communityIds.add(result.body.community.id);
      });
      const [approvedApp, rejectedApp, withdrawnApp] = applications.map(result => result.body.community);
      const approved = await request(applicationAdminId, "PATCH", `/admin/communities/${approvedApp.id}`, {
        approvalStatus: "approved", verificationStatus: "not_required", reason: "Synthetic approval test.",
      });
      const rejected = await request(applicationAdminId, "PATCH", `/admin/communities/${rejectedApp.id}`, {
        approvalStatus: "rejected", verificationStatus: "not_required", reason: "Synthetic rejection test.",
      });
      assert.equal(approved.body.community.approvalStatus, "approved");
      assert.equal(rejected.body.community.approvalStatus, "rejected");
      assert.equal((await request(memberId, "POST", `/communities/${withdrawnApp.id}/withdraw`)).status, 403);
      const withdrawn = await request(transitionOwnerId, "POST", `/communities/${withdrawnApp.id}/withdraw`);
      assert.equal(withdrawn.status, 200);
      assert.equal(withdrawn.body.community.approvalStatus, "withdrawn");
      assert.equal((await request(transitionOwnerId, "POST", `/communities/${withdrawnApp.id}/withdraw`)).status, 409);
      assert.equal(await ownerPendingCount(transitionOwnerId), 0);
      const replacement = await request(transitionOwnerId, "POST", "/communities", applicationPayload("Synthetic replacement slot"));
      assert.equal(replacement.status, 201);
      communityIds.add(replacement.body.community.id);
      const resubmittedRejected = await request(transitionOwnerId, "POST", "/communities", applicationPayload("Synthetic rejected slot"));
      assert.equal(resubmittedRejected.status, 201);
      communityIds.add(resubmittedRejected.body.community.id);
    });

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

      const privateApplication = await request(ownerId, "POST", "/communities", {
        name: `Synthetic Private Group ${randomUUID().slice(0, 8)}`,
        description: "Synthetic private group for feed access tests.",
        communityType: "group",
        category: "interest",
        topics: ["Synthetic"],
        guidelines: ["Be respectful."],
        visibility: "private",
        joinPolicy: "approval",
      });
      assert.equal(privateApplication.status, 201, JSON.stringify(privateApplication.body));
      assert.equal(privateApplication.body.community.approvalStatus, "pending");
      const privateCommunityId = privateApplication.body.community.id as string;
      communityIds.add(privateCommunityId);
      const privateApproved = await request(adminId, "PATCH", `/admin/communities/${privateCommunityId}`, {
        approvalStatus: "approved",
        verificationStatus: "not_required",
        reason: "Synthetic private-community approval test.",
      });
      assert.equal(privateApproved.status, 200);
      const publicCommunities = await request(null, "GET", "/communities");
      assert.equal(publicCommunities.body.communities.some((community: { id: string }) => community.id === privateCommunityId), false);

      const privatePost = await request(ownerId, "POST", `/communities/${privateCommunityId}/posts`, {
        body: "Private synthetic member-only post.",
      });
      assert.equal(privatePost.status, 201);
      const privatePostId = privatePost.body.post.id as string;
      assert.equal((await request(null, "GET", `/posts?communityId=${privateCommunityId}`)).status, 404);
      const outsiderId = "community-test-outsider";
      const nonmemberPrivateFeed = await request(outsiderId, "GET", "/posts?limit=20");
      assert.equal(nonmemberPrivateFeed.body.posts.some((post: { id: string }) => post.id === privatePostId), false);
      assert.equal((await request(outsiderId, "POST", `/communities/${privateCommunityId}/posts`, { body: "Non-member post." })).status, 403);
      assert.equal((await request(outsiderId, "POST", `/posts/${privatePostId}/comments`, { body: "Non-member comment." })).status, 404);
      assert.equal((await request(outsiderId, "PUT", `/posts/${privatePostId}/reaction`)).status, 404);

      const firstRequest = await request(privateMemberId, "POST", `/communities/${privateCommunityId}/join`, {});
      assert.equal(firstRequest.status, 200);
      assert.equal(firstRequest.body.result, "request_pending");
      assert.equal((await request(privateMemberId, "GET", `/posts?communityId=${privateCommunityId}`)).status, 404);
      const ownerQueue = await request(ownerId, "GET", `/communities/${privateCommunityId}/join-requests`);
      assert.equal(ownerQueue.status, 200);
      assert.equal(ownerQueue.body.requests.length, 1);
      assert.equal(ownerQueue.body.requests[0].displayName, "Community member");
      const ownerDecision = await request(ownerId, "PATCH", `/communities/${privateCommunityId}/join-requests/${ownerQueue.body.requests[0].id}`, {
        decision: "approved",
        reason: "Synthetic private membership approval.",
      });
      assert.equal(ownerDecision.status, 200);
      const memberPrivateFeed = await request(privateMemberId, "GET", `/posts?communityId=${privateCommunityId}&limit=20`);
      assert.equal(memberPrivateFeed.status, 200);
      assert.ok(memberPrivateFeed.body.posts.some((post: { id: string }) => post.id === privatePostId));
      assert.equal(memberPrivateFeed.body.posts.find((post: { id: string }) => post.id === privatePostId).viewerCanInteract, true);
      assert.equal((await request(privateMemberId, "POST", `/posts/${privatePostId}/comments`, { body: "Synthetic private comment." })).status, 201);
      assert.equal((await request(privateMemberId, "PUT", `/posts/${privatePostId}/reaction`)).status, 204);

      const appointModerator = await request(ownerId, "POST", `/communities/${privateCommunityId}/moderators`, {
        profileId: privateMemberProfile.body.profile.id,
        reason: "Synthetic private moderator appointment.",
      });
      assert.equal(appointModerator.status, 204);
      const secondRequest = await request(privateRequesterId, "POST", `/communities/${privateCommunityId}/join`, {});
      assert.equal(secondRequest.status, 200);
      assert.equal(secondRequest.body.result, "request_pending");
      const moderatorQueue = await request(privateMemberId, "GET", `/communities/${privateCommunityId}/join-requests`);
      assert.equal(moderatorQueue.status, 200);
      assert.equal(moderatorQueue.body.requests.length, 1);
      const moderatorDecision = await request(privateMemberId, "PATCH", `/communities/${privateCommunityId}/join-requests/${moderatorQueue.body.requests[0].id}`, {
        decision: "approved",
        reason: "Synthetic moderator-approved join request.",
      });
      assert.equal(moderatorDecision.status, 200);
      assert.equal((await request(privateRequesterId, "GET", `/posts?communityId=${privateCommunityId}&limit=20`)).status, 200);

      const unlistedApplication = await request(ownerId, "POST", "/communities", {
        name: `Synthetic Unlisted Group ${randomUUID().slice(0, 8)}`,
        description: "Synthetic unlisted community for access testing.",
        communityType: "group",
        category: "interest",
        topics: ["Synthetic"],
        guidelines: ["Be respectful."],
        visibility: "unlisted",
        joinPolicy: "open",
      });
      assert.equal(unlistedApplication.status, 201, JSON.stringify(unlistedApplication.body));
      const unlistedCommunityId = unlistedApplication.body.community.id as string;
      communityIds.add(unlistedCommunityId);
      assert.equal(unlistedApplication.body.community.approvalStatus, "pending");
      assert.equal((await request(adminId, "PATCH", `/admin/communities/${unlistedCommunityId}`, {
        approvalStatus: "approved",
        verificationStatus: "not_required",
        reason: "Synthetic unlisted-community approval test.",
      })).status, 200);
      const unlistedPost = await request(ownerId, "POST", `/communities/${unlistedCommunityId}/posts`, {
        body: "Unlisted content remains membership-gated.",
      });
      assert.equal(unlistedPost.status, 201);
      const unlistedPostId = unlistedPost.body.post.id as string;
      assert.equal((await request(null, "GET", "/communities")).body.communities.some((community: { id: string }) => community.id === unlistedCommunityId), false);
      assert.equal((await request(null, "GET", `/posts?communityId=${unlistedCommunityId}`)).status, 404);
      assert.equal((await request(privateRequesterId, "POST", `/communities/${unlistedCommunityId}/join`, {})).body.result, "joined");
      const unlistedMemberFeed = await request(privateRequesterId, "GET", `/posts?communityId=${unlistedCommunityId}&limit=20`);
      assert.ok(unlistedMemberFeed.body.posts.some((post: { id: string }) => post.id === unlistedPostId));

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
    await db.delete(communityBlocks).where(or(
      inArray(communityBlocks.blockerUserId, auditActorIds),
      inArray(communityBlocks.blockedUserId, auditActorIds),
    ));
    if (communityIds.size) {
      await db.delete(communities).where(inArray(communities.id, [...communityIds]));
    }
    await db.delete(communityPlatformAdmins).where(inArray(communityPlatformAdmins.userId, [adminId, applicationAdminId]));
    if (profileIds.size) {
      await db.delete(communityProfiles).where(inArray(communityProfiles.id, [...profileIds]));
    }
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
