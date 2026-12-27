# 03: Make the pinned survey complete and resumable

**What to build:** A milestone coordinator can assign every scoped authored path, determine what the survey actually covers, and resume only evidence that is missing or stale before selecting tickets. Extend the existing survey and record with D3–D6, setting up the T3–T5 exercise and AC 3–5 evidence in ticket 04.

**Blocked by:** 01, 02 — the route uses the new pattern decision item and links to the finished catalog.

**Status:** ready-for-agent

**Screens, state IDs and snapshots:** None; developer procedure only.

## Inputs

- Specification: [D3–D6](../spec.md#L38-L41), [T3–T5](../spec.md#L50-L52), [acceptance mapping](../spec.md#L60-L62). Task: [survey scope](../../dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md#L35-L37), [inventory and orchestration evidence](../../dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md#L80-L81), [coverage and resume decisions](../../dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md#L89-L91).
- Refactoring: [steps from Survey through the second pass](../../../docs/agents/refactoring.md#L7-L14) and [finding, behaviour, record and prompt](../../../docs/agents/refactoring.md#L20-L52). Checklist: [one pass and items 6–11](../../../docs/agents/refactoring-checklist.md#L3-L29) and ticket 01's separate pattern item. Catalog: ticket 02's output.
- Agent guide: [turn and test rules](../../../AGENTS.md#L60-L76). [Tracker allowlist](../../../.gitignore#L7-L18) and the Task's cited installed DSH tool-catalog ranges in its [orchestration evidence](../../dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md#L81) are the operator inputs; no Host changes.

## Expected changes and evidence

- [Refactoring procedure](../../../docs/agents/refactoring.md): update Survey, Choose, Record and the survey prompt together. Keep the existing record and route; reference ticket 01's item and ticket 02's catalog. Preserve the severity, behaviour, metrics and later second-pass rules. Measurement is not a completion gate.
- [Git allowlist](../../../.gitignore): the existing record path for Tasks 71–76 is ignored by the current tracker allowlist (`git check-ignore -v` points to line 10 for each). If still needed, deliberately re-include only `.scratch/dsh-learn-roadmap-7[1-6]/checklist.md`, so that the existing instruction to commit the record works normally. Verify those six paths are included and adjacent scratch captures remain ignored. No broad exception, force-add, lint exclusion change, or actual milestone record in Task 78.
- Review the workflow text against the pin, inventory, assignment, evidence, completion and resumption decisions. Save the check results and provide the record format and operator steps to ticket 04. A mismatch changes the procedure or its narrow allowlist, not the native Git or DSH tools; do not run the live survey.

## Acceptance criteria

- [ ] The survey pins the source commit and checklist revision; derives exact tracked paths including untouched authored code, tests/fixtures, tooling, CI/configuration and authored prototypes; classifies mixed directories by path; and records justified generated, vendor, asset and reference exclusions. Unclassified paths are incomplete. Diff and metric data only guide reading order.
- [ ] It assigns every included path to one named primary owner in disjoint explicit area shards, with native parallel DSH subagents and parent in-turn waiting. The existing record can be committed and records pins, inventory/exclusions, assignments and outcomes; no other route or record is introduced.
- [ ] Each applicable item is assessed across the shard; exact locations and reasoning support clean outcomes and findings; `n/a` has a reason; absent, stale or unsupported evidence is incomplete. Cross-area items 6–11 and cross-owner pattern choices are compared without double-owning paths. Root-cause deduplication retains all locations and item references.
- [ ] Before Choose, a fresh reviewer re-derives inventory, checks exclusions and assignments, reads pinned item/cross-area evidence and records gaps. Open gaps block ticket selection. Findings can coexist with complete coverage; counts, searches and filled cells do not prove semantic completeness. The later second pass is unchanged.
- [ ] At the same pins only missing or stale work is reassigned. On a repin, changed inventory, ownership, rules, shared dependencies and cross-area evidence are reconciled. Reuse supported evidence only when still applicable; otherwise mark it stale, including for a locally untouched shard.
