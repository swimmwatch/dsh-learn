# 31: Keep one built Host witness for export and activation

**What to build:** Make the native Host witness prove the built entry and its setup or unwind, avoiding repeated SQLite version fault creation and duplicate import-only case.

**Blocked by:** [24](24-name-startup-recovery-phases.md).

**Status:** ready-for-agent

**Scope:** D11, checklist item 43; test-value candidates SH-P1, PANEL-6. Original Survey findings remain assigned as in the map.

**Screens, state IDs and snapshots to build:** None. All existing states and the meaningful installed paths retain their existing owners.

## Inputs

- [D11](../spec.md#d11--prune-tests-without-losing-owned-behavior), [pinned candidate/independent evidence](../checklist.md#independently-reviewed-test-candidates), [verification and reporting](../map.md#test-pruning-plan). Read the exact candidate rows, not the whole Survey.
- [host-service.test.ts](../../../tests/integration/host-service.test.ts#L88) (`88–95,179–187,680–703,744–877,891–938` at Survey pin).
- [client-module.test.ts](../../../tests/integration/client-module.test.ts#L1) (`1–10` at Survey pin).
- [private-store.ts](../../../packages/learn/src/host/storage/private-store.ts#L37) (`37–75` at Survey pin).

## Expected write set

- `tests/integration/host-service.test.ts`
- `tests/integration/client-module.test.ts`

## Acceptance criteria

- [ ] On actual built `loadHost` use, independently assert baked `dsh-learn` and callable `apply` before removing the standalone import case. Keep real ordinary composed Host and built/nonfresh coverage.
- [ ] Substitute only version mismatch stimulus at the owned facility `open` port; preserve Source/Built/nonfresh/interrupted cases, withheld readiness, drain then lock release and restored ownership. Keep unique storage and privacy cases; do not make integration conditional on a stand.
- [ ] Record the exact old and surviving cases and why no independent owned behavior was lost; report scope and comparable case changes. Do not start a stand or weaken checks/gates/timeouts.
