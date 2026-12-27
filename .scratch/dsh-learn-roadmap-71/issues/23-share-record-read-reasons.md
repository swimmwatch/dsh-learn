# 23: Share damaged/newer read reasons without merging error envelopes

**What to build:** Give the two repeated wire reason conversions one legal owner while preserving the Agent and panel result types and diagnostic priority.

**Blocked by:** [03](03-share-published-invariants.md), [16](16-name-learn-validation-identity.md)

**Status:** resolved

**Finding IDs:** CX-R1.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot. Task 64 steps 2, 4 and 5; existing unavailable diagnostics only. Listed states are regression evidence only.

## Inputs

- Approved specification: [D3](../spec.md#L51-L56) (`spec.md:51–56`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [shared reason vocabulary](../../../packages/learn/src/shared/course-read-errors.ts#L1-L15) (`course-read-errors.ts:1–15,30–40`).
- [existing classification mapping](../../../packages/learn/src/host/storage/record-read-errors.ts#L1-L34) (`record-read-errors.ts:1–34`).
- [Agent conversion](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L36-L54) (`agent-course-snapshot.ts:36–54,187–195`).
- [panel conversion](../../../packages/learn/src/host/rpc.ts#L78-L117) (`rpc.ts:78–117,183–191`).
- [Agent precedence and literal reasons](../../../tests/integration/agent-course-snapshot.test.ts#L170-L231) (`agent-course-snapshot.test.ts:170–231,234–305`).
- [panel reason literals](../../../tests/host/library/rpc-errors.test.ts#L259-L285) (`rpc-errors.test.ts:259–285`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/shared/course-read-errors.ts`
- `packages/learn/src/host/storage/record-read-errors.ts`
- `packages/learn/src/host/reading/storage/agent-course-snapshot.ts`
- `packages/learn/src/host/rpc.ts`
- `tests/integration/agent-course-snapshot.test.ts`
- `tests/host/library/rpc-errors.test.ts (only if needed)`

## Acceptance criteria

- [ ] A single direct damaged/newer mapping is reused at a layer lawful for both callers; do not make RPC depend on feature storage implementation or introduce an envelope wrapper.
- [ ] Keep independent literal reason, entity/ID, message, course/record precedence and distinct extra envelope variants across both owned interfaces. No change to classified persistence or accepted/unreadable states.

## Comments

- 2026-12-27 — Group 3 checked candidate `be1474288e3d7b9b34398090d6b8014b699a5b77`. RPC, Agent and storage use one shared direct damaged/newer reason conversion, retaining distinct classify/translate precedence and each error envelope, exact entity/ID, message, accepted states and complementary tests. No storage data or public declaration dependency change.
- 2026-12-27 — Independent Standards and Spec verified the scope and resolved confirmed findings at the final checked revision `f8bf4d6c3b3ec53031d325b204dc7ef721ade378`. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,244 passed, 3 existing skips, 118 offline stand-helper tests passed. `check:package`, whitespace and commit-message checks passed. No live stand.
