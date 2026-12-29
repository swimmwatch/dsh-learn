# 04: Animate the confirmed progress fill

**What to build:** When the learner's already displayed progress track receives a different
confirmed value, acknowledge it by changing the fill smoothly without moving the track, labels or
surrounding controls. Text and accessible values reflect the accepted result immediately.

**Blocked by:** [01 — Acknowledge a new panel destination](01-acknowledge-view-arrival.md) provides the
scoped theme-motion stylesheet and reduced-motion policy. No dependency on DSL-11 introducing a mark.

**Status:** ready-for-agent

## Inputs

- [Spec US18–US20](../spec.md#L45-L47), [D1](../spec.md#L52-L61), [D5–D6](../spec.md#L97-L115), and
  [PRD scenarios 5/14/17/18 mapping](../spec.md#L125-L137). [NAV-18/19](../../../docs/business-logic/library-and-navigation.md#L275-L280)
  and [solid tracks and contrast](../../../docs/agents/design-acceptance.md#L9-L19).
- [Library fill projection](../../../packages/learn/src/client/library/course-items.tsx#L146-L163)
  and [its current styles](../../../packages/learn/src/client/library/course-items-style.ts#L214-L223);
  [outline module fill](../../../packages/learn/src/client/reading/outline.tsx#L79-L103),
  [outline horizontal meter](../../../packages/learn/src/client/reading/outline.tsx#L190-L204)
  and [track box/paint rules](../../../packages/learn/src/client/reading/lesson-styles.ts#L235-L257).
  These existing owners are read-only; the new CSS targets their existing fill selectors.

## Boards and states

- `LIB-LIST`: exact `All`, `InProgress` and `Completed` ready families and the `All`/`InProgress`
  second-page states where course cards have a track. [Exact IDs and roots](../map.md#board-paths-and-state-registry).
  `A80/f8154918-27cf-80ee-8008-f1980f3efdee.png` and
  `A79/6694e711-09ae-8097-8008-f1af1fc3ac26.png` show separate points, labels, and populated and zero
  fills. My Learning's text-only metric rows do not gain a track or text animation.
- `NAV-PROGRAM`: six ready `Program 2.1/2.2` outline originals; `TEXT-STEP`: wide beside ready
  `A79/56dfeee2-bda7-806c-8008-f105dc76d4eb.png`. [Exact states and paths](../map.md#board-paths-and-state-registry).
  Animate only the horizontal course segment fills and vertical module fills already present. Do not
  create a fill for the standalone program or for the hidden outline.
- C-13 `L2295/C-13/e24280e9-9035-8039-8008-eaad05c12691.png` shows the solid zero, intermediate
  and full fills and separate score/threshold labels. [Verified sheet and path legend](../map.md#board-paths-and-state-registry).
  Threshold, attempt, preparation and feedback examples do not add behavior here.

## Change boundary and tests

- Expected writes: `packages/learn/src/client/library/panel-motion.ts` (only the dedicated fill CSS block),
  `tests/e2e/stand.spec.ts` (only the existing library scale witness),
  `tests/e2e/russian-design-reading.ts` (only populated-outline scale evidence, disjoint from 03), and
  `tests/e2e/russian-reading-route.ts` only if a narrow extension of an existing test-only projection
  is needed to deliver different confirmed values to the same visible track. About 160–240 lines in
  four files at most. Do not introduce a fixture feed, edit production `course-items.tsx`, `outline.tsx`
  or native controls, or take ownership of reads, data projection or progress calculation.
- Reuse the existing mounted [library separate metrics](../../../tests/client/library/course-items.test.tsx#L50-L110)
  and [outline supplied meter/segment witness](../../../tests/client/lesson-frame.test.tsx#L210-L228).
  They establish values, not actual motion. The rule that could fail in the owned CSS is measured on
  real fill dimensions/paint and stable track, label and neighbour boxes. The two existing installed
  witnesses are [library scale](../../../tests/e2e/stand.spec.ts#L2082-L2113) and
  [populated outline](../../../tests/e2e/russian-design-reading.ts#L918-L972).
- Let the normal fixture establish native zero first. Drive an already-mounted track through a
  controlled accepted update, not a remount or injected style. Reuse the existing guarded
  [outline projection](../../../tests/e2e/russian-reading-route.ts#L352-L407) and
  [library projection](../../../tests/e2e/russian-reading-route.ts#L500-L548); if extending them,
  limit it to the same observed identities and acknowledged native read envelope. Preserve separate
  receipts for native values and test-only paint. Keep normal and reduced-motion outcomes inside the
  scoped witnesses; no DSL-11 write, duplicate arithmetic check or measurement of vendor timing alone.

## Acceptance criteria

- [ ] Only the existing library fill and outline course/module fill extents can animate after a confirmed change for the same track. No mount, read attempt, stale response, label, track size, row or native control animates as a progress change.
- [ ] Confirmed zero, full, increase or decrease projects the supplied value without arithmetic or a new operation. Text, the accessible meter, points and actions are current at once; the surrounding layout and muted track stay stable.
- [ ] Rapid accepted updates settle to the latest fill. Reduced motion renders that same fill immediately, including if enabled mid-transition. The scoped witnesses distinguish actual fill paint from labels, keep meaningful contrast at least 3:1, and retain separate native/synthetic receipts.
