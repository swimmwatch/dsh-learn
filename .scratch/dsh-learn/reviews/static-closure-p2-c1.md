# Independent static closure review — P2 C1

Scope: Input, Select and Tabs only, file `cb968b8f-2080-8126-8008-ea3dfbbe35ff`, page `585ce1b5-f426-8075-8008-ea64d1615f4a`, Base Light. Read-only Penpot review after writers joined; one inline PNG export per assigned frame, in order, visually inspected. Compared the [canonical acceptance matrix](../../../docs/design/penpot/component-library-acceptance.md), [coverage matrix](../../../docs/design/penpot/component-coverage-matrix.md), [prior review](static-closure-p1-c1.md), [Input reconciliation](input-lead-reconciliation.md) and current owner reports. No design, page, mode or token changes.

## Assigned static results

| Block | Frame ID | Static ready | Evidence |
| --- | --- | --- | --- |
| input | `e24280e9-9035-8039-8008-eaad03397ad1` | Yes | Visible text, search, number and multiline cells; empty, filled, focus, disabled/read-only and applicable owner errors; labels/hints and labeled leading-icon search. Source aliases independently reconciled by lead. |
| select | `e24280e9-9035-8039-8008-eaad03904399` | Yes | Actual closed/open and selected/unselected cells, options, hover, focus at two label lengths, disabled, error, filtered/empty/no-result search, long-label truncation with full value, and Learn-owned multiple-selection illustration. No visible clipping of rings or text. |
| tabs | `e24280e9-9035-8039-8008-eaad03e5b2df` | Yes | Actual distinct Control and Tabs, both selections, hover and focus, supported Control disabled cases, long labels, and readable theory/practice content. The prior missing Control focus paint is now visible as a blue inner ring on selected segment `e24280e9-9035-8039-8008-eaae0d5fb1f5`. Readback confirms 135×28, solid 2px inner `#4176e6` stroke and retained three elevation shadows; inactive segment `e24280e9-9035-8039-8008-eaae0d5fb1f3` has neither stroke nor shadow. The source CSS 2px outline with -2px offset is represented by the tokenized inner-stroke static mirror described in the [owner report](../components/tabs-build.md). This resolves the P1 static finding. |

The Tabs focus underline is a documented 1px geometric projection of the source 4px CSS underline offset, not a claim that Penpot reproduces browser baseline metrics. A disabled SegmentedTabs prop is not invented. The multi-answer illustration is a Learn composition, not an SDK multiselect claim; Choice groups also cover multi-answer.

## Inspected inline exports

1. Input: `sha256:f02f539863e17af24ec5a4a86328519c34d2677cda0017697be2fa44534971ee`.
2. Select: `sha256:0964423b2b02d81586bc7e67fe6efa17473d16e6a48e61a5c353a2195708970a`.
3. Tabs: `sha256:e90c78f2bcb7eac7b9b70e04621cc7c800d99a058187620dd6b759f8d7e8b287`.

## Source warnings and remaining gates

- Input source placeholder is pale and focus is a thin 0.5px border; disabled/read-only rendering is unspecified. These source limitations are not silently recolored or treated as proof of accessibility.
- Select/Combobox are owner compositions. Its literal ellipsis and contained focus illustrations do not establish runtime truncation or keyboard behavior; source menu blur/saturation remains qualified.
- Tabs underline positioning is an annotated projection, not a browser font-metric verification. Static constrained-width studies do not prove browser adaptation. Inter/JetBrains Mono are preview fonts, not proof of host inheritance.
- Full token governance, accessibility/contrast, actual dark and Claude themes, runtime keyboard/ARIA and application behavior remain separate open gates. This review does not assert whole-library readiness or authorize screens. No new tokens proposed.

Next: the lead combines the independent assigned-block reviews and owns the remaining full-library gates before screens.
