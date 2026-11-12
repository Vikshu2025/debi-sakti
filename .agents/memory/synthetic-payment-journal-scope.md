---
name: Synthetic payment-journal scope
description: Approved boundaries for the initial development-only payment reconciliation journal.
---

The first Payment Reconciliation Journal milestone is synthetic, in-memory, and scoped to existing Puja booking fixtures. Samagri payments are a separate future source extension. Journal outcomes are rehearsal records, not gateway verification. Real refunds, settlements, payment-provider integration, persistent financial records, and production authorization are outside this milestone.

**Why:** The owner asked to exercise journal creation, replay protection, and confirmation gating without connecting real payment systems or conflating Puja and Samagri transaction lifecycles.

**How to apply:** Keep future changes fixture-only until separately approved. Add Samagri under its own source type and order/payment status boundaries; do not infer gateway success or refund completion from journal statuses.
