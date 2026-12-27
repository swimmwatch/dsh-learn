# 25: Guard against a second production validation identity

**What to build:** Prevent the already recurring duplicate production wire identity while preserving intentionally independent literals in assertion fixtures.

**Blocked by:** [21](21-adopt-tool-validation-identity.md), [22](22-own-stream-cursor-baseline.md)

**Status:** resolved

**Finding IDs:** SH-8.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D3](../spec.md#L51-L56) (`spec.md:51–56`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [existing first-party lint ownership](../../../eslint.config.js#L113-L152) (`eslint.config.js:113–152,190–222`).
- [owned synthetic lint seam](../../../tests/tooling/lint-config.test.ts#L24-L60) (`lint-config.test.ts:24–60,295–331`).
- [recorded recurrence](../../../.scratch/dsh-learn-roadmap-05/map.md#L94-L95) (`map.md:94–95`).
- [item 41 and guard rule](../../../docs/agents/refactoring-checklist.md#L84-L91) (`refactoring-checklist.md:84–91`).
- [the named owner introduced in ticket 16](../../../packages/learn/src/shared/input-limits.ts#L1-L34) (`input-limits.ts:1–34`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `eslint.config.js`
- `tests/tooling/lint-config.test.ts`

## Acceptance criteria

- [ ] Extend existing tooling with a focused production-owner guard for the already migrated Learn invalid-input identity. Allow its owning declaration and independent expected literals in tests; do not modify native Gateway validation codes or add a new lint tool.
- [ ] A first-party synthetic duplicate production literal fails; legitimate owner, named use and independent assertion literal pass. Record regression as the item 41 guard, not a demand to remove unrelated repeats.

## Comments

- 2026-12-27 — Individual implementation verified and integrated at `f45f245410e4d81ab7699d246b124d056c2fb816` (checked ticket `0c37a4faa2a619659672dbb98d5b5e277c13f003` against exact Task parent `e151ae2c7829ed65e952e579549374e25abe933d`). `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2246 passed + 3 existing skips; 118 offline. The owned lint counterexample failed before the rule and passed after. Production copies outside the one declaration are rejected, including a Client type copy; the shared import, native Gateway code and independent test literal remain legal. Existing lint boundaries stay unchanged. No stand.
- 2026-12-27 — Combined Standards/Spec review completed at `fdaaa365e6bf899722b5649334c681c9af0784d5` for tickets 24–37; every confirmed finding was addressed. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests. `check:package`, whitespace and commit-message checks passed. No live stand.
