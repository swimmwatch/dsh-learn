# 89: Reuse confirmed progress calculations in the reading model

**Stage:** Stage 2: milestone 2 progress foundation

**Blocked by:** 08, 64, 71

**Issue:** #156

**Status:** claimed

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
