# 04: Restore ready outline hierarchy and response

**What to build:** Keep the learner oriented in a distinct ready outline with readable hierarchy,
focused controls, solid progress tracks and the same open step through local failure and Retry.

**Blocked by:** [02 — Keep reading stable while an image loads or fails](02-stabilize-lesson-image.md)
(shared reading-browser helper) and [03 — Restore the centered reading column](03-center-reading-column.md)
(shared lesson stylesheet; 01 is transitive, including the mounted lesson-frame tests).

**Status:** ready-for-agent

## Inputs

- [Spec D2–D3](../spec.md#L60-L82), [D6–D7](../spec.md#L108-L137),
  [Task S2/S6/S10/T11](../../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#L29-L48),
  [NAV-19/20, NAV-25–28, NAV-39–40 and NAV-44–51](../../../docs/business-logic/library-and-navigation.md#L275-L299),
  [outline failure and Retry](../../../docs/business-logic/library-and-navigation.md#L305-L324), and
  [getProgram snapshot and retry](../../../docs/contracts/reading.md#L388-L428).
- [Existing outline](../../../packages/learn/src/client/reading/outline.tsx#L29-L202), [outline style rules](../../../packages/learn/src/client/reading/lesson-styles.ts#L141-L212)
  and [layout/visibility owner, read only](../../../packages/learn/src/client/reading/lesson-frame.tsx#L131-L193).

## Boards and states

- `NAV-PROGRAM` ready overlay for `Program 2.1` and `Program 2.2` at 300/480/640: all six exact
  [originals and paths](../map.md#ready-outline-originals-and-sheets). `TEXT-STEP` adjacent ready
  `design/56dfeee2-bda7-806c-8008-f105dc76d4eb.png` and outline-only error
  `design/56dfeee2-bda7-806c-8008-f105dc772764.png` show the continuous tone, selection and local Retry
  with retained material. Wide outline is part of the text-step board, not the standalone program.
- `C-11` `design/e24280e9-9035-8039-8008-eaad0591e88d.png` (disclosure, wrapping, response) and
  `C-13` `design/e24280e9-9035-8039-8008-eaad05c12691.png` (empty/filled track and separate metrics).
- Narrow `NAV-ERROR`/`NAV-RESTORE` for 2.1/2.2: [12 exact IDs](../spec.md#L221-L243) and historical
  paths in `design/light-2295-reference.tsv`. They inform context only. Preserve existing behavior;
  any narrow state-specific correction relying on a difference waits for verified current structure.
  **No fresh raster/structure parity or final acceptance is implied by resolving ready work.**

## Change boundary and tests

- Expected writes: `packages/learn/src/client/reading/outline.tsx`, `lesson-styles.ts` (outline rules
  and its link to the strip tone only), `tests/client/lesson-frame.test.tsx` and
  `tests/e2e/russian-design-reading.ts`. Use the existing page-local read boundary for filled display
  values in this reading helper; the real ordinary fixture keeps its true zero state. Do not write to
  the seed, common browser router/registry or shared palette, program, lesson window, preferences
  or read lifecycle. Budget: about 220–295 lines in four files.
- Use the [mounted lesson-frame outline cases](../../../tests/client/lesson-frame.test.tsx#L191-L348)
  for exact current selection, action/non-action semantics, disclosure and local Retry. Failures belong
  to `outline.tsx` for projection/controls or its scoped lesson styles for the presentation. Reuse
  [the retained material witness](../../../tests/client/step-material.test.tsx#L597-L647); no duplicate
  window-lifecycle or vendor disclosure tests.
- Use the [existing Russian ready-outline capture](../../../tests/e2e/russian-design-reading.ts#L175-L194)
  and [wide outline-only Retry](../../../tests/e2e/russian-design-reading.ts#L268-L365). Verify genuine
  normal reads first; a test-only filled projection is visual evidence, not native progress. Measure
  indentation/wrapping and geometry, hover/press and keyboard focus, track orientation and contrast,
  selected lesson and retained material; an adornment failure belongs to `lesson-styles.ts`.
  Keep the [final raster gate](../map.md#current-design-evidence-gate) separate from the ready tests.

## Acceptance criteria

- [ ] Ready overlays and the beside outline continue the strip tone, distinguish the material, accent the current lesson and wrap long titles. Lesson text is indented beyond its module even when a chevron is visible.
- [ ] Course tracks are muted and solid, with visible zero and filled states; module tracks are vertical. Meaningful states, scales and focus reach 3:1 without changing the existing metrics or scoring.
- [ ] Expandable modules respond to pointer and keyboard; lesson rows respond visibly without shifting siblings. No steps are inserted into the outline tree and unprepared modules are not made actionable.
- [ ] The overlay pin is static; the adjacent pin is actionable. Resize, toggling and overlay close preserve the existing focus, visibility preference and current target, except when the learner expressly chooses another lesson.
- [ ] A local outline Retry reads only the outline while keeping the open step and confirmed results; recovery selects the same lesson. Preserve the existing narrow error/recovery presentation where current source is unverified and carry its exact evidence debt forward.
