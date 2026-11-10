-- Additive checkout-address storage only. No existing rows are read or changed.
-- Do not apply to production from this file; production schema changes use Publish.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '15s';
CREATE TABLE public.puja_booking_delivery_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.puja_bookings(id) ON DELETE RESTRICT,
  user_id text NOT NULL,
  ciphertext bytea NOT NULL,
  nonce bytea NOT NULL,
  auth_tag bytea NOT NULL,
  key_version text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT puja_booking_delivery_addresses_nonce_length CHECK (octet_length(nonce) = 12),
  CONSTRAINT puja_booking_delivery_addresses_tag_length CHECK (octet_length(auth_tag) = 16)
);
CREATE UNIQUE INDEX puja_booking_delivery_addresses_booking_unique
  ON public.puja_booking_delivery_addresses(booking_id);
CREATE INDEX puja_booking_delivery_addresses_owner_idx
  ON public.puja_booking_delivery_addresses(user_id, booking_id);
COMMIT;
