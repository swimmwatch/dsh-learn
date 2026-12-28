# DSL-89: Implementation map

**Task:** [DSL-89](../dsh-learn-roadmap/issues/89-confirmed-progress-core.md).
**Accepted spec:** [spec](spec.md), `8f5fe93729de62405ad175fb09e579ac3fa1e7ab`.
Roadmap blockers **08, 64 and 71** are resolved. Task 11 is a downstream consumer, not a blocker.

## Groups and blockers

**Total: 2 tickets, 1 parallel group, 2 resolved.** No ticket blocked another. Dot read and
approved the plan at `f4b5453cadd9feb0d15d7105ff25ae6de9d6d702` before implementation.

| Group | Ticket | Direct blockers | Deliverable |
| --- | --- | --- | --- |
| 1 | [01: Reuse the confirmed calculation in the program read](issues/01-reuse-confirmed-progress.md) | None | One pure Reading calculation used by the existing production projection, with the same results. |
| 1 | [02: Lock the current program progress outcomes](issues/02-lock-program-progress-outcomes.md) | None | Independent expected counts, completion, points and weighted percentages through the unchanged program service. |

## Integration and seams

- 01 owns only the calculation and its existing production caller. 02 owns only the existing
  program service test file. Its assertions apply to the accepted baseline and do not import the
  new callable, so it can be written and checked without 01. Neither ticket changes RPC bindings
  or rewires another read. No third integration ticket is needed.
- The coordinator integrates both reviewed changes on the Task branch, checks the combined diff
  against the two edit lists, and runs the normal `pnpm run check` on the combined head. Review
  each ticket once under the normal review rule, then verify only its corrections if any. The
  integration check does not repeat either review.
- Reuse [spec T1: the existing program service seam](spec.md#testing-decisions) for controlled
  completion facts. The [existing native program assertion](../../tests/integration/library/native-rpc.test.ts#L408-L461)
  and [published sample readback](../../tests/integration/reading/sample-course.test.ts#L172-L186)
  remain read/run only under T2. They are not evidence of stored study marks. Use the existing
  gates, not a new adapter, vendor, provider, browser, stand or external product check.

## Group 1 checks

- Initial integration `2017d1a1e1f409b8bcacec419245cd6a0afb48d6` and corrected integration
  `377143551f21f07a0a5bb2cd9c9142412a6c729b` both passed `pnpm run check` and
  `pnpm run check:package` (exit 0). The corrected run passed 2,290 node/client tests, including
  the 10 program cases and both existing native readbacks, with three skipped. All 135 offline
  stand tests passed. No live stand was started; plugin mounting was not changed.
- The group review used `f4b5453cadd9feb0d15d7105ff25ae6de9d6d702` as the fixed point. The same
  two reviewers verified only the correction. The [01](issues/01-reuse-confirmed-progress.md#comments)
  and [02](issues/02-lock-program-progress-outcomes.md#comments) records include dispositions.
  Full check logs and exit files are retained locally under `.local/task-runs/dsh-learn-roadmap-89/`.

## Final review

- Reviewed `55a20850d66e945ca1551c81194832a05eba5ed1` against `origin/main` at
  `a847c7051fcd299bd8786fa4d493559b2cb87bc9` (merge base
  `c7bb32d6ee868fa0a8e5c42c1cdc98ad8627af8b`). Only tracker files changed after the checked
  production and test integration. Updating the base before the pull request is a separate step.
- **Standards:** no new findings. Checklist A1 and A3–A5, B6–B7, B9–B11, B13 and B42, and
  C14–C19 are clean for the changed files; A2, B8 and B12 do not apply. The model owns pure
  calculation, the service owns view and scoring, and the existing program tests assert literal
  results. The minor architecture path note and the borrowed, unmutated input facts are recorded
  in [01](issues/01-reuse-confirmed-progress.md#comments); no blocking issue remains.
- **Spec:** clean. D1–D4 and T1–T2 hold for the combined code and tests. The one current
  `getProgram` model call, exact course floor, unchanged RPC and native readbacks, and calculation
  part of PRD §11 scenario 14 are covered. No behavior, screen, fixture or new test seam was added.

## Not in this Task

- A separate current-contract discovery ticket: the accepted preparation already established it.
- Any screen, board, SDK component, UI or navigation change; changes to other progress reads.
- Study writes, storage, schema or generation, grading, events, or shared fixture edits. Task 11
  retains study marks and their integration. No work in Tasks 79 or 14 is needed.
