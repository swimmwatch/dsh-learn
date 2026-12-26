# 10: Decide a course deletion once

**What to build:** Ask only after proof, accept only the answer to that exact showing, and make one durable deletion decision under the existing native write scope. A stale answer or uncertain write must not become cleanup permission.

**Blocked by:** 08 — Interpret the native question answer; 09 — Prove deletion scope before asking.

**Status:** ready-for-agent

**Screens, state IDs, snapshots:** None. Native pending-answer and durable `deleting` outcomes only; [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D5–D6 and T4/T5](../spec.md#d5-deletion-admission-exact-answer-and-recheck), lines 68–80, 95–96; [Task deletion data and acceptance](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#data), lines 94–103, 113, 127–129, 147–148, 183–186.
- [Native question/recheck](../../../docs/contracts/conventions.md#вопрос-dsh), lines 516–546; [races](../../../docs/contracts/conventions.md#одновременные-изменения), lines 443–464; [decision and repeat](../../../docs/contracts/creation-course.md#learn_discardcourse), lines 3983–4025; [confirmation records](../../../docs/contracts/entities/changes.md#confirmationrecord), lines 123–188; [damaged exception and order](../../../docs/contracts/entities/persistence.md#запись-поверх-нечитаемой), lines 103–108, 229–240; [ADR deletion decision](../../../docs/adr/0001-course-storage-and-recovery.md#решение-об-удалении-курса), lines 13–17.
- Code inputs: `host/storage/course-write-queue.ts:15–34`, `host/storage/record-writer.ts:33–67`, `host/storage/store-write-errors.ts`, `host/library/storage/course-record.ts:24–39`, and the approved 03, 08 and 09 boundaries.

## Expected changes and tests

- `host/authoring/service/decide-course-deletion.ts` and `host/authoring/storage/course-deletion-decision.ts` own typed decision dispatch, acknowledged authority and pending lookup. Reuse 03's record definitions and 09's proof; do not make a parallel mutation framework or alter existing general write semantics.
- `tests/host/authoring/decide-course-deletion.test.ts` uses typed substitutes to block the native answer, allow another write, and then compare all recheck outcomes. A lock, stale-scope or dispatch failure changes `decide-course-deletion.ts`. `tests/integration/course-deletion-decision.test.ts` covers normal and damaged stored authority plus injected acknowledgement/cancellation boundaries through the existing temporary-store seam; authority failure changes `course-deletion-decision.ts`. Do not repeat 08's native error matrix.
- Estimate: 29–37 KB of documents, 6–8 code inputs; 285–340 lines across about 4–5 files. No archive or unlink in the deciding write.

## Acceptance criteria

- [ ] Intake takes only course identity. Get proof before the native question, wait without holding the course queue, then reacquire it and recheck same course/caller/question, one application, generation, complete scope, ownership, relevant consequences and selected targets. Invalid or unavailable consent never authorizes mutation; an explicit refusal may be recorded without changing the course.
- [ ] A changed normal `changeNumber` yields `course-changed`; changed relevant circumstances need a fresh preview, not acceptance of an old option. New attempts/marks alone do not invalidate full deletion. A concurrent committed course deletion wins once; losing and later calls report pending or absent per contract.
- [ ] Normal approval saves `confirmations` then `courses.state: deleting` last; the first row is not ordinary cleanup authority. A separately disclosed, approved damaged case writes the distinct `confirmations` authority with rechecked durable evidence, never a fake `changeNumber` or replacement of the damaged row. Expose both through one typed pending query for later reads/writes; no cleanup without confirmation of the correct durable write.
- [ ] A proved failed write and an unknown outcome stay distinct. For `ABORTED` or `storage-unavailable`, direct the caller to reread; do not replay, roll back a separately acknowledged row, run effects, or report success on doubt. Persist no decision on stale or unknown proof.

## Comments

Plan only; no implementation started.
