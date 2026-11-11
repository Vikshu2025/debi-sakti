# DEBI SAKTI Master Product & Architecture Specification

**Document status:** Product and architecture requirements; not authorization to build or activate every described capability.
**Scope:** Four-deity Puja and Samagri launch requirements, agreed address handling, and planned post-launch expansion.

### Decision record — 2026-11-11

This dated record consolidates the user-approved initial-launch transaction and operations decisions from the latest product discussion. These decisions define intended launch behavior; they do not mean the flows are implemented, tested, approved for production, or enabled. Existing product decisions elsewhere in this specification remain in force unless this record explicitly clarifies them.

Status labels used below:

- **USER-APPROVED** — explicitly approved product direction or working policy.
- **RECOMMENDATION NOT YET APPROVED** — a suggested implementation or operational choice that still needs a decision.
- **OPEN ITEM** — a dependency or policy decision still required before the relevant capability can launch.

## 1. Purpose and status conventions

This document is the product reference for the current DEBI SAKTI launch scope and its intended extensions. It distinguishes:

- **Initial public-launch scope** — four-deity Puja booking with online payment and administrative confirmation, plus optional, separately paid Samagri orders with online payment and domestic delivery within India only. Overseas physical delivery is not available at launch. This is approved product scope, not a claim that these capabilities are implemented or launch-ready.
- **Current development scope** — the four-deity shared Puja preview and address-free saved-draft experience described below.
- **Implemented but gated** — code or data structures that exist but are deliberately unavailable for real customer use.
- **Planned / deferred** — approved direction that requires a later implementation and its own readiness checks.
- **Open / approval required** — a policy, commercial, legal, provider, or operational decision not yet approved.

Architecture requirements do not by themselves authorize production deployment, collection of new personal data, booking submission, payment, or operation of a marketplace.

## 2. Product principles

1. Keep devotional information, service requests, product purchases, and community activity distinct in both user experience and data access.
2. Use one platform identity—the immutable Clerk account ID—across DEBI SAKTI modules. Do not create duplicate customer identities.
3. Keep module records logically separate and grant each module only the access it needs.
4. Keep guest browsing and Puja Draft Review available without registration. Authentication is required for protected account actions such as saving a draft.
5. Do not describe a draft as a booking, a submitted request as confirmed, or a payment as successful unless the relevant independent state has actually been reached.
6. Do not claim service/date availability is verified without an operational availability source.
7. Keep the separate Kali Puja 2026 event-registration flow outside Puja booking and marketplace order systems.

## 3. Current Puja services, packages, and Samagri

### 3.1 Four-deity shared journey

The launch set is exactly:

| Deity | Canonical slug |
|---|---|
| Maa Kali | `kali` |
| Maa Tara | `tara` |
| Maa Bhabatarini | `bhavatarini` |
| Maa Adya | `adya` |

Each deity uses the same Page B “Book Your Puja” flow, package structure, offering catalogue, pricing rules, and booking rules. Only the deity profile image and deity-specific identity/content differ. Each deity retains its own Page A “Know Your Deity” information.

### 3.2 Participation packages

Current configured Regular Puja display values are:

| Package | Participant count | Current configured Regular display |
|---|---:|---:|
| Single | 1 | ₹999 |
| Couple | 2 | ₹1,499 |
| Family | 3–4 | ₹1,899 |
| Big Family | 5–6 | ₹2,399 |

These are the current application catalogue values, not a substitute for a separately approved launch price review.

### 3.3 Arpan and Dan/Seva catalogue

The shared booking flow currently contains these configured Arpan choices:

| Arpan choice | Current configured Regular amount or stated worth |
|---|---:|
| DEBI SAKTI Basic Arpan Basket | ₹369 stated worth; one complimentary basket per Puja package; additional units currently ₹369 each by server default |
| Pranami Arpan to Pujariji | ₹501 minimum |
| Red Garland | ₹147 |
| Mustard Oil | ₹147 |
| Black Sesame Seeds, Black Urad & Mustard Oil | ₹147 |
| Coconut | ₹147 |
| Fruit Basket | ₹258 |
| Sweet Prasad | ₹258 |
| Bhog | ₹369 |
| Bastra (Shari) | ₹963 |

Current fixed-price Dan/Seva choices are Jeeva Seva (₹258) and Prasad Seva (₹963). Dan/Viksha is a user-entered contribution; the entered amount is not multiplied by the Special Day rule. The application currently validates it as zero or a positive amount with up to two decimal places.

**USER-APPROVED — complimentary Basic Arpan Basket launch promotion:** Every Puja package includes one DEBI SAKTI Basic Arpan Basket, stated worth ₹369, at no extra charge to the devotee. The ₹369 is the basket's stated worth, not a separate charge; do not add it to the Puja total or charge it separately. The devotee's choice in the existing “Items Delivery / Use Details” control determines the basket's destination/use. The basket is not automatically delivered to the devotee or automatically offered to the Pujariji. Keep this complimentary basket distinct from Minimum Samagri included in the Puja price and optional, separately purchased additional/enhanced Samagri.

**USER-APPROVED — Arpan quantities and complimentary allowance:** The basket is included automatically. A devotee choosing a total basket quantity of one pays nothing for it; each quantity above one is charged at the currently applicable Basic Arpan Basket unit price. The current regular unit-price default for additional baskets is ₹369, subject to owner revision. Every separately priced catalogue Arpan item has its own quantity; its subtotal is its validated quantity multiplied by its applicable unit price. The first complimentary basket is never included in the payable Arpan subtotal, and no basket is charged twice. Pranami remains an amount-based contribution with its existing minimum, not a unit-priced catalogue item.

The application enforces a per-item safety range of 0–20 for optional catalogue Arpan quantities and 1–20 for Basic Basket total quantity, because one basket is automatic. This is a technical abuse/validation limit, not an additional price or package rule. Server-side validation is authoritative; the server calculates the quote, quantity breakdown, Arpan subtotal, and grand total. Saved drafts persist the numeric quantities and restore them for review. Legacy drafts with the old basket checkbox normalize to a total quantity of one (the automatic complimentary basket), regardless of the old checkbox value; no paid extra is inferred. Legacy selected catalogue IDs normalize to quantity one. The server recalculates their quote, so an old selected basket is not accidentally charged again.

**Controlled price configuration:** No existing in-app administrator price editor is available. The additional-basket regular unit price is therefore controlled server-side by `PUJA_BASIC_ARPAN_EXTRA_UNIT_PRICE_INR`, with a safe default of ₹369 when unset. An authorized Replit project administrator can revise this environment variable and restart the API Server; ordinary devotees cannot edit it. Invalid values make Arpan pricing unavailable rather than silently using a different price. On Special Day Puja, the existing provisional rounded-up 150% rule is applied to the configured regular additional-basket unit price; it does not change the free allowance or the basket's stated worth. This configuration is not a live checkout or payment activation.

The values above describe the current configured interface. They do not establish that service availability, fulfilment, or final production pricing has been approved.

### 3.4 Minimum and additional Samagri

**USER-APPROVED — India-only physical-delivery boundary for the initial stage:** Physical Samagri delivery is available only to a destination address within India. Overseas shipping is not available in the initial stage because international charges may be extremely high and could exceed the amount received for a Puja service. Eligibility is determined by the delivery destination being in India, not by the devotee's nationality or country of residence. Overseas devotees may still use Puja services under the same booking and administrative-confirmation rules; no physical Samagri may be shipped overseas at launch. The temple-arranged Minimum Samagri option remains available where applicable.

**USER-APPROVED — Minimum Samagri for Puja:** Every Puja booking includes the cost of Minimum Samagri in the Puja booking price. It is not a separate mandatory checkout charge. DEBI SAKTI provides this Samagri for every Puja. If the devotee does not request physical delivery, DEBI SAKTI arranges it at the temple for the priest. If the devotee requests delivery, the Minimum Samagri may be delivered to the devotee's confirmed domestic Indian address.

**USER-APPROVED — additional/enhanced Samagri:** Optional additional or enhanced Samagri is separately priced, purchased as a separate transaction, and paid online. Initial fulfilment for separately purchased Samagri is home delivery within India only; there is no temple-collection option and no overseas shipping. Initial domestic delivery charges are zero. The platform must not make a permanent free-delivery promise: a domestic delivery charge is intended to be introduced immediately after launch, separately calculated, administrator-configurable, and clearly disclosed before payment.

Domestic delivery fees/rules and any future overseas shipping fees/rules are separate policy and configuration domains. Do not use domestic fee settings as overseas rates, infer international serviceability, or offer overseas delivery at launch.

Samagri included in a Puja booking and separately purchased Samagri must be distinguishable in the catalogue, quote, transaction records, payment status, fulfilment and history. The separately purchased Samagri order must not be represented as part of the Puja booking lifecycle.

### 3.5 Date and category rules

- Tuesday and Saturday are the only currently configured Special Day Puja weekdays.
- A marked date does not automatically change the selected category. The user must explicitly select Special Day Puja or choose an ordinary date to continue.
- Special Day prices are provisional: 150% of fixed Regular prices, rounded up to the next whole rupee. The rule applies to package prices, fixed-price Arpan and fixed-price Dan/Seva, and configured minimum contributions. User-entered Dan/Viksha amounts remain unchanged.
- Special Day prices must be labelled provisional until final approval.
- The maximum advance-booking window is three calendar months. This does not create a minimum lead-time rule.
- Date markings and provisional pricing do not mean availability has been checked.

### 3.6 Current operational status

The four-deity Book Your Puja flow supports preview and saved-draft work. Drafts retain the fulfilment preference but must not contain a delivery address. Booking submission, confirmation, payment, and live fulfilment remain disabled pending their separate approvals and operational dependencies.

The separate general service directory currently includes illustrative/demo entries such as Devi Puja, Sankalp & Archana, and Kriya. They are not live service bookings. The general sample shop/cart is also a prototype, not a production marketplace.

### 3.7 Initial public-launch transaction scope

**USER-APPROVED:** Initial public launch is intended to support both (a) a Puja booking transaction and (b) a separate optional Samagri purchase transaction. Both require online payment. They must have separate records, references, payment states and lifecycles, even when associated with the same devotee or Puja. A Samagri purchase is optional; Minimum Samagri is included in every Puja booking price as described above. Any physical Samagri delivery at launch is domestic to an address within India only; overseas devotees may still use Puja services under the normal booking rules, but overseas shipping is unavailable.

This is a product-scope decision, not permission to enable booking submission or payment now. The current implementation status remains as stated in §3.6 until the privacy, support, retention, payment-provider, operational and acceptance gates in this specification have been closed.

## 4. Address architecture

### 4.1 Address-free draft boundary

Draft creation, Draft Review, save, resume, and authentication handoff remain address-free. A draft may store the selected fulfilment preference only:

- “Delivered to you”
- “Offer at Temple”
- “Distressed People”

No recipient name, mobile number, street address, PIN code, delivery instructions, saved-address ID, or address snapshot belongs in a draft, review summary, draft list, resume response, or guest-to-account handoff. Choosing either “Offer at Temple” or “Distressed People” must not request an address.

The selected option also controls the complimentary Basic Arpan Basket: “Delivered to you” makes it part of the confirmed domestic delivery; “Offer at Temple” arranges it for an offering at the temple on behalf of the devotee using the existing temple/Pujariji operational arrangement; “Distressed People” allocates it to the distressed people beneficiary arrangement. Do not infer a destination/use from the booking or package alone.

### 4.2 Optional reusable Profile addresses

Profile addresses are optional and are not part of registration. An authenticated user may add, label, list, edit, and delete multiple reusable Profile addresses. Each address belongs to the Clerk account ID of its owner.

**USER-APPROVED — platform-wide Saved Addresses:** Profile provides one shared Saved Addresses facility that a user may reuse across Puja bookings, Samagri purchases, and future marketplace or other physical-delivery services. This shares the address source, not transaction records or access: each service remains logically separate and may use an address only for its own authorized transaction. Address collection is shown only when a transaction requires physical delivery; digital services and fulfilment choices that do not require delivery must not request an address. A Preferred Address may be suggested only in a transaction that requires physical delivery. A suggestion is never a silent selection or confirmation: for every transaction, the user must review and explicitly confirm the address, and may choose another saved address or enter a one-time address. On confirmation, create a separate, protected, transaction-specific address snapshot that is immutable after confirmation. Later Profile edits or deletion must not change an active or historical transaction snapshot. These rules apply across Puja, Samagri, and future physical-delivery services, subject to each service's approved delivery, privacy, retention, and legal gates.

- Users may explicitly mark a saved address as Preferred through Profile management.
- A Preferred designation is explicit Profile state. It may guide a suggestion only where physical delivery is required; it never selects or confirms an address for any transaction.
- Profile addresses remain available until the user deletes them or closes the account, subject to applicable legal/statutory obligations. Account closure must remove Profile addresses through a defined, verifiable process where deletion is permitted; retain only information that an approved legal obligation requires, separately restricted. The exact account-closure and exception process remains pending approval.
- Profile addresses must not be automatically included in drafts or shared with Community, merchants, or service providers.

**Current implementation status:** Profile address schema, API, and development UI exist, but the feature is fail-closed and not enabled. A dedicated Profile-address encryption key and development enable flag are absent. Preferred-address marking, cross-service reuse, and transaction-specific address selection/confirmation are approved requirements but are not currently implemented.

### 4.3 Checkout-only address collection

Address collection is limited to the checkout for a transaction that requires physical delivery. Do not show an address form for digital services or non-delivery fulfilment choices. The shared Profile Saved Addresses facility may be offered for each eligible transaction under §4.2, but its use remains subject to the approvals and implementation gates in this specification.

For a Puja, address collection occurs only at the future Puja checkout/payment stage, and only when the user selected “Delivered to you.” At initial launch, that delivery option is available only when the confirmed destination address is within India. Eligibility depends on the destination, not the devotee's nationality or residence. Overseas devotees may still use Puja services subject to the same booking and administrative-confirmation rules; they must use the temple-arranged Minimum Samagri option where applicable because physical Samagri cannot be shipped overseas at launch. Address collection does not occur while browsing, filling the booking editor, creating or reviewing a draft, saving, resuming, or completing authentication. A separately purchased Samagri order is home-delivery within India only at launch and therefore needs its own confirmed domestic order destination at checkout; there is no temple collection or overseas shipping.

The same “Delivered to you” choice also sends the complimentary Basic Arpan Basket to the devotee's confirmed domestic address, together with other selected items applicable to that same delivery. When it can be consolidated with those items, do not create a separate basket delivery or shipment, or impose a separate basket-specific delivery charge. “Offer at Temple” arranges the basket for an offering at the temple on behalf of the devotee using the existing temple/Pujariji operational arrangement; “Distressed People” allocates it to the distressed people beneficiary arrangement. The basket must not default to home delivery or a Pujariji offering without the devotee's selection.

Domestic delivery eligibility, fees and operational rules must be configured separately from any future overseas shipping eligibility, fees, taxes and rules. Overseas delivery is unavailable at launch and must not be offered or implied by a generic delivery option.

At checkout:

1. Only for a transaction that requires physical delivery, if the user has explicitly marked a Preferred address, it may be suggested. Otherwise, suggest the only saved address when there is exactly one; when there are multiple saved addresses and none is Preferred, let the user choose without silently selecting one. A suggestion or selection is not confirmation.
2. The user reviews and explicitly confirms an address for the specific transaction.
3. If the user has no saved address, show address entry. If multiple saved addresses exist, allow choosing among them. Also allow a one-time address.
4. Provide “Change address.” A transaction-specific change must not update a Profile address automatically.
5. When entering a new address, provide an explicit optional “Save as my profile address” action. Save to Profile only after the user opts in.
6. The server resolves a submitted saved-address ID under the authenticated owner. It must not trust client-supplied address fields when an existing saved ID is selected.
7. Once confirmed, copy the selected address into an independent, protected snapshot for that transaction and treat the confirmed snapshot as immutable. Puja bookings, Samagri purchases, and future marketplace/physical-delivery transactions must not share or overwrite one another's snapshots. Later Profile edits or deletion must not alter an active or historical snapshot.
8. Validate that the confirmed delivery destination is within India for initial-stage physical delivery. Do not use a user's nationality or residence as a substitute for destination validation. Keep domestic delivery rules and charges separate from any future overseas shipping policy/configuration.

### 4.4 Retention, encryption, and access

- Profile addresses and transaction-specific delivery-address snapshots are separate data sets, with separate encryption keys and independent lifecycle policies.
- **PROPOSED — pending CA/legal review and final owner approval; not legally approved:** retain an encrypted transaction-specific delivery-address snapshot for 30 days after confirmed successful delivery, then delete it through a verifiable automated process. Do not implement this as a final retention rule or activate address collection until the required reviews and approval are complete.
- The proposed deletion deadline does not apply while a delivery issue remains unresolved, a dispute or refund is in progress, or an applicable legal/statutory obligation requires retention. Any exception must have a documented basis, scope, owner and review/end condition; retain only the address information necessary for that exception. Keep financial records separate and retain only the financial information required for their approved purpose; retaining financial records does not by itself justify retaining a full delivery address.
- Profile addresses remain until user deletion or account closure, subject to applicable legal/statutory obligations. Profile-address retention must not be inferred from the saved-draft expiry period.
- Deletion must be verifiable and auditable without recording address content. Record the relevant transaction or address-record identifier, deletion trigger, timestamp, actor or automated process, outcome, and any exception basis; do not put recipient names, address lines, PIN codes, or other address content in the deletion audit.
- The automated deletion design must account for encrypted backups and replicas: define when expired copies are purged, how deletion is re-applied after a restore, and how completion is verified. Backup handling must not silently extend the approved retention period.
- Keep encryption keys distinct for Profile addresses and transaction snapshots. Before activation, document controlled provisioning, access, versioning, rotation, backup/recovery, and retirement/destruction procedures, including how key loss or rotation failures are detected and handled without returning empty or silently unreadable address data.
- Customers can access only their own Profile addresses and transaction snapshots. Administrators do not automatically receive address access. Any future fulfilment-staff access requires separately approved least-privilege roles, assigned-purpose limits, minimum necessary fields, time-bounded access where practical, access logging and review, and a defined retention process. Log access without duplicating address content into audit records.
- Support contact, final address privacy notice, consent wording, retention rules, account-closure handling, and applicable CA/legal review remain pending. Do not activate address collection until the relevant decisions, safeguards, and approvals are complete.

### 4.5 Internal draft: Delivery Address Privacy Notice and transaction confirmation

The following preserves the proposed user-facing notice and transaction confirmation wording for eventual checkout review. It is not approved for display or activation. The transaction confirmation and optional Profile-saving choice are separate; the Profile-saving checkbox must not be pre-selected.

#### DEBI SAKTI

#### Delivery Address Privacy Notice

**Status: Internal Draft — Pending CA/Legal Review and Final Owner Approval**

##### 1. When we collect your delivery address

DEBI SAKTI requests a delivery address only when you select “Delivered to you” for a service or purchase that requires physical delivery.

We do not require a delivery address when you select:

- Offer at Temple
- Distressed People
- A digital service or other non-delivery option

At launch, physical delivery is limited to eligible addresses in India.

##### 2. Why we use your address

Your delivery address may be used for:

- Arranging and completing delivery of the items associated with your transaction.
- Coordinating delivery and resolving delivery-related issues.
- Responding to relevant customer-support enquiries.
- Maintaining the transaction record where necessary for applicable business, accounting or legal obligations.

##### 3. Saved addresses and your choice

You may optionally save an address in your DEBI SAKTI Profile for future use.

A Preferred Address may be suggested to you, but it will never be automatically selected or confirmed. You must review and confirm the address separately for each transaction.

You may also enter a one-time address without saving it to your Profile.

##### 4. Transaction-specific address record

When you confirm an address for a transaction, a separate transaction-specific address record is created.

Changing or deleting an address in your Profile will not automatically change the address already associated with a transaction.

##### 5. Retention and deletion

Profile addresses are intended to remain until you delete them or close your account, subject to applicable legal and statutory obligations.

For transaction-specific delivery addresses, DEBI SAKTI is considering a standard retention period of 30 days after confirmed successful delivery.

This period is proposed and not yet approved or active. Different handling may be necessary for unresolved delivery issues, disputes, refunds or applicable legal and statutory requirements.

The final retention and deletion policy will be published after the necessary review and approval.

##### 6. Access and security

Address information is intended to be protected through access restrictions and appropriate security safeguards.

Customer access is limited to the customer's own address information. Any future access by authorised fulfilment personnel or service providers will require separately defined permissions, purpose limitations and access auditing.

The final notice will describe the approved operational and security arrangements.

##### 7. Your choices and requests

You may manage saved Profile addresses through the available Profile controls.

The process for account closure, deletion requests and any applicable legal-retention exceptions will be described in the final approved policy.

##### 8. Responsible entity and support

Responsible legal entity / Data Controller: [To be confirmed]

Privacy and address-related support: [Approved support email or contact to be inserted]

Privacy policy URL: [To be confirmed]

#### Proposed Transaction Address Confirmation

**Mandatory transaction confirmation checkbox**

“I have reviewed and confirm that the delivery address displayed above is accurate for this transaction. I understand that it will be stored as a transaction-specific record and used for delivery and related support in accordance with the Delivery Address Privacy Notice.”

**Optional Profile-saving checkbox**

“Save this address to my DEBI SAKTI Profile for possible use in future transactions.”

The optional Profile-saving checkbox must not be pre-selected.

**Important:** Transaction address confirmation and optional Profile saving are separate choices. This wording is a product-design draft, not a determination of the applicable legal basis for processing personal information.

### 4.6 Current address implementation status

The development project has a separate Profile-address table and owner-scoped API, plus an encrypted booking-address snapshot foundation. Both are gated; checkout does not use Profile addresses, and booking submission/payment remain disabled. The development Profile-address table is additive and currently empty. No production migration or data operation is authorized by this specification. These foundations do not enable overseas delivery; launch-stage physical destinations must be in India.

## 5. Platform identity, modules, and extensibility

### 5.1 Shared identity and common capabilities

Use the immutable Clerk account ID as the single DEBI SAKTI platform user identity. It is the shared authentication key for Community, Profile, Puja, future marketplace activity, and future services; do not create a second identity registry.

Shared capabilities may include authentication, Profile, saved addresses, permission checks, audit events, and notification preferences. The Profile Saved Addresses facility is shared for reuse across physical-delivery services, but each transaction requires its own address review and explicit confirmation and retains its own protected snapshot. Sharing a capability does not merge the underlying service records or grant one module access to another module’s personal data.

### 5.2 Modular capability boundaries

The long-term architecture should support distinct, contract-based capabilities:

- Service catalogue and service-provider directory
- Product catalogue and merchant directory
- Inventory
- Cart
- Marketplace orders
- Puja bookings
- Payment
- Fulfilment
- Returns and refunds
- Commission and settlement
- Notifications
- Shared identity, Profile, permissions, and audit

These are product boundaries for future phases, not a requirement to create all modules, tables, services, or abstractions during Phase 1. Implement only the minimum structure required by an approved phase.

### 5.3 Puja booking and marketplace order are separate lifecycles

A Puja booking request and a marketplace order are different business records with different validation, confirmation, fulfilment, cancellation, and support rules. They must not share an order ID, status field, payment inference, or fulfilment completion event.

Puja booking and separately purchased Samagri also remain separate transactions, even if the latter is purchased alongside a Puja. Each needs its own reference, record, payment status and lifecycle. Do not combine the two into one transaction or infer one transaction's state from the other.

#### 5.3.1 Puja booking and payment workflow

**USER-APPROVED — initial Option B:** The devotee pays online first. After verified payment success, the payment status is Successful and the separate booking status is Awaiting Administrative Confirmation. The user-facing combined status may read **Payment Successful — Awaiting Administrative Confirmation**; do not store or treat that combined label as a single payment/booking state. Payment success is not Puja confirmation. Only an authorized administrator may accept/confirm the Puja. Booking and payment status changes are recorded separately in history/audit.

If the requested date cannot be accommodated after payment, an administrator must offer alternative dates before cancellation. Multiple alternatives may be offered; three is the practical default, not a fixed maximum. The devotee must explicitly choose an alternative. No date changes without that consent. If all offered alternatives are declined, cancel the booking and initiate a full refund. Record proposals, the devotee's response and any agreed date change. Disclose any price difference or extra payment in advance and obtain the devotee's approval before applying it.

After the system has operated smoothly, the product may move to **Option C hybrid confirmation**: automatic confirmation for eligible bookings and administrator handling for exceptions. This is a future planned change and is not enabled for initial launch.

#### 5.3.2 Payment outcomes and reservation policy

**USER-APPROVED — payment safety rules:** A failed payment remains unpaid and may be retried only after safe reconciliation. A closed payment window or delayed gateway response has the separate payment status **Payment Verification Pending**, not automatically Failed. If the devotee reports a deduction but confirmation is delayed, verify with the gateway before requesting another payment. Detect duplicate successful charges and initiate a refund for the duplicate. Verify payment success server-side with the gateway; never trust browser-only success. Use unique transaction references and idempotent processing to prevent duplicate bookings, orders and charges. Booking and payment statuses must remain independent.

Refund initiation and refund completion are distinct states and must both be tracked. A booking/order cancellation does not by itself prove a refund completed.

**USER-APPROVED working reservation policy, subject to testing and operational review:** Reserve the applicable booking capacity for 15 minutes while payment is in progress. If the gateway outcome is uncertain, allow up to 30 additional minutes for verification. This additional period is a verification grace period, not permission to assume failure. Do not request a second payment while the first outcome is unresolved. Reconcile with the gateway and escalate to an administrator if still uncertain. Release the reservation only after a conclusive failed/expired outcome and reconciliation. These timings are approved working policy, not a proven gateway guarantee.

#### 5.3.3 Separately purchased Samagri transaction

**USER-APPROVED:** An optional Samagri purchase is a separate online-payment transaction with its own unique reference, order record, payment status, inventory/fulfilment state and order history. Initial separately purchased Samagri fulfilment is home delivery within India only, with no temple collection or overseas shipping and zero initial domestic delivery charge. The confirmed destination—not the devotee's nationality or residence—determines domestic delivery eligibility. Its delivery address must be confirmed for that order and kept separate from Puja booking address snapshots; exact integration and retention remain gated by the privacy, support, key-management and retention approvals. A domestic delivery charge must be calculated separately, configurable by an administrator and disclosed before payment immediately after the initial launch period; no permanent free-delivery promise is approved. Any future overseas shipping fees, eligibility and operating rules are a separate policy/configuration domain and are not approved or available at launch.

Marketplace-order machinery must not be used to collapse Puja booking and Samagri purchase into one lifecycle. Any later marketplace order model may share appropriate platform capabilities but must retain transaction-specific records and state.

**OPEN ITEM:** Define whether a devotee can purchase additional Samagri independently of a Puja booking, or only in connection with one.

#### 5.3.4 Marketplace order lifecycle

Marketplace order states, payment timing, partial fulfilment, returns, refunds and dispute handling require a separate marketplace state-machine specification before implementation. The future marketplace lifecycle remains separate from both Puja booking and the initial Samagri transaction lifecycle.

### 5.4 Product ownership and merchant separation

Every marketplace product must have an explicit owner type:

- **DEBI SAKTI-owned:** DEBI SAKTI is the product owner. Catalogue, approved price, inventory, fulfilment, customer support, and applicable returns/refunds responsibilities must be assigned explicitly.
- **Third-party merchant-owned:** a named, onboarded merchant owns the offer. Merchant responsibilities are governed by approved terms; DEBI SAKTI’s platform responsibilities, commission, settlement, customer support, and refund obligations must also be explicit.

Do not represent a merchant’s item as DEBI SAKTI-owned. Preserve seller and product snapshots on marketplace order lines so later catalogue edits do not rewrite purchase history. Do not mix marketplace products into Puja Arpan/Seva selections unless a separately approved service catalogue explicitly permits it.

### 5.5 Roles and access boundaries

- **Customer:** read/update their own permitted Profile data; access their own drafts, Puja bookings, marketplace orders, and relevant notifications.
- **Super Administrator:** one top-level role with full control, including creating/suspending staff accounts and assigning permissions. Protect this role with strong authentication and audit all privileged actions.
- **Department administrator/staff:** access only the explicitly assigned operational module and actions, using least privilege. Department staff cannot change global settings or staff permissions unless separately authorized.
- **Service provider:** access only assigned service requests and information needed to perform that service. No default access to Profile addresses, marketplace orders, or unrelated Puja data.
- **Merchant:** manage only their own approved products, inventory, and marketplace orders as permitted by merchant agreements. No access to another merchant’s records, Puja bookings, or customer Profile addresses.

Role names alone are not authorization. Enforce access server-side by owner, record, module, and purpose; audit privileged access and changes.

### 5.6 Booking controls and operational administration

**USER-APPROVED:** Administrators need controls for:

- Globally opening/closing Puja bookings.
- Independently opening/closing bookings for Maa Kali, Maa Tara, Maa Adya and Maa Bhabatarini.
- Independently opening/closing specific Puja dates.
- Setting/changing booking capacity per deity and date, and manually closing/reopening bookings. Do not impose arbitrary fixed capacities; enforce only administrator-defined capacity.
- Viewing booked, pending and remaining capacity.
- Safely reconciling pending payments before capacity is released or a booking is changed. Existing confirmed bookings remain unaffected by later closure.
- Recording who changed a setting, when, and the reason. Reopening may be manual or scheduled.
- Managing domestic delivery eligibility and charges separately from any future overseas shipping policy/configuration. Initial physical Samagri delivery must remain limited to confirmed destinations within India; administrators must not enable overseas shipping without a separate assessment and explicit approval.

The admin dashboard should provide operational views for Puja bookings, calendar/capacity, payments/refunds, selected Puja-item destination/use (including the complimentary Basic Arpan Basket), Samagri catalogue/inventory/orders, domestic delivery, devotee booking-related coordination, reports and system settings. Keep Puja booking and Samagri order histories separate even when linked to the same devotee. Domestic delivery fees/rules and any future overseas shipping fees/rules must have distinct policy/configuration controls; overseas controls remain unavailable until explicitly approved.

Priority queues:

1. Paid bookings awaiting administrative confirmation.
2. Alternative-date proposals awaiting the devotee's response.
3. Payment verification pending.
4. Refunds awaiting initiation or completion.
5. Samagri preparation/dispatch and delivery exceptions.

Department permissions and audit requirements are specified in §5.7. No admin view should grant access to unrelated private data merely because records share a customer identity.

### 5.7 Admin hierarchy and least-privilege permissions

**USER-APPROVED hierarchy:** One Super Administrator has full control, can create or suspend staff accounts and assign permissions. Department roles are Puja Booking, Accounts & Payments, Samagri & Inventory, and Delivery. Operational staff receive only least-privilege permissions; department staff cannot change global settings or staff permissions unless explicitly authorized. Important actions require an audit trail with actor and timestamp.

The role matrix below is the approved functional boundary; exact per-action permissions and implementation details must be defined before launch:

| Role | Intended access |
|---|---|
| Super Administrator | Full platform administration, staff/permission management, global controls and all operational modules; privileged access audited. |
| Puja Booking | Puja booking review/confirmation, date alternatives and booking-related coordination; no payment credential access or unrelated marketplace/profile data. |
| Accounts & Payments | Payment reconciliation, payment/refund states and financial reports; no authority to confirm Puja unless separately assigned. |
| Samagri & Inventory | Samagri catalogue, stock, order preparation and inventory operations; only the order/customer information needed to fulfil the order. |
| Delivery | Dispatch and delivery exceptions, with only the address and order details needed for assigned delivery; access must be purpose-limited and audited. |

**RECOMMENDATION NOT YET APPROVED:** Require dual-control approval for high-impact actions such as refunds above a configurable threshold, changing payment settings, or assigning Super Administrator privileges. Thresholds and whether to adopt dual control are open decisions.

## 6. Phased roadmap

### Phase 1 — Initial public launch: Puja and Samagri transactions

**USER-APPROVED target scope:** complete and accept both (a) the shared four-deity Puja booking workflow with online payment followed by administrative confirmation (Option B), and (b) the separate optional Samagri order, online payment and home-delivery-within-India workflow. Each Puja package includes one complementary Basic Arpan Basket of stated worth ₹369 at no extra charge; its destination/use follows the devotee's existing “Items Delivery / Use Details” choice. Physical delivery is domestic only at launch, determined by the destination address; overseas shipping is unavailable. Overseas devotees may use Puja services subject to normal booking and administrative-confirmation rules, with temple-arranged Minimum Samagri where applicable. Include the minimum Samagri cost in every Puja booking price. Initially set domestic Samagri delivery charges to zero without promising permanent free delivery. Keep domestic delivery policy separate from any future overseas shipping policy, and keep the Puja and Samagri transactions separate.

**Current development state and gates:** the four-deity preview and address-free saved-draft flow exist; booking submission, payment, confirmation and live fulfilment remain disabled as stated in §3.6. This specification records the approved target, not completion. Before activation, close the privacy notice, consent, support-contact, retention, provider, key-management, availability/capacity, admin-workflow and end-to-end acceptance gates. Checkout address capture and Profile-address use remain disabled until the applicable approvals and dedicated keys are in place.

Operate initial launch with administrative confirmation and zero domestic Samagri delivery charge. Introduce a separately calculated, administrator-configurable domestic delivery charge immediately after launch, with clear disclosure before payment and any required legal/tax review. Do not offer overseas physical delivery during this initial stage.

### Phase 2 — Immediate post-launch operations and refinement

Immediately after the initial zero-domestic-delivery-charge launch period, introduce the separately calculated, administrator-configurable domestic delivery charge with clear pre-payment disclosure and any required legal/tax approval. Keep domestic delivery fees/rules separate from overseas shipping fees/rules. Overseas delivery is not part of this phase unless it has first passed the separate assessment and explicit approval gate in Phase 4. After the initial service has operated smoothly, consider Option C hybrid confirmation for eligible bookings and administrator handling for exceptions. Define measurable operational stability criteria and obtain approval before changing the confirmation model.

### Phase 3 — DEBI SAKTI-owned devotional products

Once initial Puja and Samagri services are stable, add a marketplace starting with DEBI SAKTI-owned products only. Approve the catalogue, inventory, order/payment/fulfilment, tax, returns/refunds and customer-support rules before implementation. Keep marketplace orders separate from Puja bookings and Samagri transaction history.

### Phase 4 — Third-party merchants and further services

Introduce third-party merchants only after legal, financial, settlement, fulfilment and access controls are ready, including merchant onboarding and explicit seller responsibility. Add further devotional services and service providers only with their own approved scope, availability, pricing, provider eligibility, fulfilment, cancellation/refund, privacy and support rules. Keep records separate while associating them with the same customer identity.

**FUTURE / NOT YET APPROVED — overseas physical delivery:** Overseas delivery may be considered only after international shipping costs, customs/import restrictions, destination serviceability, taxes, delivery partners, pricing, returns/refunds and operational feasibility are assessed and the policy is explicitly approved. Keep overseas shipping fees/rules in a separate policy/configuration domain from domestic delivery. Do not invent international rates, imply that service will be available, or enable overseas shipping before that approval. Overseas devotees may continue to use Puja services under the normal booking and administrative-confirmation rules; the initial-stage temple-arranged Minimum Samagri option remains available where applicable, but no physical Samagri is shipped overseas at launch.

## 7. Risks and safeguards

The following risks must be addressed in implementation and launch testing. Listing a safeguard here does not mean it is implemented or that the relevant gate is closed.

| Risk | Required safeguard / launch evidence |
|---|---|
| A delayed or uncertain gateway result causes a duplicate charge, false failure, or second payment request | Verify payment server-side; validate signed gateway notifications; reconcile uncertain outcomes; maintain Payment Verification Pending; use idempotent processing; do not request another payment or release reserved capacity before reconciliation. Test delayed, repeated and out-of-order gateway events. |
| Concurrent payments exceed administrator-defined Puja capacity | Reserve capacity atomically for the approved window; reconcile pending outcomes before release; test concurrent attempts and closure while payments are pending. |
| Payment success is confused with Puja confirmation, or a booking payment is confused with a Samagri payment | Keep separate transaction records, references and status machines; show explicit status language; test that payment state never implies confirmation and one transaction cannot change the other. |
| A date cannot be fulfilled after payment, or an alternative is applied without consent | Record each proposal and response; require explicit devotee choice before changing date; disclose and obtain approval for price differences; track cancellation and full-refund initiation/completion. |
| Samagri inventory changes after order placement | Define reservation and out-of-stock handling before launch; prevent overselling; provide an operational resolution path and track any cancellation/refund independently. |
| Delivery fees are introduced without clear disclosure or are accidentally treated as permanently zero | Keep zero-charge behavior limited to the initial launch period; configure fee separately; test administrator changes, calculation, tax treatment and pre-payment disclosure before the fee starts. |
| Domestic delivery rules are confused with overseas shipping or a destination outside India is accepted at launch | Validate the confirmed destination as within India for launch-stage physical delivery; keep domestic eligibility/fees and any future overseas eligibility/shipping fees in separate policy/configuration domains; do not offer overseas shipping before the required assessment and explicit approval. |
| International shipping costs or import/serviceability constraints make overseas fulfilment uneconomic or unavailable | Do not ship Samagri overseas at launch or imply international serviceability. Before any later proposal, assess shipping costs, customs/import restrictions, destination serviceability, taxes, delivery partners, pricing, returns/refunds and operational feasibility, then obtain explicit approval. |
| The complimentary Basic Arpan Basket is charged separately, sent to a default destination, or shipped separately when it can be consolidated | Include one basket at no extra charge per Puja package; follow the devotee's selected Items Delivery / Use Details option; consolidate it with applicable selected items for the same confirmed domestic delivery and do not add a separate basket-specific delivery charge. |
| Shared Profile-address data is exposed across services, a transaction snapshot changes with Profile edits, deletion cannot be verified, or address data is retained too long or becomes unreadable | Keep drafts address-free; collect addresses only for physical delivery; require explicit per-transaction confirmation; store separate protected transaction snapshots that Profile edits/deletion cannot change; separate encryption keys; enforce purpose-limited access; audit access and deletion without address content; expire backup copies and re-apply deletions after restore; approve retention/support/privacy policy and document key lifecycle before enabling. |
| Staff can change high-impact settings or view unrelated personal information | Enforce permissions server-side by role, module, record and purpose; keep department permissions least-privileged; audit privileged actions; decide whether high-impact actions require dual control. |
| Scope is mistaken for a completed or launch-authorized system | Keep booking/payment/address features gated until approvals, integrations, operational workflows and acceptance tests are complete; do not claim availability or payment success based on UI state alone. |

## 8. Dependencies, open decisions, and approval gates

The following remain open or require separate approval before the related capability is activated:

1. Final address privacy notice and consent wording, working support contact, Profile-address account-closure process, and applicable retention/deletion rules; obtain CA/legal review and final owner approval before address collection.
2. Payment provider selection/approval and gateway details: signed webhook verification, server-side payment verification, reconciliation, idempotency, duplicate-charge handling, and refund status callbacks.
3. Date-availability source and operational definition of administrator capacity, including simultaneous payment reservations and safe release after uncertain outcomes.
4. Final approved price catalogue, taxes/fees, and operational readiness for booking submission and confirmation.
5. Dedicated Profile-address and booking-address key provisioning, access, backup, rotation, and recovery procedures. The keys must remain distinct.
6. **Proposed, pending CA/legal review and final owner approval:** retain encrypted transaction-specific delivery-address snapshots for 30 days after confirmed successful delivery, then verifiably delete them through automation. Define exceptions for unresolved delivery issues, disputes, refunds, and applicable legal/statutory obligations; retain only necessary information, keep financial records separate, and specify deletion audit, backup expiry/restore handling, staff access logging, and encryption-key lifecycle safeguards. This proposal is not legally approved or active.
7. Whether a customer may designate one or multiple Preferred addresses; the product has not specified cardinality.
8. Marketplace commercial terms: merchant onboarding, product ownership evidence, commissions, settlement timing, tax, shipping, returns/refunds, disputes, and liability.
9. Service-provider verification, assigned-data access, operational status transitions, audit requirements, and support responsibilities.
10. Notification channels, consent, delivery guarantees, and privacy-safe message content.
11. Samagri inventory reservation, stock changes and handling of an item becoming unavailable after order placement.
12. Delivery provider/dispatch integration, delivery exceptions and proof-of-delivery requirements.
13. Domestic delivery-fee start date, rates/configuration permissions, tax treatment and devotee disclosure. The intended timing is immediately after the initial zero-domestic-fee launch period; implementation details remain open. Domestic fees/rules must remain separate from any future overseas shipping fees/rules.
14. Whether additional Samagri may be ordered independently of a Puja booking.
15. Whether to adopt the recommendation for dual control on high-impact administrative actions and the relevant thresholds.
16. Exact role/action matrix, including any narrowly authorized exceptions to department restrictions.
17. Working reservation timing needs end-to-end testing and operational review; the approved 15-minute reservation plus up to 30-minute verification grace is not a gateway guarantee.
18. Launch acceptance remains pending, including Stage A QA and complete Puja/Samagri payment and admin-operation testing.
19. Overseas shipping is excluded from initial launch. Any later consideration requires an assessment of international shipping costs, customs/import restrictions, destination serviceability, taxes, delivery partners, pricing, returns/refunds and operational feasibility, followed by explicit approval. Do not invent rates or imply availability before then.

Until each relevant gate is closed, keep its feature disabled and show users only accurate, approved status information. This specification does not approve a retention duration, support address, payment provider, merchant, service provider, availability source, or production deployment.

## 9. Non-goals and implementation gates

The following are product requirements or future scope, but this documentation update does not authorize or implement them:

- Checkout address collection or Profile-to-checkout integration (approved architecture only; not enabled)
- Profile Preferred-address controls
- Puja booking submission, payment, confirmation, or fulfilment
- Samagri order submission, payment, inventory reservation, or fulfilment
- Marketplace purchase, merchant onboarding, settlement, or fulfilment
- New database schemas, data migrations, or production changes
- Privacy notices, consent, retention, support-contact changes
- Changes to the separate Kali Puja 2026 event-registration system
- Production publishing or deployment

## 10. Decision register and remaining open decisions

### 10.1 USER-APPROVED decisions

1. Initial public launch includes four-deity Puja booking and separate optional Samagri purchase; both require online payment and have independent records, references, statuses and lifecycles.
2. Minimum Samagri is included in every Puja booking price and supplied by DEBI SAKTI. It is arranged at the temple for the priest unless the devotee requests delivery to a confirmed address.
3. Every Puja package includes one complementary DEBI SAKTI Basic Arpan Basket, stated worth ₹369, at no extra charge; the stated worth is not charged separately or added to the Puja total.
4. The devotee's existing “Items Delivery / Use Details” selection controls the complimentary basket's destination/use: delivery to the confirmed domestic address with applicable selected items, temple offering on behalf of the devotee through the existing temple/Pujariji arrangement, or allocation to the distressed people beneficiary arrangement. The basket is not automatically delivered or offered to the Pujariji; when it can be consolidated with the same applicable delivery, it gets no separate shipment or basket-specific delivery charge.
5. Initial physical Samagri delivery is domestic within India only, based on the destination address rather than the devotee's nationality or residence. Overseas devotees may use Puja services under normal rules; no physical Samagri is shipped overseas at launch, and temple-arranged Minimum Samagri remains available where applicable.
6. Additional/enhanced Samagri is optional, separately priced, paid online, and initially fulfilled by home delivery within India only; no temple collection or overseas shipping for those purchases.
7. Domestic Samagri delivery charge is zero initially but is intended to be introduced immediately after launch as a separately calculated, administrator-configurable charge disclosed before payment. Do not promise permanently free delivery. Domestic delivery rules/fees and any future overseas shipping rules/fees are separate policy/configuration domains.
8. Initial Puja workflow is Option B: online payment first, then “Payment Successful — Awaiting Administrative Confirmation”; payment success never means Puja confirmation. Option C hybrid confirmation is future-only.
9. For an unavailable requested date after payment, offer alternative dates before cancellation. Offering up to three alternatives is the user-approved practical default, while operations may offer a different number when appropriate. The devotee must explicitly choose before any date is changed. If all alternatives are declined, cancel and initiate a full refund. Record the interaction and obtain approval before applying any price difference or extra payment.
10. Payment uncertainty, gateway reconciliation, duplicate-charge handling, server-side verification, unique references and idempotency follow §5.3.2. A distinct Payment Verification Pending state is required.
11. Working reservation policy is 15 minutes plus up to 30 minutes of verification grace for uncertain gateway outcomes. Do not request a second payment or release capacity until the outcome is reconciled; timing remains subject to testing and operational review.
12. Booking controls include global, deity-wise and date-wise open/close; administrator-defined capacity; booked/pending/remaining views; safe pending-payment reconciliation; confirmed bookings unaffected by closure; and auditable changes with actor, timestamp and reason.
13. Admin dashboard operational areas and priority queues are listed in §5.6.
14. One Super Administrator manages staff and permissions; department roles are Puja Booking, Accounts & Payments, Samagri & Inventory, and Delivery. Department staff are least-privileged and cannot alter global settings or staff permissions unless explicitly authorized. Important actions are audited.
15. Initial rollout operates with admin confirmation and zero domestic Samagri delivery charge; configurable domestic delivery charges follow immediately after launch. Overseas delivery is excluded until a separate future assessment and explicit approval. Hybrid confirmation, owned-product marketplace, third-party merchants and further services follow only in later phases.
16. Each Puja includes one automatically included complimentary Basic Arpan Basket; quantity one is free and additional baskets use the current configurable unit price. Every fixed-price catalogue Arpan offering has a persisted quantity and server-calculated extended price. Legacy selections normalize conservatively without inventing paid extras. The current server configuration and its administrator update path are documented in §3.3.
17. One optional Profile Saved Addresses facility is reusable across Puja, Samagri, and future marketplace/other physical-delivery services. Address collection is limited to transactions requiring physical delivery; a Preferred Address may be suggested but is never silently selected or confirmed. The user must review and explicitly confirm an address per transaction, may choose another saved address or enter a one-time address, and each transaction retains a separate protected snapshot unaffected by later Profile edits or deletion. Digital and non-delivery services do not request an address. This approved principle does not activate Profile-address use or checkout collection; existing privacy, consent, retention, encryption, domestic-delivery, and legal gates remain in force.

### 10.2 RECOMMENDATIONS NOT YET APPROVED

1. Use dual-control approval for high-impact actions such as large refunds, payment-setting changes or Super Administrator assignment. Thresholds and adoption are undecided.
2. Define measurable operational stability criteria before considering the later Option C confirmation model.

### 10.3 OPEN ITEMS, in priority order

1. Approve the final address privacy notice, consent wording, working support contact, account-closure process, and applicable retention/deletion policies after CA/legal review; approve address collection and retention separately. The proposed 30-day post-delivery snapshot rule in item 6 remains pending.
2. Select and approve the payment provider; define gateway verification, webhook signatures, reconciliation, idempotency, charge/refund event handling and operational access.
3. Define the date-availability source and administrator capacity workflow, including reservation interaction and safe release.
4. Approve final prices and any taxes/fees; define delivery-charge rates, tax treatment, configuration permissions and disclosure before the planned immediate post-launch fee begins.
5. Define Samagri inventory reservation and out-of-stock handling, and decide whether separate Samagri orders may be placed without a Puja.
6. Select/approve delivery provider and define dispatch, exception and proof-of-delivery operations.
7. Approve the exact admin role/action matrix, dual-control policy, thresholds and audit retention/access.
8. Complete and accept Stage A QA and end-to-end launch tests for guest review, authentication, drafts, Puja payment/admin confirmation, Samagri payment/home delivery, refunds, alternative dates and capacity operations.
9. Approve merchant legal/commercial/financial/settlement/fulfilment terms before any third-party marketplace phase.
10. Approve service-provider eligibility, verification, scope and service-specific operational terms before adding further devotional services.
