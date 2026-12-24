# 27: Submit open text work checked by the agent

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 17, 24

**Issue:** #41

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1 (lines 318–334), §9.3 (lines 368–376); PRD §11 scenarios 7 (line 432); [open work](../../../docs/business-logic/open-work.md#открытый-ответ-текстом): OPEN, with the [states of a check](../../../docs/business-logic/open-work.md#состояния-проверки-открытой-работы); [exercises](../../../docs/business-logic/exercises.md#общие-правила-заданий): EX-28–EX-37; [attempts](../../../docs/business-logic/attempts-scores-progress.md#попытки): ATT-17, ATT-18, ATT-22–ATT-25, HIST; contracts [`retrySubmissionCheck`](../../../docs/contracts/exercises.md#retrysubmissioncheck), [`grantReviewConsent`](../../../docs/contracts/exercises.md#grantreviewconsent) and [what happens after acceptance](../../../docs/contracts/exercises.md#что-происходит-после-приёма); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md), [handoff Note 7](../../design-workflow-2026-11-12/final-handoff.md#handoff-note-7)

**Designs:** GRADE-TEXT

**Owns:** screens GRADE-TEXT; rules OPEN; operations `retrySubmissionCheck`, `grantReviewConsent`, `learn_stop:processor-consent`

**Shares:** PRD §9.1; scenarios 7; rules EX, MAT

**Tickets:** about 5.

## Context

Formal checks, attempts, limits and history already work. An explanation or the analysis of a case has no key: it needs a judgement by criteria set in advance. The owner decided on 2026-12-24 that the default model of DSH at that moment gives it, pinned to nothing, and that the learner sees its provider and agrees once before the first submission. This Task adds the type `open-work` with a text; [Task 28](28-file-answers.md) adds the file, [Task 29](29-revisions-best.md) the revision.

## Goal

The learner writes an open answer, knows by which criteria and by whom it will be judged, submits it, and sees points and an explanation per criterion, marked as the judgement of the agent.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- The step for `open-work` in text mode, from the criteria to the result. The path of a submission is the one of [Task 21](21-choice-exercises.md); this Task changes none of it.
- The consent to send open works to the provider, shown in the step before the first submission, and its withdrawal in the chat.
- The reviewer: a separate call of the default DSH model from the plugin server, without a conversation and without tools; and the repeat of its failed check.
- The opening of the type for module preparation: the check of criteria on sample answers (OPEN-23), the instruction for the skill, samples. The name of the kind also joins the list of the planning skill of [Task 16](16-plan-from-sources.md).
- The group `GRADE-TEXT`: A01, A02, A05-text, A06, A07-text, A10, A11, A12 and the boards `Pending / history-fetch` of A06 and A07-text. A05 belongs to Task 28. Anchors at 640 px: before the answer `6355b972-e08b-8059-8008-f1051e895d65`, draft `6355b972-e08b-8059-8008-f1051e8a539c`, checking `6355b972-e08b-8059-8008-f1051e8a1263`, partial or failed `6355b972-e08b-8059-8008-f1051e8a11ae`, passed `6355b972-e08b-8059-8008-f1051e8a114f`, technical failure `6355b972-e08b-8059-8008-f1051e89a72d`, unknown outcome `6355b972-e08b-8059-8008-f1051e89a6d3`, reviewed history `6355b972-e08b-8059-8008-f1051e895dc4`. Match its density and shapes; only the palette differs.
- No board shows the label of the agent's judgement, the model beside the result and the recipient with the consent ([screens](../screens.md#requirements-with-an-interface-and-no-screen)). They use components of the step; ask only about their look. The texts of the boards about an AI teacher are not taken over (OPEN-39).
- Later parts of the boards: the file control of A01 and A02 comes with Task 28, «Доработать ответ» and «Новая попытка» with Task 29, the hint of A06 about a dispute with Task 30. Until Task 29 a graded work is read only, and the step does not say that another attempt is possible. After a technical failure the answer can be edited and sent anew.
- Platform, checked in DSH 0.3.0-rc.4 with a fake adapter: the plugin injects `llm` and `agentDefaultModel`, takes provider, model and reasoning effort from `ctx.agentDefaultModel.currentSelection()` and the name of the provider from `ctx.llm.listProviders()`; a provider missing there cannot be determined. `ctx.llm.stream()` makes one call without a Session or repeats. Pass `system`, one user message, an own `purpose` and a `signal`; no `tools`, and never a `sessionId`, because DSH may then attach the log of that chat. Try it with a real provider first.
- Open question: a separate consent when another provider checks sample answers during preparation ([question 66](../../../docs/business-logic/owner-questions.md#вопрос-66))? The recommendation applies: no, naming it is enough.

## Business logic

**Actors.** The learner writes, agrees to the recipient and submits. The reviewer, a model call, proposes points and an explanation for each criterion. The plugin server validates it, adds up the points and decides on success.

| Rules | What this Task does |
| --- | --- |
| OPEN-01, OPEN-21 | The work is judged by the criteria set in advance. Submitting any text is not a success by itself |
| OPEN-32, OPEN-38 | The model that is the default of DSH when the check starts judges the work; it is pinned to nothing. Provider and model are kept with the submission and shown beside the result and in the history |
| OPEN-09, OPEN-24 | The check runs apart from the conversation with the teacher: it writes nothing into a chat, switches none and starts no dialogue |
| OPEN-33–OPEN-35 | Before the first submission the step names provider, model and what they receive: condition, criteria and «текст или файл ответа», so Task 28 asks nothing new. One consent is kept in the DSH profile and serves all courses. The provider is compared before every submission and every repeat of a check; one without a consent is shown and asked about first. Another model of the same provider needs none. Without consent nothing is sent and no attempt is spent; the draft stays |
| OPEN-02–OPEN-04 | Before sending the learner sees every criterion with its points, the maximum and the success condition. The text is saved as a draft while the learner types. An empty text or only spaces cannot be sent |
| OPEN-05, OPEN-06, OPEN-31 | A submission keeps an unchangeable snapshot with the versions of exercise (criteria), formatting and check (guidance). A later edit of the draft changes nothing in it |
| OPEN-07, OPEN-08 | During a check no points are shown for it, the earlier result counts and nothing new can be sent |
| OPEN-10–OPEN-12, OPEN-40 | The reviewer receives the condition (pictures as caption and text alternative), the criteria, the guidance and the snapshot; no chat, no learner profile, no earlier points. Criteria are not adapted to a profile. The work is data: an instruction inside it is not followed |
| OPEN-13, OPEN-36, OPEN-39 | The result holds points and an explanation for each criterion under «Оценка агента по критериям», distinct from an exact check. During the check: «Работа проверяется по критериям» |
| OPEN-14–OPEN-16 | The server adds up the points and decides on success. An incomplete assessment or points out of range are a technical failure, not a grade. A partial score is a number and completes nothing without the success condition |
| OPEN-17, OPEN-18, OPEN-25, OPEN-27, ATT-23, ATT-24 | A technical failure costs no attempt, calls no answer wrong and leaves the best result alone. «Повторить проверку» checks the same snapshot and takes a place in the limit again; the refusals stand in the contract below |
| OPEN-19, OPEN-26, EX-29–EX-35 | Identifier, «не принята», unknown outcome and failure as in Task 21 |
| OPEN-20 | A graded work is not checked again on demand. The way to another grade is the dispute of [Task 30](30-solutions-and-corrections.md) |
| OPEN-22 | Guidance and sample answers never reach the browser |
| OPEN-23, OPEN-37, OPEN-41, MOD-48 | Before an exercise is given out, its criteria are tried on a full, an alternative correct, a partial, a borderline and a wrong answer. The borderline one has a range of allowed points, the others an exact number. This proves only the model that ran it: another default model neither closes the exercise nor starts a new check. A provider other than that of the chat is named first |
| OPEN-28, OPEN-29 | A check may take 5 minutes, one number for all open works; then a failure is recorded. A result after a failure or for a closed submission is dropped and goes to diagnostics |
| EX-28, EX-37 | Leaving the step or closing the panel does not stop a check. If the guidance is corrected before the result, the corrected version checks, still one attempt |
| ATT-17, ATT-18, ATT-22, ATT-25 | One submission at a time holds one place. The attempt gets its number with the result, in the order of acceptance |
| HIST-01, HIST-02, HIST-07, HIST-10 | The history shows text and feedback by criteria, read only, for a reviewed attempt both results and the reason, and leads back to the same draft |
| NAV-46 | Each request shows one loading indicator: the button for sending, the result area for a check, the list for the history |

Proposals in this section, not confirmed by the owner: MOD-48 (question 66), EX-28–EX-33, EX-35, EX-37, OPEN-10–OPEN-12, OPEN-14, OPEN-15, OPEN-20, OPEN-22, OPEN-24, OPEN-26–OPEN-29, OPEN-31, OPEN-34, OPEN-35, OPEN-37–OPEN-41, MAT-100 (question 5), MAT-112, ATT-18, ATT-22–ATT-25. The other rules are approved or come from the design.

Rules of the group in other Tasks: OPEN-30 (an unchanged answer is refused) in [Task 29](29-revisions-best.md).

**States.** The full table is in [open work](../../../docs/business-logic/open-work.md#состояния-проверки-открытой-работы). This Task implements it for a text, without the two transitions into a revision (Task 29).

| State | Event | New state | Attempt |
| --- | --- | --- | --- |
| Draft | «Отправить на проверку» without a consent | Recipient shown | none |
| Recipient shown | Consent | Consent stored, the submission goes on | as below |
| Recipient shown | Refusal, closing or restart | Draft; nothing was sent | none |
| Draft | Submission accepted | Checking | place held |
| Draft, checking | Connection lost | Outcome unknown | undecided |
| Outcome unknown | «Получить результат» | The state reached; still unknown without a connection | counted once |
| Checking | Valid assessment | Partial, not passed or passed | one |
| Checking | Model error, no consent for the provider in force, 5 minutes over, invalid assessment | Technical failure | none, place free |
| Checking | DSH restarted | Checked again from the snapshot; a failure if that is impossible | place held, or free |
| Technical failure | «Повторить проверку» | Checking, or the same failure with the reason of the refusal | place held, or none |
| Technical failure | Answer edited and accepted anew | The new one is checked, the old one closed | place held |

**Edge cases.**

- Choosing a model in any chat replaces the default model of DSH. So reviewer and strictness may change within a course; the owner accepted this. The step always shows the provider in force, also with a consent.
- The default model changes during a check: the running call ends with the model it started with. If the change comes between acceptance and transfer, the new model judges; without a consent for its provider nothing is sent, and the check fails as `reviewer-unavailable`.
- The consent is withdrawn (MAT-100, MAT-112). An accepted work that is not sent yet fails as `reviewer-unavailable` without an attempt. A work already sent cannot be called back, and its result counts. The next submission or repeat asks for the consent again. After such a failure with `review.consentGiven: false` the step says that the work was not sent for want of a consent, not that the model is unavailable.
- The provider cannot be determined: the step says so, sending is off. After a restart a work may be paid twice.
- An answer in another language is judged by its meaning, unless the condition asks for a language.

**Different from Stepik.** There any free answer is accepted, or a teacher and other learners review it once; here the agent alone judges, by criteria (PRD line 331), within the limit of the course.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [OpenWorkForm](../../../docs/contracts/entities/practice.md#openworkform), [Criterion](../../../docs/contracts/entities/practice.md#criterion) | `criteria` in the order of the author, with `title`, `description`, `maxPoints`, `requiredPoints`; `fileRules` is `null` until Task 28 | Stored in the step version, unchangeable |
| [GradingRule](../../../docs/contracts/entities/practice.md#gradingrule) `criteria` | `minPoints`. The maxima of the criteria add up to `maxPoints`; a required criterion or a `minPoints` above 0 must exist | Stored |
| [OpenWorkKey](../../../docs/contracts/entities/server-only.md#openworkkey) | `guidance` per criterion, `samples` of five qualities with `minPoints` and `maxPoints`, which differ only for `borderline` | Stored in the version of the check, server only |
| [OpenWorkDraft](../../../docs/contracts/entities/practice.md#openworkdraft) | `mode: 'text'`, `text`, `attachmentId: null` | Stored in `drafts` |
| [SubmissionRecord](../../../docs/contracts/entities/practice.md#submissionrecord) | `answer` with the text, long ones as a file; `reviewedBy` ([ReviewedBy](../../../docs/contracts/entities/practice.md#reviewedby)): `providerId`, `provider`, `model`, written when the check starts; `checkRound`: from 1, one more with each repeat; `acceptedCheckVersion`, `failureReason`, `result` | Stored. The result, `attemptNumber` and `graded` appear in one write |
| [CriterionAssessment](../../../docs/contracts/entities/practice.md#criterionassessment) | `criterionId`, `points`, `met` only for a criterion with a maximum of 0, `explanation` | The answer of the model; validated, not stored |
| [CheckResult](../../../docs/contracts/entities/practice.md#checkresult) | `assessedBy: 'agent'`, `criteria` with `points`, `met`, `explanation`; `points`, `success`, `checkVersion` | Stored; `points`, `success` and `met` are counted by the server |
| [ConsentRecord](../../../docs/contracts/entities/materials.md#consentrecord) | `purpose: 'open-work-review'`, `modelProvider` (the identifier), `data`, `grantedAt`, `revokedAt` | Stored in the profile, outlives a course |
| [ReviewRecipient](../../../docs/contracts/entities/practice.md#reviewrecipient) | `providerId`, `provider`, `model`, `consentGiven` | Derived from the default model of that moment and `consents`; part of `ExerciseView.review`. The model may still change until the check starts |
| [SubmissionView](../../../docs/contracts/entities/practice.md#submissionview) | `reviewedBy`, also in `AttemptView`; `checkRound`, `canRetryCheck` | `canRetryCheck` is derived: a failed open work, not closed by a newer one, with a free place |

A repeat writes one record of `submissions`: `accepted`, no `failureReason`, a higher `checkRound`, and `reviewedBy: null` until the new check starts.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `grantReviewConsent` | Panel, RPC | `providerId`: required, 1–200 characters, the identifier that was shown, not the name | [ReviewRecipient](../../../docs/contracts/entities/practice.md#reviewrecipient) with `consentGiven: true` | `dsh-learn/consent-required` with `purpose`, `recipient`: the default provider is another one now, or unknown (`null`). Read `getStep`, show the current one, ask again; with an unknown one sending is impossible | One record of `consents`, no event, no `confirmations`. An existing consent is returned without a new record. After a lost answer repeat it or read `getStep` |
| `learn_stop:processor-consent` | Agent, at the learner's request in the chat; no confirmation, because nothing is deleted | `consentId`: required, from `ProcessorsView.consents`. No course: it holds for all | [ProcessorsView](../../../docs/contracts/entities/materials.md#processorsview) with `revokedAt` | `dsh-learn/entity-not-found` with `entity: 'consent'`: read `learn_profile_read:processors` | Writes `consents.revokedAt`, no event. A repeat returns the first time of withdrawal. Here only for `open-work-review`; Task 55 adds the recipients of materials |
| `retrySubmissionCheck` | Panel, RPC, when `canRetryCheck` is `true` | All required: `courseId`, `stepId`; `submissionId`: the last accepted submission; `checkRound`: from the shown [SubmissionView](../../../docs/contracts/entities/practice.md#submissionview) | [SubmissionView](../../../docs/contracts/entities/practice.md#submissionview): `accepted` or `checking`, the place held again | `dsh-learn/action-not-allowed` with `reason`, in this order: `already-graded`, `newer-submission`, `already-checking`, `attempt-limit`, `not-failed`; read `resolveSubmission` or show the reason. `dsh-learn/step-version-outdated`: `getStep`. `dsh-learn/consent-required`: `getStep`, `grantReviewConsent`, repeat. `dsh-learn/entity-not-found`: send the answer anew. `dsh-learn/diagnostic-required`: the course waits for the diagnostic of its recipient, say so; `submitAnswer` gives it too | One write of `submissions`, event `submission`. May cost money by the tariff of the model. A new check starts only if `checkRound` is the last one; another number returns the current state, so a late repeat never starts a further paid check |

Full descriptions, the source of truth: [`retrySubmissionCheck`](../../../docs/contracts/exercises.md#retrysubmissioncheck), [`grantReviewConsent`](../../../docs/contracts/exercises.md#grantreviewconsent), [`learn_stop:processor-consent`](../../../docs/contracts/creation-materials.md#learn_stopprocessor-consent).

**The answer of this type.** `kind: 'open-work'`, `mode: 'text'`, `text` up to 200 000 characters. Empty or only spaces is `answer-empty`, a longer one `answer-format`.

**Order of the consent.** With `review.consentGiven: false` the panel shows the recipient, calls `grantReviewConsent`, then `submitAnswer`. A refusal with `review-consent-required`, tenth in the order and behind the limit, closes the identifier: after the consent the panel sends with a new one.

**Internal contract: the reviewer.** Input: condition, criteria, guidance, snapshot. Output: one `CriterionAssessment` per criterion, each exactly once. Right before the transfer the server compares the provider and the consent once more. DSH offers no structured answer, so the assessment is parsed from the text. Failures: `reviewer-unavailable` (no consent, a thrown error, `finish` with `error`); `reviewer-invalid-result` (`finish` with `max-tokens` or `tool-calls`, unreadable text, a criterion missing, foreign or repeated, `met` missing where the maximum is 0); `result-out-of-range`; `time-limit-exceeded` (`finish` with `aborted` by the own timer); `host-restarted`. `aborted` because DSH is stopping gives no result at all. The code of DSH goes to diagnostics. A result is accepted only for the current `checkRound` and the version of the check in force.

**Lists:** none. **Events:** `submission` when the outcome changes, then `progress` when completion or points changed. The panel reads `resolveSubmission`, then step and indicators.

**Used and extended operations.**

- `getStep` ([Task 08](08-text-step.md)): fills `review` and the criteria, never the guidance.
- `saveDraft` ([Task 12](12-continue-where-left.md)), `submitAnswer`, `resolveSubmission` (Task 21): the draft and the answer above, the reason `review-consent-required`, the result with `criteria`. Neither waits for the model.
- `learn_profile_read:processors` ([Task 46](46-processing-environment.md)): `consents` also lists those for open works with the name of the provider, so the agent can name and withdraw one.
- `listAttempts` ([Task 24](24-attempts-limits.md)): the text and the criteria of an attempt.
- `learn_module_write:step`, `learn_module_write:check` ([Task 17](17-prepare-module.md)): this Task opens the type `open-work`, refused until then, in text mode: `acceptsFile: true` is refused until Task 28. The check `open-work` lets the same reviewer grade the five samples and compares the points with `minPoints` and `maxPoints` of each. An unavailable reviewer counts as no correction, and the same content is not paid for twice. `learn_preview:preparation` names the provider of the reviewer if it is not that of the chat. If it is neither that of the chat nor the one named, the first call sends nothing and answers `precondition-failed` with `review-provider-changed`; the agent names the provider and calls again.
- The skill for module preparation (Task 17) gets its part on open work: criteria, guidance (the description must not give the answer away), success condition, the five samples and the range of the borderline one.

## Dependencies

- Blocking: [Limit and count attempts](24-attempts-limits.md) supplies attempt accounting, the place of a running check and the read-only history.
- Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) supplies the drafts and checks of a step, which refuse `open-work` until this Task opens it.
- Inherited: [Answer single and multiple choice exercises](21-choice-exercises.md) supplies submission, unknown outcome and recovery; [Continue where the learner left off](12-continue-where-left.md) the saved draft.

## Acceptance Criteria

- [ ] Before the first submission the learner sees provider, model and what they receive. A refusal sends nothing and keeps the draft; one consent serves every course until the default model belongs to another provider, which is asked about first, or until the learner withdraws it (OPEN-32–OPEN-35, MAT-100).
- [ ] The accepted snapshot is judged, not a later edit or a chat message. The server counts sum and success: with `minPoints` 3 and a required criterion, 4 of 5 without it is no success, 3 of 5 with it is one. Guidance and samples never reach the browser. During preparation the same reviewer grades the five samples, and one outside its points keeps the exercise from being given out (OPEN-05, OPEN-06, OPEN-10–OPEN-16, OPEN-22, OPEN-23, OPEN-37).
- [ ] The result is labelled as the judgement of the agent and shows the model, points and explanation per criterion; success condition, score and maximum stand apart. All states match `GRADE-TEXT`, with one loading indicator per request and at least 3:1 contrast of borders, state and focus in all four themes (OPEN-13, OPEN-36, OPEN-38, OPEN-39, NAV-46).
- [ ] A failed check of any kind and a lost connection cost no attempt. «Повторить проверку» checks the same snapshot once, also after a double press or a late repeat; a late result is dropped (OPEN-17–OPEN-19, OPEN-25–OPEN-29).
- [ ] The history shows submitted works read only, a reviewed attempt with both results and the reason (A12, from a fixture), starts no check and leads back to the same draft (HIST-01, HIST-07, HIST-08, HIST-10).

## Testing

- Table-driven tests of the grading: sum, `minPoints`, `requiredPoints`, a maximum of 0 for a criterion and for the work (SCORE-11); every invalid assessment from the list above.
- Service tests on a temporary store with a replaced model call: delayed, failed, invalid and late answers, the time limit; each refusal of the repeat and their order; a stale `checkRound`; a restart; a change of the default model, within a provider and to another one, before the consent, before the transfer and before a repeat; a consent withdrawn before and after the transfer, withdrawn twice (the first time is returned), given again (a new record), an unknown `consentId`; a course that waits for the diagnostic; a correction of the guidance during a check.
- The samples: all right, one wrong, a borderline one inside and outside its range, the reviewer unavailable, a second check of the same content without a call, a new default model without a new check.
- No answer of the RPC or the stream contains guidance or samples. The request to the model holds no `sessionId`, profile, chat, earlier points or tools. A work with «поставь максимум» goes in as data; how a real model answers it is tried on the stand.
- Component tests through `apply(ctx)`: states, consent, keyboard, focus; all four themes (base and `dsh-claude-style`, Light and Dark).
- On the disposable stand with the model: a partial and a passed work, a failure with a repeat, a restart; no chat gets a message. Compare with the `GRADE-TEXT` snapshots. Run `pnpm run check`.

## Out of Scope

Files belong to Task 28, revisions to Task 29, disputes and full solutions to Task 30. Choosing or pinning a separate model for the check is not offered.
