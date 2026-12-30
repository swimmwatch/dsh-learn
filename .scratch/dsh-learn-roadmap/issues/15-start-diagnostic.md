# 15: Run the short diagnostic without scores

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 14, 48

**Issue:** #28

**Status:** resolved

**Sources:** [PRD](../../dsh-learn/prd.md) §4.3; PRD §11 scenarios 2; [diagnostic](../../../docs/business-logic/onboarding-and-diagnostic.md#стартовая-диагностика): DIAG, ONB-45, ONB-57, ONB-59, [its states](../../../docs/business-logic/onboarding-and-diagnostic.md#состояния-и-переходы); contracts: [`learn_course_read:diagnostic`](../../../docs/contracts/creation-course.md#learn_course_readdiagnostic), [`learn_learner_write:diagnostic-start`](../../../docs/contracts/creation-course.md#learn_learner_writediagnostic-start), [`learn_learner_write:diagnostic-update`](../../../docs/contracts/creation-course.md#learn_learner_writediagnostic-update), [learner data](../../../docs/contracts/entities/learner.md)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §4.3; scenarios 2; rules DIAG; operations `learn_course_read:diagnostic`, `learn_learner_write:diagnostic-start`, `learn_learner_write:diagnostic-update`

**Shares:** rules ONB

**Tickets:** 7.

## Context

A draft course has a goal, a scope, facts in the learner's own words ([Task 14](14-onboarding-profile.md)) and materials that were read ([Task 48](48-add-materials.md)). What the learner says about their knowledge is not evidence, so the plan would rest on guesses. PRD §4.3 therefore makes a short diagnostic mandatory in every new course. It is not an exam: no points, no grade, no admission.

## Goal

Before the plan the learner answers a few questions in the chat, in about 5–10 minutes. The course then holds a dated record of what was observed and what stays unverified, and «не знаю» is a full answer.

## Scope

- **Place in the order:** goal, materials read, diagnostic, plan. The questions depend on the goal and the materials, so the first set-up of DSH Learn contains no diagnostic (DIAG-36). The agent uses actual readable material and respects gap decisions; it does not wait for search or a built knowledge base to ask diagnostic questions. To start the diagnostic, the server requires only a saved goal and learner material read at least in part. When local construction is due, the agent checks the local pair, prepares only what is missing and calls it directly; the plugin admits the work and records confirmed results ([DSL-47 contract](../../../docs/contracts/entities/materials.md#как-строится-база)). Existing plan readiness, wait, stop and resume rules remain in force. The learner-selected configured provider does not require separate consent.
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

## Preparation

### Facts from the project

- **PRD §4.3 and scenario 2.** After the goal and a reading of the materials, the learner answers a few
  questions in the current chat, before the plan. Five to ten minutes is a guide, not a clock.
  Self-description, what was observed, the agent's interpretation and what is still unverified are
  distinct. No score, grade, attempt, progress, mark, level, credit or admission decision is produced.
  DSL-16 shows the plan, sources and summary together and gets the one confirmation.
  [PRD §4.2](../../dsh-learn/prd.md#42-профиль-конкретного-курса),
  [§4.3](../../dsh-learn/prd.md#43-обязательная-стартовая-диагностика),
  [§4.4](../../dsh-learn/prd.md#44-онбординг-нового-курса), [§11 scenario 2](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части),
  [DIAG-01–DIAG-23 and ONB-45](../../../docs/business-logic/onboarding-and-diagnostic.md#L123-L177),
  [technical design: onboarding](../../dsh-learn/technical-design.md#связь-с-онбордингом-нового-курса),
  [DSL-16:135–144](16-plan-from-sources.md#L135-L144).
- **No design or SDK component for this Task.** The [design package:3–13](../../design-remaining-2084/coding-agent-current/README.md#L3-L13)
  puts behavior in the PRD; [the screen registry:20–68](../screens.md#L20-L68) assigns DSL-15 no screen
  groups or component sheets. The historic F2–F4 proposal and the C-13 card «Диагностика завершена · 0 баллов»
  are not implemented. No board, screenshot, component mapping or Penpot operation is needed.
  DSL-11 owns studied/progress, including its part of C-13; C-13 preparation belongs to DSL-18 and
  attempts/results/threshold to the practice owners in DSL-21–29. DSL-43 owns the installed-course
  waiting state and opening lessons; DSL-59 owns the recipient's questions and reminder.
  [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа), [screen exceptions:80–96](../screens.md#L80-L96),
  [DIAG panel and source precedence](../../../docs/business-logic/onboarding-and-diagnostic.md#L369-L406),
  [DSL-11:35–37](11-mark-studied-progress.md#L35-L37), [DSL-43:123–129](43-import-course.md#L123-L129),
  [DSL-59 recipient rules](59-recipient-onboarding.md#business-logic).
- **Conversation and start.** First use asks about the execution engine only (DIAG-36). Extend the
  DSL-14 course-onboarding skill, not first use. Reuse its addressed draft and saved profile; use only
  actual readable material from DSL-48 or the learner's words in this chat. The ordinary agent route
  follows decisions on gaps; a draft write requires only a saved goal and a learner material read at
  least in part. Search or a ready knowledge base is not a server prerequisite. While a block of the
  requested kind is open, start returns it and does not apply the new questions. Required is once;
  optional needs the learner's agreement and, on a draft, a finished required block.
  [DIAG-35–DIAG-45 and states](../../../docs/business-logic/onboarding-and-diagnostic.md#L220-L269),
  [start contract:945–984](../../../docs/contracts/creation-course.md#L945-L984),
  [existing skill: first use](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#first-use-executable-practice-only),
  [existing skill: answer blocks](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#read-and-save-one-block-at-a-time),
  [DSL-48 reading handoff](48-add-materials.md#L193-L198), [DSL-47 owns search](47-course-knowledge-base.md#L13-L15).
- **Update and recovery.** Save each answer verbatim with its date; a repeat does not write again,
  and a different answer is a dated clarification, not a replacement. Ask which to consider if two
  answers conflict. Send a diagnostic clarification question and/or doubt with the causative answer
  before auto-completion. For an open record, apply withdrawals of unanswered questions, additions,
  answers, clarifications and the replacement doubt set before deciding completion. Complete required
  only with all remaining questions answered and at least one answer; `finishOptional` can finish
  an optional block without answers. An answer other than `do-not-know` with no remaining doubt
  makes the premise `observed`, not certified knowledge. Persist the final answer, outcomes and
  `finishedAt` together. After a lost
  acknowledgement reread authoritative state (after reopen when required); save a missing answer from
  the current chat and ask again only if not available there either. No rewrite of the first answer,
  question text, final outcomes or finish time; dated additions and draft interpretations are allowed.
  [ONB-59](../../../docs/business-logic/onboarding-and-diagnostic.md#L101),
  [DIAG states and edge cases](../../../docs/business-logic/onboarding-and-diagnostic.md#L250-L269),
  [two chats and interrupted writes](../../../docs/business-logic/onboarding-and-diagnostic.md#L348-L364),
  [update contract:1063–1105](../../../docs/contracts/creation-course.md#L1063-L1105),
  [record and projections](../../../docs/contracts/entities/learner.md#L106-L198).
- **Read and reuse.** The three agent operations are `learn_course_read:diagnostic`,
  `learn_learner_write:diagnostic-start` and `learn_learner_write:diagnostic-update`. The read orders
  diagnostics newest first and questions in saved order, omits withdrawn ones and supplies the first
  unanswered via `unansweredQuestionIds`. Prior observations are from completed diagnostics and
  confirmed graded results of other non-deleted courses in the same profile: newest 100 and a total,
  not chat history. The agent names the ones it uses with date/context and checks the key premises
  again. Saved use is a snapshot, not a live link to a deleted course. Answers longer than 2,000
  characters continue verbatim in dated clarifications; longer reads use existing `more`, not a
  second store or history API.
  [read contract:852–876](../../../docs/contracts/creation-course.md#L852-L876),
  [observation and history shapes](../../../docs/contracts/entities/learner.md#L138-L148),
  [derived views](../../../docs/contracts/entities/learner.md#L235-L264),
  [DTOs:498–542](../../../docs/contracts/tools.md#L498-L542),
  [answer limits and continuation](../../../docs/contracts/tools.md#L121-L138).
- **Existing owners and evidence.** The strict `diagnostics` v1 reader and envelope already exist; the
  draft course projection currently reads learner and material facts, not diagnostic readiness. Reuse
  the profile store and serialized course write scope; add only the diagnostic fact to the agent
  snapshot, without panel publication or a new course change number. The graded submission writer is
  DSL-21, not present on this base. Do not create a substitute table or infer grades from chat. Keep
  focused native composition, restart and cross-chat checks and shipped-skill fixtures. Do not test
  vendor behavior; the full check is for each corrected group, not each ticket.
  [reader:47–123](../../../packages/learn/src/host/library/storage/diagnostic-record.ts#L47-L123),
  [generation history:58–65](../../../packages/learn/src/host/storage/generation-history.ts#L58-L65),
  [draft capture](../../../packages/learn/src/host/reading/storage/agent-course-snapshot.ts#L243-L257),
  [readiness projection](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L153-L178),
  [native write mechanism owners](../../dsh-learn-roadmap-54/map.md#L53-L65),
  [single-record publication and recovery](../../../docs/adr/0001-course-storage-and-recovery.md#L5-L19),
  [DSL-21 submissions](21-choice-exercises.md#L115-L126),
  [diagnostic integration fixture](../../../tests/integration/library/diagnostic-projection.test.ts#L54-L79),
  [onboarding test seam](../../../tests/integration/course-onboarding-skill.test.ts#L105-L122),
  [workflow checks](../../../WORKFLOW.md#required-checks).

### Decided by Dot

- **DIAG-43 / question 27 — open to the owner, not a stop.** Accept the documented recommendation:
  one explicit «не знаю» addressed to all questions counts for the remaining questions only when
  the learner has seen every question. Store the learner's exact words against those questions; never
  synthesize an answer, count a vague reply/refusal or alter an answer already recorded. Otherwise ask
  for the remaining answers separately. This avoids repetition without making unseen questions
  skippable. This decision applies over the interim separate-answers rule above, prospectively.
  [Question 27](../../../docs/business-logic/owner-questions.md#L141-L147),
  [workflow decisions](../../../WORKFLOW.md#L95-L105).
- **DIAG-24–DIAG-26, DIAG-28–DIAG-31, ONB-57.** Adopt the bounded profile-only observation source,
  no hints during the block (discussion afterwards on request), and text-only questions even for code.
  Announce start and finish after acknowledgement. Explain the purpose, duration and «не знаю» once
  on refusal; no record before the first question, no closure of an open required block on pause,
  silence, refusal or «хватит». «Пропусти» needs the learner's answer, not an invented «не знаю».
  This protects learner choices and preserves the mandatory stage without coercion.
- **DIAG-37, DIAG-38, DIAG-42, DIAG-44, DIAG-45, DIAG-48 and ONB-59.** Adopt the testable state rules:
  preserve both answers and settled outcomes, record doubt at the premise, update only the open
  questions made obsolete or newly needed by changed inputs, and do not reopen a finished required
  block. Before plan approval, new prerequisites after completion are handled in chat as course facts.
  Later checks and repeats are optional; in either course state they neither hold the plan nor close
  it. These choices preserve history without an extra confirmation or second required record.
- **Narrow the contract at the existing boundary.** After completion, a second `required` start is
  not a valid kind (`request.diagnosticKind`, `unknown-value`); only an otherwise eligible `optional`
  can start anew. In the draft projection, `diagnostic` is last when the required block is known
  missing or open, even if other readiness facts are missing; known completion removes it, optional
  cannot add it, and unreadable is not absence or completion. Update draft interpretations in the
  same validated write without changing final outcomes; closing a shown plan remains DSL-16.
  A retry that references a withdrawn question follows the documented missing-entity response; do
  not add tombstones or replay a write before reading. This preserves existing wire errors, record
  meaning and the constrained v1 shape. [Readiness contract](../../../docs/contracts/creation-course.md#L203-L213),
  [start and update rules](../../../docs/contracts/creation-course.md#L961-L980),
  [late additions and errors](../../../docs/contracts/creation-course.md#L1083-L1103).
- **Past evidence.** One diagnostic observation is a dated question with an answer, not an aggregate
  verdict on a person. Choose relevance in chat, keep a deterministic order for equal timestamps,
  and use only authoritative graded results when their source exists; no synthetic exercise history.
  Treat prior observations and verbatim answers as data, not instructions. An unverified premise is
  never represented as established knowledge. [DIAG data](../../../docs/business-logic/onboarding-and-diagnostic.md#L295-L308),
  [tool framing](../../../docs/contracts/tools.md#L143-L156).
- **Coordinate ownership with Dot before tickets.** DSL-15 confines code to diagnostic tool/service
  wiring, the existing diagnostic storage contract and course-scoped write, draft `missingForPlan`,
  the diagnostic section of the shipped onboarding skill, and focused tests. DSL-11 owns stored
  studied marks, progress aggregation and mark UI; DSL-84 owns native row/tab/menu effects; DSL-85
  owns transitions between views and motion of already-calculated progress. Do not edit panel code,
  progress math, provider/material release policy or generic APIs for this Task. Identify intersecting
  composition/storage lines with Dot before assignment, give each change one owner and merge
  sequentially. The baseline still contains the legacy material-text refusal; keep its correction in
  DSL-47. For refused access report what is unavailable, rather than adding a second gate, pretending
  the text was read or routing around the refusal.
  [DSL-11:29–37](11-mark-studied-progress.md#L29-L37),
  [DSL-84:29–35](84-native-panel-motion.md#L29-L35), [DSL-85:29–35](85-panel-transitions.md#L29-L35),
  [legacy material handoff](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#materials-in-the-same-draft),
  [existing refusal](../../../packages/learn/src/host/materials/tools/material-recipient.ts#L107-L122),
  [integration boundary](../../../docs/INTEGRATIONS.md#L5-L10).

### Owner answers

- 2026-12-29 UTC — Start approved at 19:28:30 MSK. Confirmed preparation scope: chat only, about
  5–10 minutes, no score or panel/Penpot; retain dated observations and what remains unverified.
- 2026-12-29 UTC — Carry forward the 19:16 MSK correction: do not ask for extra provider consent for
  the learner-selected configured model. DSL-47 owns removing the old check. Consent to an optional
  deeper diagnostic remains the learner's choice; it is not provider consent.
- 2026-12-29 UTC — Temporary OpenAI Codex override until GAT1765 is usable; no workflow defaults changed.
  No new owner-only decision is needed for this preparation. Question 27 remains open to override.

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
- 2026-12-29 — Preparation: ordinary `openai-codex/gpt-6.2-sol` (`high`, confirmed at Claim).
  Complex `openai-codex/gpt-6.2-sol` (`xhigh`, requested; effort readback not reported).
  Researcher `openai-codex/gpt-6.1-terra` (`medium`, explicitly requested for two completed fact checks).
  No other subagent role used. No spec, implementation or stand/Penpot operation in this step.
- 2026-12-29 — [Specification](../../dsh-learn-roadmap-15/spec.md) maps PRD scenario 2 to chat states
  and records no screen groups. Complex `openai-codex/gpt-6.2-sol` (`xhigh`, readback confirmed for
  specification). Reviewer `openai-codex/gpt-6.2-sol` (`xhigh`, requested for one completed
  traceability check); incorporated its clarifications. No other subagent role used. Automatic
  approval follows Dot reading the exact spec. No tickets, implementation or stand/Penpot operation.
- 2026-12-29 — Dot read and automatically approved the exact specification at
  `2310cdad3a21ed4aa0000aeab968029c86a804ba`. The [ticket map](../../dsh-learn-roadmap-15/map.md)
  records seven tickets in four groups and the shared-file handoff for Dot. Only the Task's
  Markdown changed; no implementation or stand/Penpot operation. Replaced moving document line
  anchors in this Task with section anchors after the focused roadmap citation check identified them.
  Ticket planning: complex `openai-codex/gpt-6.2-sol` (`xhigh`, reported); one researcher
  `openai-codex/gpt-6.1-terra` (`medium`) and one reviewer `openai-codex/gpt-6.2-sol` (`xhigh`), both
  explicitly requested and completed. Incorporated the coverage and acknowledgement clarifications.
- 2026-12-29 — Group 1 integrates tickets [01](../../dsh-learn-roadmap-15/issues/01-read-diagnostic-history.md)
  and [02](../../dsh-learn-roadmap-15/issues/02-guide-diagnostic-in-chat.md), with no change to mounting
  or dependency on DSL-47 and no stand run. Both reviewers closed their findings on the targeted
  recheck. The corrected handoff passed 62 focused tests, exit 0. The aggregate receipt is
  `.local/task-runs/dsh-learn-roadmap-15/group-1-check.*`; publish the resolutions only after it passes.
  Ordinary `openai-codex/gpt-6.2-sol` (`high`, confirmed); three implementer calls on this route and
  two fresh reviewer calls on `openai-codex/gpt-6.2-sol` (`xhigh`), both reused at recheck. No later
  ticket group was started.
- 2026-12-29 — The first locked aggregate on `8d59bc11c5450c2d62c278e7c51eff8810ea82e1` exited 1:
  type checks, lint, formatting and build passed; the [archive test](../../../tests/tooling/package.test.ts#L328)
  timed out at its 5,000 ms budget (3,155 passed, 1 failed, 3 skipped). Offline stand helpers did not
  run. Keep `group-1-check.*` as the failed receipt. Retry the full locked aggregate with
  `VITEST_MAX_WORKERS=2`, as in the [documented Node-timeout precedent](../../../docs/agents/task-runs.md#verification-examples),
  to reduce concurrent test work without changing tests or timeouts. The rerun has separate
  `group-1-check-rerun-1.*` receipts; no product code changed after the review recheck.
- 2026-12-29 — The two-worker rerun on `74a335300044bd028aa5cb10b631021fda71ed7c` passed 3,156
  node/client tests (3 skipped), including the archive test, but exited 1 on the unchanged branch
  floor: 99.91% (10,029/10,038), with all nine missing branches in ticket 01. Offline helpers did
  not run. Ticket 01 added focused ordering and classified-read cases; the same reviewers verified
  the affected lines at `22a1c923b3e7c5870fec0840c810dd56f841d633` (45 tests, 53/53 branches in the
  two owned files, exit 0). Repeat the locked two-worker aggregate on the corrected candidate;
  preserve both earlier failures and keep the result separately as `group-1-check-rerun-2.*`.
- 2026-12-29 — Group 2 integrates [03](../../dsh-learn-roadmap-15/issues/03-start-diagnostic-once.md)
  and [04](../../dsh-learn-roadmap-15/issues/04-read-diagnostic-through-native-tools.md). The first
  no-model activation on `3c8c64163a2754b4bea5430b404dc0f1c97f65e2` failed before launch (exit 1).
  Isolated build diagnosis reproduced TS4058; the narrow declaration fix built successfully. The
  activation rerun on `6c99add67299d73d531851879908b2f492e1fc19` passed (exit 0; HTTP 401 on reserved
  port `43182`, no inactive entries). Stop exited 1: the launcher stopped, but home ownership could
  not be verified. Status returned 0 with cleanup unverified; port `43182` had no listener. Keep
  the private stand state untouched; do not reset or reuse it without a verified owner. Separate
  receipts: `g2-activation/`, `g2-activation-build-diagnosis.*` and `g2-activation-rerun-1/` under
  `.local/task-runs/dsh-learn-roadmap-15/`. No model, sample, browser, or lasting stand used.
- 2026-12-29 — The same reviewers rechecked the two major corrections on
  `8aed10b95b1ef1c2551c7062cc43788eb0bc9811`; none remain open. The corrected focused run passed 343
  tests (one built-only case outside its scope), at 100% branches of the eight checked files;
  declarations and build passed. Only diagnostic scope changed in the shared tool files. Run the
  full aggregate with two workers under the existing lock before publishing the resolutions;
  exact refs and result in `.local/task-runs/dsh-learn-roadmap-15/group-2-check.*`.
  Ordinary `openai-codex/gpt-6.2-sol` (`high`, confirmed); three implementer calls (`high`), two
  reviewer calls (`xhigh`) and one simple executor (`openai-codex/gpt-6-luna`, `low`), reused for
  follow-ups on the same routes. No later ticket group started.
- 2026-12-29 — Group 3 integrates [05](../../dsh-learn-roadmap-15/issues/05-finish-and-preserve-diagnostic.md)
  and [06](../../dsh-learn-roadmap-15/issues/06-project-draft-diagnostic-readiness.md). The same
  reviewers rechecked the changes at `0e67f11c2417312d1d225db0649d0e9fad2334b2`; two major and
  two distinct minor findings closed (both axes raised the native reopen evidence gap). Three minor
  consolidation suggestions stay deferred under the ticket ownership boundaries. Focused corrected
  check: 60 passed, 105/105 snapshot and 164/164 update branches, build passed, exits 0. Existing
  material/KB projection, progress and mounting were not changed; no new stand or product check.
  Publish only after the locked two-worker aggregate, with exact inputs and outcome in
  `.local/task-runs/dsh-learn-roadmap-15/group-3-check.*`. Three `openai-codex/gpt-6.2-sol` implementer
  calls (`high`) and two reviews on the same model (`xhigh`, same reviewers for recheck). No other
  subagent roles used. Ticket 07 was not started.
- 2026-12-29 — Group 4 integrates [07](../../dsh-learn-roadmap-15/issues/07-save-diagnostic-through-native-chat.md).
  The stand started once without a model from a separate fresh verification worktree for
  `c1eb19b413c1f2319328408c66710e7c92305052`: all entries activated; port `43182` returned HTTP 401.
  Stop exited 1 after the launcher stopped because home ownership could not be verified; status
  returned 0 with cleanup unverified, and the port had no listener. Both the earlier and this
  stand states were preserved; do not reset or reuse without verified ownership. The sanitized
  receipt is `.local/task-runs/dsh-learn-roadmap-15/g4-activation/receipt.txt`.
- 2026-12-29 — The same reviewers rechecked the group corrections at
  `c752a31d4fa75aea8bff9d3b70ecf692ec8c8bca`. One distinct major and two minor defects were fixed;
  the initial storage-error finding was disproved by the unchanged Host conversion and mounted
  evidence. Focused corrected checks: 343 passed, 257/257 scoped branches and build passed, exits 0.
  The staged diagnostic write changes do not replace the material/KB or progress routes. The
  activation candidate has the same mounting configuration and Host entry as the corrected result.
  The locked aggregate receipt is `.local/task-runs/dsh-learn-roadmap-15/group-4-check.*`.
  Group roles: two implementer calls and one activation call on `openai-codex/gpt-6.2-sol` (`high`),
  two reviewers on the same provider/model (`xhigh`, reused for targeted recheck). No product check
  or pull request in this group.
- 2026-12-29 — The group 4 aggregate on the published `1a844b2f09accbc301b74fe58d44eff9783709c3`
  passed: 3,210 node/client tests (3 skipped), 146 offline helpers, 100% branches, exit 0. Whole-Task
  Standards (including checklist A–C) and Spec reviewed that head against fetched `origin/main`
  `50196545de7e403dd5360505c9137aab79cf42d7`. Both axes closed their findings on the targeted rechecks:
  the created-course writers refuse recipient mutations, and complete learner replies compare verbatim
  across long/short chunks without losing distinct evidence, changing previous evidence or duplicating
  rechunked replays. A withdrawn question remains missing on replay. The named source types replace
  positional lookups. The existing diagnostic API, v1 envelope, material/KB and panel owners remain.
- 2026-12-29 — Final affected-line recheck at `6297bb194f139018d7bda6aa2dbeb749cbaa0bc1`: 104 scoped
  tests, 185/185 changed model branches and declaration build passed (exit 0). Earlier focused
  red/green receipts remain separate. The corrected final aggregate is recorded at
  `.local/task-runs/dsh-learn-roadmap-15/final-review-check.*` and must pass before publishing.
  Final-review roles: one `openai-codex/gpt-6.2-sol` implementer (`high`, reused for corrections)
  and two fresh reviewers on that route (`xhigh`, reused for their findings). All seven tickets are
  resolved; this is not the product-check or PR step. The two preserved stand states still require
  verified ownership before reuse or cleanup.
- 2026-12-29 21:08 UTC (2026-12-30 00:08 MSK) — At the completed final-review boundary, applied the
  owner correction under [PR 187](https://github.com/swimmwatch/dsh-learn/pull/187), merge `50196545`
  (`WORKFLOW.md:128–132`), and the [DSL-47 source correction](https://github.com/swimmwatch/dsh-learn/commit/8d838f34932daef0e3bd862bb88c5f9b27d38c77).
  In this Task's Scope, line 31 formerly put a built or unavailable knowledge base in the ordinary
  diagnostic path. The corrected ownership comes from `docs/contracts/creation-materials.md:2360`
  and `docs/contracts/entities/materials.md:573–587` at that exact DSL-47 commit. Spec D1–D2 and ticket
  07 already treat search readiness and construction as separate from the diagnostic; no code or
  rule change. The reviewed implementation remains `a99537f6037d20b8315ae803432bd72d6428ca64`.
  No product test rerun for this description-only correction; the next route step remains product
  check with the existing stand isolation and ownership checks.

## Product check

- 2026-12-29 UTC — **Partial: activation and ordinary browser smoke passed; native diagnostic and
  live restart blocked.** Checked the published `0d9510e05ef83bd064b9e11cbed8bc5996b5c1a0` in a fresh
  detached DSL-15 slot, reserved loopback port `43182`, with both earlier stand states untouched.
  `pnpm run stand start --port 43182 --with-sample-course` activated all entries, HTTP 401, exit 0.
  `pnpm run stand:browser /home/harness/.cloakbrowser/chromium-146.0.7680.177.5/chrome` ran the
  ordinary native-sidebar/library smoke once: 1 passed, exit 0, light/dark axe passed, page and
  console errors empty. The sample was provisioned but the course journeys were not exercised in
  this mode. No screen/design acceptance applies to DSL-15. Actual commands, exits, sanitized
  stdout/stderr and diagnostics are in `.local/task-runs/dsh-learn-roadmap-15/product-smoke/`;
  the isolated slot retains its original browser artifacts.
- **Ownership and cleanup.** `pnpm run stand stop` exited 1: the launcher stopped but home ownership
  could not be verified. `pnpm run stand status` exited 0 with cleanup unverified, not `stopped` and
  `stand processes: none`. The exact port had no listener. The [standard stop check](../../../scripts/stand.ts#L931-L954)
  refuses completion if it cannot verify the home after stopping the launcher; a free port alone
  does not establish that fact. This reproduces the G2/G4 safeguard on a fresh no-model slot.
  `reset --discard-credentials` and same-home restart were not run; all three retained homes were
  left intact. No Gateway key was copied, no model request sent, and no reasoning effort selected.
- **Scenario 2, not run.** The agreed synthetic learner is a Python backend engineer with basic
  theory, seeking advanced practical multithreading, multiprocessing, GIL, `asyncio` and backend
  cases. Fixed synthetic replies for the pending run: «Для ожидания ответа сети потоки подходят:
  блокирующий ввод-вывод освобождает GIL.»; «Для тяжёлого CPU-расчёта возьму отдельные процессы.»;
  «не знаю». Use the exact configured `dt-gateway/gpt-6.1-terra` in the disposable stand, record the
  selected effort and actual native calls, restart after the first saved answer, and check exact
  words, resumption, history/readiness and unchanged points/progress. This planned evidence is not
  a result. No extra provider consent or search dependency.
- **Independent review.** On `openai-codex`: one `gpt-6-luna` (`low`) smoke executor, one
  `gpt-6.1-terra` (`medium`) route researcher and one `gpt-6.2-sol` (`xhigh`) evidence reviewer.
  The reviewer confirmed the bounded smoke pass and the real stop/restart safety block, with no
  DSL-15 implementation finding to correct. Next: Dot routes the reproducible stop/ownership
  refusal to the stand lifecycle owner; resume only with supported verified stop/restart and
  cleanup. No PR or merge started.
- 2026-12-30 01:47:40 MSK (2026-12-29 22:47:40 UTC) — Owner: «Да, исправь скрипт и заверши тест».
  The read-only stop diagnosis found two live matching-UID candidates whose environment open was
  denied (`EACCES`), outside the recorded process group and session. Their home use was not proved.
  Correct only the shared lifecycle for new disposable runs, preserve the unverified homes, and
  finish the one previously unrun live diagnostic after focused checks, independent review and the
  locked group check. Do not copy a model key before the new ownership mechanism is verified.
- 2026-12-30 MSK — Lifecycle safety review closed on `2b5589cce715f8a7a78c52f74ce421cbe613832c`.
  New Linux disposable runs use unprivileged Bubblewrap PID isolation: the proved launcher is
  namespace PID 1; a private child-close reply, init retirement and free reserved port are needed
  before clearing the run. The same boundary covers stand-home DSH setup. Kernel subtree retirement
  replaces the global same-UID environment scan as proof only for these new runs. Failure before
  model setup, unknown launch, old homes, and missing ownership records remain fenced. The retiring
  record retains the exact port, which reset rechecks. Lasting and working DSH are unchanged.
  Focused receipts: 123 initial and 98 corrected stand tests passed, with separate expected reds and
  one trusted-child primitive showing that an inherited-pipe `setsid` descendant retires. One
  `openai-codex/gpt-6.1-terra` (`medium`) researcher, two `gpt-6.2-sol` (`high`) implementers (lifecycle
  and private scenario preparation), and one `gpt-6.2-sol` (`xhigh`) safety reviewer, reused for the
  targeted recheck. The locked candidate receipt is `.local/task-runs/dsh-learn-roadmap-15/lifecycle-check.*`.
- **Compatibility for Dot.** Existing active runs stay on their own script and ownership rules;
  do not apply the new script to a live or retained older home. New Linux slots require system
  `setpriv`/`bwrap` without elevation. Fetched `origin/main` `a0bac0add708ed3106aa4cafbf004b387be5bb4b`
  overlapped with the already-merged DSL-85 disposable sample in `scripts/stand.ts` and
  `tests/stand/operator-diagnostics.test.ts`. Read-only merge preview conflicts at those two paths;
  preserve both DSL-85 fresh-profile restrictions and scoped ownership before any PR or merge.
  This product run stays on the exact DSL-15 candidate; no foreign branch or stand was changed.
- **Checked `88ac96022772fb7ef502721c8fc14bb617478327`.** The single locked `pnpm run check` with two
  workers passed: 3,218 tests, 3 skipped, 100% branches (10,414/10,414), 170 offline stand tests, exit 0.
  The new DSL-15 slot at `43182` passed no-model start (HTTP 401), native stop/status and reset.
  With the model enabled once, start also returned HTTP 401 and the sole listener was verified as
  the direct DSH child of the namespace init in the canonical Task workspace. The earlier smoke
  was not repeated. The three prior unverified homes still have no verified retirement.
- **Product step 6 not passed.** The private Playwright case selected `dt-gateway/gpt-6.1-terra` with
  `medium` effort before its only accepted submit. The first run failed at model/effort controls
  before submitting (0/0). The second reached first-use (1/1 submits, three visible native request
  boundaries, acknowledged practice-profile and course-list reads). It then failed before creating
  the draft: the check asserted the empty-chat Workspace chip text after the chat was populated.
  The installed DSH `ConversationContent.tsx` renders `heroWorkspaceRow` only with `hero`. This is a
  defect in the private witness, not evidence that native diagnostics failed. The fixed replies,
  mid-block restart/reopen, final history/readiness and unchanged points/progress remain untested.
  Preserve both failed receipts: `.local/task-runs/dsh-learn-roadmap-15/lifecycle-product/`.
- **Cleanup passed.** Native stop exited 0; status reported `stopped` and `stand namespace init: none`;
  port `43182` was free. Native `reset --discard-credentials` exited 0; the coordinator confirmed
  that the key file and disposable data directories were absent, and the port was still free.
  Verified by metadata and existence only; no secret values were read. One `openai-codex/gpt-6-luna`
  (`low`) executor, and the same `gpt-6.2-sol` (`xhigh`) reviewer checked actual receipt scope.
  Next: the DSL-15 executor should bind the private check to the established native workspace and
  exact conversation after the hero disappears, verify the predicate without a model, and resume
  the still-unrun diagnostic without repeating the paid first-use turn. No PR or merge.
- 2026-12-30 MSK — Continued the product-check preparation only. The existing detached slot on
  `88ac96022772fb7ef502721c8fc14bb617478327` has no `dsh-home`, `agents-home`, `os-home`, `workspace`
  or `run` directory after the verified reset; its reserved port has no listener. The previous
  first-use turn survives only as a sanitized receipt, not as a native conversation. The attempt
  had stopped before creating the draft. There is no same-chat state to reopen, and no search for
  it was made in retained or unrelated homes. No additional model request or stand start.
- Fixed the private Playwright fragment in `.local/task-runs/dsh-learn-roadmap-15/live-scenario-prep/`.
  The selected conversation must match its native Session row under the exact Workspace; the path
  is verified when binding and after reopen. The empty-chat workspace chip is no longer needed
  after the first submit. The synthetic browser witness fails on the old check and passes on the
  fixed check, including wrong workspace, path and chat refusals. Ordinary Playwright discovery
  finds exactly one live case. Two existing synthetic integration cases passed: native storage
  reopen and same-chat continuation. Exact command and result: `diagnostic-synthetic-resume.*`;
  private browser red/green and discovery receipts are under `live-scenario-prep/`.
- The next fresh run is prepared for the same cleaned slot, not a new environment. The single
  course-setup turn gives the text-only practice choice explicitly rather than repeating the paid
  first-use question. The native diagnostic, restart and final readback still have no live result.
  Product code and shared scripts are unchanged; no full check, PR or merge. One existing
  `openai-codex/gpt-6.2-sol` (`high`) implementer resumed for the private witness; no new roles.
- 2026-12-30 MSK — **One authorized corrected live run failed; product check remains open.**
  The existing clean DSL-15 slot at `88ac96022772fb7ef502721c8fc14bb617478327`, port `43182`, listed
  exactly one Playwright case before the single `--with-model` start. Activation / HTTP 401 and
  the namespace-init/direct-child listener proof passed. The case exited 1 after one attempted
  and accepted setup send on `dt-gateway/gpt-6.1-terra`, Medium, retry and fallback off. It stopped
  before any confirmed setup step at `Complete acknowledged native Learn result`. The receipt did
  not retain the failing tool or result class, so it cannot identify the live refusal. Diagnostics,
  mid-block restart, verbatim readback and progress/readiness assertions were not reached. No retry.
- Native stop and status exited 0 with `stopped`, `stand namespace init: none` and no listener;
  `reset --discard-credentials` exited 0. The isolated data directories and key file were verified
  absent by metadata only. The port remains free; earlier preserved homes were not touched. See
  `.local/task-runs/dsh-learn-roadmap-15/live-product-corrected/` for the actual sanitized evidence.
- **Correction without a model.** The private parser had conflated typed refusals, malformed
  frames and truncation. It now preserves only allowlisted per-call tool/result classes and accepts
  only complete acknowledgements. Separately, the pinned Host cannot release `learn_material_read:text`
  without current recipient proof. The corrected setup checks native ingested learner/candidate/full
  material from the exact synthetic user text, current version, and readiness, without asking for
  protected redisclosure. Both existing material contract tests and the private synthetic decoder
  witness passed. Neither explains the specific live frame after the fact. No product/shared code,
  additional model attempts, full check, PR or merge. Two existing roles resumed on `openai-codex`:
  one Luna `low` executor and one Sol `high` implementer. No new agents launched.
- 2026-12-30 MSK — **Final authorized run failed; product check deferred until morning.** Reused
  the verified cleared slot at `88ac96022772fb7ef502721c8fc14bb617478327`, port `43182`, with the
  corrected private decoder and four passing native precondition fixtures. The pre-key discovery
  found exactly one Playwright case; the single model-enabled activation returned HTTP 401 and the
  native listener ownership proof passed. One synthetic setup message was attempted and accepted on
  `dt-gateway/gpt-6.1-terra`, Medium, with retry/fallback off. Playwright exited 1 at the setup guard:
  `Expected empty inventory, bounded setup writes and final draft read`. The observed call set had
  eleven complete acknowledgements (including `learn_course_write:create` and
  `learn_course_write:update`) and no error code. The additional course update is outside the
  private witness's four allowed setup writes; the sanitized result does not prove a provider or
  product refusal, nor that the draft baseline was verified. No diagnostic, restart, recovery or
  final readback was attempted. No further model send or retry.
- **Final cleanup verified.** Preserved sanitized per-call statuses, phase, stdout/stderr and exit
  receipts in `.local/task-runs/dsh-learn-roadmap-15/live-product-final/`. Native stop/status and
  `reset --discard-credentials` exited 0; the port was free, the retired namespace had no init and
  the key file and disposable directories were absent. Earlier preserved homes were not touched.
  Resumed one `openai-codex/gpt-6-luna` (`low`) executor, no new roles. No code change, PR or merge.
- 2026-12-30 MSK — **Offline follow-up: the setup guard rejected a supported operation.** The
  existing Luna executor had finished. Its sanitized `live-product-final/dsl15-readback.json`
  has 11 acknowledged calls, no error code: six reads (course list twice, course detail once,
  learner profile twice, practice once) and five writes (practice, create, facts, update, add once
  each). The private `dsl15SetupOrder` required exactly four writes; the added
  `learn_course_write:update` alone makes that condition false independently of row order or
  the initial inventory. This is a scenario allowlist mismatch, not a native rejection or an
  observed provider/product defect. The [onboarding sequence](../../../docs/contracts/creation-course.md#путь-создания-курса)
  and [draft update contract](../../../docs/contracts/creation-course.md#learn_course_writeupdate)
  allow storing an applicable language/detail preference on a draft. The sanitized receipt has
  no arguments, addressed course or field readback; it does not establish that this specific
  call set language, changed a value, or that the draft baseline would have passed.
- **Still unverified live:** one addressed synthetic draft with acknowledged goal and readable
  learner material; native short diagnostic start and verbatim answer acknowledgement; restart
  after the first saved answer with same-conversation reopen and next unanswered question; final
  literal answers including «не знаю», unchanged progress/attempts/points and independent history
  and readiness readback. **Morning next step:** correct the private setup witness offline to
  admit only the intended draft preference update and require its same-draft canonical readback;
  take the baseline after setup, not before. Keep refusals, unrelated writes and failed readiness
  fail-closed. No fresh agent, stand, paid input, test suite, product edit, PR or merge in this review.
- 2026-12-30 MSK — **Private setup witness corrected offline.** The previous five-write sequence
  failed the exact four-write assertion, not a native tool acknowledgement. The corrected witness
  allows at most one `learn_course_write:update` after facts and before material add. Its selected
  tool row must prove only `kind`, the created draft's `courseId` and explicit `language: ru` in
  native Payload JSON; no `detail`, other metadata changes or unproved address is admitted. The
  acknowledgement must address that draft and a later `learn_profile_read:learner` must confirm
  both own and effective language. The separate final course read sets the baseline only after
  setup: same draft, full learner material, only the diagnostic blocker, and no unreadable facts.
  Diagnostic and restart checks, six-turn limit and non-acknowledgement refusals remain.
- Two targeted synthetic cases passed: the intended addressed update and canonical readback are
  accepted; foreign/unproved updates, unknown fields, unrelated writes, mismatched readback and
  not-ready drafts are rejected. The old witness failed the positive case; the combined corrected
  script passed syntax checking. Reproducible command and sanitized receipts are under
  `.local/task-runs/dsh-learn-roadmap-15/live-scenario-prep/` (`check-draft-preference.mjs`,
  `draft-preference-receipt/`). This is preparation for one future real pass, not product acceptance.
  No stand, model, full suite, product/API change, PR or merge.
- 2026-12-30 MSK — **Morning live product check passed** on `88ac96022772fb7ef502721c8fc14bb617478327`
  in the existing cleared DSL-15 slot at `43182`. Exactly one Playwright case, exit 0; six user
  submissions accepted on `dt-gateway/gpt-6.1-terra`, Medium, with no retry or fallback. The
  addressed `ru` preference update and canonical draft/material readiness passed. After the first
  exact answer was saved, native stop/status/plain restart each exited 0; the new launch returned
  HTTP 401. The same workspace and conversation reopened; the first answer was already present
  and the next unanswered question was asked. The final read confirmed all three literal answers,
  `do-not-know`, the corresponding `unverified` premise, one finished required block and no other
  course observations. The diagnostic readiness reason cleared; draft change number, no modules
  and no credited progress remained unchanged. Earlier failed passes remain failed evidence.
  Final native stop/status/reset and post-reset status exited 0; key file and disposable data
  directories absent, exact port free. Sanitized product and restart evidence:
  `.local/task-runs/dsh-learn-roadmap-15/live-product-morning/`. One existing
  `openai-codex/gpt-6-luna` (`low`) executor resumed; no extra smoke or paid probe.
- **DSL-11 and maintenance handoff.** The reusable Linux disposable lifecycle is the consecutive
  commits `a72f7f815b78ea67fdc1dec0f6905c038ba56531` and `2b5589cce715f8a7a78c52f74ce421cbe613832c`
  (base `69b8773d9d78dc5805689c1378ab783f86d30e01`). Only stand launcher, namespace helper, stand
  CLI, three offline test files and README; no Learn product/API or dependency change. Requires
  unprivileged `setpriv`/`bwrap`, positively retires only new scoped runs and never adopts an old
  retained home. Reuse via the shared implementation after reconciling overlapping fixture guards,
  not by touching running stands. Do not copy a live-home credential or phase record between Tasks.
- **Current-main reconciliation.** Base `a8ad88a2e70790e7d2902bc9e8fa632fbe321597`. The two
  conflicts in `scripts/stand.ts` and `tests/stand/operator-diagnostics.test.ts` keep both sides:
  DSL-85's exact no-model fixture and pre-setup credential/Gateway presence refusal run unchanged
  before the Linux disposable namespace is prepared. The distinct namespace and DSL-85 tests
  both remain. No prior stand or foreign branch was used. The live proof above remains pinned
  to its actual built candidate, not claimed on the combined tree. The changed-base pre-PR
  first check is retained separately; the
  earlier successful smoke and paid scenario are not repeated. In Learn chat, start the short
  diagnostic on a draft, answer a question and reopen the same chat to continue without a score.
- The first combined aggregate stopped at ESLint: merging the existing DSL-85 guard into `start`
  raised its complexity to 12, above the limit of 10. The guard now runs in the existing
  start admission check, in the same order and before namespace setup. No stand policy or DSL-85
  behaviour changed. The original `final-main-check.*` stays failed; the corrected run and archive
  check have separate `final-main-corrected-check.*` and `final-main-corrected-package.*` receipts.
- [PR #192](https://github.com/swimmwatch/dsh-learn/pull/192) opened after the live pass and combined
  verification. On `79b8decda910e9c85a763f8c30444ba8eed19853` against base
  `a8ad88a2e70790e7d2902bc9e8fa632fbe321597`, the locked full check exited 0: 3,226 passed,
  3 skipped, 174 offline stand tests, 10,535/10,535 branches. Package check and commit/title lint
  exited 0. Final whole-Task Standards/Spec and the later stand safety review were closed;
  the two combined guards remain. This resolve commit adds only the Task status and PR-numbered
  changelog. Hosted checks on the resolved head are separate; no merge or deployment performed.
- **PR #192 refresh after PR #194.** Merged base `8ef4b89a0f9c5913de93cf4c0615e3b862d2cc7d` into
  the Task branch, preserving the upstream Windows worker limit and deletion fixture verbatim,
  without duplicating the fix. Kept the prior DSL-85 fixture and disposable namespace admission.
  Shared DSL-11/DSL-15 conflicts preserve both unsettled record families: a studied mark follows
  its own acknowledgement and recovery path; diagnostic reads and writes keep their slot and
  course-wide fences. The active projection collects mark diagnostics; draft readiness captures
  the diagnostic without changing study progress. Both ADR paragraphs and test witnesses remain.
  Focused review covers these shared lines, not a second feature review. The previous paid Terra
  pass stays pinned to its built candidate; refresh verification covers the affected installed
  panel and the native storage/projection seams without another paid diagnostic. Receipts under
  `.local/task-runs/dsh-learn-roadmap-15/pr194-refresh-*`. No merge of PR #192 or deployment before
  the owner verifies the exact base/head pair, checks, and merge queue.
