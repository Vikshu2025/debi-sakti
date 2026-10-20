import { createHash, randomBytes, randomUUID } from "node:crypto";
import { SubmitEventRegistrationBody } from "@workspace/api-zod";

export const EVENT_KEY = "debi-sakti-kali-puja-2026";
export const PRIVACY_VERSION = "development-test-2026-10-20";
export const REGISTRATION_UNAVAILABLE = "Registration is unavailable. No confirmation has been issued. Please try again later.";
export const RECEIVED_MESSAGE = "Request received without a new confirmation. If this contact was already registered, no additional record was created. This form cannot retrieve an earlier reference.";
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export type RegistrationRow = {
  id: string; eventKey: string; email: string; attendancePreference: string | null;
  submissionTokenHash: string; payloadHash: string; reference: string; privacyVersion: string;
};
export interface RegistrationStore {
  ready(): Promise<void>;
  // Must resolve only after commit/autocommit acknowledgement.
  insertOrReplay(row: RegistrationRow): Promise<
    { kind: "persisted"; reference: string } | { kind: "duplicate" } | { kind: "conflict" }
  >;
}

export function validateRegistration(body: unknown) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const raw = body as Record<string, unknown>;
  // Normalize before validating. No strings coerced to booleans, no unknown keys.
  const parsed = SubmitEventRegistrationBody.strict().safeParse({
    ...raw, email: typeof raw.email === "string" ? raw.email.trim().toLowerCase() : raw.email,
  });
  return parsed.success ? parsed.data : null;
}

export async function persistRegistration(store: RegistrationStore, input: NonNullable<ReturnType<typeof validateRegistration>>) {
  const row: RegistrationRow = {
    id: randomUUID(), eventKey: EVENT_KEY, email: input.email,
    attendancePreference: input.attendancePreference ?? null,
    submissionTokenHash: sha256(input.submissionToken),
    payloadHash: sha256(JSON.stringify([input.email, input.attendancePreference ?? null, PRIVACY_VERSION])),
    reference: `DS26-${randomBytes(24).toString("base64url")}`,
    privacyVersion: PRIVACY_VERSION,
  };
  return store.insertOrReplay(row);
}

// Bounded, short-lived development limiter. No IP/contact data is persisted.
// No forwarded IP headers are trusted. Production is blocked by the router.
export class RegistrationLimiter {
  private buckets = new Map<string, { count: number; expires: number }>();
  private salt = randomBytes(32).toString("hex");
  constructor(private now: () => number = Date.now) {}
  allow(identity: string, limit: number, windowMs: number) {
    const time = this.now();
    for (const [key, entry] of this.buckets) if (entry.expires <= time) this.buckets.delete(key);
    const key = sha256(this.salt + identity);
    const entry = this.buckets.get(key);
    if (entry) {
      if (entry.count >= limit) return false;
      entry.count++;
      return true;
    }
    if (this.buckets.size >= 10000) return false;
    this.buckets.set(key, { count: 1, expires: time + windowMs });
    return true;
  }
}
