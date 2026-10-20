-- Additive development migration. No existing tables/data are modified.
-- Deliberately no IF NOT EXISTS: an unexpected existing table must stop review.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';
CREATE TABLE public.event_registrations (
  id uuid PRIMARY KEY,
  event_key text NOT NULL,
  email text NOT NULL,
  attendance_preference text,
  submission_token_hash text NOT NULL,
  payload_hash text NOT NULL,
  reference text NOT NULL,
  privacy_version text NOT NULL,
  consented_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT event_registrations_event_check CHECK (event_key = 'debi-sakti-kali-puja-2026'),
  CONSTRAINT event_registrations_email_check CHECK (length(email) BETWEEN 3 AND 254 AND email = lower(trim(email))),
  CONSTRAINT event_registrations_preference_check CHECK (attendance_preference IS NULL OR attendance_preference IN ('online', 'in-person', 'undecided'))
);
CREATE UNIQUE INDEX event_registrations_event_email_unique ON public.event_registrations(event_key, email);
CREATE UNIQUE INDEX event_registrations_submission_unique ON public.event_registrations(submission_token_hash);
CREATE UNIQUE INDEX event_registrations_reference_unique ON public.event_registrations(reference);
COMMIT;
