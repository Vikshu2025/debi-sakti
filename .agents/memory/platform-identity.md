---
name: Platform identity and verification
description: Shared DEBI SAKTI account identity, initial verification, and guest-service boundaries.
---

Use a permanent DEBI SAKTI DS identity as the stable platform identity for each person and registered entity. Use one shared, concurrency-safe, non-recycling number sequence for both; keep internal UUIDs as database primary keys and format user-facing IDs as `DS-` plus at least eight zero-padded digits. A person's Profile Name is editable and separate from legal name and DS ID. Multiple verified roles belong to the same person identity; any `/1`, `/2` role references are display-only.

Keep the existing immutable Clerk subject as the current login-provider reference and preserve it in all existing service ownership fields. Map `(provider, provider_subject)` to a DS person identity additively. Never merge people from matching names or contact strings, rewrite legacy owner fields, or trust client-supplied DS IDs, subjects, owner IDs, roles, or verification flags. Keep Community, Puja, Profile, payment and other records separately permissioned even when they share a DS identity. Hide raw Clerk subjects from ordinary user-facing screens.

The launch continues using the existing Replit-managed Clerk email/password sign-in and verified-email gates unchanged. Mobile OTP is a future target and must not be configured or treated as available without separate approval. Email/mobile contacts are optional identity contacts and are not verified by identity allocation.

Initial account activation and protected account actions require a verified email. Mobile may be collected optionally but must not be labeled verified unless a verified provider flow confirms it; phone-only activation is not supported until an SMS verification provider is approved and tested. Guests may browse and complete the booking review; authentication is required only to save a draft or submit a booking.

Booking submission must remain disabled until the user approves both a retention period and a functioning support contact, and approves the final booking privacy notice. No payment provider is selected.

**Why:** The owner later approved permanent provider-neutral DS person/entity identities while explicitly retaining Clerk subjects as internal authentication and legacy owner references. Email/password login remains unchanged for launch; mobile OTP is deferred.

**How to apply:** Resolve the current Clerk session server-side to the DS person identity for new platform identity displays and future shared services, but preserve Clerk-subject ownership for legacy records unless a separately approved migration is tested. Keep guest preview state in the active flow through sign-in, but isolate or clear account-owned state when switching between authenticated users. Treat community prototype state as non-persistent unless the user approves and implements separate durable community storage.

Guest-to-account continuity must not put participant details, Gotra, Sankalp or addresses into URLs or plaintext browser storage. A temporary authentication handoff is not a saved account draft and must expire and be removed after successful saving or an account switch.

**Why:** Authentication can redirect or reload the booking page; keeping details only in React state loses a guest's completed review, while plaintext persistence exposes sensitive devotional data on a shared device.

**How to apply:** Preserve raw editor values across authentication, keep transient handoffs browser-bound and encrypted, and distinguish authenticated-owner tracking from the separate record of which draft successfully loaded.
