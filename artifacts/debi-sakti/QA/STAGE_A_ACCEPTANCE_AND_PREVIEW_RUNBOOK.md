# Stage A acceptance record and controlled Preview runbook

**Recorded:** 10 November 2026  
**Status:** Stage A is **not yet accepted**. This record preserves the latest results and the remaining Preview checks. Results marked Passed refer to the scope stated in the evidence column; they do not imply a human-run OTP test.

## Acceptance record

| Journey/check | Result | Evidence and limits |
|---|---|---|
| Guest browsing and reaching Draft Review for the four launch deities | **Passed** | Automated Preview journeys exercised the shared flow. |
| Save → Account → resume/reload for Maa Kali, Maa Tara, Maa Bhabatarini and Maa Adya | **Passed** | Automated journeys used synthetic, programmatically authenticated Clerk sessions; each used synthetic data and the test drafts were deleted. This did not exercise interactive sign-up or email OTP. |
| Package browser cases | **Passed** | Covered cases: Kali Family (3), Tara Single, Bhabatarini Couple, Adya Single. This is not the full package/deity matrix. |
| Full package matrix, including Family (3/4) and Big Family (5/6) on every deity | **Not tested** | Server-side participant-count tests passed; the complete browser matrix did not. |
| Save Draft → Create account uses email address/password and explicitly requests an email code | **Passed** | The installed Clerk SDK supports an app-controlled email-code flow, and the current Preview sign-up page displays email/password. The Save Draft action now uses that flow, omits phone/SMS, and stops with a visible error if Clerk requires a phone field. This does not verify email delivery or OTP acceptance. |
| Real sign-up, email delivery/OTP, and exact preview restoration after verification | **Not tested** | Requires an inbox controlled by the tester. No OTP was received or entered during these checks. |
| Delivery address entry, validation, save and resume in a browser | **Not tested** | Address validation has automated coverage; the browser journey and restoration have not been verified. |
| Delivery address timing after verified preview and at the payment stage | **Not tested** | Payment remains disabled, so this stage cannot currently be exercised. Do not treat address collection during an earlier booking step as satisfying this requirement. |
| Expired/malformed/invalid handoff messages and guest access to an owned-draft URL | **Passed** | Automated Chromium smoke checks showed recovery guidance, an Account link, cleared bad handoff data, and a gate with no booking controls for a signed-out visitor. |
| Signed-in draft-fetch failure, Retry and Account recovery | **Not tested** | The state and error UI have unit-test coverage; the signed-in browser failure/retry path has not been exercised. |
| Maa Tara “Book Your Service” route assertion | **Passed** | SSR route suite: 11/11. The assertion now checks Tara’s existing `/dash-mahavidya/tara` booking route. |
| Mobile Preview load | **Passed** | Screenshot checked at 390 × 844. No app runtime error was visible; the console showed the expected Clerk development-key warning. |

### Automated verification recorded

- Workspace typecheck: **passed**.
- API build and web build: **passed**. The web build emitted non-blocking sourcemap and bundle-size warnings.
- Focused handoff, draft-load, email-sign-up flow, email-verification and draft-validation tests: **32/32 passed**.
- Maa Tara route/page tests: **11/11 passed**.
- Focused saved-draft route and participant-count tests: **2/2 passed**.

## Controlled Preview runbook

The web and API Preview workflows were running when this record was prepared. This preparation did not create an account, save a draft, change data, publish, or deploy.

### Safety rules

1. Use a **new test account and an inbox you control**. Enter the OTP only in the Preview UI; never paste it into chat or this record.
2. Use synthetic participant names, gotras, Sankalp text and delivery details. Do not use real devotee information.
3. Do not submit a booking, attempt payment, or treat a request as confirmed. Those actions remain disabled.
4. In Account, delete only the synthetic test drafts created for this run. Do not delete or inspect other drafts.
5. Record Pass/Fail/Not tested beside each runbook row below. A failed or blocked step is not a pass.

### Test sequence

| ID | Journey to run | Pass condition | Result |
|---|---|---|---|
| A | In a fresh signed-out Preview session, open each deity’s booking flow, enter synthetic data, and reach Draft Review. | Review shows the chosen deity, date, package, participants/Gotras, selections, fulfilment and total; no sign-in is required before Review or prompted until Save Draft. | **Not tested in this controlled session** |
| B | From Review, choose Save Draft, sign up with the test inbox, enter the received OTP in Preview, then return to the flow. | The account activates only after verification and the exact same deity and entered Review details are restored. | **Not tested in this controlled session** |
| C | Save one synthetic draft per deity, open Account, resume each, reload the resumed page, then delete only those test drafts. | Each draft is listed for its owner, resumes with the entered values, survives reload, and can be deleted individually. | **Not tested in this controlled session** |
| D | Exercise Single (1), Couple (2), Family (3 and 4), and Big Family (5 and 6) for each deity. | Correct participant count/order and relationship/Gotra values appear through Review; no invalid package count proceeds. | **Not tested in full** |
| E | Include Common Gotra “Other” text, “Don’t Know,” and an individual override in synthetic participant cases. | Common Gotra applies to participants; the override affects only its participant and all values survive save/resume. | **Not tested in the full browser matrix** |
| F | After verified sign-in, select delivery and exercise address validation and resume. | Address is requested only at the approved payment-stage point, required fields validate, and the entered address is restored. No delivery fee is added. | **Blocked / Not tested** — payment is disabled, so the agreed payment-stage timing cannot be reached. |
| G | With the signed-in test account, make one owned-draft fetch fail temporarily in the browser, then use Retry and Account recovery. | The editor stays locked, the failure is visible, Retry can recover, and Account remains available. | **Not tested in browser** |
| H | In a separate signed-out Preview session, use an expired or malformed handoff and try a saved-draft URL. | Safe recovery text appears; no private draft fields render; Account is linked. | **Passed** in automated Chromium smoke checks |

**Stage A acceptance remains pending** until the real email-verification return, full package/Gotra/deity matrix, delivery-address timing/restoration, and signed-in fetch-failure/retry checks have recorded results. Keep booking submission and payment disabled until their separate approvals and prerequisites are met.

## Update: Save Draft email sign-up correction

The Save Draft **Create account** action now uses an app-controlled Clerk sign-up request containing only email address and password, then explicitly requests `email_code` verification. A successful, verified email is required before activating the Clerk session. No mobile field or SMS branch is used; if Clerk reports a phone field as mandatory, the flow stops with a visible configuration error rather than requesting SMS. The standard sign-in action and `/sign-up` route were not changed. The encrypted handoff is still prepared before sign-up and restored when the verified Clerk identity becomes active.

The current Preview showed the standard Clerk email/password sign-up page, and the installed SDK exposes the required custom email-code methods, so no dashboard setting change was needed for this code path. No account was created and no real verification email or OTP was sent during implementation. Live delivery and end-to-end restoration after a real OTP remain **Not tested**.
