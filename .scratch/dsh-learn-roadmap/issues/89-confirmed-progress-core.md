# 89: Reuse confirmed progress calculations in the reading model

**Stage:** Stage 2: milestone 2 progress foundation

**Blocked by:** 08, 64, 71

**Issue:** #156

**Status:** resolved

**Route:** larger Task ([steps](../../../WORKFLOW.md#route-larger-task)); behaviour-preserving Host calculation, not a feature or screen Task.

**Sources:** [progress rules](../../../docs/business-logic/attempts-scores-progress.md#прогресс) and [worked examples](../../../docs/business-logic/attempts-scores-progress.md#расчёты); [getProgram](../../../docs/contracts/reading.md#getprogram), [reading projection](../../../packages/learn/src/host/reading/service/program.ts), [published native reading fixture](../../../tests/integration/reading/sample-course.test.ts), [Task 11](11-mark-studied-progress.md) and [rollout](../../../docs/agents/milestone-2-parallel-plan.md).

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:** rules PROG

**Tickets:** about 3: identify the current result contract, extract and use the calculation, verify independently expected results.

## Context

The current program projection already counts completed markers and uses exact weighted fractions. Native published reading supplies actual course topology, weights and markers; it does not yet write studied marks. The display corrections and the mark operation are not needed to make the current, already-used calculation reusable.

## Goal

One owned Host calculation derives completion and progress from confirmed program facts, is used by today's reading caller and is ready for Task 11 to supply persisted marks later.

## Scope

- Factor the existing arithmetic into a small callable in the Reading model and make the existing program projection call it in production. Keep the public `getProgram` contract, current callers, all current outputs and the points calculation unchanged. No unused export, alternative calculator, or optimistic completed state.
- Use current plan weights, prepared versus unprepared modules, and explicit completion inputs. Count equal-weight steps, not lesson averages; use exact weighted fractions and round once at the end for the course. Treat a successful exercise as a supplied fact regardless of maximum points, not a new exercise implementation.
- Own only the Reading model, the current program projection integration and its focused tests. Reuse committed published synthetic reading data for native readback and controlled completion facts for calculation coverage. Do not edit the shared sample, 79's frame or 14's records.

## Business logic

Maintains existing PROG-01–PROG-08, PROG-13, PROG-16 and PROG-17 behaviour at the current projection. Progress is derived; points and navigation do not imply completion. Task 11 retains the ownership of the PROG and STUDY rule groups and their integrated product behaviours.

## Data

No persisted records, table, generation or data shape changes. Inputs are current published plan and lesson facts plus explicit completion facts. The output is derived; synthetic test inputs are not learner marks.

## Contract

No new operation or transport. `getProgram` uses the calculation through the existing program projection and keeps its current result. The callable takes only the facts needed for counts and weighted progress; it reads no store and performs no write. Task 11 will connect marked data and the other read paths.

## Dependencies

- [Read a text step](08-text-step.md) supplies the established reading inputs and fixture. [Accept milestone 1](64-accept-reading.md) and [Refactor after milestone 1](71-refactor-milestone-1.md) are the milestone boundary.
- [Task 11](11-mark-studied-progress.md) consumes the callable and keeps the write, generations, read wiring, fixture extension and UI. No dependency on 79, 80–82 or 14 is needed for this slice.

## Acceptance Criteria

- [ ] The actual program read projection calls the extracted calculation, keeps its contract and published incomplete-course output, and does not add a competing calculator or dead export.
- [ ] Tests assert independent counts and percentages for uneven lessons, an unprepared weighted module, 33%, 45%, 99% and exact 100% with weights 84/8/8. Points are unchanged and zero-point success is based on the provided completion fact.
- [ ] Current native readback of committed authored synthetic data remains covered through its existing seam, without claiming native studied marks or modifying the shared fixture.
- [ ] The diff changes only the Reading calculation, existing caller and focused evidence. No storage, generation, schema, product surface or motion changes.

## Testing

Use the existing Reading projection test and published fixture integration, with literal expected results through the current interface. Reuse the one existing owned normal native readback; use synthetic facts for the additional calculations. No live stand, model, UI run or new adapter test is required for this slice.

## Out of Scope

`markStudied`, table `studied_marks`, migrations, transaction scheduling, events, UI controls and changes to other progress reads. Those belong to Task 11 or its existing consumers.

## Preparation

### Facts from the project

- [`getProgram` contract](../../../docs/contracts/reading.md#L388-L426): one read-only
  `ProgramView` from a single `changeNumber`. The plan supplies module order, weights and maxima;
  the published compositions supply ordered lessons and markers. Readiness, caption, typed
  failures and cancellation stay on the existing path from the [RPC](../../../packages/learn/src/host/rpc.ts#L235-L267)
  through the [Host binding](../../../packages/learn/src/host/index.ts#L438-L440) to
  [the program service](../../../packages/learn/src/host/reading/service/program.ts#L160-L179).
- The [Reading projection](../../../packages/learn/src/host/reading/service/program.ts#L61-L153)
  counts explicit `completed` markers and adds step counts, not lesson percentages. A module
  with no steps has 0% and is not complete. An unprepared module retains its plan weight
  and maximum and contributes zero progress. The course sums exact weighted fractions in
  `BigInt` and floors once; a floored module percentage is only a display value.
  [Points and threshold](../../../packages/learn/src/host/library/model.ts#L100-L132) are separate.
- [PRD §9.5](../../dsh-learn/prd.md#95-формула-прогресса) and
  [scenario 14](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части)
  separate success from points.
  The [PROG rules](../../../docs/business-logic/attempts-scores-progress.md#L241-L265) and worked
  examples give 50% for uneven lessons with a combined 3/6, and 45% for weights 20/50/30 with
  5/5, 3/6 and an unprepared module ([lines 295–306](../../../docs/business-logic/attempts-scores-progress.md#L295-L306)).
  The [zero-point and 33% examples](../../../docs/business-logic/attempts-scores-progress.md#L332-L343)
  show 3/4 at unchanged points and 2/6 rounded down, respectively. [Task 11](11-mark-studied-progress.md#L90-L100)
  distinguishes a genuinely incomplete 399/400 (99%) from full completion at 84/8/8 (100%,
  not the erroneous 99% from binary fractions).
- The existing [projection test](../../../tests/host/reading/program.test.ts#L151-L245) already
  shows 33% for 1/3 over uneven lessons and 80% for the course (30 × 1/3 + 70), with literal
  points. The [published sample readback](../../../tests/integration/reading/sample-course.test.ts#L172-L186)
  checks the committed synthetic data through the native seam. Separately, the existing
  [native RPC test](../../../tests/integration/library/native-rpc.test.ts#L408-L461) asserts the
  whole incomplete `ProgramView`, including 0%, an uncompleted marker and counts 0/1.
  The [current snapshot](../../../packages/learn/src/host/reading/storage/program-snapshot.ts#L22-L26)
  emits uncompleted text markers; neither native test proves persisted study marks.
- There are no screens, boards or SDK components for DSL-89. The [screen index](../screens.md#L20-L35)
  and [Task 11](11-mark-studied-progress.md#L29-L39) place the mark UI, unknown-outcome overlay
  and progress display there, using the surfaces from Tasks 80–82. The
  [rollout](../../../docs/agents/milestone-2-parallel-plan.md#L30-L43) keeps mark writes, storage,
  other reads and fixture changes out of this Task.

### Decided by Dot

- Preserve PROG-06, PROG-13, PROG-16 and PROG-17 as already reflected in this read: use the plan
  weights as supplied, count steps, keep lesson counts, and floor only after summing exact course
  contributions. This preserves current behavior; it does not approve a new product rule or add
  weight validation, an empty-module policy, or a lesson percentage field.
- Extract one small, pure calculation for the current production projection. Keep the existing
  `projectModule` entry used by the [agent read](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L71-L98)
  compatible without changing that read or adding a new consumer. Leave scoring, ordering and
  transport in their current owners. Do not retain a second calculator or add an unused export.
- Use literal expected values through the existing program service seam for the calculation
  cases, including zero-point success supplied as a fact. Keep the existing native readbacks and
  published fixture unchanged; add no adapter, browser or live stand check for this slice.
- No glossary or ADR amendment: the [glossary](../../../GLOSSARY.md#language) already separates
  progress, weight, points and formal passing; [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#L11-L15)
  already establishes the confirmed snapshot and rules out a separate persisted projection.

### Owner answers

- 2026-12-28 — No new answer needed. The existing direction is to preserve the actual `getProgram`
  contract and arithmetic, without changes to the fixture, storage, study writes, UI, navigation
  or other reads. No implementation was started in preparation.

## Comments

- 2026-12-28T13:35Z — Claim `task-dsh-learn-roadmap-89` from approved `origin/main` at
  `c7bb32d6ee868fa0a8e5c42c1cdc98ad8627af8b` (PR #155). Local and native blockers are closed;
  issue #156 and its board card are accessible. The reading sources and existing test inputs are
  accessible, and `pnpm install --frozen-lockfile` passed. Scope: the existing `getProgram`
  calculation and focused offline evidence only, without UI, study writes, storage changes, or
  shared fixture edits. No live stand, model, secrets, or infrastructure access is required for
  this slice; any later route-level product check is separate.
  - Ordinary and implementer: `openai-codex/gpt-6.2-sol`, `high` (confirmed).
  - Complex and reviewer: `openai-codex/gpt-6.2-sol`, `xhigh` (confirmed).
  - Researcher: `openai-codex/gpt-6.1-terra`, `medium` (confirmed).
  - Simple: `openai-codex/gpt-6-luna`, `low` (confirmed).
  - Next: `openai-codex/gpt-6.2-sol`, `high` (confirmed).
- 2026-12-28T13:42Z — Preparation. Parent selection: `openai-codex/gpt-6.2-sol`, `xhigh`
  (confirmed); `lastUsed` ordinary: `openai-codex/gpt-6.2-sol`, `high` (confirmed).
  Researcher: `openai-codex/gpt-6.1-terra`, `medium` (requested; 1 completed).
  Simple: `openai-codex/gpt-6-luna`, `low` (0 used).
- 2026-12-28T13:56Z — Dot read the [spec](../../dsh-learn-roadmap-89/spec.md) at
  `8f5fe93729de62405ad175fb09e579ac3fa1e7ab` and accepted it under automatic specification
  approval. Complex model and effort `openai-codex/gpt-6.2-sol`, `xhigh` confirmed. The
  [ticket map](../../dsh-learn-roadmap-89/map.md) has two unblocked tickets in one parallel
  group. No implementation before Dot reads the map and tickets.
- 2026-12-28T14:44Z — Group 1 implementation complete: 2/2 tickets resolved, 9/9 criteria met.
  The current `getProgram` uses one pure calculation, and the focused test covers the specified
  markers, points, and weighted percentages without changing the existing native readbacks.
  Corrected code and tests at `377143551f21f07a0a5bb2cd9c9142412a6c729b` passed
  [the combined checks](../../dsh-learn-roadmap-89/map.md#group-1-checks). The same group reviewers
  verified their corrections. The [final review](../../dsh-learn-roadmap-89/map.md#final-review)
  recorded no new Standards or Spec findings and no open major or critical issue. Nothing
  visible changes for learners. No live stand, product check or pull request was started in
  this step.
  - Ordinary: `openai-codex/gpt-6.2-sol`, `high` (confirmed).
  - Implementer: `openai-codex/gpt-6.2-sol`, `high` (requested; 3, including correction).
  - Reviewer: `openai-codex/gpt-6.2-sol`, `xhigh` (requested; 4, including final review).
  - Researcher and simple: 0 used in this step.
- 2026-12-28T15:00Z — Step 6 product check passed for the approved DSL-89 scope. Tested
  candidate `51455e33d2586f945a7f4b19aeaf7f08a27c6932` merges `origin/main`
  `a847c7051fcd299bd8786fa4d493559b2cb87bc9` (DSL-14, PR #158) without conflict. Both
  pre-merge diffs were reproduced byte for byte; the fixture and both native readbacks are
  unchanged. No implementation or review was repeated.
  - The [existing native program check](../../../tests/integration/library/native-rpc.test.ts#L408-L461)
    passed, not skipped. It mounts the current built package in process and reads an authored
    course after confirmed native publication into a temporary store. The generated `getProgram`
    response matched the full `ProgramView`, including 0% course and module progress, 0/1 steps,
    an incomplete text marker and unchanged points.
  - The [approved rollout](../../../docs/agents/milestone-2-parallel-plan.md#ownership-evidence-and-resource-limits)
    and [spec T2](../../dsh-learn-roadmap-89/spec.md#testing-decisions) require no separate stand
    for this slice. No live stand, separate installed activation, browser, model or credential
    was used. This is native read/activation evidence in process, not a live installed-product
    or stored study-mark check. Nothing visible changes for learners.
  - Frozen install, `pnpm run check` and `pnpm run check:package` exited 0 on the integrated
    candidate. The aggregate ran the native program test once, the published sample readback
    (6 tests), and the program service tests (10). Total: 2,567 passed, 3 skipped, and all 135
    offline stand tests passed. macOS and Windows: not run. Separate stdout, stderr and exit
    files are under `.local/task-runs/dsh-learn-roadmap-89/` with prefix `step-6-`.
  - Researcher: `openai-codex/gpt-6.1-terra`, `medium` (requested; 1 completed). No PR before
    Dot accepts this step.
- 2026-12-28T15:21Z — Resolved for [PR #160](https://github.com/swimmwatch/dsh-learn/pull/160),
  not merged. Dot accepted the existing native product check on candidate
  `51455e33d2586f945a7f4b19aeaf7f08a27c6932` with integrated base
  `a847c7051fcd299bd8786fa4d493559b2cb87bc9`. Native `getProgram` after publication returned
  0% and 0/1 completed steps unchanged. The native sample readback passed. No live stand,
  installed-product activation, model, UI scenario, or stored marks were checked.
  `pnpm run check`: 2,567 passed, 3 skipped, 135 offline stand tests passed; the package check
  passed. macOS and Windows: not run. CI remains disabled. Final review: 2/2 tickets, 9/9
  criteria, no new findings. No executable inputs changed after that run.
  - Dot approved one Unreleased entry because `changelog: skip` is absent; no repository settings
    were changed. The resolution adds only that one line and this Task record.
  - The PR targets `main` at `b6ea58945e6b7d6315742e4031e6b2e34b41cdcb` after documentation-only
    PR #159. No executable or test sources, gate definitions or changelog changed in that base
    advance. The Task branch has not merged that newer base; merge is on hold pending Dot's
    exact base refresh, head/base verification and merge delegation. Issue #156 remains open
    and only its card moved to `Проверка`.
