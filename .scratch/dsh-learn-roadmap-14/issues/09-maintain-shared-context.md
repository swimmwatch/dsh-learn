# 09: Maintain shared learner context

**What to build:** The learner can read dated shared facts and explicitly correct or erase them for the current DSH profile, without turning a private or course-only fact into a shared one.

**Blocked by:** [08](08-remember-practice-choice.md).

**Status:** ready-for-agent

**Screens, design state IDs and boards:** None. Contract scope: shared only; readable, absent, unreadable; `set` and `erase`. No panel projection.

## Inputs

- [Spec D3 and testing](../spec.md#d3-learner-context-preferences-and-progress-through-the-dialogue), 62–68, 93–98; [Task Business logic and Contract](../../dsh-learn-roadmap/issues/14-onboarding-profile.md#business-logic), 56–66, 104–119, 126–135, 182, 192, 194.
- [Learner read and facts](../../../docs/contracts/creation-course.md#ученик-и-диагностика), 83–93, 634–668, 729–774; [LearnerContextRecord, ContextFact and LearnerView](../../../docs/contracts/entities/learner.md#learnercontextrecord), 13–39, 203–215; [ONB-13–34, 54, 60](../../../docs/business-logic/onboarding-and-diagnostic.md#общий-контекст-и-профиль-ученика), 76–105; [facts wire inputs](../../../docs/contracts/tools.md#запись), 446–478.
- Code inputs: `host/library/storage/course-list.ts:248–274,369–417`, `host/library/service/list-agent-courses.ts:74–125`, `host/library/tools/register-course-tools.ts:114–168,227–266`, `host/index.ts:256–290` and 04/05/08's contracts. Preserve the existing `unreadableProfileRecords` and bounded answer shapes.

## Expected changes and tests

- `host/authoring/service/learner-context.ts`, `host/authoring/storage/learner-context-record.ts` (binding only), `host/library/tools/profile-tool-requests.ts`, `host/library/tools/register-course-tools.ts` or 08's narrow profile dispatch owner, `host/library/storage/course-list.ts`, `host/index.ts`. Add the shared branches to the existing profile tool family; leave course-scoped facts to 10/11. Use one validation owner for the eventual mixed facts request, not separate partial validators that can write before checking the other scope.
- `tests/integration/learner-context.test.ts`: one normal existing mounted workflow for `set`/readback, with existing fixture/substitutes for allowed keys, exact independent errors, prior values still used, damage and same-value repeats. A wrong write/report changes `learner-context.ts`; typed input failure changes `profile-tool-requests.ts`; warning/privacy failure changes the list snapshot or composition. Estimate: 18–27 KB of documents, 7–9 code inputs; 245–335 lines across about 6–7 files.

## Acceptance criteria

- [ ] Shared `learner` without a course returns dated known facts, no course profile/preferences or diagnostic answers. The contract has no fields for employer, biography, birth date, global level or inferred values; preserve only allowlisted learner facts. No learner bodies or preserved bytes are logged or shown to the panel.
- [ ] Validate all action shapes, key uniqueness and allowed bounds before the first write, including BCP 47 tags and at least one valid disjoint format list. Name invalid birth-date age and incompatible fields with the contract's typed issue reasons. Omitted values remain unknown; equal set is a no-op with the old date.
- [ ] A direct `erase` only removes the shared fact. Return `erasedStillUsedIn` for remaining values in existing readable saved course preferences, not guesses about later summaries or chat history. If absent, no error or write. No change number or panel event from a shared write.
- [ ] An unreadable singleton is named in existing profile warning/common failure forms without exposing its contents; use 05 for a proved valid replacement only. Same-profile facts survive course deletion and do not cross DSH profiles.
