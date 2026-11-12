# DEBI SAKTI Community Platform Administrator Provisioning

**Status:** Development security runbook; no administrator was provisioned by this document.

## Current enforcement

Community platform administrator access is checked by the API against the active
server-side `community_platform_admins` record for the authenticated Clerk
subject. The browser does not supply an administrator flag or choose its own
role. Community owners and moderators have separate, community-scoped powers.
Approval, join-request decisions, moderation, and moderator appointment/removal
are written to the Community moderation-action history with an actor, target,
action, reason, change details, and timestamp.

There is currently no public bootstrap endpoint, self-service administrator
grant screen, or in-app administrator grant/revocation workflow. This is
intentional: a client-side role selector or an unauthenticated first-admin
shortcut would bypass the permission boundary.

## First-administrator bootstrap

Before enabling Community administration in any environment:

1. The project owner independently verifies the intended operator's Clerk
   account and immutable Clerk subject. Do not accept a subject from a browser
   form, user-submitted request, or unverified email.
2. An authorized database operator reviews and applies a narrowly scoped,
   environment-specific transaction that inserts that exact subject as the
   first active row in `community_platform_admins`. The bootstrap record must
   identify that it was owner-authorized; subsequent grants should set
   `granted_by_user_id` to the already-authorized administrator.
3. In the same controlled transaction, append a corresponding
   `community_moderation_actions` record with `community_id` null,
   `target_type` `platform_admin`, the target Clerk subject, action
   `platform_admin_granted`, and a non-empty reason. The bootstrap actor must
   be identified as an owner-controlled bootstrap operation rather than
   fabricated as a Clerk user.
4. Retain the change approval and execution evidence in the environment's
   restricted operational change log. Verify the resulting permission using
   the server-side API; do not expose database credentials or grant details in
   browser responses.

No development or production administrator grant is performed by this
runbook. Production provisioning requires separate owner approval and the
project's approved production database change process.

## Later grant and revocation

Until a dedicated server-side management workflow is implemented and reviewed,
grants and revocations are controlled operational database changes, not
Community UI actions. Each change must be authorized by the project owner,
performed by an appropriately restricted database operator, and recorded in
the same append-only moderation-action history with actor, target, timestamp,
action, reason, and changed state. Revoke by deactivating the grant and
recording the revocation; do not erase its history.

The existing community audit endpoint is community-scoped and does not expose
global administrator-grant actions. Those global records therefore require
restricted operational review until a separately approved global audit view is
implemented. This is a launch-readiness gap, not permission to add a public or
client-controlled shortcut.

## Approval and deployment gates

- Confirm a named, verified initial operator through the project owner's
  independent process.
- Review the database transaction and audit evidence before applying it.
- Keep development and production grants separate; never copy development
  administrator identities into production automatically.
- Add and security-review an in-app grant/revoke workflow and global audit view
  before routine staff administration is expected.
- Do not enable public Community administration or treat the current
  development/test administrator fixtures as production provisioning.
