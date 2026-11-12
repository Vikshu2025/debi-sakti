import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import path from "node:path";
import express, { type RequestHandler } from "express";
import { test } from "node:test";
import { eq, inArray } from "drizzle-orm";
import {
  communityModerationActions,
  communityPlatformAdmins,
  communityProfiles,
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

  const app = express();
  app.use(express.json({ limit: "32kb" }));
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
    method: "GET" | "POST" | "PUT" | "PATCH",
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
      const acted = await request(ownerId, "PATCH", `/reports/${report.body.report.id}`, {
        status: "resolved",
        action: "hide_content",
        reason: "Synthetic report reviewed and hidden.",
      });
      assert.equal(acted.status, 200);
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
