-- REVIEW DRAFT ONLY: do not apply without an explicitly approved migration plan.
-- Depends on 0000_satsang_distribution_review_foundation.sql.
-- Prevents accidental mutation of the distribution audit trail; table owners
-- can still disable triggers or change grants, so this is not external archival.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';

CREATE OR REPLACE FUNCTION public.prevent_satsang_distribution_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $function$
BEGIN
  RAISE EXCEPTION 'Satsang distribution audit events are append-only';
END;
$function$;

CREATE TRIGGER satsang_distribution_audit_no_row_mutation
  BEFORE UPDATE OR DELETE ON public.satsang_distribution_audit_events
  FOR EACH ROW EXECUTE FUNCTION public.prevent_satsang_distribution_audit_mutation();

CREATE TRIGGER satsang_distribution_audit_no_truncate
  BEFORE TRUNCATE ON public.satsang_distribution_audit_events
  FOR EACH STATEMENT EXECUTE FUNCTION public.prevent_satsang_distribution_audit_mutation();

REVOKE UPDATE, DELETE, TRUNCATE
  ON TABLE public.satsang_distribution_audit_events FROM PUBLIC;

COMMIT;
