# 33: Preserve execution-server state for interrupted-change recovery

**Blocked by:** Dot's direct approval of this split and the tested [34](34-runner-private-state-file.md) candidate. The tested [11](11-renew-proof.md) handoff is already available locally at `3769a37ad71391c1be1085d1b2460083bd38ceab`. This is a bounded slice of [12](12-recover-and-remove.md), not a new recovery owner.

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- `.scratch/dsh-learn-roadmap-56/spec.md:34–36,40,58` and `docs/contracts/exercises.md:2823–2842,3008–3014` — existing change IDs, restart truthfulness and exact ownership. Read only the current relevant architecture ownership section; do not read the full glossary or Task 54 reference set.
- At `3769a37`, read the state and admission in `change-coordinator.ts:19–35` and the composition entry in `install-profile.ts:47–69`; in `profile-state.ts` read only construction, proof invalidation and profile publication. After 34, read its tested state-file interface and affected native IPC cases, not its parser internals. Short source names refer to `packages/learn/src/host/practice/service/runner/`.
- Write only `restore-runner-state.ts`, `change-coordinator.ts`, `profile-state.ts`, `install-profile.ts`, and `tests/integration/practice/runner-recovery.test.ts`. Hard caps: 300 changed lines, these five paths, ten full source reads, 40,000 implementation document bytes and 69 lines per production file. Measure unique inputs before adding excerpts. No new dependency, SQLite store, public transport, or generic transaction abstraction.

## Acceptance criteria

- [ ] Wire the actual tested 34 state file to the existing runner-private home and installation identity. Confirm persistence before acknowledging a newly accepted change and before starting its side effects; fail closed if load or write is uncertain. Verify durable completed profile facts and proof invalidation. Do not introduce a second reader, writer or recovery owner.
- [ ] Over existing native IPC with temporary runner state and substituted Docker, restart with an interrupted change and observe its exact ID as failed with a safe reason. Do not rerun its check or recreate a missing outcome. Preserve completed profile facts and apply existing proof invalidation. An accepted change must not be lost just because the process exits after acceptance. Assert a new ID is needed for repetition and that it follows existing pin/layer rules.
- [ ] Run the full check without real Docker, stand or fixture execution. Startup discovery and cleanup of owned objects without a recorded ID, removal and the active-work wait remain 12 responsibilities. In particular, do not treat an image digest or shared Docker cache entry as proof of ownership. Record any missing native evidence boundary separately before adding mutations.

## Comments

- 2026-12-25 UTC — The first experiment on `3769a37ad71391c1be1085d1b2460083bd38ceab` changed 299 lines across six files; 750 main tests passed, including four new restart and corrupt-state cases. The full check exited 1 at 1137/1169 branches; the skipped offline helper stage passed separately (31/31, exit 0). Archived LCOV shows 4 missed branches in the experimental `change-state.ts` and 28 in `recover-changes.ts`. No passing implementation slice fit the cap and the experiment was reverted without a commit. Keep 33 and 12 open; 11 remains locally integrated and checked.
- Proposed split: [34](34-runner-private-state-file.md) owns the tested codec and file boundary; 33 consumes that exact implementation and proves restart over native IPC with temporary state. Do not claim safe overlapping-process recovery; the transient listener does not establish exclusive ownership of the runner home. Use sequential process lifetimes for these tests; if a production ownership prerequisite is missing, record it before enabling writes. Exact object discovery and removal remain in 12.
- The second pass is retained unmerged at `ced0f913be2234cf534d28f2a3313f3764de447f` atop 34: five paths, +220/−23, 789 main tests, 31 offline helpers, 1197/1197 branches, full check exit 0 as reported. Sequential native IPC confirms save before acceptance or Docker work, the prior ID returning `failed` without replay, retry with a new ID at the same pin, and refusal on corrupt state or unconfirmed write. The upper estimate for baseline excerpts was 40,610 bytes; compliance with the 40,000-byte cap is unconfirmed. Verify the retained candidate independently within a premeasured budget; do not repeat or rewrite the experiment.
- [35](35-restore-completed-profile-evidence.md) proposes only completed-profile and Engine-proof persistence, missing at this exact candidate. Keep 33 and 34 unmerged until the combined check passes. The product lifecycle owner and the distinction between an exclusive state directory and the transient socket directory are recorded in the [map](../map.md#group-7-recovery-prerequisite).
- Resolved with `ced0f913`, 35 and the [reviewed Group 7 corrections](../map.md#group-7-verification-and-review). The exact admitted ID survives restart as failed without replay. Independent bounded verification used 11,637 document bytes and three full source reads; it does not retroactively establish the original read budget.
