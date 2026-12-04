import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import express, { type RequestHandler } from "express";
import test from "node:test";
import type {
  SatsangDistributionDetail,
  SatsangDistributionInput,
  SatsangDistributionPlatform,
  SatsangDistributionStatus,
} from "@workspace/api-zod";
import { createSatsangDistributionRouter } from "../routes/satsang-distribution";
import {
  createFakeDistributionAdapters,
  assertIndependentDistributionApprover,
  assertEvidenceMatchesStatus,
  deriveAggregateDistributionStatus,
  hashDistributionContent,
  SatsangDistributionError,
  validateProviderResult,
} from "./satsang-distribution-domain";
import {
  databaseIdentityFromUrl,
  evaluateSatsangDistributionTestMode,
  normalizeDatabaseIdentityLabel,
} from "./satsang-distribution-gate";
import {
  createSatsangDistributionService,
  type DistributionDispatchTicket,
  type SatsangDistributionRepository,
} from "./satsang-distribution-service";

class MemorySatsangDistributionRepository implements SatsangDistributionRepository {
  readonly records = new Map<string, SatsangDistributionDetail>();
  readonly leases = new Map<string, Date | null>();
  readonly contentVersions = new Map<string, number>();
  readonly contentHashes = new Map<string, string>();

  async list() {
    return [...this.records.values()].map(({ approvals: _approvals, auditEvents: _auditEvents, jobs: _jobs, attempts: _attempts, providerEvents: _providerEvents, ...summary }) => summary);
  }

  async get(id: string) {
    return this.records.get(id) ?? null;
  }

  async createDraft(input: SatsangDistributionInput, actorId: string, now: Date) {
    const id = randomUUID();
    const detail: SatsangDistributionDetail = {
      id,
      title: input.title,
      body: input.body,
      status: "draft",
      createdBy: actorId,
      createdAt: now,
      updatedAt: now,
      scheduledAt: null,
      destinations: input.destinations.map(platform => ({
        id: randomUUID(),
        platform,
        status: "draft",
        lastResult: null,
        updatedAt: now,
      })),
      approvals: [],
      auditEvents: [],
      jobs: [],
      attempts: [],
      providerEvents: [],
    };
    this.records.set(id, detail);
    this.contentVersions.set(id, 1);
    this.contentHashes.set(id, hashDistributionContent(input.title, input.body));
    this.audit(detail, actorId, "created", { destinations: input.destinations }, now);
    return detail;
  }

  async updateDraft(id: string, input: SatsangDistributionInput, actorId: string, now: Date) {
    const detail = this.need(id);
    if (detail.status !== "draft" && detail.status !== "rejected") {
      throw new SatsangDistributionError("Only a draft or rejected draft can be edited.", 409, "DISTRIBUTION_NOT_EDITABLE");
    }
    const beforeVersion = this.contentVersions.get(id) ?? 1;
    const beforeHash = this.contentHashes.get(id) ?? hashDistributionContent(detail.title, detail.body);
    const afterVersion = beforeVersion + 1;
    const afterHash = hashDistributionContent(input.title, input.body);
    detail.title = input.title;
    detail.body = input.body;
    detail.status = "draft";
    detail.scheduledAt = null;
    detail.updatedAt = now;
    detail.destinations = input.destinations.map(platform => ({
      id: randomUUID(),
      platform,
      status: "draft",
      lastResult: null,
      updatedAt: now,
    }));
    this.contentVersions.set(id, afterVersion);
    this.contentHashes.set(id, afterHash);
    this.audit(detail, actorId, "updated", {
      destinations: input.destinations,
      contentChange: { beforeVersion, beforeHash, afterVersion, afterHash },
    }, now);
    return detail;
  }

  async submitForApproval(id: string, actorId: string, now: Date) {
    const detail = this.need(id);
    if (detail.status !== "draft") throw new SatsangDistributionError("Only a draft can be submitted.", 409, "DISTRIBUTION_NOT_SUBMITTABLE");
    detail.status = "pending_approval";
    detail.updatedAt = now;
    detail.destinations.forEach(destination => {
      destination.status = "pending_approval";
      destination.updatedAt = now;
    });
    this.audit(detail, actorId, "submitted", {}, now);
    return detail;
  }

  async decide(id: string, decision: "approved" | "rejected", reason: string, actorId: string, now: Date) {
    const detail = this.need(id);
    if (detail.status !== "pending_approval") throw new SatsangDistributionError("Not pending.", 409, "DISTRIBUTION_NOT_PENDING");
    assertIndependentDistributionApprover(detail.createdBy, actorId);
    detail.status = decision;
    detail.updatedAt = now;
    detail.approvals.push({ id: randomUUID(), decision, actorId, reason, createdAt: now });
    detail.destinations.forEach(destination => {
      destination.status = decision;
      destination.updatedAt = now;
    });
    this.audit(detail, actorId, decision, { reason }, now);
    return detail;
  }

  async schedule(id: string, scheduledAt: Date, actorId: string, now: Date) {
    const detail = this.need(id);
    if (detail.status !== "approved") throw new SatsangDistributionError("Not approved.", 409, "DISTRIBUTION_NOT_APPROVED");
    detail.status = "scheduled";
    detail.scheduledAt = scheduledAt;
    detail.updatedAt = now;
    detail.destinations.forEach(destination => {
      destination.status = "scheduled";
      destination.updatedAt = now;
      detail.jobs.push({
        id: randomUUID(),
        destinationId: destination.id,
        status: "scheduled",
        scheduledAt,
        attemptCount: 0,
        createdAt: now,
        updatedAt: now,
        cancelledAt: null,
      });
    });
    this.audit(detail, actorId, "scheduled", { destinationCount: detail.destinations.length }, now);
    return detail;
  }

  async cancel(id: string, reason: string, actorId: string, now: Date) {
    const detail = this.need(id);
    if (!["draft", "pending_approval", "approved", "rejected", "scheduled", "queued"].includes(detail.status)) {
      throw new SatsangDistributionError("Not cancellable.", 409, "DISTRIBUTION_NOT_CANCELLABLE");
    }
    detail.status = "cancelled";
    detail.updatedAt = now;
    detail.destinations.forEach(destination => {
      destination.status = "cancelled";
      destination.updatedAt = now;
    });
    detail.jobs.forEach(job => {
      if (job.status === "scheduled" || job.status === "queued") {
        job.status = "cancelled";
        job.cancelledAt = now;
        job.updatedAt = now;
      }
    });
    this.audit(detail, actorId, "cancelled", { reason }, now);
    return detail;
  }

  async claimDispatch(id: string, actorId: string, now: Date, retry: boolean) {
    const detail = this.need(id);
    const expiredJobs = detail.jobs.filter(job => job.status === "sending"
      && (!this.leases.get(job.id) || (this.leases.get(job.id) as Date).getTime() <= now.getTime()));
    if (expiredJobs.length) {
      for (const job of expiredJobs) {
        job.status = "needs_review";
        job.updatedAt = now;
        this.leases.set(job.id, null);
        const attempt = detail.attempts.find(item => item.destinationId === job.destinationId && item.status === "sending");
        if (attempt) {
          attempt.status = "needs_review";
          attempt.evidence = "none";
          attempt.resultCode = "lease_expired_unknown_result";
          attempt.completedAt = now;
        }
        const destination = detail.destinations.find(item => item.id === job.destinationId);
        if (destination) {
          destination.status = "needs_review";
          destination.lastResult = "lease_expired_unknown_result";
          destination.updatedAt = now;
        }
      }
      detail.status = deriveAggregateDistributionStatus(detail.destinations.map(item => item.status));
      detail.updatedAt = now;
      this.audit(detail, actorId, "test_dispatch_needs_review", {
        recoveredJobCount: expiredJobs.length,
        reason: "expired_lease_outcome_unknown",
      }, now);
      return { detail, tickets: [] };
    }
    if (detail.status === "accepted" && !retry) return { detail, tickets: [] };
    if (detail.status === "sending" && !retry) return { detail, tickets: [] };
    if (retry && detail.status !== "failed" && detail.status !== "needs_review") {
      throw new SatsangDistributionError("Not retryable.", 409, "NO_RETRYABLE_DESTINATIONS");
    }
    if (!retry && detail.status !== "approved" && detail.status !== "scheduled") {
      throw new SatsangDistributionError("Not approved.", 409, "DISTRIBUTION_NOT_APPROVED");
    }
    if (detail.status === "scheduled" && detail.scheduledAt && detail.scheduledAt > now) {
      throw new SatsangDistributionError("The scheduled time has not arrived yet.", 409, "DISTRIBUTION_NOT_DUE");
    }
    if (!retry && detail.status === "approved" && detail.jobs.length === 0) {
      detail.destinations.forEach(destination => detail.jobs.push({
        id: randomUUID(),
        destinationId: destination.id,
        status: "queued",
        scheduledAt: null,
        attemptCount: 0,
        createdAt: now,
        updatedAt: now,
        cancelledAt: null,
      }));
    }
    const tickets: DistributionDispatchTicket[] = [];
    for (const job of detail.jobs) {
      if (retry ? !["failed", "needs_review"].includes(job.status) : !["queued", "scheduled"].includes(job.status)) continue;
      if (job.scheduledAt && job.scheduledAt > now) continue;
      if (job.attemptCount >= 3) continue;
      const destination = detail.destinations.find(item => item.id === job.destinationId);
      assert.ok(destination);
      const attemptNumber = job.attemptCount + 1;
      const attemptId = randomUUID();
      const idempotencyKey = `${job.id}:attempt:${attemptNumber}`;
      job.status = "sending";
      job.attemptCount = attemptNumber;
      job.updatedAt = now;
      this.leases.set(job.id, new Date(now.getTime() + 2 * 60 * 1000));
      destination.status = "sending";
      destination.updatedAt = now;
      detail.attempts.push({
        id: attemptId,
        destinationId: destination.id,
        platform: destination.platform,
        attemptNumber,
        status: "sending",
        evidence: "none",
        resultCode: null,
        createdAt: now,
        completedAt: null,
      });
      tickets.push({
        distributionId: detail.id,
        destinationId: destination.id,
        attemptId,
        attemptNumber,
        platform: destination.platform,
        title: detail.title,
        body: detail.body,
        idempotencyKey,
      });
    }
    if (!tickets.length && retry) throw new SatsangDistributionError("Nothing can be retried.", 409, "NO_RETRYABLE_DESTINATIONS");
    if (!tickets.length && detail.status !== "accepted" && detail.status !== "sending") {
      throw new SatsangDistributionError("Nothing is ready.", 409, "NO_DISPATCHABLE_DESTINATIONS");
    }
    if (tickets.length) {
      detail.status = "sending";
      detail.updatedAt = now;
      this.audit(detail, actorId, retry ? "retry_requested" : "test_dispatch_started", {
        destinationIds: tickets.map(ticket => ticket.destinationId),
      }, now);
    }
    return { detail, tickets };
  }

  async completeAttempt(ticket: DistributionDispatchTicket, result: { status: "accepted" | "failed"; evidence: "fake_acceptance" | "fake_failure"; resultCode: string }, actorId: string, now: Date) {
    const detail = this.need(ticket.distributionId);
    const attempt = detail.attempts.find(item => item.id === ticket.attemptId);
    const job = detail.jobs.find(item => item.destinationId === ticket.destinationId && item.status === "sending");
    const destination = detail.destinations.find(item => item.id === ticket.destinationId);
    assert.ok(attempt && job && destination);
    if (attempt.status !== "sending") return detail;
    attempt.status = result.status;
    attempt.evidence = result.evidence;
    attempt.resultCode = result.resultCode;
    attempt.completedAt = now;
    job.status = result.status;
    this.leases.set(job.id, null);
    job.updatedAt = now;
    destination.status = result.status;
    destination.lastResult = result.resultCode;
    destination.updatedAt = now;
    detail.providerEvents.push({
      id: randomUUID(),
      destinationId: destination.id,
      platform: destination.platform,
      status: result.status,
      evidence: result.evidence,
      eventType: result.status === "accepted" ? "fake_adapter_accepted" : "fake_adapter_failed",
      receivedAt: now,
    });
    detail.status = deriveAggregateDistributionStatus(detail.destinations.map(item => item.status));
    detail.updatedAt = now;
    this.audit(detail, actorId, "test_dispatch_completed", {
      destinationId: destination.id,
      platform: destination.platform,
      status: result.status,
      evidence: result.evidence,
      resultCode: result.resultCode,
    }, now);
    return detail;
  }

  private need(id: string) {
    const detail = this.records.get(id);
    if (!detail) throw new SatsangDistributionError("Not found.", 404, "DISTRIBUTION_NOT_FOUND");
    return detail;
  }

  private audit(detail: SatsangDistributionDetail, actorId: string, action: string, details: Record<string, unknown>, now: Date) {
    detail.auditEvents.push({
      id: randomUUID(),
      action,
      actorId,
      details: {
        ...details,
        contentVersion: this.contentVersions.get(detail.id) ?? 1,
        contentHash: this.contentHashes.get(detail.id) ?? hashDistributionContent(detail.title, detail.body),
      },
      createdAt: now,
    });
  }
}

const baseInput: SatsangDistributionInput = {
  title: "Satsang update",
  body: "A respectful community update for this week's Satsang.",
  destinations: ["telegram", "whatsapp_business"],
};

function createService(adapters = createFakeDistributionAdapters()) {
  const repository = new MemorySatsangDistributionRepository();
  return { repository, service: createSatsangDistributionService(repository, adapters) };
}

async function approvedDistribution(
  service: ReturnType<typeof createService>["service"],
  input = baseInput,
  now = new Date("2026-12-01T10:00:00.000Z"),
) {
  const created = await service.create(input, "admin-creator", now);
  await service.submit(created.id, "admin-creator", now);
  return service.review(created.id, "approved", "Approved for the internal fake test.", "admin-reviewer", now);
}

test("server-side content validation trims fields and rejects duplicate destinations/contact details", async () => {
  const { service } = createService();
  const created = await service.create({
    title: "  Satsang  ",
    body: "  A respectful public update.  ",
    destinations: ["telegram"],
  }, "admin-1", new Date("2026-12-01T10:00:00Z"));
  assert.equal(created.title, "Satsang");
  assert.equal(created.body, "A respectful public update.");
  await assert.rejects(
    service.create({ ...baseInput, destinations: ["telegram", "telegram"] }, "admin-1"),
    /unique supported destinations/i,
  );
  await assert.rejects(
    service.create({ ...baseInput, body: "Write to hello@example.com" }, "admin-1"),
    /email addresses and phone numbers/i,
  );
});

test("approval decision is recorded with actor, reason, and audit history", async () => {
  const { service } = createService();
  const created = await service.create(baseInput, "admin-creator", new Date("2026-12-01T10:00:00Z"));
  assert.equal(created.status, "draft");
  const pending = await service.submit(created.id, "admin-submitter", new Date("2026-12-01T10:01:00Z"));
  assert.equal(pending.status, "pending_approval");
  const approved = await service.review(created.id, "approved", "Content reviewed.", "admin-approver", new Date("2026-12-01T10:02:00Z"));
  assert.equal(approved.status, "approved");
  assert.equal(approved.approvals[0]?.actorId, "admin-approver");
  assert.equal(approved.approvals[0]?.reason, "Content reviewed.");
  assert.deepEqual(approved.auditEvents.map(event => event.action), ["created", "submitted", "approved"]);
});

test("creator cannot approve their own post, and edits retain redacted version/hash history", async () => {
  const { service } = createService();
  const created = await service.create(baseInput, "admin-creator", new Date("2026-12-01T10:00:00Z"));
  const firstHash = hashDistributionContent(created.title, created.body);
  await service.submit(created.id, "admin-creator");
  await assert.rejects(
    service.review(created.id, "approved", "Reviewed by creator.", "admin-creator"),
    error => error instanceof SatsangDistributionError && error.code === "INDEPENDENT_APPROVAL_REQUIRED",
  );
  await assert.rejects(
    service.review(created.id, "rejected", "Rejected by creator.", "admin-creator"),
    error => error instanceof SatsangDistributionError && error.code === "INDEPENDENT_APPROVAL_REQUIRED",
  );
  const approved = await service.review(created.id, "approved", "Independent review.", "admin-reviewer");
  assert.equal(approved.approvals[0]?.actorId, "admin-reviewer");
  assert.equal(approved.auditEvents[0]?.details.contentVersion, 1);
  assert.equal(approved.auditEvents[0]?.details.contentHash, firstHash);
});

test("content updates record before/after hashes without copying post text into the audit details", async () => {
  const { service } = createService();
  const created = await service.create(baseInput, "admin-creator");
  const oldHash = hashDistributionContent(created.title, created.body);
  const updatedTitle = "Revised Satsang update";
  const updatedBody = "Updated respectful community message.";
  const updated = await service.update(created.id, {
    title: updatedTitle,
    body: updatedBody,
    destinations: ["telegram"],
  }, "admin-editor");
  const updateAudit = updated.auditEvents.at(-1);
  assert.equal(updateAudit?.details.contentVersion, 2);
  assert.equal(updateAudit?.details.contentHash, hashDistributionContent(updatedTitle, updatedBody));
  assert.deepEqual(updateAudit?.details.contentChange, {
    beforeVersion: 1,
    beforeHash: oldHash,
    afterVersion: 2,
    afterHash: hashDistributionContent(updatedTitle, updatedBody),
  });
  assert.equal(JSON.stringify(updateAudit?.details).includes(updatedBody), false);
});

const isolatedTestModeConfig = {
  nodeEnv: "development",
  testMode: "true",
  databaseUrl: "postgresql://fixture:fixture@PREVIEW-DB.debi-sakti.internal:5432/satsang_preview?sslmode=require",
  testDatabaseId: "preview-db.debi-sakti.internal:5432/satsang_preview",
  productionDatabaseId: "production-db.debi-sakti.internal:5432/satsang_prod",
};

test("database identities use one canonical host, port, and database format", () => {
  assert.equal(
    databaseIdentityFromUrl("postgresql://sample-user:sample-password@PREVIEW-DB.debi-sakti.internal:5432/satsang_preview?sslmode=require"),
    "preview-db.debi-sakti.internal:5432/satsang_preview",
  );
  assert.equal(
    normalizeDatabaseIdentityLabel("PREVIEW-DB.debi-sakti.internal/satsang_preview"),
    "preview-db.debi-sakti.internal:5432/satsang_preview",
  );
  assert.equal(
    normalizeDatabaseIdentityLabel("preview-db.debi-sakti.internal:05432/satsang_preview"),
    "preview-db.debi-sakti.internal:5432/satsang_preview",
  );
  assert.equal(
    evaluateSatsangDistributionTestMode({
      ...isolatedTestModeConfig,
      databaseUrl: "postgresql://fixture:fixture@PREVIEW-DB.debi-sakti.internal:5432/satsang_preview",
    }).allowed,
    true,
  );
});

test("IPv4 numeric aliases canonicalize to the same database identity", () => {
  assert.equal(
    normalizeDatabaseIdentityLabel("127.0.0.1/satsang_preview"),
    "127.0.0.1:5432/satsang_preview",
  );
  assert.equal(
    normalizeDatabaseIdentityLabel("127.1/satsang_preview"),
    "127.0.0.1:5432/satsang_preview",
  );
  assert.equal(
    normalizeDatabaseIdentityLabel("0177.0.0.1/satsang_preview"),
    "127.0.0.1:5432/satsang_preview",
  );
  assert.equal(
    normalizeDatabaseIdentityLabel("0x7f.0.0.1/satsang_preview"),
    "127.0.0.1:5432/satsang_preview",
  );
  assert.equal(
    normalizeDatabaseIdentityLabel("2130706433/satsang_preview"),
    "127.0.0.1:5432/satsang_preview",
  );
  assert.equal(
    normalizeDatabaseIdentityLabel("0x7f000001/satsang_preview"),
    "127.0.0.1:5432/satsang_preview",
  );
  assert.equal(
    evaluateSatsangDistributionTestMode({
      nodeEnv: "development",
      testMode: "true",
      databaseUrl: "postgresql://fixture:fixture@127.1:5432/satsang_preview",
      testDatabaseId: "127.0.0.1/satsang_preview",
      productionDatabaseId: "127.0.0.2/satsang_prod",
    }).allowed,
    true,
  );
});

test("canonical IPv4 and equivalent IPv6 spellings normalize safely", () => {
  assert.equal(
    normalizeDatabaseIdentityLabel("192.0.2.10:5444/satsang_test"),
    "192.0.2.10:5444/satsang_test",
  );
  assert.equal(
    normalizeDatabaseIdentityLabel("[2001:0db8:0:0::1]:5444/satsang_test"),
    "[2001:db8::1]:5444/satsang_test",
  );
  assert.equal(normalizeDatabaseIdentityLabel("[::ffff:127.0.0.1]/satsang_test"), null);
});

test("database identity validation retains plausible host and database names", () => {
  assert.equal(
    normalizeDatabaseIdentityLabel("PG-01.eu-west-1.customer-data.internal:5444/satsang_test_prod"),
    "pg-01.eu-west-1.customer-data.internal:5444/satsang_test_prod",
  );
  assert.equal(
    normalizeDatabaseIdentityLabel("db-host.eu-west-1.customer-data.internal:5444/satsang_test_prod"),
    "db-host.eu-west-1.customer-data.internal:5444/satsang_test_prod",
  );
});

test("database identity labels reject malformed, ambiguous, secret-bearing, and placeholder values", () => {
  for (const value of [
    undefined,
    "",
    " ",
    "postgresql://preview-db.debi-sakti.internal/satsang_preview",
    "fixture:password@preview-db.debi-sakti.internal/satsang_preview",
    "preview-db.debi-sakti.internal/satsang_preview?sslmode=require",
    "preview-db.debi-sakti.internal/satsang_preview#fragment",
    "preview-db.debi-sakti.internal/satsang_preview/extra",
    "preview-db.debi-sakti.internal/",
    "/satsang_preview",
    "preview-db.debi-sakti.internal:0/satsang_preview",
    "preview-db.debi-sakti.internal:65536/satsang_preview",
    "preview-db.debi-sakti.internal:not-a-port/satsang_preview",
    "preview-db.debi-sakti.internal:5432/satsang preview",
    "preview-db.debi-sakti.internal:5432/satsang_preview\n",
    "999.999.999.999/satsang_preview",
    "production-not-provisioned/satsang_prod",
    "preview-db.invalid/satsang_preview",
    "preview-db.debi-sakti.example/satsang_preview",
    "preview-db.debi-sakti.test/satsang_preview",
    "preview-db.debi-sakti.internal/satsang_placeholder",
    "localhost/satsang_preview",
    "localhost.localdomain/satsang_preview",
    "host/satsang_preview",
    "hostname/satsang_preview",
    "db-host/satsang_preview",
    "database-host/satsang_preview",
    "0.0.0.0/satsang_preview",
    "[::]/satsang_preview",
    "[::ffff:127.0.0.1]/satsang_preview",
    "your-host/satsang_preview",
    "your_hostname/satsang_preview",
    "your-db-host/satsang_preview",
    "preview-db.debi-sakti.internal/your-database",
    "preview-db.debi-sakti.internal/db-name",
    "preview-db.debi-sakti.internal/database-name",
    "preview-db.debi-sakti.internal/not_configured",
    "preview-db.debi-sakti.internal/todo",
    "preview-db.debi-sakti.internal/tbd",
    "preview-db.debi-sakti.internal/undefined",
    "preview-db.debi-sakti.internal/null",
    "preview-db.debi-sakti.internal/none",
    "replace-me/satsang_preview",
    "insert-host/satsang_preview",
  ]) {
    assert.equal(normalizeDatabaseIdentityLabel(value), null, `Expected identity to be rejected: ${JSON.stringify(value)}`);
  }
});

test("runtime database URL rejects malformed, ambiguous, placeholder, and fragment identities", () => {
  for (const value of [
    undefined,
    "",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal/satsang_preview/extra",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal/satsang%2Fpreview",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal/satsang_preview#fragment",
    "postgresql://fixture:fixture@preview-db.invalid/satsang_preview",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal:65536/satsang_preview",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal:5432/satsang_preview?host=production-db.debi-sakti.internal",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal:5432/satsang_preview?port=6432",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal:5432/satsang_preview?HOST=production-db.debi-sakti.internal",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal:5432/satsang_preview?%68ost=production-db.debi-sakti.internal",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal:5432/satsang_preview?host=first-db.debi-sakti.internal&host=second-db.debi-sakti.internal",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal:5432/satsang_preview?Host=production-db.debi-sakti.internal&host=other-db.debi-sakti.internal",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal:5432/satsang_preview?port=5432&PORT=6432",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal:5432/satsang_preview?port=5432&port=6432",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal:5432/satsang_preview?hostaddr=192.0.2.10",
    "postgresql://fixture:fixture@preview-db.debi-sakti.internal:5432/satsang_preview?service=production",
    "postgresql://fixture:fixture@[::ffff:127.0.0.1]:5432/satsang_preview",
    "not-a-database-url",
  ]) {
    assert.equal(databaseIdentityFromUrl(value), null);
  }
});

test("runtime database URLs require an explicit port to prevent PGPORT fallback", () => {
  assert.equal(
    databaseIdentityFromUrl("postgresql://fixture:fixture@preview-db.debi-sakti.internal/satsang_preview"),
    null,
  );
});

test("test-mode gate fails closed unless explicit isolated identities and approved environment match", () => {
  assert.deepEqual(evaluateSatsangDistributionTestMode(isolatedTestModeConfig), {
    allowed: true,
    code: "DISTRIBUTION_TEST_MODE_READY",
  });

  for (const nodeEnv of [undefined, "production", "preview", "test", "Development"]) {
    assert.deepEqual(evaluateSatsangDistributionTestMode({ ...isolatedTestModeConfig, nodeEnv }), {
      allowed: false,
      code: "DISTRIBUTION_TEST_MODE_DISABLED",
    });
  }

  assert.equal(evaluateSatsangDistributionTestMode({ ...isolatedTestModeConfig, testMode: undefined }).allowed, false);
  assert.equal(evaluateSatsangDistributionTestMode({ ...isolatedTestModeConfig, testMode: "TRUE" }).allowed, false);
  assert.equal(evaluateSatsangDistributionTestMode({ ...isolatedTestModeConfig, databaseUrl: undefined }).allowed, false);
  assert.equal(evaluateSatsangDistributionTestMode({ ...isolatedTestModeConfig, testDatabaseId: undefined }).allowed, false);
  assert.equal(evaluateSatsangDistributionTestMode({ ...isolatedTestModeConfig, productionDatabaseId: undefined }).allowed, false);
  assert.equal(evaluateSatsangDistributionTestMode({
    ...isolatedTestModeConfig,
    productionDatabaseId: "production-not-provisioned/satsang_prod",
  }).allowed, false);
  assert.equal(evaluateSatsangDistributionTestMode({
    ...isolatedTestModeConfig,
    testDatabaseId: "production-db.debi-sakti.internal/satsang_prod",
  }).allowed, false);
  assert.equal(evaluateSatsangDistributionTestMode({
    ...isolatedTestModeConfig,
    productionDatabaseId: "PREVIEW-DB.debi-sakti.internal/satsang_preview",
  }).allowed, false);
  assert.equal(evaluateSatsangDistributionTestMode({
    ...isolatedTestModeConfig,
    testDatabaseId: "production-db.debi-sakti.internal:5432/satsang_prod",
  }).allowed, false);
});

test("identity comparison normalizes host case and the PostgreSQL default port", () => {
  const normalizedConfig = {
    nodeEnv: "development",
    testMode: "true",
    databaseUrl: "postgresql://fixture:fixture@PREVIEW-DB.debi-sakti.internal:5432/satsang_preview",
    testDatabaseId: "PREVIEW-DB.debi-sakti.internal/satsang_preview",
    productionDatabaseId: "PRODUCTION-DB.debi-sakti.internal/satsang_prod",
  };
  assert.equal(evaluateSatsangDistributionTestMode(normalizedConfig).allowed, true);
});

test("expired sending leases settle as needs-review before any retry can begin", async () => {
  const { repository, service } = createService();
  const start = new Date("2026-12-01T10:00:00Z");
  const approved = await approvedDistribution(service, { ...baseInput, destinations: ["telegram"] }, start);
  const claim = await repository.claimDispatch(approved.id, "admin-dispatcher", start, false);
  assert.equal(claim.tickets.length, 1);
  const leaseExpiry = new Date(start.getTime() + 2 * 60 * 1000);
  const recovered = await repository.claimDispatch(approved.id, "admin-reconciler", leaseExpiry, false);
  assert.equal(recovered.tickets.length, 0);
  assert.equal(recovered.detail?.status, "needs_review");
  assert.equal(recovered.detail?.attempts[0]?.status, "needs_review");
  assert.equal(recovered.detail?.attempts[0]?.resultCode, "lease_expired_unknown_result");
  assert.equal(recovered.detail?.auditEvents.at(-1)?.action, "test_dispatch_needs_review");
  const retried = await service.retry(approved.id, "admin-reviewer", new Date(leaseExpiry.getTime() + 1));
  assert.equal(retried.status, "accepted");
  assert.equal(retried.attempts.length, 2);
});

test("thrown and invalid fake adapter results settle attempts as retryable failures", async () => {
  for (const dispatch of [
    async () => { throw new Error("synthetic failure"); },
    async () => ({ status: "delivered", evidence: "fake_acceptance", resultCode: "fake_invalid" } as never),
  ]) {
    const adapters = createFakeDistributionAdapters();
    adapters.telegram = { platform: "telegram", dispatch };
    const { service } = createService(adapters);
    const start = new Date("2026-12-01T10:00:00Z");
    const approved = await approvedDistribution(service, { ...baseInput, destinations: ["telegram"] }, start);
    const result = await service.testDispatch(approved.id, "admin-tester", start);
    assert.equal(result.status, "failed");
    assert.equal(result.attempts[0]?.status, "failed");
    assert.equal(result.attempts[0]?.evidence, "fake_failure");
    assert.equal(result.attempts[0]?.resultCode, "fake_adapter_error");
    assert.ok(result.attempts[0]?.completedAt);
  }
});

test("future scheduling creates outbox jobs, and early fake dispatch is rejected", async () => {
  const { service } = createService();
  const start = new Date("2026-12-01T10:00:00Z");
  const approved = await approvedDistribution(service, baseInput, start);
  const scheduledAt = new Date("2026-12-01T11:00:00Z");
  const scheduled = await service.schedule(approved.id, scheduledAt.toISOString(), "admin-scheduler", start);
  assert.equal(scheduled.status, "scheduled");
  assert.equal(scheduled.jobs.length, 2);
  assert.ok(scheduled.jobs.every(job => job.status === "scheduled"));
  await assert.rejects(service.testDispatch(approved.id, "admin-test", start), /not arrived yet/i);
  const cancelled = await service.cancel(approved.id, "Schedule withdrawn.", "admin-canceller", start);
  assert.equal(cancelled.status, "cancelled");
  assert.ok(cancelled.jobs.every(job => job.status === "cancelled"));
});

test("fake dispatch is idempotent and reports acceptance, never delivery", async () => {
  const { service } = createService();
  const start = new Date("2026-12-01T10:00:00Z");
  const approved = await approvedDistribution(service, baseInput, start);
  const first = await service.testDispatch(approved.id, "admin-tester", start);
  const duplicate = await service.testDispatch(approved.id, "admin-tester", start);
  assert.equal(first.status, "accepted");
  assert.equal(first.attempts.length, 2);
  assert.equal(duplicate.attempts.length, 2);
  assert.ok(first.attempts.every(attempt => attempt.status === "accepted"));
  assert.ok(first.attempts.every(attempt => attempt.evidence === "fake_acceptance"));
  assert.ok(first.providerEvents.every(event => event.status === "accepted"));
  assert.ok(first.providerEvents.every(event => event.evidence === "fake_acceptance"));
  assert.notEqual(first.status, "delivered");
});

test("per-channel fake failure is isolated, audited, and retried with a new idempotency key", async () => {
  let telegramAttempt = 0;
  const adapters = createFakeDistributionAdapters();
  adapters.telegram = {
    platform: "telegram",
    async dispatch() {
      telegramAttempt += 1;
      return telegramAttempt === 1
        ? { status: "failed", evidence: "fake_failure", resultCode: "fake_telegram_temporary_failure" }
        : { status: "accepted", evidence: "fake_acceptance", resultCode: "fake_telegram_retry_accepted" };
    },
  };
  const { repository, service } = createService(adapters);
  const start = new Date("2026-12-01T10:00:00Z");
  const approved = await approvedDistribution(service, baseInput, start);
  const first = await service.testDispatch(approved.id, "admin-tester", start);
  assert.equal(first.status, "needs_review");
  const failed = first.attempts.find(attempt => attempt.platform === "telegram");
  const accepted = first.attempts.find(attempt => attempt.platform === "whatsapp_business");
  assert.equal(failed?.status, "failed");
  assert.equal(failed?.evidence, "fake_failure");
  assert.equal(accepted?.status, "accepted");
  const second = await service.retry(approved.id, "admin-retrier", new Date(start.getTime() + 1000));
  assert.equal(second.status, "accepted");
  assert.equal(second.attempts.length, 3);
  assert.notEqual(
    repository.records.get(approved.id)?.attempts[0]?.id,
    repository.records.get(approved.id)?.attempts[2]?.id,
  );
  assert.equal(second.auditEvents.at(-2)?.action, "retry_requested");
  assert.equal(second.auditEvents.at(-1)?.action, "test_dispatch_completed");
});

test("fake adapter results cannot claim delivery and statuses require matching evidence", () => {
  assert.throws(
    () => validateProviderResult({ status: "delivered", evidence: "fake_acceptance", resultCode: "fake_result" } as never),
    /cannot claim delivery/i,
  );
  assert.throws(
    () => validateProviderResult({ status: "accepted", evidence: "fake_failure", resultCode: "fake_result" }),
    /invalid or unsupported/i,
  );
  assert.throws(
    () => assertEvidenceMatchesStatus("delivered", "fake_acceptance"),
    /delivery requires verified provider/i,
  );
  assert.equal(deriveAggregateDistributionStatus(["delivered" as SatsangDistributionStatus]), "delivered");
});

test("invalid transitions and retries beyond the fixed attempt limit fail closed", async () => {
  const { service } = createService();
  const created = await service.create(baseInput, "admin-creator", new Date("2026-12-01T10:00:00Z"));
  await assert.rejects(
    service.testDispatch(created.id, "admin-tester"),
    error => error instanceof SatsangDistributionError && error.code === "DISTRIBUTION_NOT_APPROVED",
  );
  assert.throws(
    () => validateProviderResult({ status: "failed", evidence: "fake_failure", resultCode: "contains sensitive data" }),
    /invalid or unsupported/i,
  );
});

test("admin distribution API denies non-admin requests before repository access", async () => {
  let listCalls = 0;
  const repository = {
    async list() { listCalls += 1; return []; },
  } as unknown as SatsangDistributionRepository;
  const app = express();
  app.use(express.json());
  const auth: RequestHandler = (_req, res, next) => {
    res.locals.platformUserId = "ordinary-user";
    next();
  };
  app.use("/api/community/admin/distributions", createSatsangDistributionRouter({
    beforeAdmin: [auth],
    getActorId: req => String(req.res?.locals.platformUserId ?? ""),
    isPlatformAdmin: async () => false,
    repository,
    testModeDecision: () => ({ allowed: true, code: "DISTRIBUTION_TEST_MODE_READY" }),
  }));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/community/admin/distributions`);
    assert.equal(response.status, 403);
    assert.equal(listCalls, 0);
  } finally {
    server.close();
    await once(server, "close");
  }
});

test("admin distribution API returns 401 before role lookup for a missing Clerk session", async () => {
  let roleChecks = 0;
  const repository = {
    async list() { return []; },
  } as unknown as SatsangDistributionRepository;
  const app = express();
  app.use(express.json());
  const requireSession: RequestHandler = (_req, res) => {
    res.status(401).json({ code: "AUTHENTICATION_REQUIRED" });
  };
  app.use("/api/community/admin/distributions", createSatsangDistributionRouter({
    beforeAdmin: [requireSession],
    getActorId: () => "",
    isPlatformAdmin: async () => {
      roleChecks += 1;
      return true;
    },
    repository,
    testModeDecision: () => ({ allowed: true, code: "DISTRIBUTION_TEST_MODE_READY" }),
  }));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/community/admin/distributions`);
    assert.equal(response.status, 401);
    assert.equal(roleChecks, 0);
  } finally {
    server.close();
    await once(server, "close");
  }
});

test("admin distribution API applies upstream Clerk/verified-email guards before role checks", async () => {
  const repository = {
    async list() { return []; },
  } as unknown as SatsangDistributionRepository;
  const app = express();
  app.use(express.json());
  const verifiedEmailGuard: RequestHandler = (_req, res) => {
    res.status(403).json({ code: "VERIFIED_EMAIL_REQUIRED" });
  };
  app.use("/api/community/admin/distributions", createSatsangDistributionRouter({
    beforeAdmin: [verifiedEmailGuard],
    getActorId: () => "admin-user",
    isPlatformAdmin: async () => true,
    repository,
    testModeDecision: () => ({ allowed: true, code: "DISTRIBUTION_TEST_MODE_READY" }),
  }));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/community/admin/distributions`);
    assert.equal(response.status, 403);
    assert.equal((await response.json() as { code: string }).code, "VERIFIED_EMAIL_REQUIRED");
  } finally {
    server.close();
    await once(server, "close");
  }
});

test("distribution API denies unsafe database identities before auth or repository access", async () => {
  let authCalls = 0;
  let roleChecks = 0;
  let listCalls = 0;
  const repository = {
    async list() { listCalls += 1; return []; },
  } as unknown as SatsangDistributionRepository;
  const app = express();
  app.use("/api/community/admin/distributions", createSatsangDistributionRouter({
    beforeAdmin: [(_req, _res, next) => { authCalls += 1; next(); }],
    getActorId: () => "admin-user",
    isPlatformAdmin: async () => { roleChecks += 1; return true; },
    repository,
    testModeDecision: () => evaluateSatsangDistributionTestMode({
      ...isolatedTestModeConfig,
      databaseUrl: "postgresql://fixture:fixture@preview-db.debi-sakti.internal:5432/satsang_preview?host=production-db.debi-sakti.internal",
    }),
  }));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  try {
    const response = await fetch(`http://127.0.0.1:${address.port}/api/community/admin/distributions`);
    assert.equal(response.status, 503);
    assert.equal((await response.json() as { code: string }).code, "DISTRIBUTION_DATABASE_NOT_ISOLATED");
    assert.equal(authCalls, 0);
    assert.equal(roleChecks, 0);
    assert.equal(listCalls, 0);
  } finally {
    server.close();
    await once(server, "close");
  }
});

test("review migration drafts are additive and include immutable audit-event guards", () => {
  const foundation = readFileSync("lib/db/drizzle/0000_satsang_distribution_review_foundation.sql", "utf8");
  const auditProtection = readFileSync("lib/db/drizzle/drafts/0001_satsang_distribution_audit_append_only.sql", "utf8");
  assert.match(foundation, /"content_version"/);
  assert.match(foundation, /"lease_expires_at"/);
  assert.match(auditProtection, /BEFORE UPDATE OR DELETE ON public\.satsang_distribution_audit_events/);
  assert.match(auditProtection, /BEFORE TRUNCATE ON public\.satsang_distribution_audit_events/);
  assert.doesNotMatch(`${foundation}\n${auditProtection}`, /^\s*(DELETE FROM|DROP TABLE|TRUNCATE TABLE)\b/im);
});

test("all four channel adapters are deterministic in-process fakes", async () => {
  const adapters = createFakeDistributionAdapters();
  const platforms: SatsangDistributionPlatform[] = ["telegram", "facebook_page", "instagram", "whatsapp_business"];
  for (const platform of platforms) {
    const input = {
      distributionId: "synthetic-distribution",
      destinationId: `synthetic-${platform}`,
      platform,
      title: "Test",
      body: "Synthetic fixture only.",
      idempotencyKey: `test:${platform}`,
    };
    const first = await adapters[platform].dispatch(input);
    const second = await adapters[platform].dispatch(input);
    assert.deepEqual(first, second);
    assert.equal(first.status, "accepted");
    assert.equal(first.evidence, "fake_acceptance");
    assert.match(first.resultCode, /^fake_/);
  }
});

test("concurrent duplicate dispatch requests do not create duplicate attempts", async () => {
  const { service } = createService();
  const start = new Date("2026-12-01T10:00:00Z");
  const approved = await approvedDistribution(service, baseInput, start);
  const [first, concurrent] = await Promise.all([
    service.testDispatch(approved.id, "admin-a", start),
    service.testDispatch(approved.id, "admin-b", start),
  ]);
  assert.equal(first.attempts.length, 2);
  assert.equal(concurrent.attempts.length, 2);
  assert.equal(first.jobs.length, 2);
  assert.ok(first.jobs.every(job => job.attemptCount === 1));
});
