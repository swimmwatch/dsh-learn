# Independent review — overlays Modal/Risk assigned patch

**batchReady: true** for the assigned Light static patch only. **blockReady: false** for the entire overlays library block; missing requirements remain in the build report. Severity: no blocking defect found within this narrow patch; incomplete full block is a high-severity readiness gap, not a claim that the assigned patch failed.

## Evidence

- File `cb968b8f-2080-8126-8008-ea3dfbbe35ff`, page `585ce1b5-f426-8075-8008-ea64d1615f4a`, target `e24280e9-9035-8039-8008-eaad05365601`. One target PNG export was successful and inspected: `sha256:36b284a59832cb3b4c7682892b315acb800421a5ee4aa400a33fcecedc2609f8` (1200 × 1600 preview). Mask is visibly behind the dialog; both Risk states are visible with correct illustrative checkbox and confirm states. No obvious clipping or overlap in those samples. Shadow subtleties cannot be established pixel-for-pixel by this preview.
- Mask `644554f3-9c28-803f-8008-eb3520fc1a49`: actual black #000000 opacity 0.24, binding `learn.overlays.modal.mask`, 428 × 234. Child dialog `e24280e9-9035-8039-8008-eab04040ef22` is 380 × 186 at +24/+24, yielding 24 px on all sides. Title `e24280e9-9035-8039-8008-eab040b3ec53` starts 24 px from dialog left; close wrapper `644554f3-9c28-803f-8008-eb18e876b270` measures 28 × 28.
- Dialog and both Risk mains `e24280e9-9035-8039-8008-eab0fee977f2` and `e24280e9-9035-8039-8008-eab11bf830ef` bind `learn.overlays.elevation.prominent` and each has the same three nonhidden native drop shadows: black 0/0 blur 0 spread 0.5 alpha 0.1608; 0/3 blur 8 alpha 0.0392; 0/0 blur 20 alpha 0.0510. These are 8-bit-rounded representations of the [pinned source](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/687f282e8625c6b8d11ff58211a90524be2e4317/packages/client/ui-theme/src/styles/gradient-shadow-text.css), not browser pixel equivalence.
- Risk titles `e24280e9-9035-8039-8008-eab0ff51b2bc` and `e24280e9-9035-8039-8008-eab11c77a55e` both read 16 px, line-height 1.5, 24 px high, same text. Their registered assets are `e24280e9-9035-8039-8008-eab10ca80390` and `e24280e9-9035-8039-8008-eab12abdd2c0`; dialog asset `e24280e9-9035-8039-8008-eab07642601d` resolves to the inspected main. Dialog is a Learn owner composition, not an SDK Modal asset.
- [Source theme](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/687f282e8625c6b8d11ff58211a90524be2e4317/packages/client/ui-theme/src/styles/design-platform.css) specifies mask 24% Light and 50% Dark. Dark rendering and the actual dark token were not independently inspected in this read-only Light review.

## Findings and limits

- **High — full block incomplete:** the [build report](../components/overlays-build.md) documents unresolved Toast icon and other Tooltip/Toast/HoverCard, Risk grouping, matrix and library coverage; these are separate from this assigned patch. Existing report's earlier provisional statements are historical and must not be treated as the latest material readback.
- **Limitation:** No Dark mode change or export; previous Dark group export failure has no established cause. No browser runtime, ARIA, keyboard, functional gating, full WCAG or token-governance audit. Inter is a design preview, not a host-font guarantee. Source contrast weaknesses are not authorization to alter the palette. No shapes, tokens, assets or modes were changed in this review.

Next action: overlays owner completes the remaining documented library gaps and arranges their independent verification; ownership of any Dark export diagnosis is not established here.
