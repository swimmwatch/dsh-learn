# 02: Lock the current program progress outcomes

**What to build:** Give independent regression evidence that the program still reports the same
completion counts, weighted progress and points for controlled facts, before and after extraction.

**Blocked by:** None (can start immediately). The existing program service already returns the
contract being asserted; this ticket needs no new helper or production signature from 01.

**Status:** ready-for-agent

**Screens, state IDs, boards:** None. Use the named program data states in
[T1](../spec.md#L60-L73); there is no screen state or board to build.

## Inputs and edit boundary

- [Spec D2–D3, T1 and acceptance mapping](../spec.md#L45-L91),
  [Task acceptance and testing](../../dsh-learn-roadmap/issues/89-confirmed-progress-core.md#L54-L63),
  and [PRD §11 scenario 14](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части), line 446.
- [Progress rules](../../../docs/business-logic/attempts-scores-progress.md#L241-L265),
  [weighted examples](../../../docs/business-logic/attempts-scores-progress.md#L295-L306),
  [zero-point and 33% examples](../../../docs/business-logic/attempts-scores-progress.md#L332-L343),
  and [Task 11 rounding boundaries](../../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L90-L100).
- [What to test](../../../AGENTS.md#what-to-test), lines 68–76;
  [current program service seam](../../../packages/learn/src/host/reading/service/program.ts#L15-L39)
  and [read entry](../../../packages/learn/src/host/reading/service/program.ts#L160-L179).
- Expected change: only the [existing program service test](../../../tests/host/reading/program.test.ts#L151-L303).
  Its published/unprepared and refusal checks at [lines 8–149](../../../tests/host/reading/program.test.ts#L8-L149)
  are existing coverage, not new cases to duplicate. Plan: about 14 KB or less of document
  excerpts, two code inputs, and under 190 changed test lines in one file.

## Evidence seam

Call `createProgramService(read).getProgram` with typed controlled snapshot facts. Assert literal
expected results at this interface. The owned production rule under test is the
[current progress projection](../../../packages/learn/src/host/reading/service/program.ts#L61-L153):
completion comes from markers, module contributions use plan weights, and course rounding is final.
No assertion on helper imports, call counts, vendor behavior, or persisted learner marks. The
native tests stay read/run only under the [map](../map.md#integration-and-seams).

## Acceptance criteria

- [ ] State “Uneven lessons, three of six complete” proves counts 1/1 and 2/5 and module progress
  50%, not 70%. State “Incomplete module with a fractional percentage” proves 2/6 → 33% and
  retains the existing 1/3 → 33%, course 80% case.
- [ ] A positive partial score with a false marker leaves the step incomplete; true zero-point
  success gives 3/4 and 75% instead of 2/4 and 50%, with unchanged points.
- [ ] State “Weighted course with an unprepared module” gives 45% at weights 20/50/30 and facts
  5/5, 3/6 and unprepared. Assert 0% for the unprepared module and its retained weight and maximum.
- [ ] Assert 99% for 399/400 at full weight and exactly 100% for fully completed modules weighted
  84/8/8, using literal outcomes rather than duplicating the calculation in the test.
- [ ] The focused test passes at the existing service seam without 01's code. No production,
  shared fixture, native test or adapter changes belong to 02.

## Comments

- 2026-12-28 — Ticket self-check at accepted base `f4b5453cadd9feb0d15d7105ff25ae6de9d6d702`.
  The local Task tip was the same commit, so merging it reported `Already up to date`.
  Frozen install and the worktree's own CodeGraph index completed with exit 0. The original focused
  run passed 4/4; the expanded run passed 10/10 (both exit 0) on unchanged production. These are
  deliberately green characterization tests, not evidence that native study marks are stored.
  Local logs and exit files are under `.local/task-runs/dsh-learn-roadmap-89/` with prefix `02-`.
  `pnpm run check` exited 0: 2,290 passed and 3 skipped in the node/client run, with coverage floors
  met; all 135 offline stand tests passed. See `02-check.stdout.log`, `02-check.stderr.log`,
  and `02-check.exit`. No live stand was started. Commit-message lint and `git diff --check` passed.

| Rule and source | Code or boundary | Test or check | Status |
| --- | --- | --- | --- |
| Criterion 1; [PRD scenario 14](../../dsh-learn/prd.md#L446), [PROG-01/02/08/16 and worked example](../../../docs/business-logic/attempts-scores-progress.md#L295-L297): count steps, not lesson averages; complete only when all steps are complete. | [Uneven lessons](../../../tests/host/reading/program.test.ts#L345-L368) | Literal lesson counts and flags: 1/1 complete and 2/5 incomplete; module 50%, incomplete. | Pass |
| Criterion 1; [spec D3](../spec.md#L50-L54), [PROG-13/17 and 33% example](../../../docs/business-logic/attempts-scores-progress.md#L336-L343): floor the displayed fraction. | [Fractional module](../../../tests/host/reading/program.test.ts#L433-L448) | 2/6 and incomplete, module and full-weight course both 33%. | Pass |
| Criterion 1; [spec D3 and T1](../spec.md#L50-L71), [PROG-05/17](../../../docs/business-logic/attempts-scores-progress.md#L249-L265): combine exact fractions before flooring the course. | [Existing rounding case](../../../tests/host/reading/program.test.ts#L152-L303) | Retained 1/3 at 30% weight displays 33%; the complete module at 70% brings the course to 80%. | Pass |
| Criterion 2; [PRD scenario 14](../../dsh-learn/prd.md#L446), [PROG-04/11/12 and zero-point example](../../../docs/business-logic/attempts-scores-progress.md#L332-L334): partial score is not completion; zero-point success is. | [Marker and points case](../../../tests/host/reading/program.test.ts#L371-L430) | Positive partial score still has a false marker; changing only the zero-point marker gives 2/4 → 3/4 and 50% → 75%. Lesson, module and course score stay 10; formal passing stays true. | Pass |
| Criterion 3; [spec D2–D3](../spec.md#L45-L54), [PROG-05/06/07 and worked example](../../../docs/business-logic/attempts-scores-progress.md#L299-L306): use planned weights without renormalizing; unprepared contributes zero and keeps plan metadata. | [Weighted unprepared case](../../../tests/host/reading/program.test.ts#L451-L477) | 20/50/30 with 5/5, 3/6 and unprepared gives 45%; unprepared is incomplete, 0%, no lessons, weight 30 and maximum 7. Planned/prepared maxima are 7/0. | Pass |
| Criterion 4; [Task 11 rounding boundaries](../../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L99-L100) and [PROG-13/17](../../../docs/business-logic/attempts-scores-progress.md#L257-L265): one step short never gives 100%, and fully complete weighted modules reach exactly 100%. | [Near and full completion](../../../tests/host/reading/program.test.ts#L480-L506) | Literal 99% at 399/400 and exact course 100% with three complete modules at 84/8/8. | Pass |
| Criterion 5; [spec T1](../spec.md#L60-L73), [What to test](../../../AGENTS.md#what-to-test), [typed facts and read entry](../../../packages/learn/src/host/reading/service/program.ts#L15-L53): observe the existing program service with a typed fake and independent expectations. | [Local typed inputs](../../../tests/host/reading/program.test.ts#L305-L342); [service read entry](../../../packages/learn/src/host/reading/service/program.ts#L160-L179) | `createProgramService(read).getProgram`; no helper imports, new call-count assertions, or expectations calculated from the implementation. Existing Vitest APIs reused. | Pass |
| [Existing published/unprepared and refusal checks](../../../tests/host/reading/program.test.ts#L8-L149): retain order and readiness, invalid-ID refusal and pre-/post-read cancellation. | Existing cases unchanged | Original and expanded focused runs include all four original cases. No duplicate boundary or refusal cases. | Pass |
| [Projection rule](../../../packages/learn/src/host/reading/service/program.ts#L61-L153), [Task acceptance and testing](../../dsh-learn-roadmap/issues/89-confirmed-progress-core.md#L54-L63), [spec acceptance mapping](../spec.md#L81-L91), and [map boundaries](../map.md#integration-and-seams): characterize the projection without changing owners or claiming native progress. | Only this ticket and the existing program service test changed. | Zero production changes relative to the accepted base. Existing native readback and fixture unchanged; they do not prove stored study marks. No live product check or screens. | Pass |
| [PROG-03/09/10/14/15](../../../docs/business-logic/attempts-scores-progress.md#L247-L260), the [new-version example](../../../docs/business-logic/attempts-scores-progress.md#L336-L343), and [Task 11 neighbouring cases](../../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L90-L98): rules for writes, history, persistence, confirmed edits and UI. | The agreed seam receives the resulting facts, not those operations. | The 2/6 projection is checked. No synthetic claims about native writes, attempt policy, version changes or navigation. | Out of scope |
