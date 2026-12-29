# 03: Start a durable diagnostic once

**What to build:** When the learner reaches the first question, an eligible course gets one acknowledged diagnostic record. An open record is returned unchanged on a repeated start; uncertain writes do not permit silent replacement or a second diagnostic. Deliver the service/store slice, with native exposure in 07.

**Blocked by:** 01 (canonical diagnostic view and eligible prior-observation selection).

**Status:** ready-for-agent

**Screens and states:** No screen, component, board or asset. `draft` plus `not-started` → `required`/`in-progress`; `required`/`finished` in a `draft` can start `optional`/`in-progress`; `active` may start `optional`. An unacknowledged or unreadable record is not a new start.

**Plan:** ~18 KB of documents; up to 10 existing code/test inputs; ~270–320 changed lines in about 6 files, plus localized exports or the existing snapshot handoff if required.

## Inputs

- [Spec D2, D7–D8](../spec.md#L49-L63), [start contract](../../../docs/contracts/creation-course.md#L945-L984), [DTO and input shape](../../../docs/contracts/tools.md#L497-L533), [record invariants](../../../docs/contracts/entities/learner.md#L106-L136), [native scope](../../../docs/ARCHITECTURE.md#L184-L188), [storage ADR](../../../docs/adr/0001-course-storage-and-recovery.md#L5-L19).
- [Diagnostic v1 parser and private contract](../../../packages/learn/src/host/library/storage/diagnostic-record.ts#L35-L124), [generation history](../../../packages/learn/src/host/storage/generation-history.ts#L58-L65), [guarded writer observation and ownership](../../../packages/learn/src/host/storage/record-writer.ts#L18-L111), [native write/read guard](../../../packages/learn/src/host/storage/record-writer.ts#L211-L297), [existing course write queue](../../../packages/learn/src/host/storage/course-write-queue.ts#L26-L52), [learner profile storage precedent](../../../packages/learn/src/host/authoring/storage/course-learner-profile.ts#L16-L75), [material read snapshot](../../../packages/learn/src/host/materials/storage/material-list-snapshot.ts#L152-L178), and [temporary native store fixture](../../../tests/integration/fixtures/native-store.ts#L8-L49). Reuse 01's approved read and projection.

## Expected changes

- Authoring start and narrow typed repository over the existing course write queue: `packages/learn/src/host/authoring/service/start-diagnostic.ts` and `packages/learn/src/host/authoring/storage/diagnostic-writes.ts` (planned), exposed at [the Authoring boundary](../../../packages/learn/src/host/authoring/index.ts). Reuse the classified goal and learner-material read; no new material or knowledge-base state.
- Expose the existing diagnostic record contract as needed via [its owner](../../../packages/learn/src/host/library/storage/diagnostic-record.ts#L96-L124) and [its public boundary](../../../packages/learn/src/host/library/index.ts#L33-L50) if crossed. 03 alone adds diagnostic slot/owning-course acknowledgement to [the existing guarded writer](../../../packages/learn/src/host/storage/record-writer.ts#L18-L111). Bind the narrow confirmation check at the existing diagnostic reader or 01's storage snapshot handoff, for current records and prior observations as well as readiness and cleanup. Do not edit the history projection, native slot of 04, or recovery policy for other rows. No new persistence generation, lock, queue or reader.
- `tests/integration/diagnostic-start.test.ts` (planned focused file) uses [the existing native-store fixture](../../../tests/integration/fixtures/native-store.ts#L8-L49) and the existing write outcome seam. No native tool registration, continuation or course projection files here.

## Acceptance Criteria

- [ ] With a saved goal and learner material read at least in part, valid premises and questions, and eligible `usedObservations` (possibly empty), a draft starts `required` with the first question and `startedAt`. Search/KB, full plan readiness or an extra provider approval is not needed. No phantom record before the initial question.
- [ ] Missing goal or learner material yields `precondition-failed` with `goal-missing` / `learner-material-missing` as applicable and no write. Reject invalid premise/question relations and unproved history without a partial record.
- [ ] A repeated or competing start of the same kind returns the open record unchanged. Reject a second `required` after completion and premature `optional` in a draft with `invalid-input`, `request.diagnosticKind`, `unknown-value`; a valid `optional` never blocks the plan.
- [ ] Use the authoritative, generation-fenced course write scope and one deciding row. Pending or unknown outcome cannot confirm the start, admit a repeat or prove absence; these rows cannot serve as confirmed current or prior evidence. Expose confirmed state after authoritative reopen. Preserve other rows and leave `changeNumber` and panel events unchanged.

## Focused check

The start service/diagnostic writer are the failure owners. Use the existing temporary-store integration seam for one authorized start and typed substitutes only for distinct failure/competing-start outcomes. Assert one row, unchanged time and question set on replay, exact precondition/error details and no effects on failure. Exercise lost acknowledgement via the existing store boundary and 01's read port, not by repeating the native tool path or testing SQLite.
