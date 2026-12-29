# 04: Project the same confirmed progress into each course read

**What to build:** Given existing confirmed marks, the learner sees the same course progress in
program, About and library. Lesson and module counts reflect the same effective step identities,
and the existing read-only agent receives the same facts. Points, plan structure and library
classification stay unchanged. This can be proved by seeding real confirmed records without a
mark RPC or any Client changes.

**Blocked by:** 01 (the classified confirmed study slot).

**Status:** resolved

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

## Comments

- 2026-12-29 UTC — Implementer self-check, based on `576ac03f6a1b637b6e1da0d2e833004d747408f2`. Checked code and test tree `719dab7fa275bf3ae577827e16b3d3947ec57485` (before appending this receipt). Ticket is ready for agent review; no product check, install, update or restart was undertaken.

| Rule / owner if it fails | Smallest observable evidence |
| --- | --- |
| D3 / PROG-01/02/05/06/07/08/13/16/17: use current ordered weights and equal steps, exact weighted sum and final floor; an unprepared or empty module is zero and incomplete. `reading/storage/program-snapshot.ts`, `library/storage/course-list.ts`, `reading/storage/agent-course-snapshot.ts` feed the unchanged DSL-89 calculator. | `paired native library and program reads share weighted marks and refuse an unsettled visible course` checks 36→45, 33→50, 2→3 of six, unchanged plan maxima and one addressed course lookup. The existing `program.test.ts` cases cover uneven lessons, empty module and 33/99/100 rounding; no arithmetic matrix was added. |
| D3 / PROG-03/14 / COURSE-28/31: current stable step identity only; count an older confirmed mark once at its current position; removed, absent, newer or foreign marks supply no completion; no second persisted projection. `reading/storage/program-snapshot.ts` and the existing `readStudiedMark` read gate. | `counts a confirmed first mark at its current position and no removed or unreadable mark` checks literal marker order, current two lookups only, exact metadata for the unreadable mark, no foreign metadata and no writes. The paired native case observes a fresh first mark in the same opening without publishing a course change. |
| D3 / PROG-04/11 / PRD §§11.5/11.14: zero-point success counts, partial points without success do not; points and formal passing stay independent. `reading/service/program.ts` and the unchanged DSL-89 calculator. | `keeps 4/6 practice points when the addressed theory step is studied` covers both typed snapshots, 36→45 and 2→3/6. The real native seeded witness sees the same weighted transition with 0 scored points both times: production publishes text only and has no persisted exercise-result source. The synthetic 4/6 is not a native score, stored score or new production fact source. |
| D3 / PROG-11/14 / criterion 1: the existing owner library, About, program and agent agree, including unchanged section, activity/sort basis, point fields and preparation. `host/index.ts`, `library/storage/course-list.ts` and existing agent projection. | `reports confirmed study progress to the existing agent and keeps unreadable marks metadata-only` mounts the real Host and tools, confirms literal `100%` with zero points and `passed: false` through all five reads, and rejects raw newer payload disclosure. Existing paired list/diagnostic/agent tests protect ordering, draft/deletion visibility, plan and diagnostic refusal precedence, and unsupported exercise expansion. |
| D3 / criterion 4 / ADR 0001: unknown acknowledgement is not absence, zero or damage; return the existing typed read failure for the affected subject and no partial list. `reading/storage/program-snapshot.ts`, `library/storage/course-list.ts`, original native opening identity. | The paired native case persists a fourth mark but withholds acknowledgement: program and About fail with `storage-unavailable/read-failed`, as do panel and agent inventory snapshots while the course is visible. An unrelated addressed read still works, and both lists work once the existing pending-deletion reader hides the affected course. The unknown slot and first-mark lifetime are separately covered by G1 `storage-generation.test.ts`; no new writer, event, queue, storage generation or RPC. |

Focused checks used locked dependencies; retained stdout, stderr and exit receipts are under `.local/task-runs/dsh-learn-roadmap-11/` in this ticket worktree:

- `pnpm install --frozen-lockfile` → 0 (`g2-install`). `pnpm run build` → 0 (`g2-build-final`, Host/types/Web artifacts). The later fixture-only change did not affect the build input. No running Host loaded those artifacts.
- `pnpm run typecheck` → 0 (`g2-typecheck-final-rerun`); `pnpm exec eslint --max-warnings 0` and `pnpm exec prettier --check` over the changed TypeScript files (`git diff --name-only -- '*.ts'` before staging) → 0; `git diff --check` → 0. `printf 'feat(reading): project confirmed study progress\n' | pnpm run lint:commit` → 0.
- Focused native/Reading run → 0, 140/140 tests, eight files (`g2-focus-coverage-final`). Command (focused coverage floors are disabled for this diagnostic invocation only; global configuration and gate are unchanged):

  ```sh
  pnpm exec vitest run --project node --coverage \
    --coverage.thresholds.statements 0 --coverage.thresholds.branches 0 \
    --coverage.thresholds.functions 0 --coverage.thresholds.lines 0 \
    --coverage.include 'packages/learn/src/host/{index.ts,library/storage/course-list.ts,reading/{service/read-agent-course.ts,storage/{agent-course-snapshot,program-snapshot,studied-mark-record}.ts}}' \
    --coverage.reportsDirectory .local/task-runs/dsh-learn-roadmap-11/g2-coverage \
    tests/host/reading/program-snapshot.test.ts tests/host/reading/program.test.ts \
    tests/host/reading/read-agent-course.test.ts tests/integration/library/course-list-snapshot.test.ts \
    tests/integration/agent-course-snapshot.test.ts tests/integration/library/diagnostic-projection.test.ts \
    tests/integration/storage-generation.test.ts tests/integration/course-agent-host.test.ts
  ```

- LCOV versus staged changed production lines: 42/42 measured lines and 31/31 measured branches (`g2-changed-line-coverage-final`, exit 0); focused whole-file branch coverage 302/332, not the global gate. The coverage CLI options came from installed Vitest help because Context7 returned a quota error.
- Kept failing receipts: `g2-program-red` → 1 (no progress at expected 30%); `g2-agent-red` → 1 (fixture lacked a prompt service), `g2-agent-red-rerun` → 1 (missing mark metadata before implementation), `g2-agent-green` → 1 (unfiltered list also contains the existing draft, then narrowed the fixture to active), `g2-native-new` → 1 (synthetic write failed before dispatch without the inventory port, then supplied the port), `g2-lint` → 1 (narrow store type needed a named alias for JSDoc), `g2-focus-sources` → 1 (99/100; an existing native fixture's table allowlist required `studied_marks`), `g2-focus-coverage` → 1 (139/140; concurrent build had not produced the bundle when it was opened). Sequential reruns passed; the final focused batch includes all of these paths.
- Extra bounded writes approved by the coordinator: narrow `readStudiedMark` input without wrapping its opening or touching its writer, export its existing address builder for metadata, and adapt only the direct agent fixture's table type/allowlist. The production read boundaries stayed within the ticket; formatted integration setup and outcome tests exceeded the planning estimate. The full integration gate and any owner-authorized Host activation belong to the coordinator's later steps.

- 2026-12-29 UTC — G2 review correction self-check, based on `1aa96f0312e7a9be54cc7f93c85967c86be7b9a7`.
  Checked code/test tree `ce9a5deeca3acc59357e79e9d75afe134e6b4c44`. Status remains ready for review;
  no Host wiring, generation, schema, writer, point policy, public wire, UI, browser or stand change.

| Rule / owner if it fails | Smallest observable evidence |
| --- | --- |
| D3 / PROG-01–08/11/13/16/17: the calculator's confirmed module facts reach the plural agent summaries; no new arithmetic, points or stored projection. [Agent snapshot](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L95-L117) and [overview](../../../packages/learn/src/host/reading/model/module-view.ts#L20-L39). | [Mounted agent progress](../../../tests/integration/course-agent-host.test.ts#L800) observes 50% / 1 of 2 / incomplete and 100% / 2 of 2 / complete, in both summaries and expansion, with no `moduleId` also tested. About, program, library and agent list continue to agree; native scores remain zero, with the original synthetic 4/6 and exercise success witnesses above. |
| D2 / PROG-03/14 / COURSE-31: retain only the classified metadata of an owned unreadable removed mark and of an exactly proved v4 preserved original after replacement; neither history nor unreadable marks count. [Agent diagnostics](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L204-L222). | The same temporary native mount first sees a newer current mark without its payload, then uses the real mark writer for preservation and replacement. The addressed reply after removal contains only the two expected mark diagnostics and 1 of 1 current steps, despite foreign and unsupported/past preservation data. No raw fields or foreign diagnostics are returned. |
| D3 / criterion 4 / ADR 0001: keep failure local to the selected page or addressed read, without inventing absence/progress or reading a second opening. [Capture](../../../packages/learn/src/host/library/storage/course-list.ts#L233-L245), [owner page](../../../packages/learn/src/host/library/service.ts#L158-L169), [agent page](../../../packages/learn/src/host/library/service/list-agent-courses.ts#L103-L119). | [Paired native library/program](../../../tests/integration/library/course-list-snapshot.test.ts#L203) tests `read-failed` for the selected course, unrelated search, draft filtering, owner clamping, agent paging and pending deletion. The positive 36→45% transition still uses the same opening, and the separate diagnostic-projection cases guard existing precedence and continuation. |

The optional `readProgress` seam remains for existing metadata-only fixtures; both production
progress bindings already supply it. An unsettled capture has no percentage and is never the
fixture's no-reader zero. The two text `StepFact` constructions remain local: program capture
consumes confirmed native markers, while the existing selected module presenter also supports the
authoring preview's marker-only facts. Neither shares a new persistence dependency or calculator.

Separate stdout, stderr and exit receipts: ignored `.local/task-runs/dsl-11-g2/` in this checkout.
Commands use `PATH=$HOME/.local/bin:$PATH`. `pnpm install --frozen-lockfile` exited 0 (`install`).

- Test-first: `pnpm exec vitest run --project node tests/integration/course-agent-host.test.ts -t 'reports confirmed study progress'`:
  `summary-red` → 1 (plural 0% instead of 50%); `diagnostic-red` → 1 (both diagnostics missing).
  `summary-green` and `diagnostic-green` each passed the selected case, exit 0.
- `pnpm exec vitest run --project node tests/integration/library/course-list-snapshot.test.ts -t 'paired native library and program reads'`:
  `selection-red` → 1 (unrelated search failed), `selection-green` → 0.
- First `pnpm exec tsc -p tsconfig.json` → 2 (`tsc-first`, narrower fixture/store types needed);
  `pnpm run typecheck` → 0 (`typecheck-final`, Host 99.81%, Client 100%). First scoped ESLint → 1
  (`eslint-first`: missing JSDoc, a complex operand and a fixture complexity limit), rerun → 0
  (`eslint-final`). Scoped `pnpm exec prettier --check`, `pnpm run lint:commit` and `git diff --check`
  → 0. Scoped commands used the changed TypeScript files before staging.
- The following focused command (`focus-final`) exited 0: 115 passed on eight files, one existing
  built-bundle case skipped because the correction checks use the source mount without a build.

  ```sh
  pnpm exec vitest run --project node --coverage \
    --coverage.thresholds.statements 0 --coverage.thresholds.branches 0 \
    --coverage.thresholds.functions 0 --coverage.thresholds.lines 0 \
    --coverage.include 'packages/learn/src/host/{library/{model,service,service/list-agent-courses,storage/course-list},reading/{model/module-view,service/read-agent-course,storage/{agent-course-snapshot,step-snapshot,studied-mark-record}}}.ts' \
    --coverage.reportsDirectory .local/task-runs/dsl-11-g2/coverage \
    -t '^(?!.*native composed built course list)' \
    tests/host/library/list-courses.test.ts tests/host/library/list-agent-courses.test.ts \
    tests/host/reading/read-agent-course.test.ts tests/host/reading/step-snapshot.test.ts \
    tests/integration/agent-course-snapshot.test.ts tests/integration/library/course-list-snapshot.test.ts \
    tests/integration/library/diagnostic-projection.test.ts tests/integration/course-agent-host.test.ts
  ```

- First focused batch (`focus-first`) → 1, 114 passed, one failed at the existing fixture table
  allowlist; `focus-second` → 0 after adding only the preservation table. Its first changed-line
  LCOV audit (`lcov-second`) → 1, 18/20 branches: an unreachable agent diagnostic guard with no
  diagnostic input and a missing readable legacy preservation case. The final explicit LCOV check
  (`python3 .local/task-runs/dsl-11-g2/check-changed-lcov.py .local/task-runs/dsl-11-g2/coverage/lcov.info`)
  → 0, 40/40 measured lines and 18/18 changed measured branches. CLI thresholds above isolate this
  audit; global configuration and its 100% branch floor were not changed or run. Context7 returned
  a quota error; options were verified via the locked Vitest CLI help.

- 2026-12-29 UTC — Coordinator resolved 04. Standards and Spec rechecked the matching
  module overview/detail, the retained metadata-only damaged mark and selected-page locality.
  The optional metadata-only fixture port remains a documented typing limitation; both
  native composition bindings supply it. The two fact adapters have different inputs and
  share the existing calculator. The [passing Group 2 check](../map.md#group-2-receipt) and
  disposable activation/stop receipts remain distinct.
