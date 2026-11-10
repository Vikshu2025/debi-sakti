---
name: Platform identity and verification
description: Shared DEBI SAKTI account identity, initial verification, and guest-service boundaries.
---

Use the existing immutable Clerk account ID as the permanent DEBI SAKTI user identity across modules. Keep Community membership/content, puja drafts/bookings, profile data, and other service records logically separate and owner-scoped; sharing an identity must not expose one module's private data to another. Do not create a duplicate user table unless the user changes this decision.

Initial account activation and protected account actions require a verified email. Mobile may be collected optionally but must not be labeled verified unless Clerk reports it verified; phone-only activation is not supported until an SMS verification provider is approved and tested. Guests may browse and complete the booking review; authentication is required only to save a draft or submit a booking.

Booking submission must remain disabled until the user approves both a retention period and a functioning support contact, and approves the final booking privacy notice. No payment provider is selected.

**Why:** The user explicitly approved Clerk's immutable account ID as the platform-wide key, email-first activation, guest review, and keeping live booking submission off pending privacy/support decisions.

**How to apply:** Use the Clerk subject as each module's owner reference and resolve protected actions server-side. Keep guest preview state in the active flow through sign-in, but isolate or clear account-owned state when switching between authenticated users. Treat community prototype state as non-persistent unless the user approves and implements separate durable community storage.

Guest-to-account continuity must not put participant details, Gotra, Sankalp or addresses into URLs or plaintext browser storage. A temporary authentication handoff is not a saved account draft and must expire and be removed after successful saving or an account switch.

**Why:** Authentication can redirect or reload the booking page; keeping details only in React state loses a guest's completed review, while plaintext persistence exposes sensitive devotional data on a shared device.

**How to apply:** Preserve raw editor values across authentication, keep transient handoffs browser-bound and encrypted, and distinguish authenticated-owner tracking from the separate record of which draft successfully loaded.
