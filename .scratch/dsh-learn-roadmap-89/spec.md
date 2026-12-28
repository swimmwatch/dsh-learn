# DSL-89: Reuse the confirmed progress calculation

**Status:** ready-for-agent

**Source of scope:** [DSL-89](../dsh-learn-roadmap/issues/89-confirmed-progress-core.md) and its
[accepted preparation](../dsh-learn-roadmap/issues/89-confirmed-progress-core.md#preparation) at
`4597865a538fa6d52e7ebaf8a860d62de02ca4b0`. The Task remains `claimed`.

## Problem Statement

Learners rely on the program and outline to report progress and points separately. Later,
confirmed study marks will supply completion facts. The calculation used by today's program
read needs one reusable owner so that later work can use the same arithmetic rather than add
a competing calculation. This Task must not change anything the learner sees.

## Solution

Move the existing calculation behind one pure Reading model callable and use it in the current
`getProgram` projection. Keep the same program, lesson counts, module progress, course progress,
and points for the same confirmed facts. Do not start producing or storing completion facts.

## User Stories

1. As a learner, I want the existing program and outline to return the same published structure
   and progress, so that the refactor changes neither what I see nor what I can open.
2. As a learner, I want every step in a module to count equally across lessons of different lengths,
   so that three completed steps out of six still give 50% regardless of lesson sizes or points.
3. As a learner, I want partial points without success to leave the step incomplete, and confirmed
   success on a zero-point exercise to count, so that progress and points measure different things.
4. As a learner, I want unprepared modules to retain their planned weight and contribute zero
   progress, so that the prepared modules do not take over the rest of the course's weight.
5. As a learner, I want course progress floored only after summing exact weighted contributions,
   so that near completion remains below 100% and full completion reaches exactly 100%.
6. As a maintainer, I want the current program read to use one reusable calculation, so that later
   confirmed marks can feed the same calculation without a competing owner.

## Implementation Decisions

- **D1 — Keep the read contract (story 1).** `dsh-learn/getProgram` still takes a required canonical
  `courseId` and returns the same `ProgramView` for an active course from one confirmed snapshot
  and its `changeNumber`. Keep plan order for modules and composition order for lessons and
  markers. Preserve identities, positions, readiness, captions, diagnostic state and response
  fields. Keep cancellation and the existing invalid-input, missing-course, deleting-course,
  unreadable-content and unavailable-storage outcomes. No writes, filters or pagination.
- **D2 — Derive completion from supplied facts (stories 2–4).** Count explicit completion markers,
  not points, navigation or lesson averages. Preserve lesson counts and completion and derive
  module progress from summed completed and total steps. A module with no steps remains at 0%
  and incomplete. An unprepared module still has no lessons, retains its weight and planned
  maximum, and contributes zero progress. No new lesson percentage field or weight validation.
- **D3 — Keep exact arithmetic and separate scoring (stories 3–5).** Keep the floored module
  display percentage separate from the exact module fraction. Multiply each exact fraction by
  its plan weight, sum the contributions without renormalizing, then floor once for the course.
  Leave score, planned and prepared maxima, passing threshold, formal passing and threshold
  reachability in their current calculation.
- **D4 — One production owner (stories 1, 6).** The current program projection calls one small,
  pure Reading model calculation using only the facts needed for counts and weighted progress.
  No store access, writes, second calculator, dead export or new consumer. Keep the existing
  module projection compatible with its agent caller without changing or rewiring that read.

## Testing Decisions

- **T1 — Existing program service seam.** Use the [program projection test](../../tests/host/reading/program.test.ts)
  with controlled completion facts and literal expected counts, completion flags, percentages and
  points. Assert the returned program, not the helper's internals or how many times it is called.

  | Named program state | Independent expectation |
  | --- | --- |
  | Uneven lessons, three of six complete | Lessons at 1/1 and 2/5 give module progress 50%, not the 70% lesson average. |
  | Partial points without success; zero-point success | A positive partial score with a false completion marker does not complete the step. A true zero-point success changes 2/4 to 3/4 (50% to 75%) without changing points. |
  | Incomplete module with a fractional percentage | 2/6 displays 33%. Retain the existing uneven 1/3 case: module 33%, course 80% with the 30/70 weights and the second module complete. |
  | Weighted course with an unprepared module | Weights 20/50/30, with 5/5, 3/6 and unprepared respectively, give 45%. The third module keeps its planned weight and maximum. |
  | Near completion | 399/400 at full weight gives 99%, not 100%. |
  | All steps complete | Fully completed modules at weights 84/8/8 give exactly 100%. |

- **T2 — Existing native readback only.** Keep the [published sample readback](../../tests/integration/reading/sample-course.test.ts#L172-L186)
  and [native program assertion](../../tests/integration/library/native-rpc.test.ts#L408-L461)
  unchanged. The latter asserts the normal published, incomplete `ProgramView`: 0% course and
  module progress, counts 0/1 and an uncompleted text marker. Neither check proves stored study
  marks. Add no adapter, vendor, browser, model or stand test for this slice.

## Acceptance Mapping

Only the calculation part of [PRD §11 scenario 14](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части)
is in scope. The named states below are program data states, not screen states.

| Source or requirement | Named state | Stories and decisions | Evidence |
| --- | --- | --- | --- |
| §11 scenario 14: 3/6 is 50%; points alone do not complete a step | Uneven lessons, three of six complete; Partial points without success; zero-point success | 2–3; D2–D3 | T1 |
| Confirmed weighted progress and final rounding | Incomplete module with a fractional percentage; Weighted course with an unprepared module; Near completion; All steps complete | 4–5; D2–D3 | T1 |
| [Current read contract](../../docs/contracts/reading.md#getprogram) and one production calculation | Published program, incomplete | 1, 6; D1, D4 | T1–T2; review confirms the existing projection calls the extracted calculation |
| Screen groups | None — no screen state, board or SDK component | Not applicable | Not applicable |

## Out of Scope

- New product behavior or changes to UI, navigation, motion or other reads and their callers.
- Study marks, exercise grading, events, writes, storage or generation changes, and fixture edits.
  [Task 11](../dsh-learn-roadmap/issues/11-mark-studied-progress.md#scope) owns the study mark and
  its integration, including the write part of PRD §11 scenario 5.
- New endpoints, adapters, test seams or dependencies.

## Further Notes

The named test inputs come from the [worked examples](../../docs/business-logic/attempts-scores-progress.md#расчёты)
and the [accepted preparation](../dsh-learn-roadmap/issues/89-confirmed-progress-core.md#preparation).
Any later route-level product check is separate; it does not add a scenario to this spec.
