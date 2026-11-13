-- Provider-neutral DEBI SAKTI person/entity identity foundation.
-- Additive only: does not inspect, update, or rewrite any legacy owner fields.
-- Do not apply to production manually. Review/apply through the approved
-- development database workflow after confirming the exact target.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';

CREATE TABLE public.platform_identities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ds_number bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  identity_type text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  CONSTRAINT platform_identities_type_check CHECK (identity_type IN ('person', 'entity')),
  CONSTRAINT platform_identities_status_check CHECK (status IN ('active', 'closed')),
  CONSTRAINT platform_identities_lifecycle_check CHECK (
    (status = 'active' AND closed_at IS NULL)
    OR (status = 'closed' AND closed_at IS NOT NULL)
  )
);
CREATE UNIQUE INDEX platform_identities_ds_number_unique
  ON public.platform_identities(ds_number);
CREATE UNIQUE INDEX platform_identities_id_type_unique
  ON public.platform_identities(id, identity_type);
CREATE INDEX platform_identities_type_status_idx
  ON public.platform_identities(identity_type, status);

CREATE TABLE public.platform_person_profiles (
  identity_id uuid PRIMARY KEY,
  identity_type text NOT NULL DEFAULT 'person',
  profile_name text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT platform_person_profiles_identity_type_fk
    FOREIGN KEY (identity_id, identity_type)
    REFERENCES public.platform_identities(id, identity_type) ON DELETE RESTRICT,
  CONSTRAINT platform_person_profiles_identity_type_check CHECK (identity_type = 'person'),
  CONSTRAINT platform_person_profiles_name_length_check CHECK (
    profile_name IS NULL OR length(btrim(profile_name)) BETWEEN 1 AND 80
  )
);
CREATE INDEX platform_person_profiles_name_idx
  ON public.platform_person_profiles(profile_name);

CREATE TABLE public.platform_provider_subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_identity_id uuid NOT NULL REFERENCES public.platform_person_profiles(identity_id) ON DELETE RESTRICT,
  provider text NOT NULL,
  provider_subject text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  linked_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  CONSTRAINT platform_provider_subject_provider_check CHECK (length(btrim(provider)) BETWEEN 1 AND 40),
  CONSTRAINT platform_provider_subject_subject_check CHECK (length(btrim(provider_subject)) BETWEEN 1 AND 255),
  CONSTRAINT platform_provider_subject_status_check CHECK (status IN ('active', 'revoked')),
  CONSTRAINT platform_provider_subject_lifecycle_check CHECK (
    (status = 'active' AND revoked_at IS NULL)
    OR (status = 'revoked' AND revoked_at IS NOT NULL)
  )
);
CREATE UNIQUE INDEX platform_provider_subject_provider_subject_unique
  ON public.platform_provider_subjects(provider, provider_subject);
CREATE INDEX platform_provider_subject_person_status_idx
  ON public.platform_provider_subjects(person_identity_id, status);

CREATE TABLE public.platform_verified_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_identity_id uuid NOT NULL REFERENCES public.platform_person_profiles(identity_id) ON DELETE RESTRICT,
  contact_type text NOT NULL,
  verification_status text NOT NULL DEFAULT 'pending',
  provider text NOT NULL,
  provider_contact_ref text,
  value_ciphertext bytea NOT NULL,
  value_nonce bytea NOT NULL,
  value_auth_tag bytea NOT NULL,
  lookup_hash bytea NOT NULL,
  key_version text NOT NULL,
  verified_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT platform_verified_contacts_type_check CHECK (contact_type IN ('email', 'mobile')),
  CONSTRAINT platform_verified_contacts_status_check CHECK (verification_status IN ('pending', 'verified', 'revoked')),
  CONSTRAINT platform_verified_contacts_verified_at_check CHECK (
    (verification_status = 'verified' AND verified_at IS NOT NULL)
    OR (verification_status <> 'verified' AND verified_at IS NULL)
  ),
  CONSTRAINT platform_verified_contacts_revoked_at_check CHECK (
    (verification_status = 'revoked' AND revoked_at IS NOT NULL)
    OR (verification_status <> 'revoked' AND revoked_at IS NULL)
  ),
  CONSTRAINT platform_verified_contacts_nonce_length_check CHECK (octet_length(value_nonce) = 12),
  CONSTRAINT platform_verified_contacts_tag_length_check CHECK (octet_length(value_auth_tag) = 16),
  CONSTRAINT platform_verified_contacts_lookup_hash_length_check CHECK (octet_length(lookup_hash) = 32)
);
CREATE INDEX platform_verified_contacts_owner_status_idx
  ON public.platform_verified_contacts(person_identity_id, verification_status);
CREATE UNIQUE INDEX platform_verified_contacts_verified_lookup_unique
  ON public.platform_verified_contacts(contact_type, lookup_hash)
  WHERE verification_status = 'verified' AND revoked_at IS NULL;

CREATE TABLE public.platform_entity_profiles (
  identity_id uuid PRIMARY KEY,
  identity_type text NOT NULL DEFAULT 'entity',
  entity_type text NOT NULL,
  verification_status text NOT NULL DEFAULT 'pending',
  verified_at timestamptz,
  rejected_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT platform_entity_profiles_identity_type_fk
    FOREIGN KEY (identity_id, identity_type)
    REFERENCES public.platform_identities(id, identity_type) ON DELETE RESTRICT,
  CONSTRAINT platform_entity_profiles_identity_type_check CHECK (identity_type = 'entity'),
  CONSTRAINT platform_entity_profiles_type_check CHECK (
    entity_type IN ('temple', 'organization', 'community', 'institution', 'other')
  ),
  CONSTRAINT platform_entity_profiles_verification_status_check CHECK (
    verification_status IN ('not_required', 'pending', 'verified', 'rejected')
  ),
  CONSTRAINT platform_entity_profiles_verified_at_check CHECK (
    (verification_status = 'verified' AND verified_at IS NOT NULL)
    OR (verification_status <> 'verified' AND verified_at IS NULL)
  ),
  CONSTRAINT platform_entity_profiles_rejected_at_check CHECK (
    (verification_status = 'rejected' AND rejected_at IS NOT NULL)
    OR (verification_status <> 'rejected' AND rejected_at IS NULL)
  )
);
CREATE INDEX platform_entity_profiles_type_idx
  ON public.platform_entity_profiles(entity_type);
CREATE UNIQUE INDEX platform_entity_profiles_identity_type_unique
  ON public.platform_entity_profiles(identity_id, entity_type);

CREATE TABLE public.platform_identity_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_identity_id uuid NOT NULL REFERENCES public.platform_person_profiles(identity_id) ON DELETE RESTRICT,
  role_code text NOT NULL,
  scope_type text NOT NULL,
  scope_identity_id uuid REFERENCES public.platform_entity_profiles(identity_id) ON DELETE RESTRICT,
  assignment_status text NOT NULL DEFAULT 'active',
  verification_status text NOT NULL DEFAULT 'pending',
  assigned_by_identity_id uuid NOT NULL REFERENCES public.platform_person_profiles(identity_id) ON DELETE RESTRICT,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz,
  revoked_at timestamptz,
  CONSTRAINT platform_identity_roles_code_check CHECK (length(btrim(role_code)) BETWEEN 1 AND 80),
  CONSTRAINT platform_identity_roles_scope_check CHECK (
    (scope_type = 'platform' AND scope_identity_id IS NULL)
    OR (scope_type = 'entity' AND scope_identity_id IS NOT NULL)
  ),
  CONSTRAINT platform_identity_roles_scope_type_check CHECK (scope_type IN ('platform', 'entity')),
  CONSTRAINT platform_identity_roles_assignment_status_check CHECK (assignment_status IN ('active', 'revoked')),
  CONSTRAINT platform_identity_roles_verification_status_check CHECK (
    verification_status IN ('not_required', 'pending', 'verified', 'rejected')
  ),
  CONSTRAINT platform_identity_roles_verified_at_check CHECK (
    (verification_status = 'verified' AND verified_at IS NOT NULL)
    OR (verification_status <> 'verified' AND verified_at IS NULL)
  ),
  CONSTRAINT platform_identity_roles_revoked_at_check CHECK (
    (assignment_status = 'revoked' AND revoked_at IS NOT NULL)
    OR (assignment_status = 'active' AND revoked_at IS NULL)
  )
);
CREATE INDEX platform_identity_roles_person_status_idx
  ON public.platform_identity_roles(person_identity_id, assignment_status);
CREATE INDEX platform_identity_roles_scope_idx
  ON public.platform_identity_roles(scope_type, scope_identity_id, role_code);
CREATE UNIQUE INDEX platform_identity_roles_platform_active_unique
  ON public.platform_identity_roles(person_identity_id, role_code)
  WHERE scope_type = 'platform' AND assignment_status = 'active';
CREATE UNIQUE INDEX platform_identity_roles_entity_active_unique
  ON public.platform_identity_roles(person_identity_id, role_code, scope_identity_id)
  WHERE scope_type = 'entity' AND assignment_status = 'active';

CREATE TABLE public.platform_identity_role_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_assignment_id uuid NOT NULL REFERENCES public.platform_identity_roles(id) ON DELETE RESTRICT,
  actor_identity_id uuid NOT NULL REFERENCES public.platform_person_profiles(identity_id) ON DELETE RESTRICT,
  action text NOT NULL,
  previous_verification_status text,
  next_verification_status text,
  reason text NOT NULL,
  changes jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT platform_identity_role_events_reason_check CHECK (length(btrim(reason)) BETWEEN 1 AND 1000)
);
CREATE INDEX platform_identity_role_events_assignment_created_idx
  ON public.platform_identity_role_events(role_assignment_id, created_at);

CREATE TABLE public.platform_community_entity_links (
  community_id uuid PRIMARY KEY REFERENCES public.communities(id) ON DELETE RESTRICT,
  identity_id uuid NOT NULL UNIQUE,
  entity_type text NOT NULL DEFAULT 'community',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT platform_community_entity_links_type_fk
    FOREIGN KEY (identity_id, entity_type)
    REFERENCES public.platform_entity_profiles(identity_id, entity_type) ON DELETE RESTRICT,
  CONSTRAINT platform_community_entity_links_type_check CHECK (entity_type = 'community')
);
CREATE INDEX platform_community_entity_links_identity_idx
  ON public.platform_community_entity_links(identity_id);

CREATE FUNCTION public.prevent_platform_identity_reuse() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'DEBI SAKTI identity records cannot be deleted or reused';
  END IF;
  IF NEW.id IS DISTINCT FROM OLD.id
    OR NEW.ds_number IS DISTINCT FROM OLD.ds_number
    OR NEW.identity_type IS DISTINCT FROM OLD.identity_type
    OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'DEBI SAKTI identity identifiers are immutable';
  END IF;
  IF OLD.status = 'closed' AND NEW.status <> 'closed' THEN
    RAISE EXCEPTION 'Closed DEBI SAKTI identities cannot be reactivated';
  END IF;
  IF OLD.status = 'closed' AND NEW.closed_at IS DISTINCT FROM OLD.closed_at THEN
    RAISE EXCEPTION 'Closed DEBI SAKTI identity timestamps are immutable';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER platform_identities_immutable_trigger
  BEFORE UPDATE OR DELETE ON public.platform_identities
  FOR EACH ROW EXECUTE FUNCTION public.prevent_platform_identity_reuse();

CREATE FUNCTION public.prevent_platform_role_event_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'DEBI SAKTI role audit events are append-only';
END;
$$;
CREATE TRIGGER platform_identity_role_events_append_only_trigger
  BEFORE UPDATE OR DELETE ON public.platform_identity_role_events
  FOR EACH ROW EXECUTE FUNCTION public.prevent_platform_role_event_mutation();

COMMIT;
