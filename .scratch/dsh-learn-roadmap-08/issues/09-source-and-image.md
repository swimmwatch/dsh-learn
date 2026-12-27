# 09: Show pinned sources and course images

**What to build:** Open the exact source copy or an explicit fallback from the step, and keep the step readable when a structured course image cannot load.

**Blocked by:** 08 (and its merged Task 06 gate).

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec stories 9–18](../spec.md#L25-L34), [source and material decisions](../spec.md#L54-L57), [component/product checks](../spec.md#L64-L66), [`getSource` availability](../../../docs/contracts/reading.md#L722-L755), [image and source DTOs](../../../docs/contracts/entities/course.md#L901-L915) and [source fields](../../../docs/contracts/entities/course.md#L984-L1013). [STEP-14–18/21/25/30](../../../docs/business-logic/lesson-steps.md#L40-L65), [MAT-86–92/126/127](../../../docs/business-logic/materials.md#L561-L573).
- [DESIGN references and images](../../../DESIGN.md#L327-L342) and [hand-off alternatives, retry and focus](../../design-workflow-2026-11-12/final-handoff.md#L192-L202). Use generated `getSource` binding through the existing Client API/hook boundary and native ReferenceChip/controls. Consume the 08 step material slot without changing the existing Markdown renderer, window, outline, authorization, routing or 06 About.

## Screens and snapshot paths

Use the [read-only 2295 root](../../dsh-learn-roadmap/screens.md#where-the-designs-are). Use the loaded [TEXT-STEP boards](08-text-material.md#screens-and-snapshot-paths) as frame references only.

| Sheet and relevant states | Board ID / Light path |
| --- | --- |
| `C-07` `Source reference`, `Saved source version`, `Source unavailable`, `Illustrative excerpt` | `C-07/e24280e9-9035-8039-8008-eaad05658600.png` |
| `C-15` `Image · loaded`, `Image · loading`, `Image · error · Retry keyboard focus`, `Image · unavailable`, `Image · recovery` (image reference only) | `C-15/e24280e9-9035-8039-8008-eaad05086b67.png` |

No dedicated original-only board: use the C-07 detail primitives with explicit version/time/reason and separate action. STEP-25 keeps caption and alternative text after failure, even where an illustrative label suggests waiting.

## Expected changes

Edit `packages/learn/src/client/reading/step-material.tsx` and `packages/learn/src/client/reading/lesson-copy.ts`; add `packages/learn/src/client/reading/step-source.tsx`, `packages/learn/src/client/reading/step-image.tsx`, `packages/learn/src/client/reading/use-step-source.ts`, `tests/client/step-source-image.test.tsx`. Keep data/abort in the owning hook, not a new subscriber, and the same mounted test seam. Estimate: ~22–30 KB input, ~7 code references, ~300–350 changed lines in 6 files.

## Acceptance criteria

- [ ] Chips stay in material order, show the used/earlier version without substituting a later one, and bind the chosen step and exact ref. A late detail response cannot replace a different selection.
- [ ] The native detail shows saved files first, exact known place and excerpt, derived text labeled, and surviving ordered files for a partial copy. Original-only explains version/read time/reason and separately opens an eligible original with a change warning; unavailable has no invented action or replacement version.
- [ ] Use safe native viewing only where verified; offer Download of the saved PDF otherwise, with CSP intact. Do not mount a different viewer or probe the PDF engine. Keyboard entry, focus and return use native controls and are checked through `apply(ctx)`.
- [ ] Only structured authorized image links load; preserve caption/alternative text/source where applicable. A broken image retries only itself and offers a source if available; not-passed-on has an explicit local state, not a failed fetch. Other text stays available and no retry writes progress.
