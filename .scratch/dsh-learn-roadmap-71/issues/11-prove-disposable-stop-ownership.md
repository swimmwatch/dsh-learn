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
- `scripts/stand/serve.ts` (disposable launch and shutdown lifetime only; keep lasting launch unchanged)
- `tests/stand/stop-ownership.test.ts (new in existing stand test project)`
- `tests/stand/serve.test.ts` (owned launcher inputs, effects and refusal only)

## Acceptance criteria

- [ ] First show a failing first-party synthetic test at the owned process-selection/stop seam with inert identities and injected effects; never run it by creating or stopping an unrelated process.
- [ ] The defect fix acts on only a positively proved current run/process identity. Stale, reused, mismatched and unavailable proof cause no termination, destructive cleanup or successful-stop report. Keep state on refusal; preserve verified Linux and lasting route behavior without operating a lasting or owner stand.
- [ ] Use a distinct `fix` commit for the proved defect; do not change unrelated sample command arguments or operator diagnostics in this ticket.

## Comments

- 2026-12-27 — Dot approved the minimal S3 review correction after reading candidate `bfd0e10971c4a6802c8284dbb743c22a27d545b4`. The adjacent launcher owns the lifetime that the stop command cannot prove by rechecking a numeric target. Its existing offline test is the witness for the launch-side handoff; the stop test owns the ordinary completion and fail-closed paths, including cleanup bound to the selected run. The two added paths do not overlap any other Group 2 ticket. Keep the existing shared metadata reader paths, isolated ordinary Linux stop and unchanged lasting path. Do not retain numeric fallback to an unproved target; missing proof leaves state and may not report success. No runtime signal experiment, dependency, infrastructure or permission change.
