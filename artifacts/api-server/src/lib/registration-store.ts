import { and, eq } from "drizzle-orm";
import type { RegistrationRow, RegistrationStore } from "./registration-service";

// Import lazily: absence of credentials/table must fail closed, not crash health.
export const registrationStore: RegistrationStore = {
  async ready() {
    const { db, eventRegistrations } = await import("@workspace/db");
    await db.select({ id: eventRegistrations.id }).from(eventRegistrations).limit(0);
  },
  async insertOrReplay(row: RegistrationRow) {
    const { db, eventRegistrations } = await import("@workspace/db");
    // One autocommitted INSERT. Uniqueness handles concurrent requests atomically.
    const inserted = await db.insert(eventRegistrations).values(row)
      .onConflictDoNothing().returning({ reference: eventRegistrations.reference });
    if (inserted[0]) return { kind: "persisted", reference: inserted[0].reference };
    // Only the hashed private submission token may retrieve an earlier receipt.
    // Email alone never retrieves another registration/reference.
    const [existing] = await db.select({
      reference: eventRegistrations.reference, payloadHash: eventRegistrations.payloadHash,
    }).from(eventRegistrations).where(and(
      eq(eventRegistrations.eventKey, row.eventKey),
      eq(eventRegistrations.submissionTokenHash, row.submissionTokenHash),
    )).limit(1);
    if (!existing) return { kind: "duplicate" };
    if (existing.payloadHash !== row.payloadHash) return { kind: "conflict" };
    return { kind: "persisted", reference: existing.reference };
  },
};
