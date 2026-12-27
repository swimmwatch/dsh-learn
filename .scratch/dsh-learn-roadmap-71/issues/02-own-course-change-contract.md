# 02: Give confirmed course metadata changes one record contract

**What to build:** Make classified reads and guarded course-change writes agree on one existing contract, and make the update invocation readable without changing what the learner sees.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** resolved

**Finding IDs:** AU-1, AU-2.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot. Task 64 step 6 (rename/readback); `LIB-LIST` and `LIB-ABOUT` remain regression evidence only. Listed states are regression evidence only.

## Inputs

- Approved specification: [D1](../spec.md#L39-L44) (`spec.md:39–44`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [classification and inventory](../../../packages/learn/src/host/authoring/storage/course-inventory.ts#L14-L19) (`course-inventory.ts:14–19,67–97`).
- [writer contract](../../../packages/learn/src/host/authoring/storage/course-rename-records.ts#L6-L32) (`course-rename-records.ts:6–32`).
- [grouped update facts](../../../packages/learn/src/host/authoring/service/update-course.ts#L167-L194) (`update-course.ts:167–194,210–218`).
- [guarded write seam](../../../packages/learn/src/host/storage/record-writer.ts#L19-L24) (`record-writer.ts:19–24,47–66`).
- [pinned record assertions](../../../tests/host/authoring/course-change-record.test.ts#L36-L114) (`course-change-record.test.ts:36–114`).
- [confirmed write and reopen](../../../tests/integration/course-metadata-publication.test.ts#L120-L149) (`course-metadata-publication.test.ts:120–149,217–325`).
- [publication order and unknown result](../../../docs/adr/0001-course-storage-and-recovery.md#L3-L11) (`0001-course-storage-and-recovery.md:3–11`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/host/authoring/storage/course-inventory.ts`
- `packages/learn/src/host/authoring/storage/course-rename-records.ts`
- `packages/learn/src/host/authoring/service/update-course.ts`
- `tests/host/authoring/course-change-record.test.ts`
- `tests/integration/course-metadata-publication.test.ts`

## Acceptance criteria

- [ ] Classified read and guarded write reuse one owning change-record contract with byte-compatible owner/key/version/envelope/parser, case handling and classified outcomes.
- [ ] Name the grouped update facts without a new public interface or a change to exact update/rename results, acknowledgement, write order or refusal.
- [ ] Preserve independent literal record/error expectations and prove accepted/refused rows, ordered acknowledgement/reopen and occupied or interrupted numbering at the existing repository/workflow seams.

## Comments

- 2026-12-27 — Group 2 checked candidate `6dd7306136f962a9f744a6a531cd3967dc160ba5`. Shared the ordered course-change record contract without changing earlier visible authority. Independent wire, write-before-notify, interrupted update and confirmed reopen tests pass.
- 2026-12-27 — Standards and Spec verified at the group review and same-reviewer targeted recheck of `c7c07e394589affddf47e9fb642928281d63183d`. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,242 passed, 3 existing skips, 90 offline stand-helper tests passed. `check:package`, whitespace and commit-message checks passed. No live stand.
