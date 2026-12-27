# 10: Save a course's own onboarding answers

**What to build:** Save learner answers and overrides for the addressed course, correctly exclude or include shared facts, and read the results after a pause or from another chat without changing unrelated courses.

**Blocked by:** [09](09-maintain-shared-context.md).

**Status:** ready-for-agent

**Screens, design state IDs and boards:** None. Contract states: `draft`/`active` course profile, own/shared/excluded/cleared value; active preference publication is 11.

## Inputs

- [Spec D3 and D4](../spec.md#d3-learner-context-preferences-and-progress-through-the-dialogue), 62–75, 89–97; [Task Scope, Data and Contract](../../dsh-learn-roadmap/issues/14-onboarding-profile.md#scope), 32–33, 56–66, 108–118, 126–135, 157–161.
- [Learner fields and resolved view](../../../docs/contracts/entities/learner.md#learnerprofilerecord), 41–104, 203–233; [learner/facts operations](../../../docs/contracts/creation-course.md#ученик-и-диагностика), 634–668, 729–774; [input variants](../../../docs/contracts/tools.md#запись), 446–478; [ONB-13–31, 50, 54, 61–62](../../../docs/business-logic/onboarding-and-diagnostic.md#общий-контекст-и-профиль-ученика), 76–105, 117–132, 348–367.
- Code inputs: `host/authoring/storage/course-agent-records.ts:94–132`, `host/authoring/storage/course-update.ts:40–75,98–145`, `host/authoring/service/update-course.ts:175–233`, `host/storage/course-write-queue.ts:24–57`, plus 06's preference projection and 09's profile request/workflow composition.

## Expected changes and tests

- `host/authoring/service/course-learner-profile.ts`, `host/authoring/storage/course-learner-profile.ts`, `host/authoring/service/learner-context.ts` (mixed-request handoff only), `host/library/tools/profile-tool-requests.ts`, `host/index.ts`, and `host/authoring/model/learner-preferences.ts` only as needed at the established owner. Use the same typed facts operation for course fields, exclude/include and clear; validate the entire request before any write, then preserve its acknowledged parts. Reuse 06's projection for subsequent detail; do not add a competing default resolver or edit the `update` language/detail operation here.
- `tests/integration/course-onboarding-profile.test.ts`: one normal existing native store addressed save/readback; use the existing typed substitutions for profile insert/merge, limits, two chats, inter-record interruption, no-op/clear and per-course isolation. Wrong ownership, effective values or retry changes `course-learner-profile.ts`/`learner-preferences.ts`; failure before validation changes `profile-tool-requests.ts`. Estimate: 19–29 KB of documents, 8–9 code inputs; 260–340 lines across 6–7 files.

## Acceptance criteria

- [ ] Validate the entire mixed facts request before the first write, including `courseId` where required, duplicates/conflicts and bounded fields; unsupplied fields do not change. On a valid mixed request, write shared context before course profile, each acknowledged independently. After a fault read first and apply only missing work, not a fictitious rollback.
- [ ] Addressed `learner` returns course-specific goal, scope, motivation, experience, difficulties and time with known shared facts filtered by the course's exclusions. `exclude`/`include` never erase or recreate a shared fact; in a draft a named override wins, clearing it follows the applicable shared value. Separate language/detail changes still go through `update`.
- [ ] Course-only corrections, named overrides and excluded facts never alter other courses or unrelated shared data. Known dates and answered fields survive restart or a different chat; no copying entire history, guesses or timetable. A different valid fact edit from another chat survives; competing values follow the last valid write.
- [ ] Draft changes have no change-number increment or event. Equal values/no-op clears keep their dates. `missingForPlan` reflects saved goal/scope and language through 06's projection. A course profile remains course-owned; deleting it leaves shared context and practice choice in place.
