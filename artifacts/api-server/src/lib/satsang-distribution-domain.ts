import { createHash } from "node:crypto";
import type {
  SatsangDistributionDetail,
  SatsangDistributionPlatform,
  SatsangDistributionStatus,
} from "@workspace/api-zod";

export const SATSANG_DISTRIBUTION_MAX_ATTEMPTS = 3;

export type DistributionEvidence =
  | "none"
  | "fake_acceptance"
  | "fake_failure"
  | "provider_acceptance"
  | "provider_delivery"
  | "provider_failure";

export type FakeProviderResult = {
  status: "accepted" | "failed";
  evidence: "fake_acceptance" | "fake_failure";
  resultCode: string;
};

export type DistributionProviderInput = {
  distributionId: string;
  destinationId: string;
  platform: SatsangDistributionPlatform;
  title: string;
  body: string;
  idempotencyKey: string;
};

export interface DistributionProviderAdapter {
  readonly platform: SatsangDistributionPlatform;
  dispatch(input: DistributionProviderInput): Promise<FakeProviderResult>;
}

export class SatsangDistributionError extends Error {
  constructor(
    message: string,
    readonly statusCode: 400 | 404 | 409 | 503,
    readonly code: string,
  ) {
    super(message);
    this.name = "SatsangDistributionError";
  }
}

export function hashDistributionContent(title: string, body: string) {
  return createHash("sha256").update(`${title}\u0000${body}`).digest("hex");
}

export function assertIndependentDistributionApprover(creatorId: string, approverId: string) {
  if (creatorId === approverId) {
    throw new SatsangDistributionError(
      "The creator cannot approve or reject their own distribution.",
      409,
      "INDEPENDENT_APPROVAL_REQUIRED",
    );
  }
}

const resultCodePattern = /^[a-z0-9_-]{1,80}$/;

export function validateProviderResult(result: FakeProviderResult) {
  if ((result as unknown as { status: string }).status === "delivered") {
    throw new SatsangDistributionError(
      "A fake adapter cannot claim delivery.",
      409,
      "FAKE_DELIVERY_NOT_SUPPORTED",
    );
  }
  if (
    (result.status !== "accepted" && result.status !== "failed")
    || (result.evidence !== "fake_acceptance" && result.evidence !== "fake_failure")
    || !resultCodePattern.test(result.resultCode)
    || (result.status === "accepted" && result.evidence !== "fake_acceptance")
    || (result.status === "failed" && result.evidence !== "fake_failure")
  ) {
    throw new SatsangDistributionError(
      "The fake adapter returned an invalid or unsupported result.",
      503,
      "INVALID_FAKE_PROVIDER_RESULT",
    );
  }
  return result;
}

export function deriveAggregateDistributionStatus(
  statuses: SatsangDistributionStatus[],
): SatsangDistributionStatus {
  if (!statuses.length) return "needs_review";
  if (statuses.every(status => status === "cancelled")) return "cancelled";
  if (statuses.every(status => status === "delivered")) return "delivered";
  if (statuses.some(status => status === "sending")) return "sending";
  if (statuses.some(status => status === "needs_review")) return "needs_review";
  if (statuses.every(status => status === "accepted" || status === "delivered")) return "accepted";
  if (statuses.every(status => status === "failed")) return "failed";
  if (statuses.some(status => status === "accepted" || status === "failed" || status === "delivered")) {
    return "needs_review";
  }
  if (statuses.some(status => status === "scheduled")) return "scheduled";
  if (statuses.some(status => status === "queued")) return "queued";
  if (statuses.every(status => status === "approved")) return "approved";
  if (statuses.every(status => status === "rejected")) return "rejected";
  if (statuses.every(status => status === "pending_approval")) return "pending_approval";
  return "draft";
}

export function assertEvidenceMatchesStatus(
  status: SatsangDistributionStatus,
  evidence: DistributionEvidence,
) {
  if (status === "delivered" && evidence !== "provider_delivery") {
    throw new SatsangDistributionError(
      "Delivery requires verified provider delivery evidence.",
      409,
      "DELIVERY_EVIDENCE_REQUIRED",
    );
  }
  if (evidence === "fake_acceptance" && status !== "accepted") {
    throw new SatsangDistributionError(
      "Fake acceptance may only record API-style acceptance.",
      409,
      "FAKE_EVIDENCE_STATUS_MISMATCH",
    );
  }
  if (evidence === "fake_failure" && status !== "failed") {
    throw new SatsangDistributionError(
      "Fake failure may only record a failed test attempt.",
      409,
      "FAKE_EVIDENCE_STATUS_MISMATCH",
    );
  }
  if (evidence === "provider_acceptance" && status !== "accepted") {
    throw new SatsangDistributionError(
      "Provider acceptance evidence may only record acceptance.",
      409,
      "PROVIDER_EVIDENCE_STATUS_MISMATCH",
    );
  }
  if (evidence === "provider_delivery" && status !== "delivered") {
    throw new SatsangDistributionError(
      "Provider delivery evidence must be recorded as delivered.",
      409,
      "PROVIDER_EVIDENCE_STATUS_MISMATCH",
    );
  }
  if (evidence === "provider_failure" && status !== "failed") {
    throw new SatsangDistributionError(
      "Provider failure evidence may only record a failed state.",
      409,
      "PROVIDER_EVIDENCE_STATUS_MISMATCH",
    );
  }
}

function fakeResultCode(platform: SatsangDistributionPlatform, idempotencyKey: string) {
  const digest = createHash("sha256").update(`${platform}:${idempotencyKey}`).digest("hex").slice(0, 16);
  return `fake_${platform}_${digest}`;
}

/**
 * A deterministic in-process adapter. It has no fetch, SDK, credential,
 * webhook, or external side-effect path. Tests may inject a fixed failure.
 */
export function createFakeDistributionAdapters(
  forcedResults: Partial<Record<SatsangDistributionPlatform, FakeProviderResult>> = {},
): Record<SatsangDistributionPlatform, DistributionProviderAdapter> {
  const platforms: SatsangDistributionPlatform[] = [
    "telegram",
    "facebook_page",
    "instagram",
    "whatsapp_business",
  ];
  return Object.fromEntries(platforms.map(platform => [platform, {
    platform,
    async dispatch(input: DistributionProviderInput) {
      if (input.platform !== platform) {
        throw new SatsangDistributionError("The destination adapter did not match.", 409, "ADAPTER_PLATFORM_MISMATCH");
      }
      const forced = forcedResults[platform];
      if (forced) return validateProviderResult(forced);
      return {
        status: "accepted" as const,
        evidence: "fake_acceptance" as const,
        resultCode: fakeResultCode(platform, input.idempotencyKey),
      };
    },
  }])) as Record<SatsangDistributionPlatform, DistributionProviderAdapter>;
}

export function assertDistributionCanCancel(status: SatsangDistributionStatus) {
  if (!["draft", "pending_approval", "approved", "rejected", "scheduled", "queued"].includes(status)) {
    throw new SatsangDistributionError(
      "A distribution cannot be cancelled after dispatch has started.",
      409,
      "DISTRIBUTION_NOT_CANCELLABLE",
    );
  }
}

export function assertDistributionCanDispatch(
  distribution: Pick<SatsangDistributionDetail, "status" | "scheduledAt">,
  now: Date,
) {
  if (distribution.status === "accepted") return "already-accepted" as const;
  if (distribution.status === "sending") return "already-sending" as const;
  if (!["approved", "scheduled", "failed", "needs_review"].includes(distribution.status)) {
    throw new SatsangDistributionError(
      "Only an approved distribution can be test-dispatched.",
      409,
      "DISTRIBUTION_NOT_APPROVED",
    );
  }
  if (distribution.status === "scheduled" && distribution.scheduledAt) {
    const dueAt = distribution.scheduledAt.getTime();
    if (!Number.isFinite(dueAt) || dueAt > now.getTime()) {
      throw new SatsangDistributionError(
        "The scheduled time has not arrived yet.",
        409,
        "DISTRIBUTION_NOT_DUE",
      );
    }
  }
  return "dispatch" as const;
}

export function validateFutureSchedule(value: string, now: Date) {
  const scheduledTime = Date.parse(value);
  if (!Number.isFinite(scheduledTime) || scheduledTime <= now.getTime()) {
    throw new SatsangDistributionError(
      "Choose a valid future date and time.",
      400,
      "INVALID_SCHEDULE_TIME",
    );
  }
  return new Date(scheduledTime);
}
