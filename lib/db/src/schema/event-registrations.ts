import { pgTable, text, timestamp, uuid, uniqueIndex, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const eventRegistrations = pgTable("event_registrations", {
  id: uuid("id").primaryKey(),
  eventKey: text("event_key").notNull(),
  email: text("email").notNull(),
  attendancePreference: text("attendance_preference"),
  submissionTokenHash: text("submission_token_hash").notNull(),
  payloadHash: text("payload_hash").notNull(),
  reference: text("reference").notNull(),
  privacyVersion: text("privacy_version").notNull(),
  consentedAt: timestamp("consented_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex("event_registrations_event_email_unique").on(table.eventKey, table.email),
  uniqueIndex("event_registrations_submission_unique").on(table.submissionTokenHash),
  uniqueIndex("event_registrations_reference_unique").on(table.reference),
  check("event_registrations_event_check", sql`${table.eventKey} = 'debi-sakti-kali-puja-2026'`),
  check("event_registrations_email_check", sql`length(${table.email}) BETWEEN 3 AND 254 AND ${table.email} = lower(trim(${table.email}))`),
  check("event_registrations_preference_check", sql`${table.attendancePreference} IS NULL OR ${table.attendancePreference} IN ('online', 'in-person', 'undecided')`),
]);

export const insertEventRegistrationSchema = createInsertSchema(eventRegistrations);
export type InsertEventRegistration = z.infer<typeof insertEventRegistrationSchema>;
export type EventRegistration = typeof eventRegistrations.$inferSelect;
