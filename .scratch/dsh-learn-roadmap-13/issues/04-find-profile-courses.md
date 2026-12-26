# 04: Find courses in the current profile

**What to build:** Let the agent find and finish paging personal course instances, including drafts, without reading another profile, guessing a match or treating a damaged row as absent.

**Blocked by:** 03 — Store course links, overrides and answers (classified profile records).

**Status:** ready-for-agent

**Screens, state IDs, snapshots:** None. This is the agent's list, not the panel library; [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D3 and T1](../spec.md#d3-course-reads-and-shared-projection), lines 55–59, 92; [Task list and acceptance](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#contract), lines 107–119, 143–145.
- [Agent list contract](../../../docs/contracts/creation-course.md#learn_course_readlist), lines 104–134; [agent course page](../../../docs/contracts/entities/course.md#agentcoursepage), lines 1054–1079; [unreadable records](../../../docs/contracts/entities/persistence.md#что-видно-если-запись-не-читается), lines 89–108; [existing library owner](../../../docs/ARCHITECTURE.md#worked-example-listcourses), lines 105–123.
- Code inputs: `host/library/storage/course-list.ts:54–85,102–171`, `host/library/storage/course-record.ts:24–69`, `host/library/model.ts`, `host/library/service.ts`, and `packages/learn/src/shared/course-search.ts` for compatible literal search reuse. Use 03's classified rows, not their raw values.

## Expected changes and tests

- `host/library/service/list-agent-courses.ts`, `host/library/storage/course-list.ts` and `host/library/index.ts` own the agent selector and existing snapshot boundary. Use Task 05 facts only where semantics match and allow the pending-deletion fact from 10 to suppress an owned damaged course without mapping the rest to absent. No edit to 05's reading projection or Host root.
- `tests/host/library/list-agent-courses.test.ts`: typed facts for sort/search/draft/page and unreadable cases; failures change `list-agent-courses.ts`. Extend `tests/integration/library/course-list-snapshot.test.ts` for one ordinary stored snapshot; classification or panel drift changes `course-list.ts`.
- Estimate: 16–22 KB of documents, 5–7 code inputs; 250–320 lines across about 5 files.

## Acceptance criteria

- [ ] Agent `list` includes `draft`/`active` by default, optionally filters one state, excludes pending deletion from items and total, and returns draft metrics `null`. Panel selection, RPC defaults and active-only library scope do not change.
- [ ] Trimmed case-insensitive title substring, activity/creation and locale-title ordering, final `courseId` tie-break, offset/limit defaults and end-of-list behavior match the agent contract. A shortened page retains truthful continuation and no absence conclusion while `hasMore` is true.
- [ ] Damaged and newer rows, including a mixed fixture, appear outside items/total with safe reasons; report unreadable profile entries separately. Store failure stays an error, not an empty result. Reads never mutate records or publish an event.

## Comments

Plan only; no implementation started.
