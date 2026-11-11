# Puja Admin Operations Sandbox

**Status:** Development-only rehearsal; not production authorization or an operational booking system.
**Preview route:** `/_dev/puja-admin-operations-preview`

## Isolation boundary

The sandbox uses fixed synthetic records and in-memory React state only. It resets on reload and does not read or write booking records, customer data, addresses, payment services, event registrations, or browser storage. Payment outcome controls change only synthetic fixture state; they do not initiate or reconcile a provider transaction. No booking is submitted, confirmed, reserved, or sent to a devotee.

The development role picker is a simulation, not Clerk authorization. It can be switched by anyone who can open the dev-only preview. Never reuse it as a live access-control mechanism.

## Development assumptions for owner review

### Simulated role/action matrix

| Simulated role | Sandbox permissions |
|---|---|
| Guest / Unauthorized role | No synthetic record or operational action access. |
| Puja Booking | View synthetic booking queues; propose alternatives; simulate confirmation or decline only for a request with a successful synthetic payment outcome. |
| Accounts & Payments | View synthetic payment outcomes and change those outcomes in the simulator; cannot confirm or decline a Puja. |
| Super Administrator | All sandbox actions, including synthetic payment outcomes and availability/capacity controls. |

Only the Super Administrator simulation can change global, deity, date, or capacity settings. These boundaries are provisional development assumptions. The production identity source and exact role/action matrix remain open for approval.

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

1. Approve the production role source and exact action matrix.
2. Define the operational availability source, capacity counting, reservation expiry/reconciliation, and date/time-zone rules.
3. Align the persistent booking/API status lifecycle with approved Option B before enabling submissions or any staff workflow over real records.
4. Close the product specification's privacy, support, retention, payment-provider, and launch-acceptance gates.

Until these decisions and controls are implemented and tested, this sandbox must remain synthetic-only and development-only.
