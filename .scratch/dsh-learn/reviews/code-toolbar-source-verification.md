# CodeCard toolbar — bounded source verification

**Result: not exact / not ready for an exact-artwork pass.** The three filled unwrap paths, three filled wrap paths, and both copies of the copy filled path match the versioned source after coordinate normalization and normal Penpot float rounding. Both copy rectangles have real geometry/paint differences: their corner radius is 2px instead of 1.75px and their 0.875px stroke is inner-aligned instead of centered. These are not SVG command-normalization differences. The separate earlier PNG review found no obvious visual blocker at its preview resolution; it does not establish exact vector equivalence.

## Source and method

- Source: [`@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/index.js`](https://unpkg.com/@deepseek-ai/dsh-client-ui-primitives@0.2.1-rc.2/lib/index.js), fetched in full as text (536,728 characters), not executed. Compared complete definitions `IconNowrapFillArtwork`, `IconWrapFillArtwork`, `IconCopyOutlineArtwork`, their `Regular` wrappers, and the `CodeToolbar` icon call sites. The source SVGs have `viewBox="0 0 16 16"`, `fill="none"`; regular copy has `strokeWidth: 1`. Toolbar uses `size: 14`: wrapped selects `IconNowrapFillRegular`, unwrapped selects `IconWrapFillRegular`, uncopied selects `IconCopyOutlineRegular`.
- Read-only live Penpot file `cb968b8f-2080-8126-8008-ea3dfbbe35ff`, page `585ce1b5-f426-8075-8008-ea64d1615f4a`. Compared native path `d`, shape bounds, corner radii, fills, strokes, tokens, and zero rotation/flip. No export or page/mode switch.
- Normalization: translate Penpot absolute page coordinates by the artwork group's origin and compare to source coordinates multiplied by **14/16 = 0.875**. The groups are actual 14 × 14 viewports, not 16-unit paths whose CSS width was ignored. `H`/`V` converted to `L`, commas/whitespace, and closing syntax are equivalent; coordinates from native `d` show float rounding up to roughly 0.001px, not different artwork. The comparisons cover every command and coordinate of each listed filled path, not just path count or appearance.

## Path mapping

IDs below have the common prefix `644554f3-9c28-803f-8008-`; suffixes identify the exact nodes. Each group contains a separate unpainted 14 × 14 importer-bounds rectangle, not source artwork.

| Icon / group suffix | Source element order → Penpot child suffix | Result |
| --- | --- | --- |
| Unwrap `eb43f1c316ef`, origin (4519, 11997) | left bar `eb43f1c5a56d`; arrow `eb43f1c5d601`; right bar `eb43f1c5d602` | Three filled paths match after normalization. |
| Wrap `eb4441abbf04`, origin (5095, 11997) | curved arrow `eb4441ae928f`; left bar `eb4441ae9290`; right bar `eb4441ae9291` | Three filled paths match after normalization. |
| Copy on `eb4414b61f87`, origin (4547, 11997) | rect `eb4414b932ea`; filled path `eb4414b97581` | Filled path matches; rectangle differs as detailed below. |
| Copy off `eb4454b80067`, origin (5123, 11997) | rect `eb4454bab8f5`; filled path `eb4454baf87c` | Same: path matches; rectangle differs. |

All filled paths have no strokes and are bound to `dsh.color.text.secondary`; the two copy rectangles have no fills and their stroke color is bound to the same token. The source filled paths and rect stroke use `currentColor`. Color token semantic mapping and dark rendering are outside this coordinate comparison.

## Copy rectangle mismatch

Source fields: `x="1.52075" y="4.07373" width="10.3932" height="10.3932" rx="2" stroke="currentColor"`; regular wrapper `strokeWidth: 1`, default SVG stroke alignment centered. At 14/16 these become x=1.33065625, y=3.56451375, width=height=9.09405, rx=1.75, stroke width=0.875. Both Penpot rectangles read relative x=1.330875, y=3.56475, width=height=9.093875, radius=2 on all corners, strokeWidth=0.875, `strokeAlignment: inner`. Position and size are within about 0.00024px of the scaled values. Radius differs by **0.25px**, and inner stroke paint falls inside the rectangle rather than straddling its edge; its nominal outer paint extent is inset by 0.4375px versus the centered source, before corner effects. Neither difference is attributable to relative/absolute commands or harmless float rounding.

## Scope and handoff

The path comparison closes the previous missing independent source-path check, but does not certify exact copy rectangle artwork. No canvas changes or new tokens. This is not a new visual, accessibility, runtime, clipboard, keyboard, scroll, focus, dark-mode or full-library review. The [earlier independent review](independent-batch-code-block.md) and [build report](../components/code-block-build.md) retain those limits. Next: the assigned CodeCard owner should resolve or explicitly accept the two copy rectangle mismatches before claiming exact artwork fidelity; the complete-library owner retains the separately documented remaining checks.

## Correction verification — current verdict

**Ready for the bounded exact-artwork pass; no remaining mismatch in the two corrected rectangles.** The original result and handoff above are historical and are superseded for these two differences only. This verdict combines the earlier full source-path comparison with a later independent live readback; it is not a fresh broader review.

In file `cb968b8f-2080-8126-8008-ea3dfbbe35ff`, page `585ce1b5-f426-8075-8008-ea64d1615f4a`, with `modes/light` active, both `644554f3-9c28-803f-8008-eb4414b932ea` and `644554f3-9c28-803f-8008-eb4454bab8f5` now read all four radii as **1.75**, stroke width **0.875**, and stroke alignment **center**, matching source rx=2 and stroke=1 scaled by 14/16. Both have no fills and one solid stroke. Their live `shape.tokens` maps bind all four corners to `learn.code-block.icon.copy.radius`, stroke color to `dsh.color.text.secondary`, and stroke width to `learn.code-block.icon.copy.stroke.width`. The radius and stroke-width tokens resolve to 1.75 and 0.875; the active light stroke reads `#61666b`. These are actual subsequent shape and token readbacks, not reliance on a correction report.

Both rectangles still read relative to their artwork group x=1.330875, y=3.56475 and width=height=9.093875, matching the previously documented scaled source values within approximately 0.00024px of normal float rounding. No canvas mutation, page or mode switch, export, or new token was performed. This exact-artwork pass does not certify Dark mode, runtime behavior, accessibility / WCAG AA, or full-library readiness; their existing owners and checks remain unchanged.
