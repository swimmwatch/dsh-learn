# 29: Revise open work and keep the best result

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 26, 28

**Issue:** #47

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1 (lines 318–334), §9.3 (lines 368–376), §9.5 (line 403); [open work](../../../docs/business-logic/open-work.md#доработка-и-лучший-результат): REV, OPEN-30; [attempts and points](../../../docs/business-logic/attempts-scores-progress.md): SCORE-05–SCORE-09, SCORE-20, SCORE-21, SCORE-24, RULE-12, RULE-13, [HIST](../../../docs/business-logic/attempts-scores-progress.md#история-попыток); contracts [`saveDraft`](../../../docs/contracts/exercises.md#savedraft), [`submitAnswer`](../../../docs/contracts/exercises.md#submitanswer), [`listAttempts`](../../../docs/contracts/exercises.md#listattempts); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md), [handoff Note 7](../../design-workflow-2026-11-12/final-handoff.md#handoff-note-7)

**Designs:** GRADE-REVISION

**Owns:** screens GRADE-REVISION; rules REV

**Shares:** rules SCORE, HIST

**Tickets:** about 5–6.

## Context

A learner can submit an open work as a text or a file and gets a judgement by criteria. After that the step only shows the result: there is no way back into writing. A revision is a new attempt with its own draft. It is not an edit of the submitted work and not a change of the exercise, and an earlier success may still be the counted result while the new work is written and checked.

## Goal

The learner improves an answered open work as often as the limit allows, always sees which result counts, and never loses an earlier work, its judgement or the completion of the step by starting a revision.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- «Доработать ответ» after an incomplete result and «Новая попытка» after a success; the draft of the revision; the previous answer beside it, read only; the counted result during writing, checking and failure.
- Revisions as text after text, file after text, text after file and file after file. The attachment behaves as in [Task 28](28-file-answers.md), the check as in [Task 27](27-agent-graded-text.md).
- Both counting rules of [Task 26](26-best-or-last.md): the best and the last result, with its warning before sending.
- The group `GRADE-REVISION`: A08 and the combined boards. Anchors at 640 px: revision with history A08 `6355b972-e08b-8059-8008-f1051e89a7e1`, after success A08-best-preserved `6355b972-e08b-8059-8008-f1051e89a9e9`, after a file A08-best-file `6355b972-e08b-8059-8008-f1051e89c975`, revision by file `6355b972-e08b-8059-8008-f1051e89a97e`, file chosen over a text draft `6355b972-e08b-8059-8008-f1051e8a5525`, checking a revision `6355b972-e08b-8059-8008-f1051e8a1313`, checking with the best kept `6355b972-e08b-8059-8008-f1051e8a5284`, repeated check `6355b972-e08b-8059-8008-f1051e8a12bb`. The other counterparts are found by name in the [state index](../../design-preparation-2026-11-17/handoff-state-index.json). Match the density and shapes of the board; only the palette differs. The layout follows the width of the panel.
- The texts of the boards about an AI teacher are replaced as in Task 27 (OPEN-39). The boards show the best result. For the counting of the last result no board of open work exists: use the parts of C-13 and the warning of Task 26.
- The same answer is not accepted again without a change (OPEN-30, owner, 2026-12-24). The board A08-best-preserved shows «Отправить на проверку» as active for an unchanged text; the button stays active, and pressing it shows the message instead of a new attempt.

## Business logic

**Actors.** The learner starts a revision, writes and submits. The reviewer of Task 27 judges the new work alone. The plugin server counts by the rule of the course.

| Rules | What this Task does |
| --- | --- |
| REV-01 | A revision is a new attempt with a draft of its own. The earlier answer and its judgement stay, read only |
| REV-02 | The action is «Доработать ответ» after an incomplete result and «Новая попытка» after a success |
| REV-03 | The draft starts with the text of the last submission. After a submitted file it starts with the saved text or an empty field |
| REV-04 | A new draft changes neither the counted result nor the completion of the step |
| REV-05, OPEN-07 | While a revision is checked the earlier result counts, and no points are shown for the new work |
| REV-06, SCORE-06, SCORE-07 | With the best result a weaker revision lowers no points and takes no completion away. The step is complete if any attempt of this version succeeded, even if its points are not the highest |
| REV-07, SCORE-08, SCORE-09 | With the last result a weaker revision replaces the earlier one, points and success alike. Last is the attempt with the highest number, in the order of acceptance |
| REV-08 | The new judgement belongs to the new submission only. Points for criteria of different attempts are never combined |
| REV-09 | A text may follow a file and a file may follow a text |
| REV-10, ATT-13 | With no attempt left the draft of the revision is still saved and can be edited; sending is off with the reason |
| OPEN-30, OPEN-20 | An answer equal to any graded attempt of this version is refused without an attempt: a text is compared without spaces at its ends, a file by its checksum. The panel asks to change the answer or to dispute the result in the chat, and the draft stays. After a technical failure the same answer is accepted |
| OPEN-32, OPEN-38 | A revision is judged by the model that is the default of DSH at that moment, so two attempts may have different reviewers. The model stands beside each result and in the history |
| ATT-04, SCORE-13 | A technical failure of a revision or of its attachment costs nothing; the earlier result counts |
| ATT-20 | After a success new works may be sent while there are attempts |
| RULE-12, RULE-13 | With the last result a warning comes before sending if the step is complete or has points. Without the confirmation nothing is sent |
| SCORE-05, SCORE-20, SCORE-21, SCORE-24 | The step shows the counted points and beside them the last ones if they differ, and names the attempt that completed the step if it is another one. Equal points: the successful attempt is the best, then the later one |
| HIST-01–HIST-04, HIST-07, HIST-08, HIST-10 | The previous answer opens in full, from the newest to the older ones, with the best and the last attempt marked. Reading starts no check and leads back to the same draft |
| EX-40 | A learner who returns sees the draft of the revision if it differs from the last submission, otherwise the state of that submission |

Proposals in this section, not confirmed by the owner: EX-40, OPEN-38, OPEN-20, REV-03, REV-10, HIST-04, SCORE-09, SCORE-21, SCORE-24, RULE-13. The other rules are approved or come from the design.

All rules of the group REV are implemented here. The rules of the groups SCORE and HIST belong to [Task 26](26-best-or-last.md), [Task 25](25-pass-threshold.md) and [Task 24](24-attempts-limits.md); this Task applies them to open work.

**States.**

| State | Event | New state | Counted result |
| --- | --- | --- | --- |
| Result of attempt N | «Доработать ответ», «Новая попытка» | Draft of the revision | earlier |
| Draft of the revision | Leaving the step, reload, restart | An edited draft is kept. One equal to the last submission is no edit, and the result is shown again (EX-40) | earlier |
| Draft of the revision | «Отправить на проверку» for an unchanged answer | Draft with the request to change it or to dispute the result | earlier |
| Draft of the revision | Submission accepted | The revision is checked | earlier |
| Draft of the revision | Refused, or the warning declined | Draft with the reason | earlier |
| Revision checked | Result N+1 | Partial, not passed or passed | by the rule of the course |
| Revision checked | Technical failure | Failure: repeat the check or edit and send anew | earlier |
| Revision checked | Connection lost | Outcome unknown, resolved as in Task 27 | earlier |

**Calculation.** Two criteria of 1 point, success is 2 of 2.

| Attempt | First, second criterion | Best | Last |
| --- | --- | --- | --- |
| 1 | 0, 0 | 0, not complete | 0, not complete |
| 2 | 0, 1 | 1, not complete | 1, not complete |
| 3 | 1, 1 | 2, complete | 2, complete |
| 4 | 1, 0 | 2, complete | 1, not complete |

If attempt 1 gave only the first criterion and attempt 2 only the second, the best result is 1, not 2.

**Edge cases.**

- The button pressed twice, or in two panels, opens the same draft. A draft that was already edited is not overwritten by the text of the last submission.
- The last submission failed: the draft continues from it, while the previous answer beside it is the last attempt with a result.
- The unchanged answer equals not the last but an older graded attempt: it is refused too.
- A revision with another file gets a new `attachmentId`; the same file under a new name or identifier is still the same answer; the copy of the earlier submission stays, because that submission names it.
- The counting rule changes during a check: the result is counted by the rule in force when it is shown (RULE-05).
- A new version of the exercise appears while a revision is written: the form of the new version is empty and the earlier text stands apart. There is no «Доработать ответ» for an attempt of an earlier version.

**Different from Stepik.** A reviewed work is sent there once; here revisions are free within the limit of the course (PRD line 370).

## Data

This Task stores no new kind of record, because a revision is a draft and then a submission of the existing kinds.

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [DraftRecord](../../../docs/contracts/entities/practice.md#draftrecord) | One draft per version: `answer` with `mode`, `text`, `attachmentId`; `revision` | Stored; starting a revision writes it only if its content differs from the saved draft |
| [SubmissionRecord](../../../docs/contracts/entities/practice.md#submissionrecord) | A new record per revision with its own `submissionId`, `answer`, `acceptedOrder`, `attemptNumber`, `result` | Stored; the earlier records do not change |
| [EffectiveResult](../../../docs/contracts/entities/practice.md#effectiveresult) | `points`, `completed`, `bestAttemptNumber`, `lastAttemptNumber`, `lastPoints`, `completedByAttemptNumber` | Derived from the attempts and the counting rule |
| [ExerciseView](../../../docs/contracts/entities/practice.md#exerciseview) | `draft`, `lastSubmission`, `effective`, `budget`, `countingRule`, `warnBeforeSubmit` | Derived; enough for the screen of a revision without the history |

That a draft is a revision is not stored: it follows from an attempt with a result in the same version.

## Contract

This Task owns no operation, because a revision is written, sent and read by the operations of exercises.

**Used and extended operations.**

- `saveDraft` ([Task 12](12-continue-where-left.md)): starts the revision. The panel takes the text of `lastSubmission.answer`; after a file it takes the text of the saved draft, or an empty one, with `mode: 'text'` and no attachment. It then saves by the usual rule of autosave. `dsh-learn/draft-conflict` shows both texts and the learner chooses.
- `submitAnswer` ([Task 21](21-choice-exercises.md)): a new `submissionId`. While the revision is `accepted`, `checking` or `failed`, the answer carries the earlier `effective`; with `graded` it carries the new one, `budget`, `warnBeforeSubmit` and `metrics`. This Task adds the refusal `answer-unchanged`, the seventh in the order: after `attachment-not-ready`, before `already-checking` and `attempt-limit`. Like every refusal it is final, closes the identifier and costs no attempt.
- `retrySubmissionCheck` ([Task 27](27-agent-graded-text.md)): repeats the check of the revision. A newer accepted revision closes the earlier failed one (`newer-submission`).
- `getStep` ([Task 08](08-text-step.md)): supplies draft, last submission and counted result after a reload.
- `uploadAttachment`, `getAttachment` ([Task 28](28-file-answers.md)): unchanged.
- `listAttempts` ([Task 24](24-attempts-limits.md)): «Предыдущий ответ» needs it only if the last submission has no result; then the panel reads one attempt. The history is read by its own rules, 20 at a time.

**Lists:** none of its own.

**Events.** `submission`, then `progress` when points or completion changed. After `progress` the panel reads the step again, because the warning and the best attempt may have changed.

## Dependencies

- Blocking: [Answer open work with files](28-file-answers.md) supplies the states of a file answer and the life of the saved copies.
- Blocking: [Count the best or the last result and continue](26-best-or-last.md) supplies the counting rule, the counted result and the warning before sending.
- Inherited: [Submit open text work checked by the agent](27-agent-graded-text.md) supplies the unchangeable submission, the judgement by criteria and the repeat of a check.
- Not blocked by [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md): a review changes the result of the same attempt, a revision makes a new one.

## Acceptance Criteria

- [ ] «Доработать ответ» or «Новая попытка» opens one draft with the text of the last submission. The earlier work and its judgement stay readable and unchanged. An edited draft survives a reload and a restart; one that was opened and not edited shows the result again (REV-01–REV-04, REV-10, EX-40, HIST-10).
- [ ] The four attempts of the calculation give the counted points and the completion of both columns. Criteria of different attempts are never combined (REV-06–REV-08, SCORE-06–SCORE-09).
- [ ] While a revision is written, checked, failed or unresolved, the earlier result counts and stays visible; a failure of the check or of the attachment costs no attempt (REV-05, ATT-04, SCORE-13).
- [ ] A text may follow a file and a file a text. With the last result the warning comes before sending, and declining it sends nothing. An unchanged text or file is refused without an attempt, but accepted after a technical failure (REV-09, OPEN-30, RULE-12, RULE-13).
- [ ] The states match `GRADE-REVISION`, the variants after a success and with the best kept included. Counted, last and maximum points stand apart; each request has one loading indicator, and borders, state and focus have at least 3:1 contrast in all four themes (SCORE-20, SCORE-24, NAV-46).

## Testing

- Table-driven tests of the counted result: the table above for both rules, equal points, a success with fewer points than another attempt, a result that arrives after a newer submission was accepted.
- Service tests on a temporary store: a revision accepted, failed, repeated, resolved after a restart; the limit reached during a revision; an unchanged text, one with other spaces at its ends, the same file with a new identifier, an answer equal to an older attempt, to a failed one and to an attempt of an earlier version; a copy of an earlier submission that stays after another file is attached.
- Component tests through `apply(ctx)`: the four orders of text and file, a double press, two panels, an edited draft that is not overwritten, the last submission without a result, the warning; keyboard, focus and the four themes.
- On the disposable stand with the model: a partial work, a better revision and a weaker one, with a reload in between; compare with the `GRADE-REVISION` snapshots. Run `pnpm run check`.

## Out of Scope

The review of an existing grade and new versions of criteria belong to [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md) and [Change the plan and adapt the course](19-plan-changes.md). Comparing two works side by side and marking the differences are not delivered. Changing the limit belongs to [Limit and count attempts](24-attempts-limits.md).
