# 02: Show confirmed progress without moving the reading surfaces

**What to build:** A learner sees the supplied lesson count, module and course progress and
separate points in the existing library and reading surfaces. Changing the confirmed values
does not shift the panel, outline, current route or controls. Prove the display with already
typed replies at the mounted seam, independent of the later native mark writer.

**Blocked by:** None (can start immediately after Dot starts group 1).

**Status:** ready-for-agent

## Inputs and board

- [Spec D3/D6–D7](../spec.md#L111-L134) and [presentation and separation](../spec.md#L180-L215),
  [Task scope](../../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L35-L39),
  [PRD §§8.1 and 9.5](../../dsh-learn/prd.md#L251-L269) and [formula](../../dsh-learn/prd.md#L397-L410).
  The server owns the numeric value. Do not calculate from the visible items or show score,
  preparation or module plan weight as learner progress.
- [DESIGN Progress](../../../DESIGN.md#L344-L350), [acceptance](../../../docs/agents/design-acceptance.md#L7-L31),
  [exact C-13 reference](../map.md#exact-board-evidence-to-read-not-export)
  `e24280e9-9035-8039-8008-eaad05c12691`: MaterialProgress empty/partial/full and separate
  point labels. Preserve approved Courses/My Learning, About/Program, and lesson/outline
  placement. Add no track to textual-only places; no formal-pass/attempt/preparation control
  from sheet C-13. Illustrative values are not defaults. No new board or screenshot.
- Plan ≈200–285 lines. Existing emitters may already pass; edit only where an owned mounted
  regression shows a missing label, track, value or geometry. Preserve existing markup when
  sufficient. Read [lesson summary](../../../packages/learn/src/client/reading/lesson-frame.tsx#L189-L204)
  and [outline scales](../../../packages/learn/src/client/reading/outline.tsx#L84-L101) before touching either.

## Expected file writes

```text
packages/learn/src/client/library/course-items.tsx (metric label/track regions only)
packages/learn/src/client/library/about-content.tsx (existing metric summary only)
packages/learn/src/client/reading/program-page.tsx (metric labels only)
packages/learn/src/client/reading/outline.tsx (existing track values/accessibility only)
packages/learn/src/client/reading/lesson-styles.ts (outline track region only, if needed)
tests/client/library/course-items.test.tsx (library consumer)
tests/client/library/about-navigation.test.tsx (About summary consumer if the existing mounted case needs its own assertion)
tests/client/lesson-frame.test.tsx (summary/outline consumer)
tests/client/program-page.test.tsx (program consumer only if not covered above)
```

Keep the existing pager, search, shared palette, row/tabs/menu, route transition controllers and
motion rules read-only. The lesson header already consumes the supplied counts, so it is an
assertion target, not a required rewrite. Do not claim pixel measurement from a mounted fake;
the actual geometry/contrast witness remains the shared product comparison.

## Acceptance criteria

- [ ] Confirmed fixtures move the reading count from 2/6 to 3/6 with 4/6 points unchanged, and the marker, module tracks and course label use the delivered data, including zero and complete values. No client-side percentage calculation.
- [ ] The affected Courses/My Learning, About/Program and lesson/outline views show progress separately from points, formal passing and preparation. Existing compact label-only rows stay label-only; existing solid tracks show the muted fill and accent in the correct places.
- [ ] A progress reread retains the existing relative layout, selected step/outline, scroll and usable focus; it does not add a spinner, flash, new focus trap or motion. In the later installed check verify the approved geometry and meaningful 3:1 contrast in all four applicable theme modes.

| Rule / owner if it fails | Smallest evidence |
| --- | --- |
| PROG-11/12/16: course-items, about-content and program-page metric regions | Supply independent input percentages and scores at the [library item](../../../tests/client/library/course-items.test.tsx#L53-L92), [mounted About](../../../tests/client/library/about-navigation.test.tsx#L209-L237) and [program](../../../tests/client/program-page.test.tsx#L217-L264) seams; reuse a cross-surface case where it already observes both consumers. |
| D6 and C-13: outline tracks and existing lesson frame summary | Use the [mounted outline evidence](../../../tests/client/lesson-frame.test.tsx#L211-L259) for distinct marker/count/point/track values and unchanged DOM selection. Later installed T5 measures geometry/contrast; do not rerun other routes or native motion tests to prove it. |
