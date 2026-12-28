# 01: Restore the lesson strip and current marker

**What to build:** Make the learner's current step, peer controls, lesson name and metrics clear in
one distinct strip with the familiar return action, without changing where those actions lead.

**Blocked by:** None (can start immediately after plan approval).

**Status:** ready-for-agent

## Inputs

- [Spec D1, D3 and D6](../spec.md#L49-L82), especially [theme roles](../spec.md#L108-L116);
  [Task strip and response criteria](../../dsh-learn-roadmap/issues/82-polish-text-lesson-outline.md#L29-L35),
  [PRD §8.1](../../dsh-learn/prd.md#L267-L271), [NAV-14–NAV-18, NAV-27/28, NAV-45/46](../../../docs/business-logic/library-and-navigation.md#L271-L297)
  and [the exact-target read](../../../docs/contracts/reading.md#L614-L633).
- [Current marker and strip](../../../packages/learn/src/client/reading/lesson-frame.tsx#L79-L107),
  [strip and summary rendering](../../../packages/learn/src/client/reading/lesson-frame.tsx#L194-L264),
  [scoped styles](../../../packages/learn/src/client/reading/lesson-styles.ts#L1-L69) and the
  [program return arrow, reference only](../../../packages/learn/src/client/reading/program-page.tsx#L223-L241).

## Boards and states

- `TEXT-STEP` ready, pending and target error at 300/480/640/1440, and wide outline open/hidden:
  use the exact [board IDs and `design/<ID>.png` paths](../map.md#text-step-originals). Include
  300 ready `cce83b1c-a731-8066-8008-f1042ed5eb60` and 1440 adjacent ready
  `56dfeee2-bda7-806c-8008-f105dc76d4eb`: full-width strip, current triangle, active peers,
  menu and left return, separate narrow marker row and a distinct title/metrics hierarchy.
- `C-11` `design/e24280e9-9035-8039-8008-eaad0591e88d.png` supplies response/selection specimens;
  no breadcrumb or extra step arrows. Standalone syllabus looks are reference only. The wide
  outline-only error uses the same strip; no correction to the outline's own error region here.

## Change boundary and tests

- Expected writes: `packages/learn/src/client/reading/lesson-frame.tsx`, `lesson-styles.ts` (strip and
  summary only), `tests/client/lesson-frame.test.tsx`, and the reading-only
  `tests/e2e/text-step-appearance.ts` if an installed-pane assertion needs extending. Leave the image,
  program and outline bodies and shared frame/read owners unchanged. Budget: about 200–260 lines in
  up to four files; scoped input excerpts rather than entire design sources.
- Use [the mounted marker case](../../../tests/client/lesson-frame.test.tsx#L164-L190) and
  [the exact-target mounted witness](../../../tests/client/step-window.test.tsx#L562-L625) via
  `apply(ctx)`. A failure in displayed marker name/selection or the dispatched address belongs to
  `lesson-frame.tsx`; assert literal name and intended identity, one read and no study write.
  Reuse the existing read regression rather than duplicate it. Use [installed-pane appearance](../../../tests/e2e/text-step-appearance.ts#L83-L131)
  and the [existing Russian capture](../../../tests/e2e/russian-design-reading.ts#L195-L226) for actual
  strip geometry, visible response and contrast with the six-marker fixture. A smaller appearance
  fixture alone is not proof of that fit; a paint/position failure belongs to `lesson-styles.ts`.

## Acceptance criteria

- [ ] The full-width strip stays distinct. At 300/480/640 menu and return precede the marker row; the lesson name precedes the shared «Шаги»/«Баллы» row. At 1440 the strip and the wide outline relationship stay intact. Six markers fit as on the boards without imposing a six-step limit.
- [ ] Exactly one current step has a visible triangle and the existing current semantics. Other available steps look actionable. Marker names preserve ordinal, count, kind and state.
- [ ] Pointer hover/press and keyboard focus are distinguishable, at least 3:1 where meaningful, without moving neighbours; the scoped design does not add a pointer-only keyboard ring.
- [ ] Selecting a marker uses the same exact target and cannot write progress. «Моё обучение» uses the program's existing left-arrow shape and return route, with no new step arrow.
- [ ] Pending/error of a new step retains the intended strip and metrics outside the material region; the existing ready and Retry contracts remain intact.
