# 74: Refactor the project after milestone 4

**Stage:** Milestone 4: refactoring beside the acceptance

**Blocked by:** 19, 22, 23, 24, 25, 26, 27, 28, 29, 30, 36, 58, 95

**Issue:** #118

**Status:** needs-triage

**Route:** refactoring ([steps](../../../docs/agents/refactoring.md#steps)).

**Sources:** the [checklist](../../../docs/agents/refactoring-checklist.md); [AGENTS.md](../../../AGENTS.md#architecture-and-programming-style); [architecture](../../../docs/ARCHITECTURE.md); the Tasks of this milestone in the [map](../map.md#order-of-work); the record of [Task 73](73-refactor-milestone-3.md)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Tickets:** decided by the survey and divided among up to three parallel Tasks.

## Context

Milestone 4 added every exercise type, attempts, points, open work and changes of a plan. Each Task was reviewed against its own change only, so nobody has yet compared the Tasks with each other.

## Goal

The code after milestone 4 is simpler than before it, every item of the checklist has an answer with evidence, and the product behaves exactly as the owner sees it in the acceptance.

## Scope

- **New here:** many variants of one thing: exercise types, results, consequences of a change.
- **Look first at** what is the same in every exercise type, its form, answer, check, points and view, and whether a new type needs one place or many (items 5, 11); points and passing, decided once (item 6); the consequences of a change of the plan (item 6); fixtures of exercises (item 38).
- Everything else as the [steps](../../../docs/agents/refactoring.md#steps) say: survey, choice of findings and division here, corrections in parallel Tasks, then second pass and product check here.

## Business logic

No rule of the product changes. [Behaviour stays](../../../docs/agents/refactoring.md#behaviour-stays) holds the limits, [what a finding is](../../../docs/agents/refactoring.md#what-a-finding-is) decides what becomes a ticket.

## Data

No record, file or format changes. The record of this Task is `.scratch/dsh-learn-roadmap-74/checklist.md`.

## Contract

This Task owns no operation.

## Dependencies

- [95: Accept milestone 4 UI across DSH themes](95-milestone-4-theme-acceptance.md) finishes the milestone's scoped theme review before refactoring.

- Blocking: every Task of milestone 4; the checklist compares them.
- Beside it: the [acceptance](67-accept-exercises.md). It closes after this Task, and code that a remark of the owner will change leaves the refactoring.
- Consumers: every Task of the next milestone builds on the simplified code.

## Acceptance Criteria

- [ ] The record answers every item in every area with read/search evidence and before/after numbers. The [authored test-value review](../../../docs/agents/refactoring.md#prune-low-value-tests) covers the whole suite; independently verified pruning preserves every distinct owned obligation and reports before/after counts, affected groups and limits without weakening gates.
- [ ] No confirmed finding of any severity is open after the second pass by other subagents; each correction or evidence-supported reclassification is verified.
- [ ] Contracts, stored records, texts, error codes and expected values of the tests are unchanged, except in `fix` commits with a failing test of their own.
- [ ] All scenarios of the merged Tasks and the whole script of the acceptance pass on the disposable stand with the refactored build.
- [ ] A cause behind three equal findings is changed, and a finding that came back has a guard (item 41).

## Testing

- The existing tests prove that behaviour stayed. Code without one gets it before it is moved.
- `pnpm run check` for every ticket; `pnpm run check:package` and the product check before the pull request.

## Out of Scope

New features, dependencies and settings; changes that only follow taste; remarks of the owner, which belong to the acceptance.
