# 31: Keep one built Host witness for export and activation

**What to build:** Make the native Host witness prove the built entry and its setup or unwind, avoiding repeated SQLite version fault creation and duplicate import-only case.

**Blocked by:** [24](24-name-startup-recovery-phases.md).

**Status:** resolved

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

## Comments

- 2026-12-27 — Individual implementation verified and integrated at `108a9ab88b6d5dd47ee5425d646aeb77d78764aa` (checked ticket `108a9ab88b6d5dd47ee5425d646aeb77d78764aa` against exact Task parent `aa0ab845e1765c7b4cda87276721ec782267cc02`). `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2252 passed + 3 existing skips; 121 offline. PANEL-6 exact name and callable apply moved to the existing isolated built Host witness before removing the duplicate. SH-P1 retains all three distinct incompatible lifecycle rows via an owned classified open failure, including post-drain lock release; real ordinary/fresh/nonfresh opens stay. Host registration matrix 22 to 22; total 56 to 55. No stand.
- 2026-12-27 — Combined Standards/Spec review completed at `fdaaa365e6bf899722b5649334c681c9af0784d5` for tickets 24–37; every confirmed finding was addressed. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests. `check:package`, whitespace and commit-message checks passed. No live stand.
