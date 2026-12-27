# 87: Simplify and speed up tests and diagnose memory leaks

**Stage:** Stage 2: milestone 2 test tooling

**Blocked by:** 64, 71

**Issue:** #148

**Status:** claimed

**Route:** larger Task ([steps](../../../WORKFLOW.md#route-larger-task)); test tooling and evidence, not the milestone-wide refactoring route.

**Sources:** [What to test](../../../AGENTS.md#what-to-test), [refactoring checklist: tests](../../../docs/agents/refactoring-checklist.md#g-tests), [refactoring: test-value review](../../../docs/agents/refactoring.md#prune-low-value-tests), [Linting and formatting](../../../docs/LINTING.md), [native write scopes](../../../docs/ARCHITECTURE.md#native-write-scopes), [storage generation test](../../../tests/tooling/storage-generation.test.ts), [published generation history](../../../packages/learn/src/host/storage/generation-history.ts), and [Task 71's test-value inventory](../../dsh-learn-roadmap-71/checklist.md#test-value-inventory).

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:**

**Tickets:** about 4: simplify the generation check, reduce other test cost, document and exercise memory profiling, and address confirmed leaks as needed.

## Context

The storage generation test starts a full TypeScript program to collect strict persisted record shapes. It separately checks the live inventory and append-only evidence for published generations. Task 71 recorded two default-worker timeouts there, a passing isolated test and a passing full check with two workers. That is a lead to measure, not proof of a leak or a reason to weaken the test. The existing test-value inventory records which distinct obligations survived prior pruning and must remain intact.

## Goal

Maintain a simpler, measurably cheaper owned test suite that keeps its regression and storage safeguards, with an opt-in way to attribute and fix reproducible memory leaks in project code.

## Scope

- **Storage contract.** Replace unnecessary compiler or full-program creation in the storage generation test with direct runtime schemas or existing canonical storage contracts where they prove the same things. If runtime coverage is incomplete, use the smallest single source of truth for the missing contract; do not make a second hand-maintained inventory or remove a safeguard. Keep the generation fence, retained historical digest meaning and append-only published history. Do not remove purposeful compiler or parser use outside tests merely because it exists.
- **Test value and execution.** Review the whole owned suite and tooling for expensive compiler, program, worker or process setup and vendor, implementation-detail or duplicate tests. Carry forward Task 71's test-value records without editing them. Keep every distinct owned regression and safety case; prefer direct observable or contract checks, and name the owned file that would change on failure. Change test execution or worker concurrency only where comparable baseline and final timings and memory show a bottleneck. Use bounded measurements, not sprawling benchmark loops or weaker thresholds, coverage floors, skips or timeouts.
- **Memory diagnosis.** Use existing Node, Vitest or Playwright facilities in an opt-in test/debug route separate from routine `check`. Exercise repeated relevant own flows and cleanup in the same process, with controlled synthetic inputs. Record retained heap, external memory and RSS trend under comparable conditions, distinguish collection, caches and normal allocation from a reproducible leak, and attribute retention to a concrete project-owned path. Fix confirmed own leaks and add focused regressions where meaningful. Do not snapshot owner profiles, secrets or learner data, profile a vendor for its own sake, or make heavyweight profiling a default gate.
- **Permanent guidance.** Update [What to test](../../../AGENTS.md#what-to-test) and its matching checklist item together. Document the minimal useful test and debug commands, with a way to interpret evidence and tell an unconfirmed suspicion from a confirmed leak. Detailed test plans and any implementation follow the claim, not this setup.

## Business logic

None: this Task changes how owned code is tested and diagnosed, not product rules or visible behaviour. Any confirmed product defect is handled narrowly with its own focused regression.

## Data

No product schema, stored data or published generation evidence is rewritten. Use synthetic fixtures, existing canonical contract inputs and sanitized local timing/memory evidence. Keep existing test-value records and independent expected literals.

## Contract

This Task owns no application operation, event or public interface. The normal verification commands retain their existing gates; the opt-in debug route documents its inputs, process boundaries and evidence without claiming that a rising metric by itself proves a leak.

## Dependencies

- Blocking: [Accept milestone 1: open and read a course](64-accept-reading.md) (#100) and [Refactor the project after milestone 1](71-refactor-milestone-1.md) (#115) are the milestone boundary. Task 71's merged evidence supplies the baseline findings, not new implementation to redo.
- No other milestone 2 implementation blocks this Task, and this Task creates no blocker for another ordinary milestone 2 Task. [Accept milestone 2](65-accept-own-start.md) (#101) and [refactor after milestone 2](72-refactor-milestone-2.md) (#116) wait for it under the normal milestone rule.
- Owner decision, 2026-12-28: give this Task one extra parallel slot when the normal limit is full and allow the usual automatic merge for its later implementation after the required gates pass. This applies only to Task 87, does not alter `max_active_tasks` or waive the milestone boundary, and does not authorize an early merge of the setup PR. Wait for 64 to close and Dot to verify the merged setup before claiming.

## Acceptance Criteria

- [ ] The generation check uses no unnecessary full compiler program and still detects a live persisted shape or inventory change without a required generation update. It verifies retained, append-only historical evidence with the same meaning and preserves distinct storage safety cases.
- [ ] The test-value and cost audit names each changed test group, its owned obligation and measured reason for the change. Every distinct regression still has evidence, and no existing coverage floor, timeout, threshold or gate is weakened.
- [ ] Comparable baseline and final runs record elapsed time and memory for the affected groups and the routine suite, with pinned commands, environment and worker settings. Worker or setup changes are supported by measurements rather than a blanket configuration change.
- [ ] An opt-in documented debug run exercises repeated owned work and cleanup within one process, distinguishes ordinary allocation from retained growth and records concrete attribution for every leak it calls confirmed. Fix such project-owned leaks with a focused regression where meaningful; record if none is confirmed.
- [ ] The permanent testing rule, matching checklist and command guidance prefer direct behavioural and contract evidence, name the owned file they protect, and keep memory profiling lightweight and out of routine gates.

## Testing

Plan the checks after claim. Use existing tooling, focused contract and regression fixtures, and a bounded comparable baseline/final run. Measure the same synthetic work and cleanup on the same environment with the chosen process and worker arrangement documented. Preserve exact checks for retained historical evidence and changed live shapes; do not rerun or replace Task 71's recorded survey merely to restate it. Run the required local gates on the final implementation head. No owner profile, live model, stand or product acceptance is needed for this tooling Task.

## Out of Scope

Feature work, general refactoring, weakening storage or verification guarantees, compiler/parser removal outside the test path without a demonstrated own issue, vendor testing, changes to Tasks 64 or 71 or their stand allocations, and changes to the global run limit, board order of other Tasks or CI configuration.

## Comments

- 2026-12-27 — Claimed DSL-87 on `task-dsh-learn-roadmap-87` from `bb0b42191fd10191d8ac6c5db49563fc12194e18` (setup PR #150). Tasks 64 and 71 are resolved and their issues are closed.
- 2026-12-27 — Before claim: 3 of 5 ordinary slots in use (DSL-14, DSL-79, DSL-83), plus separately authorized DSL-88. DSL-87 takes its own one-off slot; the ordinary limit is unchanged. The owner authorized normal automatic merge after the required gates for DSL-87 only.
- 2026-12-27 — Scope: owned test suite efficiency and memory profiling. No product stand reservation or model check. Coordinate shared lint and documentation with DSL-88, serialize merges and preserve both changes when the base moves.
- 2026-12-27 — Selected routes: `openai-codex/gpt-6.2-sol` at `high` for ordinary steps and implementation, at `xhigh` for complex steps and review; `openai-codex/gpt-6.1-terra` at `medium` for research; `openai-codex/gpt-6-luna` at `low` for simple work. Ordinary claim effort not reported. No child calls in this step; future calls specify provider, model and effort and are awaited in the same turn.
