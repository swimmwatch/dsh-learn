# Pill inline visual review

**Verdict: ACCEPT — Light batch only.** Independently viewed the single inline PNG export of gallery `644554f3-9c28-803f-8008-eb442ffdcf98` in file `cb968b8f-2080-8126-8008-ea3dfbbe35ff`, page `585ce1b5-f426-8075-8008-ea64d1615f4a`. Inline image handle: `sha256:7ac69a025bdc457285191cd01bab67d2dd93dc2cd0f063f59b63cfbd3a25514e` (preview may be resized or re-encoded). No local PNG is claimed.

## Evidence

All six cells were visible and inspected: Static / Inactive, Static / Active, Interactive / Default, Interactive / Hover, Interactive / ActiveHover, and Interactive / ActiveDefault. Their labels are legible; ActiveHover has a dark label and a light hover fill, with no opaque gray-filled artifact. No visible clipping was observed.

Read-only native readback on the same file and page confirms all six labels have finite ink bounds contained within their label boxes and pill bounds; all pills are 24 px high. ActiveHover ink is 52.2734375 × 14.5 px within a 53 × 18 px label and 69 × 24 px pill. Its fill is `#263148` at 0.06 opacity, label `#0F1115`, shadows `[]`, and inner solid stroke `#979DA6` at 1 px. The other two active cells retain native 1 px inset shadows.

The ActiveHover stroke is a geometrically equivalent static Penpot mirror, with no layout impact or source palette change; it is not the source CSS implementation. The original CSS inset-shadow role is retained in metadata, as documented in the [prior readback](pill-render-rereview.md). Source RGBA is retained.

## Limits and handoff

No canvas, source, mode, or page changes were made. No tokens were created or proposed. Dark actual paint, the full library, token governance, accessibility and WCAG remain unverified and are not accepted by this review. Host fonts are preview-only; focus and disabled rendering are not established by Pill-specific source CSS. The lead retains ownership of the open Dark and full-library gates and their next verification.
