# 11: Stop only a verified owned disposable process

**What to build:** Prevent a live but unproved process record from causing any shutdown or destructive cleanup.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** ready-for-agent

**Finding IDs:** TO-1.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D8](../spec.md#L79-L82) (`spec.md:79–82`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [recorded stop](../../../scripts/stand.ts#L121-L149) (`stand.ts:121–149,475–517`).
- [existing stand fixture boundaries](../../../tests/stand/serve.test.ts#L1-L40) (`serve.test.ts:1–40`).
- [disposable operating contract](../../../docs/agents/task-runs.md#L55-L66) (`task-runs.md:55–66`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `scripts/stand.ts`
- `tests/stand/stop-ownership.test.ts (new in existing stand test project)`

## Acceptance criteria

- [ ] First show a failing first-party synthetic test at the owned process-selection/stop seam with inert identities and injected effects; never run it by creating or stopping an unrelated process.
- [ ] The defect fix acts on only a positively proved current run/process identity. Stale, reused, mismatched and unavailable proof cause no termination, destructive cleanup or successful-stop report. Keep state on refusal; preserve verified Linux and lasting route behavior without operating a lasting or owner stand.
- [ ] Use a distinct `fix` commit for the proved defect; do not change unrelated sample command arguments or operator diagnostics in this ticket.
