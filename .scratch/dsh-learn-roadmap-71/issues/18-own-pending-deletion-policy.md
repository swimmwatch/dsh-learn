# 18: Keep pending-deletion decisions out of Host composition

**What to build:** Make the existing course owners decide how pending deletion affects recovery, authored readback and last-place writes. Keep the three policies distinct and the Host limited to wiring.

**Blocked by:** [02](02-own-course-change-contract.md), [03](03-share-published-invariants.md)

**Status:** ready-for-agent

**Finding IDs:** SH-5.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot. Task 64 steps 6–7; `LIB-LIST` and `LIB-ABOUT` after refusal or durable deletion. Listed states are regression evidence only.

## Inputs

- Approved specification: [D1](../spec.md#L39-L44) (`spec.md:39–44`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [current composition decisions](../../../packages/learn/src/host/index.ts#L293-L322) (`index.ts:293–322,324–393`).
- [existing pending owner](../../../packages/learn/src/host/authoring/storage/course-deletion-status.ts#L1-L42) (`course-deletion-status.ts:1–42`).
- [publication and recovery ports](../../../packages/learn/src/host/authoring/storage/bind-authored-publication.ts#L19-L66) (`bind-authored-publication.ts:19–66`).
- [locked recovery/readiness](../../../packages/learn/src/host/storage/private-store.ts#L37-L75) (`private-store.ts:37–75`).
- [confirmation and generation order](../../../docs/adr/0001-course-storage-and-recovery.md#L5-L15) (`0001-course-storage-and-recovery.md:5–15,17–23`).
- [existing pending policy proof](../../../tests/host/library/course-agent-wiring.test.ts#L622-L654) (`course-agent-wiring.test.ts:622–654,808–831,1004–1058`).
- [ordinary, damaged and 7→8 outcomes](../../../tests/integration/course-deletion-recovery.test.ts#L532-L690) (`course-deletion-recovery.test.ts:532–690,776–850`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/host/index.ts`
- `packages/learn/src/host/authoring/index.ts (existing public feature entry only if needed)`
- `packages/learn/src/host/authoring/storage/course-deletion-status.ts`
- `packages/learn/src/host/authoring/storage/bind-authored-publication.ts`
- `tests/host/library/course-agent-wiring.test.ts`
- `tests/integration/course-deletion-recovery.test.ts (only missing outcome coverage)`

## Acceptance criteria

- [ ] Feature bindings express the recovery-exclusion, damaged-authored-readback refusal and pending last-place cancellation separately. Host composition makes none of these decisions and introduces no new public interface.
- [ ] Keep ordinary and damaged authority/proof, re-proof and notification order, original archive/reply, same lock and queue, cancellation and 7→8 gate unchanged. Refuse unknown outcomes and unsafe generation/ownership without extra effects.
- [ ] Prove distinct pending and ordinary branch behavior through composed store/Host and existing recovery fixtures, including skip, typed readback and before-write cancellation. Retain all independent literal record/error assertions.
