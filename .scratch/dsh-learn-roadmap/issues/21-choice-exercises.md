# 21: Answer single and multiple choice exercises

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 12

**Issue:** #21

**Status:** claimed

**Sources:** [PRD](../../dsh-learn/prd.md) §9, §9.1, §9.2; PRD §11 scenarios 7; [exercises](../../../docs/business-logic/exercises.md#общие-правила-заданий): EX, [CHOICE](../../../docs/business-logic/exercises.md#один-и-несколько-вариантов); [attempts and points](../../../docs/business-logic/attempts-scores-progress.md#попытки): ATT-01–ATT-08, ATT-17, ATT-18, SCORE-01–SCORE-06; contracts [`submitAnswer`](../../../docs/contracts/exercises.md#submitanswer), [`resolveSubmission`](../../../docs/contracts/exercises.md#resolvesubmission) and [`resetDraft`](../../../docs/contracts/exercises.md#resetdraft), [sending an answer](../../../docs/contracts/conventions.md#отправка-ответа); `.scratch/dsh-learn/stepik-task-types-reference.md`; [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** CHOICE, C-03, C-13

**Owns:** PRD §9, §9.1; scenarios 7; screens CHOICE, C-03; rules EX, CHOICE; operations `resetDraft`, `submitAnswer`, `resolveSubmission`

**Shares:** PRD §9.2; screens C-13; rules ATT, SCORE

**Tickets:** about 6–7.

## Context

The panel can open theory steps, mark them as studied and restore a place and a draft. It cannot show or check an exercise. This Task builds the first type and the path that every later type uses. Exercises come from the plugin of the stand (Task 60), which this Task extends, until [Task 17](17-prepare-module.md) prepares modules.

## Goal

In a lesson step the learner chooses one option or several, submits the answer once, and sees the result by formal rules next to the exercise, without losing the choice to an error, a restart or a lost connection.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- The exercise step for `single-choice` and `multiple-choice`: condition, options (C-03), maximum, scoring and success texts, buttons, result (C-13). The `CHOICE` group holds normal, loading, required, incorrect, check-failed, retained-selection and checking states. Anchors at 640 px: single check failed `6355b972-e08b-8059-8008-f1051e8a558b`, single retained selection `6355b972-e08b-8059-8008-f1051e8aa63b`, multiple check failed `6355b972-e08b-8059-8008-f1051e8ac014`.
- The common part of every type: accepting a submission, one attempt per result, the repeat of a request, the unknown outcome, the recovery after a restart. Later types add a form, a check and refusals.
- Density and shapes follow the indexed board; «Следующий шаг» is the corrected button of the [text step](82-polish-text-lesson-outline.md). Reuse the shared frame, loading and control states, and the progress presentation integrated by Task 11. Keep the choice and the place of the actions when a check or refresh is pending.
- **Deviations from the boards.** `single / incorrect` `6355b972-e08b-8059-8008-f1051e8aa6a5` and `multiple / incorrect` `6355b972-e08b-8059-8008-f1051e8ac100` show «Отправить на проверку» active under a result: here it is off or removed until he returns to the answer (EX-32). Both miss «Начать сначала», which stands beside «Изменить ответ». After a technical failure «Отправить» stays active as drawn.
- No board shows the scoring text and the success condition before sending: follow C-16 and C-13 ([screens](../screens.md#requirements-with-an-interface-and-no-screen)).
- Open question, with the recommendation that applies until the answer: how the answer to an earlier version is shown ([question 38](../../../docs/business-logic/owner-questions.md#вопрос-38), apart from the form and never filled in).

## Business logic

**Actors.** The learner answers. The plugin server accepts, checks and counts. The agent prepares exercises and explains in the chat; its opinion changes no result. Pressing «Отправить» is the decision; nothing else is confirmed here.

| Rules | What this Task does |
| --- | --- |
| EX-01, EX-02, EX-09 | Shows the condition, the maximum, how points are given and when the step counts as done, before sending. The success criterion is separate from the points and exists for a maximum of 0 |
| EX-03, EX-04 | Shows the counted result and the limit from the rules of the course. Until Tasks 24 and 26 open other rules, [Task 16](16-plan-from-sources.md) refuses them, so every course has the best result and no limit |
| EX-05–EX-07 | Only formal rules give a result. The chat creates no submission and changes no points; the result stands in the step and starts no conversation |
| EX-08, EX-20 | Partial points only by a rule set in advance; then the number of correct parts is shown, not their places |
| EX-10–EX-13, EX-38, EX-39 | An empty or malformed answer is not sent, or is refused by the server without an attempt. An invalid answer, a wrong answer and a technical failure have different messages. «Отправить» is off for one option without a choice and on for several, where it shows the message |
| EX-14, EX-15, EX-46, EX-47 | The choice is saved as a draft at the times of EX-46; it stays after a wrong answer and a failure, and in the panel's memory until a save is confirmed |
| EX-16, EX-29–EX-33 | A submission keeps an unchangeable snapshot with its versions. The panel creates its identifier before sending; a double press, a network repeat and a status request use the same one, and the first accepted snapshot counts. «Не принята» is final and costs nothing |
| EX-17, EX-28 | While an answer is checked, «Отправить» is disabled and the answer cannot be sent again. Leaving the step, closing the panel or switching the chat does not stop the check |
| EX-18, EX-19 | The key never reaches the browser. The message to a wrong answer names neither the correct option nor how far it was |
| EX-21 | «Следующий шаг» works with any result and during the check |
| EX-24, EX-26 | Everything works from the keyboard. There is no timer, deadline or penalty |
| EX-27, EX-41 | An answer to an earlier version is refused without an attempt. The form of the new version starts empty and the earlier answer is shown apart from it; a choice that was not saved in time stays on the screen beside the new form |
| EX-34–EX-36 | «Исход неизвестен» is a state of the panel, not of the submission; until it is settled there is no new submission. After a technical failure the learner returns to the answer and sends it as a new submission |
| EX-40, EX-42 | A returned learner sees the state of the last submission, or the draft if it was changed since. «Начать сначала» restores the initial form and replaces the draft; attempts and points stay |
| EX-44, EX-45 | Shows the comment to a correct or a wrong answer with the result. A message about an empty answer or a format changes no shown points, best result, progress or next step |
| CHOICE-01–CHOICE-06 | One option: exactly one is correct, one can be chosen, all or nothing. Several: any number, at least one correct. Without a choice: «выберите один вариант ответа», «выберите хотя бы один вариант ответа» |
| CHOICE-07–CHOICE-09, CHOICE-14, CHOICE-17 | Several options: the maximum for the exact set, otherwise 0. An exercise may give a point for each correct choice; then any surplus choice gives 0. It changes the points, not the count, and `message` says that there is one, not which: A and C give «верно 1 из 2, есть лишний вариант» and 0 points. Success is always the exact set |
| CHOICE-10, CHOICE-15, CHOICE-16 | Options are shuffled unless their order has a meaning. The order is drawn at the first opening and by «Начать сначала»; a reload, an edit and a repeat after a failure keep it. A subset may be shown, with exactly one correct option for one choice and at least one for several |
| CHOICE-11–CHOICE-13 | The answer keeps identifiers, not numbers. A wrong answer shows the points of the attempt and the best result; «Изменить ответ» returns the form with the choice. A note to a chosen wrong option does not name the correct one |
| ATT-01–ATT-08 | A submission with a result is an attempt; correct, partial and wrong cost one. A failure, a draft, an empty answer, a hint and an unknown outcome cost none |
| ATT-17, ATT-18 | One submission of an exercise is checked at a time; it holds its place until the result |
| SCORE-01–SCORE-06 | Whole points from 0 to the maximum. Attempts do not add up; the best result counts by default |
| SCORE-11, PROG-04 | An exercise with a maximum of 0 is checked, completes the step on success and changes neither the sum nor the threshold |
| COURSE-101–COURSE-103 | A submission that cannot be read does not close the step: it counts in no points, no limit and is not active, and the step says «Одна попытка не читается и в баллы не входит». An unreadable draft gives an empty form and «Сохранённый ответ не читается». If the content or the check of a step cannot be read, the step shows its error, and attempts and points stay. A course changed by a newer plugin takes no answers: «Обновите плагин» |
| NAV-46 | Each request shows one loading indicator: a skeleton for the exercise read, or an indicator in the result area only for an answer check. The disabled submit button has no second indicator |

Proposals in this section, not confirmed by the owner: COURSE-101, COURSE-102, COURSE-103, EX-12, EX-46, EX-47, EX-18, EX-27, EX-28, EX-29, EX-30, EX-31, EX-32, EX-33, EX-35, EX-37, EX-39, EX-40, EX-41, EX-42, CHOICE-05, CHOICE-07, CHOICE-09, CHOICE-11, CHOICE-15, CHOICE-17, ATT-18, SCORE-02, RULE-13. The other rules are approved or come from the design.

Rules of the groups in other Tasks: EX-22 and the choice of an exercise type in [Task 17](17-prepare-module.md); EX-23 is a boundary of the product; EX-25 (dispute) and EX-37 (a check corrected while an answer waits) in [Task 30](30-solutions-and-corrections.md); EX-43 (history) and a limited number of attempts in [Task 24](24-attempts-limits.md); the last result and the warnings RULE-12 and RULE-13 in [Task 26](26-best-or-last.md).

**States of the form.** Full table: [exercises](../../../docs/business-logic/exercises.md#состояния-формы-и-отправки); all of it is built here except «Подтверждение» (Task 26) and «Лимит исчерпан» (Task 24).

| State | Event | New state | Attempt |
| --- | --- | --- | --- |
| Loading | Exercise read | Not filled, ready with the draft, or the state of the last submission | — |
| Loading | Read error | Read error with a retry | — |
| Not filled | A choice | Ready to send | — |
| Not filled | Leaving the group or pressing the active button | Input error | none |
| Ready to send | Submission accepted | Checking | place held |
| Ready to send | Refused: empty or malformed | Input error | none |
| Ready to send | Refused: other version | Not filled in the new version, earlier answer apart | none |
| Ready to send | Refused: another submission is being checked | Checking that one; the choice stays a draft | none |
| Ready to send, checking | Connection lost | Outcome unknown | undecided |
| Checking | Result | Correct, partially correct or wrong | one |
| Checking | No result | Technical failure | none |
| Outcome unknown | «Проверить статус»: result, failure, checking | The same state as without the loss | as above, counted once |
| Outcome unknown | Not found, or the submission cannot be read | Ready to send with a new identifier | none |
| Partially correct, wrong | «Изменить ответ» | Ready to send with the earlier choice | — |
| Technical failure | «Вернуться к ответу», an edit or «Отправить» | Ready to send with the same choice, or checking with a new identifier | none |
| Correct | «Новая попытка» | Ready to send with the earlier choice and order | — |
| Partially correct, wrong, failure | «Начать сначала» | Not filled, a new order when options are shuffled or a subset is shown | — |

**Edge cases.** A late second press after a fast check creates no second attempt: while a result is shown «Отправить» is off, and a new identifier appears only after an edit, «Изменить ответ» or «Новая попытка» (EX-32). After a refusal or a failure the next press creates it. Two panels: the second gets «уже проверяется» with the running submission; an outdated draft does not overwrite a newer one, and the learner's own choice keeps the order of options for which it was made. The plugin stops during a check: after the start the saved snapshot is checked again. The course is deleted during a check: the result is dropped. Formatting corrected while the learner answered: the answer is accepted with the number he saw.

**Different from Stepik.** No option «любой ответ верный»: an exercise needs a success criterion (PRD line 327). A note never reveals the correct option; only the full solution does, at the learner's request (PRD lines 268–270). No statistics of other learners.

## Data

Types: [practice](../../../docs/contracts/entities/practice.md); `ExerciseCheckRecord` and `ChoiceKey`: [server only](../../../docs/contracts/entities/server-only.md).

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| `ExerciseSpec` with `ChoiceForm` | `form.kind`, `options`, `shuffled`, `shownCount`, `maxPoints`, `grading`, `scoringText`, `successText`, `hasVariants` | Stored in the step version, unchangeable |
| `ExerciseCheckRecord` with `ChoiceKey` | `correctIds`, `mistakeNotes`, `correctComment`, `incorrectComment`, `checkVersion` | Stored, server only |
| `GradingRule` | `exact` for one option; `exact` or `per-part` with `pointsPerPart` for several. With `per-part` every shown subset has the same number of correct options | Stored |
| `ConditionVariantRecord` | `variantId`, `orders` with the list `options` | Stored. The variant of the draft is in force, without a draft the last one created. Created by the first reading of the version and by «Начать сначала», only when options are shuffled or a subset is shown; otherwise `variantId` is `null` |
| `DraftRecord` | `answer.optionIds`, `variantId`, `revision`, `resetFromRevision` | Stored; [Task 12](12-continue-where-left.md) owns saving |
| `SubmissionRecord` | `submissionId`, `stepVersion`, `presentationRevision`, `acceptedCheckVersion`, `variantId`, `answer`, `acceptedOrder`, `checkRound`, `state`, `failureReason`, `attemptNumber`, `result`, `gradedAt` | Stored. Accepted by one write. The result, the number of the attempt and `state: 'graded'` appear in one write, so there is no result without an attempt. `checkRound` is 1 here |
| `ClosedSubmissionRecord` | `submissionId`, `rejection` | Stored for every refusal, before the panel gets the answer; a repeat returns the same refusal without a new check |
| `CheckResult` | `points`, `success`, `message`, `comment`, `correctParts`, `assessedBy: 'formal'` | Stored with the submission |
| `ExerciseView` | `spec`, `variant`, `countingRule`, `budget`, `effective`, `warnBeforeSubmit`, `draft`, `previousAnswer`, `lastSubmission`, `unreadableCount` | Derived, part of the answer of `getStep` |

The identifier of a submission that is not settled yet lives in the `sessionStorage` of the browser tab, one entry for each step. Points, progress and passing are recalculated, never stored as truth (PROG-14).

**Change of the store.** This Task adds the tables `condition_variants`, `submissions` and `closed_submissions`, each with a strict schema, its owner and its line of the recovery ([Task 60](60-write-and-recover.md)): at the start submissions in `accepted` or `checking` are listed before the first request and checked again in the background. It adds the strict form of an exercise with a choice to `step_contents`, of its key to `exercise_checks` and of its answer to `drafts`, beside the test exercise of Task 12, raises their `v` with a translation that changes nothing, and raises `generation` of the store ([Task 54](54-safe-storage.md), [new kind of record](../../../docs/contracts/entities/persistence.md#новый-вид-записи)). Later kinds follow the [map](../map.md#boundaries-between-tasks).

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `submitAnswer` | Panel, RPC | All required: `courseId`, `stepId`; `submissionId`: UUID created by the panel; `stepVersion`: integer from 1; `presentationRevision`: integer from 0, as shown; `variantId`: any variant of this version or `null`; `answer`: `kind` and `optionIds` | `SubmissionView`: `accepted` or `rejected`; a repeat returns the state reached | A refusal is a value, not an error (table below). `dsh-learn/content-unavailable`: `record-damaged`, the submission with this identifier cannot be read, or `record-newer`, the course is read-only. `dsh-learn/invalid-input`: no UUID or an unknown `presentationRevision`. `dsh-learn/entity-not-found`: the identifier belongs to another step. `dsh-learn/wrong-step-kind`: theory. After any error the panel treats the outcome as unknown and asks `resolveSubmission` | Writes `submissions`, or `closed_submissions` for a refusal. Key of the repeat: `submissionId`; another answer with the same key is not checked |
| `resolveSubmission` | Panel, RPC | `courseId`, `stepId`, `submissionId`, all required | `SubmissionView`: the same or a later state. `rejected` with `not-found` closes the identifier for good | `dsh-learn/entity-not-found`: the step is gone or the identifier belongs to another step; `dsh-learn/invalid-input`: the stored identifier is damaged; `dsh-learn/content-unavailable`: the submission cannot be read, or the course is read-only and does not hold it. Waiting ends after each of them, and after `dsh-learn/course-not-found` and `dsh-learn/course-deleting`; a damaged submission keeps its identifier. `dsh-learn/write-failed`, `dsh-learn/storage-unavailable`: still unknown, ask again | Writes `closed_submissions` only when nothing was found. Does not start or wait for a check. Safe to repeat |
| `resetDraft` | Panel, RPC | `courseId`, `stepId`; `stepVersion`: the current version; `revision`: integer from 0, the draft that was read, 0 without a draft. `languageProfileId` is refused here: it is for code only | `ExerciseView` in its initial form | `dsh-learn/action-not-allowed`: `already-checking`; `attempt-limit` from Task 24 on, never for code and SQL. While an outcome is unknown the panel closes the button. `dsh-learn/draft-conflict` with `current`. `dsh-learn/step-version-outdated`. `dsh-learn/content-unavailable` with `record-newer`. `dsh-learn/invalid-input` | Writes `condition_variants` when a new order is due, then `drafts` with the new `variantId`. A break between the two keeps the earlier draft and its order. A repeat with the same `revision` returns the form already given, not a second order |

The source of truth is linked in Sources.

**Before the diagnostic of an installed course** `submitAnswer` and `resetDraft` answer `dsh-learn/diagnostic-required` (NAV-48); `resolveSubmission` does not check it.

**The answer of this type.** `single-choice`: `optionIds` with one element. `multiple-choice`: `optionIds` in any order. An empty list is `answer-empty`; more than one element for one option, a repeated or a not shown option, or another `kind` is `answer-format`. `rejection.issues` names each violation with its path and reason.

**Refusals in the order of their check.** Each is final, costs no attempt and closes the identifier.

| `rejection.reason` | What the panel does |
| --- | --- |
| `not-found` | Offers a new submission with a new identifier |
| `variant-unknown` | Reads the step again, then a new submission |
| `step-version-outdated` with `currentStepVersion` | Reads the step again and shows the earlier answer apart |
| `answer-empty`, `answer-format` with `issues` | Shows the message at the form and changes no indicator |
| `already-checking` with `activeSubmissionId` | Shows that submission; the choice stays a draft |

The order of all eleven reasons is fixed from the start: `attachment-not-ready` comes with Task 28, `answer-unchanged` with Task 29, `attempt-limit` with Task 24, `review-consent-required` with Task 27 and `practice-unavailable` with Task 32.

**Fields by state.** `accepted` and `checking` carry the snapshot, the earlier `effective` and `warnBeforeSubmit`, and the `budget` with the held place. `graded` adds `attempt` with the result and new `effective`, `budget`, `warnBeforeSubmit` and `metrics`. `failed` has `failureReason` and a free place, and `canRetryCheck` is `false` for formal types. With `rejected` they are `null`: the panel keeps what it shows.

**The result is written once.** If the write is not confirmed, the server keeps the result in memory and repeats the write every 5 seconds (proposal); the submission stays `checking`. A new attempt gets a number one higher than the last number of this version and than the graded attempts of the version and the unreadable submissions of the step together, so a number is never given twice.

**Unknown outcome.** The panel stores the identifier before the request. After an error or a lost connection it asks `resolveSubmission` once by itself, then by «Проверить статус» and, after a broken stream, on `opened`. It erases the identifier only after a known outcome. The overlay comes from Task 11.

**Order and events.** Acceptance, closing, the result, saving and resetting the draft of one course run in one queue, so no identifier is both accepted and closed. The server sends `submission` when the outcome changes, then `progress` when completion or points changed, and `draft` after a reset. The panel reads `resolveSubmission` on `submission`; the program, the course and the library are read again on `progress`. After `course` the step is read again and the counted result, budget and warning follow new rules without touching the choice.

**Lists:** none. The history of attempts belongs to Task 24.

**Used and extended operations.**

- `getStep` (Task 08): this Task fills the exercise of the answer, without the key, in the order of the variant. With `stepVersion` it returns an earlier version.
- `saveDraft` (Task 12): this Task adds the answer of the choice. An unfilled choice is saved too. Times as in EX-46; the next save waits for the answer to the last one; `dsh-learn/draft-conflict` shows both answers and the learner chooses.
- `watchChanges` (Task 05): this Task sends `submission`, `progress` and `draft`.

## Dependencies

- Blocking: [Continue where the learner left off](12-continue-where-left.md) supplies the draft, its saving and the restored step.
- Inherited: [Mark theory as studied and see progress](11-mark-studied-progress.md) supplies progress independent of points, the C-13 parts and the overlay of an unknown outcome; [Read a text step](08-text-step.md) the step with its condition.
- Consumed by [Prepare a module when the learner starts it](17-prepare-module.md): the same check tests the answers of a prepared exercise.

## Acceptance Criteria

- [ ] Both types are graded by the exact rules, a partial rule included: for correct A and B, choice A gives 1 of 2 without success, A and C gives 0. The browser never receives the key, and a message to a wrong answer does not name the correct option (scenario 7, EX-05, EX-18, EX-19, CHOICE-06–CHOICE-14, CHOICE-17).
- [ ] Before sending, the learner sees the maximum, the scoring, the success condition and the counted result. An exercise with a maximum of 0 completes the step on success and changes neither the points nor the threshold (EX-02, EX-03, SCORE-11).
- [ ] Normal, loading, required, checking, incorrect, check-failed and retained-selection states match the indexed boards apart from the deviations named in Scope. While an answer is pending, only the result area shows the waiting indicator and «Отправить» is disabled without a second indicator. In base Light and Dark and in `dsh-claude-style` Light and Dark, meaningful states, scales, inputs and focus reach at least 3:1 contrast by tone; buttons with readable labels and cards keep soft DSH borders and progress uses a muted solid track with an accent fill. A message about a missing choice changes no points and no next step (EX-17, EX-45, NAV-46; [design acceptance](../../../docs/agents/design-acceptance.md#what-has-to-match)).
- [ ] A result costs exactly one attempt and a failure none. A double press, a repeated request, a lost answer and a restart of DSH during the check end in one submission with one outcome (EX-28–EX-36, ATT-01–ATT-08).
- [ ] An unsent choice survives a reload and a restart and costs no attempt. The order of the options survives them too and changes only by «Начать сначала»; an exercise may show a subset (EX-14, CHOICE-10, CHOICE-15, CHOICE-16).

## Testing

- Table-driven tests of the check: both types, exact and partial rule, every subset of A, B and C, a subset with `shownCount`, a maximum of 0.
- Service tests on a temporary store: each refusal and their order; a repeat with the same and with another answer; resolving before, during and after the check; a late request with a closed identifier; a restart between acceptance and result; a repeated reset; two panels; an unreadable submission, an unreadable draft and a course of a newer plugin; a write of the result that is confirmed only at the second try.
- A test that no answer of `getStep`, `submitAnswer` or the stream contains the key, a note or a comment before a result.
- Two presses in a row with the check ending between them: one submission, one attempt.
- Component tests through `apply(ctx)`: states, keyboard, focus, the unknown outcome and its recovery from `sessionStorage`.
- On the disposable stand, extend the shared Russian fixture from [Task 79](79-stabilize-panel-loading.md) through Tasks 11 and 12 with the `CHOICE` states. Check a wrong and a correct answer, a lost connection and a restart; compare with the live boards. Exercise short and long pending states and retry without moving «Следующий шаг», dropping the choice or changing the rules of an attempt. Run `pnpm run check`.

## Out of Scope

Number and matching belong to [Answer numeric and matching exercises](22-numeric-matching.md), the other formats to Tasks [23](23-other-task-types.md) and [58](58-formulas-random-values.md). Limits and history belong to [Task 24](24-attempts-limits.md), the threshold to [Task 25](25-pass-threshold.md), the last result to [Task 26](26-best-or-last.md), full solutions and disputes to [Task 30](30-solutions-and-corrections.md).

## Preparation

### Facts from the project

- Fresh `origin/main`: `5cfbfdace7f059390b94c40eb14f8c448693a7e2`; claim reviewed at `d415a6e217b04125cb901a3474e2dea3e65e3942`. DSL-12 (`ade5edf6ac88272b0d5c4526ef1817865b76afd8`) and DSL-47 (`2757e9fb83ae549a3842599c9d00c54eea9d691d`) are still claimed on their branches. DSL-12 owns shared draft saving, restoration, and the new exercise records and `getStep` base ([Task 12, lines 29–41](12-continue-where-left.md#L29-L41)). DSL-47 overlaps shared storage generation and Host composition; it is not an additional `Blocked by` entry. The [Task-local map](../../dsh-learn-roadmap-21/map.md) records the inspected overlaps and the exact non-overlapping candidate paths.
- [PRD §9.1](../../dsh-learn/prd.md#91-проверка-заданий), [§9.2](../../dsh-learn/prd.md#92-теория-и-практика-по-ориентиру-stepik) and [§11, scenario 7](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) distinguish deterministic results from chat, scoring text from the success condition, and zero points from failure. The [CHOICE rules](../../../docs/business-logic/exercises.md#L164-L197) and [practice contract](../../../docs/contracts/entities/practice.md#L34-L80) define the two forms and grading. CHOICE-14 (an extra selection gives zero in per-part grading) was approved on 2026-12-24. `exact` and `per-part` are contract inputs; neither the form nor the grader invents a fallback rule.
- [Form items](../../../docs/contracts/entities/practice.md#L119-L140) carry stable IDs and Markdown, in presentation order. [Validation](../../../docs/contracts/exercises.md#L254-L289) distinguishes `answer-empty` from `answer-format` and from a graded wrong answer. [The key](../../../docs/contracts/entities/server-only.md#L43-L54) is Host-only; compare with the correct *shown* IDs. A choice form is not a draft, and a pending submission is not an attempt ([glossary](../../../GLOSSARY.md#language)). [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#L5-L15) governs confirmed write, recovery and invalidation; these are not part of a pure check. No new glossary entry or ADR is needed.
- The [design index](../screens.md#L20-L37) has 38 CHOICE states. Opened all 34 available archive originals and the C-03, C-13 and C-16 sheets; the [exact state matrix and four outstanding files](../../dsh-learn-roadmap-21/map.md#design-evidence) distinguish design input from runtime checks. The archived pending-check button shows a spinner; [Task acceptance](#acceptance-criteria) and NAV-46 require one in the result area instead. Wrong results keep the selection and distinguish attempt points from the best result; keep the stated deviations for Send and Start over. The prototype footer is not product UI.
- Installed client primitives `0.3.0-rc.4`, `lib/types/client/index.d.ts:18,24,32–36` and `Checkbox.d.ts:1–24`: Button, Pill, Switch and Checkbox are public, but no public Radio/RadioGroup was found there; Checkbox's label is a string, not rendered Markdown. Keep native input semantics and DSH tokens with a Learn-owned radio and, where needed to retain a rich label, a native checkbox; do not flatten the approved option content or introduce a parallel toolkit. The [existing safe renderer](../../../packages/learn/src/client/reading/safe-markdown.tsx#L18-L50) is a source to reuse through the reading module, not a reason to modify it in an early slice. No runtime accessibility result is claimed.
- **Independent after spec/ticket approval:** the isolated single/multiple choice form and each pure Host slice (answer validation plus grading; option selection plus ordering). They have different new paths, load no server key in the browser, and do not touch current shared sources. **Gated by DSL-12:** persisted variants/drafts, `getStep`, `saveDraft`, `resetDraft`, `submitAnswer`, `resolveSubmission`, RPC, recovery and shared fixture/composition. Shared files overlapping DSL-47 also wait for its confirmed result. No provisional API, production double, schema/generation change, composed panel or product claim before those gates.

### Decided by Dot

- 2026-12-30 UTC — **Open to the owner:** put maximum, scoring and the distinct success condition as three lines inside the existing card, after the options and before Send. Reuses C-16/C-13 and EX-01/02/09; the placement is reversible and changes neither grading nor the board. The alternative was to add the rules below the card, farther from Send.
- 2026-12-30 UTC — Use the existing DSL-80 Worker batch export (`run.py`/`browser.js`) only for the four missing 1440 px `task-fetch` boards. Its operation is documented in [DSL-11's receipt](11-mark-studied-progress.md#L257-L268), but no accessible runner or exact saved original was found in the permitted evidence locations, and the standard export timed out or reported a suspended tab. Leave these exact IDs open for the dependent integration; they do not block preparation, spec or isolated forms. No substitute boards, new environment, repeat of the failing method, or data/profile access.
- Existing Task recommendations stay as such. [Question 38](../../../docs/business-logic/owner-questions.md#L215-L221) already has an interim rule: show the previous answer separately, never fill the new form with it. DSL-12 owns the shared behavior; reuse its confirmed result and keep any unresolved presentation detail out of the independent forms. No new decision on retry timing, answer/draft contract or product scope was made in this step.

### Owner answers

- 2026-12-30 10:26:54 UTC (13:26:54 MSK) — «Да, давай запусти, начни делать то, что ты можешь делать». This authorizes only the independent work in the parallel start. The integration gate and the existing prohibitions remain.
- 2027-01-02 00:09:40 MSK (2027-01-01 21:09:40 UTC) — «Да, добавить поле». G4/06 may expose the existing persisted `presentationRevision` on the public `SubmissionView`. A restored failure must retry with the exact revision of its submitted form, selection and order, even when the older confirmed draft belongs to another variant; it must never assume the current revision. This is a read projection and contract change only, not a change to storage, grading or G3 recovery.

## Comments

- 2026-12-30 — Claimed on `task-dsh-learn-roadmap-21` from `origin/main` at `5cfbfdace7f059390b94c40eb14f8c448693a7e2`. Limited readiness only. At 10:26:54 UTC (13:26:54 MSK), the owner confirmed starting both Tasks in parallel only for independent work: «Да, давай запусти, начни делать то, что ты можешь делать».
- 2026-12-30 — Independent slices for preparation and the Task-local ticket map: isolated single- and multiple-choice forms and their local selection behavior; pure answer validation, exact and partial grading, and option ordering/subset selection with explicit inputs. No production wiring, storage, transport or shared-fixture changes in these slices. This claim does not start implementation.
- 2026-12-30 — `Blocked by: 12` remains the gate for integration: the shared draft contract, `getStep`/`saveDraft`/`resetDraft`, submission and recovery, persistence, RPC and end-to-end fixture wiring wait for DSL-12's confirmed result. No schema-generation, shared-store or draft/RPC changes, nor shared fixture/composition changes that overlap DSL-12 or DSL-47, before the corresponding results are confirmed. DSL-47 is an overlap constraint, not a new tracker blocker. Keep any temporary test doubles out of production. Record these gates in Preparation and the Task-local map, not in the roadmap.
- 2026-12-30 — Native `ordinary`: `openai-codex/gpt-6.2-sol`, `high`, confirmed at launch under the owner's temporary route override until actual DT Gateway capacity windows. Prescribed efforts: `complex` and `reviewer` Sol `xhigh`, `implementer` Sol `high`, `researcher` Terra `medium`, `simple` Luna `low`. No subagent routes were requested in the claim.
- 2026-12-30 — Preparation recorded with the [preliminary slice map](../../dsh-learn-roadmap-21/map.md), exact evidence and the four deferred desktop loading originals. Native `complex`: `openai-codex/gpt-6.2-sol` `xhigh`, readback confirmed. Two read-only `researcher` calls requested `openai-codex/gpt-6.1-terra` `medium`; no implementer or reviewer. No spec, tickets, product changes or stand. Dot reads the preparation and map before the spec step.
- 2026-12-30 — Focused preparation check (`python3`, scoped links, Git path intersection and indexed PNGs) found a wrong DSL-11 link, corrected it and passed on rerun (exit 0). Seven reserved early paths have zero matches; 34 CHOICE originals, three sheets and four missing IDs are in the ignored `design/prepare-originals.tsv`, SHA-256 `70f0032ec394fdd604b070cb5d41f6d5faae26195b8deaf645d1f99038af1df3`. First output and rerun are retained under `design/prepare-verification*`; no product or aggregate check was run.
- 2026-12-30 — Accepted Preparation and preliminary map at `87f2f98025fd4b6547d5e56847ffcb0e02459699`; fresh `origin/main` is `5cfbfdace7f059390b94c40eb14f8c448693a7e2`. [Specified the whole Task](../../dsh-learn-roadmap-21/spec.md) on the existing seams. The three pre-send lines inside the card are approved. A/B/C have disjoint write sets and wait for ticket approval; D–G require DSL-12, and only overlapping files also wait for DSL-47's confirmed result and current base. The four exact desktop loading originals remain with G. Native `complex`: `openai-codex/gpt-6.2-sol` `xhigh`, readback confirmed. No new decisions outside scope, questions, tickets, code, exports or stand runs. Dot reads the published spec before `/to-tickets`.
- 2026-12-30 — G1's second locked aggregate, at `26931a2013a14c2979c82ae7cd42a43c3b2597d4`, built successfully but failed in the Node suite: two mutable-document links in this Task cited lines, and the unchanged package archive test exceeded its existing 5-second timeout. Result: 3,397 passed, 2 failed, 3 skipped, exit 1; offline stand helpers not reached. Retained `.local/task-runs/dsh-learn-roadmap-21/g1/aggregate-build-fix.*`. The Task's links now cite sections; use the [documented reduced-worker precedent](../../../docs/agents/task-runs.md#verification-examples) for a corrected aggregate without changing or skipping any test, timeout or threshold.
- 2026-12-30 — [G1 confirmed, 3/7 tickets resolved](../../dsh-learn-roadmap-21/map.md). Integrated the isolated form (01), pure grader (02), and explicit-entropy option selector (03). Spec and Standards each reviewed the integrated change once, then closed their findings on the corrected diff in a targeted recheck. Four implementer launches used `dt-gateway/gpt-6.2-sol` `high` (three tickets, one correction); two reviewer launches and their follow-ups used `dt-gateway/gpt-6.2-sol` `xhigh`. No alternate route.
- 2026-12-30 — The corrected aggregate on `f278ca54087aaa979fe4b4da507488a4a334326c`, `origin/main` `5cfbfdace7f059390b94c40eb14f8c448693a7e2`, passed, exit 0. Command: `mkdir -p -- "$HOME/.local/state/dsh-learn" && VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`. Node 24.22.3, pnpm 11.9.0. Types, lint, formatting and build passed; Node/client: 155 files, 3,399 passed (including 9, 27 and 30 for G1), 3 skipped, 100% branches (11,152/11,152); offline stand helpers: 9 files, 174 passed. Retained `.local/task-runs/dsh-learn-roadmap-21/g1/aggregate-links-workers.{meta,stdout,stderr,exit}`. The subsequent receipt commit changes only this Task, the map and ticket records. No shared wiring, schema/storage/RPC, fixture, live stand, port or deferred-original work. `Blocked by: 12` remains; 04–07 were not started.
- 2027-01-01 — **Disposable stand reservation: `43180` for DSL-21.** Fresh main at `8203b0bd9b9ee65e6e4b90066a23de04f0e34d87` resolves DSL-12, formerly on this port, and DSL-47. The remaining claimed DSL-86 reserves `43186`; no active reservation for `43180` or listener was found. The Task's canonical disposable root was absent. Reserve for the Task run, including while stopped. G2 changes the Host entry and native inventory: use one isolated activation, no model, fixture, browser or product QA. PR195 arrived unchanged through the ordinary main merge; no exports.

### G2 confirmed

- 2027-01-01 — [Ticket 04 resolved; 4/7](../../dsh-learn-roadmap-21/map.md). On main `ebd2721644829b395023e1e80d2d972f12a66f0f` (including DSL-12 `8203b0bd9b9ee65e6e4b90066a23de04f0e34d87`, DSL-47 and PR195), native choice read/save/reset now uses the existing draft and course write scope, strict generation 21, confirmed variants and preservation. No UI, shared fixture or submission lifecycle work. The initial focused check passed 407 tests; subsequent corrected focused checks passed 168 Node + 8 Client, then 188 on the coverage correction. [Ticket receipt](../../dsh-learn-roadmap-21/issues/04-restore-and-reset-choice-draft.md#comments) records the exact runs and first failures.
- Packed activation on `1f0c2917728d23d2b0d43d57c4973eb754efa810`: the one start, status and stop on 43180 all exited 0; `dsh-learn-b0471a47ef93.tgz`, ready HTTP 401 without auth, no post-stop listener. The independent probe recorded HTTP 401 with exit 1 by its non-2xx criterion. Initial stale-base precheck had refused before launch. The subsequent corrections did not change entry registration or inventory. The owned stopped profile and sanitized receipts are retained; no reset, model, browser, product QA or T5.
- Spec and Standards reviewed once in parallel, then the same reviewers checked the correction deltas. Both major defects closed: semantic draft damage now preserves the original before replacement, and malformed future condition variants cannot authorize deletion. Evidence gaps for first reset interruption and legacy generation 20 → 21 closed. The nonblocking formal result projection, including the successful reset response, remains in 05. Routes: two implementers `dt-gateway/gpt-6.2-sol` `high` (correction executor continued), two reviewers `dt-gateway/gpt-6.2-sol` `xhigh`, one activation executor `dt-gateway/gpt-6-luna` `low` (continued after precheck); no fallback.
- First aggregate at `1f0c2917` exited 1 (362 failures caused by generated RPC, native inventory and future-record expectations). Second aggregate at `b3ced9af` passed 4,058 tests with three skips but exited 1 at the unchanged branch floor (98.86% vs 100%). Both failures and the coverage report are retained separately; no gate or threshold was weakened.
- Corrected aggregate at `a9cdc4ee4679d9cf6a8666a12e5eb35b88bdeb6f`, base `ebd2721644829b395023e1e80d2d972f12a66f0f`, exited 0. Command: `mkdir -p -- "$HOME/.local/state/dsh-learn" && VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" timeout --signal=TERM --kill-after=20s 25m pnpm run check`. Types, lint, formatting and build passed; Node/Client: 171 files, 4,064 passed, 3 skipped, branches 15,714/15,714 (100%); offline stand helpers: 9 files, 183 passed. Node/Client took 169.95 seconds. Retained `.local/task-runs/dsh-learn-roadmap-21/g2/aggregate-coverage-fix.{meta,stdout,stderr,exit}`. The receipt commit changes only this Task, the map and ticket 04.
- `Blocked by: 12` stays recorded and the Task remains `claimed`. Next is G3/05 as a separate step; 05–07 were not started. The four missing originals stay in 07; no export was run.

### G3 confirmed

- 2027-01-01 — [Ticket 05 resolved; 5/7](../../dsh-learn-roadmap-21/map.md). On main `ebd2721644829b395023e1e80d2d972f12a66f0f`, native submit/resolve uses the existing course write scope and generation 21. Same-ID replay, durable missing-ID closure, acknowledgement-only attempts, confirmed result projection (including reset), and recovery of accepted/checking submissions on fresh Host starts against the same SQLite profile are verified. Final affected focused suite: 215 passed, exit 0. No panel or shared fixture change. [Ticket receipt](../../dsh-learn-roadmap-21/issues/05-submit-resolve-and-recover-choice.md#comments) gives rule-to-test traces and exact receipts.
- Packed activation on `6d15cfe15ea40fede6a8302c7711aa3754fc4147`: one ordinary start on the Task-owned disposable 43180 profile, exit 0 (28.336 seconds), archive `dsh-learn-3019ddf45e0a.tgz`, ready HTTP 401 without auth. Guarded stop and status exited 0; namespace process and listener absent. Later fixes did not change activation wiring. Sanitized `.local/task-runs/dsh-learn-roadmap-21/g3/activation/`; no reset, model, fixture, browser or T5.
- Spec and Standards reviewed once in parallel; the same reviewers rechecked correction deltas. All in-scope findings closed, including dual-table UUID classification, independent ACK fences, historical projection, feedback, replay, generated descriptors and learning during numbered-recovery refusal. Changed-check grading under EX-37 stays in Task 30. Routes: three implementers `dt-gateway/gpt-6.2-sol` `high` (one scoped continuation), two reviewers `dt-gateway/gpt-6.2-sol` `xhigh` with targeted follow-ups, one activation executor `dt-gateway/gpt-6-luna` `low`; no researcher or fallback.
- First aggregate exited 1 on the old exact mounted method list (341 failures); second exited 1 at ESLint; third passed 4,090 tests (three skips) but exited 1 at 99.88% branch coverage. The technical recovery method used the 19 exact LCOV misses rather than repeating an unchanged gate. All failed outputs are retained separately in `.local/task-runs/dsh-learn-roadmap-21/g3/`; no requirement or threshold was weakened.
- Corrected aggregate at `1fa870572bda3bf8f311f406ee30a040de0390ec`, base `ebd2721644829b395023e1e80d2d972f12a66f0f`, exited 0. Command: `mkdir -p -- "$HOME/.local/state/dsh-learn" && VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" timeout --signal=TERM --kill-after=20s 25m pnpm run check`. Types, lint, formatting and build passed; Node/Client: 172 files, 4,101 passed, 3 skipped, branches 15,998/15,998 (100%); offline stand helpers: nine files, 183 passed. Node/Client took 182.47 seconds. Retained `.local/task-runs/dsh-learn-roadmap-21/g3/aggregate-coverage-fix.{meta,stdout,stderr,exit}`. The receipt commit changes only this Task, the map and ticket 05.
- `Blocked by: 12` stays recorded and the Task remains `claimed`. Next is G4/06 as a separate step. No 06–07, T5, export, PR or main merge in G3. The owned stopped disposable profile and task-specific worktrees remain intact under the resource-retention rules.

### G4 confirmed

- 2027-01-02 MSK — [Ticket 06 resolved; 6/7](../../dsh-learn-roadmap-21/map.md). The lesson panel uses the existing draft, read and stream owners. The mounted tests cover one stored ID, same-ID reconciliation, no late double send, save-independent submission, edition and variant retention, pending/unknown/failure states and separate confirmed scores. See the [ticket's rule-to-test evidence](../../dsh-learn-roadmap-21/issues/06-compose-choice-outcomes.md#comments).
- The [owner's decision](#owner-answers) was committed at `e6830b46510513bea1d0be09c8d39eb054b004b8` before code. The public projection in `f6c44a878961459ff29ab7e886b35f1c83cd5c5d` supplies the exact persisted `presentationRevision`, or null for a rejection. The restored failure regression verifies retry with the failed form's order, choice, variant and edition, a fresh stored ID and an unchanged best result despite the older draft. Storage, grading, G3 recovery, and entry registration are unchanged; no activation was required.
- Spec and Standards reviewed once in parallel, and the same two reviewers closed the findings in targeted rechecks. Routes: two implementers `dt-gateway/gpt-6.2-sol` `high` (one correction executor continued), two reviewers `dt-gateway/gpt-6.2-sol` `xhigh` with targeted follow-ups; no researcher, activation executor or fallback. Final focused results: Client 561 passed, branches 3,184/3,184; Node/Remote 38 passed, scoped Host projection branches 65/65; both exit 0.
- The first locked gate passed 4,119 tests, skipped three, and exited 1 at 99.40% branches; the initial lints and focused failures are retained separately in `.local/task-runs/dsh-learn-roadmap-21/g4/`. The corrected gate at `5f913df2d7eab8f6a9c8b39d28dc1e98d9238757`, base `ebd2721644829b395023e1e80d2d972f12a66f0f`, exited 0. Command: `mkdir -p -- "$HOME/.local/state/dsh-learn" && VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" timeout --signal=TERM --kill-after=20s 25m pnpm run check`. Types, lint, formatting and build passed; Node/Client: 172 files, 4,172 passed, three skipped, branches 16,532/16,532 (100%); offline stand helpers: nine files, 183 passed. Node/Client took 240.52 seconds. Exact evidence: `.local/task-runs/dsh-learn-roadmap-21/g4/aggregate-native-pin.{meta,stdout,stderr,exit}`. The receipt commit changes only this Task, the map and ticket 06.
- `Blocked by: 12` remains recorded; the Task is `claimed`. No 07, T5, stand start, original retrieval, PR or main merge in G4. The retained disposable profile was not altered and has no listener on 43180. Owned worktrees and evidence remain protected under the resource-retention rules. Start 07 only after Dot reads this receipt.

### G5 whole-Task correction scope

- Dot authorized one targeted correction of confirmed contract violations in 04–06, after both final reviews on `ebd27216...0c8be150` found production gaps despite the passing G5 fixture gate. The queued correction and the interactive decision are the same assignment, not two runs. Keep the approved specification and EX-04, existing public APIs, data and recovery fences. Do not introduce future attempt policy or a new timer policy, or retry writes with unknown acknowledgement. Return the changed lines to the same final reviewers and run the complete unchanged gate before confirming 7/7. No T5 or PR yet. [Findings and G5 evidence](../../dsh-learn-roadmap-21/issues/07-verify-choice-on-the-shared-fixture.md#whole-task-review-at-ebd272160c8be150).
- The later scope clarification limits that same correction to tickets 04 and 06. Preserve the 07 fixture and passing G5 receipt. The repeated definite result-write refusal belongs to 05 and is not authorized for correction in this pass; do not silently close that finding or conflate it with retrying an unknown acknowledgement. The same final reviewers must state the disposition of all findings before 7/7 can be confirmed.
- Integrated `bc356a92636598001051b64e9a5a640cfdfa6f8b` on main `ebd2721644829b395023e1e80d2d972f12a66f0f`. Native reopen proves first choice-variant issue, save and reset against the prior publication after the exact cleanup refusal, and retains the unpublished record. Mounted witnesses prove fresh same-version learning facts without moving the shown pin, stable checked selection against a competing draft, reset without a false checking message and the EN/RU unlimited-attempt notice. Focused gates exited 0: Node 106 tests in five files, scoped Reading branches 144/144; Client 568 tests in 19 files, branches 3,205/3,205. Exact red, intermediate failures and final receipts are in `.local/task-runs/dsh-learn-roadmap-21/g5/whole-correction/`. The one-line Host entry change adjusts an input to an already-mounted Reading service; plugin registration, dependencies, readiness mechanism and RPC mounting are unchanged. The native Cordis reopen exercises this binding; no packed activation or T5 is required for the correction. The 07 fixture and 05 result-write implementation are unchanged.
