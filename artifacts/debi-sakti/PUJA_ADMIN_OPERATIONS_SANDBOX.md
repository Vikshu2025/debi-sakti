# Puja Admin Operations Sandbox

**Status:** Development-only rehearsal; not production authorization or an operational booking system.
**Preview route:** `/_dev/puja-admin-operations-preview`

## Isolation boundary

The sandbox uses fixed synthetic Puja and Samagri records, synthetic inventory, and in-memory React state only. It resets on reload and does not read or write booking records, customer data, addresses, payment services, event registrations, or browser storage. Payment outcome controls change only synthetic Puja fixture state; the Samagri payment status is displayed read-only. Nothing initiates or reconciles a provider transaction. No booking or order is submitted to a live service, no date or stock is reserved, and no message is sent to a devotee.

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
| Delivery | Assigned delivery operations only. |
| Super Administrator | All listed actions across all departments, staff permissions, and capacity/availability; can act personally without delegating to specialist staff. |

Guest and Unauthorized are access-test states, not operational roles; both see no synthetic records or actions. The five named roles above are the proposed operational roles.

Only the Super Administrator simulation can change global, deity, date, or capacity settings. Specialist permissions are restricted to their respective department, apart from viewing their own audit entries.

This sandbox operationally rehearses Puja queue actions, synthetic payment outcomes, capacity/availability, and Samagri/inventory workflows. Delivery and staff-permission scopes are represented in the permission model but have no records or operational controls here. The role picker remains freely switchable by a development-preview visitor and does not use Clerk roles.

### Audit requirements in the sandbox

Sensitive simulated staff actions require a reason and record actor label, timestamp, action, change, and reason. The audit view is read-only; there are no edit/delete controls or permissions. Resetting the synthetic fixtures archives their action entries into the session audit and appends a reset entry rather than clearing history. The audit is still in-memory and clears on page reload; it is not a durable or tamper-resistant production audit system.

### Samagri and inventory rehearsal

- The queue and detail view use only `SIM-SAM-*` synthetic orders. Order/fulfilment status and payment status are separate fields. Payment status is read-only in this workflow and has no gateway connection.
- The simulated fulfilment path is `Received → Preparing → Packing → Ready for handover → Handed over → Completed`, or `Ready for handover → Dispatched → Completed`. Eligible pre-completion states can be cancelled. A pending or unsuccessful synthetic payment cannot enter or continue fulfilment; cancellation remains available.
- “Dispatched” is a status-only rehearsal. There is no carrier, delivery assignment, tracking, or proof-of-delivery workflow.
- The catalogue uses `SIM-INV-*` synthetic items. Stock-on-hand must remain a non-negative whole number. Staff can add or remove whole units and configure a non-negative whole-number low-stock threshold; each change requires a reason and records actor label, time, change, and reason.
- The low-stock indicator is active when `stock on hand ≤ configured threshold`.
- Order status changes do not reserve, deduct, or replenish stock. Inventory is not coupled to orders in this milestone.
- Only the Samagri & Inventory specialist and Super Administrator can view or manage this workspace. Puja Booking, Accounts & Payments, and Delivery receive no Samagri/inventory permissions or records. Payment outcome remains outside this workspace.
- Super Administrator has the complete Samagri/inventory permission scope and may rehearse these actions personally. Staff-permission management is only represented in the role model; no account or permission editor exists in this sandbox.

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

1. Define the production role source and exact action matrix, including staff creation/suspension, assignment, scope changes, and approval requirements.
2. Define the operational availability source, capacity counting, reservation expiry/reconciliation, and date/time-zone rules.
3. Align the persistent booking/API status lifecycle with approved Option B before enabling submissions or any staff workflow over real records.
4. Close the product specification's privacy, support, retention, payment-provider, and launch-acceptance gates.

Until these decisions and controls are implemented and tested, this sandbox must remain synthetic-only and development-only.
