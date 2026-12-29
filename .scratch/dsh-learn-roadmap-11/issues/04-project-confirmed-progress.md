# 04: Project the same confirmed progress into each course read

**What to build:** Given existing confirmed marks, the learner sees the same course progress in
program, About and library. Lesson and module counts reflect the same effective step identities,
and the existing read-only agent receives the same facts. Points, plan structure and library
classification stay unchanged. This can be proved by seeding real confirmed records without a
mark RPC or any Client changes.

**Blocked by:** 01 (the classified confirmed study slot).

**Status:** ready-for-agent

## Inputs and scope

- [Spec D3](../spec.md#L111-L134) and [PRD scenario 14](../../dsh-learn/prd.md#L437-L449);
  [worked progress rules](../../../docs/business-logic/attempts-scores-progress.md#L241-L265)
  and [examples](../../../docs/business-logic/attempts-scores-progress.md#L280-L306);
  [DSL-89 evidence](../../dsh-learn-roadmap/issues/89-confirmed-progress-core.md#L54-L84).
- Read the existing [program snapshot](../../../packages/learn/src/host/reading/storage/program-snapshot.ts#L22-L84),
  [program projection](../../../packages/learn/src/host/reading/service/program.ts#L119-L150),
  [paired library captures](../../../packages/learn/src/host/library/storage/course-list.ts#L345-L418),
  [agent scope](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L68-L130)
  and [selected module projection](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L87-L108).
  `getProgram`, `getCourse` and `listCourses` remain their current contracts. This ticket does
  not use or change the `getStep` presentation in 03 and can proceed independently of it.
- No new board or UI: existing C-13 consumers are 02. Plan ≈280–340 lines including the same
  opening's bindings and targeted fixtures. Use [the existing calculator](../../../packages/learn/src/host/reading/model/program-progress.ts#L25-L78),
  not an imported copy, a client calculation or a second saved percentage. Use synchronous
  confirmed facts from the effective plan/compositions and avoid a second course read per item.

## Expected file writes

```text
packages/learn/src/host/reading/storage/program-snapshot.ts (confirmed facts and reuse boundary for reading consumers)
packages/learn/src/host/reading/storage/agent-course-snapshot.ts (detail facts and unreadable record metadata)
packages/learn/src/host/reading/service/read-agent-course.ts (only the supplied module/lesson completion facts)
packages/learn/src/host/reading/index.ts (public projection binding only, if needed)
packages/learn/src/host/library/storage/course-list.ts (progress fact input to list, About and existing agent list)
packages/learn/src/host/index.ts (read callbacks in existing ready assembly and agent read binding only)
tests/host/reading/program-snapshot.test.ts (confirmed program inputs)
tests/integration/library/course-list-snapshot.test.ts (paired library/details consumer)
tests/integration/course-agent-host.test.ts (existing agent read-only consumer)
```

Prefer passing a narrow projection callback from the same opening through the existing binding
to Library rather than reversing a feature dependency or having Library look up/store its own
marks. Keep `program-progress.ts`, step reads, score policy, queue, events and public RPC read-only.
05 can use the existing program service's confirmed `lesson` and `metrics` result without a
new transport call; if a narrow source reuse export is needed, keep it in Reading and name it
before integration. No provisional proof or artificial fallback percentage.

## Acceptance criteria

- [ ] One visible native fixture read yields 2→3 of six steps with 4/6 points unchanged, 50% in that module and 36→45% for the course with weights 20/50/30, full/2→3 of six/unprepared. `getProgram`, `getCourse`, `listCourses` and the existing agent views agree on their applicable progress facts.
- [ ] Aggregation counts current steps, not lesson averages or points. Moves count a mark at its new position only; removed steps and unreadable marks don't contribute. The agent can identify an unreadable mark without raw payload exposure. A successful zero-point exercise fixture counts and partial points without success do not.
- [ ] Preserve the DSL-89 rounding, unprepared weight, empty module and completion behavior without a second calculator or resampling its full arithmetic tests. Keep all existing point fields, course grouping, diagnostic state, plan structure and ordering unchanged.
- [ ] The snapshot is suitable for 05's write reply: current lesson/markers and metrics from the same confirmed opening, no stale/optimistic state or second persisted projection; unrelated read errors stay typed and local.

| Rule / owner if it fails | Smallest evidence |
| --- | --- |
| PROG-01–08/13/16/17 and COURSE-31: program-snapshot and confirmed fact binding | [Existing program snapshot tests](../../../tests/host/reading/program-snapshot.test.ts) prove actual mark and exercise success facts reach the calculator, including removed/unknown facts; defer exact formula regressions to the already pinned DSL-89 evidence. |
| PROG-11/14 and agent visibility: course-list, agent snapshot and read-only projection | [Library paired snapshot](../../../tests/integration/library/course-list-snapshot.test.ts#L336-L382) and the existing [agent host test](../../../tests/integration/course-agent-host.test.ts) observe the two distinct consumer boundaries with independent expected values and unchanged scores. 05's combined native RPC test proves the mark write path, not these repeated seeded cases. |
