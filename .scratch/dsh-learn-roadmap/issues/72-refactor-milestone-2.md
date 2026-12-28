# 72: Refactor the project after milestone 2

**Stage:** Milestone 2: refactoring beside the acceptance

**Blocked by:** 11, 12, 14, 15, 21, 46, 47, 48, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91

**Issue:** #116

**Status:** needs-triage

**Route:** refactoring ([steps](../../../docs/agents/refactoring.md#steps)).

**Sources:** the [checklist](../../../docs/agents/refactoring-checklist.md); [AGENTS.md](../../../AGENTS.md#architecture-and-programming-style); [architecture](../../../docs/ARCHITECTURE.md); the Tasks of this milestone in the [map](../map.md#order-of-work); the record of [Task 71](71-refactor-milestone-1.md)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Tickets:** decided by the survey and divided among up to three parallel Tasks.

## Context

Milestone 2 added progress and marks, choice exercises, the start of a course in the chat, materials and their search. Each Task was reviewed against its own change only, so nobody has yet compared the Tasks with each other.

## Goal

The code after milestone 2 is simpler than before it, every item of the checklist has an answer with evidence, and the product behaves exactly as the owner sees it in the acceptance.

## Scope

- **New here:** the first exercise, the first writes of the learner and the first local service with its own process, Qdrant.
- Compare the merged milestone 1 corrections and additions (Tasks 79–86) alongside the new screens: frame and loading, shared fixture, three corrected surfaces, approved tab icon, native motion and cross-theme roles. Keep the approved observable behaviour; do not implement acceptance remarks in this refactoring.
- **Look first at** the state of a step, which panel, scores and agent all need (item 6); requests and their late answers in the panel (item 28); the parts of the panel that several screens draw (item 33); the processes and downloads of the knowledge base beside those of the execution server (items 8, 26).
- Everything else as the [steps](../../../docs/agents/refactoring.md#steps) say: survey, choice of findings and division here, corrections in parallel Tasks, then second pass and product check here.

## Business logic

No rule of the product changes. [Behaviour stays](../../../docs/agents/refactoring.md#behaviour-stays) holds the limits, [what a finding is](../../../docs/agents/refactoring.md#what-a-finding-is) decides what becomes a ticket.

## Data

No record, file or format changes. The record of this Task is `.scratch/dsh-learn-roadmap-72/checklist.md`.

## Contract

This Task owns no operation.

## Dependencies

- Blocking: every Task of milestone 2; the checklist compares them.
- Beside it: the [acceptance](65-accept-own-start.md). It closes after this Task, and code that a remark of the owner will change leaves the refactoring.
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
