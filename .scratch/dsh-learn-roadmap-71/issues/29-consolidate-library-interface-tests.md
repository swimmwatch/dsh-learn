# 29: Retain exact library and Agent results in their owning tests

**What to build:** Attach each duplicate result to the owning snapshot, RPC or sidebar test, strengthening surviving assertions before removing redundant fixtures.

**Blocked by:** [23](23-share-record-read-reasons.md).

**Status:** resolved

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

## Comments

- 2026-12-27 — Individual implementation verified and integrated at `3fdd4ef3d6d858d8104a95888b4368bcca8677ae` (checked ticket `c56520fb5a08fd47c5693ee3f921e9bf406738dd` against exact Task parent `44a0a0b8fd63bcc7f0ab7c1e162e3214a40a657d`). `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2256 passed + 3 existing skips; 118 offline. LIB-1 and LIB-2 preserve exact owner, safe bounded details and independent diagnosis order; LIB-4 moves ten cases to direct classification while keeping three wired lifetime/addressed witnesses and the ordinary native fixture. Focused 75 to 74, one unchanged skip. RF-1 retained: removing the direct fixture made two existing production exports unused in Knip; the direct test/import was restored, the addressed witness validates exact nested unprepared detail, and no export or gate was changed. No stand.
- 2026-12-27 — Combined Standards/Spec review completed at `fdaaa365e6bf899722b5649334c681c9af0784d5` for tickets 24–37; every confirmed finding was addressed. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests. `check:package`, whitespace and commit-message checks passed. No live stand.
