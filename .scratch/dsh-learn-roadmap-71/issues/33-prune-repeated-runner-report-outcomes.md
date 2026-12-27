# 33: Keep runner report distinctions without repeated archive rows

**What to build:** Keep exact owned report attribution and technical-failure outcomes while removing redundant archive inputs from identical branches.

**Blocked by:** [01](01-measure-pinned-baseline.md).

**Status:** resolved

**Scope:** D11, checklist item 43; test-value candidates PRAC-3–6. Original Survey findings remain assigned as in the map.

**Screens, state IDs and snapshots to build:** None. All existing states and the meaningful installed paths retain their existing owners.

## Inputs

- [D11](../spec.md#d11--prune-tests-without-losing-owned-behavior), [pinned candidate/independent evidence](../checklist.md#independently-reviewed-test-candidates), [verification and reporting](../map.md#test-pruning-plan). Read the exact candidate rows, not the whole Survey.
- [runner-outcome.test.ts](../../../tests/host/practice/runner-outcome.test.ts#L21) (`21–59,89–134` at Survey pin).
- [go-runner-reports.test.ts](../../../tests/host/practice/go-runner-reports.test.ts#L53) (`53–63,104–118` at Survey pin).
- [python-typescript-reports.test.ts](../../../tests/host/practice/python-typescript-reports.test.ts#L88) (`88–122` at Survey pin).
- [runner-outcome.ts](../../../packages/learn/src/host/practice/model/runner-outcome.ts#L49) (`49–65` at Survey pin).

## Expected write set

- `tests/host/practice/runner-outcome.test.ts`
- `tests/host/practice/go-runner-reports.test.ts`
- `tests/host/practice/python-typescript-reports.test.ts`

## Acceptance criteria

- [ ] Retain one generic no-profile error/empty-list row, and all profile-specific version/empty tests/attribution. Remove only the two duplicates with independently named survivors.
- [ ] Before merging repeated Go OOM cases keep exact output/truncation evidence with the same branch and valid saved report; retain time and stopped branches, positive adapter evidence and different absent/invalid-report outcomes.
- [ ] Remove only the reviewed one Python and one TypeScript duplicate: TS exit is the actual zero-valued archive field, not 137 in opaque text. Preserve independent literals, no vendor run, no historical archive mutations.
- [ ] Record the exact old and surviving cases and why no independent owned behavior was lost; report scope and comparable case changes. Do not start a stand or weaken checks/gates/timeouts.

## Comments

- 2026-12-27 — Individual implementation verified and integrated at `86dd5d40ce92fa233020c54171575c1b41a93037` (checked ticket `6450e0914ef063a4dd053b9312ddec597bbc6c29` against exact Task parent `e4a37c3f234e5c93dd1255451d79ec3e2c74f917`). `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2244 passed + 3 existing skips; 118 offline. PRAC-3–6: eight duplicate archived inputs were removed (focused 109 to 101); kept the independent generic fallback, report/limit branches, precise Go OOM output and truncation, and the actual TypeScript exit literal. No archive or vendor rerun. No stand.
- 2026-12-27 — Combined Standards/Spec review completed at `fdaaa365e6bf899722b5649334c681c9af0784d5` for tickets 24–37; every confirmed finding was addressed. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests. `check:package`, whitespace and commit-message checks passed. No live stand.
