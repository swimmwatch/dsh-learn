# 34: Keep alias, size and handoff limits at their exact adapter seams

**What to build:** Prove the runner’s no-action decisions once at the owned boundary, without losing decoded size precision, real IPC or platform-independent cases.

**Blocked by:** [09](09-type-docker-pull-diagnostics.md), [10](10-name-runner-call-arguments.md).

**Status:** resolved

**Scope:** D11, checklist item 43; test-value candidates PRAC-1, PRAC-2, PRAC-7, PRAC-8. Original Survey findings remain assigned as in the map.

**Screens, state IDs and snapshots to build:** None. All existing states and the meaningful installed paths retain their existing owners.

## Inputs

- [D11](../spec.md#d11--prune-tests-without-losing-owned-behavior), [pinned candidate/independent evidence](../checklist.md#independently-reviewed-test-candidates), [verification and reporting](../map.md#test-pruning-plan). Read the exact candidate rows, not the whole Survey.
- [docker-check-adapter.test.ts](../../../tests/host/practice/docker-check-adapter.test.ts#L24) (`24–92` at Survey pin).
- [docker-check-streams.test.ts](../../../tests/host/practice/docker-check-streams.test.ts#L175) (`175–216` at Survey pin).
- [check-run.test.ts](../../../tests/host/practice/check-run.test.ts#L405) (`405–417` at Survey pin).
- [runner-ipc.test.ts](../../../tests/integration/practice/runner-ipc.test.ts#L37) (`37–98` at Survey pin).
- [runner-private-handoff.test.ts](../../../tests/integration/practice/runner-private-handoff.test.ts#L42) (`42–132` at Survey pin).
- [runner-install-profile.test.ts](../../../tests/integration/practice/runner-install-profile.test.ts#L556) (`556–563` at Survey pin).

## Expected write set

- `tests/host/practice/docker-check-adapter.test.ts`
- `tests/host/practice/docker-check-streams.test.ts`
- `tests/host/practice/check-run.test.ts`
- `tests/integration/practice/runner-ipc.test.ts`
- `tests/integration/practice/runner-private-handoff.test.ts`
- `tests/integration/practice/runner-install-profile.test.ts`

## Acceptance criteria

- [ ] Remove only exact alias duplicate and fold decoded-limit +1 with padding into the no-driver case; preserve matching/contradictory inputs and distinct encoded bound and real flow.
- [ ] Keep dedicated unskipped explicit-platform fallback/pipe assertions before merging duplicate overlong cases. Preserve real listener fallback, disposal, ownership and descriptor evidence.
- [ ] Before replacing the weaker handoff cases demonstrate empty and overlength separately, exact rejection, destroyed input and observed zero binds at the existing owned seam, no Docker. Keep both if an equivalent observer cannot be used without expanding production scope. No platform/vendor check.
- [ ] Record the exact old and surviving cases and why no independent owned behavior was lost; report scope and comparable case changes. Do not start a stand or weaken checks/gates/timeouts.

## Comments

- 2026-12-27 — Individual implementation verified and integrated at `b2d212324b828af9c42bf16ebf4a9ef901b204c0` (checked ticket `b2d212324b828af9c42bf16ebf4a9ef901b204c0` against exact Task parent `28a44dfc17d4996f70dd3a29f5035bdc59336782`). `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2243 passed + 3 existing skips; 118 offline. PRAC-1/2/7/8: 186 to 184 focused; exact alias and separate padded decoded/encoded refusals, explicit-platform address and real IPC/descriptor proof; empty/long handoff exact diagnostic, destroyed input and observed zero binds/Docker; typed pull and routing/replies untouched. No stand.
- 2026-12-27 — Combined Standards/Spec review completed at `fdaaa365e6bf899722b5649334c681c9af0784d5` for tickets 24–37; every confirmed finding was addressed. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests. `check:package`, whitespace and commit-message checks passed. No live stand.
