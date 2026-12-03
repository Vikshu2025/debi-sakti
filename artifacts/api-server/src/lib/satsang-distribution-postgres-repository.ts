import { createHash, randomUUID } from "node:crypto";
import {
  db,
  satsangDistributionApprovals,
  satsangDistributionAttempts,
  satsangDistributionAuditEvents,
  satsangDistributionDestinations,
  satsangDistributionJobs,
  satsangDistributionPosts,
  satsangDistributionProviderEvents,
} from "@workspace/db";
import type {
  SatsangDistribution,
  SatsangDistributionDetail,
  SatsangDistributionDetailResponse,
  SatsangDistributionInput,
  SatsangDistributionPlatform,
  SatsangDistributionStatus,
  SatsangDistributionUpdate,
} from "@workspace/api-zod";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import {
  assertDistributionCanCancel,
  assertEvidenceMatchesStatus,
  assertIndependentDistributionApprover,
  deriveAggregateDistributionStatus,
  hashDistributionContent,
  SATSANG_DISTRIBUTION_MAX_ATTEMPTS,
  SatsangDistributionError,
  type FakeProviderResult,
} from "./satsang-distribution-domain";
import type {
  DistributionDispatchTicket,
  SatsangDistributionRepository,
} from "./satsang-distribution-service";

type QueryDb = typeof db;
const DISTRIBUTION_DISPATCH_LEASE_MS = 2 * 60 * 1000;

type ContentSnapshot = {
  version: number;
  hash: string | null;
  change?: {
    beforeVersion: number;
    beforeHash: string | null;
    afterVersion: number;
    afterHash: string;
  };
};

function asQueryDb(executor: unknown): QueryDb {
  return executor as QueryDb;
}

function dateValue(value: Date | null) {
  return value ?? null;
}

async function lockPost(queryDb: QueryDb, distributionId: string) {
  await queryDb.execute(sql`
    select id from ${satsangDistributionPosts}
    where ${satsangDistributionPosts.id} = ${distributionId}
    for update
  `);
  const [post] = await queryDb.select().from(satsangDistributionPosts)
    .where(eq(satsangDistributionPosts.id, distributionId)).limit(1);
  return post ?? null;
}

async function loadDetail(queryDb: QueryDb, distributionId: string): Promise<SatsangDistributionDetail | null> {
  const [post] = await queryDb.select().from(satsangDistributionPosts)
    .where(eq(satsangDistributionPosts.id, distributionId)).limit(1);
  if (!post) return null;

  const [destinations, approvals, auditEvents, jobs, attempts, providerEvents] = await Promise.all([
    queryDb.select().from(satsangDistributionDestinations)
      .where(eq(satsangDistributionDestinations.distributionId, distributionId))
      .orderBy(asc(satsangDistributionDestinations.createdAt)),
    queryDb.select().from(satsangDistributionApprovals)
      .where(eq(satsangDistributionApprovals.distributionId, distributionId))
      .orderBy(asc(satsangDistributionApprovals.createdAt)),
    queryDb.select().from(satsangDistributionAuditEvents)
      .where(eq(satsangDistributionAuditEvents.distributionId, distributionId))
      .orderBy(asc(satsangDistributionAuditEvents.createdAt)),
    queryDb.select().from(satsangDistributionJobs)
      .where(eq(satsangDistributionJobs.distributionId, distributionId))
      .orderBy(asc(satsangDistributionJobs.createdAt)),
    queryDb.select().from(satsangDistributionAttempts)
      .where(eq(satsangDistributionAttempts.destinationId, sql`any(
        select id from ${satsangDistributionDestinations}
        where ${satsangDistributionDestinations.distributionId} = ${distributionId}
      )`))
      .orderBy(asc(satsangDistributionAttempts.startedAt)),
    queryDb.select().from(satsangDistributionProviderEvents)
      .where(eq(satsangDistributionProviderEvents.distributionId, distributionId))
      .orderBy(asc(satsangDistributionProviderEvents.receivedAt)),
  ]);

  const distribution: SatsangDistributionDetailResponse["distribution"] = {
    id: post.id,
    title: post.title,
    body: post.body,
    status: post.status as SatsangDistributionStatus,
    createdBy: post.createdByUserId,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    scheduledAt: dateValue(post.scheduledAt),
    destinations: destinations.map(destination => ({
      id: destination.id,
      platform: destination.platform as SatsangDistributionPlatform,
      status: destination.status as SatsangDistributionStatus,
      lastResult: destination.lastResultCode,
      updatedAt: destination.updatedAt,
    })),
    approvals: approvals.map(approval => ({
      id: approval.id,
      decision: approval.decision as "approved" | "rejected",
      actorId: approval.actorUserId,
      reason: approval.reason,
      createdAt: approval.createdAt,
    })),
    auditEvents: auditEvents.map(event => ({
      id: event.id,
      action: event.action,
      actorId: event.actorUserId,
      details: event.details,
      createdAt: event.createdAt,
    })),
    jobs: jobs.map(job => ({
      id: job.id,
      destinationId: job.destinationId,
      status: job.status as "scheduled" | "queued" | "sending" | "accepted" | "failed" | "cancelled" | "needs_review",
      scheduledAt: dateValue(job.scheduledAt),
      attemptCount: job.attemptCount,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
      cancelledAt: dateValue(job.cancelledAt),
    })),
    attempts: attempts.map(attempt => ({
      id: attempt.id,
      destinationId: attempt.destinationId,
      platform: attempt.platform as SatsangDistributionPlatform,
      attemptNumber: attempt.attemptNumber,
      status: attempt.status as SatsangDistributionStatus,
      evidence: attempt.evidence as "fake_acceptance" | "fake_failure" | "provider_acceptance" | "provider_delivery" | "provider_failure" | "none",
      resultCode: attempt.resultCode,
      createdAt: attempt.startedAt,
      completedAt: dateValue(attempt.completedAt),
    })),
    providerEvents: providerEvents.map(event => ({
      id: event.id,
      destinationId: event.destinationId,
      platform: event.platform as SatsangDistributionPlatform,
      status: event.status as SatsangDistributionStatus,
      evidence: event.evidence as "fake_acceptance" | "fake_failure" | "provider_acceptance" | "provider_delivery" | "provider_failure",
      eventType: event.eventType,
      receivedAt: event.receivedAt,
    })),
  };
  return distribution;
}

async function writeAudit(
  queryDb: QueryDb,
  distributionId: string,
  actorId: string,
  action: string,
  details: Record<string, unknown>,
  now: Date,
  content?: ContentSnapshot,
) {
  await queryDb.insert(satsangDistributionAuditEvents).values({
    distributionId,
    actorUserId: actorId,
    action,
    details: {
      ...details,
      ...(content ? {
        contentVersion: content.version,
        contentHash: content.hash,
        ...(content.change ? { contentChange: content.change } : {}),
      } : {}),
    },
    createdAt: now,
  });
}

function postContentSnapshot(post: {
  title: string;
  body: string;
  contentVersion: number;
  contentHash: string | null;
}): ContentSnapshot {
  return {
    version: post.contentVersion,
    hash: post.contentHash ?? hashDistributionContent(post.title, post.body),
  };
}

async function needLockedPost(queryDb: QueryDb, distributionId: string) {
  const post = await lockPost(queryDb, distributionId);
  if (!post) throw new SatsangDistributionError("Distribution not found.", 404, "DISTRIBUTION_NOT_FOUND");
  return post;
}

async function recoverExpiredLeases(
  queryDb: QueryDb,
  distributionId: string,
  actorId: string,
  now: Date,
) {
  const sendingJobs = await queryDb.select().from(satsangDistributionJobs)
    .where(and(
      eq(satsangDistributionJobs.distributionId, distributionId),
      eq(satsangDistributionJobs.status, "sending"),
    ));
  let recoveredCount = 0;

  for (const job of sendingJobs) {
    if (job.leaseExpiresAt && job.leaseExpiresAt.getTime() > now.getTime()) continue;
    const [attempt] = await queryDb.select().from(satsangDistributionAttempts)
      .where(eq(satsangDistributionAttempts.jobId, job.id))
      .orderBy(desc(satsangDistributionAttempts.attemptNumber))
      .limit(1);
    if (attempt?.status === "sending") {
      await queryDb.update(satsangDistributionAttempts).set({
        status: "needs_review",
        evidence: "none",
        resultCode: "lease_expired_unknown_result",
        completedAt: now,
      }).where(and(
        eq(satsangDistributionAttempts.id, attempt.id),
        eq(satsangDistributionAttempts.status, "sending"),
      ));
    }
    await queryDb.update(satsangDistributionJobs).set({
      status: "needs_review",
      leaseExpiresAt: null,
      updatedAt: now,
    }).where(and(
      eq(satsangDistributionJobs.id, job.id),
      eq(satsangDistributionJobs.status, "sending"),
    ));
    await queryDb.update(satsangDistributionDestinations).set({
      status: "needs_review",
      lastResultCode: "lease_expired_unknown_result",
      updatedAt: now,
    }).where(eq(satsangDistributionDestinations.id, job.destinationId));
    recoveredCount += 1;
  }

  if (recoveredCount) {
    const [post] = await queryDb.select().from(satsangDistributionPosts)
      .where(eq(satsangDistributionPosts.id, distributionId)).limit(1);
    if (post) {
      const destinations = await queryDb.select({ status: satsangDistributionDestinations.status })
        .from(satsangDistributionDestinations)
        .where(eq(satsangDistributionDestinations.distributionId, distributionId));
      const status = deriveAggregateDistributionStatus(
        destinations.map(destination => destination.status as SatsangDistributionStatus),
      );
      await queryDb.update(satsangDistributionPosts).set({
        status,
        updatedByUserId: actorId,
        updatedAt: now,
      }).where(eq(satsangDistributionPosts.id, distributionId));
      await writeAudit(queryDb, distributionId, actorId, "test_dispatch_needs_review", {
        recoveredJobCount: recoveredCount,
        reason: "expired_lease_outcome_unknown",
      }, now, postContentSnapshot(post));
    }
  }
  return recoveredCount;
}

export class PostgresSatsangDistributionRepository implements SatsangDistributionRepository {
  async list() {
    const posts = await db.select().from(satsangDistributionPosts)
      .orderBy(desc(satsangDistributionPosts.createdAt)).limit(100);
    const values = await Promise.all(posts.map(post => loadDetail(db, post.id)));
    return values.filter((value): value is SatsangDistributionDetail => Boolean(value))
      .map(({ approvals: _approvals, auditEvents: _auditEvents, jobs: _jobs, attempts: _attempts, providerEvents: _providerEvents, ...summary }) => summary);
  }

  get(distributionId: string) {
    return loadDetail(db, distributionId);
  }

  async createDraft(input: SatsangDistributionInput, actorId: string, now: Date) {
    return db.transaction(async tx => {
      const queryDb = asQueryDb(tx);
      const contentHash = hashDistributionContent(input.title, input.body);
      const [post] = await queryDb.insert(satsangDistributionPosts).values({
        title: input.title,
        body: input.body,
        status: "draft",
        createdByUserId: actorId,
        updatedByUserId: actorId,
        contentVersion: 1,
        contentHash,
        createdAt: now,
        updatedAt: now,
      }).returning();
      await queryDb.insert(satsangDistributionDestinations).values(input.destinations.map(platform => ({
        distributionId: post.id,
        platform,
        status: "draft",
        createdAt: now,
        updatedAt: now,
      })));
      await writeAudit(queryDb, post.id, actorId, "created", {
        destinations: input.destinations,
      }, now, { version: 1, hash: contentHash });
      return (await loadDetail(queryDb, post.id))!;
    });
  }

  async updateDraft(
    distributionId: string,
    input: SatsangDistributionUpdate,
    actorId: string,
    now: Date,
  ) {
    return db.transaction(async tx => {
      const queryDb = asQueryDb(tx);
      const post = await lockPost(queryDb, distributionId);
      if (!post) return null;
      if (post.status !== "draft" && post.status !== "rejected") {
        throw new SatsangDistributionError("Only a draft or rejected draft can be edited.", 409, "DISTRIBUTION_NOT_EDITABLE");
      }
      const beforeVersion = post.contentVersion;
      const beforeHash = post.contentHash ?? hashDistributionContent(post.title, post.body);
      const afterVersion = beforeVersion + 1;
      const afterHash = hashDistributionContent(input.title, input.body);
      await queryDb.update(satsangDistributionPosts).set({
        title: input.title,
        body: input.body,
        contentVersion: afterVersion,
        contentHash: afterHash,
        status: "draft",
        scheduledAt: null,
        updatedByUserId: actorId,
        updatedAt: now,
      }).where(eq(satsangDistributionPosts.id, distributionId));
      await queryDb.delete(satsangDistributionDestinations)
        .where(eq(satsangDistributionDestinations.distributionId, distributionId));
      await queryDb.insert(satsangDistributionDestinations).values(input.destinations.map(platform => ({
        distributionId,
        platform,
        status: "draft",
        createdAt: now,
        updatedAt: now,
      })));
      await writeAudit(queryDb, distributionId, actorId, "updated", {
        destinations: input.destinations,
        reopenedAfterRejection: post.status === "rejected",
      }, now, {
        version: afterVersion,
        hash: afterHash,
        change: { beforeVersion, beforeHash, afterVersion, afterHash },
      });
      return (await loadDetail(queryDb, distributionId))!;
    });
  }

  async submitForApproval(distributionId: string, actorId: string, now: Date) {
    return db.transaction(async tx => {
      const queryDb = asQueryDb(tx);
      const post = await lockPost(queryDb, distributionId);
      if (!post) return null;
      if (post.status !== "draft") {
        throw new SatsangDistributionError("Only a draft can be submitted for approval.", 409, "DISTRIBUTION_NOT_SUBMITTABLE");
      }
      await queryDb.update(satsangDistributionPosts).set({
        status: "pending_approval",
        updatedByUserId: actorId,
        updatedAt: now,
      }).where(eq(satsangDistributionPosts.id, distributionId));
      await queryDb.update(satsangDistributionDestinations).set({
        status: "pending_approval",
        updatedAt: now,
      }).where(eq(satsangDistributionDestinations.distributionId, distributionId));
      await writeAudit(queryDb, distributionId, actorId, "submitted", {}, now, postContentSnapshot(post));
      return (await loadDetail(queryDb, distributionId))!;
    });
  }

  async decide(
    distributionId: string,
    decision: "approved" | "rejected",
    reason: string,
    actorId: string,
    now: Date,
  ) {
    return db.transaction(async tx => {
      const queryDb = asQueryDb(tx);
      const post = await lockPost(queryDb, distributionId);
      if (!post) return null;
      if (post.status !== "pending_approval") {
        throw new SatsangDistributionError("This distribution is not awaiting approval.", 409, "DISTRIBUTION_NOT_PENDING");
      }
      assertIndependentDistributionApprover(post.createdByUserId, actorId);
      await queryDb.insert(satsangDistributionApprovals).values({
        distributionId,
        decision,
        actorUserId: actorId,
        reason,
        createdAt: now,
      });
      await queryDb.update(satsangDistributionPosts).set({
        status: decision,
        updatedByUserId: actorId,
        updatedAt: now,
      }).where(eq(satsangDistributionPosts.id, distributionId));
      await queryDb.update(satsangDistributionDestinations).set({
        status: decision,
        updatedAt: now,
      }).where(eq(satsangDistributionDestinations.distributionId, distributionId));
      await writeAudit(queryDb, distributionId, actorId, decision, { reason }, now, postContentSnapshot(post));
      return (await loadDetail(queryDb, distributionId))!;
    });
  }

  async schedule(distributionId: string, scheduledAt: Date, actorId: string, now: Date) {
    return db.transaction(async tx => {
      const queryDb = asQueryDb(tx);
      const post = await lockPost(queryDb, distributionId);
      if (!post) return null;
      if (post.status !== "approved") {
        throw new SatsangDistributionError("Only an approved distribution can be scheduled.", 409, "DISTRIBUTION_NOT_APPROVED");
      }
      const destinations = await queryDb.select().from(satsangDistributionDestinations)
        .where(eq(satsangDistributionDestinations.distributionId, distributionId));
      if (!destinations.length) {
        throw new SatsangDistributionError("This distribution has no destinations.", 409, "DISTRIBUTION_HAS_NO_DESTINATIONS");
      }
      await queryDb.update(satsangDistributionPosts).set({
        status: "scheduled",
        scheduledAt,
        updatedByUserId: actorId,
        updatedAt: now,
      }).where(eq(satsangDistributionPosts.id, distributionId));
      await queryDb.update(satsangDistributionDestinations).set({
        status: "scheduled",
        updatedAt: now,
      }).where(eq(satsangDistributionDestinations.distributionId, distributionId));
      await queryDb.insert(satsangDistributionJobs).values(destinations.map(destination => ({
        distributionId,
        destinationId: destination.id,
        status: "scheduled",
        scheduledAt,
        attemptCount: 0,
        idempotencyKey: randomUUID(),
        createdByUserId: actorId,
        createdAt: now,
        updatedAt: now,
      })));
      await writeAudit(queryDb, distributionId, actorId, "scheduled", {
        scheduledAt: scheduledAt.toISOString(),
        destinationCount: destinations.length,
      }, now, postContentSnapshot(post));
      return (await loadDetail(queryDb, distributionId))!;
    });
  }

  async cancel(distributionId: string, reason: string, actorId: string, now: Date) {
    return db.transaction(async tx => {
      const queryDb = asQueryDb(tx);
      const post = await lockPost(queryDb, distributionId);
      if (!post) return null;
      assertDistributionCanCancel(post.status as SatsangDistributionStatus);
      await queryDb.update(satsangDistributionPosts).set({
        status: "cancelled",
        updatedByUserId: actorId,
        updatedAt: now,
      }).where(eq(satsangDistributionPosts.id, distributionId));
      await queryDb.update(satsangDistributionJobs).set({
        status: "cancelled",
        cancelledAt: now,
        updatedAt: now,
      }).where(and(
        eq(satsangDistributionJobs.distributionId, distributionId),
        inArray(satsangDistributionJobs.status, ["scheduled", "queued"]),
      ));
      await queryDb.update(satsangDistributionDestinations).set({
        status: "cancelled",
        updatedAt: now,
      }).where(eq(satsangDistributionDestinations.distributionId, distributionId));
      await writeAudit(queryDb, distributionId, actorId, "cancelled", { reason }, now, postContentSnapshot(post));
      return (await loadDetail(queryDb, distributionId))!;
    });
  }

  async claimDispatch(distributionId: string, actorId: string, now: Date, retry: boolean) {
    return db.transaction(async tx => {
      const queryDb = asQueryDb(tx);
      const post = await lockPost(queryDb, distributionId);
      if (!post) return { detail: null, tickets: [] };
      const recoveredCount = await recoverExpiredLeases(queryDb, distributionId, actorId, now);
      if (recoveredCount) {
        return { detail: await loadDetail(queryDb, distributionId), tickets: [] };
      }

      if (post.status === "accepted" && !retry) {
        return { detail: await loadDetail(queryDb, distributionId), tickets: [] };
      }
      if (post.status === "sending" && !retry) {
        return { detail: await loadDetail(queryDb, distributionId), tickets: [] };
      }
      if (retry) {
        if (post.status !== "failed" && post.status !== "needs_review") {
          throw new SatsangDistributionError("Only failed destinations can be retried.", 409, "NO_RETRYABLE_DESTINATIONS");
        }
      } else if (post.status !== "approved" && post.status !== "scheduled") {
        throw new SatsangDistributionError("Only an approved distribution can be test-dispatched.", 409, "DISTRIBUTION_NOT_APPROVED");
      }

      const destinations = await queryDb.select().from(satsangDistributionDestinations)
        .where(eq(satsangDistributionDestinations.distributionId, distributionId))
        .orderBy(asc(satsangDistributionDestinations.createdAt));
      const existingJobs = await queryDb.select().from(satsangDistributionJobs)
        .where(eq(satsangDistributionJobs.distributionId, distributionId));
      if (!retry && post.status === "approved" && existingJobs.length === 0) {
        await queryDb.insert(satsangDistributionJobs).values(destinations.map(destination => ({
          distributionId,
          destinationId: destination.id,
          status: "queued",
          scheduledAt: null,
          attemptCount: 0,
          idempotencyKey: randomUUID(),
          createdByUserId: actorId,
          createdAt: now,
          updatedAt: now,
        })));
      }
      const jobs = await queryDb.select().from(satsangDistributionJobs)
        .where(eq(satsangDistributionJobs.distributionId, distributionId))
        .orderBy(asc(satsangDistributionJobs.createdAt));
      const destinationById = new Map(destinations.map(destination => [destination.id, destination]));
      const tickets: DistributionDispatchTicket[] = [];

      for (const job of jobs) {
        if (retry ? !["failed", "needs_review"].includes(job.status) : !["queued", "scheduled"].includes(job.status)) continue;
        if (job.scheduledAt && job.scheduledAt.getTime() > now.getTime()) continue;
        if (job.attemptCount >= SATSANG_DISTRIBUTION_MAX_ATTEMPTS) continue;
        const destination = destinationById.get(job.destinationId);
        if (!destination) continue;
        const attemptNumber = job.attemptCount + 1;
        const idempotencyKey = `${job.id}:attempt:${attemptNumber}`;
        const [attempt] = await queryDb.insert(satsangDistributionAttempts).values({
          jobId: job.id,
          destinationId: destination.id,
          platform: destination.platform,
          attemptNumber,
          status: "sending",
          evidence: "none",
          resultCode: null,
          idempotencyKey,
          startedAt: now,
          completedAt: null,
        }).returning();
        await queryDb.update(satsangDistributionJobs).set({
          status: "sending",
          attemptCount: attemptNumber,
          leaseExpiresAt: new Date(now.getTime() + DISTRIBUTION_DISPATCH_LEASE_MS),
          updatedAt: now,
        }).where(eq(satsangDistributionJobs.id, job.id));
        await queryDb.update(satsangDistributionDestinations).set({
          status: "sending",
          updatedAt: now,
        }).where(eq(satsangDistributionDestinations.id, destination.id));
        tickets.push({
          distributionId,
          destinationId: destination.id,
          attemptId: attempt.id,
          attemptNumber,
          platform: destination.platform as SatsangDistributionPlatform,
          title: post.title,
          body: post.body,
          idempotencyKey,
        });
      }

      if (!tickets.length) {
        if (retry) {
          throw new SatsangDistributionError("No failed destination is eligible for retry.", 409, "NO_RETRYABLE_DESTINATIONS");
        }
        const current = await loadDetail(queryDb, distributionId);
        if (current?.status === "scheduled" && current.scheduledAt && current.scheduledAt.getTime() > now.getTime()) {
          throw new SatsangDistributionError("The scheduled time has not arrived yet.", 409, "DISTRIBUTION_NOT_DUE");
        }
        if (current?.jobs.some(job => job.status === "sending")) {
          return { detail: current, tickets: [] };
        }
        if (current?.status === "accepted") return { detail: current, tickets: [] };
        throw new SatsangDistributionError("There are no destinations ready for a fake test.", 409, "NO_DISPATCHABLE_DESTINATIONS");
      }

      await queryDb.update(satsangDistributionPosts).set({
        status: "sending",
        updatedByUserId: actorId,
        updatedAt: now,
      }).where(eq(satsangDistributionPosts.id, distributionId));
      await writeAudit(queryDb, distributionId, actorId, retry ? "retry_requested" : "test_dispatch_started", {
        destinationIds: tickets.map(ticket => ticket.destinationId),
      }, now, postContentSnapshot(post));
      return { detail: await loadDetail(queryDb, distributionId), tickets };
    });
  }

  async completeAttempt(
    ticket: DistributionDispatchTicket,
    result: FakeProviderResult,
    actorId: string,
    now: Date,
  ) {
    assertEvidenceMatchesStatus(result.status as SatsangDistributionStatus, result.evidence);
    return db.transaction(async tx => {
      const queryDb = asQueryDb(tx);
      const post = await lockPost(queryDb, ticket.distributionId);
      if (!post) return null;
      const [attempt] = await queryDb.select().from(satsangDistributionAttempts)
        .where(eq(satsangDistributionAttempts.id, ticket.attemptId)).limit(1);
      if (!attempt) throw new SatsangDistributionError("Dispatch attempt not found.", 404, "ATTEMPT_NOT_FOUND");
      if (attempt.status !== "sending") return loadDetail(queryDb, ticket.distributionId);
      const [job] = await queryDb.select().from(satsangDistributionJobs)
        .where(eq(satsangDistributionJobs.id, attempt.jobId)).limit(1);
      if (!job || job.status !== "sending") return loadDetail(queryDb, ticket.distributionId);

      await queryDb.update(satsangDistributionAttempts).set({
        status: result.status,
        evidence: result.evidence,
        resultCode: result.resultCode,
        completedAt: now,
      }).where(eq(satsangDistributionAttempts.id, ticket.attemptId));
      await queryDb.update(satsangDistributionJobs).set({
        status: result.status,
        leaseExpiresAt: null,
        updatedAt: now,
      }).where(eq(satsangDistributionJobs.id, job.id));
      await queryDb.update(satsangDistributionDestinations).set({
        status: result.status,
        lastResultCode: result.resultCode,
        updatedAt: now,
      }).where(eq(satsangDistributionDestinations.id, ticket.destinationId));
      const fingerprint = createHash("sha256")
        .update(`${ticket.idempotencyKey}:${result.evidence}:${result.resultCode}`)
        .digest("hex");
      await queryDb.insert(satsangDistributionProviderEvents).values({
        distributionId: ticket.distributionId,
        destinationId: ticket.destinationId,
        attemptId: ticket.attemptId,
        platform: ticket.platform,
        eventType: result.status === "accepted" ? "fake_adapter_accepted" : "fake_adapter_failed",
        status: result.status,
        evidence: result.evidence,
        eventFingerprint: fingerprint,
        receivedAt: now,
      }).onConflictDoNothing({
        target: satsangDistributionProviderEvents.eventFingerprint,
      });
      const freshDestinations = await queryDb.select({ status: satsangDistributionDestinations.status })
        .from(satsangDistributionDestinations)
        .where(eq(satsangDistributionDestinations.distributionId, ticket.distributionId));
      const aggregateStatus = deriveAggregateDistributionStatus(
        freshDestinations.map(destination => destination.status as SatsangDistributionStatus),
      );
      await queryDb.update(satsangDistributionPosts).set({
        status: aggregateStatus,
        updatedByUserId: actorId,
        updatedAt: now,
      }).where(eq(satsangDistributionPosts.id, ticket.distributionId));
      await writeAudit(queryDb, ticket.distributionId, actorId, "test_dispatch_completed", {
        destinationId: ticket.destinationId,
        platform: ticket.platform,
        status: result.status,
        evidence: result.evidence,
        resultCode: result.resultCode,
      }, now, postContentSnapshot(post));
      return loadDetail(queryDb, ticket.distributionId);
    });
  }
}

export function createPostgresSatsangDistributionRepository() {
  return new PostgresSatsangDistributionRepository();
}
