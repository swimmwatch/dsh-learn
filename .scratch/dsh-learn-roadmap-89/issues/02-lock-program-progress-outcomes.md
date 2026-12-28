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
