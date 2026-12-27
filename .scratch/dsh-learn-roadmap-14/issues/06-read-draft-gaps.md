# 06: Read what a draft still needs

**What to build:** In the existing chat course read, show which foundational answers are still missing so a learner can resume instead of starting again.

**Blocked by:** [03](03-explain-panel-availability.md) (Host composition handoff), [04](04-open-learner-record-generation.md).

**Status:** ready-for-agent

**Screens, design state IDs and boards:** None. Contract states: `draft`, `active`, `missingForPlan` with `goal` and/or `explanation-language`; no onboarding-state field.

## Inputs

- [Spec D3 and trace](../spec.md#d3-learner-context-preferences-and-progress-through-the-dialogue), 62–68, 83–91; [Task used operations and decision](../../dsh-learn-roadmap/issues/14-onboarding-profile.md#contract), 139–145, 192.
- [Course detail contract](../../../docs/contracts/creation-course.md#learn_course_readcourse), 184–224; [learner preferences](../../../docs/contracts/entities/learner.md#ownpreferences), 73–92, 203–233; [draft need literals](../../../docs/contracts/entities/common.md#draftneed), 293–306; [ONB-34 and ONB-61](../../../docs/business-logic/onboarding-and-diagnostic.md#общий-контекст-и-профиль-ученика), 97–105.
- Code inputs: `host/reading/service/read-agent-course.ts:17–69,140–189`, `host/reading/storage/agent-course-snapshot.ts:205–241`, `host/authoring/storage/course-agent-records.ts:94–132`, `host/index.ts:256–275`, and 04's classified shared context reader.

## Expected changes and tests

- `host/reading/service/read-agent-course.ts`, `host/reading/storage/agent-course-snapshot.ts`, `host/authoring/model/learner-preferences.ts` (one narrow effective-preference rule used again by 10/11), `host/index.ts` for typed same-snapshot inputs only. No raw Authoring storage dependency from Reading; compose narrow typed ports through existing boundaries.
- `tests/integration/agent-course-snapshot.test.ts` and `tests/host/reading/read-agent-course.test.ts`: extend the existing normal addressed read and use snapshot/typed substitutes for alternate draft, active, missing and unreadable states. No new native list or SQLite test. A wrong marker changes `read-agent-course.ts`, an inconsistent snapshot changes `agent-course-snapshot.ts`, and a wrong value source changes `learner-preferences.ts`. Estimate: 10–17 KB of documents, 5–6 code inputs; 170–255 lines across 5–6 files.

## Acceptance criteria

- [ ] Add `goal` when goal or scope is absent and `explanation-language` when there is no applicable explanation language. Preserve contract order; an active course has no draft markers. Reading writes nothing.
- [ ] Consider the draft's own language first, then a readable applicable non-excluded shared value. Unknown or unreadable stays unknown; never guess a language from workspace, panel or technical data. Keep existing failure and privacy behavior, including no learner fact bodies in course detail.
- [ ] Create/update/ordinary detail can share the same projection. Keep draft `preferences`/`rules` null and omit later material/search/diagnostic/proposal indicators; no new state or screen.
