# DEBI SAKTI Master Product & Architecture Specification

**Document status:** Product and architecture requirements; not authorization to build or activate every described capability.
**Scope:** Current four-deity Puja experience, agreed address handling, and planned post-launch expansion.

## 1. Purpose and status conventions

This document is the product reference for the current DEBI SAKTI launch scope and its intended extensions. It distinguishes:

- **Current scope** — the four-deity shared Puja journey and the currently configured package and offering catalogue.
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

| Arpan choice | Current configured Regular value |
|---|---:|
| DEBI SAKTI Basic Arpan Basket | ₹369 |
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

The values above describe the current configured interface. They do not establish that service availability, fulfilment, or final production pricing has been approved.

### 3.4 Date and category rules

- Tuesday and Saturday are the only currently configured Special Day Puja weekdays.
- A marked date does not automatically change the selected category. The user must explicitly select Special Day Puja or choose an ordinary date to continue.
- Special Day prices are provisional: 150% of fixed Regular prices, rounded up to the next whole rupee. The rule applies to package prices, fixed-price Arpan and fixed-price Dan/Seva, and configured minimum contributions. User-entered Dan/Viksha amounts remain unchanged.
- Special Day prices must be labelled provisional until final approval.
- The maximum advance-booking window is three calendar months. This does not create a minimum lead-time rule.
- Date markings and provisional pricing do not mean availability has been checked.

### 3.5 Current operational status

The four-deity Book Your Puja flow supports preview and saved-draft work. Drafts retain the fulfilment preference but must not contain a delivery address. Booking submission, confirmation, payment, and live fulfilment remain disabled pending their separate approvals and operational dependencies.

The separate general service directory currently includes illustrative/demo entries such as Devi Puja, Sankalp & Archana, and Kriya. They are not live service bookings. The general sample shop/cart is also a prototype, not a production marketplace.

## 4. Address architecture

### 4.1 Address-free draft boundary

Draft creation, Draft Review, save, resume, and authentication handoff remain address-free. A draft may store the selected fulfilment preference only:

- “Delivered to you”
- “Offer at Temple”
- “Distressed People”

No recipient name, mobile number, street address, PIN code, delivery instructions, saved-address ID, or address snapshot belongs in a draft, review summary, draft list, resume response, or guest-to-account handoff. Choosing either “Offer at Temple” or “Distressed People” must not request an address.

### 4.2 Optional reusable Profile addresses

Profile addresses are optional and are not part of registration. An authenticated user may add, label, list, edit, and delete multiple reusable Profile addresses. Each address belongs to the Clerk account ID of its owner.

- Users may explicitly mark a saved address as Preferred through Profile management.
- No address is silently made Preferred or automatically confirmed for a Puja.
- Profile addresses remain available until the user edits/deletes them or closes the account, subject to applicable legal requirements and an approved account-closure process.
- Profile addresses must not be automatically included in drafts or shared with Community, merchants, or service providers.

**Current implementation status:** Profile address schema, API, and development UI exist, but the feature is fail-closed and not enabled. A dedicated Profile-address encryption key and development enable flag are absent. Preferred-address marking is a future requirement and is not currently implemented.

### 4.3 Checkout-only address collection

Address collection occurs only at the future Puja checkout/payment stage, and only when the user selected “Delivered to you.” It does not occur while browsing, filling the booking editor, creating or reviewing a draft, saving, resuming, or completing authentication.

At checkout:

1. If the user has explicitly marked a Preferred address, suggest it. Otherwise, suggest the only saved address when there is exactly one; when there are multiple saved addresses and none is Preferred, let the user choose without silently selecting one. A suggestion or selection is not confirmation.
2. The user reviews and explicitly confirms an address for the specific booking.
3. If the user has no saved address, show address entry. If multiple saved addresses exist, allow choosing among them. Also allow a one-time address.
4. Provide “Change address.” A booking-specific change must not update a Profile address automatically.
5. When entering a new address, provide an explicit optional “Save as my profile address” action. Save to Profile only after the user opts in.
6. The server resolves a submitted saved-address ID under the authenticated owner. It must not trust client-supplied address fields when an existing saved ID is selected.
7. Once confirmed, copy the selected address into an independent, encrypted booking-specific snapshot. Later Profile edits or deletion must not alter the snapshot.

### 4.4 Retention, encryption, and access

- Profile addresses and booking-address snapshots are separate data sets, with separate encryption keys and independent lifecycle policies.
- The proposed booking-address retention period of 30 days after successful delivery is **not approved** and must not be implemented as final policy without legal/privacy approval.
- Profile-address retention must not be inferred from the saved-draft expiry period.
- Support contact and final privacy notice remain pending. Do not activate address collection until required notices, retention, support, and consent decisions are approved.
- Customers can access only their own Profile addresses and booking snapshots.
- Administrators do not automatically receive address access. Any future fulfilment-staff access requires separately approved least-privilege roles, purpose limits, audit records, and a defined retention process.
- Key provisioning, backup, rotation, and recovery must be documented before enabling either store. Loss of a key must not be silently handled by returning unreadable or empty address data.

### 4.5 Current address implementation status

The development project has a separate Profile-address table and owner-scoped API, plus an encrypted booking-address snapshot foundation. Both are gated; checkout does not use Profile addresses, and booking submission/payment remain disabled. The development Profile-address table is additive and currently empty. No production migration or data operation is authorized by this specification.

## 5. Platform identity, modules, and extensibility

### 5.1 Shared identity and common capabilities

Use the immutable Clerk account ID as the single DEBI SAKTI platform user identity. It is the shared authentication key for Community, Profile, Puja, future marketplace activity, and future services; do not create a second identity registry.

Shared capabilities may include authentication, Profile, saved addresses, permission checks, audit events, and notification preferences. Sharing a capability does not merge the underlying service records or grant one module access to another module’s personal data.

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

Puja booking status and payment status remain independent. The current requested booking statuses are Pending Verification, Confirmed, Declined, and Cancelled; any future transition must be authorized and audited. Payment status must never be inferred from booking status.

Marketplace order states, payment timing, partial fulfilment, returns, refunds, and dispute handling require a separate marketplace state-machine specification before implementation.

### 5.4 Product ownership and merchant separation

Every marketplace product must have an explicit owner type:

- **DEBI SAKTI-owned:** DEBI SAKTI is the product owner. Catalogue, approved price, inventory, fulfilment, customer support, and applicable returns/refunds responsibilities must be assigned explicitly.
- **Third-party merchant-owned:** a named, onboarded merchant owns the offer. Merchant responsibilities are governed by approved terms; DEBI SAKTI’s platform responsibilities, commission, settlement, customer support, and refund obligations must also be explicit.

Do not represent a merchant’s item as DEBI SAKTI-owned. Preserve seller and product snapshots on marketplace order lines so later catalogue edits do not rewrite purchase history. Do not mix marketplace products into Puja Arpan/Seva selections unless a separately approved service catalogue explicitly permits it.

### 5.5 Roles and access boundaries

- **Customer:** read/update their own permitted Profile data; access their own drafts, Puja bookings, marketplace orders, and relevant notifications.
- **Administrator:** access only assigned operational modules. Sensitive record access and status changes require least privilege and audit.
- **Service provider:** access only assigned service requests and information needed to perform that service. No default access to Profile addresses, marketplace orders, or unrelated Puja data.
- **Merchant:** manage only their own approved products, inventory, and marketplace orders as permitted by merchant agreements. No access to another merchant’s records, Puja bookings, or customer Profile addresses.

Role names alone are not authorization. Enforce access server-side by owner, record, module, and purpose; audit privileged access and changes.

## 6. Phased roadmap

### Phase 1 — Current four-deity launch foundation

**In scope:** shared Book Your Puja preview and address-free saved drafts for Maa Kali, Maa Tara, Maa Bhabatarini, and Maa Adya; common package/offering rules; one Clerk identity; owner-scoped account access.

**Current gates:** booking submission and payment remain disabled. Address capture, Profile address storage, Preferred-address management, and checkout integration remain disabled until the required privacy/support/retention approvals and dedicated key setup are complete. No live availability claim is permitted.

### Phase 2 — Post-launch devotional marketplace

After a separately approved launch plan, introduce DEBI SAKTI-owned products and third-party merchant products, merchant onboarding, explicit product ownership, catalogue, inventory, cart, marketplace orders, payment, fulfilment, returns/refunds, commission/settlement, notifications, and customer support workflows.

Do not treat a successful Puja booking or payment as a marketplace order, or vice versa.

### Phase 3 — Additional devotional services and providers

Add other devotional services and qualified service providers through the service catalogue/provider capability. Each service requires its own approved scope, availability, pricing, provider eligibility, fulfilment, cancellation/refund, privacy, and support rules. Keep these records separate from Puja bookings and marketplace orders while associating them with the same customer identity.

## 7. Dependencies, open decisions, and approval gates

The following remain open or require separate approval before the related capability is activated:

1. Final privacy notice, consent wording, support contact, and applicable retention/deletion rules for Profile and booking addresses.
2. Whether and how to select a suggested saved Profile address when no address is explicitly Preferred. No implicit default is authorized.
3. Whether a customer may designate one or multiple Preferred addresses; the product has not specified cardinality.
4. Dedicated Profile-address and booking-address key provisioning, access, backup, rotation, and recovery procedures. The keys must remain distinct.
5. The proposed 30-day post-delivery booking-address retention period; it remains pending legal/privacy approval.
6. Booking availability source, final approved price catalogue, booking submission/confirmation requirements, and payment provider.
7. Marketplace commercial terms: merchant onboarding, product ownership evidence, commissions, settlement timing, tax, shipping, returns/refunds, disputes, and liability.
8. Service-provider verification, assigned-data access, operational status transitions, audit requirements, and support responsibilities.
9. Notification channels, consent, delivery guarantees, and privacy-safe message content.

Until each relevant gate is closed, keep its feature disabled and show users only accurate, approved status information. This specification does not approve a retention duration, support address, payment provider, merchant, service provider, availability source, or production deployment.

## 8. Non-goals for this specification

This document does not authorize or implement:

- Checkout address collection or Profile-to-checkout integration
- Profile Preferred-address controls
- Booking submission, confirmation, or payment
- Marketplace purchase, merchant onboarding, settlement, or fulfilment
- New database schemas, data migrations, or production changes
- Privacy notices, consent, retention, support-contact changes
- Changes to the separate Kali Puja 2026 event-registration system
- Production publishing or deployment
