-- Optional Profile address storage only. No existing user or service rows are read or changed.
-- Additive development migration; production schema changes require Publish and separate approval.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';
CREATE TABLE public.profile_saved_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  ciphertext bytea NOT NULL,
  nonce bytea NOT NULL,
  auth_tag bytea NOT NULL,
  key_version text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profile_saved_addresses_nonce_length CHECK (octet_length(nonce) = 12),
  CONSTRAINT profile_saved_addresses_tag_length CHECK (octet_length(auth_tag) = 16)
);
CREATE INDEX profile_saved_addresses_owner_updated_idx
  ON public.profile_saved_addresses(user_id, updated_at);
COMMIT;
