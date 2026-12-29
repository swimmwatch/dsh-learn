# 01: Read the diagnostic and bounded prior observations

**What to build:** An addressed course has a side-effect-free diagnostic history that can resume the first unanswered question and show only eligible, dated observations from other courses in its profile. Deliver the course read/service and confirmed storage slice; ticket 04 puts this result on the native chat tool.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Screens and states:** No screen, component, board or asset. Course states `draft`/`active`, diagnostic states `not-started` (no new record), `in-progress`, `finished`, and classified unreadable. Keep `required` distinct from `optional`.

**Plan:** ~15 KB of documents; 6 existing code/test inputs; ~240–290 changed lines in 4–5 files.

## Inputs

- [Spec D6/D8 and history checks](../spec.md#L59-L74); [Task history/data and precedence](../../dsh-learn-roadmap/issues/15-start-diagnostic.md#L215-L241) and [prior evidence decision](../../dsh-learn-roadmap/issues/15-start-diagnostic.md#L280-L285).
- [Read contract](../../../docs/contracts/creation-course.md#L852-L876), [record and observation](../../../docs/contracts/entities/learner.md#L106-L148), [view and history](../../../docs/contracts/entities/learner.md#L235-L264), [DIAG-19–24](../../../docs/business-logic/onboarding-and-diagnostic.md#L173-L180).
- [Canonical parser and binder](../../../packages/learn/src/host/library/storage/diagnostic-record.ts#L35-L124), [course authority reader](../../../packages/learn/src/host/library/storage/course-record.ts#L84-L104), [classified owner snapshot](../../../packages/learn/src/host/storage/record-reader.ts#L32-L73), [public Library seam](../../../packages/learn/src/host/library/index.ts#L33-L50), [projection fixture](../../../tests/integration/library/diagnostic-projection.test.ts#L54-L123), [native temporary store](../../../tests/integration/fixtures/native-store.ts#L8-L49).

## Expected changes

- Library owns the projected diagnostic view, course-scoped history rule and storage capture: `packages/learn/src/host/library/service/read-diagnostic-history.ts` and `packages/learn/src/host/library/storage/diagnostic-history-snapshot.ts` (planned new owners). Export only the used read/projection and eligible-observation selection at [the Library boundary](../../../packages/learn/src/host/library/index.ts#L33-L50); reuse the existing record format. No writer, registration, pending-write tracker or independent practice store here.
- Extend [the existing diagnostic projection integration test](../../../tests/integration/library/diagnostic-projection.test.ts#L54-L123) with separate history cases. Use its temporary store and controlled inventory; preserve recipient coverage. If a distinct history test file better fits, use the same fixture seam, not a second framework.

## Acceptance Criteria

- [ ] An authorized addressed course reads diagnostics newest first and questions verbatim in saved order; withdrawn questions do not appear. `unansweredQuestionIds` and `blocksPlan` follow the record; `optional` never blocks. The read writes nothing.
- [ ] Prior history contains dated answered questions from `finished` diagnostics and confirmed graded results **if already supplied by an authoritative source**. Only other non-deleted courses in the same profile qualify; no raw chat, inferred grades or credit. Do not change practice or install a provider for it.
- [ ] Return the newest 100 observations and `totalPastObservations` before the cap, with course context and deterministic order on ties. The selection used by 03 matches the eligible values available to this read; no relevance filter in storage.
- [ ] Missing/deleting courses and unreadable records retain the existing classified outcomes rather than being presented as empty or finished. Deleting a past course suppresses it from new candidates without removing saved `usedObservations` elsewhere.

## Focused check

The history service/storage owner changes if the tests fail. Run the existing node integration projection seam with independently expected ordering, count and values for >100, deleted/foreign/course exclusions, not-finished source, and unreadable history. No restart, native wire/continuation or skill assertions here; those have separate witnesses in 04/05/07.
