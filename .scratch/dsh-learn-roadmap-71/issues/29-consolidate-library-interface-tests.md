# 29: Retain exact library and Agent results in their owning tests

**What to build:** Attach each duplicate result to the owning snapshot, RPC or sidebar test, strengthening surviving assertions before removing redundant fixtures.

**Blocked by:** [23](23-share-record-read-reasons.md).

**Status:** ready-for-agent

**Scope:** D11, checklist item 43; test-value candidates LIB-1, LIB-2, LIB-4, RF-1. Original Survey findings remain assigned as in the map.

**Screens, state IDs and snapshots to build:** None. All existing states and the meaningful installed paths retain their existing owners.

## Inputs

- [D11](../spec.md#d11--prune-tests-without-losing-owned-behavior), [pinned candidate/independent evidence](../checklist.md#independently-reviewed-test-candidates), [verification and reporting](../map.md#test-pruning-plan). Read the exact candidate rows, not the whole Survey.
- [rpc-errors.test.ts](../../../tests/host/library/rpc-errors.test.ts#L259) (`259–357` at Survey pin).
- [agent-course-snapshot.test.ts](../../../tests/integration/agent-course-snapshot.test.ts#L111) (`111–146,184–305` at Survey pin).
- [read-agent-course.test.ts](../../../tests/host/reading/read-agent-course.test.ts#L82) (`82–102` at Survey pin).
- [sidebar-availability.test.ts](../../../tests/integration/library/sidebar-availability.test.ts#L36) (`36–82,105–222` at Survey pin).
- [program.test.ts](../../../tests/host/reading/program.test.ts#L9) (`9–118` at Survey pin).

## Expected write set

- `tests/host/library/rpc-errors.test.ts`
- `tests/integration/agent-course-snapshot.test.ts`
- `tests/host/reading/read-agent-course.test.ts`
- `tests/integration/library/sidebar-availability.test.ts`

## Acceptance criteria

- [ ] Merge one bounded cleanup-failure RPC row into the existing persisted-case witness only after preserving independent error identity and details; keep typed ports, cancel and other refusing routes.
- [ ] In the same Agent fixture owner, strengthen exact addressed unprepared module and exact mixed damage/newer detail separately before deleting their duplicate rows. Keep independent Program projection, stable plan order and distinct panel/Agent diagnostic priority.
- [ ] Use direct `readSidebarAvailability` for the ten existing mounted-substitute facts; preserve exact values and omission on unreadable input. Keep mounted per-call wiring/rejection/lifetime and ordinary actual Plugin Manager witness.
- [ ] Record the exact old and surviving cases and why no independent owned behavior was lost; report scope and comparable case changes. Do not start a stand or weaken checks/gates/timeouts.
