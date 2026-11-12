---
name: Synthetic payment-journal scope
description: Boundaries for separate development-only Puja and Samagri payment reconciliation journals.
---

The Puja and Samagri Payment Reconciliation Journals are separate, synthetic, in-memory rehearsal modules with distinct source fixtures, references, and status updates. The Puja journal changes only Puja payment/eligible confirmation state; the Samagri journal changes only Samagri payment status and never advances fulfilment, inventory, or shipments. Neither journal verifies a gateway. Real refunds, settlements, payment-provider integration, persistent financial records, and production authorization are outside these development rehearsals.

**Why:** The owner wants payment and service lifecycles rehearsed without real payment systems, while keeping Puja booking and Samagri order records and state machines distinct.

**How to apply:** Keep these modules fixture-only until separately approved. Preserve source separation and payment/order/fulfilment independence; never infer gateway success or refund completion from a synthetic journal status.
