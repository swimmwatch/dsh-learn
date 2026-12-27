# 17: Close owned panel state evidence and update the current README

**What to build:** Make the shipped-state evidence and README honest about what Learn actually renders and verifies, without changing a screen or claiming vendor contrast.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** ready-for-agent

**Finding IDs:** LC-2, RD-2, SH-2, TO-4.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot. `LIB-LIST` / `LIB-LOAD` / `LIB-ERROR` including requested page2; `LIB-ABOUT` loading and description error; `NAV-PROGRAM` / `NAV-LOAD` / `NAV-ERROR` / `NAV-RESTORE`; `TEXT-STEP` loading and load/navigation-only error. Existing baseline names are in the spec; no new snapshot. Listed states are regression evidence only.

## Inputs

- Approved specification: [D6](../spec.md#L69-L72) (`spec.md:69–72`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [three stale claims](../../../README.md#L62-L76) (`README.md:62–76,162–166`).
- [actual read and store ownership](../../../docs/ARCHITECTURE.md#L136-L152) (`ARCHITECTURE.md:136–152,160–174`).
- [installed library and offline-only cases](../../../.scratch/dsh-learn-roadmap-05/map.md#L99-L104) (`map.md:99–104`).
- [installed About limitations](../../../.scratch/dsh-learn-roadmap-06/map.md#L40-L45) (`map.md:40–45`).
- [existing Program evidence](../../../.scratch/dsh-learn-roadmap-07/map.md#L118-L124) (`map.md:118–124`).
- [installed and clear remaining limitations](../../../.scratch/dsh-learn-roadmap-08/map.md#L117-L129) (`map.md:117–129,139–144`).
- [owned disabled pager](../../../tests/client/library/views.test.tsx#L217-L274) (`views.test.tsx:217–274`).
- [owned About Retry](../../../tests/client/library/about-read-states.test.tsx#L65-L145) (`about-read-states.test.tsx:65–145`).
- [recovery](../../../tests/client/program-refresh.test.tsx#L570-L617) (`program-refresh.test.tsx:570–617`).
- [mounted Step](../../../tests/client/step-window.test.tsx#L1-L65) (`step-window.test.tsx:1–65`).
- [existing installed scenario, read-only in this ticket](../../../tests/e2e/stand.spec.ts#L1-L58) (`stand.spec.ts:1–58`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `README.md`
- `tests/client/library/views.test.tsx`
- `tests/client/library/about-read-states.test.tsx`
- `tests/client/program-refresh.test.tsx`
- `tests/client/step-window.test.tsx`

## Acceptance criteria

- [ ] Close LC-2 in the existing mounted Learn seam: independently check disabled pagination/Retry, loading and error/recovery behavior, unchanged label/focus and retained-content policies, and no fetch/side effect from disabled controls. Add only missing owned assertions.
- [ ] Correct the three stale README claims as a single TO-4 disposition with RD-2/SH-2 trace: current lesson reads, actual library product evidence and locked domain open.
- [ ] Document installed observations and owned mounted assertions separately; preserve native contrast limitations. Later record reachable installed states via the existing Task 71 product scenario only. No added driver, invented snapshot or claim that a mounted check ran in the stand.
