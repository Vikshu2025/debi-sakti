# DEBI SAKTI Prototype (1) — independent recovery

This backup branch preserves the frozen application source at
`f417a7368f0aa22763aead61333055f367333dcb`, plus the source assets referenced
by the application, tests, and source register, this guide, and
`ENVIRONMENT.example`. It does not change `main` or the application behavior.

## GitHub recovery point

- Repository: `Vikshu2025/debi-sakti` (the configured `origin`)
- Recovery branch: `backup/debi-sakti-prototype-1-off-replit-2026-11-13`
- Recovery tag: `off-replit-backup/debi-sakti-prototype-1-2026-11-13`
- Frozen baseline branch/tag retained at its original commit:
  `backup/debi-sakti-prototype-1-preservation-2026-11-13` and
  `preservation/debi-sakti-prototype-1-2026-11-13`

The frozen baseline commit is the parent of the recovery-only commit. That
additional commit adds 36 ignored, source-referenced assets (35 image files and
one devotional-text PDF), this guide, and the environment template. Other
unreferenced uploads and prior pasted request/report text are intentionally
excluded. The checked-in public application assets remain included as before.

To recover outside Replit, open the private repository in GitHub, select the
recovery branch, and use GitHub's displayed HTTPS or SSH clone URL. The
workspace's configured `origin` is a Replit-internal URL and is not a clone URL
for an external computer.

```sh
git clone --branch backup/debi-sakti-prototype-1-off-replit-2026-11-13 <GitHub-clone-URL>
cd debi-sakti
```

## Runtime setup

1. Install Node.js 24 and a pnpm version compatible with the checked-in
   `pnpm-lock.yaml`; use `corepack` where available.
2. Install the locked dependencies:

   ```sh
   pnpm install --frozen-lockfile
   ```

3. Provision a new, isolated PostgreSQL database for the recovered
   development environment. Do not point it at production or copy real customer
   records. Review `lib/db/migrations/README.md` and the schema under
   `lib/db/src/schema` before any schema change. The numbered SQL files are
   reviewed additive migrations, not a complete fresh-database installer or a
   migration journal. The README marks `0004_platform_identities.sql` pending
   and dependent on `public.communities`. Do not run `drizzle-kit push` or
   `push-force` as a substitute for an approved schema plan.
4. Supply Clerk development credentials and any other values through the new
   host's secret manager or process environment. `ENVIRONMENT.example` contains
   names and blank/placeholding values only. No secret, user account, database
   row, Replit integration credential, or Replit-managed service configuration
   is included in Git. Replit-managed Clerk and AI integrations may need
   separate provider access/configuration outside Replit.
5. Keep all checkout, address, and platform-identity gates off until their
   required migrations, keys, privacy approvals, and operational checks have
   been separately completed. This repository does not implement a live
   Cashfree/payment gateway.
   Note: the current API intentionally enables Community routes in
   non-production mode; `COMMUNITY_ENABLED=false` is not a development-mode
   shutoff. Use only an isolated database and synthetic accounts when running
   a recovered development server.

## Build and run

```sh
pnpm run typecheck
pnpm run build
```

Run the API and web app in separate terminals, with secure environment values
exported in each process. `PORT` is required by both servers; the Vite app also
requires `BASE_PATH`.

```sh
NODE_ENV=development PORT=8080 pnpm --filter @workspace/api-server run dev
NODE_ENV=development PORT=25392 BASE_PATH=/ pnpm --filter @workspace/debi-sakti run dev
```

For a non-Replit host, separately configure HTTPS, allowed origins/proxy
headers, Clerk's permitted domains and redirect URLs, PostgreSQL connectivity,
and process supervision. Replit workflow routing and secrets are not portable
and are not reproduced by these commands.

## Recovery boundaries

This is a source-and-asset recovery point, **not** a full operational backup.
It contains no database backup or application records, no production secrets,
no user/session data, no dependency/cache/build output, and no external-service
configuration. A new operator must provision and validate those separately.
