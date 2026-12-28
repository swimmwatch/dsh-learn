# DSL-87: Test suite efficiency and memory diagnosis

**Status:** ready-for-agent

**Task:** [DSL-87](../dsh-learn-roadmap/issues/87-test-suite-efficiency.md) (#148). Decisions follow the [approved preparation](../dsh-learn-roadmap/issues/87-test-suite-efficiency.md#preparation) at `722cc0da504ad14d975fc119ed85211d139a58e2` and the ownership agreement below.

## Problem Statement

A maintainer waiting for verification pays for a full TypeScript program just to compare persisted record shapes. Task 71 recorded two timeouts at that check under default workers, followed by isolated and two-worker passes. That is a cost signal, not proof of worker contention or a memory leak. Removing a slow test without identifying what it protects could make an incompatible storage change pass unnoticed. There is also no result from those runs that distinguishes temporary memory growth from project-owned retention after cleanup.

## Solution

Keep the generation gate and the existing suite's distinct behavior and safety coverage, but derive the live shape check from the contracts used by the running parsers rather than constructing a full compiler program in the routine test. Reuse Task 71's test-value inventory to focus cost work and show the result in comparable runs. Give maintainers a small, opt-in way to repeat a project-owned flow and its cleanup in one process, diagnose retained memory, and record a substantiated fix or that no leak was confirmed.

## User Stories

1. As a maintainer running routine verification, I want the storage generation check to avoid building a full TypeScript program, so that checking compatibility adds less cost.
2. As a maintainer changing a persisted record, I want an unaccompanied canonical shape change to fail the gate, so that the required generation update is not missed.
3. As a maintainer wiring storage, I want missing or added contracts and changed tables, record versions, file placements or retention reasons to be detected, so that the gate cannot silently omit part of the live inventory.
4. As a maintainer supporting existing stores, I want published rows and their exact digests to remain unchanged, so that a cheaper check cannot erase earlier compatibility evidence.
5. As a maintainer reviewing a change of digest representation, I want a one-time comparison at the same source revision, so that I can verify the replacement covers the old shapes without confusing new evidence with an old hash.
6. As a maintainer relying on safe recovery, I want generation, key, ownership and preservation behavior to keep their independent tests, so that a shape projection is not mistaken for proof of safe behavior.
7. As a test author, I want each kept or replaced case to name the owned obligation and a file that would change on failure, so that vendor behavior, duplicate work and self-fulfilling assertions do not inflate the suite.
8. As a reviewer, I want each removal or consolidation tied to a surviving independent witness, so that distinct branches, failures and safety boundaries remain observable.
9. As a maintainer comparing speed and memory, I want bounded baseline and final runs with matching inputs and worker settings, so that I can attribute a saving rather than infer one from a prior timeout or a change in test count.
10. As a maintainer investigating a possible leak, I want a documented opt-in run with fixed synthetic inputs in one process, so that ordinary checks stay light and no learner or owner data is profiled.
11. As a maintainer interpreting memory readings, I want post-cleanup heap used, external memory and resident set size (RSS) reported separately, so that garbage collection, normal allocation and a plateauing cache are not confused with a leak.
12. As a reviewer of a leak fix, I want repeatable retained growth tied to a specific project-owned path and cleanup responsibility, so that the correction is narrow and can be verified without a fragile process-wide memory threshold.
13. As a future test author, I want the same testing rule in the contributor guidance and its checklist, plus the minimal useful test and debug commands, so that the decision stays usable after this Task closes.
14. As a maintainer landing parallel work, I want storage-generation and documentation changes reconciled without rewriting either Task's evidence, so that the combined result passes the same gates.

## Implementation Decisions

- **Live gate (stories 1–3).** Preserve three independent checks: current generation against the live inventory, live shape against independent generation evidence, and append-only history. Derive live shape from the strict schema or canonical contract actually consumed by the feature parser, including the shared preservation input. Opaque native JSON registrations are not strict payload contracts. Prefer exposing the existing canonical definition over a second declaration; if any record is not represented, close the gap at the narrowest owner. Prove completeness against live registration or discovery so that a manually curated subset cannot pass when a contract is omitted or added. Keep the routine check compiler-program-free and deterministic.
- **Historical fence (stories 4–6).** Keep each published generation row and every published shape and inventory digest with its original value, meaning and order. The switch itself neither changes a persisted record nor raises the generation. At the pinned cutoff compare the old collector and the proposed projection on the same live definitions: account for each old parser result and the preservation input, including field presence, optionality and nested variants, and identify any behavior outside the projection with its existing witness. If the bytes or representation differ, record the equivalence once and identify the new baseline separately; do not relabel an old hash, copy it into a second maintained history or run the old compiler in the normal gate. Preserve strict parsing, explicit compatible translations, generation/ownership/layout refusal, raw preservation and the locked deletion-before-promotion order.
- **Case value (stories 7–8).** Start with Task 71's inventory across the authored suite and reconcile current or changed paths and measured cost centers. Count test cases by affected group, not as a reduction target. Inspect assertions and parameter rows before declaring duplication. For each changed case, record the owned file and obligation, measured cost of the group, disposition, and a named independent surviving or equivalent witness where there is an owned requirement. Replace repeated expensive setup only when it is safe to share or move to the owning seam. Keep uncertain cases, distinct boundary/failure/safety cases, one ordinary real connection per adapter, and the real lifecycle or restart path where a substitute cannot prove its contract. Do not replay historical archives or prove vendor behavior.
- **Comparable cost (story 9).** Pin both source revisions, toolchain and lockfile, commands and input workload, project selection, coverage, workers, cache conditions and sample budget. Measure the generation group, other groups whose costs drive a change, and the routine suite. Record elapsed time, the peak memory metric and its process/worker scope, status, and counts of retained, merged, replaced and removed cases. A controller-only RSS value must not be presented as the suite's peak. Start with one paired routine-suite run; repeat only within a declared small budget if variation or failure could change a decision. Reuse comparable gate output where possible. If evaluating worker settings, compare like-for-like first, then vary worker settings as a separate factor. If the evidence is inconclusive, leave defaults alone and report the limit.
- **Opt-in diagnosis (stories 10–12).** Use an existing development runtime and an existing owned flow/cleanup seam; do not mount a product stand or introduce a harness or product API for profiling. Run a fixed synthetic workload, with warm-up and a bounded number of repeated work/cleanup batches in the same process. Record the command, iteration budget, collection policy, post-cleanup sampling points and heap used, external memory and RSS. Capture snapshots only if needed for attribution, only in the synthetic process, locally. A transient rise, a cache plateau or RSS growth by itself is not a leak finding. Require reproducibility and a concrete retaining reference or missing release in named project code. Fix confirmed owned leaks narrowly and add a focused regression where meaningful; otherwise report that none was confirmed and state the limits of the run.
- **Permanent guidance (story 13).** Change the testing rule and its matching checklist entries together; document the smallest useful test and opt-in debug commands, what to compare, and how to distinguish a suspicion from confirmed retention. Keep profiling out of the default checks. Keep thresholds, coverage floors, test timeouts and existing skip conditions unchanged.
- **Parallel ownership (story 14).** DSL-87 owns the generation tooling and the one-time equivalence witness; DSL-14 owns its new persisted records, the next generation number and its append-only entry. DSL-88 owns the JSDoc rule and its evidence. Dot coordinates overlapping hunks and serializes merges. Reconcile against fresh `main` and verify the combined result without discarding either side.

## Testing Decisions

Use the existing Node tooling tests and storage/parser integration seams; no new application seam or running product is needed. A good test proves behavior from an independent expected value at the highest existing seam that can observe it, and identifies the owned file that would change on failure. Use exact literals for storage and wire assertions, and temporary stores or typed substitutes as appropriate.

| Obligation | Evidence at the existing seam |
| --- | --- |
| Live shape and contract completeness | The unchanged canonical definitions pass. At the same generation, a representative canonical shape change, a missing contract and an added contract each fail through the same projection or discovery the normal gate uses. Do not test only a synthetic list that can diverge from real discovery. Include preservation as well as a strict feature record in the cutover evidence. |
| Live inventory and historical digests | The current live inventory matches its published row. Independently exercise changed inventory at the unchanged generation and a modified or removed published entry or digest; the existing fence must reject drift. Preserve generation order and the full historic set, including any entry integrated by DSL-14. An unchanged generation passes the one-time equivalence check without changed digests. |
| Storage behavior | Preserve the [integration witnesses](../../tests/integration/storage-generation.test.ts) for literal generation and reopen, future/unreadable/missing stamps, lower advance and metadata retention, mutation/cleanup refusal, and untouched raw records. Preserve existing scoped parser, translation, and deletion/recovery evidence. Do not rerun or expand these tests solely to demonstrate SQLite behavior. |
| Test value and cost | Use the [prior inventory](../dsh-learn-roadmap-71/checklist.md#test-value-inventory) and its named survivors. Record the focused and routine timing/memory pairs and observed exits, including failures. Do not use reduced coverage or lowered concurrency as a substitute for comparable evidence. |
| Memory and cleanup | Exercise the documented opt-in diagnostic at least once on the selected synthetic flow. For a confirmed fix, prefer an owned observable invariant (such as release after cleanup) to heap/RSS expectations in routine tests. Record an inconclusive attribution as inconclusive, not as a pass or a leak. |

The final implementation runs the [required local gates](../../WORKFLOW.md#required-checks) on the final integrated head, including applicable local merge checks. The ordinary offline stand-helper test project remains part of `check`; it does not reserve, start or interact with a product stand. Keep expected behavior unchanged outside a confirmed, narrowly scoped own leak fix. If a fix would visibly change the product, return to Dot before any stand step.

## Out of Scope

- Product scenarios, screens, application operations, new stored record behavior, migrations, or any generation bump by DSL-87.
- Changing a published digest, replaying Task 71's survey or archives, testing a dependency in isolation, or removing unrelated purposeful compiler/parser use.
- A reduction quota, weaker checks, heavier default instrumentation, external or private profile data, live models, browser/product checks, or stand allocation and operation.
- DSL-14's record implementation, DSL-88's JSDoc rule and fixtures, workflow changes, and deployment. This specification neither implements changes nor creates tickets.

## Further Notes

### PRD and screen traceability

| Source | Assigned scenarios or state names | Story and decision mapping |
| --- | --- | --- |
| [PRD §11](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) | None for DSL-87. | Not applicable: stories 1–14 concern development and verification, not learner-facing behavior. |
| [Roadmap screen groups and component sheets](../dsh-learn-roadmap/screens.md#screen-groups) | None for DSL-87; no state names, deferred board parts or SDK component gaps. | Not applicable: the existing offline tooling and storage seams do not implement a panel state. |

### Shared Files and Merge Order

- **DSL-14 and DSL-87 — generation gate and its history evidence.** DSL-14 appends generation 9 or the next available generation; DSL-87 does not reserve a number. Tell Dot before editing overlapping guard or evidence hunks. If DSL-14 merges first, keep its row and digests exact and include its actual canonical contracts in the reconciled gate and cutover comparison. If DSL-87 merges first, hand DSL-14 the new gate and evidence format for its own append, leaving all older artifacts unchanged. In either order verify on the combined base; never resolve a collision by dropping an entry, recalculating a published hash or taking a whole side.
- **DSL-88 and DSL-87 — guidance and tooling.** In [AGENTS.md](../../AGENTS.md#what-to-test), [Linting and Formatting](../../docs/LINTING.md) and the [refactoring checklist](../../docs/agents/refactoring-checklist.md#g-tests), DSL-87 owns test value/profiling guidance and the matching test entries. DSL-88 owns JSDoc wording and lint configuration, its fixtures and checklist item 18. Do not edit the JSDoc hunks. If a test/setup improvement intersects shared lint tooling or fixtures, coordinate the exact hunks through Dot before acting. Reconcile and land the changes serially.
- The owner's one-off approval permits normal automatic merge only after required gates for DSL-87; it does not loosen project rules or authorize a stand.
