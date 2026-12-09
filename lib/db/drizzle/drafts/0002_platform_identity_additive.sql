-- REVIEW DRAFT ONLY. Not journaled, applied, or safe to run until owner review.
-- This creates only new DEBI SAKTI identity/auth tables. It does not rewrite
-- Clerk subjects or alter existing Community, social-link, Puja, address,
-- booking, event, or distribution tables.
BEGIN;
SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';

CREATE TABLE public.platform_identities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ds_id text NOT NULL,
  profile_name text,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deletion_requested_at timestamptz,
  deletion_scheduled_at timestamptz,
  deleted_at timestamptz,
  CONSTRAINT platform_identities_ds_id_format_check CHECK (ds_id ~ '^DS-[A-F0-9]{24}$'),
  CONSTRAINT platform_identities_profile_name_length_check CHECK (profile_name IS NULL OR length(profile_name) <= 80),
  CONSTRAINT platform_identities_status_check
    CHECK (status IN ('active', 'deactivated', 'pending_deletion', 'deleted')),
  CONSTRAINT platform_identities_deletion_window_check
    CHECK (
      (status = 'pending_deletion' AND deletion_requested_at IS NOT NULL AND deletion_scheduled_at IS NOT NULL)
      OR (status != 'pending_deletion' AND deletion_scheduled_at IS NULL)
    )
);
CREATE UNIQUE INDEX platform_identities_ds_id_unique ON public.platform_identities (ds_id);
CREATE INDEX platform_identities_status_created_idx ON public.platform_identities (status, created_at);

CREATE FUNCTION public.reject_platform_identity_ds_id_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.ds_id IS DISTINCT FROM OLD.ds_id THEN
    RAISE EXCEPTION 'platform identity dsId is permanent';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER platform_identities_ds_id_immutable
  BEFORE UPDATE OF ds_id ON public.platform_identities
  FOR EACH ROW EXECUTE FUNCTION public.reject_platform_identity_ds_id_change();

CREATE TABLE public.platform_auth_credentials (
  identity_id uuid PRIMARY KEY REFERENCES public.platform_identities(id) ON DELETE RESTRICT,
  username text NOT NULL,
  username_key text NOT NULL,
  password_hash text NOT NULL,
  password_changed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT platform_auth_credentials_username_check CHECK (length(username) BETWEEN 3 AND 30),
  CONSTRAINT platform_auth_credentials_username_key_check CHECK (username_key = lower(username_key))
);
CREATE UNIQUE INDEX platform_auth_credentials_username_key_unique
  ON public.platform_auth_credentials (username_key);

CREATE TABLE public.platform_auth_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identity_id uuid NOT NULL REFERENCES public.platform_identities(id) ON DELETE RESTRICT,
  provider text NOT NULL,
  provider_subject text NOT NULL,
  linked_at timestamptz NOT NULL DEFAULT now(),
  unlinked_at timestamptz,
  CONSTRAINT platform_auth_accounts_provider_check CHECK (length(provider) BETWEEN 1 AND 40),
  CONSTRAINT platform_auth_accounts_subject_check CHECK (length(provider_subject) BETWEEN 1 AND 255)
);
CREATE UNIQUE INDEX platform_auth_accounts_provider_subject_unique
  ON public.platform_auth_accounts (provider, provider_subject);
CREATE UNIQUE INDEX platform_auth_accounts_identity_provider_unique
  ON public.platform_auth_accounts (identity_id, provider);
CREATE INDEX platform_auth_accounts_identity_idx ON public.platform_auth_accounts (identity_id);

CREATE TABLE public.platform_auth_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identity_id uuid NOT NULL REFERENCES public.platform_identities(id) ON DELETE CASCADE,
  token_hash text NOT NULL,
  device_label text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);
CREATE UNIQUE INDEX platform_auth_sessions_token_hash_unique ON public.platform_auth_sessions (token_hash);
CREATE INDEX platform_auth_sessions_identity_active_idx
  ON public.platform_auth_sessions (identity_id, revoked_at, expires_at);
CREATE INDEX platform_auth_sessions_expiry_idx ON public.platform_auth_sessions (expires_at);

CREATE TABLE public.platform_recovery_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identity_id uuid NOT NULL REFERENCES public.platform_identities(id) ON DELETE CASCADE,
  contact_type text NOT NULL,
  encrypted_value text NOT NULL,
  lookup_hash text NOT NULL,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT platform_recovery_contacts_type_check CHECK (contact_type IN ('email', 'mobile'))
);
CREATE UNIQUE INDEX platform_recovery_contacts_type_lookup_unique
  ON public.platform_recovery_contacts (contact_type, lookup_hash);
CREATE INDEX platform_recovery_contacts_identity_idx ON public.platform_recovery_contacts (identity_id);

CREATE TABLE public.platform_auth_failures (
  identifier_hash text PRIMARY KEY,
  failure_count integer NOT NULL DEFAULT 0,
  first_failed_at timestamptz NOT NULL DEFAULT now(),
  last_failed_at timestamptz NOT NULL DEFAULT now(),
  blocked_until timestamptz,
  CONSTRAINT platform_auth_failures_count_check CHECK (failure_count >= 0)
);
CREATE INDEX platform_auth_failures_blocked_until_idx ON public.platform_auth_failures (blocked_until);

CREATE TABLE public.platform_account_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identity_id uuid NOT NULL REFERENCES public.platform_identities(id) ON DELETE RESTRICT,
  requested_at timestamptz NOT NULL DEFAULT now(),
  scheduled_at timestamptz NOT NULL,
  cancelled_at timestamptz,
  completed_at timestamptz,
  CONSTRAINT platform_account_deletion_requests_window_check
    CHECK (scheduled_at >= requested_at + interval '30 days'),
  CONSTRAINT platform_account_deletion_requests_terminal_check
    CHECK (NOT (cancelled_at IS NOT NULL AND completed_at IS NOT NULL))
);
CREATE INDEX platform_account_deletion_requests_pending_idx
  ON public.platform_account_deletion_requests (scheduled_at, completed_at);
CREATE INDEX platform_account_deletion_requests_identity_idx
  ON public.platform_account_deletion_requests (identity_id, requested_at);

CREATE TABLE public.platform_account_audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identity_id uuid REFERENCES public.platform_identities(id) ON DELETE RESTRICT,
  event_type text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT platform_account_audit_events_type_check CHECK (length(event_type) BETWEEN 1 AND 80)
);
CREATE INDEX platform_account_audit_events_identity_created_idx
  ON public.platform_account_audit_events (identity_id, created_at);

CREATE FUNCTION public.reject_platform_account_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'platform account audit events are append-only';
END;
$$;
CREATE TRIGGER platform_account_audit_events_no_update_delete
  BEFORE UPDATE OR DELETE ON public.platform_account_audit_events
  FOR EACH ROW EXECUTE FUNCTION public.reject_platform_account_audit_mutation();
CREATE TRIGGER platform_account_audit_events_no_truncate
  BEFORE TRUNCATE ON public.platform_account_audit_events
  FOR EACH STATEMENT EXECUTE FUNCTION public.reject_platform_account_audit_mutation();

COMMIT;
