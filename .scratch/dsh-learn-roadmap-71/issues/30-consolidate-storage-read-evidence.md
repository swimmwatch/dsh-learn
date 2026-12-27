# 30: Keep exact storage reasons and stamps at their own read seams

**What to build:** Reduce duplicate store-read assertions without discarding independent generation/damage reasons or deletion-safety expectations.

**Blocked by:** [06](06-assert-persisted-generation.md), [23](23-share-record-read-reasons.md).

**Status:** resolved

**Scope:** D11, checklist item 43; test-value candidates LIB-3, SH-P11. Original Survey findings remain assigned as in the map.

**Screens, state IDs and snapshots to build:** None. All existing states and the meaningful installed paths retain their existing owners.

## Inputs

- [D11](../spec.md#d11--prune-tests-without-losing-owned-behavior), [pinned candidate/independent evidence](../checklist.md#independently-reviewed-test-candidates), [verification and reporting](../map.md#test-pruning-plan). Read the exact candidate rows, not the whole Survey.
- [diagnostic-projection.test.ts](../../../tests/integration/library/diagnostic-projection.test.ts#L398) (`398–430` at Survey pin).
- [storage-generation.test.ts](../../../tests/integration/storage-generation.test.ts#L17) (`17–40,58–116` at Survey pin).
- [storage-record-reads.test.ts](../../../tests/integration/storage-record-reads.test.ts#L18) (`18–21,58–93,148–163` at Survey pin).
- [storage-generation.test.ts](../../../tests/tooling/storage-generation.test.ts#L61) (`61–110` at Survey pin).

## Expected write set

- `tests/integration/library/diagnostic-projection.test.ts`
- `tests/integration/storage-generation.test.ts`
- `tests/integration/storage-record-reads.test.ts`

## Acceptance criteria

- [ ] Move exact read-only stamp cases for 6/7 unreadable, 8 current and 9 newer plus independent version label before dropping the case that observes no diagnostic. Keep separate mutation/cleanup refusal, diagnostic inventory proof, locked legacy recovery, and ticket 06’s literal persisted generation.
- [ ] Remove only the duplicated newer-release advice if the exact known/fallback text still survives through `dependentRecordError` alongside identity and real reopen. Preserve the digest guard and existing timeouts, thresholds and behavior.
- [ ] Record the exact old and surviving cases and why no independent owned behavior was lost; report scope and comparable case changes. Do not start a stand or weaken checks/gates/timeouts.

## Comments

- 2026-12-27 — Individual implementation verified and integrated at `5ab78a23468bdd26033ca6670ce06fad1dc74433` (checked ticket `927e5976c921728dc9eff94b0ca9d460d559e1c6` against exact Task parent `9f86aba3435e71c4d803db0bd87d679e19a82e23`). `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2243 passed + 3 existing skips; 118 offline. LIB-3 moves default read-only 6/7 unreadable, 8 current, 9 newer with literal release, retaining mutation/cleanup refusal, diagnostic inventory, locked recovery and literal persisted 8; SH-P11 drops only duplicate advice helper case (both exact messages and identity remain on native reopen). Focused cases 46 to 45. No stand.
- 2026-12-27 — Combined Standards/Spec review completed at `fdaaa365e6bf899722b5649334c681c9af0784d5` for tickets 24–37; every confirmed finding was addressed. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests. `check:package`, whitespace and commit-message checks passed. No live stand.
