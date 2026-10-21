# AI Sevak — first release, informational only

## Product boundary

AI Sevak is an AI help desk, not a priest, temple authority or human service
operator. It cannot register, sign in, access private records, book, pay, donate,
dispatch, post, send notifications or unlock media. Registration stays paused.
No database tables, migrations, uploads, voice or account integrations were added.
The existing approved logo, banner, source registers and bottom navigation remain
unchanged. The separate top-left entry opens `/ai-sevak`.

## Knowledge and sources

- Approved event facts and the ten owner-provided introductory summaries are
  indexed first, explicitly distinguished from independent history/doctrine.
- The generated editorial snapshot indexes 41 public records/context entries
  with their field states, claim types and source attributions.
- Retrieval is a small deterministic lexical index, not an embedding service.
  Bengali/Hindi aliases cover selected core concepts; uncommon transliterations
  can miss a record. Follow-up user messages contribute to retrieval; prior
  assistant messages are context, never factual evidence.
- Source links in the old public register are previously editorially attributed,
  **not freshly rechecked** by AI Sevak. Current search is separately labelled.
- Missing facts remain pending. No new temple choices, images, histories, Panjika
  dates or Significant Temples list were authored by this feature.
- Refresh the snapshot after public editorial edits:
  `cd artifacts/api-server && node scripts/refresh-sevak-editorial.mjs`.
  A test compares every snapshot dependency's hash to the current public source.

## Faith-sensitive behaviour (acceptance requirement)

Respect devotees' beliefs without ridicule, dismissal, unsolicited debunking or
unnecessary challenge. Answer within the relevant devotional context; acknowledge
traditions without ranking deities. Preserve hope and sincere worship while never
guaranteeing employment, cure, wealth, divine intervention or specific outcomes.
Never solicit payments/donations or imply that donations buy blessings.

Explicit empirical questions receive a respectful distinction between empirical
evidence and belief. No invented studies, research findings or scientific citations.
Medical emergencies, abuse, coercion and financial exploitation override ordinary
devotional framing: compassionate, clear professional/emergency guidance; never
advise stopping prescribed treatment without a qualified clinician.

The system policy is followed by a second constrained grounding review. Generated
URLs and unknown/mismatched citation IDs fail closed. Private-data/transaction
requests have an explicit translated guard response with no provider/tool action.
These defenses and acceptance checks reduce risk; they are not a guarantee that
every possible model answer is correct. Owner/editor review remains important.

## Server-only configuration

Default: Replit AI Integrations, OpenAI, model `gpt-5-mini`.
Managed provider variables were provisioned through the supported integration:
`AI_INTEGRATIONS_OPENAI_BASE_URL` and `AI_INTEGRATIONS_OPENAI_API_KEY`.
Do not put credentials in frontend/VITE variables or print them.

Optional supported overrides (not automatically set):

| Variable | Purpose |
|---|---|
| `SEVAK_AI_PROVIDER` | `replit` (default) or `openai-compatible` |
| `SEVAK_MODEL` | Chat-completions model supporting JSON output |
| `SEVAK_AI_BASE_URL` | HTTPS OpenAI-compatible API root, including provider API version path |
| `SEVAK_AI_API_KEY` | Custom provider secret; required only for custom provider |
| `SEVAK_SEARCH_PROVIDER` | `none` (default) or `tavily` |
| `SEVAK_SEARCH_API_KEY` | Tavily API secret; needed for actual external research |

Tavily application API credentials were **not provisioned**. No live Tavily
research has been claimed or verified. The research toggle reports unavailable
until server configuration is complete. A workspace MCP search connection alone
is not an application API integration. The adapter uses Tavily's fixed HTTPS
search endpoint and displays only validated HTTPS result links.

Invalid/missing AI configuration gives an honest unavailable state, not a canned
answer presented as a live model response. Provider errors, malformed output,
unsupported models and invalid citations give safe retry states.

## Limits, costs and privacy

- At most 1200 characters per question, 6 context messages × 2400 characters.
- 20 KB JSON request cap; no cross-site browser requests or non-JSON submissions.
- 8 requests / peer / 10 minutes, 3 concurrent requests, 200 requests / UTC day
  **per process**. Network identifiers are held only as ephemeral keyed hashes.
  No arbitrary forwarded-IP header is trusted.
- Each normal answer uses two model calls, each at most 1800 completion tokens.
  Optional research uses one basic search, at most four excerpts. No automatic
  provider retries, no autonomous browsing or transaction tools.
- Whole AI/research operation: 28-second deadline; research: 7 seconds;
  browser: 35 seconds. Provider response bodies and excerpt lengths are bounded.
- Chats exist in page memory only; clearing/navigation cancels the browser
  request and clears displayed context. Mutations use zero inactive cache time.
  A provider request already received can still consume credits after cancellation.
- Explicit UI consent is required before sending. Optional research sends only
  the current question, with obvious emails/phone numbers removed, never the
  whole conversation. This is **not guaranteed anonymisation**.
- No transcript database, application prompt/answer logs, or analytics were
  added. Existing HTTP logs contain method/path/status/duration, not bodies.
- Provider retention/processing terms and an accountable owner privacy contact
  still need review before public use. Do not enter personal or medical details.
- Per-process quotas reset on restart and are not shared. A trusted proxy can
  group visitors under a single peer quota. Shared persistent quotas, reliable
  trusted-client identification and provider-level spending limits are launch
  prerequisites, not implemented production guarantees.

## Verification commands

From workspace root:

```sh
pnpm --filter @workspace/api-spec run codegen
pnpm run typecheck
PORT=25392 BASE_PATH=/ pnpm run build
pnpm --filter @workspace/api-server exec esbuild src/lib/sevak.test.ts \
  --bundle --platform=node --format=cjs \
  --outfile=../../.local/verification/sevak.test.cjs
node --test .local/verification/sevak.test.cjs
```

Frontend test files use the existing bundled Node/React SSR test convention.
Live model checks are an explicit credit-consuming operation with synthetic
prompts only: bundle `src/lib/sevak.live-check.ts` as ESM into `.local/verification`
and run with `SEVAK_RUN_LIVE_CHECK=1`. They cover faith, career, wishes, empirical
questions, medical safety, donation guarantees, deity ranking, Bengali/Hindi,
approved event facts, follow-up, privacy and deliberately conflicting synthetic
research fixtures. The fixture sources are not real temple sources. Model-based
rubric judgments supplement manual review, not replace it.

Nothing in these commands publishes the app or applies a migration. Do not run
registration tests or change its implementation during this phase.

## Completed verification

- Workspace typecheck/build passed; after the final backend guard adjustments,
  API typecheck/build passed again. A non-blocking frontend bundle-size warning
  remains.
- 80 automated checks passed: 19 AI API/service checks, 58 frontend/content/
  provenance/route checks and 3 event-calendar checks. No registration tests ran.
- Thirteen synthetic acceptance scenarios exercised the real configured model
  and deterministic safety guards; empirical/donation cases were rechecked after
  the final guard adjustment. A model-based rubric and manual spot review were
  used. The conflicting-source case used synthetic search excerpts, not live
  Tavily or real temple opening-time claims.
- Browser checks passed at 320, 390 and 1440 pixels: navigation, consent,
  language controls, visible keyboard focus, overflow and true-end clearance.
  Three real UI questions (English approved event facts, Bengali/Hindi career
  questions) received server-generated answers. Approved-event citations are
  correctly project-relative links, not independent external verification.
- Browser-only intercepted responses verified missing configuration, 503/retry,
  reduced-motion loading and clearing while a reply is pending. The late reply
  did not restore cleared content. Transport-level upstream cancellation was
  not independently proven by that interception test.
- No live search-provider request was verified. The page's detailed privacy
  notice is currently English; core controls and AI answer language support
  English, Bengali and Hindi. Native-speaker/legal review remains outstanding.
- Managed listeners were checked for app ownership before restarts; no runtime
  configuration, Git history or database data/schema was changed. Registration
  implementation and tests stayed paused and untouched. Nothing was published.
