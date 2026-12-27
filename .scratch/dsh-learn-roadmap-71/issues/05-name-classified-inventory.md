# 05: Name the classified record inventory at its owning interface

**What to build:** Make fenced record writes readable without tracing indexed inferred types across the reader, fence and writer.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** resolved

**Finding IDs:** SH-1.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D4](../spec.md#L58-L62) (`spec.md:58–62`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [classified shape](../../../packages/learn/src/host/storage/record-reader.ts#L26-L44) (`record-reader.ts:26–44,58–65`).
- [fence input](../../../packages/learn/src/host/storage/generation-fence.ts#L5-L24) (`generation-fence.ts:5–24,35–54`).
- [write and preservation input](../../../packages/learn/src/host/storage/record-writer.ts#L7-L25) (`record-writer.ts:7–25,34–67`).
- [typed scope consumer](../../../packages/learn/src/host/storage/store-write-errors.ts#L54-L68) (`store-write-errors.ts:54–68`).
- [existing fence test, read-only](../../../tests/integration/storage-generation.test.ts#L99-L144) (`storage-generation.test.ts:99–144`).
- [owned compatibility contract](../../../tests/integration/storage-record-writes.test.ts#L34-L107) (`storage-record-writes.test.ts:34–107`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/host/storage/record-reader.ts`
- `packages/learn/src/host/storage/generation-fence.ts`
- `packages/learn/src/host/storage/record-writer.ts`
- `packages/learn/src/host/storage/store-write-errors.ts (type only)`
- `packages/learn/src/host/storage/set-aside-record.ts (named preservation input, type only if needed)`

## Acceptance criteria

- [ ] Name the actual snapshot/scope at its owner and the preservation input where warranted; callers consume the named existing shape, not a second model or every inferred parameter by count.
- [ ] No record shape, classification, write admission, preservation order, errors or generation changes; existing guarded-write/fence tests retain their literal expected outcomes.

## Comments

- 2026-12-27 — Group 2 checked candidate `b316b9fe9c0f0a5f7b66b9fc7363f8c887f4164f`. Named the classified snapshots, preservation clock and scope without changing reads/writes. Generation refusal, unknown acknowledgement, durable preservation and declaration emit passed.
- 2026-12-27 — Standards and Spec verified at the group review and same-reviewer targeted recheck of `c7c07e394589affddf47e9fb642928281d63183d`. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,242 passed, 3 existing skips, 90 offline stand-helper tests passed. `check:package`, whitespace and commit-message checks passed. No live stand.
