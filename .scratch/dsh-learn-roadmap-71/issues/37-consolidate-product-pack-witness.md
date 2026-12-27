# 37: Use one product pack for the exclusion evidence

**What to build:** Check exclusions against one normal product pack and retain the independent RPC fixture pack as a separate authored installation input.

**Blocked by:** [13](13-test-owned-rpc-build.md).

**Status:** resolved

**Scope:** D11, checklist item 43; test-value candidates TA-4. Original Survey findings remain assigned as in the map.

**Screens, state IDs and snapshots to build:** None. All existing states and the meaningful installed paths retain their existing owners.

## Inputs

- [D11](../spec.md#d11--prune-tests-without-losing-owned-behavior), [pinned candidate/independent evidence](../checklist.md#independently-reviewed-test-candidates), [verification and reporting](../map.md#test-pruning-plan). Read the exact candidate rows, not the whole Survey.
- [rpc-fixture-package.test.ts](../../../tests/tooling/rpc-fixture-package.test.ts#L71) (`71–145` at Survey pin).
- [package.test.ts](../../../tests/tooling/package.test.ts#L302) (`302–378` at Survey pin).
- [RPC-BUILD.md](../../../docs/RPC-BUILD.md#L12) (`12–18` at Survey pin).

## Expected write set

- `tests/tooling/rpc-fixture-package.test.ts`
- `tests/tooling/package.test.ts`
- `docs/RPC-BUILD.md`

## Acceptance criteria

- [ ] Before removing the second product pack, move both path exclusions and all fixture marker checks (exact Client entry and archive-wide body check) to the existing normal product pack registration. Keep its sample exclusions and package gate unchanged.
- [ ] The fixture still builds, typechecks and packs separately and retains exact exports/map and product whitelist refusal. Name its surviving job and update the documentation witness owner.
- [ ] Record the exact old and surviving cases and why no independent owned behavior was lost; report scope and comparable case changes. Do not start a stand or weaken checks/gates/timeouts.

## Comments

- 2026-12-27 — Individual implementation verified and integrated at `c7faa41f8f0411211ee315b04776c8aa95480f44` (checked ticket `71423fc8c3ec2761527b3cb3035a03d2b8d4e0ca` against exact Task parent `ccccfd8e5b502cb20a8e3b9b4a895f9562bdc9e0`). `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2256 passed + 3 existing skips; 121 offline. TA-4: product packs 2 to 1, distinct fixture pack 1 to 1, both test registrations retained. Exact path exclusions, Client marker/all-body, sample and generated declaration checks stay on the normal product archive; fixture still independently builds, checks exact exports and rejects the product checker. No stand.
- 2026-12-27 — Combined Standards/Spec review completed at `fdaaa365e6bf899722b5649334c681c9af0784d5` for tickets 24–37; every confirmed finding was addressed. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests. `check:package`, whitespace and commit-message checks passed. No live stand.
