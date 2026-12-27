# 03: Apply the approved tab glyph

**What to build:** Let the learner recognize the same exact owner-approved DSH Learn glyph in the right-sidebar launcher and the open tab without changing how the panel is found, opened, focused or closed.

**Blocked by:** [02 — Show actual-size glyph options](02-preview-glyph-options.md) resolved and [G1 — explicit owner approval](../map.md#g1-explicit-owner-approval) recorded; [01](01-effective-tab-boundary.md) is transitive. Do not begin final code without the exact approved variant and its four native views. Installed verification also requires safe candidate loading on the same owned stand.

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec D3–D4, T1/T3 and state mapping](../spec.md#L30-L50), [Task behavior and contract](../../dsh-learn-roadmap/issues/83-better-sidebar-tab-icon.md#L34-L46), [criteria and testing](../../dsh-learn-roadmap/issues/83-better-sidebar-tab-icon.md#L54-L62), 01's effective version record, and the exact dated [G1 decision and approved views](../map.md#g1-explicit-owner-approval) once present.
- [Learn registration](../../../packages/learn/src/client/index.ts#L10-L14) and [ordinary descriptor](../../../packages/learn/src/client/index.ts#L21-L41), [narrow local type](../../../packages/learn/src/client/host-types.ts#L34-L49), [mounted capture](../../../tests/client/mounted-panel.ts#L239-L273), and [existing built-client test](../../../tests/client/panel.test.tsx#L18-L73). Assert the descriptor that Learn hands over, not vendor internals. Keep the glyph cosmetic, with no change to accessible names or tab or chat behavior.
- [Design acceptance: details, contrast and controls](../../../docs/agents/design-acceptance.md#L11-L26), [review and fixes](../../../docs/agents/design-acceptance.md#L43-L50), [safe installed candidate check](../../../docs/TEST-STAND.md#L34-L41), and [What to test](../../../AGENTS.md#L68-L76). Use the approved captures instead of a Penpot board. Do not reset the stand or bypass its stop refusal; follow the [stand safety prerequisite](../map.md#groups-and-blocking-edges).

## Screen and state references

- Screen/group ID and board path: not applicable (host chrome; no Penpot board). Exact approved references come from G1, not from an existing product screen or a screenshot of a different plugin.
- [Native states](../spec.md#L43-L50): **Better Sidebar launcher — DSH Learn entry, tab not open** and **Better Sidebar open tab — DSH Learn chip, tab open**. Include normal appearance, meaningful visible state and keyboard focus, and opening and closing; preserve layout and both labels. Compare base Light and Dark and `dsh-claude-style` Light/Dark at narrow and wide panel use.

## Expected changes

- `packages/learn/src/client/host-types.ts`: narrow optional `icon` type matching the effective contract. `packages/learn/src/client/index.ts`: the approved glyph in the existing ordinary descriptor. `tests/client/panel.test.tsx`: focused regression through the existing `apply(ctx)` capture; no new seam. Record installed/design-acceptance results in this ticket and retain sanitized captures in the existing `.local/stand/evidence/` output. No change to preview materials, manifest icon, runner, or vendor.
- Estimate: 14–22 KB of document inputs, up to 5 code references, roughly 70–150 changed lines across three code/test files and this ticket's record. A registration failure points to Learn's descriptor/type or its test; a visual mismatch in what Learn supplies points to the glyph, not a vendor CSS override.

## Implementation acceptance criteria

- [ ] The exact dated G1 approval and four matching previews precede the first final glyph code. The built candidate contains only the approved option, supplied as one size-aware `icon` callback using the host's size and inherited semantic color.
- [ ] The focused mounted check through `apply(ctx)` observes Learn's callback at the requested size and the existing `dsh-learn:panel` identity, `single: true`, and localized title and description. No second seam or vendor-behavior test.
- [ ] No changes to the package manifest icon, Better Sidebar, its DOM or styles, or new learner state, setting, storage, operation or stream. Final evidence is for Learn only.

## Product and design acceptance

Run these checks at the [existing product-check step](../../../WORKFLOW.md#L171-L183) after implementation. The mounted check is not installed evidence.

- [ ] On the authorized disposable stand after verifying the installed build and refreshing, the approved glyph replaces the cube in both actual locations; labels, user-initiated entry, keyboard focus, open/close and panel body are unchanged. No change to transitions, NAV-46 loading, or behavior without Better Sidebar.
- [ ] A fresh reviewer compares the actual launcher and chip with the approved captures in the existing design-acceptance step, in base and `dsh-claude-style` Light/Dark and narrow/wide use. Record actual dimensions and ≥3:1 contrast for the identifying glyph and meaningful focus or visible state, plus the interaction results. No critical or major finding remains open; do not mark a check passed if stand safety blocks it.
