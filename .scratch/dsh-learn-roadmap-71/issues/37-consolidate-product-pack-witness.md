# 37: Use one product pack for the exclusion evidence

**What to build:** Check exclusions against one normal product pack and retain the independent RPC fixture pack as a separate authored installation input.

**Blocked by:** [13](13-test-owned-rpc-build.md).

**Status:** ready-for-agent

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
