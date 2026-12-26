# 05: Read course program and points

**What to build:** Read one explicitly named course, its current program and summary, and only the lessons and markers of the selected module, without exposing exercise or conversation contents.

**Blocked by:** 03 — Store course links, overrides and answers (classified links and status records).

**Status:** ready-for-agent

**Screens, state IDs, snapshots:** None. `draft`, `active` and `deleting` are record states; [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D3 and T1](../spec.md#d3-course-reads-and-shared-projection), lines 55–59, 92; [Task contract and merge handoff](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#contract), lines 109–126, 135–145; [Task 07 Data and Contract](../../dsh-learn-roadmap/issues/07-course-program.md#data), lines 93–121.
- [Course read contract](../../../docs/contracts/creation-course.md#learn_course_readcourse), lines 184–230; [course and conversation views](../../../docs/contracts/entities/course.md#agentcourseview), lines 1082–1146; [module, lesson and markers](../../../docs/contracts/entities/course.md#moduleview), lines 730–790; [unreadable rows](../../../docs/contracts/entities/persistence.md#что-видно-если-запись-не-читается), lines 89–108.
- Code inputs: `host/library/storage/course-record.ts:10–57`, `host/reading/storage/course-inventory.ts:27–74`, `host/reading/storage/read-authored-module.ts`, `host/authoring/storage/course-inventory.ts` and the public Reading/Authoring modules. Consume typed conversation facts through a port; native lookup belongs to 07.

## Expected changes and tests

- `host/reading/service/read-agent-course.ts`, `host/reading/storage/agent-course-snapshot.ts`, `host/reading/model/module-view.ts`, `host/reading/index.ts`; if 07 is already merged use its actual projection path rather than add `module-view.ts`. Reuse Task 05 summary facts where compatible without editing 04's selector. Accept 10's typed pending status at composition rather than import deletion logic.
- `tests/host/reading/read-agent-course.test.ts` uses a typed snapshot and conversation port; output/scope failures change `read-agent-course.ts` or `module-view.ts`. `tests/integration/agent-course-snapshot.test.ts` proves one normal plan/composition read over temporary storage; mismatched pointers/status change `agent-course-snapshot.ts`.
- Estimate: 24–32 KB of documents, 5–8 code inputs; 280–340 lines across about 6 files, less if 07's projection is already available.

## Acceptance criteria

- [ ] Return the canonical view from one `changeNumber`, with program, progress and points, supported empty/null placeholders, and no expanded lessons without a module ID. A valid unprepared module has no lessons; foreign/outdated module IDs get `entity-not-found`.
- [ ] Reuse the same `ModuleView` owner as 07 by merge order. Read only the current plan/composition, not step bodies, hidden data, attempts or chat messages. Use up to ten conversation views (main then additional, newest additional first), with total/offset and native availability facts.
- [ ] Readable, damaged, newer, missing and pending-deletion states remain distinct, including mixed unreadable data. Return `course-deleting` for an acknowledged pending deletion, not a view or an invented missing course. No write or event on read.

## Comments

Plan only; no implementation started.
