# 15: Run the short diagnostic without scores

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 14, 48

**Issue:** #28

**Status:** claimed

**Sources:** [PRD](../../dsh-learn/prd.md) §4.3; PRD §11 scenarios 2; [diagnostic](../../../docs/business-logic/onboarding-and-diagnostic.md#стартовая-диагностика): DIAG, ONB-45, ONB-57, ONB-59, [its states](../../../docs/business-logic/onboarding-and-diagnostic.md#состояния-и-переходы); contracts: [`learn_course_read:diagnostic`](../../../docs/contracts/creation-course.md#learn_course_readdiagnostic), [`learn_learner_write:diagnostic-start`](../../../docs/contracts/creation-course.md#learn_learner_writediagnostic-start), [`learn_learner_write:diagnostic-update`](../../../docs/contracts/creation-course.md#learn_learner_writediagnostic-update), [learner data](../../../docs/contracts/entities/learner.md)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §4.3; scenarios 2; rules DIAG; operations `learn_course_read:diagnostic`, `learn_learner_write:diagnostic-start`, `learn_learner_write:diagnostic-update`

**Shares:** rules ONB

**Tickets:** about 3.

## Context

A draft course has a goal, a scope, facts in the learner's own words ([Task 14](14-onboarding-profile.md)) and materials that were read ([Task 48](48-add-materials.md)). What the learner says about their knowledge is not evidence, so the plan would rest on guesses. PRD §4.3 therefore makes a short diagnostic mandatory in every new course. It is not an exam: no points, no grade, no admission.

## Goal

Before the plan the learner answers a few questions in the chat, in about 5–10 minutes. The course then holds a dated record of what was observed and what stays unverified, and «не знаю» is a full answer.

## Scope

- **Place in the order:** goal, materials read, diagnostic, plan. The questions depend on the goal and the materials, so the first set-up of DSH Learn contains no diagnostic (DIAG-36). The agent starts when the materials are ready: read, their gaps decided, and the knowledge base built or not available ([table](../../../docs/business-logic/onboarding-and-diagnostic.md#черновик-курса-до-плана)). The server demands only a goal and one material read at least in part, because the learner may not want to wait for long processing.
- **The block:** a few key prerequisites that could change the program, each with one or more questions. The agent chooses them, asks in the chat, records every answer word for word at once, clarifies a contradiction with one small example, and closes nothing by itself.
- **The record** separates four things: what the learner said about themselves (the profile of Task 14), the answers, the careful interpretation of the agent, and the prerequisites that stay unverified.
- **Refusal.** The block cannot be skipped as a whole. If the learner declines or puts it off, the course stays a draft with everything saved, and no plan is offered for approval. The agent explains the purpose once and does not persuade again.
- **Deeper check.** Once the mandatory block is finished, it can be offered separately or requested, before or after the approval of the plan. It starts with the learner's consent, ends whenever the learner wants and never delays the plan.
- The onboarding skill of Task 14 gets the part about the diagnostic: choosing questions, no hints during the block, the words that start and end it.
- **Failure handling.** A failure of the model or the connection is not an answer. After an interrupted write the agent reads the record, saves the answer from this chat if it is missing, and asks again only if it is nowhere.
- Open question, with the recommendation that applies until the answer: does one «не знаю» count for the whole block ([question 27](../../../docs/business-logic/owner-questions.md#вопрос-27): only when all questions were shown and the learner refers the answer to all of them). Until the owner decides, the agent asks for an answer to each remaining question (DIAG-43).

## Business logic

**Actors.** The agent chooses and asks the questions and records. The learner answers, says «не знаю», stops or declines. The plugin server keeps the answers unchanged and decides when the mandatory record is finished. The learner confirms the result together with the plan in [Task 16](16-plan-from-sources.md), not here.

| Rules | What this Task does |
| --- | --- |
| DIAG-01–DIAG-03, DIAG-27, ONB-45 | A mandatory stage of its own in every new course, after the goal and the materials and before the plan. Without it no plan is approved |
| DIAG-04, DIAG-35, DIAG-36 | It runs in the current chat; the panel shows neither questions nor answers. The first set-up asks only about the engine |
| DIAG-05 | 5–10 minutes is a guide for the size of the block, not a timer |
| DIAG-06–DIAG-08, DIAG-16 | No grade, points, attempt, completed step or credit. One mistake sets no level |
| DIAG-09–DIAG-11 | A few key prerequisites, not the whole table of contents. Closed and open questions, a small task, an example to analyse; the form follows the subject, without quotas |
| DIAG-12, DIAG-43 | «Не знаю» is an answer to the question to which it was given. The agent never writes it on its own |
| DIAG-13, DIAG-28 | Self-description and answers are stored and shown apart. A refusal is not recorded as a passed diagnostic and is not replaced by a self-description |
| DIAG-14, DIAG-15 | A contradiction gets a short clarification or one more small example within the block. A remaining doubt is an unverified prerequisite, for which the plan proposes support |
| DIAG-17, DIAG-42 | A prerequisite is unverified when it has no answer, only «не знаю», or a remaining doubt. The plan may follow, and nothing unverified is called knowledge |
| DIAG-18, DIAG-44 | A deeper or repeated check is optional, possible in a draft as soon as the mandatory block is finished, and delays nothing |
| DIAG-19–DIAG-24 | The agent may use relevant finished diagnostics and exercise results of other courses of this profile, without asking for permission, and says which ones with date and context. Key prerequisites are checked again; there is no credit and no expiry. Chats, irrelevant facts and deleted courses are not used |
| DIAG-25 | No hints during the block. The questions are discussed afterwards on request |
| DIAG-26 | No question needs the execution engine: code is read, explained or written as text |
| DIAG-29, DIAG-30 | After a refusal the agent names the purpose, the length and that «не знаю» is allowed. The course stays a draft, and the block can be continued |
| DIAG-31 | The mandatory block ends when every chosen question has an answer. «Хватит» does not end it: answers are saved, the block stays open |
| DIAG-37, DIAG-45 | New goal or materials during the block: questions are added, unanswered ones that lost their sense are withdrawn. After the end the agent clears new key prerequisites in the conversation and saves the answer among the facts of the course; there is no second mandatory record, and the plan does not wait |
| DIAG-38 | After the plan is approved, a check of new prerequisites is only offered and starts with the learner's consent |
| DIAG-48, ONB-59 | A question and its first answer are never rewritten. A correction or a late answer from another chat is added with its date; a finished record keeps its outcomes |
| ONB-57 | The agent says that the diagnostic has begun and that it is finished |

Proposals in this section, not confirmed by the owner: DIAG-24–DIAG-26, DIAG-28–DIAG-31, DIAG-37, DIAG-38, DIAG-42, DIAG-43 (question 27), DIAG-44, DIAG-45, DIAG-48, ONB-57, ONB-59. The other rules are approved.

Rules of the group in other Tasks: the diagnostic of a recipient, DIAG-32–DIAG-34, DIAG-40, DIAG-41, DIAG-46 and DIAG-47, in [Task 43](43-import-course.md), DIAG-39 and the reminder of DIAG-41 in [Task 59](59-recipient-onboarding.md). It uses the same record and operations; its end opens the lessons whatever the answers are. The summary of the results is shown and confirmed with the plan in [Task 16](16-plan-from-sources.md).

**What the learner may say.**

| Words | Meaning | Can a plan be approved |
| --- | --- | --- |
| «Не знаю» to one question | An answer; the block goes on | After the block |
| «Не знаю» to each question | The block is finished, the prerequisites are unverified | Yes |
| One «не знаю» to the whole block | Question 27; until then the agent asks for each remaining question | No |
| «Пропусти этот вопрос» | No answer yet. The agent asks whether to record «не знаю» | No |
| «Хватит» | The block stays open; the agent names how many questions remain | No |
| «Я новичок, вопросы не нужны» | A self-description. The agent shows the questions and offers «не знаю» | No |
| «Не буду отвечать», «позже», silence | Declined or put off; the course stays a draft | No |

**States of a record.**

| State | Event | New state |
| --- | --- | --- |
| No record | The first question is asked | In progress |
| No record | Declined or put off | No record |
| In progress | An answer, questions remain | In progress, the answer is saved |
| In progress | The last chosen question gets an answer | Finished; outcomes and the time are fixed |
| In progress, mandatory | «Хватит», refusal, «позже» | In progress |
| In progress, optional | «Хватит» | Finished; prerequisites without an answer are unverified |
| In progress | Restart, closed chat, another chat | In progress, continues with the first unanswered question |
| Finished | New key prerequisites before the approval of the plan | The same record; the agent asks in the conversation, and the plan does not wait |
| Finished | A wish to repeat or go deeper, before or after the approval | The same record; a new optional one, which neither appears in `missingForPlan`, nor sets `blocksPlan`, nor closes a shown plan |

**Edge cases.** Two chats run one diagnostic: there is one record, and the second chat goes on with the unanswered question. Both answer the same question: the first saved answer stays, the other one is added to it, and the agent asks which one counts. The question that clarifies a contradiction must arrive in the same call as the answer that caused it, otherwise the block ends before it is asked. A doubt about the last answer is sent with that answer too. A material was removed after a question about it: the answer stays. The course is deleted: its diagnostics go with it, observations already used in another course stay there.

**Different from Stepik.** The saved Stepik materials show no diagnostic before a course, so there is no pattern. A Stepik module may wait for points in another one; here no answer closes anything.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [DiagnosticRecord](../../../docs/contracts/entities/learner.md#diagnosticrecord) | `kind`, `state`, `startedAt`, `finishedAt`, `usedObservations`, `premises` with their outcome and interpretation, `questions` with text, answer, outcome and clarifications | Stored, several per course. One write holds the answers, the outcomes and the end. After the end only clarifications are added and, while the course is a draft, interpretations change |
| [DiagnosticView](../../../docs/contracts/entities/learner.md#diagnosticview) | The record with `unansweredQuestionIds` and `blocksPlan` | Derived. `blocksPlan` is true while a mandatory record is not finished |
| [DiagnosticHistory](../../../docs/contracts/entities/learner.md#diagnostichistory) | `diagnostics`, `pastObservations`, `totalPastObservations` | Derived from the records of this course, and from finished diagnostics and graded exercises of the other courses |

- The outcome of a prerequisite is `observed` when it has an answer other than «не знаю», otherwise `unverified`; a prerequisite named as doubtful is always `unverified`.
- This Task adds operations on the table `diagnostics`. From [Task 16](16-plan-from-sources.md) on, which creates proposals and adds this closure, a changed interpretation first closes a shown plan as `outdated` ([order](../../../docs/contracts/entities/persistence.md#курс-и-план)).
- A diagnostic does not change the change number of the course. No score of the diagnostic and no level of the learner is stored anywhere.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_course_read:diagnostic` | Agent, before the start, on return in any chat and before an explanation | `courseId`: required | [DiagnosticHistory](../../../docs/contracts/entities/learner.md#diagnostichistory): the newest record first, questions word for word in their order; up to 100 past observations, the newest first, and their total | Common only | None. Safe to repeat |
| `learn_learner_write:diagnostic-start` | Agent, together with the first question | All required. `courseId`; `diagnosticKind`: `required` for a draft, once; new prerequisites after its end are asked in the conversation; `optional`, with the learner's consent, for an active course and for a draft whose mandatory record is finished; `premises`: at least one; `questions`: at least one for each prerequisite; `usedObservations`: values from `pastObservations`, may be empty | [DiagnosticView](../../../docs/contracts/entities/learner.md#diagnosticview) in progress | `dsh-learn/precondition-failed`: `goal-missing` or `learner-material-missing`. `dsh-learn/invalid-input` with `unknown-value` for a kind that does not fit the course | Writes `diagnostics`. While a record of this kind is open, that one comes back and the sent questions are not added |
| `learn_learner_write:diagnostic-update` | Agent, after each answer | `courseId`, `diagnosticId`: required, and at least one of: `answers`: verbatim text and `outcome` (`correct`, `with-error` or `do-not-know`), each question once; `clarifications`: only for a question that has an answer or gets it in this call; `addPremises`; `addQuestions`; `withdrawQuestionIds`: only unanswered ones; `doubtfulPremiseIds`: the whole list, replaces the former one; `interpretations`: only in a draft, `null` removes one; `finishOptional`: default `false`, `true` only for `optional` | [DiagnosticView](../../../docs/contracts/entities/learner.md#diagnosticview) after the write | `dsh-learn/entity-not-found`: `diagnostic`, `question`, `premise`. `dsh-learn/invalid-input`: `not-allowed-together` for a finished record that gets more than answers, clarifications and interpretations, and for interpretations in an active course, `duplicate` for a used name with another text, `empty` when a mandatory record would keep no answered question | Writes `diagnostics` once. The same answer, clarification or question is not written twice; another answer becomes a clarification |

Full descriptions, the source of truth: [`learn_course_read:diagnostic`](../../../docs/contracts/creation-course.md#learn_course_readdiagnostic), [`learn_learner_write:diagnostic-start`](../../../docs/contracts/creation-course.md#learn_learner_writediagnostic-start), [`learn_learner_write:diagnostic-update`](../../../docs/contracts/creation-course.md#learn_learner_writediagnostic-update).

**Limits.** A prerequisite, a question, an answer, a clarification and an interpretation have 1–2,000 characters; a longer answer goes on in clarifications. `premiseId` and `questionId`: 1–64 characters of Latin letters, digits, `-` and `_`, unique in the record.

**Order inside one update:** withdraw questions, add prerequisites, add questions, write answers, clarifications, doubts, check the end. A prerequisite left without questions disappears. The mandatory record ends by itself in the call that leaves no unanswered question; there is no field to end it.

**Lists.** Records are sorted from new to old, without pages; a long answer is continued with the `more` view of Task 13. Withdrawn questions are not returned. Past observations have no filter: the agent chooses the relevant ones, and the server does not judge their relation to the subject.

**Events:** none for a course created here, because the panel shows nothing of the diagnostic. Task 43 adds `lessons-opened` for an installed course.

**Used and extended operations.**

- `learn_course_read:course` (Task 13): this Task fills `missingForPlan` with `diagnostic` while no mandatory record is finished, or while a new one is open.
- `learn_profile_read:learner` (Task 14): goal, experience and difficulties for the choice of questions.
- `learn_material_read:list` and `learn_material_read:text` (Task 48): what was read, for questions that fit the materials.

## Dependencies

- Blocking: [Onboard a new course in the chat](14-onboarding-profile.md) supplies the draft, the goal, the self-description and the onboarding skill that this Task extends.
- Blocking: [Add course materials in the chat and see what was read](48-add-materials.md) supplies the materials that were read: questions are chosen after the goal and the materials (DIAG-03, DIAG-36).
- Related, not blocking: [Build the course knowledge base and search it](47-course-knowledge-base.md). The base is normally built before the diagnostic, but the questions do not need it.
- Consumed by [Build a personal plan from the learner's sources](16-plan-from-sources.md), which refuses a plan without a finished diagnostic; [Get help from the AI teacher in the chat](20-teacher-help.md); [Import a course](43-import-course.md).

## Acceptance Criteria

- [ ] After the goal and the materials the agent asks a few questions about them in the chat and says when the block begins and ends. Points, attempts, progress and marks do not change, and the panel shows nothing of it (scenario 2, DIAG-01–DIAG-11, ONB-57).
- [ ] «Не знаю» to every question finishes the block and leaves the prerequisites unverified. «Хватит», a request to skip, a refusal and «позже» leave it open: the course stays a draft with all answers saved, and the server names the diagnostic as missing for the plan (DIAG-12, DIAG-27–DIAG-31, DIAG-42).
- [ ] The record keeps the self-description apart from the answers. A contradiction leads to one short clarification, and a remaining doubt is stored as unverified. Observations from another course are named with their date and give no credit: the prerequisite is asked again. A request for a hint during the block gets none (DIAG-13–DIAG-25).
- [ ] After a restart and in another chat the block continues with the first unanswered question. Two different answers to one question are both kept with their dates, and a finished record keeps its outcomes (DIAG-48, ONB-59).
- [ ] New materials with new key prerequisites after the end lead to questions in the conversation; the finished record stays unchanged and the plan does not wait. A deeper check on request, also before the plan, starts and delays nothing (DIAG-18, DIAG-37, DIAG-38, DIAG-44, DIAG-45).

## Testing

- Service tests on a temporary store: every row of the table of states; the order of the fields in one update; withdrawing the last question; a repeat of each call; answers from two chats; an update of a finished record; an optional record in a draft before and after the end of the mandatory one; interpretations in a draft and in an active course; a start without a goal and without a read material.
- Tests of past observations: two courses of the profile, a deleted one, more than 100 observations, and that no text of a chat is returned.
- Conversation fixtures in a technical and a non-technical subject: known prerequisites, «не знаю» throughout, a contradiction, a refusal, a request for a hint during the block.
- On the disposable stand with a real model: one block with a restart in the middle; check that the stored answers are the learner's words. Run `pnpm run check`.

## Out of Scope

The summary, its confirmation and the support for unverified prerequisites in the program belong to [Build a personal plan from the learner's sources](16-plan-from-sources.md). Opening the lessons of an installed course belongs to [Import a course](43-import-course.md), a changed plan after new observations to [Change the plan and adapt the course](19-plan-changes.md).

## Comments

- 2026-12-29 — Claim: `task-dsh-learn-roadmap-15` from `2c30c40121aba3d483f36b43e3cb2fb568db666f`.
  The owner approved the four concurrent starts at 19:28:30 MSK: «Да, запускай все четыре».
  DSL-14 and DSL-48 are resolved; DSL-47 is not a blocker. Reserved disposable stand port `43182`
  for DSL-15 only; no TCP listener or other active reservation. No stand data was accessed.
- 2026-12-29 — The owner's temporary override until GAT1765 is usable sets all roles to `openai-codex`:
  ordinary `gpt-6.2-sol` (`high`, readback confirmed), implementer `gpt-6.2-sol` (`high`), complex and
  reviewer `gpt-6.2-sol` (`xhigh`), researcher `gpt-6.1-terra` (`medium`), simple `gpt-6-luna` (`low`).
  The other roles have not run. Workflow defaults are unchanged.
- 2026-12-29 — Keep the diagnostic in chat only: about 5–10 minutes, no scores, dated observations and
  unverified prerequisites. No panel or Penpot, no DSL-11 progress, DSL-84 native control motion or
  DSL-85 shared view transitions, and no new consent gate for a user-selected model or duplicate
  of the DSL-47 correction. Keep merges serialized. This step does not start preparation or implementation.
