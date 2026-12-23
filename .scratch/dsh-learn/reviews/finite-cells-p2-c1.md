# Finite cells — independent serial review, pass 2

**NOT READY.** `blockReady`: `lesson-text=false`, `code-block=false`, `overlays=false`. File `cb968b8f-2080-8126-8008-ea3dfbbe35ff`, page `585ce1b5-f426-8075-8008-ea64d1615f4a`, Base LIGHT. Read-only design review; no page, mode, token, asset or canvas changes. Compared [previous independent pass](finite-cells-p1-c1.md), [text/code baseline](typed-repair-p2-c2.md), [overlay baseline](typed-repair-p2-c3.md), latest respective owner reports and [full block acceptance](../../../docs/design/penpot/component-library-acceptance.md#L13-L16).

## Serial exports, inspected

| Block | Frame | SHA-256 of returned preview |
|---|---|---|
| lesson-text | `e24280e9-9035-8039-8008-eaad045a527f` | `f0428717f06e657c87612ade8296698a90ccb04d397b8afd887019727798c81a` |
| code-block | `e24280e9-9035-8039-8008-eaad04ad1a0b` | `36a103072967afb2d04cb94c6f458e486090f6eece2b76f6a52e228d77e26b96` |
| overlays | `e24280e9-9035-8039-8008-eaad05365601` | `477bcb6c8c4d668499e589f530e036b975b174f9583c423086d7c3399b7bf6d2` |

## Findings and deliveredTasks

### High — lesson-text

- **Link repair: not delivered to exact source.** Focus `644554f3-9c28-803f-8008-eb22443fdbcc` is now readable, unlike pass 1; the overprint is fixed. But hit area `644554f3-9c28-803f-8008-eb28dae540a3` has a 2px outer stroke and **no shadow**, versus [Markdown CSS](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/markdown/MarkdownText.module.css) `box-shadow: 0 0 0 2px`. The dotted 1px underline `644554f3-9c28-803f-8008-eb28ee107ee0` is separately constructed; its CSS baseline offset remains approximate. Both the hit board and its main clip, and the image shows the ring visibly truncated at the well edge. Preserve the three distinct existing masters; no duplicates.
- **Blockquote and inline paragraph: delivered as current static samples.** Quote main `644554f3-9c28-803f-8008-eb1de6893f4c` is row flex, border `644554f3-9c28-803f-8008-eb1de6958b75` binds `learn.lesson-text.quote.border`, and text is non-absolute. Inline main `644554f3-9c28-803f-8008-eb227958a46f` contains actual paragraph row `644554f3-9c28-803f-8008-eb2a04271ee2` with visible prefix/chip/suffix. Multiline behavior is not established.
- **3×4 table and static viewport: delivered.** Existing `644554f3-9c28-803f-8008-eb22530038ac` clips 604px rows within 500×170px; four distinct rows and source header/body border roles are visible and measured. Three-column CSS uses table fill with overflow below the minimum content width, not necessarily the four-column wide hook. Static clipping does not prove scrolling.
- **Wrap, compact list and captions: partial.** Ordinary wrapping and separate compact list items appear; SDK and Learn captions are visible and Body spacing remains fixed. Identifier `644554f3-9c28-803f-8008-eb2bb1c81293` is genuinely unbroken, but 755.11px ink exceeds its 360px layer and is visibly clipped. Unlike pass 1, it no longer contains a newline; it still fails the requested displayed unbroken-input wrap case. No runtime CSS wrap claim follows from Penpot.

### High — code-block

- **Both assigned toolbar tasks: not delivered.** Image hash is identical to pass 1 and typed baseline. Nested read identifies visible text glyphs `↩` (`644554f3-9c28-803f-8008-eb1de3dae666`), `↪` (`644554f3-9c28-803f-8008-eb1df3a16670`) and `▢` (`644554f3-9c28-803f-8008-eb1e21712c5b`, `644554f3-9c28-803f-8008-eb1e21bbb397`) inside nominal 24px action rows, not the actual SVG artwork and controls. Separate faithful copy/wrap/no-wrap focus-visible cells are not established. Existing viewport and streaming specimens are present; do not replace them or shrink a 36px Button absent source qualification. No unsupported states should be invented.

### High — overlays

- **Modal: delivered as the requested static specimen.** Mask `644554f3-9c28-803f-8008-eb3520fc1a49` is 428×234, black 24%, containing existing 380×186 dialog `e24280e9-9035-8039-8008-eab04040ef22` inset 24px. Its `learn.overlays.elevation.prominent` binding resolves to three visible shadow layers. Source close paths, 28px wrapper and footer dimensions were measured in pass 1; the current export visibly shows mask, dialog, close and aligned actions. This supersedes the no-mask/no-elevation finding, not runtime or backdrop blur verification.
- **Risk: substantially delivered; final source grouping comparison remains open.** Both existing mains `e24280e9-9035-8039-8008-eab0fee977f2` and `e24280e9-9035-8039-8008-eab11bf830ef` now bind prominent elevation and show 24px title boxes, source warning path groups, close wrappers, 72/136px action controls and unchecked/disabled versus checked/enabled gates. This supersedes pass 1's missing elevation and 20px line box. Owner still flags source grouping comparison incomplete; do not claim runtime gate behavior.
- **Tooltip: placements and light aliases delivered; complete source comparison remains open.** Right/top/bottom/shortcut are adjacent to actual static Button instances. Shortcut `644554f3-9c28-803f-8008-eb2268ce2734` measures 7px left/5px right, key 16px with 8px label gap. Light actual fill is #2C2C2E and binds `learn.overlays.tooltip.bg`. [Theme commit 687f282](https://raw.githubusercontent.com/deepseek-ai/deepseek-harness/687f282e8625c6b8d11ff58211a90524be2e4317/packages/client/ui-theme/src/styles/design-platform.css) specifies #2C2C2E light, #43454A dark and 18% white key mix. Inactive dark token's raw reference points to #43454A, but its `resolvedValue` reports the active light value: it is not proof of dark rendering. No TeX requirement applies.
- **Toast/gallery: partial.** Success/action `644554f3-9c28-803f-8008-eb22b50c121c` has a separate actual static action board `644554f3-9c28-803f-8008-eb2c5af83083`, #353638 light fill, white label role and three bound shadow layers. Theme source defines dark #43454A and white label; dark rendering is unverified. Visible success `644554f3-9c28-803f-8008-eb22b52fc4a2` is still the Unicode `✓`, not exact SDK artwork. Captions and the formerly near-empty Preview HoverCard now show actual text, but this does not complete source icon fidelity.

## Boundaries and next action

Light static export and targeted nested bounds/bindings only; no dark/Claude rendering, browser runtime, keyboard, ARIA, copy, scrolling, overflow-wrap engine, exhaustive accessibility or token audit. Weak colors inherited from source are warnings, not construction defects. No new tokens proposed. Choice groups can cover MultianswerSelect acceptance; no invented SDK multiselect is required. Static measured changes are evidence for the specimen, not runtime proof. Library-wide readiness and screens remain separately gated.

Next: lesson-text owner resolves focus shadow/clearance and visible unbroken-input wrap; code-block owner replaces glyphs with source controls and adds supported focused samples; overlays owner replaces the Toast success glyph and completes source grouping comparisons. Designated serial reviewer then re-exports affected frames and checks full acceptance. 
