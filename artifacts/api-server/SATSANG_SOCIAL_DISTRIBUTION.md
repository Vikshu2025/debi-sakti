# Satsang social distribution foundation

This is an additive, fake-only foundation for DEBI SAKTI-managed Satsang
distribution. It is separate from the existing Satsang community feed, personal
social-profile links, and user-initiated share composers. It does not replace,
publish, or cross-post existing Satsang feed content.

## Access and workflow

- The API remains inside the existing Community/Satsang feature gate.
- After the app-level Clerk middleware and Community feature gate, each
  distribution endpoint checks the fail-closed test-database gate before its
  verified-email/admin-role checks or repository access. The client cannot
  submit an internal owner ID, provider account ID, role, or authorization
  decision.
- The screen is at `/community/admin/distribution`. It is not linked from public
  Satsang navigation or the footer. A direct URL does not grant access; the API
  fails the test-database gate first, then returns 401/403 before reading records
  or accepting changes when the gate is open.
- Administrator grants are stored in `community_platform_admins`. The
  source-only migration seeds no administrator, and this feature adds no
  self-service role assignment or public administrator bootstrap. A trusted
  operator must separately approve and perform any future role grant.
- Draft content and channel selection are validated by the server. Approval
  decisions, schedule/cancel actions, fake dispatch, and each attempt are
  attributed to the authenticated Clerk subject and timestamped.
- The person who created a distribution cannot approve or reject it. The
  transaction checks this against the stored creator identity, not a client
  claim.
- PostgreSQL transactions lock the distribution row during state transitions.
  Unique indexes constrain destination selection, active outbox jobs,
  per-attempt idempotency, and provider-event deduplication. Explicit retries
  apply only to failed or needs-review destinations and are capped at three
  attempts.

## Preview/test database gate

Every distribution API route fails closed unless all of the following are true:

- `NODE_ENV` is exactly `development`, the only non-production value currently
  approved by this project’s API development command. Missing, `production`, and
  every unknown value are rejected.
- `SATSANG_DISTRIBUTION_TEST_MODE` is explicitly `true`.
- `SATSANG_DISTRIBUTION_TEST_DATABASE_ID` parses to the same canonical identity
  as the runtime `DATABASE_URL`.
- `SATSANG_DISTRIBUTION_PRODUCTION_DATABASE_ID` parses to a valid, separately
  verified identity that differs from both the runtime and test identities.

Configured identity labels must use `hostname[:port]/database-name` and must
not contain a URL scheme, credentials, query or fragment, whitespace, control
characters, extra path segments, or invalid ports. Hosts are lowercased and the
default PostgreSQL port is normalized to `5432`, so the canonical comparison
form is `hostname:5432/database-name`. Bare `localhost`, `localhost.localdomain`,
the wildcard host `0.0.0.0`, reserved `.invalid`/`.example`/`.test`/`.localhost`
hosts, and common placeholder markers such as `your-host`, `placeholder`,
`not-provisioned`, and `changeme` are rejected. The runtime `DATABASE_URL` remains a normal
PostgreSQL URL and must include an explicit authority port. The `pg` driver can
otherwise use `PGPORT`; URL query keys `host`, `port`, `hostaddr`, and `service`
are rejected case-insensitively, including duplicate or percent-encoded keys,
because the driver can use `host` or `port` query parameters to override the URL
authority. With an explicit authority hostname and port, `PGHOST`/`PGPORT`
fallbacks cannot select a different endpoint. Other connection query options
such as TLS settings may remain in `DATABASE_URL` but are excluded from the
derived identity. Runtime URL credentials are used only by the database client.
Credentials and query options are never included in identity labels, logs,
decisions, or responses.

Numeric IPv4 forms are normalized before comparison, so alternate spellings
cannot represent a different identity from the same address. IPv4-mapped IPv6
addresses are rejected to avoid treating an IPv4 endpoint as a distinct IPv6
identity. Other IPv6 literals are canonicalized through URL parsing. The gate
still cannot prove DNS aliases point to distinct servers; the owner must
independently verify the configured identities.

Syntax checks cannot prove that a plausible-looking hostname/database pair is
real or belongs to the intended environment. The owner must independently
verify both database identities before configuring the three non-secret gate
settings for development. A missing production database is not represented by
a sentinel identity: without a separately verified production identity, the
gate remains closed. A missing, malformed, placeholder, unknown, or mismatched
value causes all distribution reads and writes to return 503 before
authorization lookups or repository access. Production remains blocked even if
test mode is accidentally set. Do not point the test identity at a production
target.

## Status and provider boundaries

The state model includes draft, pending approval, approved, rejected, scheduled,
queued, sending, accepted, delivered, failed, cancelled, and needs review.
`accepted` means only that an adapter accepted a request. The fake adapters
cannot return `delivered`; a delivered state requires `provider_delivery`
evidence. No provider webhook or route exists in this phase to supply that
evidence.

Telegram, Facebook Pages, Instagram, and WhatsApp Business adapters are
deterministic in-process fakes. They do not contain network calls, SDK clients,
account connections, credentials, tokens, webhook handlers, or provider API
requests. The `test-dispatch` and `retry` endpoints run only these fakes and label
results as simulated. Errors stored or returned are normalized result codes;
raw provider payloads and credential-bearing exceptions are not persisted or
returned.

Scheduled outbox rows are persisted, but there is no scheduler/worker to execute
them. The interface explicitly says that a schedule records a time only and
will not automatically publish. A schedule does not send or publish anything.
The screen permits only fake-only checks, and there is no route that can
dispatch to a real provider.
- Dispatch claims use bounded leases. An expired or legacy lease with an
  unknown outcome is settled as `needs_review`, not automatically retried.
  A reviewer can make a bounded retry decision; the system does not claim that
  an unknown result failed.

## Persistence and migration gate

The Drizzle source-only migration is
`lib/db/drizzle/0000_satsang_distribution_review_foundation.sql`. It creates the
minimal Community/Satsang feed tables required by this reconstruction and the
distribution tables for posts, destinations, approvals, outbox jobs, attempts,
audit events, and provider-event fingerprints. It includes content version/hash
and dispatch lease fields. It is a newly generated migration for an empty
schema, not a verified upgrade path for an existing database. It has **not**
been applied, and no database was connected to or inspected. If any target
already contains these tables, an operator must review its actual migration
history and schema before choosing a migration path; this file must not be
blindly applied.

`lib/db/drizzle/drafts/0001_satsang_distribution_audit_append_only.sql` is an
unapplied follow-on draft that rejects audit-event updates, deletes, and
truncation. It depends on the foundation migration. Database owners can still
disable triggers or change grants, so this is a database/application-role
safeguard, not tamper-proof external archival. No command in this work applied
either file, and no database action is part of build or code generation.

The new schema stores no connected-account credentials, raw provider launch
data, or external account identifiers. It stores selected provider names,
internal destination row IDs, approval/audit actors, safe result codes,
attempt idempotency keys, and a SHA-256 event fingerprint. Clerk subjects are
used only by the existing server-side Satsang authorization path. This isolated
reconstruction does not add a platform-wide identity registry or social
account-linking schema.

## Reconstruction boundary

This branch is based on the exact GitHub `main` baseline, which did not contain
the Satsang/Community modules. It reconstructs the feed and the distribution
workflow without importing the wider feature branch, personal account-linking
work, Puja/checkout changes, or unrelated profile and AI Sevak modules. The
community profile-links screen remains a separate UI area and is not used as a
distribution destination.

The API uses Clerk server middleware and derives the actor from the verified
request session; it does not accept a browser-supplied user ID. The distribution
admin screen is deliberately unlinked from public navigation. This
reconstruction does not add a new browser-side sign-in flow; preview use still
requires a valid Clerk session and an existing server-side admin grant. The
distribution test gate remains closed until a separately verified test
database is explicitly configured.

The prototype's local demo-account toggle is not authentication and grants no
API access. The reconstructed Satsang feed is rendered in guest mode. A
Clerk-aware browser sign-in/session bridge remains a prerequisite for exercising
signed-in feed actions and the admin screen in a real browser. The current
workspace pins React 19.1.0, which is outside the published React peer range of
the available Clerk React package; this branch does not silently change that
shared dependency or bypass its peer requirements.

## Not activated

- No provider account is connected or authorized.
- No external API call, public post, message, or delivery attempt was made.
- No inbound provider webhook is mounted.
- No `COMMUNITY_ENABLED` value or other environment setting was changed.
- No migration, database, deployment, DNS, or publishing setting was changed.
- No database target or secret/environment value was inspected or changed.
- Satsang distribution remains subject to the existing Community feature gate.
- Real provider adapters, provider-side delivery evidence, background scheduling,
  webhook verification/ingestion, provider destination ownership, and
  operational monitoring require a separate review and approval. Before any
  real provider integration, destination ownership and authenticated provider
  event verification must be implemented and reviewed.
