# 02: Settle the current read region

**What to build:** Show the accepted content of the list, description, standalone program or text
step as soon as its current read settles. A real long wait may turn into content once; a fast result
does not flash. A failed target can be retried without covering unaffected confirmed content.

**Blocked by:** [01 — Acknowledge a new panel destination](01-acknowledge-view-arrival.md) supplies the
shared view/region paint policy and reduced-motion behavior.

**Status:** ready-for-agent

## Inputs

- [Spec US05 and US11–US17](../spec.md#L32-L44), [D1/D3/D4](../spec.md#L52-L95) and
  [read-region state mapping](../spec.md#L151-L159). [Task read requirements](../../dsh-learn-roadmap/issues/85-panel-transitions.md#L29-L55).
- [LIB-24/LIB-28](../../../docs/business-logic/library-and-navigation.md#L79-L98),
  [NAV-46](../../../docs/business-logic/library-and-navigation.md#L286-L299),
  [NAV-30/31](../../../docs/business-logic/library-and-navigation.md#L305-L326), and
  [STEP-19–21](../../../docs/business-logic/lesson-steps.md#L48-L65). The
  [existing delay and cancel](../../../packages/learn/src/client/library/read-delay.ts#L1-L26) and
  [step edition/acceptance rules](../../../packages/learn/src/client/reading/step-read.ts#L32-L101) are read-only.
- [List ready/retained/failure region](../../../packages/learn/src/client/library/list-state.tsx#L99-L155),
  [About body and separate summary](../../../packages/learn/src/client/library/about-page.tsx#L202-L222),
  [Program structure](../../../packages/learn/src/client/reading/program-page.tsx#L246-L304) and
  [StepMaterial](../../../packages/learn/src/client/reading/step-material.tsx#L273-L317).

## Boards and states

- `LIB-LOAD`: `LOAD-MY`, `LOAD-ALL`, `LOAD-IP` 1/2 and `LOAD-DONE-1` at all widths, with `LIB-LIST`
  ready page families as the accepted results. [Exact IDs and PNG paths](../map.md#board-paths-and-state-registry).
  The two wide All waiting PNGs `A79/bb65c48f-7d07-8089-8008-f30ebdee1c22.png` and
  `A79/bb65c48f-7d07-8089-8008-f30ee2817cc7.png` show the same skeleton; current same-view rereads
  retain confirmed rows, not a replay of the prototype wait. An existing list read refusal stays local.
- `LIB-ABOUT`: ready, `Loading / about / <w> / page1` and `Error / about / description`; `NAV-LOAD`:
  `Loading / syllabus / <w> / page1` into standalone `NAV-PROGRAM` ready or `NAV-ERROR` `syllabus / load`.
  [Exact state tables and paths](../map.md#board-paths-and-state-registry). For example,
  `A79/bb65c48f-7d07-8089-8008-f30e7f45a928.png` shows description placeholders and the separate rail;
  preserve the known summary per the product rule. `A81/56dfeee2-bda7-806c-8008-f105dc775049.png`
  shows a local Program failure and Retry while retaining the course rail.
- `TEXT-STEP`: exact `Loading / text / <w> / page1`, `Error / text / load` and ready states, including
  the wide hidden-outline variants. [Exact IDs and paths](../map.md#board-paths-and-state-registry).
  `A79/56dfeee2-bda7-806c-8008-f105dc774eba.png` is a requested-step material error with hidden outline,
  not `navigation-only` (03). `A79/e24280e9-9035-8039-8008-eaad05365601.png` (C-05) is a regional loading,
  empty and recovery reference, not a new popup or status-check view.

## Change boundary and tests

- Expected writes: `packages/learn/src/client/library/list-state.tsx` and `about-page.tsx` (only
  list/description regions), `packages/learn/src/client/reading/program-page.tsx` and
  `step-material.tsx` (only standalone structure/material region), `tests/client/step-material.test.tsx`
  and `tests/e2e/russian-design-library-pending.ts` (local pending/settlement witness only). About
  210–280 changed lines in six files. Reuse 01's policy without editing it; coalesce simultaneous
  arrival and readiness rather than stacking effects in the same region. Do not change request state
  producers, existing skeleton or live-announcement owners, action controls, track styles or DSL-11
  status/mark behavior.
- Observe the [existing library retained/refused page](../../../tests/client/library/list-states.test.tsx#L430-L497),
  [Program Retry/indicator](../../../tests/client/program-page.test.tsx#L290-L380), and
  [mounted material Retry/Back and delayed Next](../../../tests/client/step-material.test.tsx#L369-L572)
  through the shipping projection. Only add an independent missing case to the owned material test:
  latest addressed result wins and a surviving current action does not need an animation event.
  Failures at the rendered seam belong to the corresponding existing region, not a new timer/router.
- Reuse [typed fixture hold/refusal](../../../tests/e2e/russian-reading-route.ts#L150-L237),
  [library pending state checks](../../../tests/e2e/russian-design-library-pending.ts#L65-L128),
  [About/Program Retry geometry](../../../tests/e2e/russian-design-about-program.ts#L363-L549) and
  [existing cached/held Next checks](../../../tests/e2e/stand.spec.ts#L1850-L1968). Attach before/during/after
  evidence for affected read regions in the authorized integrated stand check. Keep one indicator
  observation per real read; do not replay vendor behavior, claim new fill/outline coverage, or run
  the entire visual matrix inside the ticket.

## Acceptance criteria

- [ ] Fast first/new reads show no skeleton flash. A genuinely long missing region uses the one existing delayed indicator and settles to ready or local failure once, without an extra timer, status or wait.
- [ ] Confirmed same-view list rows, known About/Program facts and a reread's same shown edition remain available where already retained. Unaffected material stays readable on an isolated block failure.
- [ ] A new step never shows old material under its heading. Existing retryable errors stay local, Retry addresses the same target, and actions that need missing material stay unavailable until the read permits them.
- [ ] Rapid Next, competing reads and Back while pending cannot paint or focus an obsolete result. One current effect may acknowledge the accepted region; reduced motion uses the same content and eligibility without that effect. Shared geometry does not move because of motion.
