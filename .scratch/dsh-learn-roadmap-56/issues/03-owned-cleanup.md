# 03: Clean up only owned check objects

**What to build:** Reconcile and remove the exact resources of one installation without targeting similar-looking foreign objects; report cleanup failures without changing a check's outcome.

**Blocked by:** None (can start immediately).

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:40,58` — D7 and criterion 5; `.scratch/dsh-learn-roadmap/issues/56-closed-container.md:49–55,85–96` — LIMIT-07/08, owned state.
- `docs/contracts/exercises.md:2851–2865,3008–3014` — owned labels, cleanup and recovery. No submission reconciliation here.
- `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:256–259` — existing exact-ownership evidence for harmless runs, not a production cleanup implementation.

## Expected changes

- `packages/learn/src/host/practice/service/runner/owned-cleanup.ts`, `owned-objects.ts` (same `runner/` directory).
- `tests/host/practice/owned-cleanup.test.ts`.
- Budget: 3 files, up to 165 changed lines, at most 3 code files read in full.

## Acceptance criteria

- [ ] A substituted Docker inventory with owned and foreign objects shows exact identity and installation marks are required; similar names and unmarked containers, images, volumes or directories are not removed.
- [ ] Cleanup can repeat safely when owned objects are already gone. A cleanup error is observable as technical evidence but does not replace the supplied check outcome.
- [ ] Restart reconciliation does not rerun an interrupted check or treat exit status as its lost result. Stop and clean an owned check if its prior bound and result collection cannot be restored.

## Comments

- 2026-12-25 UTC — Resolved with `1fbfd61` and the review regression: the substituted adapter rechecks exact ownership at each stop/remove, preserves the result on cleanup failure, and never replays a check. See [final check and reviews](../map.md#group-1-verification-and-review).
