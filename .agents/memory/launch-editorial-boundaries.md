---
name: Launch and editorial boundaries
description: Informational-first rollout, approved event facts versus unverified claims, and safety prerequisites.
---

The user authorized a database-backed booking-request/status workflow for the common Deity Page A, with payment separate and disabled. The current implemented capability is private account-backed saved drafts only; saving a draft is not a submitted/confirmed booking and creates no booking reference. Do not add request submission or staff status changes without the required approved service terms, staff authorization and complete server-side workflow.

**Why:** The user approved secure saved drafts and separately authorized a future booking/status workflow, while prohibiting any implication of confirmation or payment before those workflows exist.

**How to apply:** Keep draft retrieval restricted to the authenticated owner, calculate catalogue prices on the server, and preserve the draft-only consent boundary. Never generate a booking reference or confirmation for a draft. Keep payment disabled and the Kali Puja event-registration flow untouched.

The owner approved storing participant names, relationships, gotras, Sankalp and puja selections in authenticated saved drafts under the saved-draft privacy notice. A draft expires at the earlier of 90 days after last activity or the end of its selected puja date; show the in-account reminder seven days before that effective expiry, or promptly if fewer than seven days remain. Outbound email stays disabled.

**Why:** The owner approved the 90-day inactivity limit and later required drafts not to remain available beyond their selected puja date, with the existing in-account reminder based on the resulting earlier expiry.

**How to apply:** Treat the puja date as inclusive through its end in Asia/Kolkata; expire at 00:00 Asia/Kolkata on the following date. Keep server calculations authoritative for serialization, access, cleanup and reminder timing. Keep access account-scoped and deletion confirmation explicit. Defer outbound email until the owner chooses DEBI SAKTI's permanent domain and verifies its sender identity; never use a SayHumba or Vikshu Foundation domain as DEBI SAKTI's sender.

For common Deity Page A, Tuesday and Saturday are the only currently configured Special Day Puja dates. On a marked date, keep Regular Puja selected by default but pause package selection and downstream booking controls until the devotee explicitly selects Special Day Puja or changes to an ordinary date; an ordinary date restores Regular Puja. The active category, not the weekday alone, determines prices used in totals and review. On a marked date with Regular active, participation buttons show clearly labelled provisional Special Day price previews, but Regular rates remain active. Special Day rates provisionally apply the 150% rounded-up rule to the package, fixed-price Arpan and fixed-price Dan/Seva offerings, plus configured contribution minimums; devotee-entered Dan/Viksha amounts stay unchanged. The maximum advance window is three calendar months, with no added minimum lead time.

**Why:** The owner specified the marked-date gate, category choice and rate rules while explicitly keeping Special Day prices provisional rather than finally approved.

**How to apply:** Keep other weekdays unmarked, leave the calendar and Special Day category control available while gated, distinguish preview prices from active category prices, label provisional calculations clearly, and do not introduce an additional minimum booking lead time or turn provisional rates into approved pricing.

Private event registration can be tested with synthetic development contacts without connecting the demo account/admin to private records. Public collection remains blocked while the owner-confirmed deletion contact, retention duration and deletion process are missing.

**Why:** A functioning database does not make a placeholder privacy contact actionable, and the registration phase did not authorize publishing or enabling private-data administration.

**How to apply:** Keep development persistence tests clearly separate from public activation. Do not remove the privacy gate merely because insertion and confirmation tests pass.

Registration changes require revised explicit user authorization. Informational/editorial work must not change the registration form, API, migration or related tests, or connect the demo admin to private records.

**Why:** The user froze registration at its current implementation while authorizing a separate informational quality phase.

**How to apply:** Scope shared-page changes away from registration logic and verify protected registration sources remain unchanged; do not use informational work to advance registration.

The top-right Profile and Account entry points, and User’s Community, are intentionally informational previews, not shortcuts into the legacy browser-local account demo.

**Why:** The owner approved a balanced devotional/community home while explicitly withholding authorization for authentication, private-data access and public social features.

**How to apply:** Keep devotion and daily reflection ahead of illustrative community readings and approved events. Do not turn sample readings into purported member activity, or connect the new profile entry to demo credentials, registration history or admin data. Banner promotion windows and daily reading selections are editorial choices, never Panjika/tithi evidence.

Profile is for personal identity, preferences, privacy and communication consent; Account is for Bhakta service activity and records. Keep those concepts separate even after secure backend services are approved.

**Why:** The owner explicitly finalized this separation. Communication preferences belong to Profile, while actual service notifications belong to Account.

**How to apply:** Do not import legacy browser-local names, orders or bookings as real records. Payment success, booking confirmation, puja scheduling/completion and prasadam dispatch/delivery must remain independently confirmed states; none implies the others. Media access requires an included entitlement and server-side authorization, not merely a payment or registration.

Approved Kali Puja title, date and venue come from the user's event brief, not from a verified Panjika. Do not describe these approved facts as invented demo facts. Unverified timetables, offerings, amounts and institutional relationships remain unconfirmed.

**Why:** The user distinguishes approved event information from unreviewed ritual/calendar or institutional claims.

**How to apply:** Keep The Hindu Mission distinct from adjacent Kalighat Temple. Do not invent histories, coordinates, temple selections, citations or a universal Peetha count. Pending editorial/source verification is preferable to fabricated detail; name the source/tradition/location before asserting Panjika-derived timings.

Generic prototype imagery must not be assigned as verified photography of a named temple, person or event. Unknown origin means unknown: visual appearance does not establish either photographic capture or AI generation.

**Why:** The user explicitly requires image-provenance readiness without misrepresenting concept artwork or generic temple scenes as documentary evidence.

**How to apply:** Require identity, creator/source and permission review separately. Owner approval of the frozen logo establishes the approved identity, not a general licence for unrelated images.

Generated concept art may appear in a gallery only when the owner explicitly requests temporary visualization. Label it in the UI as illustrative and register it as generated concept/placeholder; never imply the depicted temple, ritual or people are documentary.

**Why:** Temporary art is useful for layout review only when viewers can distinguish it from verified devotional or temple photography.

**How to apply:** Keep concept art separate from approved devotional assets, use accurate alt text, and retain clear on-page and manifest provenance until approved imagery replaces it.

The owner identifies the supplied pandal-exterior and idol-group photographs as Kolkata Durga Puja imagery, not documentation of the DEBI SAKTI event, its venue or a named temple. Treat these as undated editorial devotional features, not evidence that Durga Puja is occurring on the viewer's current date.

**Why:** The owner explicitly authorized these actual photographs for the rotating banner but supplied no confirmed pandal identity, calendar source or general publication licence.

**How to apply:** Retain user-supplied attribution and rights-review limits. Keep originals intact, remove embedded metadata from public display derivatives, and do not reuse the Kali Puja promotion window as a Durga Puja observance period.

Submitted puja requests are immutable, owner-scoped snapshots created from a saved draft after fresh server validation and quote calculation. Their initial booking status is Pending Verification and payment status is Not Started; submission does not verify availability, confirm a booking, or take payment. The source draft remains separate and is not changed by submission.

**Why:** The owner authorized the request-submission API as a separate milestone step and explicitly prohibited treating unverified availability or payment as completed.

**How to apply:** Keep booking and payment states independent, return a reference only after the database transaction commits, replay same-key retries atomically, and do not connect puja submissions to the Kali Puja event-registration data or endpoint. Keep the user-facing submit flow and admin status workflow separate until their own authorized implementation steps.

A source check can establish that an institution reports a belief; it cannot prove the supernatural event or turn a tradition into universally verified history. Keep those two meanings visibly separate.

**Why:** The user requires claim-level source attribution and a clear distinction between institutional accounts, traditional beliefs and unsupported copy.

**How to apply:** Check the exact passage before citing it. Label institutional histories as attributed accounts and legends/spiritual experiences as tradition, not proven events. Do not automatically extend a temple's source check to related deity pages or image rights.

The owner supplies and approves informational-page content, wording, order, images and captions. Do not research, compose, summarize, rewrite, expand, or editorially select devotional or factual page copy without explicit approval; use a neutral not-yet-provided state for gaps.

**Why:** The owner explicitly reserved content authority to themselves and corrected a page after agent-authored research material was presented as public copy.

**How to apply:** Keep any existing source or verification metadata in its editorial-governance role, not as prominent research-page content. Preserve approved wording and assets verbatim; add only neutral empty states where the approved material does not populate a section.

Keep the ten owner-approved Mahavidya short descriptions verbatim as introductory devotional summaries, not exhaustive doctrine or guaranteed outcomes. Add scholarship and named interpretations separately rather than replacing those introductions.

**Why:** The owner explicitly distinguishes approved introductory copy from source-backed historical/iconographic notes and tradition-specific interpretations.

**How to apply:** Attribute each added note to its actual source and scope. A museum object's date is not a deity's origin date; a publisher catalogue is not proof that the full book was reviewed. Peetha counts/mappings require named texts and editions, not inferred equivalences.

Keep each deity/temple experience split between Page A operational services and Page B “Know Your Deity” information. Page A owns package/service choice, Arpan/Seva, bill calculation, booking and payment; Page B is a continuous informational page and must not duplicate transaction controls. Regular Puja and Special Day Puja share the same edit/review stages: show live summaries during editing and the consolidated read-only summary only after an explicit review action, never alongside the editor. Category affects pricing, not page architecture.

**Why:** The owner approved this two-page architecture to separate devotional/editorial content from operational transactions, and requested identical Regular/Special Day page architecture with one authoritative review summary.

**How to apply:** Link between the experiences only through existing, accurately labelled destinations. Keep edit and review views mutually exclusive for both categories without resetting state; change only applicable pricing by category. If the operational route is still a preview, say so; do not make the informational page imply a live booking, payment, or service.

Promotional artwork placed on a deity's service page does not establish that the depicted deity or subject is an approved service there. Keep unconfigured promotion details neutral, disable booking until the service is approved and supported, and label an item “Advertisement” or “Sponsored” only when its paid status is confirmed.

**Why:** The owner explicitly approved a Kali Puja/Mahalakshmi specimen creative on Maa Tara Page A while prohibiting any claim that it is a verified Maa Tara service or a paid ad without confirmation.

**How to apply:** Preserve the supplied creative unchanged, record its provenance/rights status, clearly state when associated service details are not configured, and do not infer prices, dates, availability, or booking from the artwork.

Treat the IMD/PAC Rashtriya Panchang as an authoritative reference, not automatically as a reusable app feed. Its public pages have no Panchang API or explicit reuse license identified here; PAC separately lists a Data Service/rate chart, and its disclaimer does not warrant copyright-free use.

**Why:** Public availability does not itself grant permission to automate or republish the data, and the page's central-station/four-metro coverage does not satisfy arbitrary city-specific readings.

**How to apply:** Keep affected readings and observance dates unavailable until an approved API, licensed data supply, or validated calculation provider is connected. Do not present demo dates as live; preserve the official IMD link as a reference.

When saved drafts begin storing a new sensitive information category, version the privacy notice and require renewed affirmative consent before older drafts can be saved again; prior consent does not automatically cover newly collected data.

**Why:** Consent to store devotional and participant details does not automatically extend to newly collected recipient contact and delivery-address data.

**How to apply:** Keep the notice version in the draft payload, compare it when resuming older drafts, and request consent again before the next save. Preserve the draft data while consent is pending.

Initial public launch is intended to have two separate online-paid transactions: Puja booking (Option B: payment success, then admin confirmation) and optional Samagri purchase. Minimum Samagri is included in every Puja price; separately purchased Samagri is home-delivery only, initially with zero delivery charge followed by a configurable charge immediately after launch. Gateway uncertainty remains pending until reconciled; the approved 15-minute reservation plus up-to-30-minute verification grace is a working policy, not a guarantee. The full product decisions and open gates are in the DEBI SAKTI master product specification.

**Why:** The owner approved separate Puja and Samagri payment lifecycles, non-confirming payment success, and specific initial operations while leaving provider, privacy, availability and implementation gates open.

**How to apply:** Keep payment, booking confirmation, Samagri inventory/order status and refunds independent. Do not activate payment or submission merely because the product scope is approved; first close the documented approvals and operational tests.
