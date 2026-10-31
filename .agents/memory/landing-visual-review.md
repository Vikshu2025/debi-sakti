---
name: Landing visual review
description: Review the DEBI SAKTI landing page against the owner-approved cosmic artwork and responsive interface decisions.
---

When changing the landing hero, use the approved user-supplied cosmic artwork as the visual reference without altering the source image. Verify the actual rendered page at narrow phone widths and desktop; ensure the prompt and Shankh control remain visible on mobile, the artwork is not unintentionally cropped or hidden under fixed navigation, and the existing destinations remain available.

**Why:** earlier CSS-only confidence missed a mobile layout where the artwork pushed the prompt below the fold and a desktop layout where the image extended beneath fixed navigation. The user asked for verification of the rendered result, not speculative adjustments.

**How to apply:** take fresh screenshots at 320px, 390px and desktop after visual changes, compare them with the supplied reference, and correct only issues visible in those renders.

For staged, timed welcome screens, the preview capture may occur before text and buttons finish revealing. Verify the completed state with a delayed browser capture or hydrated DOM check before treating animation-hidden content as missing.

**Why:** the preview screenshot settles quickly and can capture an intermediate frame even when the reveal sequence completes normally.

**How to apply:** preserve a first-frame check for entry behavior, then wait beyond the configured reveal duration for a second render and confirm all controls are visible and usable.
