# 34: Validate and preserve the runner's private restart state

**Blocked by:** Dot's direct approval. Start from the exact locally checked [11](11-renew-proof.md) merge `3769a37ad71391c1be1085d1b2460083bd38ceab`. This file boundary must be consumed by [33](33-runner-restart-state.md) in the same Group 7 integration; it is not a standalone recovery mechanism.

**Status:** resolved

**Design:** N/A — no screens or snapshots.

## Inputs and scope

- `.scratch/dsh-learn-roadmap-56/spec.md:34–36,40,58` and `docs/contracts/exercises.md:2823–2842,3008–3014`; read only the fields needed for completed profile facts, change identity and disposition, and Engine proof. At `3769a37`, consult the relevant fields in `change-contract.ts` and `status-contract.ts`, and only the in-memory state/admission definitions in `change-coordinator.ts:19–35` and `profile-state.ts`. Do not reread the archive, full glossary or Task 54 references.
- Write only `packages/learn/src/host/practice/service/runner/change-state.ts`, an adjacent `change-state-codec.ts` if needed, and `tests/host/practice/runner-change-state.test.ts`. Hard caps: 300 changed lines, these three paths, ten full source reads, 40,000 implementation document bytes and 69 lines per production file. Count unique excerpts before adding inputs; stop with a measured gap if the codec cannot fit. No new dependency, course store, separate database, generic transaction API or public route.

## Acceptance criteria

- [ ] A bounded private read validates the record and installation identity without coercion. Distinguish a missing record from invalid, unreadable, unsupported or mismatched state. Preserve original bytes on failure and do not treat uncertain state as an empty store. Store only the runner's necessary typed facts, never credentials, raw diagnostics or fixture data.
- [ ] A confirmed write leaves a complete record that the same reader can reopen. An unconfirmed write is not reported as durable; tests use temporary state and a controlled failure at the file boundary, verify preservation or explicit uncertainty, and cover bounded reads and corruption. Do not claim guarantees for concurrent processes unless the existing ownership boundary establishes them.
- [ ] Run the full check without Docker, fixture execution or stand. Preserve the exact passing candidate unmerged until 33 wires this implementation into admission and restart IPC and the combined check passes. Object discovery, cleanup and removal remain in 12.

## Comments

- Resolved with `a0f07c4` and its actual use through 33 in the [reviewed Group 7 integration](../map.md#group-7-verification-and-review). One validated private file and write queue remain; there is no concurrent-process or power-loss claim.
