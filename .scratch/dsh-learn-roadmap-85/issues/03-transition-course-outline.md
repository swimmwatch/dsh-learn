# 03: Open, close and recover the outline

**What to build:** Give a short visual response when the learner uses the course outline. Opening,
closing or retrying it keeps the existing current step and focus rules; resizing or toggling again
leaves only the current outline state visible and usable.

**Blocked by:** [01 — Acknowledge a new panel destination](01-acknowledge-view-arrival.md) supplies the
shared region paint policy.

**Status:** ready-for-agent

## Inputs

- [Spec US08–US10, US15, US17 and US19–US20](../spec.md#L35-L47),
  [D3–D4](../spec.md#L73-L95) and [outline state mapping](../spec.md#L156-L162).
- [NAV-25–28, NAV-39–46](../../../docs/business-logic/library-and-navigation.md#L286-L296) and
  [NAV-31 and outline recovery](../../../docs/business-logic/library-and-navigation.md#L309-L324).
- [Width, visibility and focus](../../../packages/learn/src/client/reading/lesson-frame.tsx#L130-L192),
  [separate region wrappers](../../../packages/learn/src/client/reading/lesson-frame.tsx#L243-L275)
  and [existing outline failure/ready branch](../../../packages/learn/src/client/reading/outline.tsx#L147-L225)
  for context only. [DSL-84 native disclosure boundary](../../dsh-learn-roadmap/issues/84-native-panel-motion.md#L29-L35).

## Boards and states

- `NAV-PROGRAM`: six `Program 2.1 / Full content` and `Program 2.2 / Full content` overlay originals
  at 300/480/640. [Exact IDs and PNG roots](../map.md#board-paths-and-state-registry). For example,
  `A79/cce83b1c-a731-8066-8008-f1042ed7969b.png` shows the narrow overlay with the existing selected
  lesson. The standalone Program page is not the course outline.
- `NAV-ERROR` `program21 / navigation` and `program22 / navigation`, and `NAV-RESTORE`
  `program21 / navigation-restored` and `program22 / navigation-restored`, at 300/480/640. [Exact
  12 board IDs and paths](../map.md#board-paths-and-state-registry). `A82/6355b972-e08b-8059-8008-f1051e8c0808.png`
  shows 2.1 during refusal; `A82/6355b972-e08b-8059-8008-f1051e8c0757.png` restores the same
  selected lesson, not a saved place.
- `TEXT-STEP` wide beside / hidden / outline-only failure:
  `A79/56dfeee2-bda7-806c-8008-f105dc76d4eb.png`, `A79/56dfeee2-bda7-806c-8008-f105dc7728ee.png`
  and `A79/56dfeee2-bda7-806c-8008-f105dc772764.png`. Keep the strip, material and Next in their
  existing regions. C-11 `L2295/C-11/e24280e9-9035-8039-8008-eaad0591e88d.png` shows outline hierarchy
  and selection; no prototype step rows or breadcrumbs. [Sheet receipt and path legend](../map.md#board-paths-and-state-registry).

## Change boundary and tests

- Expected writes: `packages/learn/src/client/reading/lesson-frame.tsx` (project the existing
  open/layout/outline-read state at the changed region; no control or preference changes),
  `tests/client/lesson-frame.test.tsx`, `tests/e2e/russian-design-reading.ts` only in outline
  toggle/refusal/Retry evidence, not the populated-scale witness owned by 04. About 150–225 lines
  in three files. Leave `outline.tsx`, native module disclosure, progress fills and read owners
  unchanged. Apply the shared policy without a second effect on a native control or track.
- The lesson-frame presentation owns a failure of focus, visibility or interruption. Extend the
  [mounted overlay resize and Retry cases](../../../tests/client/lesson-frame.test.tsx#L275-L449)
  only for the added transition, using existing visibility and focus checks; retain one exact
  same-course Retry and no `getStep` from the existing
  [material retention case](../../../tests/client/step-material.test.tsx#L765-L792). Do not test
  SDK disclosure internals or introduce a new preference seam.
- Use the [existing browser outline refusal/Retry witness](../../../tests/e2e/russian-design-reading.ts#L1757-L1867)
  and [current resize/input path](../../../tests/e2e/stand.spec.ts#L2424-L2531) for painted state,
  focus, positions and unchanged reading across rapid toggle and resizing. Measure within the
  existing layout, and allow its normal reflow when switching between overlay and beside. Attach
  an existing-run reduced-motion witness, not a new stand or phase.

## Acceptance criteria

- [ ] Narrow open/close is an immediate overlay toggle and returns to the same material; the adjacent outline retains its existing pin and pane-width behavior. Only the changed region can acknowledge the toggle, not the toggle/disclosure button or a lingering overlay.
- [ ] A local outline refusal keeps the current step and results. Retry reads the same course outline only, restores the same lesson, and does not add a wait indicator or disturb the material/Next.
- [ ] Rapid toggles, layout changes and new destinations cancel obsolete paint; the current course, step, input, focus and saved visibility preference follow the existing rules. No effect animates the responsive reflow.
- [ ] Reduced motion presents the identical outline, selection and actions immediately. Header, strip and unaffected material do not move because of motion.
