# 19: Prove owned storage failures and retain safe causes

**What to build:** Show how Learn maps refused, uncertain and reopened storage operations without forcing SQLite faults, while retaining safe causal facts for its internal diagnostic owner.

**Blocked by:** [05](05-name-classified-inventory.md)

**Status:** resolved

**Finding IDs:** SH-3, SH-10.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D4](../spec.md#L58-L62) (`spec.md:58–62`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [classification and unknown outcome](../../../packages/learn/src/host/storage/store-write-errors.ts#L1-L52) (`store-write-errors.ts:1–52,54–69`).
- [private typed result](../../../packages/learn/src/host/storage/store-error.ts#L3-L26) (`store-error.ts:3–26`).
- [owned record write seam](../../../packages/learn/src/host/storage/record-writer.ts#L19-L24) (`record-writer.ts:19–24,34–67`).
- [candidate physical variants](../../../tests/integration/storage-medium-errors.test.ts#L22-L59) (`storage-medium-errors.test.ts:22–59,94–140`).
- [normal and failure paths](../../../tests/integration/storage-record-writes.test.ts#L34-L107) (`storage-record-writes.test.ts:34–107,109–169`).
- [reopen and late native outcomes](../../../tests/integration/storage-last-place.test.ts#L83-L132) (`storage-last-place.test.ts:83–132,155–188,482–565`).
- [one normal real integration per adapter](../../../AGENTS.md#L68-L76) (`AGENTS.md:68–76`).
- [diagnostic safety](../../../docs/INTEGRATIONS.md#L31-L42) (`INTEGRATIONS.md:31–42`).
- [unknown must remain unknown](../../../docs/adr/0001-course-storage-and-recovery.md#L7-L11) (`0001-course-storage-and-recovery.md:7–11`).

## Reviewed test-value follow-up

D11 / item 43: SH-P2–SH-P8. See the [independently reviewed candidates](../checklist.md#independently-reviewed-test-candidates). This ticket owns the scoped synthetic opening and typed table fault adaptations for SH-P2–SH-P8, especially the shared real `createRecordWriter`/`writeConfirmed` mapping in SH-P6. Preserve one actual ordinary open/writer/reopen and independent full/backend/unknown cases before authoring adaptations. Substitute private faults, not the owned mapper; do not claim that a substitute proves Learn poisons a native unit.

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/host/storage/store-error.ts`
- `packages/learn/src/host/storage/store-write-errors.ts`
- `tests/integration/storage-medium-errors.test.ts`
- `tests/integration/storage-record-writes.test.ts`
- `tests/integration/storage-last-place.test.ts`

## Acceptance criteria

- [ ] Keep one ordinary real integration per affected native adapter and retain owned crash, durability, history and reopen evidence. Replace only unnecessary fault variants at existing typed owned seams; no suppression, lower gate or vendor internals assertion.
- [ ] Retain only safe private causal classification for reads and known writes, with safe generic fallback where needed. Never propagate raw native exception/text, path, input or credentials to public outcomes or logs.
- [ ] Independent own-code cases keep exact refusal/unknown/confirmation, no automatic retry after unknown, preservation and reopened outcomes; synthetic raw diagnostics do not surface. Public codes and messages do not change.

## Comments

- 2026-12-27 — Group 3 checked candidate `972f50150672897b6cd6d6e51379998d0c558eef`. SH-P2–SH-P8 used the actual owned opener/writer/unknown-ack mapper with typed adapter facts in place of artificial native fault setups. Kept independent diagnostic cases, ordinary native connection/write/reopen, read refusal, explicit acknowledgements, no replay after unknown, preservation and reopened authority. No claim of reproducing native connection poisoning and no vendor internals assertion. Public code/text stable, private safe causes only.
- 2026-12-27 — Independent Standards and Spec verified the scope and resolved confirmed findings at the final checked revision `f8bf4d6c3b3ec53031d325b204dc7ef721ade378`. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,244 passed, 3 existing skips, 118 offline stand-helper tests passed. `check:package`, whitespace and commit-message checks passed. No live stand.
