# 35: Consolidate equivalent panel results without losing live distinctions

**What to build:** Retain concrete loading, empty, fatal and About outcomes at fewer owned presentation and window seams, without claiming installed coverage for mounted tests.

**Blocked by:** [17](17-verify-owned-panel-evidence.md), [22](22-own-stream-cursor-baseline.md).

**Status:** resolved

**Scope:** D11, checklist item 43; test-value candidates PANEL-2–4. Original Survey findings remain assigned as in the map.

**Screens, state IDs and snapshots to build:** None. All existing states and the meaningful installed paths retain their existing owners.

## Inputs

- [D11](../spec.md#d11--prune-tests-without-losing-owned-behavior), [pinned candidate/independent evidence](../checklist.md#independently-reviewed-test-candidates), [verification and reporting](../map.md#test-pruning-plan). Read the exact candidate rows, not the whole Survey.
- [list-states.test.tsx](../../../tests/client/library/list-states.test.tsx#L113) (`113–126,172–205` at Survey pin).
- [window.test.tsx](../../../tests/client/library/window.test.tsx#L656) (`656–676,751–790` at Survey pin).
- [about-content.test.tsx](../../../tests/client/library/about-content.test.tsx#L90) (`90–118,245–272` at Survey pin).
- [about-read-states.test.tsx](../../../tests/client/library/about-read-states.test.tsx#L83) (`83–118` at Survey pin).
- [panel.test.tsx](../../../tests/client/panel.test.tsx#L19) (`19–73,222–239` at Survey pin).

## Expected write set

- `tests/client/library/list-states.test.tsx`
- `tests/client/library/window.test.tsx`
- `tests/client/library/about-content.test.tsx`
- `tests/client/library/about-read-states.test.tsx`

## Acceptance criteria

- [ ] Move populated-row, only-shell-heading and no-status checks into the existing narrow list fixture while retaining both empty views, loading and the built flow.
- [ ] Strengthen the stale-then-current fatal witness with a genuinely different view, failed/invalidated notices, fresh opening and Retry; assert unchanged request trace and fatal result before deleting the duplicate, preserving the mounted first-failure and Program isolation.
- [ ] After ticket 17, retain exact heading and absent missing-description/topic claims in the mounted About typed-failure witness before removal. Keep actual null-description cases, at/above threshold and separate Outline/Step and native chat witnesses.
- [ ] Record the exact old and surviving cases and why no independent owned behavior was lost; report scope and comparable case changes. Do not start a stand or weaken checks/gates/timeouts.

## Comments

- 2026-12-27 — Individual implementation verified and integrated at `15e17f5e9d582cbf128e6ba36509053f2c19d2d1` (checked ticket `bb896e55a41524b9116336f6b3664560bada238f` against exact Task parent `81c2528e0b75aeb575d82bc0de7a7b97ad9da42d`). `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2254 passed + 3 existing skips; 121 offline. PANEL-2/3/4: exact populated/empty copy, fatal snapshot before and after a different-view reset and Retry, and typed About fallback/disabled focus/read recovery are preserved in named witnesses. Expanded cases 67 to 64; 46 complementary cases retained. Installed, Outline/Step and pass-threshold variants unchanged. No stand.
- 2026-12-27 — Combined Standards/Spec review completed at `fdaaa365e6bf899722b5649334c681c9af0784d5` for tickets 24–37; every confirmed finding was addressed. Correction `c5800732fed74667175619f5e1b6c323c20419e4`: PANEL-4 explicitly preserves the settled null-annotation case and absence of false missing-description or topics, as well as the non-null variant and the typed Retry/focus/no-dispatch path. Focused 64 to 65, no UI change. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests. `check:package`, whitespace and commit-message checks passed. No live stand.
