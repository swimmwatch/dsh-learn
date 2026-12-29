# 75: Refactor the project after milestone 5

**Stage:** Milestone 5: refactoring beside the acceptance

**Blocked by:** 31, 32, 33, 38, 39, 40, 50, 53, 55, 57, 96

**Issue:** #119

**Status:** needs-triage

**Route:** refactoring ([steps](../../../docs/agents/refactoring.md#steps)).

**Sources:** the [checklist](../../../docs/agents/refactoring-checklist.md); [AGENTS.md](../../../AGENTS.md#architecture-and-programming-style); [architecture](../../../docs/ARCHITECTURE.md); the Tasks of this milestone in the [map](../map.md#order-of-work); the record of [Task 74](74-refactor-milestone-4.md)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Tickets:** decided by the survey and divided among up to three parallel Tasks.

## Context

Milestone 5 added the installation of the execution environment, running code, books, recordings, slides and new versions of sources. Each Task was reviewed against its own change only, so nobody has yet compared the Tasks with each other.

## Goal

The code after milestone 5 is simpler than before it, every item of the checklist has an answer with evidence, and the product behaves exactly as the owner sees it in the acceptance.

## Scope

- **New here:** most processes, downloads and installations of the product.
- **Look first at** the [agent's material-tool instructions](../../../docs/agents/task-description-template.md#course-material-tools): check that they use direct commands without a shared plugin installer. Review process limits and cancellation for the separate code execution environment (item 26), the editor and its panel parts (item 33), and places in a source across pages, times and slides (item 7).
- Everything else as the [steps](../../../docs/agents/refactoring.md#steps) say: survey, choice of findings and division here, corrections in parallel Tasks, then second pass and product check here.

## Business logic

No rule of the product changes. [Behaviour stays](../../../docs/agents/refactoring.md#behaviour-stays) holds the limits, [what a finding is](../../../docs/agents/refactoring.md#what-a-finding-is) decides what becomes a ticket.

## Data

No record, file or format changes. The record of this Task is `.scratch/dsh-learn-roadmap-75/checklist.md`.

## Contract

This Task owns no operation.

## Dependencies

- [96: Accept milestone 5 UI across DSH themes](96-milestone-5-theme-acceptance.md) finishes the milestone's scoped theme review before refactoring.

- Blocking: every Task of milestone 5; the checklist compares them.
- Beside it: the [acceptance](68-accept-code-large.md). It closes after this Task, and code that a remark of the owner will change leaves the refactoring.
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
