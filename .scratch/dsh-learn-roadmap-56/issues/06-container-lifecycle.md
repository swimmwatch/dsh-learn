# 06: Own one restricted container from create to remove

**What to build:** Execute one harmless check through a fresh pinned container's lifecycle with the agreed Docker restrictions. At completion, failure, timeout or stop, finish that same container's lifecycle and clean up its owned objects. The substituted driver supplies deterministic completion for this slice.

**Blocked by:** [03](03-owned-cleanup.md) for exact cleanup; [04](04-engine-profile-status.md) for the Docker boundary and pinned settings.

**Status:** ready-for-agent

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:38,40,47,55,58` — D5/D7, T2 and criteria 2/5.
- `docs/contracts/exercises.md:2566–2575,2844–2865,2907–2914` — profile limits and one-check lifecycle. `.scratch/dsh-learn-roadmap/issues/03-execution-server-design.md:71–76,256–268` — measured settings and restrictions.
- `docs/business-logic/code-practice.md:327–343` — LIMIT-01/03–08/11–16. Reuse 03's owned cleanup and 04's Engine boundary.

## Expected changes

- `packages/learn/src/host/practice/service/runner/container-run.ts`, `container-settings.ts`, `container-stop.ts`, `docker-engine.ts` (same `runner/` directory).
- `tests/host/practice/container-run.test.ts`.
- Budget: 5 files, up to 275 changed lines, at most 6 code files read in full.

## Acceptance criteria

- [ ] Each check uses one fresh, exactly pinned, installation-marked container with the agreed user, limits, disabled network and IPC, no extra privileges or host folders, read-only root, bounded writable areas and disabled Docker logging. Check the requested configuration via substituted Docker; do not claim physical enforcement here.
- [ ] Repeated checks never reuse a container; one runs at a time and the wall timer includes build time. Do not fetch an image from this path or allow supplied ceilings to increase the profile's time or memory.
- [ ] Simulated timeout and stop terminate the owned container itself; successful, interrupted and failed checks reconcile resources through ticket 03, with failure evidence not changing the outcome.
