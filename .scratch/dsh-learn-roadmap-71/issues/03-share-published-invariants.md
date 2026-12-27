# 03: Share published-program invariants without merging read policies

**What to build:** Keep panel and Agent snapshots consistent on publication validity and distinct on diagnostic priority; give the two pending readers explicit roles.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** ready-for-agent

**Finding IDs:** LC-1, LC-3.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot. Task 64 steps 1–3 and 5; `LIB-LIST`, `LIB-ABOUT`, `NAV-PROGRAM`. Listed states are regression evidence only.

## Inputs

- Approved specification: [D2](../spec.md#L46-L49) (`spec.md:46–49`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [panel traversal and binding](../../../packages/learn/src/host/library/storage/course-list.ts#L95-L155) (`course-list.ts:95–155,362–381`).
- [Agent traversal](../../../packages/learn/src/host/library/storage/current-course-program.ts#L29-L105) (`current-course-program.ts:29–105`).
- [shared threshold arithmetic](../../../packages/learn/src/host/library/model.ts#L122-L144) (`model.ts:122–144`).
- [Agent projection](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L44-L71) (`agent-course-snapshot.ts:44–71`).
- [membership and pending cases](../../../tests/integration/library/course-list-snapshot.test.ts#L471-L533) (`course-list-snapshot.test.ts:471–533,614–642`).
- [mixed diagnostic precedence](../../../tests/integration/agent-course-snapshot.test.ts#L184-L305) (`agent-course-snapshot.test.ts:184–305`).
- [visible snapshot](../../../tests/host/library/list-agent-courses.test.ts#L73-L123) (`list-agent-courses.test.ts:73–123`).
- [one snapshot](../../../docs/adr/0001-course-storage-and-recovery.md#L11-L15) (`0001-course-storage-and-recovery.md:11–15`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/host/library/storage/course-list.ts`
- `packages/learn/src/host/library/storage/current-course-program.ts`
- `tests/integration/library/course-list-snapshot.test.ts`
- `tests/integration/agent-course-snapshot.test.ts`
- `packages/learn/src/host/index.ts (mechanical pending-reader argument wiring only, if needed)`

## Acceptance criteria

- [ ] One direct invariant owner covers membership, applicable plan version and repeated lesson/step IDs; reuse the current threshold arithmetic and avoid one shared traversal or diagnostic policy.
- [ ] The panel still returns the established first failure, and the Agent still gives a newer pointer precedence over earlier damage. Preserve canonical order, no partial invalid program, pending visibility and draft/unprepared handling.
- [ ] The two pending readers have named roles, not adjacent positional identities; prove mixed damaged/newer cases, membership and list versus addressed outcomes through the existing snapshot fixtures.
