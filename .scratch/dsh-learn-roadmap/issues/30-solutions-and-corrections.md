# 30: Ask for the full solution and correct a wrong check

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 19, 20, 26, 27

**Issue:** #48

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §7.3 (lines 205–219), §8.2 (lines 266–273), §9.1 (lines 318–334); PRD §11 scenarios 6 (line 431), 21 (line 446); [full solution](../../../docs/business-logic/open-work.md#полный-разбор): SOL; [review of a wrong check](../../../docs/business-logic/open-work.md#пересмотр-ошибочной-проверки): REGR; [versions of an exercise](../../../docs/business-logic/open-work.md#версии-задания): VER; [help of the teacher](../../../docs/business-logic/teacher-help.md): TEACH-14–TEACH-23, TEACH-62–TEACH-64; [plan and modules](../../../docs/business-logic/plan-and-modules.md): ADAPT-21–ADAPT-23; contracts [`learn_solution_read:full-solution`](../../../docs/contracts/exercises.md#learn_solution_readfull-solution), [`learn_solution_read:dispute`](../../../docs/contracts/exercises.md#learn_solution_readdispute), [`learn_regrade_propose:attempt`](../../../docs/contracts/exercises.md#learn_regrade_proposeattempt), [`learn_regrade_propose:check`](../../../docs/contracts/exercises.md#learn_regrade_proposecheck), [what the chat shows](../../../docs/contracts/conventions.md#что-видно-в-чате)

**Designs:** none of its own: one line on board A06 of [Task 27](27-agent-graded-text.md).

**Owns:** scenarios 6, 21; rules SOL, REGR, VER; operations `learn_solution_read:full-solution`, `learn_solution_read:dispute`, `learn_regrade_propose:attempt`, `learn_regrade_propose:check`

**Shares:** PRD §9.1; rules TEACH, ADAPT, AGENT

**Tickets:** about 4.

## Context

The teacher explains and gives hints but has no tool for a full solution and says so ([Task 20](20-teacher-help.md)). Results of formal exercises and of open works are final: if the key or the reviewer was wrong, the learner has no way to a right result. Both cases need the hidden data of an exercise, which no other operation gives to the agent after the module is published.

## Goal

In the chat the learner gets a full solution on an explicit request without any penalty, and can dispute a result: a wrong check is corrected after the learner has seen the consequences and agreed, in the same attempt, with the first result and the reason kept.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform). Only the line on board A06 is in the tab; the cards in the chat are registered with DSH.
- The full solution on request, for every exercise type, and the short check of understanding offered after it.
- The dispute of a result: reading the hidden data of the disputed check, the explanation when the check was right, a proposal when it was wrong.
- The dispute of a check that failed itself, with `checker-error` or `formula-undecided`: without it such an answer could never be graded.
- Two corrections: one wrong judgement of an open work, and a wrong shared check (key, comparison rules, tests, guidance) with the review of every attempt it affected.
- The place of formatting corrections and of a new condition among them: [Task 19](19-plan-changes.md) builds the three kinds of change and shows their consequences; this Task uses them.
- Everything happens in the chat. The panel has no button for a solution or a dispute. It shows a reviewed attempt in the history of [Task 24](24-attempts-limits.md) and board A12 of [Task 27](27-agent-graded-text.md); this Task creates the first such attempt. It also adds one line to a result in the step, as on A06 (`6355b972-e08b-8059-8008-f1051e8a11ae`): how to dispute the result in the chosen chat, with course, step and attempt. The same line stands under a failure with `checker-error` or `formula-undecided`, with course and step and without an attempt number. The line sends nothing.
- The cards of these tools in the chat show the action, the step and the outcome, never the key.
- Attempts with code need a new run of each on the execution server. There are no code exercises before stage 4: [Task 34](34-executable-generation.md) adds these runs to `learn_regrade_propose:check`, with their duration, limits, progress and stop.
- Open question: are other attempts with the same mistake reviewed ([question 20](../../../docs/business-logic/owner-questions.md#вопрос-20))? Until the answer the recommendation applies: yes, with the disputed one and by one confirmation.
- Decided by the owner on 2026-12-24: hiding answers on the cards is enough although the detailed log of DSH keeps them (SOL-12), and a wrong check of an earlier version is not corrected (REGR-22).

## Business logic

**Actors.** The learner asks, disputes and confirms with buttons. The agent explains, compares and proposes. The plugin server recalculates and applies. Words in the chat are no confirmation.

| Rules | What this Task does |
| --- | --- |
| SOL-01, SOL-02, SOL-08, TEACH-16 | An explicit «покажи полное решение» gives a solution step by step. Neither attempts nor hints are needed first, and it works after the last attempt too |
| SOL-03, SOL-04, SOL-10, TEACH-21 | The solution takes no points, makes no mark of help, creates no attempt and completes no step. An answer sent afterwards is checked and counted as usual |
| SOL-05 | The panel has no button for it |
| SOL-06, TEACH-20 | After the solution the teacher offers a short check of understanding. The learner may decline; it gives no points |
| SOL-07, TEACH-14, TEACH-15, TEACH-17–TEACH-19, TEACH-62, TEACH-63 | An ordinary difficulty gets an explanation or a hint, not the answer, also not in parts. If the request is unclear, the teacher helps without the answer and says that the solution is available |
| SOL-09, SOL-11 | Hidden data is read in two cases only: an explicit request, for the version the learner sees, and a dispute, for the versions of the disputed attempt. The solution belongs to the version of the check and is checked again with every correction of it |
| SOL-12, SOL-13, REGR-16, TEACH-64 | In a dispute the learner hears whether the check was right, which criterion of those shown was applied, the reason and the consequences. Key, closed tests and guidance are not shown, also not in the proposal. If the correction cannot be explained without the answer, the teacher warns and asks first. The agent does not claim that the detailed log of DSH is clean |
| REGR-01, REGR-02, EX-25 | The learner disputes in the chat a result or a failure of the check itself. A complaint alone changes nothing |
| REGR-23 | After a failure of the check itself the failed submission is not reviewed: the check is corrected, and the learner sends the answer again. Other attempts that the correction changes follow REGR-11 |
| REGR-03, REGR-04, OPEN-38, TEACH-23 | The agent compares condition, criteria and the submitted answer, and sees which provider and model judged an open work. If the check was right, the result stays and the agent says why |
| REGR-05, REGR-06, REGR-12 | If it was wrong, the correction and its effect on attempt, points, progress and marks are shown, a lower score included. Without the confirmation nothing changes |
| REGR-07–REGR-09, ATT-16, ATT-29 | The same attempt gets a new result. No attempt is spent or given back. Condition, criteria and the submitted answer stay; the first result and the reason stay in the history |
| REGR-10, REGR-15 | A mistake in the shared check gives a new version of the check and leaves the version of the exercise. A mistake of the reviewer under right criteria changes that attempt only and no version |
| REGR-11, REGR-17, REGR-18 | Other attempts with the same mistake join the same display. The correction of the check and the review of attempts are two questions. The first can be accepted alone, the second not without the first. After a refusal of the first the agent says that new answers will meet the same mistake |
| REGR-13, REGR-14 | A reviewed attempt can be reviewed again, with all results in order. The same confirmation a second time changes nothing |
| REGR-22 | The formal check of an earlier version is not corrected: it grades no new submission, and its attempts count nowhere. The agent explains the mistake, the result in the history stays |
| REGR-19, EX-37 | An accepted and not yet graded submission is graded by the corrected check, for one attempt |
| REGR-20, REGR-21 | The correction is published as a new composition of the module. The review takes effect with the record of the course; until then every earlier result counts |
| VER-01–VER-06, ADAPT-21–ADAPT-23 | Formatting keeps results. A new condition, criterion, maximum, scoring or success condition is a new version, to be done again after a display of the consequences. In doubt it is a new version. The agent names the kind of each change, separately within one proposal. Built by Task 19, used here to sort a dispute |
| VER-03, VER-07, SCORE-19 | A success of an earlier version stays in the history and does not count for the new one. An attempt always keeps the version the learner answered |
| VER-08, VER-09 | A draft for an earlier version is kept, shown apart and never sent by itself ([Task 21](21-choice-exercises.md)). A work accepted before the new version is graded by the old criteria and goes to the history of that version |
| VER-10 | A new version of a source or a changed learner profile makes no new version of an exercise |

Proposals in this section, not confirmed by the owner: COURSE-101, ADAPT-23, EX-37, OPEN-38, SOL-09, SOL-11, SOL-13, REGR-10, REGR-11 (question 20), REGR-12–REGR-14, REGR-16–REGR-21, REGR-23, VER-05–VER-09, ATT-29, TEACH-17–TEACH-19, TEACH-63, TEACH-64. The other rules are approved or come from the design.

All rules of the groups SOL, REGR and VER are implemented here or in the named Tasks.

**States of a dispute.**

| State | Event | New state | Points |
| --- | --- | --- | --- |
| Result in force | Complaint | Review by the agent | unchanged |
| Review | No mistake, an interruption or a restart | Result in force; the complaint can be repeated | unchanged |
| Review | Mistake found | Correction proposed | unchanged |
| Submission failed by the check itself | Complaint, mistake found, correction confirmed | The submission stays failed; the learner sends the answer again, and the corrected check grades it | unchanged until then |
| Proposed | Both parts confirmed, or the single judgement | Result corrected, and the check if it was shared | counted anew |
| Proposed | Only the check confirmed | Earlier result in force, new submissions use the corrected check | unchanged |
| Proposed | Refusal | Earlier result and earlier check | unchanged |
| Proposed | No answer, or a restart | Still proposed | unchanged |
| Proposed | The course changed, or another attempt of this version was graded for a shared check | Closed as `outdated`; shown anew | unchanged |
| Proposed | New attempts or marks changed the consequences | Still proposed; the new consequences are shown and asked about again | unchanged |
| Proposed | Writing was interrupted | Still proposed; the agent says that nothing was applied | unchanged |
| Corrected | The same confirmation again; a new complaint | Corrected; review | unchanged |

**Calculation.** The course has a maximum of 30, a threshold of 18 and 17 points. Attempt 2 got 1 of 2 because of a wrong criterion. After the confirmation it has 2 of 2: 17 − 1 + 2 = 18, the step is complete and the course is formally passed. Two attempts are spent, as before. With the last result and a later attempt 3 of 0 points, the review of attempt 2 changes no points.

**Edge cases.**

- The attempt is still being checked: there is nothing to dispute yet, the agent waits for the result.
- The check failed with `checker-error` or `formula-undecided`: there is no result to review and no attempt was spent. If the key and the rules are right, the agent explains the failure and offers another notation. Any other failure cannot be disputed.
- The disputed open work belongs to an earlier version of the exercise: its result may be reviewed, which changes the history only. For a formal check of an earlier version REGR-22 applies; if the version in force has the same mistake, that one is corrected.
- A formal check cannot be wrong for one attempt alone: `learn_regrade_propose:attempt` refuses it and points to `learn_regrade_propose:check`.
- The stored check of a step cannot be read: the agent writes a whole new check as `check-correction`, based on the numbers of the active composition; the damaged record stays (COURSE-101).
- An assembled replacement of the module waits for a decision: the correction of a check would close it, so the agent asks about the replacement first. The review of a single judgement is not blocked by it.
- The course waits for the diagnostic of a recipient: neither a solution nor hidden data is read.

**Different from Stepik.** Stepik may open a forum with solutions of other learners after a right answer or a number of attempts. Here there is no forum, and the teacher gives the full solution at once on request (PRD line 270).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [ExerciseCheckRecord](../../../docs/contracts/entities/server-only.md#exercisecheckrecord) | A new record with `checkVersion` + 1 and the whole `content`: key, notes, `solution`, samples. `stepVersion` stays | Stored, server only, unchangeable |
| [SolutionDisclosure](../../../docs/contracts/entities/server-only.md#solutiondisclosure) | `purpose`, `checkVersion`, `solutionMarkdown`, `key`, `hiddenTests`, `variantKey`, `learnerMaySee` | Derived for the agent. The only type outside the server that holds a key; no RPC, stream or HTTP route returns it |
| [ProposalPart](../../../docs/contracts/entities/changes.md#proposalpart) | `check` with [CheckCorrection](../../../docs/contracts/entities/changes.md#checkcorrection) and compositions; `regrade` with [RegradeItem](../../../docs/contracts/entities/changes.md#regradeitem) | Stored in `proposals`; the consequences are derived at every reading |
| [Regrade](../../../docs/contracts/entities/practice.md#regrade) in [SubmissionRecord](../../../docs/contracts/entities/practice.md#submissionrecord) | `changeNumber`, `result`, `reason`, `confirmationId`, `createdAt` | Stored, only added to. The first `result` never changes. In force is the last one whose number is not above that of the course |
| [AttemptView](../../../docs/contracts/entities/practice.md#attemptview) | `result`, `originalResult`, `regrades` | Derived for history and agent |

**Order of writing.** `regrades` of all attempts, `confirmations`, `course_changes`, then `courses` with the new number and, for a shared check, the new composition. Only the last record puts it into effect, for all attempts at once. After a failure, reviews with a higher number do not count and are removed.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_solution_read:full-solution` | Agent, reads | `courseId`, `stepId`: required; `stepVersion`: optional, default the version in force | [SolutionDisclosure](../../../docs/contracts/entities/server-only.md#solutiondisclosure): the solution of the check in force, `key: null`, no tests; a long one continues with `more` | `dsh-learn/wrong-step-kind`: explain the theory instead. `dsh-learn/entity-not-found`: no such version, read the step. `dsh-learn/diagnostic-required` | Changes nothing, safe to repeat. The server cannot check that the learner asked; this limit is stated openly |
| `learn_solution_read:dispute` | Agent, reads | `courseId`, `submissionId`: required; a submission of any version with a result, or one that failed with `checker-error` or `formula-undecided` | [SolutionDisclosure](../../../docs/contracts/entities/server-only.md#solutiondisclosure) for the check of the result in force, after a failure for the check in force of that version: `key`, for code `hiddenTests` of its language, for random numbers `variantKey` | `dsh-learn/entity-not-found`: no submission, still being checked, or another failure; read the step or the attempts. `dsh-learn/diagnostic-required` | Changes nothing, safe to repeat. Opens `learn_module_write` in this conversation |
| `learn_regrade_propose:attempt` | Agent, writes | `courseId`; `attempt.submissionId`: a graded open work of any version; `attempt.reason`: 1–2 000 characters; `attempt.criteria`: every criterion exactly once, 0 to its maximum, `met` where the maximum is 0. All required | [ProposalView](../../../docs/contracts/entities/changes.md#proposalview) with one part `regrade` of one item, `before` and `after`, and the consequences | `dsh-learn/invalid-input`: a criterion missing or foreign, points out of range, the same judgement as in force, or not an open work. `dsh-learn/entity-not-found` | Writes `proposals` and closes the earlier one about this submission. The result does not change. The same content returns the same proposal |
| `learn_regrade_propose:check` | Agent, writes | All required: `courseId`, `stepId`: version in force of a ready module; `draftId`: a checked draft with `check-correction`; `reason`: 1–2 000 characters, without the key; `attempts`: new judgements of graded open works of this version without repeats, for other types an empty list | [CheckCorrectionResult](../../../docs/contracts/entities/practice.md#checkcorrectionresult): `proposal` with the part `check` and, if a result changes, `regrade` with only the changed attempts; `operation` is `null` until [Task 34](34-executable-generation.md), which runs attempts with code as a long operation and adds `dsh-learn/operation-state-conflict` | `dsh-learn/precondition-failed`: `publication-check-failed`, run `learn_module_write:check`; `step-changed`, read the step and write a new draft; `replacement-awaiting-decision`, ask the learner about the replacement first; for code `environment-not-ready`, restore the environment. `dsh-learn/invalid-input`: a draft of another kind or step, `attempts` for a formal check, a bad judgement; correct it. `dsh-learn/entity-not-found`: write the draft or read the attempts | Writes `exercise_checks`, `compositions`, `proposals`. Formal attempts are checked again by the server from their snapshots. The same content and the same graded attempts return the same proposal. A stop before the last record leaves none |

Full descriptions, the source of truth: [`learn_solution_read:full-solution`](../../../docs/contracts/exercises.md#learn_solution_readfull-solution), [`learn_solution_read:dispute`](../../../docs/contracts/exercises.md#learn_solution_readdispute), [`learn_regrade_propose:attempt`](../../../docs/contracts/exercises.md#learn_regrade_proposeattempt), [`learn_regrade_propose:check`](../../../docs/contracts/exercises.md#learn_regrade_proposecheck).

**Way of a dispute.** `learn_step_read:attempts` gives the submission, `learn_step_read:step` in `lastSubmission` a failed one; `learn_solution_read:dispute` the hidden data. A single wrong judgement goes to `learn_regrade_propose:attempt`. A wrong shared check goes through `learn_module_write:step` with `check-correction`, `learn_module_write:check` and `learn_regrade_propose:check`. `learn_proposal_confirm` asks and applies.

**An open work left out of `attempts`** keeps its result. If an attempt of this version is graded after a proposal for a shared check was created, the confirmation closes the proposal as `outdated`, and the agent proposes again with all attempts.

**Visibility.** The text of `learn_solution_read:dispute` is the only place where the agent gets a key back. The plugin registers its own card for `learn_module_write`, `learn_solution_read` and `learn_regrade_propose`. DSH still keeps arguments and answers in its detailed log and in an exported conversation; the plugin cannot remove them.

**Lists:** none. **Events:** none before the confirmation; afterwards `course`, and `progress` for each step whose result changed.

**Used and extended operations.**

- `learn_proposal_confirm` ([Task 16](16-plan-from-sources.md)): the parts `check` and `regrade`, two questions with their own buttons, and the two application orders above.
- `learn_module_write:step`, `learn_module_write:check` ([Task 17](17-prepare-module.md), kinds of change in Task 19): the draft `check-correction` for a dispute. Condition, form and points must equal the published ones. For an open work the check runs the samples on the default model of DSH, so the agent names its provider and model first if the provider is not that of the chat (MOD-48). The draft is refused by `learn_content_propose:edit`, because the learner must also see the attempts that the wrong check graded.
- `learn_content_propose:edit` (Task 19): formatting and new conditions found during a dispute.
- `learn_step_read:step`, `learn_step_read:attempts` (Tasks 20 and 24): condition, criteria, submitted answer and result, never the key.
- `listAttempts` (Task 24): the reviewed attempt in the history.
- The bundled skill of the teacher (Task 20): the way of a dispute, what the learner may see, and that hidden data is read in two cases only.

## Dependencies

- Blocking: [Submit open text work checked by the agent](27-agent-graded-text.md) supplies stored criteria, submitted work and its result. Disputes cover every exercise type, not only open work.
- Blocking: [Change the plan and adapt the course](19-plan-changes.md) owns the three kinds of change to an exercise and the display of their consequences.
- Blocking: [Get help from the AI teacher in the chat](20-teacher-help.md) supplies the teacher's reading of the named step.
- Blocking: [Count the best or the last result and continue](26-best-or-last.md) supplies the effective result that a regrade recalculates.
- Extended later by [Generate executable exercises with checked tests](34-executable-generation.md): attempts with code are run again on the corrected tests.

## Acceptance Criteria

- [ ] An explicit request gives the full solution without conditions, also after the last attempt. Attempts, points and completion do not change, a check of understanding is offered and may be declined, and an ordinary difficulty gets a hint instead (scenario 6, SOL-01–SOL-08, SOL-10).
- [ ] The line under a result names course, step and attempt for the chat, under a failure of the check itself course and step. A dispute without a mistake changes nothing and is explained. With one, the learner sees the correction and its effect on attempt, points, progress and marks, a lower score included, and nothing changes before the button (REGR-01–REGR-06, REGR-12).
- [ ] A confirmed review corrects the same attempt and spends none; the history shows the first result, the corrected one and the reason. In the example 17 points become 18 and the course is passed (scenario 21, REGR-07–REGR-10, REGR-13–REGR-15).
- [ ] A wrong shared check is corrected with a new version of the check and one display of all affected attempts. The learner can accept the correction alone, and an interrupted write leaves every earlier result in force. A check that failed itself can be corrected too, and the answer sent again is graded (REGR-11, REGR-17–REGR-21, REGR-23).
- [ ] Neither the panel nor a card in the chat shows key, closed tests or guidance. A formatting correction keeps results, a new condition starts a new version whose earlier success does not count (scenario 21, SOL-09, SOL-12, REGR-16, VER-01–VER-10).

## Testing

- Service tests on a temporary store: each error of the four operations; both kinds of proposal; the calculation above for the best and the last result; a review of a review; an earlier version, formal and open; a submission that failed with `checker-error`, with `formula-undecided` and with another reason; the check alone, both parts and a refusal; a new attempt, a new course number and a new submission between display and confirmation; a stop between each two writes.
- A repeated check of formal attempts for every type delivered so far, random numbers included, from stored snapshots.
- A test that no answer of RPC, stream or HTTP leads to `SolutionDisclosure`, and that a proposal shown to the learner holds no key, guidance or expected value.
- Component tests through `apply(ctx)`: the three cards with action, step, outcome and no arguments; the history of a reviewed attempt; the line about a dispute under a result and under both failures of the check, which starts no request.
- On the disposable stand with a real model: a request for a hint, one for a solution, a dispute without a mistake, one with a prepared wrong key; the learner answers with the buttons. Run `pnpm run check`.

## Out of Scope

New attempts of the learner belong to [Revise open work and keep the best result](29-revisions-best.md). The kinds of change, their display and the replacement of a module belong to [Change the plan and adapt the course](19-plan-changes.md), new versions of sources to [Keep prepared modules when a source changes](40-source-versions.md). Failures of the runner belong to [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md): a technical failure is not a disputed result.
