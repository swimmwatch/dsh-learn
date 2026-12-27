# 24: Limit and count attempts

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 16, 21, 66, 73

**Issue:** #38

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.3, §10; PRD §11 scenarios 8; [attempts](../../../docs/business-logic/attempts-scores-progress.md#попытки): ATT, [history](../../../docs/business-logic/attempts-scores-progress.md#история-попыток): HIST, [change of the rules](../../../docs/business-logic/attempts-scores-progress.md#изменение-правил-во-время-обучения): RULE; EX-04, EX-43, TEACH-12, AGENT-23–AGENT-30; contracts [`listAttempts`](../../../docs/contracts/exercises.md#listattempts), [`learn_step_read:attempts`](../../../docs/contracts/exercises.md#learn_step_readattempts), [`learn_rules_propose`](../../../docs/contracts/exercises.md#learn_rules_propose), [`learn_proposal_confirm`](../../../docs/contracts/creation-course.md#learn_proposal_confirm); [screens](../screens.md#requirements-with-an-interface-and-no-screen)

**Designs:** C-13: attempts, history and limits; the state `code / attempt-limit` of the code screen, which Task 32 owns.

**Owns:** PRD §9.3; scenarios 8; rules ATT, HIST, RULE; operations `listAttempts`, `learn_step_read:attempts`, `learn_rules_propose`

**Shares:** PRD §10; screens C-13; rules AGENT, SCORE

**Tickets:** about 4–5.

## Context

An answer with a result is already an attempt with a number ([Task 21](21-choice-exercises.md)), and attempts are not limited. The learner cannot see earlier attempts, the agent cannot read them, and nobody can set a limit. The confirmation of a stored proposal exists for a first plan ([Task 16](16-plan-from-sources.md)), not for the rules of a course.

## Goal

The learner sees all attempts of an exercise in the panel, and sets, changes or removes a limit of attempts through the chat, knowing the consequences before the confirmation and losing no history.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Limit.** One setting for the whole course, none by default. The server counts per exercise and refuses the next submission when nothing is left. The panel shows the remainder before sending and the state «Лимит исчерпан».
- **History.** A read-only list in the exercise step, with the answer as the learner saw it, points, success and feedback. The agent reads the same list.
- **Change of the rules.** `learn_rules_propose` stores a proposal, `learn_proposal_confirm` asks the learner with the buttons of a DSH question and applies it. This Task builds the general path for a change of rules and its first field, the limit. The threshold comes with [Task 25](25-pass-threshold.md), the counted result with [Task 26](26-best-or-last.md); until then the input schema does not offer them.
- **First plan.** This Task opens `attemptLimit` in the plan too. Until then [Task 16](16-plan-from-sources.md) accepts only «без ограничений», because no rule is stored that has no effect (RULE-14).
- The panel has no form or button for the rules. The button «Изменить лимит» and the form of the sheet C-13 are not built; only their arithmetic is used. The message about the limit says that it is changed in the chat.
- There is no board of the history in the exercise. The content follows the cards «История попыток» and «Посмотреть историю» of C-13 and the attempts of open work. The state without attempts left follows the board code / attempt-limit, 640 px `6355b972-e08b-8059-8008-f1051e8b95c2`, with «Следующий шаг» instead of «К программе курса» (EX-21).
- The layout follows the width of the panel. Match the density and shapes of the sheets; only the palette differs.
- **Instruction of the agent.** This Task writes the change of the attempt limit into the bundled skill for planning of [Task 16](16-plan-from-sources.md) and tries it on the stand in a new chat.

## Business logic

**Actors.** The learner answers, reads the history and decides about the limit. The server counts. The agent proposes a change on request and explains; it neither edits nor deletes attempts.

| Rules | What this Task does |
| --- | --- |
| ATT-02, ATT-09, ATT-10, PLAN-13 | No limit by default. One limit for the course: an integer from 1 or «без ограничений», agreed with the plan or later. No limit of a single exercise |
| ATT-27, ATT-19, ATT-31, ATT-26 | Used attempts are counted for each exercise and each of its versions. A new version starts the count and the numbers again, and a check of the earlier version does not block it |
| ATT-01, ATT-03–ATT-08 | Only a submission with a result is counted. A failure, a draft, an empty or malformed answer, a hint and an unknown outcome are not |
| ATT-11, RULE-09 | Without attempts left the next submission is refused. The limit is checked at the acceptance; an accepted submission is checked to its end |
| ATT-17, ATT-18 | An accepted submission without a result holds a place. Left: the limit minus used and held places, not below 0. A failure frees the place |
| ATT-22, ATT-25 | A number appears with the result; numbers follow the order of acceptance |
| ATT-12, ATT-13, TEACH-12 | Without attempts left, hints, the full explanation, the history and the edit of the draft stay available |
| ATT-14, ATT-15, RULE-11 | The learner may change the limit and go on. Left is the new limit minus the used ones, not below 0. A lower limit deletes no attempt and changes no points |
| ATT-20 | After a success new answers may be sent while attempts are left |
| ATT-21, ATT-28 | Attempts are never edited or deleted, except with the course. Reading them costs nothing |
| EX-04, EX-43 | The limit and the remainder are shown before sending. The history opens also without attempts left |
| HIST-01, HIST-02, HIST-08 | Read only: number, answer, points of the maximum, success, feedback. Reading starts no check |
| HIST-03, SCORE-21 | The best and the last attempt are marked, and the remainder is shown. Equal points: the successful one, then the later one |
| HIST-04, HIST-05 | From new to old, 20 at a time, older ones by «Показать ещё». No filters |
| HIST-06, HIST-09 | Attempts of earlier versions form a group «прежняя версия, не учитывается». Failures are not in the list |
| HIST-07 | A regraded attempt shows the first result, the corrected one and the reason. The place is built here; [Task 30](30-solutions-and-corrections.md) creates the first such attempt |
| COURSE-102 | A submission whose record cannot be read closes neither the step nor the history: «Одна попытка не читается и в баллы не входит», with the number when there are more. It uses no attempt and counts in no result |
| HIST-10, HIST-11 | «Посмотреть историю» stands under the form, also without attempts left. The history takes the place of the form, and «Вернуться к заданию» leads back to the same exercise and draft. Without attempts: «Попыток ещё нет» |
| RULE-01, RULE-02 | The rules are changed during the study, only through the agent in the chat |
| RULE-03, RULE-04, RULE-07 | The consequences are shown first: points, passing, progress, steps that gain or lose completion. Nothing changes without a confirmation. A limit changes none of these numbers, and the question says so |
| RULE-14 | A rule that this version of DSH Learn does not apply yet is neither agreed nor stored, in a plan and in a change alike. The agent says so and names the rule in force. This Task ends that for the limit; for the last result it stays until Task 26 |
| RULE-06 | The history stays, no exercise is created again |
| RULE-08 | A grown change number closes the proposal. New attempts or marks alone make the server count again; different consequences are shown and confirmed again. Compared are the changes between «before» and «after», not the values themselves: a result that arrives during a question about the limit alone asks nothing again |
| AGENT-23–AGENT-28, AGENT-30 | The plugin asks with buttons and gets the answer itself. Refusal, an own text, a skipped or closed question change nothing |

Proposals in this section, not confirmed by the owner: COURSE-102, ATT-10, ATT-18, ATT-31, ATT-22, ATT-23, ATT-24, ATT-25, ATT-26, ATT-28, ATT-29, HIST-04, HIST-05, HIST-06, HIST-09, HIST-11, SCORE-21, RULE-07, RULE-08, RULE-09, RULE-11, RULE-13, RULE-14.

Rules of the groups in other Tasks: RULE-05, RULE-12 and RULE-13 (the counted result and the warnings before sending) in [Task 26](26-best-or-last.md); the threshold as a rule in [Task 25](25-pass-threshold.md); RULE-10 (rules of an installed course) in [Task 59](59-recipient-onboarding.md); ATT-16 and ATT-29 (a regrade costs and returns no attempt) in [Task 30](30-solutions-and-corrections.md); ATT-23 and ATT-24 (a repeated check of open work) in [Task 27](27-agent-graded-text.md); ATT-30 (code that does not compile or exceeds a limit) in [Task 32](32-run-submit-code.md) and the trial run of ATT-13 in [Task 57](57-trial-run.md). ATT-01–ATT-08, ATT-17 and ATT-18 are recorded by Task 21; here they meet a limit.

**States.** The form gets the state «Лимит исчерпан» of the [common table](../../../docs/business-logic/exercises.md#состояния-формы-и-отправки).

| State | Event | New state | Attempt |
| --- | --- | --- | --- |
| Ready to send | Refused with `attempt-limit` | «Лимит исчерпан», the answer stays a draft | none |
| Correct, partially correct, wrong | «Изменить ответ» or «Новая попытка», nothing left | «Лимит исчерпан» | — |
| Technical failure | «Вернуться к ответу», nothing left by now | «Лимит исчерпан» | — |
| «Лимит исчерпан» | The limit is raised or removed | Ready to send, or not filled | — |

| Rules of the course | Event | New state |
| --- | --- | --- |
| In force | `learn_rules_propose` | Proposal shown, the rules stay |
| Proposal shown | Agreed, change number the same, consequences the same | New rules, change number + 1 |
| Proposal shown | Agreed, but new attempts changed the difference between «before» and «after» | Shown again with `consequences-changed`, the rules stay |
| Proposal shown | The change number grew | Proposal closed, a new one is needed |
| Proposal shown | Refused, or no answer | The rules stay; without an answer the proposal stays too |

**Examples that must hold.** Limit 3, three results and one failure: used 3, left 0. A new limit of 5: left 2. A new limit of 2: left 0, all three attempts stay and count.

**Edge cases.** Two panels send the last attempt: one is accepted, the other gets `already-checking`, and after the result `attempt-limit`. The limit is lowered while the last submission is checked: it gets its result and its number, left 0. A new version of the exercise appears during a check: the attempt belongs to the earlier version. The file of an old answer is lost: the attempt stays with its points and names the loss. An attempt arrives while the history is read: the next portion does not shift.

**Different from Stepik.** The limit belongs to the course, not to a step, and it is a setting of the learner, not of an author (PRD lines 370–374). No points are lost for the number of attempts and no deadline exists (PRD line 420).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [CourseRules](../../../docs/contracts/entities/common.md#courserules) | `attemptLimit`: integer from 1 or `null` | Stored in `courses`, changed by a confirmation |
| [ProposalRecord](../../../docs/contracts/entities/changes.md#proposalrecord) | one part `{ kind: 'rules', rules }` with all rules, the unchanged ones too; `reason`, `comparison`, `consequences`, `basis`, `closure` | Stored; the content never changes |
| [ConfirmationRecord](../../../docs/contracts/entities/changes.md#confirmationrecord), [CourseChangeRecord](../../../docs/contracts/entities/changes.md#coursechangerecord) | the answer; `rulesBefore`, `rulesAfter`, the number of the change | Stored. The history of the rules is read from the changes of the course |
| [Consequences](../../../docs/contracts/entities/common.md#consequences) | `before`, `after`, `steps`, `unchanged`: `true` when only the limit changes | Derived, and kept with the proposal as it was shown |
| [AttemptBudget](../../../docs/contracts/entities/practice.md#attemptbudget) | `limit`, `used`, `reserved`, `remaining`: `null` without a limit | Derived from the submissions of the version and the rules |
| [AttemptView](../../../docs/contracts/entities/practice.md#attemptview), [AnswerView](../../../docs/contracts/entities/practice.md#answerview) | `attemptNumber`, `verdict`, `isBest`, `isLast`, `isCurrentVersion`, `originalResult`, `regrades`, `contentLost`; `shownForm` with the order the learner saw | Derived from the [SubmissionRecord](../../../docs/contracts/entities/practice.md#submissionrecord) with a result |
| [AttemptPage](../../../docs/contracts/entities/practice.md#attemptpage) | `items`, `total`, `unreadableCount`, `nextBefore`, `budget`, `effective` | Derived |

**What takes effect.** The write of `courses` with the new rules and `changeNumber + 1`, after `confirmations` and `course_changes` ([order](../../../docs/contracts/entities/persistence.md#курс-и-план)). Before it the old rules are in force. A shown proposal survives a restart; the open question does not. Attempts are not written by a change of rules. No new table; this Task adds the strict form of the part `rules` to a proposal ([rule of the map](../map.md#order-of-work)).

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `listAttempts` | Panel, RPC | `courseId`, `stepId`: required, an exercise. `before`: the `nextBefore` of the last portion, default from the newest. `limit`: integer 1–50, default 20 | [AttemptPage](../../../docs/contracts/entities/practice.md#attemptpage). No attempts: `items: []`, `total: 0`, shown as «Попыток ещё нет», not an error | `dsh-learn/invalid-input`: `limit` out of range or no attempt for `before`; read from the start. `dsh-learn/wrong-step-kind`: a theory step, an error of the panel | None, no check starts. Safe to repeat |
| `learn_step_read:attempts` | Agent, reads | `courseId`, `stepId`, `before`, `limit` as above | The same [AttemptPage](../../../docs/contracts/entities/practice.md#attemptpage), at most 40,000 characters; `more` continues a long answer. No key, hidden tests or notes for the reviewer | The same two codes; theory has no attempts | None. Safe to repeat |
| `learn_rules_propose` | Agent, writes a proposal only | `courseId`; `reason`: 1–2,000 characters, shown to the learner; both required. `attemptLimit`: integer from 1, `null` removes the limit; required until Tasks 25 and 26 add `passThreshold` and `countingRule`, then at least one of the three | [ProposalView](../../../docs/contracts/entities/changes.md#proposalview) with the part `rules` and `consequences` over all attempts | `dsh-learn/invalid-input`: no field, or not an integer. `dsh-learn/precondition-failed` with `failedChecks`: `plan-not-approved`: a draft has its rules in the plan; `rules-invalid`: the limit is not allowed or already in force | Writes `proposals`, then closes the earlier proposal of rules. The same content on the same basis returns the open proposal. The rules do not change |

Full descriptions, the source of truth: [`listAttempts`](../../../docs/contracts/exercises.md#listattempts), [`learn_step_read:attempts`](../../../docs/contracts/exercises.md#learn_step_readattempts), [`learn_rules_propose`](../../../docs/contracts/exercises.md#learn_rules_propose).

**List.** No filter, search or `sort`. Order: `stepVersion` descending, then `attemptNumber` descending; the pair is unique, so no further key is needed. A portion holds up to `limit` attempts and up to 1 MiB of text, but at least one: a short portion is not the end, only `nextBefore: null` is. `total` counts the readable attempts of all versions, `unreadableCount` the submissions of the step that cannot be read, `budget` only the current version. A failed read keeps the condition, the draft and what is already shown, and offers a retry.

**Lost and unreadable content.** A lost or altered file gives no error but `contentLost: true`: `answer.answer` or `answer.file` is `null`, or the feedback is empty. Points, success and number stay, the panel names the loss, the agent does not restore the text from memory. A damaged record is only counted; the number of the next attempt leaves room for it, so [numbers may have a gap](../../../docs/contracts/exercises.md#нечитаемые-отправки) and never repeat. In a course with a record of a newer DSH Learn no answer is accepted (`dsh-learn/content-unavailable`, `record-newer`, COURSE-103), and the history stays readable.

**Events.** After a confirmed change `course`: the panel reads `getCourse`, `getProgram`, `listCourses` and the open step. The text of the open step stays (STEP-20), but `budget` and the state of the form follow the new rules. There is no separate `progress`. On `progress` an open history reads its first portion again.

**Used and extended operations.**

- The bundled skill of the teacher ([Task 20](20-teacher-help.md)): read the attempts when the learner asks about an earlier answer or a mistake that repeats.
- [`learn_proposal_confirm`](../../../docs/contracts/creation-course.md#learn_proposal_confirm) (Task 16): this Task adds the part `rules` with «Изменить правила» / «Оставить прежние». The question shows old and new rules and the consequences, or says directly that there are none. Outcomes: `applied`, `already-applied`, `declined`, `no-answer`, `consequences-changed`, `course-changed`; the key of the repeat is `proposalId`.
- [`learn_plan_propose:first`](../../../docs/contracts/creation-course.md#learn_plan_proposefirst) (Task 16): this Task opens `attemptLimit` for an integer from 1; before it any value but `null` is refused with `rules-invalid`, and the agent says that a limit is not available yet. From now on only 0, a negative number and a fraction are refused. A new plan by `learn_plan_propose:change` (Task 19) passes the same check.
- [`submitAnswer`](../../../docs/contracts/exercises.md#submitanswer) (Task 21): this Task adds the refusal `attempt-limit`. It is checked after `already-checking`, so the last attempt under check gives that reason; it is final, closes the identifier and costs nothing.
- [`resetDraft`](../../../docs/contracts/exercises.md#resetdraft) (Task 21): `dsh-learn/action-not-allowed` with `attempt-limit`, except for code and SQL, whose reset stays open (Tasks [32](32-run-submit-code.md) and [51](51-sql-exercises.md)). `saveDraft` (Task 12) keeps working without attempts left.
- `getStep` (Task 08): `budget` of the exercise; with `stepVersion` the condition of an earlier version for its attempts.
- `learn_course_read:course` (Task 13): the rules in force and the open proposal.

## Dependencies

- Blocking: [Accept milestone 3: an own course from own materials](66-accept-own-course.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Answer single and multiple choice exercises](21-choice-exercises.md) supplies accepted submissions, results with a number, the held place and the states of the form.
- Blocking: [Build a personal plan from the learner's sources](16-plan-from-sources.md) supplies the first rules of a course and the confirmation of a stored proposal.
- Related, not blocking: [Get help from the AI teacher in the chat](20-teacher-help.md) uses the attempts in an answer.
- Consumed by Tasks [25](25-pass-threshold.md), [26](26-best-or-last.md), [27](27-agent-graded-text.md), [30](30-solutions-and-corrections.md) and [32](32-run-submit-code.md).

## Acceptance Criteria

- [ ] A new course has no limit. With a limit the remainder is shown before sending, a result uses one attempt and a failure none; without attempts left the server refuses the submission, while draft, history, hints and explanation work. The last attempt sent from two panels is accepted once (scenario 8, ATT-02, ATT-11–ATT-13, ATT-18).
- [ ] A new limit applies only after the learner presses the button of the DSH question. The question says that points and passing do not change. Afterwards the open exercise shows the new remainder as in the examples, and all attempts are still there (ATT-14, ATT-15, RULE-02–RULE-04, RULE-06, RULE-11).
- [ ] A refusal, an own text, a closed question or a restart during the question leaves the old rules. A repeated confirmation applies nothing twice, and a proposal made before another change of the course is not applied (RULE-08, AGENT-25–AGENT-28).
- [ ] The history shows every attempt of every version from new to old with the answer in the order the learner saw, marks the best and the last one, loads older ones by «Показать ещё», and leads back to the same exercise and draft. Loading, empty, failed and lost-content states differ (HIST-01–HIST-11, CHOICE-15).
- [ ] The history and the state «Лимит исчерпан» work from the keyboard and at every width of the panel, with one loading indicator per request and at least 3:1 contrast of borders, state and focus in base Light and Dark and in `dsh-claude-style` Light and Dark (EX-24, NAV-46).

## Testing

- Table-driven tests of the budget: no limit, results, failures, a held place, a lower and a higher limit, two versions of an exercise.
- Service tests on a temporary store: the race for the last attempt; a limit lowered during a check; the order of `already-checking` and `attempt-limit`; a proposal with the values in force; repeated, late and outdated confirmations; a result that arrives during the question about a limit and asks nothing again; a broken write between `course_changes` and `courses`.
- Plan tests: the test of Task 16 for `attemptLimit: 3` is turned around: a first plan with it is accepted and confirmed, and the fourth answer of its course is refused; a limit of 0 and of 1.5 stays refused.
- List tests: portions of 1, 20 and 50, a portion cut by its size, a new attempt between two portions, an unknown `before`, a lost file, a damaged record, attempts of an earlier version.
- A test that neither output of the history contains a key, hidden tests or notes.
- Component tests through `apply(ctx)`: history states, the return to the draft, the change of the limit while the step is open. History of every exercise type delivered by then, read only.
- On the disposable stand with a real model: set a limit of 2, use it up, raise it in the chat, answer again, read the history. Run `pnpm run check`.

## Out of Scope

Passing and the threshold belong to [Pass a course by its score threshold](25-pass-threshold.md); the counted result and the warning before sending to [Count the best or the last result and continue](26-best-or-last.md). A disputed result and its regrade belong to [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md). The history of open work with criteria and files belongs to Tasks [27](27-agent-graded-text.md) and [28](28-file-answers.md).
