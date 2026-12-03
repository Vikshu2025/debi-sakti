import type {
  SatsangDistribution,
  SatsangDistributionDetail,
  SatsangDistributionInput,
  SatsangDistributionPlatform,
  SatsangDistributionStatus,
  SatsangDistributionUpdate,
} from "@workspace/api-zod";
import {
  assertEvidenceMatchesStatus,
  createFakeDistributionAdapters,
  SatsangDistributionError,
  validateFutureSchedule,
  validateProviderResult,
  type DistributionProviderAdapter,
  type FakeProviderResult,
} from "./satsang-distribution-domain";

export type DistributionDispatchTicket = {
  distributionId: string;
  destinationId: string;
  attemptId: string;
  attemptNumber: number;
  platform: SatsangDistributionPlatform;
  title: string;
  body: string;
  idempotencyKey: string;
};

export interface SatsangDistributionRepository {
  list(): Promise<SatsangDistribution[]>;
  get(distributionId: string): Promise<SatsangDistributionDetail | null>;
  createDraft(input: SatsangDistributionInput, actorId: string, now: Date): Promise<SatsangDistributionDetail>;
  updateDraft(
    distributionId: string,
    input: SatsangDistributionUpdate,
    actorId: string,
    now: Date,
  ): Promise<SatsangDistributionDetail | null>;
  submitForApproval(distributionId: string, actorId: string, now: Date): Promise<SatsangDistributionDetail | null>;
  decide(
    distributionId: string,
    decision: "approved" | "rejected",
    reason: string,
    actorId: string,
    now: Date,
  ): Promise<SatsangDistributionDetail | null>;
  schedule(
    distributionId: string,
    scheduledAt: Date,
    actorId: string,
    now: Date,
  ): Promise<SatsangDistributionDetail | null>;
  cancel(
    distributionId: string,
    reason: string,
    actorId: string,
    now: Date,
  ): Promise<SatsangDistributionDetail | null>;
  claimDispatch(
    distributionId: string,
    actorId: string,
    now: Date,
    retry: boolean,
  ): Promise<{ detail: SatsangDistributionDetail | null; tickets: DistributionDispatchTicket[] }>;
  completeAttempt(
    ticket: DistributionDispatchTicket,
    result: FakeProviderResult,
    actorId: string,
    now: Date,
  ): Promise<SatsangDistributionDetail | null>;
}

const emailPattern = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const phonePattern = /(?:\+?\d[\d\s().-]{7,}\d)/;

export function validateDistributionInput(input: SatsangDistributionInput): SatsangDistributionInput {
  const title = input.title.trim();
  const body = input.body.trim();
  const destinations = [...new Set(input.destinations)];
  if (!title || title.length > 120 || !body || body.length > 1200) {
    throw new SatsangDistributionError(
      "Add a title and content within the allowed lengths.",
      400,
      "INVALID_DISTRIBUTION_CONTENT",
    );
  }
  if (emailPattern.test(title) || emailPattern.test(body) || phonePattern.test(title) || phonePattern.test(body)) {
    throw new SatsangDistributionError(
      "Remove direct email addresses and phone numbers from the post draft.",
      400,
      "CONTACT_DETAILS_NOT_ALLOWED",
    );
  }
  if (
    destinations.length < 1
    || destinations.length > 4
    || destinations.length !== input.destinations.length
    || destinations.some(destination => ![
      "telegram",
      "facebook_page",
      "instagram",
      "whatsapp_business",
    ].includes(destination))
  ) {
    throw new SatsangDistributionError(
      "Choose one or more unique supported destinations.",
      400,
      "INVALID_DISTRIBUTION_DESTINATIONS",
    );
  }
  return { title, body, destinations };
}

function requiredDetail(detail: SatsangDistributionDetail | null) {
  if (!detail) throw new SatsangDistributionError("Distribution not found.", 404, "DISTRIBUTION_NOT_FOUND");
  return detail;
}

export class SatsangDistributionService {
  constructor(
    private readonly repository: SatsangDistributionRepository,
    private readonly adapters: Record<SatsangDistributionPlatform, DistributionProviderAdapter> =
      createFakeDistributionAdapters(),
  ) {}

  list() {
    return this.repository.list();
  }

  async get(distributionId: string) {
    return requiredDetail(await this.repository.get(distributionId));
  }

  async create(input: SatsangDistributionInput, actorId: string, now = new Date()) {
    return this.repository.createDraft(validateDistributionInput(input), actorId, now);
  }

  async update(
    distributionId: string,
    input: SatsangDistributionUpdate,
    actorId: string,
    now = new Date(),
  ) {
    return requiredDetail(await this.repository.updateDraft(
      distributionId,
      validateDistributionInput(input),
      actorId,
      now,
    ));
  }

  async submit(distributionId: string, actorId: string, now = new Date()) {
    return requiredDetail(await this.repository.submitForApproval(distributionId, actorId, now));
  }

  async review(
    distributionId: string,
    decision: "approved" | "rejected",
    reason: string,
    actorId: string,
    now = new Date(),
  ) {
    if (reason.trim().length < 3 || reason.trim().length > 500) {
      throw new SatsangDistributionError("Add a decision reason between 3 and 500 characters.", 400, "INVALID_DECISION_REASON");
    }
    return requiredDetail(await this.repository.decide(distributionId, decision, reason.trim(), actorId, now));
  }

  async schedule(distributionId: string, scheduledAt: string, actorId: string, now = new Date()) {
    const date = validateFutureSchedule(scheduledAt, now);
    return requiredDetail(await this.repository.schedule(distributionId, date, actorId, now));
  }

  async cancel(distributionId: string, reason: string, actorId: string, now = new Date()) {
    if (reason.trim().length < 3 || reason.trim().length > 500) {
      throw new SatsangDistributionError("Add a cancellation reason between 3 and 500 characters.", 400, "INVALID_CANCELLATION_REASON");
    }
    return requiredDetail(await this.repository.cancel(distributionId, reason.trim(), actorId, now));
  }

  async testDispatch(distributionId: string, actorId: string, now = new Date()) {
    return this.dispatch(distributionId, actorId, now, false);
  }

  async retry(distributionId: string, actorId: string, now = new Date()) {
    return this.dispatch(distributionId, actorId, now, true);
  }

  private async dispatch(
    distributionId: string,
    actorId: string,
    now: Date,
    retry: boolean,
  ) {
    const claim = await this.repository.claimDispatch(distributionId, actorId, now, retry);
    const current = requiredDetail(claim.detail);
    if (!claim.tickets.length) return current;

    for (const ticket of claim.tickets) {
      let result: FakeProviderResult;
      try {
        result = validateProviderResult(await this.adapters[ticket.platform].dispatch({
          distributionId: ticket.distributionId,
          destinationId: ticket.destinationId,
          platform: ticket.platform,
          title: ticket.title,
          body: ticket.body,
          idempotencyKey: ticket.idempotencyKey,
        }));
        assertEvidenceMatchesStatus(result.status as SatsangDistributionStatus, result.evidence);
      } catch (error) {
        // Never persist or return provider exceptions, request content, or credentials.
        // Invalid, unsupported, and thrown fake-adapter results are settled to a
        // bounded retryable failure rather than leaving an attempt in "sending".
        result = {
          status: "failed",
          evidence: "fake_failure",
          resultCode: "fake_adapter_error",
        };
      }
      await this.repository.completeAttempt(ticket, result, actorId, now);
    }
    return requiredDetail(await this.repository.get(distributionId));
  }
}

export function createSatsangDistributionService(
  repository: SatsangDistributionRepository,
  adapters?: Record<SatsangDistributionPlatform, DistributionProviderAdapter>,
) {
  return new SatsangDistributionService(repository, adapters);
}
