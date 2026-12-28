# 01: Reuse the confirmed calculation in the program read

**What to build:** Keep the learner's current program and outline results while making the
existing production projection use one reusable calculation for confirmed progress.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Screens, state IDs, boards:** None. In the [acceptance mapping](../spec.md#L81-L91),
“Published program, incomplete” is a program data state, not a screen or board.

## Inputs and edit boundary

- [Spec, D1–D4](../spec.md#L37-L58) and [T2](../spec.md#L75-L79); [Task scope and contract](../../dsh-learn-roadmap/issues/89-confirmed-progress-core.md#L31-L47).
- [`getProgram` read contract](../../../docs/contracts/reading.md#L388-L426) and
  [PROG rules](../../../docs/business-logic/attempts-scores-progress.md#L241-L265). Use the
  [Reading model ownership boundary](../../../docs/ARCHITECTURE.md#L5-L16).
- [Current program projection](../../../packages/learn/src/host/reading/service/program.ts#L15-L179),
  [existing module projection caller](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L71-L98),
  and [existing course points and thresholds](../../../packages/learn/src/host/library/model.ts#L100-L132).
  The agent caller and points owner are compatibility inputs, not edit targets.
- Expected changes: [program service](../../../packages/learn/src/host/reading/service/program.ts)
  for the one production call and `packages/learn/src/host/reading/model/program-progress.ts`
  (new) for the calculation. Plan: about 12 KB or less of document excerpts, four code inputs
  including the focused test below, and under 150 changed source lines across two files.

## Evidence seam

Run the existing program service test file as the focused baseline: the
[read contract cases](../../../tests/host/reading/program.test.ts#L8-L149) and
[weighted projection case](../../../tests/host/reading/program.test.ts#L151-L303). These cases
prove the Reading projection, not the test runner. Leave this test file to 02 and keep the
existing native readbacks and fixture data unchanged.
The coordinator verifies both tickets together using the [map](../map.md#integration-and-seams).

## Acceptance criteria

- [ ] The actual `getProgram` projection calls one pure Reading model calculation using the
  required completion and plan facts; there is no parallel arithmetic, unused export or new consumer.
- [ ] Existing completion counts, the empty/incomplete module boundary, and zero progress from
  unprepared weighted modules are preserved. Course progress uses exact weighted fractions and
  one final floor, never the displayed module percentages.
- [ ] The same `ProgramView`, ordering, marker positions, readiness, diagnostic state, scoring,
  refusals and cancellation remain through the current RPC; the agent module caller stays compatible
  and is not rewired.
- [ ] The existing focused baseline stays green. The production diff is confined to the calculation
  and its existing caller; no test, fixture, transport, storage or UI changes belong to 01.
