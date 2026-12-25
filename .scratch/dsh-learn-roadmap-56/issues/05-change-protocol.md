# 05: Accept, observe and stop one profile change

**What to build:** Manage one profile change at a time through the typed client. Prove the existing change protocol with substituted operations; actual profile preparation, verification and removal are later consumers of this same boundary.

**Blocked by:** [01](01-local-status.md) — native IPC, authentication and typed client.

**Status:** ready-for-agent

**Design:** N/A — no screen group, state IDs or snapshots.

## Inputs

- `.scratch/dsh-learn-roadmap-56/spec.md:35–36,44–47,54,58` — D2–D3, T2, criteria 1/5; `.scratch/dsh-learn-roadmap/issues/56-closed-container.md:98–113` — Task-specific contract.
- `docs/contracts/exercises.md:2635–2678,2801–2842,2987–3004` — change kinds, typed errors, wait/repeat/stop and lifecycle. `docs/ARCHITECTURE.md:7–24,58–62` — ownership and size.

## Expected changes

- `packages/learn/src/host/practice/service/runner/change-contract.ts`, `change-routes.ts`, `change-coordinator.ts`, `change-observation.ts` (same `runner/` directory).
- `packages/learn/src/host/practice/service/runner-client.ts`; `tests/integration/practice/runner-changes.test.ts`.
- Budget: 6 files, up to 285 changed lines, at most 6 code files read in full.

## Acceptance criteria

- [ ] Authenticated client accepts a valid UUID and declared request through `putChange`; a repeat returns the same change (`200` versus initial `202`), and a different simultaneous change gives `change-in-progress`.
- [ ] `getChange` waits only within the contract and responds on a transition; unknown ID and invalid wait/body/fields return their typed errors. No request can choose an arbitrary image, command or host path.
- [ ] `stopChange` and its repeat return current state; preparing work stops, started removal remains `running`. In-scope operation errors are typed and diagnostics omit paths, file contents and tokens. No production placeholder endpoint or submission API.
