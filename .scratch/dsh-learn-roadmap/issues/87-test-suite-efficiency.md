# 87: Simplify and speed up tests and diagnose memory leaks

**Stage:** Stage 2: milestone 2 test tooling

**Blocked by:** 64, 71

**Issue:** #148

**Status:** resolved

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

## Preparation

### Facts from the project

- The [baseline generation gate](https://github.com/swimmwatch/dsh-learn/blob/e23015322851ef8dac90aba678cdb2b65a2b25b7/tests/tooling/storage-generation.test.ts#L16-L110) had three independent jobs: lines 61–70 compared live table names and versions, file placements and retention reasons to the latest history row; lines 16–59 and 72–89 discovered `parse*Record` exports, recursively described their return shapes with a full TypeScript program, included the shared preservation input shape and compared the live digest to the published one; lines 91–110 pinned ascending, append-only inventory rows with separate digests. The published history documents the exact pre-material generation 7 and current generation 8 ([history](../../../packages/learn/src/host/storage/generation-history.ts), lines 24–44 and 71–100).
- The [native domain](../../../packages/learn/src/host/storage/native-domain.ts) at lines 7–10 and 22–44 registers opaque JSON and table versions, not the strict payloads. The [record contract](../../../packages/learn/src/host/storage/record-envelope.ts) at lines 11–30 and 38–69 classifies through the feature parser, ownership rules and explicit translations. The [step-content parser](../../../packages/learn/src/host/reading/storage/step-content-record.ts) at lines 7–36 and 51–57 couples its strict schema to separate invariants and key checks. [Preservation](../../../packages/learn/src/host/storage/set-aside-record.ts) at lines 10–31 has its own strict schema and v1 translation. The [classified publication inventory](../../../packages/learn/src/host/authoring/storage/publication-inventory.ts) at lines 17–54 composes live readers, but is not itself a schema inventory.
- The [persistence contract](../../../docs/contracts/entities/persistence.md#storestaterecord) at lines 55–67 and [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md) at lines 7–9 and 19–23 require refusing cleanup at unknown generation, never downgrading the stamp, and completing confirmed generation-7 deletion under the lock before promotion. The [native write scope](../../../docs/ARCHITECTURE.md#native-write-scopes) at lines 168–172 and the [generation fence](../../../packages/learn/src/host/storage/generation-fence.ts) at lines 20–49 keep this policy in common storage. The [storage integration tests](../../../tests/integration/storage-generation.test.ts) at lines 27–63, 75–131 and 134–218 separately prove the literal stamp and reopen, future/missing/damaged preservation, lower-stamp advancement and unchanged metadata at the same stamp, and refused mutation/cleanup for the relevant generation, layout, owner and damage distinctions. The tooling gate is not a substitute for these.
- [Task 71's test-value inventory](../../dsh-learn-roadmap-71/checklist.md#test-value-inventory) at lines 2809–2824 records eight ownership groups and 168 test, support and archival paths at its pin. Lines 3061–3063 and 3166 record two default-worker timeouts at the shape check's existing five-second limit, then a passing isolated case and a passing full two-worker run. The later receipt at line 3250 is 2,250 Node/Client passes, 3 existing skips and 121 offline helper passes. This shows a cost lead, not a diagnosis of the cause or a DSL-87 timing/memory baseline.
- Task 71 already removed a vendor-only RPC root-discovery test (TA-2), merged a duplicate product pack while keeping fixture pack coverage (TA-4), and replaced the self-derived expected stamp with literal `8` (SH-P9); its [preservation recheck](../../dsh-learn-roadmap-71/checklist.md#test-pruning-preservation-recheck) at lines 3320–3325 identifies the survivors. Current concrete setup leads are the full compiler program above, the nine CLI starts in [commit-policy tests](../../../tests/tooling/commit-policy.test.ts) at lines 7–34, and repeated build/child setup in [RPC tooling tests](../../../tests/tooling/rpc-generator.test.ts) at lines 33–49 and 101–117. Do not equate repeated setup with redundant behavior: [commit policy](../../../commitlint.config.js) at lines 5–31 owns tag-like title validation, scope and line limits, while the RPC tests separately assert stale-output cleanup and missing-declaration refusal. [Lint fixtures](../../../tests/tooling/lint-config.test.ts) at lines 10–22 already share a linter without typed analysis. These source-level costs are not measured rankings.
- [Package commands](../../../package.json) at lines 13–27 run the Node/Client coverage gate and the separate offline stand-helper project; [Vitest config](../../../vitest.config.ts) at lines 5–12 and 33–39 fixes the selection and coverage floors. The [check order and rules](../../../docs/LINTING.md) at lines 9–28 and 67–79 forbid weaker floors and operational stand access. `measure` is a static source census ([implementation](../../../scripts/measure.ts), lines 63–93 and 331–377), not test timing or retained-memory evidence; its purposeful compiler use is not in scope merely because it exists.
- The [design package](../../design-remaining-2084/coding-agent-current/README.md) at lines 7–13 and [screen map](../screens.md) at lines 20–68 have no assigned DSL-87 screen, board part or SDK component. This is tooling only: no PRD scenario apportioned to DSL-87, no deferred board parts or SDK gaps, and no new domain term or ADR change.

### Decided by Dot

- Replace the routine full-program check only after accounting for every previously discovered parser shape and the preservation input. Derive live evidence from the schemas or contracts the actual parser consumes; plain native table metadata is insufficient. If coverage is incomplete, use the narrowest canonical owner, not a second hand-maintained inventory. Keep an independent expected value and prove without a generation change that a live shape change, a missing or added contract, and an inventory change fail. Preserve historical shape and inventory digests as published; if the representation changes, show a one-time equivalence witness at the unchanged cutover and keep the new baseline distinctly identified rather than relabelling or regenerating the old hashes. Behavioral validations that a shape projection does not express stay at their existing parser/fence seams. No generation bump or persisted contract change just for tooling.
- Use [Task 71's inventory](../../dsh-learn-roadmap-71/checklist.md#test-value-inventory) as the starting map across the authored suite, checking current paths and changed or expensive groups, not redoing the survey or replaying archives. Apply [What to test](../../../AGENTS.md#what-to-test), [checklist items 36–38](../../../docs/agents/refactoring-checklist.md#g-tests) and Task 87's own scope: name the owned file that would change, then remove or consolidate a case only with a precise vendor-only, duplicate or self-fulfilling reason and an independent surviving witness for each distinct owned obligation. Keep ambiguous cases and one ordinary real path per adapter; use substitutes for its other cases. No case-count target.
- Use bounded comparable before/after runs at pinned revisions and with the same Node/pnpm/lockfile, commands, test selections, coverage, worker settings, cache conditions and sample budget. Record wall time, a clearly scoped peak memory measurement that accounts for workers, actual exit results and changed/retained cases by group. Measure the generation group, any other group whose cost drives a change, and the routine suite; use the two-worker result as a lead, not a default policy or a substitute for a comparable baseline. Preserve required gates, timeouts, thresholds and existing skip conditions. Change scheduling/setup only on attributable evidence.
- Keep memory diagnosis opt-in. Repeat an owned flow and cleanup in one process with fixed synthetic inputs, a warm-up, bounded batches and comparable post-cleanup sampling; record heap used, external memory and RSS separately. Treat normal collection cycles, stabilized caches and RSS-only growth as observations, not proof of an owned leak. Confirm only repeatable post-cleanup retention attributable to a named owned path, with a retention or disposal witness; fix confirmed own leaks narrowly and add a focused regression where meaningful. If none is confirmed, say so. Keep only sanitized local evidence, with no learner data, owner profile or vendor-only profiling ([diagnostic boundary](../../../docs/INTEGRATIONS.md#credentials-files-and-diagnostics), lines 31–40).
- The later shared edits are disjoint: DSL-87 owns `AGENTS.md` What to test, test/value/profiling guidance and the matching test checklist items; [DSL-88](88-explain-complex-code.md#dependencies) owns the JSDoc rule, its fixtures and item 18. Keep separate hunks, serialize merges through Dot, reconcile on fresh `main` and preserve both. No product stand reservation or product/model check for tooling. If a confirmed correction would change visible behavior, return to Dot before any stand work.

### Owner answers

- 2026-12-28 00:59:27 MSK — Run DSL-87 separately for test efficiency and memory profiling, with its own exception to the parallel limit and ordinary automatic merge only after the required gates. This does not change the global limit or waive a gate.
- No further owner decision is needed for preparation. Schema equivalence, suite costs and retention attribution require implementation evidence, not an owner answer. The next step is specification; no implementation, tests, spec or tickets were started in preparation.

## Comments

- 2026-12-27 — Claimed DSL-87 on `task-dsh-learn-roadmap-87` from `bb0b42191fd10191d8ac6c5db49563fc12194e18` (setup PR #150). Tasks 64 and 71 are resolved and their issues are closed.
- 2026-12-27 — Before claim: 3 of 5 ordinary slots in use (DSL-14, DSL-79, DSL-83), plus separately authorized DSL-88. DSL-87 takes its own one-off slot; the ordinary limit is unchanged. The owner authorized normal automatic merge after the required gates for DSL-87 only.
- 2026-12-27 — Scope: owned test suite efficiency and memory profiling. No product stand reservation or model check. Coordinate shared lint and documentation with DSL-88, serialize merges and preserve both changes when the base moves.
- 2026-12-27 — Selected routes: `openai-codex/gpt-6.2-sol` at `high` for ordinary steps and implementation, at `xhigh` for complex steps and review; `openai-codex/gpt-6.1-terra` at `medium` for research; `openai-codex/gpt-6-luna` at `low` for simple work. Ordinary claim effort not reported. No child calls in this step; future calls specify provider, model and effort and are awaited in the same turn.
- 2026-12-28 — Outcome: [PR #152](https://github.com/swimmwatch/dsh-learn/pull/152); base `bb0b42191fd10191d8ac6c5db49563fc12194e18`. All eight tickets are resolved. The routine generation check uses the actual parser schemas without a full compiler program; generation 8, published digests and storage behavior are unchanged. DSL-14's [append procedure](../../dsh-learn-roadmap-87/issues/06-switch-live-generation-gate.md#dsl-14-append-procedure) is ready; DSL-88's JSDoc rule and checklist item 18 were not changed here. The old collector was removed.
- 2026-12-28 — [Measured verification](../../dsh-learn-roadmap-87/issues/08-verify-comparable-results.md#comments): full and focused runs passed on `7a7b31471b8015e247bcc2fad00fc10952733973`. Different external load prevents attributing the observed time and RSS differences. All eight RPC tests were retained. No leak was confirmed by the one bounded synthetic diagnostic; it was not repeated. The final review against the pinned base closed three Standards minors and one Spec major and minor on targeted recheck of `c739b0e851725f3862f702587c7bb3e4d547c498`; the corrected focused gate passed 15/15.
- 2026-12-28 — CI is disabled. macOS and Windows: not run. The exact-head Linux aggregate, package, commit-message and PR-policy gates are recorded in [PR #152](https://github.com/swimmwatch/dsh-learn/pull/152) and the Task-local `.local/task-runs/dsh-learn-roadmap-87/merge-152/` receipts before merge. The repository has no changelog skip label; the PR-numbered Unreleased entry satisfies that gate without a settings change.
- 2026-12-28 — Nothing changed for the learner. Product and lasting stand checks are not applicable: only internal schema references, test tooling and contributor guidance changed, with no change to mounting, persisted behavior or presentation. No stand, browser or model was used.
