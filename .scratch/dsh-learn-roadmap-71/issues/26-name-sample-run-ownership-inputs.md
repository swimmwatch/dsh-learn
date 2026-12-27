# 26: Name the sample command ownership inputs

**What to build:** Read the existing sample-run proof call without guessing which string identifies the runner, root or run.

**Blocked by:** [20](20-sanitize-stand-operator-errors.md)

**Status:** resolved

**Finding IDs:** TO-7.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D8](../spec.md#L79-L82) (`spec.md:79–82`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [existing ownership check and optional fixture reader](../../../scripts/stand/sample-course-command.ts#L93-L133) (`sample-course-command.ts:93–133`).
- [operator call](../../../scripts/stand.ts#L574-L584) (`stand.ts:574–584`).
- [owned accepted/refused run inputs](../../../tests/stand/sample-course-command.test.ts#L20-L67) (`sample-course-command.test.ts:20–67,93–164`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `scripts/stand/sample-course-command.ts`
- `scripts/stand.ts`
- `tests/stand/sample-course-command.test.ts`
- `tests/e2e/stand.spec.ts (mechanical ownsSampleProcess call only; no scenario change or live run)`

## Acceptance criteria

- [ ] Replace the readability-sensitive positional ownership inputs with named existing facts, keeping the current optional reader seam and no new operator option.
- [ ] Prove the exact selected runner/root/run, refusal on mismatch and untouched unrelated fixtures at the existing own command seam. Do not change the stop or safe-error decisions integrated earlier.

## Comments

- 2026-12-27 — Dot verified the existing `ownsSampleProcess` call at `8ef3685086840384b0cc1033ab3d11b0b2c58cbb`, line 231, and approved passing the same four ownership facts in the named input. Keep independent assertions and the existing scenario; no compatibility shim or live e2e run.

- 2026-12-27 — Individual implementation verified and integrated at `d0cf9ba69e3458ecce780cac452ce13eff300639` (checked ticket `4c0e381bbadb3bdd860ce5257c249cb37c271087` against exact Task parent `ae6da66ef23f04a1ca3afac1e171f2b9fd536924`). `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2243 passed + 3 existing skips; 121 offline. Named same PID/runner/root/run inputs; exact selected run, mismatch/no delivery, single publication and no replay confirmed. Focused 76 passed including 38 protected TO-1 and 28 diagnostic tests. Only the approved e2e assertion call was adapted mechanically; no live e2e or changed scenario. No stand.
- 2026-12-27 — Combined Standards/Spec review completed at `fdaaa365e6bf899722b5649334c681c9af0784d5` for tickets 24–37; every confirmed finding was addressed. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests. `check:package`, whitespace and commit-message checks passed. No live stand.
