# 25: Pass a course by its score threshold

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 06, 16, 24

**Issue:** #39

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.4 (lines 378–389), §10 (lines 405–421); PRD §11 scenarios 9 (line 434), 17 (line 442); [threshold and passing](../../../docs/business-logic/attempts-scores-progress.md#порог-и-формальное-прохождение): PASS; [points](../../../docs/business-logic/attempts-scores-progress.md#баллы): SCORE-14, SCORE-15, SCORE-18; [change of the rules](../../../docs/business-logic/attempts-scores-progress.md#изменение-правил-во-время-обучения): RULE-01–RULE-08; [library](../../../docs/business-logic/library-and-navigation.md#12-правила): LIB-15, LIB-47–LIB-49, LIB-51–LIB-54, ABOUT-08–ABOUT-11, ABOUT-15; PLAN-11, PLAN-12, ADAPT-14; contracts [`learn_rules_propose`](../../../docs/contracts/exercises.md#learn_rules_propose), [CourseMetrics](../../../docs/contracts/entities/common.md#coursemetrics); [screens](../screens.md#requirements-with-an-interface-and-no-screen)

**Designs:** C-13: progress, points and the pass mark; there is no full screen.

**Owns:** PRD §9.4; scenarios 9, 17; rules PASS

**Shares:** PRD §10; screens C-13; rules RULE, SCORE, LIB, ABOUT

**Tickets:** about 3–4.

## Context

A course has a threshold since its plan was approved ([Task 16](16-plan-from-sources.md)). The library and the page «О курсе» already have places for the points, the threshold and the result (Tasks [05](05-course-library.md) and [06](06-course-about.md)), but were built for courses without attempts. Exercises now give points, and the rules of a course can be changed by a confirmed proposal ([Task 24](24-attempts-limits.md)). What is missing is the proof of passing on real results, its place in the step, a threshold that cannot be reached yet, and a way to change the threshold.

## Goal

A course becomes formally passed when its points reach the threshold and moves to «Завершены», also with unfinished material. The learner changes the threshold through the chat, seeing its effect on the result before the confirmation.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Calculation.** The shared function of the metrics is proved on the counted results of all exercises: the points of the course, the maximum of the prepared modules, `passed` and `thresholdReachable`. Every operation that returns metrics uses it.
- **Display.** The library and «О курсе» show points, threshold, result and material progress as separate things; the step shows the points of the course and the threshold in one line under a result. The panel never changes the threshold and has no field or button for it.
- **Change.** The field `passThreshold` of `learn_rules_propose`, its conditions and its consequences. The proposal, the question with buttons and the write are those of Task 24.
- The threshold of a first plan needs no opening, unlike the limit and the last result: every plan has one, and it is shown from the start. The shared function of [Task 05](05-course-library.md) marks passing as soon as [Task 21](21-choice-exercises.md) adds points to it. This Task proves the calculation in every case, shows what is still missing (PASS-13, PASS-14) and lets the learner change the threshold.
- The first threshold is proposed with the plan, and a plan without practice worth a positive score is refused there (PLAN-11, Task 16). A new threshold together with a new plan belongs to [Task 19](19-plan-changes.md).
- No board shows a passed course with unfinished material or the result beside the threshold. The texts «Формально пройден» and «Порог пока не достигнут» and the line in the step come from the cards of the sheet C-13; the texts and places without a board follow PASS-13 and PASS-14.
- The layout follows the width of the panel; only the palette differs from the sheets. No open question of the owner concerns this Task.
- **Instruction of the agent.** This Task writes the change of the threshold into the bundled skill for planning of [Task 16](16-plan-from-sources.md) and tries it on the stand in a new chat.

## Business logic

**Actors.** The learner solves exercises and decides about the threshold. The server calculates. The agent proposes a threshold with its reason on request, and cannot declare a course passed.

| Rules | What this Task does |
| --- | --- |
| PASS-01, PASS-07 | The threshold is a number of points of the course: an integer from 1 to the maximum of the course |
| PASS-02, PASS-03, PLAN-12 | The agent proposes, the learner decides. The proposal considers the amount of theory and practice and says why. There is no general default such as 80% or 100% |
| PASS-04 | Passed when the points reach the threshold; equal points pass |
| PASS-05, LIB-16, LIB-17, ABOUT-15 | Passing needs no finished material. Points, result and progress stand apart, and passing never shows as 100% |
| PASS-12, LIB-15, LIB-51 | A passed course is in «Завершены» at any progress, every other one in «Прохожу». The section is calculated, never set by hand |
| PASS-06, LIB-52 | Passing is lost when the points fall below the threshold: after a last attempt, a changed rule, a changed threshold or a new version of an exercise. The course returns to «Прохожу»; points, progress and history follow their own rules |
| LIB-47, LIB-48, LIB-53 | A passed course shows «Формально пройден», its real progress and, while material is left, «Продолжить» |
| LIB-49, LIB-54 | All material finished and too few points: the course stays in «Прохожу» and shows «Порог пока не достигнут» with the threshold in points |
| PASS-08, PASS-13 | A threshold above the maximum of the prepared modules is allowed. Beside it «О курсе» then says «Прохождение пока недостижимо: в подготовленных модулях 40 баллов, порог 60» with the numbers of the course, in place of «Порог пока не достигнут», until enough modules are prepared. The library has no such line |
| PASS-14 | Under the result of a submission the step shows «Баллы курса: 18 из 30 · порог 18 достигнут» or «· порог 18 пока не достигнут» |
| PASS-09, PASS-11, ADAPT-14 | A new maximum of the course never moves the threshold by itself. If the maximum falls below it, the change of the plan needs a new threshold in the same proposal |
| PASS-10 | No certificate, final exam or rank |
| SCORE-14, SCORE-15 | The points of a course are the sum of the counted points of the exercises in force. Its maximum is the sum of the agreed maximums of all modules, prepared or not |
| SCORE-11, SCORE-18 | Exercises with a maximum of 0 change neither the points nor the result. A course has at least one with a positive maximum |
| RULE-01–RULE-04 | The threshold is changed during the study only through the agent, after the consequences are shown and the learner agrees |
| RULE-06, RULE-07, RULE-08 | No exercise is created again and no attempt changes. Shown are the points, the threshold and the passing before and after; the steps do not change. New attempts during the question make the server count again and ask again only when the change between «before» and «after» differs |
| ABOUT-08, ABOUT-09, ABOUT-11 | «О курсе» shows the threshold as points of the maximum, without an edit |

Proposals in this section, not confirmed by the owner: COURSE-102, ADAPT-14, SCORE-14, PASS-07, PASS-08, PASS-13, PASS-14, PASS-09, PASS-11, RULE-07, RULE-08, LIB-51, LIB-48, LIB-54, ABOUT-15.

Who builds the rest: PASS-09 and PASS-11 are enforced by `learn_plan_propose:change` and `learn_content_propose:remove-module` of [Task 19](19-plan-changes.md); this Task supplies the calculation they show. PASS-02 and PASS-07 for the first plan are in [Task 16](16-plan-from-sources.md). The counted result itself, best or last, is SCORE in [Task 26](26-best-or-last.md); until then the best one counts.

**States of passing.** Derived, never stored.

| State | Event | New state |
| --- | --- | --- |
| Not passed | The points reach the threshold, or the threshold is lowered to the points | Formally passed |
| Formally passed | The points fall below the threshold, or the threshold is raised above them | Not passed |
| Any | A step is completed or loses completion without a change of points | Unchanged |
| Any | The maximum of the prepared modules grows by a new module | Unchanged; the threshold may become reachable |

**Examples that must hold.** Points 16, threshold 18: not passed. Threshold 15 after the confirmation: passed, points and progress the same. Points 18, threshold 18: passed. Module maximums 10, 12 and 8, threshold 18, only the first one prepared: not reachable yet; after the second one 22 are available and it is. Points 10 of threshold 10 and a solved exercise with a maximum of 0: progress grows, points and passing stay.

**Edge cases.** The points reach the threshold while the library is open: the course moves to the other section after the event, without an action. The learner is in the last page of «Прохожу» when its only course leaves: the list follows the rule for a page behind the end of Task 05. The course is passed and a new module is prepared: it stays passed. The record of a submission cannot be read: it brings no points and the step says so (COURSE-102). An attempt arrives while the question about the threshold is open and makes the course pass under the old threshold too: the change shown is no longer true, so the question comes again. Lowering the threshold to 1 is allowed; the learner decides.

**Different from Stepik.** There a threshold belongs to a certificate; here it gives a formal mark and no certificate (PRD line 382). A passed course can lose the mark when the learner chose the last result or raised the threshold (PRD lines 386 and 403).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [CourseRules](../../../docs/contracts/entities/common.md#courserules) | `passThreshold` | Stored in `courses`, changed only by a confirmation |
| [CourseMetrics](../../../docs/contracts/entities/common.md#coursemetrics) | `score`: sum of `effective.points` of the exercises in force; `maxScore`: sum over the plan; `preparedMaxScore`; `passed`: `score >= passThreshold`; `thresholdReachable`: `passThreshold <= preparedMaxScore` | Derived from plan, compositions, attempts and rules (PROG-14); only the threshold is stored |
| [EffectiveResult](../../../docs/contracts/entities/practice.md#effectiveresult) | `points` of the version in force, 0 without attempts | Derived |
| [Consequences](../../../docs/contracts/entities/common.md#consequences) | `before` and `after` with both thresholds and `passed`; `steps` and `modules` empty; `unchanged: false` when the result or `thresholdReachable` changes | Derived; kept with the proposal as shown |
| [CourseChangeRecord](../../../docs/contracts/entities/changes.md#coursechangerecord) | `rulesBefore`, `rulesAfter` | Stored by the confirmation of Task 24 |

No new table and no stored flag «passed»: after a restart the result is calculated again from the same records.

## Contract

This Task owns no operation: it adds a field, conditions and values to operations of other Tasks.

**`learn_rules_propose`, the field `passThreshold`.** Integer from 1 to the maximum of the course, optional, default the threshold in force. At least one of `passThreshold`, `attemptLimit` and, after Task 26, `countingRule` is required; several may change in one proposal with one answer. [Full description](../../../docs/contracts/exercises.md#learn_rules_propose).

| Refusal | When | What the agent does |
| --- | --- | --- |
| `dsh-learn/invalid-input` | No field is given, or the number is not an integer | Corrects the call |
| `dsh-learn/precondition-failed` with `threshold-invalid` | Below 1 or above the maximum of the course; `detail` names the range | Proposes a threshold in the range |
| `dsh-learn/precondition-failed` with `rules-invalid` | All given values are already in force | Says so, asks nothing |
| `dsh-learn/precondition-failed` with `plan-not-approved` | The course is a draft; its rules belong to the plan | Changes the plan proposal |

A threshold above the prepared modules is not refused: the answer has `thresholdReachable: false`.

**Lists:** the filter `section` of `listCourses` uses `passed`: `completed` when it is `true`, otherwise `in-progress`. No other filter, sort or paging changes.

**Events.** After a confirmed threshold only `course`; after a result that changes points or completion `progress`. On both the panel reads `getCourse` and `listCourses` again, so the section and the mark follow (LIB-52).

**Used and extended operations.**

- `listCourses` (Task 05), `getCourse` (Task 06), `getProgram` (Task 07), `learn_course_read:course` (Task 13): the same fields, now with points and results of real attempts.
- [`submitAnswer`](../../../docs/contracts/exercises.md#submitanswer), `resolveSubmission` (Task 21): `metrics` of a graded submission gives the line of PASS-14.
- [`learn_proposal_confirm`](../../../docs/contracts/creation-course.md#learn_proposal_confirm) (Task 16), the part `rules` (Task 24): the question names both thresholds, the points and the result before and after. The outcomes and the repeat do not change.
- `learn_plan_propose:first` (Task 16) sets the first threshold. `learn_plan_propose:change` and `learn_content_propose:remove-module` (Task 19) show the passing by this calculation.

## Dependencies

- Blocking: [Limit and count attempts](24-attempts-limits.md) supplies `learn_rules_propose`, the part `rules` of the confirmation and the record of a changed rule.
- Blocking: [Build a personal plan from the learner's sources](16-plan-from-sources.md) supplies the first threshold, the module maximums and the refusal of a plan without practice worth a positive score.
- Blocking: [Open a course's About page](06-course-about.md) supplies the page with the threshold and the place of the result.
- Inherited: [See the course library in the panel](05-course-library.md) supplies the sections, the mark and the shared function of the metrics; [Answer single and multiple choice exercises](21-choice-exercises.md) the results.
- Consumed by [Count the best or the last result and continue](26-best-or-last.md), which changes the counted result under the same calculation, and by [Change the plan and adapt the course](19-plan-changes.md).

## Acceptance Criteria

- [ ] An answer that brings the points exactly to the threshold makes the course formally passed below 100% of the material. It moves to «Завершены», shows «Формально пройден», its real progress and «Продолжить». The step names points and threshold at once under the result (scenario 17, PASS-04, PASS-05, PASS-12, PASS-14, LIB-53).
- [ ] With all material finished and too few points the course stays in «Прохожу» with «Порог пока не достигнут» and the threshold. A threshold above the prepared modules is shown on «О курсе» as not reachable yet with both numbers, until enough modules are ready; the agent says it before the confirmation (LIB-49, LIB-54, PASS-08, PASS-13).
- [ ] The agent shows the points, both thresholds and the result before and after; only the button of the DSH question applies the change. Passing appears or disappears at once in the library and on «О курсе»; attempts, points, progress and exercises stay the same (scenario 9, PASS-06, RULE-03–RULE-06).
- [ ] A threshold of 0, one above the maximum of the course, a fraction and the value in force are refused with a reason and leave the rules. After a refusal, a closed question and a restart the old threshold is in force (PASS-07, RULE-04).
- [ ] Mark, threshold and progress are readable at every width of the panel and to a screen reader as three separate facts, not by colour alone, with at least 3:1 contrast of borders and scales in base Light and Dark and in `dsh-claude-style` Light and Dark (LIB-16, LIB-17, NAV-46).

## Testing

- Table-driven tests of the calculation: the examples above, points one below, at and above the threshold, unprepared modules, exercises with a maximum of 0, an earlier version of an exercise with points, a course without attempts.
- Service tests on a temporary store: a proposal of a threshold alone and with a limit; each refusal; a new attempt that changes the passing during the question; a repeated confirmation; the same metrics from every operation that returns them, before and after a restart.
- Plan tests: a first plan with a threshold of 1, one equal to the maximum and one above the first module is accepted, and its course passes exactly at that number of points.
- List tests: a course that changes its section between two pages.
- Component tests through `apply(ctx)`: the four combinations of passed or not and finished or not, in the library and on «О курсе»; the unreachable threshold; the line in the step.
- On the disposable stand with a real model: pass a course with unfinished material, raise the threshold in the chat, refuse once and agree once. Run `pnpm run check`.

## Out of Scope

The choice of the best or the last result and its warning belong to [Count the best or the last result and continue](26-best-or-last.md). Weights, maximums and the removal of a module belong to [Change the plan and adapt the course](19-plan-changes.md), the threshold of an installed course to [Onboard the recipient of a course](59-recipient-onboarding.md). Certificates, a final exam and one threshold for all courses are not part of the product.
