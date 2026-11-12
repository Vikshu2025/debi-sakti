# Puja Admin Operations Sandbox

**Status:** Development-only rehearsal; not production authorization or an operational booking system.
**Preview route:** `/_dev/puja-admin-operations-preview`

## Isolation boundary

The sandbox uses fixed synthetic Puja and Samagri records, synthetic inventory, mock delivery destinations, and in-memory React state only. It resets on reload and does not read or write booking records, customer data, Profile addresses, booking-address snapshots, payment services, event registrations, or browser storage. Separate Puja and Samagri payment journals change only the payment status of their own synthetic source records. Samagri payment status remains read-only in the Samagri workspace, and the courier workspace receives no payment fields. Nothing initiates or verifies a provider transaction. No booking or order is submitted to a live service, no date or stock is reserved, no real parcel is dispatched, and no message is sent to a devotee.

The development role picker is a simulation, not Clerk authorization. It can be switched by anyone who can open the dev-only preview. Never reuse it as a live access-control mechanism.

## Owner-approved principle and development assumptions

**Owner-approved principle for this sandbox model:** one Super Administrator has full authority across Puja Booking, Accounts & Payments, Samagri & Inventory, Delivery, staff permissions, capacity, and availability. The Super Administrator may perform work in any of these areas personally; specialist staff are not a prerequisite.

The permission mapping below is a proposed development rehearsal model only. It is not production authorization.

### Five-role action matrix

| Proposed operational role | Sandbox permission scope |
|---|---|
| Puja Booking | View synthetic booking queues; propose alternatives; simulate confirmation or decline only for a request with a successful synthetic payment outcome. |
| Accounts & Payments | Financial operations and synthetic payment outcomes only; cannot confirm or decline a Puja. |
| Samagri & Inventory | View and manage synthetic Samagri orders and inventory only. |
| Delivery | View and update only courier shipments assigned to the selected simulated logistics identity; no payment controls. |
| Super Administrator | All listed actions across all departments, staff permissions, and capacity/availability; can act personally without delegating to specialist staff. |

Guest and Unauthorized are access-test states, not operational roles; both see no synthetic records or actions. The five named roles above are the proposed operational roles.

Only the Super Administrator simulation can change global, deity, date, or capacity settings, create linked synthetic courier shipments, and assign/reassign them to simulated courier operators. Delivery specialists can view and update only shipments assigned to the selected simulated operator. Specialist permissions are otherwise restricted to their respective department, apart from viewing scoped audit entries.

This sandbox operationally rehearses Puja queue actions, synthetic payment outcomes, capacity/availability, Samagri/inventory, and a separate synthetic Delivery workflow. Staff-permission scope is represented in the permission model but has no account or permission editor here. The role picker and simulated staff selector remain freely switchable by a development-preview visitor and do not use Clerk roles.

### Audit requirements in the sandbox

Sensitive simulated staff actions require a reason and record actor label, timestamp, action, change, and reason. The audit view is read-only; there are no edit/delete controls or permissions. Resetting the synthetic fixtures archives their action entries into the session audit and appends a reset entry rather than clearing history. The audit is still in-memory and clears on page reload; it is not a durable or tamper-resistant production audit system.

### Samagri and inventory rehearsal

- The queue and detail view use only `SIM-SAM-*` synthetic orders. Order/fulfilment status and payment status are separate fields. Payment status is read-only in this workflow and has no gateway connection.
- Internal Samagri & Inventory work follows `Received → Preparing → Packing → Ready for handover`. For an eligible home-delivery order, a linked shipment is created in the Courier workflow; only after its dispatch is recorded can the order advance to **Handed to carrier**, and the order can be completed only after the linked shipment is marked delivered. The Samagri order status, payment status, and courier shipment status remain separate.
- “Offer at Temple” never creates a courier shipment. “Distressed People” can create one only when an explicit domestic recipient destination is present in the synthetic order. A non-courier temple/beneficiary arrangement remains outside the shipment workflow and may complete through its own simulated handoff. Eligible pre-completion states can be cancelled. A pending or unsuccessful synthetic payment cannot enter or continue fulfilment; cancellation remains available.
- The catalogue uses `SIM-INV-*` synthetic items. Stock-on-hand must remain a non-negative whole number. Staff can add or remove whole units and configure a non-negative whole-number low-stock threshold; each change requires a reason and records actor label, time, change, and reason.
- The low-stock indicator is active when `stock on hand ≤ configured threshold`.
- Order status changes do not reserve, deduct, or replenish stock. Inventory is not coupled to orders in this milestone.
- Only the Samagri & Inventory specialist and Super Administrator can view or manage this workspace. Puja Booking, Accounts & Payments, and Delivery receive no Samagri/inventory queue or inventory permissions. The courier workspace receives only a minimal synthetic order summary for its linked/eligible shipments, never Samagri payment details. Payment outcome remains outside this workspace.
- Super Administrator has the complete Samagri/inventory permission scope and may rehearse these actions personally. Staff-permission management is only represented in the role model; no account or permission editor exists in this sandbox.

### Samagri payment reconciliation journal

- The separate **Samagri Payment Reconciliation Journal** is available only to the simulated Accounts & Payments and Super Administrator roles. It is not combined with the Puja booking journal; source references use `SIM-SAM-*` and payment references use `SIM-PAY-SAM-*`.
- The journal accepts only existing synthetic Samagri order fixtures. Payment reference, amount and currency are taken from the fixture, not entered by the operator. The simulated outcomes are Pending, Verification Pending, Successful, Failed and Refunded; the latter is a status rehearsal, not a refund transaction.
- A unique `SIM-SAM-PAY-EVT-*` event ID prevents replay. An exact replay is ignored without applying the outcome again; conflicting reuse is rejected. Every record requires a reason and captures simulated actor, role, event time and recorded time.
- A newly recorded outcome changes only that order's synthetic payment status. It does not change order/fulfilment status, reserve or adjust stock, create or dispatch a shipment, or initiate fulfilment. Existing payment-success safeguards remain in force for non-cancellation fulfilment.
- Journal events and audit entries are append-only in the development session, are not persisted, and clear on page reload. This is not a gateway reconciliation, webhook, settlement or production audit system. No Cashfree or other provider is connected; actual refunds and settlements are outside this milestone.

### External courier shipment rehearsal

- This development workflow models **external carriers only**: India Post or Other Courier (with a required carrier name). DEBI SAKTI has no owned delivery fleet, and the Delivery role is a restricted courier/logistics operations role, not an in-house delivery-agent route tracker.
- Super Administrator can create and assign a shipment only from a paid, `Ready for handover` synthetic Samagri order with a mock domestic recipient destination. Shipment records are linked directly to `SIM-SAM-*` orders; the former independent delivery-source whitelist is not used. Duplicate shipments, unknown/non-synthetic IDs, ineligible fulfilment choices, unpaid orders, and orders not ready for handover are rejected.
- `Delivered to you` is eligible only with a domestic mock recipient destination. “Offer at Temple” is always excluded from courier shipment creation. “Distressed People” is excluded unless the order explicitly contains a domestic delivery-to-recipient destination. The destination is only a mock label; no address or contact record is loaded.
- The carrier is chosen per shipment. Other Courier requires a carrier name. Staff can manually record a synthetic consignment/tracking number (the value must begin `SIM-TRK-`), dispatch date, carrier-status updates and notes, delivery attempts, and delivered, failed, returned, cancelled, retry, or reschedule outcomes. No real consignment number may be entered. Dispatch requires a mock tracking number and dispatch date.
- The shipment lifecycle is `Created → Ready for dispatch → Dispatched / Handed to carrier → In transit → Out for delivery → Delivered`, with failed-delivery, retry/reschedule, returned, and permitted cancellation branches. Internal preparation and packing remain with Samagri & Inventory; its order handover label is exactly **“Handed to carrier.”**
- Delivery specialists can view and update only shipments assigned to the selected simulated courier-operator identity. They receive only the minimum synthetic linked-order fulfilment/destination summary required for the shipment and no payment fields or unrelated devotee information. The selector is a test aid, not identity or authorization; the role picker is freely switchable in this development preview. Puja Booking, Accounts & Payments, and Samagri & Inventory do not gain courier permissions; Super Administrator retains all listed sandbox permissions.
- Shipment status is independent of Samagri order and payment status. Courier actions never change either linked order or payment status; they also cannot change the devotee's fulfilment choice or destination. Samagri & Inventory records “Handed to carrier” separately after dispatch is recorded. A delivery attempt or status change never alters the linked order's payment.
- Assignment, carrier/tracking edits, manual updates, status changes, attempts, and retries record simulated actor, timestamp, action/change, and reason where applicable. Audit history has no staff edit/delete controls, remains in-memory, and is not a durable production audit trail.
- The workflow uses mock recipient/destination labels and synthetic tracking data only. No checkout, address/profile storage, payment gateway/Cashfree, live inventory, real carrier API, booking, event-registration, proof-of-delivery, or production system is connected. Nothing dispatches a real parcel. A future carrier API may be evaluated to replace manual updates only as a later, separately approved milestone; none is integrated now.

### Option B queue semantics

A synthetic request enters the confirmation queue only when its payment outcome is `successful` and its booking status is `awaiting-confirmation`. Changing a synthetic payment outcome to successful moves an awaiting-payment or payment-verification-pending fixture into `awaiting-confirmation`; it never confirms the Puja. Unpaid, pending, failed, refunded, or verification-pending outcomes cannot be confirmed. Payment and booking status remain separate.

“Successful” in this preview means a labelled synthetic test outcome only. It is not evidence of a Cashfree or other provider transaction.

### Capacity-counting assumption

- Capacity is configured separately for each deity and date. An unset capacity is displayed as unconfigured; there is no fixed default. Zero means no remaining capacity.
- A successful paid request consumes capacity unless its booking is declined or cancelled.
- A pending payment holds capacity only until its synthetic expiry timestamp.
- A payment-verification-pending record holds capacity only through its synthetic verification-grace timestamp.
- Failed, refunded, declined, and cancelled records consume no capacity.
- Global closure overrides all dates; deity closure applies to that deity; date closure applies across deities.

These counting and override rules are sandbox assumptions, not live booking rules. The operational availability source, reservation counting, date/time-zone semantics, and safe concurrency handling remain to be defined before any live integration.

Synthetic hold timestamps mirror the approved 15-minute payment reservation and up-to-30-minute verification grace working policy for rehearsal only. They are not connected to a gateway and do not guarantee a provider response time.

### Alternative-date rehearsal

The UI suggests three dates as a practical default but imposes no maximum. Proposed dates are not checked against an operational availability source. The original date stays unchanged until the synthetic devotee explicitly accepts one offered option. Declining all marks the synthetic booking cancelled; payment remains independently shown as successful, and no refund is initiated or claimed.

## Owner review required before a live workflow

1. Define the production role source and exact action matrix, including staff creation/suspension, assignment, scope changes, and approval requirements. The sandbox selector must never be treated as live authorization.
2. Define the operational availability source, capacity counting, reservation expiry/reconciliation, and date/time-zone rules.
3. Align the persistent booking/API status lifecycle with approved Option B before enabling submissions or any staff workflow over real records.
4. Define real Samagri shipment creation and handover policy, domestic serviceability, carrier selection authority, delivery exceptions, and proof-of-delivery evidence before operational use.
5. Close the product specification's privacy, support, retention, payment-provider, address-key, and launch-acceptance gates.

Until these decisions and controls are implemented and tested, this sandbox must remain synthetic-only and development-only.
