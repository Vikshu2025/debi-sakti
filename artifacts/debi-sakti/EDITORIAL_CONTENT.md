# Informational content and source audit

## Boundaries

Registration implementation, API/schema/migrations and related tests are paused
and unchanged in this phase. This foundation uses static frontend records only.
There is no editorial login, approval service, database workflow or automatic
fact checking. The earlier readiness audit below is retained as a baseline.
The subsequent five-temple source pass is recorded in
[TEMPLE_SOURCE_REGISTER.md](TEMPLE_SOURCE_REGISTER.md), including retrieved URLs,
claim-level decisions and limitations. Only those selected claims have been
source-checked; other factual and image-rights gaps remain pending.

## Field states

Every named informational detail record exposes temple/deity association,
location, history, significance, gallery and other information independently:

- **Verified / source cited:** reserved for a reviewed fact with an attributable,
  safe HTTPS citation. Only the selected claims in the temple source register
  currently qualify; traditional beliefs are visibly distinguished from facts.
- **User-supplied:** explicitly provided descriptions, selections or associations,
  not independent historical/institutional verification.
- **Editorial review needed:** existing project information without a reviewed
  source. This must not be silently promoted to user-supplied or verified.
- **Not yet available:** no substantive content/source or image licence exists.

The citation renderer checks safe link structure, title and attribution, not
truth or reliability. An editor still needs to assess the exact claim, source,
tradition, location and relevant passage before choosing verified status.
Map searches are navigation aids, not citations. No coordinates were added.

## Current audit

| Records | Available origin | Still pending |
| --- | --- | --- |
| Pancha Debta | Provided five-name selection; Shiva–Tarakeswar, Vishnu–Puri Jagannath and Debi Shakti–Peethas links | Ganesha/Surya temples; sourced histories, significance, photographs |
| Ten Dash Mahavidyas | Exact user-provided names/descriptions, unchanged; selected sources for Tara's artwork, scholarship, local belief and visitor orientation; user-supplied Tara forms/mantra text and devotional image are now included with provenance caveats | Other temple associations/locations; Tara legends, source/lineage verification for supplied texts and broader image rights |
| Debis, including preserved legacy destinations | Requested ordered selection; supplied Adya Maa–Adyapeath association and description; Kali/Tara supplied introductions where names match | No Neel Saraswati–Tara or Lalita–Shodashi equivalence is inferred; other fields await sources |
| Adyapeath | Supplied spelling, deity, description and Dakshineswar, Kolkata, West Bengal locality | History, institutional sources, visiting details, photos/licences; remains distinct from Dakshineshwar Kali Temple |
| Nabagraha | Brief-supplied Chitrachal/Chitrasal Hill, Guwahati, Assam locality | Preferred spelling/source, history, significance and photographs |
| Other named temples and Kamakhya/Vimala | Existing location labels retained as review-needed; supplied associations distinguished | Independent histories, sources, classifications, visiting information, image rights |
| Peetha categories | Existing counts/classification caveats retained | Named source/tradition for any 4/18 list, universal counts never implied |
| Significant Temples | Content being curated; no approved selection invented | Editorially confirmed membership before entries are added |
| Event/Panjika | Existing approved event brief and pending Panjika context preserved | Source/tradition/tithi verification remains pending; registration unchanged |

## Images and accessibility

Approved master logo is unchanged. Legacy Devi detail routes now use the shared
source-aware fields rather than implying that a reused corridor image represents
that deity or a temple association. Existing prototype assets remain available;
listing/gallery imagery is explicitly illustrative, with contextual alt text and
visible source/location/licence-pending captions. No sample board is adopted as
the logo or verified place photography.

Shared pages have a main landmark/skip link, contextual controls, mobile-menu
Escape/focus restoration, source links announcing new tabs, h2 detail sections,
reduced-motion support and narrow-screen-safe field/card layouts. Static tests
check these contracts; they do not substitute for a full assistive-technology audit.

## Working verification matrix

**Baseline note:** this section describes the pre-source-pass readiness audit.
Selected temple claim statuses have since been updated by
`src/phase-one/temple-sources.ts` and the linked source register. The current
field-level matrix derives from the current records and reflects those citations.

The subsequent Mahavidya/Peetha pass is also recorded in
[the editorial source register](TEMPLE_SOURCE_REGISTER.md#mahavidya-and-peetha-pass--21-october-2026).
It preserves the ten owner-approved introductions as devotional summaries,
adds narrowly scoped museum/religious/academic-context notes and selected
Kamakhya/Vimala fields, and leaves all exact category lists and body-part
concordances pending named-text/edition review. Museum artwork dates do not
establish the origin of a deity or temple. All galleries remain empty.

The following was initially an editorial work queue, **not a claim that sources
had been checked**. At that initial readiness audit, cited-source sets were empty.
The later selected-temple source pass now supplies 20 checked field entries;
its register, rather than the baseline table, records their current decisions.
Source discovery and exact-passage review remain necessary for all other claims;
familiarity, search snippets, Maps results and owner copy approval are not evidence.

For exact field-by-field copy, use
`src/phase-one/editorial-review.ts`: `editorialVerificationMatrix` derives a row
for every current association/location/history/significance/gallery/other field
from the actual page records. `selectionAndEventMatrix` adds selections, every
supplied Mahavidya description, classification caveats and approved event copy.
Rows distinguish **claims** from **content gaps** and include origin, existing
citations, required source type and pending work. This is static metadata only;
it does not add a public approval dashboard or publish facts automatically.

### Pancha Debta and Devis

| Entry / claim currently presented | Current origin / attribution | Evidence or decision needed; pending work |
| --- | --- | --- |
| Pancha Debta selection: Ganesha, Shiva, Vishnu, Surya, Debi Shakti | User brief; not independently sourced | Named tradition/text for the grouping and its interpretation; do not imply every tradition uses this presentation |
| Ganesha: temple to be confirmed | Explicit gap, not a temple claim | Owner/editor choice first; then institutional association, address and history sources |
| Shiva → Tarakeswar Temple | User-provided association | Institutional deity/temple record or attributed tradition; no temple history is supplied |
| Vishnu → Puri Jagannath Temple | User-provided association | Institutional source plus tradition-specific theological context; no universal equivalence asserted |
| Surya: temple to be confirmed | Explicit gap | Owner/editor choice first; no site or coordinates may be guessed |
| Debi Shakti → Debi Peethas | User-requested navigation/association | Named tradition for any substantive classification, not a universal single list |
| Debis display order: Durga; Dash Mahavidya; Neel Saraswati; Adya Maa; Annapurna; Ganga; Lakshmi; Saraswati; Jagaddhatri; Manasha | User-requested presentation, not a sourced canonical list | Preserve order. Editor must source any religious description, temple association, history or variant spelling added later |
| Durga, Neel Saraswati, Annapurna, Ganga, Lakshmi, Saraswati, Jagaddhatri, Manasha detail shells | Names/selection from brief; substantive fields unavailable | Attributed text/lineage or reliable scholarship for significance and history; institutional sources before adding temples/maps |
| Adya Maa → Adyapeath; “a divine form of Maa Kali”; Dakshineswar, Kolkata, West Bengal | User-supplied, explicitly labelled | Institutional identity/location record and attributed theological description; see Adyapeath below |
| Preserved legacy Kali, Tara, Chandi, Parvati and Lalita destinations | Existing project labels; Kali/Tara introductions reuse matching supplied names only | Verify names/context independently. No Neel Saraswati–Tara or Lalita–Shodashi identification is inferred |

### Ten Dash Mahavidya descriptions — exact supplied copy

All ten rows are **user-provided copy, not independently verified facts**. Each
needs an attributed traditional text, named lineage/practice account or reliable
scholarship supporting that particular interpretation. The temple association,
location, history, images and visiting-information fields remain unavailable for
all ten. Do not infer temples or shared identities from a similar name.

| Form | Current description requiring attributed interpretation |
| --- | --- |
| Kali | Time and transformation; she cuts through ego and illusion. |
| Tara | Guidance and protection; she offers refuge to the distressed. |
| Tripura Sundari (Shodashi) | Supreme beauty and consciousness; she reveals the ultimate truth. |
| Bhuvaneshwari | The vast cosmos; she symbolizes boundless space and universal potential. |
| Tripura Bhairavi | Fierce purification; she burns impurities and fuels intense sadhana. |
| Chinnamasta | Self-sacrifice and awakening; she destroys ignorance and reveals enlightenment. |
| Dhumavati | Emptiness and the void; she teaches detachment and transcendence. |
| Bagalamukhi | Stillness and control; she silences negativity and neutralizes adversaries. |
| Matangi | Expression and wisdom; she governs speech, music, and creative power. |
| Kamala | Abundance and grace; she grants both spiritual and material prosperity. |

### Tara and Tarapith — source-backed claims and outstanding material

The primary `/dash-mahavidya/tara` entry opens the operational Page A service
preview. Page B remains the separate informational page at
`/dash-mahavidya/tara/know-your-deity`, with its owner-approved content unchanged.
The page distinguishes the
following source-backed, limited claims:

| Claim ID | Claim presented | Source and locator | Scope / limitation |
| --- | --- | --- | --- |
| `TARA-LOCATION` | Tarapith is near the Dwaraka River in Birbhum, about 80 km from Bolpur; Rampurhat is identified as the nearest railway station. | [Birbhum District Administration — Rampurhat](https://birbhum.gov.in/tourist-place/rampurhat/), “How to Reach” | Visitor orientation, not live transit information. Does not verify coordinates, schedules, current hours, prices or access conditions. |
| `TARA-SITE-BELIEF` | The district describes a temple town near Rampurhat, a crematorium beside the temple, and says that in Hindu belief these are sacred pilgrimage places. | [Birbhum District Administration — Tarapith](https://birbhum.gov.in/gallery/tarapith/), overview | The source itself labels this as Hindu belief; it does not establish a supernatural claim or the specific legends below. |
| `TARA-SCHOLARSHIP` | Joel Bordeaux's article studies historical re-interpretations of Bengal's Buddhist heritage and Tārā's location in Śākta pīṭha geography; its indexed excerpt describes her as second among the ten Mahāvidyās. | [The Journal of Hindu Studies (2024)](https://academic.oup.com/jhs/article/17/2/175/7635536), article record and indexed excerpts | Full article was inaccessible in this review. No detailed chronology, origin theory or simple one-way Buddhist-to-Hindu derivation is inferred. |
| `TARA-PEETHA-STATUS` | The same article reports that Tarapith's Śākta pīṭha classification remains contested among devotees. | [The Journal of Hindu Studies (2024)](https://academic.oup.com/jhs/article/17/2/175/7635536), indexed excerpt | Reports variation; it is not a ruling against local devotional understanding. |

The Met's already registered object claims `TARA-HIST` and `TARA-ICON` remain
narrow: one Calcutta lithograph is dated ca. 1880–85 and its specific depiction
is described as dark blue with a white lotus. That is an artwork date and
iconography, not the origin/history of Tarapith, a universal image, or permission
to reproduce the artwork.

The requested explanation of Tara's name/meaning; Sati's third eye/Nayan Tara;
Sage Vashistha; nursing Shiva after halahala; Jibita Kund,
healing beliefs and the fish/merchant legend; Kojaagari observance and offerings;
reported animal sacrifice; the inner stone and outer metal images; architectural
chronology; Chandra Chur Shiva Temple; detailed Mahashmashan/Tantric practice;
and Bamakhepa's life/dates remain **content/source verification pending**. The
page names these gaps without retelling them as established facts or providing
ritual instructions. The requested conflicting temple chronology is not reduced
to one date. The uploaded one-page Bengali PDF supplies eight-form names, a bija
mantra and a dhyana text. These are shown as user-supplied transcriptions, not as
independently verified, universal or lineage-approved wording; the PDF provides
no author, lineage, publication details or external edition. It does not contain
the remaining requested legends or historical material.

The owner-supplied Maa Tara devotional photograph is displayed only on the Tara
detail page. It is a 467×980 portrait shown without cropping or retouching; the
original attachment remains unchanged and the public WebP display copy is
lossless with embedded metadata stripped. Its owner identification, unknown
photographer, pending broader rights and unverified specific shrine identity
are recorded in `src/asset-provenance.ts`. It is not identified as a Tarapith
photograph or a specific temple image.

### Places, Peethas and selection criteria

| Record / exact present location or classification claim | Current origin / attribution | Required source type and remaining decisions |
| --- | --- | --- |
| Adyapeath; Adya Maa; “a divine form of Maa Kali”; “Dakshineswar, Kolkata, West Bengal” | User-provided name, deity, description and locality | Institutional identity/address; attributed tradition for description; dated history sources; do not equate it with Dakshineshwar Kali Temple |
| Tarakeswar Temple; “Tarakeswar, Hooghly, West Bengal” | Existing locality under editorial review; Shiva link supplied | Institutional address/deity record; reliable history; exact destination check before travel |
| Puri Jagannath Temple; “Puri, Odisha” | Existing locality under review; Vishnu association supplied | Institutional address and deity/tradition records; dated history and visitor guidance |
| Dakshineshwar Temple; “West Bengal”; Maps query “Dakshineshwar Kali Temple, West Bengal” | Existing record under review, precise locality explicitly pending | Institutional spelling/address and associated deity record; do not silently copy Adyapeath's address |
| Nabagraha Mandir; “Chitrachal / Chitrasal Hill, Guwahati, Assam”; Maps query uses “Navagraha Temple, Chitrachal Hill” | Brief-supplied hill variants, editorial spelling review pending | Institutional/civic address and preferred spelling; verify query identifies the intended temple; no coordinates assumed |
| Kalighat Temple; “Kalighat, Kolkata, West Bengal”; separate sacred-site record | Existing locality under review; distinct event-venue boundary preserved | Institutional temple identity/location; attributed sacred-site classification; no implied Hindu Mission affiliation or endorsement |
| Kamakhya; “Guwahati, Assam” | Example requested in brief, existing locality under review | Institutional location; named Peetha text/list/edition/tradition before classifying |
| Vimala; “Puri, Odisha” | Example requested in brief, existing locality under review | Institutional location and spelling; named Peetha text/list/edition/tradition before classifying |
| Maha Shakti Peethas: counts such as 4 or 18 vary | Existing caveat, no named citation | Identify each source, edition/commentator and tradition; verify count and membership independently for each list |
| Shakti Peethas: lists/counts/distinctions vary | Existing caveat, no named citation | Identify the particular list and interpretation; keep conflicting traditions separate |
| Upa Peethas: “secondary or associated” classification | Existing explanatory copy, source review pending | Attribute the term/definition and site membership to a named tradition/source; do not universalize |
| Significant Temples: “Content being curated” | No confirmed selection | Owner/editor must approve inclusion criteria and entries. Do not populate a list merely because a temple appears elsewhere |

For **every named place**, history, detailed significance, gallery images,
opening hours, customs and other practical information still need the relevant
sources. Empty fields are not implied facts. Record author/institution, source
title, publication/edition/date, precise passage, claim supported, reviewer and
review date in the editorial working notes before adding a citation.

Two dormant legacy template claims also require attention before any reuse:
Tarakeswar having a historic Kali temple within its complex, and Kalighat Temple
being within The Hindu Mission premises. Neither has evidence in the project.
Current known temple routes use the source-aware pages rather than that legacy
template. Do not reactivate these statements as facts.

### Kali Puja event — preserve approved copy, separate confirmation

| Present claim / content | Current attribution | Needed before making any broader/public claim |
| --- | --- | --- |
| “DEBI SAKTI KALI PUJA 2026” | Approved owner brief | Organizer's approved event identity; not institutional endorsement |
| “A Living Kali Puja Experience from Kalighat, Kolkata” | Approved owner brief | Keep exact copy; separately confirm any advertised delivery/service |
| “Connecting Devotees Across the World” | Approved owner brief / positioning copy | Do not infer an active stream or completed remote rituals |
| 8 November 2026 | Approved brief, not a verified tithi calculation | Organizer date confirmation; named Panjika/publisher, edition, tradition, Kolkata location and exact passage for timings |
| “The Hindu Mission, 32B Harish Chatterjee Street, Kalighat, Kolkata – 700026, adjacent to Kalighat Temple.” | Approved owner brief | Organizer/venue confirmation and permission; verify adjacency independently; institutions remain distinct |
| Programme, ritual times, offerings, availability, illustrative contribution/sponsorship/advertising amounts | Explicitly unconfirmed/demo | Organizer-approved programme and service scope; legal/payment review separately. No amounts become payable here |
| Corpus/referral, recipient eligibility, receipts, tax treatment, technology support | Informational/unconfirmed | Separate recipient/legal/compliance decisions; no tax, receipt or institutional relationship claims |
| Live/prayer/digital offerings | Preview/symbolic only | No physical ritual claim, public posting or stream activation; separate secure implementation review |
| Registration | Paused implementation; outside this phase | Revised user authorization required. Do not edit form/API/schema/tests or use real registrants for this audit |

The event implementation block and its registration dependencies are protected
unchanged during this phase. No public activation or institution endorsement is
implied by this audit.

## Complete current image inventory and usage audit

The public app has **seven raster image assets and one SVG favicon**. The machine-readable inventory is
`src/asset-provenance.ts`. Pixel dimensions below were read from the existing
files; they are not new upload constraints. No standalone generated concept-board
image is present among the current app image files or attached image files.
The mockup sandbox registry currently contains no live mockup components.
Inline Lucide interface glyphs are dependency-provided UI icons, not standalone
temple/deity photographs. Their notices/licences belong in normal dependency
review; they do not supply documentary evidence or replace the approved emblem.

Appearance cannot establish capture method. The three generic JPGs have
**unknown capture/generation origin**, not proven documentary photography and
not confirmed AI artwork. Any future generated concept illustration must be
labelled `generated-concept`, kept separate from documentary photography and never
used as photographic evidence of a named temple, deity depiction, person or event.

| Current filename (relative to `public/`) | Current dimensions / known origin and rights | Current uses and interpretation |
| --- | --- | --- |
| `brand/debi-sakti-approved-master.jpg` | 1254×1254; owner-supplied approved identity. Original creator/general licence documentation unknown/pending | Header/footer on every page; default OG/share image in `index.html` and `PageMetadata.tsx`. Authoritative brand artwork, not a temple photo or the sample board. Frozen: no redraw/recolour/crop/replacement |
| `visuals/hero-temple.jpg` | 1024×1024; creator, source, capture/generation method, depicted institution and licence unknown/pending | Home decorative hero (`.hero:before`); homepage Tarakeswar sample listing card; matching Discover/Search cards from `directory`; Gallery “Temple spaces”. Illustrative only, **not verified Tarakeswar** |
| `visuals/temple-corridor.jpg` | 1024×1024; creator, source, location, capture/generation method and licence unknown/pending | Home editorial panel and Kalighat temple listing card; Discover/Sacred Sites/Search cards; Gallery “Devi traditions”, “Sacred geographies”, “Practices in community”; shared legacy `.detail-art` backdrop on sample practitioner profiles. Not a practitioner portrait or documentary Kalighat photo. Legacy temple/Devi backdrop code is bypassed by current known informational routes |
| `visuals/event-lights.jpg` | 1024×1024; creator, source, event identity, capture/generation method and licence unknown/pending | Home featured-event panel; Discover/Search event listing; Gallery “Festival preparations” and approved event card; decorative about panel on the preserved event page. Not evidence of the approved 2026 event or venue |
| `visuals/kolkata-durga-puja-pandal-user.webp` | 1920×893; user identifies as a red-and-gold Kolkata Durga Puja pandal exterior with visitors; exact pandal, capture date, photographer and broader licence unknown/pending | Home rotating devotional banner only; user-supplied Kolkata Puja photo, not the DEBI SAKTI venue or verified temple documentation |
| `visuals/kolkata-durga-puja-idols-user.webp` | 1920×1272; user identifies as Durga with accompanying deities against a red backdrop; exact pandal, capture date, photographer and broader licence unknown/pending | Home rotating devotional banner only; user-supplied Kolkata Puja photo, not the DEBI SAKTI venue or verified temple documentation |
| `visuals/maa-tara-devotional-user.webp` | 467×980; owner-identified devotional image of Maa Tara; specific shrine/murti, photographer and broader publication rights unknown/pending | `/dash-mahavidya/tara` and `/puja-seva/tara` Page A openings, and `/dash-mahavidya/tara/know-your-deity` Page B; user-supplied devotional image, not verified as a Tarapith or other named-temple photograph; original preserved, lossless WebP display copy without metadata, no crop/retouch |
| `favicon.svg` | SVG with 180×180 viewBox; plain orange rounded square; creator/source/licence unknown/pending | Browser tab favicon from `index.html`. Existing unapproved placeholder, **not** the approved emblem. Left unchanged; owner must approve a technical identity variant separately |

`data.ts` also declares generic images on temple entity records reused in home
cards. The current Sacred Temples/Temples landing renderer does not display those
images. Pancha Debta, Mahavidya, Debis detail pages, named temple/Peetha detail
pages and Significant Temples have **no documentary photographs**. Home Devi
tiles are gradients, not photo assets. Practitioner profiles have no actual avatar
assets. Share controls share the real page URL and use the existing approved-logo
OG metadata; they do not generate separate temple share cards.

No asset may automatically become an image of Adyapeath, Dakshineshwar,
Tarakeswar, Puri Jagannath or another named institution. Even an illustrative
placement alongside a temple name is not evidence; captions and alt text say so.
Unknown rights remain a publication blocker, regardless of how attractive a
prototype picture looks.

### Manifest convention for new images

Add a local file under `public/visuals/` and an `AssetProvenance` entry **before**
rendering it. Use lowercase hyphenated descriptive filenames such as
`subject-view-editorial-id.jpg`; use a named temple in a filename only after image
identity review. Do not rename any existing asset in this phase.

Required metadata: filename, subject, asset type, intended illustrative/documentary
usage, known location or null, creator or null, source, permission/licence,
attribution text, verification state, measured pixel dimensions and permitted
pages/placements. The current listing renderer reads alt text and attribution
from this manifest rather than guessing provenance from filenames.

For unknown facts use null or explicit “unknown/pending”. For photographs retain
the original/capture context privately as appropriate; remove unnecessary EXIF
personal/location data from public derivatives. Obtain identifiable-person
consent where appropriate. Never add sensitive identity documents.

`owner-approved-identity` applies only to the frozen logo's identity approval, not
independent ownership/licence clearance. `source-and-rights-reviewed` requires
documented identity and permission review; no current image has this status.
`permittedPages` is an editorial placement policy, not an authentication or rights
enforcement service. This phase adds no uploads, external image URLs or storage API.

### Preparation recommendations — not enforced image specifications

| Placement | Existing sizing / crop behaviour | Practical preparation target for future approved assets |
| --- | --- | --- |
| Approved logo | Header width 144px/120px by breakpoint, height auto; footer width 150px; square OG original | Keep supplied 1254×1254 master unchanged. Any technical variant requires explicit approval; no new logo |
| Home hero | CSS background `center/cover`, desktop right-side panel and mobile full hero; no enforced aspect ratio | Approximately 2400px wide, e.g. 2400×1600; keep key subjects within a crop-safe central area and test phone crops |
| Listing/gallery cards | Image height 180px; fluid grid width, `object-fit: cover`, centred; **no fixed rendered ratio** | Around 1600×1200 or 1600×1067, with room for varying crop widths; never crop away essential identity evidence |
| Home event / editorial panels | CSS background `cover`; min-height 350px/360px, responsive width; no fixed ratio | Approximately 1920×1280 or 1920×1080 with safe margins |
| Legacy detail backdrop | Min-height 350px; `background-size: cover`; current default alignment not a guaranteed focal point | Avoid adding documentary content here without explicit focal-point/layout review |
| Informational galleries / practitioner avatars | No image component, ratio or upload constraints currently implemented | Plan licensed gallery originals with ≥1600px long edge; future avatar could use 800×800 **only after a component and consent policy are approved** |
| Separate future share card | Not implemented; current share image is the square master | 1200×630 may be practical for a separately approved composition; not a current enforced size or permission to crop the master |

Current files are JPG and SVG. Browser `<img>`/CSS can render JPEG, PNG, WebP and
AVIF, but there is **no upload acceptance/validation service**. Prefer compressed
JPEG/WebP for photos, PNG/WebP for transparency, and only trusted/sanitized SVG
for approved artwork. Preserve a high-quality source separately and review colour,
sharpness, legibility and crop at phone and desktop widths.

## Panjika terminology audit

Current visible calendar/event copy uses **Panjika**. A case-insensitive search
of app/backend/shared source, API specification/schema, scripts and current brief
files found no remaining “Panchang” references in that scope. No blind replacement,
data-contract change, migration or database query was performed. No conclusion is
made about historical Git contents or database records, which were not inspected.
The retired term appears in this audit document itself as a technical discussion,
not as a visible UI label or an API/schema field.

## Outstanding owner/editor decisions

- Select Ganesha and Surya temples, or explicitly keep them unselected.
- Confirm Significant Temples criteria and membership; no invented default list.
- Choose named sources/traditions for Peetha classifications and devotional
  interpretations; approve how conflicting traditions are presented.
- Confirm preferred temple/hill spellings and institutional identities/addresses.
- Confirm event programme, venue permission and Panjika context separately from
  the already-approved title/date/venue copy; do not infer endorsement.
- Supply image originals, creator/source and publication permission; decide
  whether each image is illustrative, generated concept artwork or documentary.
- Approve a favicon variant separately; the current placeholder remains unchanged.
- Keep revised registration requirements separate; privacy/contact/retention,
  authentication/authorization, payments and any live services remain blockers.

## Pre-publication checklist — none of these checks activates publishing

- [ ] Each factual claim has a reviewed source or a visible provided/pending label.
- [ ] Classification lists identify source, tradition, edition and scope; no universal-count claim.
- [ ] Maps destinations identify the intended institution; no fabricated coordinates.
- [ ] Every public image has documented creator/source, identity, permission and attribution.
- [ ] Illustrative/generated artwork cannot be mistaken for temple/event photography.
- [ ] Approved logo is byte-for-byte unchanged; favicon decision is owner-approved.
- [ ] Missing histories, galleries and practical details remain honest empty states.
- [ ] Event facts retain exact approved wording; unconfirmed schedules/services/amounts remain labelled.
- [ ] Mobile menu, Escape, keyboard traversal, visible focus, narrow layouts and shared Mahavidya navigation pass checks.
- [ ] Tests/typecheck/build pass; warnings and untested assistive-technology coverage are disclosed.
- [ ] Registration remains paused until revised authorization; no private records exposed.
- [ ] No public payment, booking, devotional feed, private-data admin or deployment is enabled by this phase.

## Verification record — 21 October 2026

- Workspace typecheck and build passed. Existing non-blocking
  `components/ui/tooltip.tsx` sourcemap-reporting warning remains.
- 29 relevant automated tests passed: 26 informational/provenance/route/contract
  checks plus 3 event-calendar tests. No registration tests were run.
- One browser-only usability pass blocked `/api/**` before navigation. No
  database, account/admin, booking/payment or event-detail/registration route was
  used. The API workflow remained stopped.
- At 320px and 390px, Escape closed the mobile menu both from its trigger and
  from a menu link, restoring focus to the trigger. The trigger case was the
  concrete defect fixed by handling Escape on the containing header.
- Both the main menu and Debis tile reached the same `/dash-mahavidya` route,
  with exactly ten form links. Keyboard Tab/Enter opened Tara's correct detail.
- Skip-to-main, cards and menu links had visible 3px gold keyboard-focus outlines.
- `/devis`, `/dash-mahavidya`, `/dash-mahavidya/tara` (Page A),
  `/dash-mahavidya/tara/know-your-deity` (Page B), `/temples/adyapeath` and
  `/significant-temples` had no horizontal document overflow at 320px or 1440px.
- Adyapeath's user-supplied labels, Tara's pending/no-image fields, Significant
  Temples' curated empty state and `/events`' Panjika caveat were confirmed.
- No captured browser/page errors or failed non-API requests were found.
- These were browser-emulated viewport checks, not a physical Android test or
  full screen-reader/assistive-technology audit.
- Protected source/configuration/original-image fingerprints matched, and the
  event-page implementation block matched its baseline. Build outputs were
  regenerated as expected; registration sources/API/schema/tests were unchanged.
- Before starting the existing managed web workflow, the workflow was stopped
  and its port had no listener. One web start succeeded without a port conflict;
  no runtime configuration changed. No deployment was attempted.
