# 26: Count the best or the last result and continue

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 22, 25

**Issue:** #40

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.4 (lines 378–389), §9.5 (lines 390–404); PRD §11 scenarios 18 (line 443), 14 (line 439); [points](../../../docs/business-logic/attempts-scores-progress.md#баллы): SCORE; [going on](../../../docs/business-logic/attempts-scores-progress.md#переход-к-следующему-шагу): CONT; [change of the rules](../../../docs/business-logic/attempts-scores-progress.md#изменение-правил-во-время-обучения): RULE-05, RULE-07, RULE-12, RULE-13; [progress](../../../docs/business-logic/attempts-scores-progress.md#прогресс): PROG-08–PROG-10; LIB-52, EX-03, EX-29, EX-32, EX-45; contracts [`learn_rules_propose`](../../../docs/contracts/exercises.md#learn_rules_propose), [`submitAnswer`](../../../docs/contracts/exercises.md#submitanswer), [EffectiveResult](../../../docs/contracts/entities/practice.md#effectiveresult); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** CONTINUE, C-13

**Owns:** scenarios 18; screens CONTINUE; rules SCORE, CONT

**Shares:** PRD §9.4, §9.5; scenarios 9, 14; screens C-13; rules RULE, PROG, LIB

**Tickets:** about 4.

## Context

Every course counts the best result of an exercise, the default. The threshold, the limit and the confirmed change of rules work ([Task 25](25-pass-threshold.md), [Task 24](24-attempts-limits.md)). The learner cannot yet choose the last result, is not warned that a new answer may take a result away, and the step after an exercise has not been checked against a retained result.

## Goal

The learner chooses in the chat whether the best or the last result counts, knows before sending when an answer can lower a result, and goes on to the next step with points and progress that follow the rule.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Counted result.** One server function gives the counted points and the completion of an exercise by the rule of the course. Points of the course, passing, lesson, module and course progress use it and nothing else.
- **Change of the rule.** The field `countingRule` of `learn_rules_propose` with its consequences over all attempts already made. Proposal, question with buttons and write are those of Task 24.
- **First plan.** This Task opens `countingRule: 'last'` in the plan too. Until then [Task 16](16-plan-from-sources.md) accepts only `best`, because no rule is stored that has no effect (RULE-14).
- **Warning.** With the last result the panel asks before sending when completion or points can be lost. It is a question in the exercise step, by the C-13 card «Учитывается последний результат»; the rule itself is not changed there. After a weaker last answer the result follows the card «Последняя попытка».
- **Going on.** «Следующий шаг» from [Task 08](08-text-step.md) after an exercise: `CONTINUE` holds the retained-best and the retained-partial state and the same states while the next step is read. Anchors at 640 px, step 4: best `6355b972-e08b-8059-8008-f1051e8aff47`, partial `6355b972-e08b-8059-8008-f1051e8affac`, best while loading `bb65c48f-7d07-8089-8008-f32fac6bd5f9`, partial while loading `bb65c48f-7d07-8089-8008-f32fb5173250`; the group also has step 5, 300 and 1440 px and an answer without a result yet.
- The numbers on these boards are samples and partly wrong; the calculation of the [document](../../../docs/business-logic/attempts-scores-progress.md#расчёты) counts.
- The layout follows the width of the panel. Match the density and shapes of the indexed boards; only the palette differs. «Следующий шаг» is Primary, 32 px below the content.
- No open question of the owner concerns this Task. The last result may take a pass away: this is decided (PRD lines 403 and 443).
- **Instruction of the agent.** This Task writes the change of the counting rule into the bundled skill for planning of [Task 16](16-plan-from-sources.md) and tries it on the stand in a new chat.

## Business logic

**Actors.** The learner chooses the rule, answers and confirms a warning. The server calculates. The agent proposes a change of the rule on request and shows its effect.

| Rules | What this Task does |
| --- | --- |
| SCORE-05, EX-03, PLAN-13 | The best result counts by default, the last one by choice, with the plan or later, for the whole course. The rule in force is shown before sending |
| SCORE-06, SCORE-07 | Best: the points are the highest among the attempts of the version in force. The step is complete when any of them succeeded, even with fewer points |
| SCORE-08, SCORE-09 | Last: points and success come from the attempt with the highest number, in the order of acceptance |
| SCORE-10 | Partial points alone complete nothing |
| SCORE-12, SCORE-13 | A hint, a full solution and a technical failure change neither points nor completion. After a failure the attempt before it stays the last |
| SCORE-19, SCORE-22 | Attempts of an earlier version stay in the history and are not counted. Without a result in the new version: 0 points, not complete |
| SCORE-20 | The counted points are shown, and the last ones beside them when they differ |
| SCORE-24 | One attempt completes a step. Last: the last attempt, if it succeeded. Best: the best attempt, if it succeeded, otherwise the first by SCORE-21 among the successful ones. If it is not the attempt whose points are counted, this is said: «4 из 5, шаг завершён попыткой 2» |
| SCORE-21 | Best attempt: the highest points, then the successful one, then the later one |
| RULE-05, RULE-07 | A new rule applies to all attempts already made. Before the confirmation: points, passing, progress and the steps that gain or lose completion |
| RULE-12 | With the last result and a complete step the panel warns before sending: a weaker answer takes the completion away and lowers the progress; points and passing may change. Without the confirmation nothing is sent |
| RULE-13 | It also comes when the step is not complete but has counted points, and then speaks of points and passing, not of completion. With a maximum of 0 it speaks of completion and progress, not of points |
| PROG-08–PROG-10 | With the last result a failed attempt after a success takes the completion of step, lesson and module away. With the best result the success stays |
| LIB-52, PASS-06 | If the points fall below the threshold, the course loses «Формально пройден» and returns to «Прохожу»; the history stays |
| CONT-01, CONT-02 | «Следующий шаг» opens the next step, sends no answer and marks nothing. It works without a success |
| CONT-03, CONT-04 | The header shows points and steps by the counted result. While the next step is read, header and result stay and a skeleton stands for the content |
| CONT-05, CONT-06 | A failed reading changes no result, and the retry reads the same step. The end of a module prepares nothing |
| EX-29, EX-32 | The identifier of a submission is created when the warning is confirmed. While a result is shown, «Отправить» creates no request and shows no warning |
| EX-45 | An empty or malformed answer changes neither the counted result nor «Следующий шаг» |

Proposals in this section, not confirmed by the owner: COURSE-102, EX-29, EX-32, SCORE-02, SCORE-09, SCORE-14, SCORE-17, SCORE-21, SCORE-22, SCORE-23, SCORE-24, RULE-07, RULE-13, NAV-23, NAV-24.

Rules of the group SCORE in other Tasks: SCORE-01–SCORE-04 and SCORE-11 (whole points, their range, no sum of attempts, a maximum of 0) in [Task 21](21-choice-exercises.md); SCORE-14, SCORE-15 and SCORE-18 (points and maximum of the course) in [Task 25](25-pass-threshold.md) and [Task 16](16-plan-from-sources.md); SCORE-16 and SCORE-17 (points of a module fit its maximum, [question 22](../../../docs/business-logic/owner-questions.md#вопрос-22)) in [Task 17](17-prepare-module.md); SCORE-23 (a new version with another maximum) in [Task 19](19-plan-changes.md). The next step across lessons and modules is NAV-21–NAV-24 of [Task 08](08-text-step.md).

**The warning.** This Task adds the state «Подтверждение» of the [common table](../../../docs/business-logic/exercises.md#состояния-формы-и-отправки).

| State | Event | New state | Attempt |
| --- | --- | --- | --- |
| Ready to send, `warnBeforeSubmit: true` | «Отправить» | Confirmation; no request yet | none |
| Ready to send, `warnBeforeSubmit: false` | «Отправить» | Checking, as before | place held |
| Confirmation | Return to the answer | Ready to send, the answer unchanged | none |
| Confirmation | Agreed, accepted | Checking | place held |
| Confirmation | Agreed, refused or connection lost | The same as from «Ready to send» ([Task 21](21-choice-exercises.md#business-logic)) | as there |

`warnBeforeSubmit` is `true` exactly when the rule is `last` and the step is complete or its counted points are above 0. The text depends on the case; the second, the third and the buttons «Подтвердить отправку» and «Вернуться к ответу» are proposals beside the card.

| Case | Text |
| --- | --- |
| Step complete | As on the card: a weaker answer takes the completion away and lowers the progress; points and passing may change |
| Not complete, points above 0 | «Сейчас: 4 из 5 · шаг не завершён. Худший ответ уменьшит баллы, прохождение курса может измениться» |
| Maximum 0, step complete | «Сейчас: шаг завершён. Неверный ответ снимет завершение и уменьшит прогресс» |

**Calculation that must hold.** An exercise of 5 points, success only with 5; the other exercises give 13; threshold 18.

| Attempt | Points | Best: counted, step, course | Last: counted, step, course |
| --- | --- | --- | --- |
| 1 | 4 | 4, not complete, 17, not passed | the same |
| 2 | 5 | 5, complete, 18, passed | the same |
| 3 | 3 | 5, complete, 18, passed | 3, not complete, 16, not passed |

Changing the rule from best to last after the third attempt: 18 → 16, passed → not passed, one step loses its completion. Without the confirmation it stays 18. Changing back gives 18 again, because the history is whole. Success with at least 3 points and a required criterion: attempts of 4 without it and of 3 with it count as 4 points, complete, with the best result, and as 3 points, complete, with the last. With the best result, successes of 3 and then 5 points: attempt 2 is the best and completes the step, so nothing is said about another attempt; successes of 3 and 3 and then 4 points without a success: attempt 2 completes it. Three of six steps complete give 50% whatever their points are.

**Edge cases.** The rule is changed while an answer is checked: the result is counted by the new rule. The rule was changed in the chat while the exercise is open: after the event the panel reads the step again and warns by the new value. An exercise with a maximum of 0 under the last result: a wrong answer takes the completion away, the points stay, and the warning appears because the step is complete. A regraded attempt keeps its number, so it does not become the last one. A result comes for an earlier version: it is not counted. A submission whose record cannot be read is neither the best nor the last (COURSE-102). The learner goes on during the check: the header changes when the result arrives, the open next step stays.

**Different from Stepik.** There a wrong answer never makes the progress worse. Here it does when the learner chose the last result (PRD line 403); hence the warning.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [CourseRules](../../../docs/contracts/entities/common.md#courserules) | `countingRule`: `best` or `last` | Stored in `courses`, changed only by a confirmation |
| [EffectiveResult](../../../docs/contracts/entities/practice.md#effectiveresult) | `points`, `completed`, `bestAttemptNumber`, `lastAttemptNumber`, `lastPoints`, `completedByAttemptNumber` by SCORE-24, `null` for a step that is not complete | Derived from the attempts of the version in force and the rule |
| [ExerciseView](../../../docs/contracts/entities/practice.md#exerciseview), [SubmissionView](../../../docs/contracts/entities/practice.md#submissionview) | `countingRule`, `effective`, `warnBeforeSubmit`; in the submission `metrics` after a result, and `null` for `effective` and `warnBeforeSubmit` after a refusal: the earlier values stay | Derived |
| [CourseMetrics](../../../docs/contracts/entities/common.md#coursemetrics) | `score`, `progressPercent`, `passed` | Derived by the function of Tasks 05, 11 and 25, now by the rule |
| [Consequences](../../../docs/contracts/entities/common.md#consequences) | `before`, `after`, `modules`, `steps` with completion and points before and after, `affectedAttempts` | Derived; kept with the proposal as shown |

Nothing new is stored: a change of the rule writes no attempt, and after a restart the same values are calculated again. The confirmation of a warning is not stored.

## Contract

This Task owns no operation: it adds a field and values to operations of other Tasks.

**`learn_rules_propose`, the field `countingRule`.** `best` or `last`, optional, default the rule in force; at least one of the three fields is required, and several may change in one proposal. The value in force without another change is refused with `dsh-learn/precondition-failed` and `rules-invalid`. The answer lists every step that gains or loses completion or points. [Full description](../../../docs/contracts/exercises.md#learn_rules_propose).

**The warning in the panel.** It uses the last read `warnBeforeSubmit`, from the step or, after the first result, from the submission. The server does not ask and does not refuse without it: the press after the warning is the decision. A result from another panel arrives as `progress`, and the step is read again.

**Lists:** none new. `listCourses` places the course by the new `passed`.

**Events.** After a result `submission`, then `progress` when completion or points changed. After a confirmed rule `course`: the panel reads `getCourse`, `getProgram`, `listCourses` and the open step. The text of the open step stays (STEP-20); `budget`, `countingRule`, `effective` and `warnBeforeSubmit` are taken over. There are no separate `progress` events.

**Used and extended operations.**

- [`learn_plan_propose:first`](../../../docs/contracts/creation-course.md#learn_plan_proposefirst) (Task 16): this Task opens `countingRule` for `last`; before it that value is refused with `rules-invalid`, and the agent says that it is not available yet. A new plan by `learn_plan_propose:change` (Task 19) passes the same check.
- [`submitAnswer`](../../../docs/contracts/exercises.md#submitanswer) and `resolveSubmission` (Task 21): `effective`, `warnBeforeSubmit` and `metrics` by the rule. The request does not change.
- `getStep` (Task 08): the rule, the counted result and the warning of an exercise; also the reading of the next step.
- `getProgram` (Task 07), `getCourse` (Task 06), `listCourses` (Task 05), `learn_course_read:course` (Task 13): completion of steps, lessons and modules, points and passing by the rule.
- `listAttempts`, `learn_step_read:attempts` (Task 24): `isBest`, `isLast` and `effective`; the marks do not depend on the rule, the counted result does.
- [`learn_proposal_confirm`](../../../docs/contracts/creation-course.md#learn_proposal_confirm) (Task 16), the part `rules` (Task 24): the question shows the consequences of this rule. New attempts during the question give `consequences-changed` when the change between «before» and «after» differs (RULE-08).

## Dependencies

- Blocking: [Pass a course by its score threshold](25-pass-threshold.md) supplies points of the course and passing calculated from the counted results.
- Blocking: [Answer numeric and matching exercises](22-numeric-matching.md) supplies the numeric step of the `CONTINUE` boards.
- Inherited: [Limit and count attempts](24-attempts-limits.md) supplies the numbered attempts, the history and the change of rules; [Answer single and multiple choice exercises](21-choice-exercises.md) the states of the form; [Mark theory as studied and see progress](11-mark-studied-progress.md) the progress; [Read a text step](08-text-step.md) «Следующий шаг».
- Consumed by [Run and submit code in the panel](32-run-submit-code.md), [Revise open work and keep the best result](29-revisions-best.md) and [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md), which show the same counted result and the same warning.

## Acceptance Criteria

- [ ] The three attempts of the table give the counted points, the completion and the passing of both columns; the history has all three. The step names the last points and the completing attempt when they differ from the counted ones (scenario 18, SCORE-05–SCORE-10, SCORE-20–SCORE-24, PROG-09, PROG-10).
- [ ] The agent shows points, passing, progress and the changed steps for the other rule; only the button of the DSH question applies it, to all earlier attempts. Changing back restores the earlier values (RULE-03–RULE-07).
- [ ] With the last result a warning comes before a submission that can lower a complete step or its points, and only then. Declining it sends nothing, costs nothing and keeps the answer; a double press after the confirmation makes one submission (RULE-12, RULE-13, EX-29–EX-32).
- [ ] «Следующий шаг» works after a correct, partial, wrong and pending answer and after a validation error. Header and counted result stay while the next step is read and when it fails; three complete steps of six show 50% whatever their points are (scenario 14, CONT-01–CONT-06, EX-45).
- [ ] The continuation and loading states match the `CONTINUE` boards at 300, 640 and 1440 px; warning and counted result work with the keyboard and a screen reader. Each request has one loading indicator, and borders, scales, state and focus have at least 3:1 contrast in base Light and Dark and in `dsh-claude-style` Light and Dark (NAV-46).

## Testing

- Table-driven tests of the counted result: the calculation above, success below the highest points, several successful attempts, equal points, a maximum of 0, a failure after a success, an earlier version, no attempts; both rules on the same attempts.
- Table-driven tests of `warnBeforeSubmit`: both rules, complete or not, 0 or more counted points, a maximum of 0; the text of each case.
- Service tests on a temporary store: a change of the rule during a check and during the question; passing lost and regained; the same values from every operation, before and after a restart.
- Plan tests: the test of Task 16 for `countingRule: last` is turned around: a first plan with it is accepted and confirmed; its course counts the last result and warns from the first counted points on.
- Component tests through `apply(ctx)`: the warning, its refusal and its confirmation with a lost connection; the next step slow, failed and repeated; a result that arrives after the learner went on.
- On the disposable stand with a real model: scenario 18 with both rules, the course leaving and entering «Завершены». Compare with the `CONTINUE` boards. Run `pnpm run check`.

## Out of Scope

Returning to the last open step after a break belongs to [Continue where the learner left off](12-continue-where-left.md). Revisions of open work and the start text of a revision belong to [Revise open work and keep the best result](29-revisions-best.md), a disputed result to [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md). The preparation of the next module belongs to [Prepare a module when the learner starts it](17-prepare-module.md).
