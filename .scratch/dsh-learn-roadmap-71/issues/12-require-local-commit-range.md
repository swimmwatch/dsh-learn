# 12: Require a real non-merge commit range in the CI-off runbook

**What to build:** An operator cannot report the local commit gate as passed when no commit was actually linted.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** ready-for-agent

**Finding IDs:** TO-6.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D9](../spec.md#L84-L87) (`spec.md:84–87`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [current local equivalent](../../../docs/agents/task-runs.md#L69-L81) (`task-runs.md:69–81`).
- [existing CI comparator, read-only](../../../.github/workflows/check.yml#L88-L107) (`check.yml:88–107`).
- [local checks and CI-off state](../../../WORKFLOW.md#L129-L131) (`WORKFLOW.md:129–131,166`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `docs/agents/task-runs.md`

## Acceptance criteria

- [ ] The runbook checks successful range discovery and requires at least one non-merge commit before linting every full message at the existing base/head relationship.
- [ ] Record an owned command walkthrough or lightweight synthetic fixture for empty, failed, nonempty and failing-lint cases with their independent exit expectations. Do not touch workflows, enable CI, install a hook or add a new CI system.
