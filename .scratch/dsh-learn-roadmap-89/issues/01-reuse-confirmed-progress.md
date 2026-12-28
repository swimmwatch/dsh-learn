# 01: Reuse the confirmed calculation in the program read

**What to build:** Keep the learner's current program and outline results while making the
existing production projection use one reusable calculation for confirmed progress.

**Blocked by:** None (can start immediately).

**Status:** resolved

**Screens, state IDs, boards:** None. In the [acceptance mapping](../spec.md#L81-L91),
“Published program, incomplete” is a program data state, not a screen or board.

## Inputs and edit boundary

- [Spec, D1–D4](../spec.md#L37-L58) and [T2](../spec.md#L75-L79); [Task scope and contract](../../dsh-learn-roadmap/issues/89-confirmed-progress-core.md#L31-L47).
- [`getProgram` read contract](../../../docs/contracts/reading.md#L388-L426) and
  [PROG rules](../../../docs/business-logic/attempts-scores-progress.md#L241-L265). Use the
  [Reading model ownership boundary](../../../docs/ARCHITECTURE.md#L5-L16).
- [Current program projection](../../../packages/learn/src/host/reading/service/program.ts#L20-L176),
  [existing module projection caller](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L71-L98),
  and [existing course points and thresholds](../../../packages/learn/src/host/library/model.ts#L100-L132).
  The agent caller and points owner are compatibility inputs, not edit targets.
- Expected changes: [program service](../../../packages/learn/src/host/reading/service/program.ts)
  for the one production call and `packages/learn/src/host/reading/model/program-progress.ts`
  (new) for the calculation. Plan: about 12 KB or less of document excerpts, four code inputs
  including the focused test below, and under 150 changed source lines across two files.

## Evidence seam

Run the existing program service test file as the focused baseline: the
[read contract cases](../../../tests/host/reading/program.test.ts#L14-L154) and
[weighted projection case](../../../tests/host/reading/program.test.ts#L157-L308). These cases
prove the Reading projection, not the test runner. Leave this test file to 02 and keep the
existing native readbacks and fixture data unchanged.
The coordinator verifies both tickets together using the [map](../map.md#integration-and-seams).

## Acceptance criteria

- [x] The actual `getProgram` projection calls one pure Reading model calculation using the
  required completion and plan facts; there is no parallel arithmetic, unused export or new consumer.
- [x] Existing completion counts, the empty/incomplete module boundary, and zero progress from
  unprepared weighted modules are preserved. Course progress uses exact weighted fractions and
  one final floor, never the displayed module percentages.
- [x] The same `ProgramView`, ordering, marker positions, readiness, diagnostic state, scoring,
  refusals and cancellation remain through the current RPC; the agent module caller stays compatible
  and is not rewired.
- [x] The existing focused baseline stays green. The production diff is confined to the calculation
  and its existing caller; no test, fixture, transport, storage or UI changes belong to 01.

## Comments

- 2026-12-28 — Ticket 01 self-check. The existing program seam is the agreed test boundary.
  The pre-existing focused suite passed all four cases before and after the extraction (exit 0
  both times). `Program` below means the existing [program tests](../../../tests/host/reading/program.test.ts);
  `Model` means [program-progress.ts](../../../packages/learn/src/host/reading/model/program-progress.ts);
  `Service` means [program.ts](../../../packages/learn/src/host/reading/service/program.ts).

| Source / rule | Code and evidence or check | Status |
| --- | --- | --- |
| D1 / contract: canonical `courseId`, reject bad input before reading | Unchanged `Service.createProgramService`; Program “refuses a noncanonical course ID before reading”. | Pass |
| D1 / contract: one confirmed snapshot and its `changeNumber` | Unchanged one call to `read` and `Service.projectProgram` forwards snapshot fields; Program ordered-plan case. The consumer's late-response policy is untouched. | Pass |
| D1 / contract: plan, composition and marker order; retain identities, positions and diagnostic state | `Service.projectProgram`, `toModuleView` and `projectLesson` map in order; Program ordered-plan and stable moved step cases. | Pass |
| D1 / contract: prepared captions, lessons and lesson `maxPoints`; unprepared planned metadata with no lessons | `Service.toModuleView` and `projectLesson`; Program ordered-plan case and the weighted exercise/text case. | Pass |
| D1 / contract: no writes, filters, pagination or new fields | Same read boundary; `Service.projectProgram` emits `ProgramView` without returning internal model counts; Program strict ordered-plan comparison and scoped diff. | Pass |
| D1 / contract: absent, draft or deleting course | `Service.createProgramService` returns non-snapshot results directly; existing snapshot reader and RPC translation unchanged, checked by diff. | Pass |
| D1 / contract: damaged or newer content is not an empty program | Unchanged `content-unavailable` result and direct failure return; no new catch, translation or storage fallback, checked by diff. | Pass |
| D1 / contract: unavailable storage and cancellation before and after reading | Unchanged failure passthrough and both abort guards; Program “does not admit an aborted request or return an abandoned snapshot result”. | Pass |
| D2 / PROG-01 and PROG-02: equal-weight steps summed across lessons | `Model.calculateModuleProgress` sums completed and total steps, not lesson percentages; Program weighted projection's uneven 1/3 case. | Pass |
| D2 / PROG-03: theory completion only from the supplied marker | `Model.calculateModuleProgress` reads `step.completed` only; Program's false text marker with positive points remains false. Study writes remain out of scope. | Pass |
| D2 / PROG-04: practice completion independent of points, including a zero maximum | `Model.calculateModuleProgress` never reads points or step kind; Program's true exercise marker case and inspection of the sole completion predicate. Ticket 02 owns the explicit zero-point assertion. | Pass |
| D3 / PROG-05: weighted exact module fractions, no normalization | `Model.calculateProgramProgress`; Program's 30/70, 1/3 and 1/1 case expects 80%, not 79%. | Pass |
| D2 / PROG-06: use current plan weights without new validation | `Model.calculateProgramProgress` reads the supplied `module.weightPercent`; no validation or reweighting; checked by diff and Program weighted case. | Pass |
| D2 / PROG-07: unprepared weight and planned maximum retained, contribution zero | `Service.toModuleView` retains plan metadata; `Model.calculateModuleProgress` counts no lessons and `calculateProgramProgress` skips zero completed steps; Program ordered-plan and 45% weighted cases. | Pass |
| D2 / PROG-08: completion flags and empty-module boundary | `Model.calculateModuleProgress` preserves lesson equality and requires nonzero total for module completion; Program weighted case checks true and false, ordered-plan case checks empty unprepared module. | Pass |
| D3 / PROG-13: floor display percentages rather than round to nearest | `Model.calculateModuleProgress` floors module display, `calculateProgramProgress` floors course progress; Program weighted case expects 33% for 1/3 and 100% for 1/1. | Pass |
| D2 / PROG-16: lesson counts and completion, no new lesson percentage | `Model.calculateModuleProgress` derives lesson counts and completion; `Service.projectLesson` preserves the old fields; Program ordered-plan and weighted cases. | Pass |
| D3 / PROG-17: one final exact course floor | `Model.calculateProgramProgress` uses integer numerator/denominator and divides once; Program weighted case and recurrence inspection. Ticket 02 owns the 84/8/8 assertion. | Pass |
| D3 / Library points and thresholds: no scoring rule changes | Existing exercise-only score, `courseMaxima` and `courseMetrics` calls retained; Program weighted case expects score 2 and a passed course at threshold 2, separately from 80% progress. | Pass |
| D4 / Task / Architecture: one Reading model owner, pure explicit facts | `Service.projectProgram` calls `Model.calculateProgramProgress(facts)` once; the model computes lesson and module completion and the weighted course total together. No I/O, alternate calculation, package export or new consumer; scoped diff and Program projection cases. | Pass |
| D4 / existing module projection and its agent caller | `Service.projectModule` retains its signature and shared `toModuleView` mapping. It uses `Model.calculateModuleProgress` without weighting the course; the [agent caller](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L71-L98) is unchanged and its focused tests pass. | Pass |
| T2 / map: preserve published sample and native RPC readbacks | Both named native tests and fixtures are unchanged; they cover the read, not stored study marks. | Pass |
| Ticket criteria / map: baseline green; two production files only; 02 owns tests | Four focused cases passed before and after. Only the model and program projection are changed in production; no UI, storage, transport, bindings or fixtures. | Pass |

The direct extraction replaces repeated module counting with retained counts. Leaving the rule in
the service would not separate the calculation from the view. No new pattern, dependency or shared
mechanism is needed; the cost is an internal model and making a separate pass over markers for score
projection. Checks and architecture boundaries are unchanged.

- 2026-12-28 — Local Task merge was already up to date at `f4b5453cadd9feb0d15d7105ff25ae6de9d6d702`.
  Frozen install, own CodeGraph index and whitespace check passed. The first aggregate attempt was
  interrupted by the harness without an exit result (`01-check.log` is empty). The aggregate rerun
  passed (exit 0): 2,285 node/client tests passed, two runner product cases skipped, and all 135
  offline stand tests passed. The native RPC and published sample cases ran and passed. Logs are
  retained locally under `.local/task-runs/dsh-learn-roadmap-89/ticket-01/` as `01-focus-before.log`,
  `01-focus-after.log` and `01-check-rerun.log`.

- 2026-12-28 — Group review corrections at Task base `2017d1a1e1f409b8bcacec419245cd6a0afb48d6`.
  The spec review found that the service was assembling two model stages, not calling one
  production calculation. The standards review found an inferred nested return type, mutable
  result collections, an unexplained zero-completion guard and an unclear view helper name.

| Review rule | Code | Evidence |
| --- | --- | --- |
| D4: one pure production entry for counts and course progress | `Service.projectProgram` consumes `Model.calculateProgramProgress`; the model computes module counts and divides the exact total once. | Scoped call-site diff plus the existing weighted program cases; no assertion on helper call counts. |
| D1/D4: preserve the agent caller without unnecessary weighting; keep mapping and score outside the model | `Service.projectModule` calls only `calculateModuleProgress`; `toModuleView` maps readiness, captions and scores from the existing facts and result. | Focused Program and [agent course tests](../../../tests/host/reading/read-agent-course.test.ts); no changes to callers, native readbacks or fixtures. |
| Standards: explicit readonly result shape, no runtime freeze or I/O, denominator remains nonzero | Named `LessonProgress`, `ModuleProgress` and `ProgramProgress` results expose readonly arrays and counts; the guard explains why an empty module cannot enter the fraction. | Typecheck and the focused ordered-plan and unprepared-weight cases. |

  Focused program and agent read: 14 passed, exit 0. `pnpm run check`: exit 0; 2,290 node/client
  tests passed, 3 skipped, and all 135 offline stand tests passed. Type coverage was 99.79% for the
  Host and 100% for the browser; published sample and native RPC tests both passed. `git diff --check`
  and commit-message lint passed. Separate stdout, stderr and exit files are under
  `.local/task-runs/dsh-learn-roadmap-89/ticket-01/` with stems `correction-01-focused` and
  `correction-01-check`.

- 2026-12-28T14:39Z — Resolved 4/4. The same reviewers checked the correction at
  `377143551f21f07a0a5bb2cd9c9142412a6c729b`: the major single-call finding and the named-result,
  empty-denominator and mapper findings are closed. The calculated counts and collections are
  readonly. The borrowed input facts are not deep-readonly; the only consumer reads them
  immediately and does not mutate or expose them as model results to callers. The minor path note
  in [Architecture](../../../docs/ARCHITECTURE.md#L142-L146) is retained: the existing canonical
  view description is correct and the global document was outside the approved edit list. The
  new owner is identified above. No major or critical finding remains. Combined checks are in
  the [map](../map.md#group-1-checks).
