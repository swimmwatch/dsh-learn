# 33: Preserve execution-server state for interrupted-change recovery

**Blocked by:** Dot's direct approval and the tested [11](11-renew-proof.md) handoff for shared profile and composition files. This is a bounded slice of [12](12-recover-and-remove.md), not a new recovery owner.

**Status:** ready-for-agent

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- `.scratch/dsh-learn-roadmap-56/spec.md:34–36,40,58` and `docs/contracts/exercises.md:2823–2842,3008–3014` — existing change IDs, restart truthfulness and exact ownership. Read only the current relevant architecture ownership section; do not read the full glossary or Task 54 reference set.
- At `ffec8576`, read `change-coordinator.ts:19–35`, `profile-state.ts:14–32`, `install-profile.ts:47–68` in `packages/learn/src/host/practice/service/runner/`; after 11 use the equivalent changed definitions. Read only the existing `RunnerChange`/profile fields and affected native IPC test cases. The initiating process owns this state, not the plugin's course store.
- Proposed paths under that runner directory: `change-state.ts`, `recover-changes.ts`, `change-coordinator.ts`, `profile-state.ts` and `install-profile.ts`; `tests/integration/practice/runner-recovery.test.ts`. Hard caps: 300 changed lines, these six paths, ten full source reads, 40,000 implementation document bytes and 69 lines per production file. Measure before editing. No new dependency, SQLite store, public transport, or generic transaction abstraction.

## Acceptance criteria

- [ ] Use the existing runner-private home and installation identity to persist only the bounded profile/change facts needed for restart and exact ownership. Validate records before use, preserve unreadable or uncertain state, and fail closed before new side effects if required state cannot be proved. Do not store credentials, raw diagnostics or fixture payloads.
- [ ] Over existing native IPC with temporary runner state and substituted Docker, restart with an interrupted change and observe its exact ID as failed with a safe reason. Do not rerun its check or recreate a missing outcome. Preserve completed profile facts and apply existing proof invalidation. An accepted change must not be lost just because the process exits after acceptance. Assert a new ID is needed for repetition and that it follows existing pin/layer rules.
- [ ] Run the full check without real Docker, stand or fixture execution. Startup discovery and cleanup of owned objects without a recorded ID, removal and the active-work wait remain 12 responsibilities. In particular, do not treat an image digest or shared Docker cache entry as proof of ownership. Record any missing native evidence boundary separately before adding mutations.
