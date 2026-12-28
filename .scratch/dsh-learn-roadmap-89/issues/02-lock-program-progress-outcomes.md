# 02: Lock the current program progress outcomes

**What to build:** Give independent regression evidence that the program still reports the same
completion counts, weighted progress and points for controlled facts, before and after extraction.

**Blocked by:** None (can start immediately). The existing program service already returns the
contract being asserted; this ticket needs no new helper or production signature from 01.

**Status:** resolved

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
- [What to test](../../../AGENTS.md#what-to-test);
  the [program service](../../../packages/learn/src/host/reading/service/program.ts) exposes
  the `ProgramRead` input and `createProgramService(read).getProgram` seam.
- Expected change: only the [existing program service test](../../../tests/host/reading/program.test.ts).
  Its published/unprepared and refusal checks at [lines 14–154](../../../tests/host/reading/program.test.ts#L14-L154)
  are existing coverage, not new cases to duplicate. Plan: about 14 KB or less of document
  excerpts, two code inputs, and under 190 changed test lines in one file.

## Evidence seam

Call `createProgramService(read).getProgram` with typed controlled snapshot facts. Assert literal
expected results at this interface. The [Reading progress model](../../../packages/learn/src/host/reading/model/program-progress.ts)
owns marker counting, plan-weighted contributions and final course rounding. The
[program service](../../../packages/learn/src/host/reading/service/program.ts) maps those results
to the view and owns readiness and score projection.
No assertion on helper imports, call counts, vendor behavior, or persisted learner marks. The
native tests stay read/run only under the [map](../map.md#integration-and-seams).

## Acceptance criteria

- [x] State “Uneven lessons, three of six complete” proves counts 1/1 and 2/5 and module progress
  50%, not 70%. State “Incomplete module with a fractional percentage” proves 2/6 → 33% and
  retains the existing 1/3 → 33%, course 80% case.
- [x] A positive partial score with a false marker leaves the step incomplete; true zero-point
  success gives 3/4 and 75% instead of 2/4 and 50%, with unchanged points.
- [x] State “Weighted course with an unprepared module” gives 45% at weights 20/50/30 and facts
  5/5, 3/6 and unprepared. Assert 0% for the unprepared module and its retained weight and maximum.
- [x] Assert 99% for 399/400 at full weight and exactly 100% for fully completed modules weighted
  84/8/8, using literal outcomes rather than duplicating the calculation in the test.
- [x] The focused test passes at the existing service seam without 01's code. No production,
  shared fixture, native test or adapter changes belong to 02.

## Comments

- 2026-12-28 — Ticket self-check at accepted base `f4b5453cadd9feb0d15d7105ff25ae6de9d6d702`.
  The local Task tip was the same commit, so merging it reported `Already up to date`.
  Frozen install and the worktree's own CodeGraph index completed with exit 0. The original focused
  run passed 4/4; the expanded run passed 10/10 (both exit 0) on unchanged production. These are
  deliberately green characterization tests, not evidence that native study marks are stored.
  Local logs and exit files are under `.local/task-runs/dsh-learn-roadmap-89/ticket-02/`
  with prefix `02-`.
  `pnpm run check` exited 0: 2,290 passed and 3 skipped in the node/client run, with coverage floors
  met; all 135 offline stand tests passed. See `02-check.stdout.log`, `02-check.stderr.log`,
  and `02-check.exit`. No live stand was started. Commit-message lint and `git diff --check` passed.

| Rule and source | Code or boundary | Test or check | Status |
| --- | --- | --- | --- |
| Criterion 1; [PRD §11 scenario 14](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) and [worked 3/6 example](../../../docs/business-logic/attempts-scores-progress.md#L295-L297): count steps, not lesson averages; complete only when all steps are complete (PROG-01/02/08/16). | [Uneven lessons](../../../tests/host/reading/program.test.ts#L349-L372) | Literal lesson counts and flags: 1/1 complete and 2/5 incomplete; module 50%, incomplete. | Pass |
| Criterion 1; [spec D3](../spec.md#L50-L54) and [33% example](../../../docs/business-logic/attempts-scores-progress.md#L336-L346): floor the displayed fraction (PROG-13/17). | [Fractional weighted modules](../../../tests/host/reading/program.test.ts#L437-L459) | Both modules are 2/6 and incomplete, display 33%, and have weight 50. The course is 33%, not 32% from flooring each share. | Pass |
| Criterion 1; [spec D3 and T1](../spec.md#L50-L71), [PROG-05/17](../../../docs/business-logic/attempts-scores-progress.md#L249-L265): combine exact fractions before flooring the course. | [Existing rounding case](../../../tests/host/reading/program.test.ts#L157-L308) | Retained 1/3 at 30% weight displays 33%; the complete module at 70% brings the course to 80%. | Pass |
| Criterion 2; [PRD §11 scenario 14](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) and [zero-point example](../../../docs/business-logic/attempts-scores-progress.md#L332-L334): partial score is not completion; zero-point success is (PROG-04/11/12). | [Marker and points case](../../../tests/host/reading/program.test.ts#L375-L434) | Positive partial score still has a false marker; changing only the zero-point marker gives 2/4 → 3/4 and 50% → 75%. Lesson, module and course score stay 10; formal passing stays true. | Pass |
| Criterion 3; [spec D2–D3](../spec.md#L45-L54) and [worked 45% example](../../../docs/business-logic/attempts-scores-progress.md#L299-L306): use planned weights without renormalizing; unprepared contributes zero and keeps plan metadata (PROG-05/06/07). | [Weighted unprepared case](../../../tests/host/reading/program.test.ts#L462-L488) | 20/50/30 with 5/5, 3/6 and unprepared gives 45%; unprepared is incomplete, 0%, no lessons, weight 30 and maximum 7. Planned/prepared maxima are 7/0. | Pass |
| Criterion 4; [Task 11 rounding boundaries](../../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L99-L100) and [PROG-13/17](../../../docs/business-logic/attempts-scores-progress.md#L257-L265): one step short never gives 100%, and fully complete weighted modules reach exactly 100%. | [Near and full completion](../../../tests/host/reading/program.test.ts#L491-L517) | Literal 99% at 399/400 and exact course 100% with three complete modules at 84/8/8. | Pass |
| Criterion 5; [spec T1](../spec.md#L60-L73) and [What to test](../../../AGENTS.md#what-to-test): observe the existing program service with a typed fake and independent expectations. | [Local inputs derived from `ProgramRead`](../../../tests/host/reading/program.test.ts#L310-L346); [service](../../../packages/learn/src/host/reading/service/program.ts) | `createProgramService(read).getProgram`; no helper imports, new call-count assertions, or expectations calculated from the implementation. Existing Vitest APIs reused. | Pass |
| [Existing published/unprepared and refusal checks](../../../tests/host/reading/program.test.ts#L14-L154): retain order and readiness, invalid-ID refusal and pre-/post-read cancellation. | Existing case behavior unchanged | The focused runs include all four original cases. No duplicate boundary or refusal cases. | Pass |
| [Reading progress model](../../../packages/learn/src/host/reading/model/program-progress.ts), [Task acceptance and testing](../../dsh-learn-roadmap/issues/89-confirmed-progress-core.md#L54-L63), [spec acceptance mapping](../spec.md#L81-L91), and [map boundaries](../map.md#integration-and-seams): characterize the projection without changing owners or claiming native progress. | Only this ticket and the existing program service test changed. | Zero production changes relative to the accepted base. Existing native readback and fixture unchanged; they do not prove stored study marks. No live product check or screens. | Pass |
| [PROG-03/09/10/14/15](../../../docs/business-logic/attempts-scores-progress.md#L247-L260), the [new-version example](../../../docs/business-logic/attempts-scores-progress.md#L336-L346), and [Task 11 neighbouring cases](../../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L90-L98): rules for writes, history, persistence, confirmed edits and UI. | The agreed seam receives the resulting facts, not those operations. | The 2/6 projection is checked. No synthetic claims about native writes, attempt policy, version changes or navigation. | Out of scope |

- 2026-12-28 — Group review corrections at Task base `2017d1a1e1f409b8bcacec419245cd6a0afb48d6`.
  The spec review found that the original 2/6 case could not detect flooring each weighted share.
  The same case now uses two 50-weight modules at 2/6 each: the exact sum floors to 33%, while
  two separately floored shares give 32%. The standards review found indirect snapshot typing,
  failure-owner comments pointing to the service for model rules, and stale evidence ranges.
  The test derives facts from the exported `ProgramRead`, identifies the calculation and view
  owners, and uses the named service seam plus updated test and rule links above. The other cases
  remain in place.

  The focused program suite passed 10/10 (exit 0) on the base production code, without 01's
  correction. The first `pnpm run check` exited 1: the unrelated [package archive test](../../../tests/tooling/package.test.ts#L307)
  exceeded its 5,000 ms timeout; 2,289 node/client tests passed and 3 skipped. The Reading tests,
  including the published sample and native RPC tests, passed. The pipeline did not reach the
  offline stand stage on that attempt. Separate stdout, stderr and exit files are under
  `.local/task-runs/dsh-learn-roadmap-89/ticket-02/` with stems `correction-02-focused` and
  `correction-02-check`.
  The unchanged aggregate rerun passed (exit 0): the package suite passed, 2,290 node/client tests
  passed and 3 skipped, and all 135 offline stand tests passed. Host type coverage was 99.79%;
  browser type coverage was 100%. The rerun files have stem `correction-02-check-rerun`.
  Commit-message lint and `git diff --check` passed.

- 2026-12-28T14:39Z — Resolved 5/5. The same reviewers verified the correction at
  `377143551f21f07a0a5bb2cd9c9142412a6c729b`. The existing test now distinguishes separately
  floored shares (32%) from the correct 33%; the named snapshot type and failure owners are
  corrected. The local callback signature is intentionally private to the test and checked by
  assignment to the actual service, rather than exported from production for test convenience.
  No major or critical finding remains. Combined checks are in the [map](../map.md#group-1-checks).
