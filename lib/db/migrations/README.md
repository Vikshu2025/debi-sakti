# Registration migration review

## Puja checkout address storage

`0002_puja_booking_delivery_addresses.sql` is additive and creates only the
separate encrypted checkout-address table and its indexes. It does not read,
update, delete, or migrate existing drafts or booking data. The development
table was created without inserting any address or booking rows. Do not apply
this file to production manually; production schema changes remain subject to
the Publish review and separate owner approval.

The API remains fail-closed until a development-only enable flag and a dedicated
32-byte Base64 `PUJA_DELIVERY_ADDRESS_ENCRYPTION_KEY` are configured. Neither
is configured by this Stage 1 work. Do not add address retention or staff-access
behavior until the privacy period, support contact, and staff authorization
policy are approved.

## Optional Profile saved addresses

`0003_profile_saved_addresses.sql` creates a separate table for reusable
Profile addresses. The label and full address payload are encrypted together;
the table stores only the Clerk owner ID and authenticated-encryption metadata
in queryable columns. The Profile key and enable flag are distinct from the
booking-snapshot key and flag. Do not apply this migration to production
manually; no retention or support policy is inferred by this schema.

`0001_event_registrations.sql` creates one new table and three unique indexes in
one transaction. It never drops, replaces, updates or deletes existing data.
It intentionally fails if the table exists; do not rerun blindly or substitute
schema push/force. Lock and statement timeouts bound the operation.

Review the SQL and confirm the development database and absence of the table
before applying the exact file using an approved database connection. This is
a manually reviewed migration, not a Drizzle Kit generated migration journal.
Do not claim `drizzle-kit migrate` tracks this file.

Only contact email is mandatory. Attendance preference is optional and is not
a booking. Consent version/timestamp are server-owned. Submission tokens are
hashed; a secret token plus matching request is required for idempotent replay.
Unique event/email prevents a second record under a new token. Duplicates do not
return the original reference or contact details. No public read/export exists.

Production activation is blocked in code. Owner must confirm the privacy notice,
deletion contact, retention duration and deletion process, production shared
rate limiting/trusted proxy configuration, and operational access controls.
Do not activate by changing NODE_ENV in production.
Development form is for synthetic test contacts only.

## Development application and verification

Applied the exact transaction to development `heliumdb` on 2026-10-20 after
confirming the table did not exist. The transaction committed and index
inspection confirmed the primary key and three unique indexes. Production
was not queried or modified. The pre-existing database dump was not modified.

Real API testing uses only `@example.invalid` contacts and leaves those
synthetic rows in place for inspection; it does not delete or modify earlier
records. Concurrent same-token requests return the same committed reference.

## Additional public-launch blockers

- Confirm and implement retention/deletion operations and accountable owner access.
- Email ownership is not verified and there is no email delivery or reference
  recovery. Consent is self-asserted; an inserted record is not a verified person.
- Duplicate contacts receive a generic response without the existing reference.
  This differs from a first successful submission and can reveal contact
  membership to an active requester. Before public activation, use verified
  email ownership and uniform acknowledgements rather than exposing this
  distinction. Never add a public email lookup.
- Development limits are bounded in-memory quotas. They reset on restart and
  are not shared across workers; a proxy may put multiple users under one peer
  quota. Do not trust arbitrary forwarded IP headers. Shared production limits
  and stronger bot controls require separate review.
- No authorized admin list/export exists. The browser-local admin remains an
  isolated demo, not an operational private-data workflow.
