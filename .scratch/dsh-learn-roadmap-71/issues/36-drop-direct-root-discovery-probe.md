# 36: Remove the unused vendor root-discovery test

**What to build:** Leave tests of our explicit build root and input failures, not of dependency discovery that Build never calls.

**Blocked by:** [13](13-test-owned-rpc-build.md).

**Status:** resolved

**Scope:** D11, checklist item 43; test-value candidates TA-2. Original Survey findings remain assigned as in the map.

**Screens, state IDs and snapshots to build:** None. All existing states and the meaningful installed paths retain their existing owners.

## Inputs

- [D11](../spec.md#d11--prune-tests-without-losing-owned-behavior), [pinned candidate/independent evidence](../checklist.md#independently-reviewed-test-candidates), [verification and reporting](../map.md#test-pruning-plan). Read the exact candidate rows, not the whole Survey.
- [rpc-generator.test.ts](../../../tests/tooling/rpc-generator.test.ts#L67) (`67–180` at Survey pin).
- [build.ts](../../../scripts/build.ts#L22) (`22–35,58–66,95–104` at Survey pin).
- [RPC-BUILD.md](../../../docs/RPC-BUILD.md#L14) (`14–28` at Survey pin).

## Expected write set

- `tests/tooling/rpc-generator.test.ts`

## Acceptance criteria

- [ ] Delete only the direct vendor root-discovery registration and now-unused import after ticket 13. The owned explicit root/build path and invalid configured workspace/alias assertions must survive independently. No change to native build or its gate.
- [ ] Record the exact old and surviving cases and why no independent owned behavior was lost; report scope and comparable case changes. Do not start a stand or weaken checks/gates/timeouts.

## Comments

- 2026-12-27 — Individual implementation verified and integrated at `b433aa0859f955a3378664559e9c5e2ca48881a6` (checked ticket `5362cd708a8596e657f30131ff7f21a6c999a9d1` against exact Task parent `68c06ed98f25b9068a2b3c764838fb8e2ebb07a7`). `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2251 passed + 3 existing skips; 118 offline. TA-2 removed only direct vendor root discovery (expanded cases 8 to 7, registrations 4 to 3). The owned build passes explicit roots and keeps ordinary growth/rebuild, independent project and alias refusal, remaining diagnostics and no Remote output evidence. No stand.
- 2026-12-27 — Combined Standards/Spec review completed at `fdaaa365e6bf899722b5649334c681c9af0784d5` for tickets 24–37; every confirmed finding was addressed. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests. `check:package`, whitespace and commit-message checks passed. No live stand.
