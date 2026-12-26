# 06: Own one restricted container from create to remove

**What to build:** Execute one harmless check through a fresh pinned container's lifecycle with the agreed Docker restrictions. At completion, failure, timeout or stop, finish that same container's lifecycle and clean up its owned objects. The substituted driver supplies deterministic completion for this slice.

**Blocked by:** [03](03-owned-cleanup.md) for exact cleanup; [04](04-engine-profile-status.md) for the Docker boundary and pinned settings.

**Status:** resolved

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:38,40,47,55,58` — D5/D7, T2 and criteria 2/5.
- `docs/contracts/exercises.md:2566–2575,2844–2865,2907–2914` — profile limits and one-check lifecycle. `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:71–76,256–268` — measured settings and restrictions.
- `docs/business-logic/code-practice.md:327–343` — LIMIT-01/03–08/11–16. Reuse 03's owned cleanup and 04's Engine boundary.

## Expected changes

- `packages/learn/src/host/practice/service/runner/container-run.ts`, `container-settings.ts`, `container-stop.ts`, `docker-engine.ts`, `runner-profiles.ts` (same `runner/` directory). The profile file may expose the existing pinned settings to the internal lifecycle only.
- `tests/host/practice/container-run.test.ts`.
- Original forecast: 5 files and 275 changed lines; approved measured implementation: 6 files and 299 changed lines, within the hard 6-file/300-line limit. Full-code input estimate: 6 files.

## Acceptance criteria

- [ ] Each check uses one fresh, exactly pinned, installation-marked container with the agreed user, limits, disabled network and IPC, no extra privileges or host folders, read-only root, bounded writable areas and disabled Docker logging. Check the requested configuration via substituted Docker; do not claim physical enforcement here.
- [ ] Repeated checks never reuse a container; one runs at a time and the wall timer includes build time. Do not fetch an image from this path or allow supplied ceilings to increase the profile's time or memory.
- [ ] Simulated timeout and stop terminate the owned container itself; successful, interrupted and failed checks reconcile resources through ticket 03, with failure evidence not changing the outcome.

## Comments

- 2026-12-25 UTC — Decided by Dot: approve the four-line adjacent profile interface in `880455e`. It derives the language type and selects the existing pinned settings without changing the table, status eligibility or any public operation. The measured candidate is 299 changed lines in six files. The check log records 442 main tests, 31 offline stand-helper tests and 490/490 branches. No Docker or live stand; criteria unchanged and open until group review and final verification.
- 2026-12-25 UTC — Resolved with `880455e` and the reviewed corrections at `b64513c`. The substituted driver verifies one fresh pinned container at a time, timing from confirmed start, exact stop and cleanup, and a preserved check outcome when removal fails. Confirmed termination allows the next check; unconfirmed termination does not. No physical Docker enforcement is claimed. See [final check and reviews](../map.md#group-3-verification-and-review).
