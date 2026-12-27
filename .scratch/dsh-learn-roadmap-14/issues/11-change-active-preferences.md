# 11: Change active course preferences separately

**What to build:** A learner can correct applicable preferences for an active course without causing it to follow future shared changes or altering any already prepared work or history.

**Blocked by:** [10](10-save-course-onboarding-answers.md).

**Status:** ready-for-agent

**Screens, design state IDs and boards:** None. Contract states: active stored preference, an acknowledged new `changeNumber`, unchanged or unconfirmed outcome.

## Inputs

- [Spec D3–D4 and testing](../spec.md#d3-learner-context-preferences-and-progress-through-the-dialogue), 62–75, 93–97; [Task Learner contract and events](../../dsh-learn-roadmap/issues/14-onboarding-profile.md#contract), 127–135, 143–145, 180–186.
- [Course update](../../../docs/contracts/creation-course.md#learn_course_writeupdate), 417–455; [active learner reads and preference writes](../../../docs/contracts/creation-course.md#ученик-и-диагностика), 646–656, 745–772; [CourseChangeRecord](../../../docs/contracts/entities/changes.md#coursechangerecord), 190–236; [persistence](../../../docs/contracts/entities/persistence.md#курс-и-план), 148–165, 279–302; [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#публикация-и-восстановление), 5–15.
- Code inputs: `host/authoring/service/update-course.ts:95–110,175–233`, `host/authoring/storage/course-update.ts:78–145`, `host/authoring/storage/course-change-record.ts:18–68`, `host/library/storage/course-fields.ts:19–30`, `host/library/events/index.ts:54–68`, `host/index.ts:262–289`, and 06/10's typed learner and preference owners.

## Expected changes and tests

- `host/authoring/service/course-learner-profile.ts`, `host/authoring/storage/course-learner-profile.ts`, `host/authoring/service/update-course.ts` as needed, `host/authoring/storage/course-update.ts` for existing deciding publication reuse, `host/index.ts`. Reuse the current `CoursePreferences` and `infoChanges.preferences` shapes, numbered recovery and `courseUpdated` notification. Wire the real shared detail read for existing `update`; no extra generation or events transport expected. Do not fork the course update workflow.
- `tests/integration/course-active-learner-preferences.test.ts` extends the existing composed service/store seam with one normal numbered write/read/event case, then typed substitutes for no-op, blocked publication, uncertain write and invalidation failure. Fix `course-learner-profile.ts`/`update-course.ts` for resolution and `course-update.ts` or `host/index.ts` for wrong acknowledgement or event behavior. Estimate: 14–23 KB of documents, 8 code inputs; 205–295 lines across about 6 files.

## Acceptance criteria

- [ ] Active `learner` resolves stored course preferences, with no `ownPreferences` or automatic change when shared defaults later change. Explicit changes affect only the addressed course: format limits, example context and reading languages use `facts`; language/detail use `update`.
- [ ] Clearing an active override takes the applicable shared value once where permitted. Reject clearing active explanation language as `dsh-learn/invalid-input` with `required`. Clearing draft language/detail follows the shared value live; a draft write has no course invalidation or new change number.
- [ ] Validate, read current state and repeat-check before writing `course_changes` and then deciding `courses.preferences`/`changeNumber`. An acknowledged effective preference change increments once; identical values do nothing. Unknown publication needs authoritative read before another attempt.
- [ ] Emit the existing `course` invalidation after confirmation and scope release only for a changed active preference; event/readback failure does not roll back confirmation. No ready lesson, material, criterion, attempt, result or another course is rewritten.
