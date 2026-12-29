# 76: Refactor the project after milestone 6

**Stage:** Milestone 6: refactoring beside the acceptance

**Blocked by:** 34, 35, 37, 41, 42, 43, 44, 51, 52, 59, 62, 70, 97

**Issue:** #120

**Status:** needs-triage

**Route:** refactoring ([steps](../../../docs/agents/refactoring.md#steps)).

**Sources:** the [checklist](../../../docs/agents/refactoring-checklist.md); [AGENTS.md](../../../AGENTS.md#architecture-and-programming-style); [architecture](../../../docs/ARCHITECTURE.md); the Tasks of this milestone in the [map](../map.md#order-of-work); the record of [Task 75](75-refactor-milestone-5.md)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Tickets:** decided by the survey and divided among up to three parallel Tasks.

## Context

Milestone 6 added the remaining languages, export and import of courses and the whole project before its release. Each Task was reviewed against its own change only, so nobody has yet compared the Tasks with each other.

## Goal

The code after milestone 6 is simpler than before it, every item of the checklist has an answer with evidence, and the product behaves exactly as the owner sees it in the acceptance.

## Scope

- **All code is read,** because this is the last refactoring before the release.
- **Look first at** language profiles, where a new language should need one place (item 11); the package of a course against the stored records, so that a rule is not written twice (item 6); leftovers of six milestones (item 13); documents for a stranger (item 39); entry points and logs once more (items 23, 29).
- Everything else as the [steps](../../../docs/agents/refactoring.md#steps) say: survey, choice of findings and division here, corrections in parallel Tasks, then second pass and product check here.

## Business logic

No rule of the product changes. [Behaviour stays](../../../docs/agents/refactoring.md#behaviour-stays) holds the limits, [what a finding is](../../../docs/agents/refactoring.md#what-a-finding-is) decides what becomes a ticket.

## Data

No record, file or format changes. The record of this Task is `.scratch/dsh-learn-roadmap-76/checklist.md`.

## Contract

This Task owns no operation.

## Dependencies

- [97: Accept milestone 6 UI across DSH themes](97-milestone-6-theme-acceptance.md) finishes the milestone's scoped theme review before refactoring.

- Blocking: every Task of milestone 6; the checklist compares them.
- Beside it: the [acceptance](69-accept-exchange-release.md). It closes after this Task, and code that a remark of the owner will change leaves the refactoring.
- Consumers: every Task of the release builds on the simplified code.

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
