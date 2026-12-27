# 06: Assert the stored generation independently of production

**What to build:** Make a mistaken stored-generation change fail an owned assertion while leaving every published digest and the current data unchanged.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** ready-for-agent

**Finding IDs:** SH-4.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D4](../spec.md#L58-L62) (`spec.md:58–62`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [published source generation](../../../packages/learn/src/host/storage/generation-history.ts#L3-L8) (`generation-history.ts:3–8,83–99`).
- [stored value and migration assertion](../../../tests/integration/storage-generation.test.ts#L17-L40) (`storage-generation.test.ts:17–40,99–116`).
- [existing immutable digest guard](../../../tests/tooling/storage-generation.test.ts#L61-L110) (`storage-generation.test.ts:61–110`).
- [generation 7 to 8 boundary](../../../docs/adr/0001-course-storage-and-recovery.md#L17-L23) (`0001-course-storage-and-recovery.md:17–23`).

## Reviewed test-value follow-up

D11 / item 43: SH-P9. See the [independently reviewed candidates](../checklist.md#independently-reviewed-test-candidates). The unchanged expected persisted generation must be literal `8` for both initial and reopened `profile` envelopes; never replace the independent history/digest guard.

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `tests/integration/storage-generation.test.ts`

## Acceptance criteria

- [ ] Assert persisted wire generation 8 at the pinned baseline with an independent test literal, not a value derived from production history or the writer fixture.
- [ ] Keep all production generation values, recorded digests, preceding ledger entries, reopen/matching-stamp behavior and the existing digest guard unchanged.
