# 20: Get help from the AI teacher in the chat

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 12, 13, 15, 17, 21, 47

**Issue:** #33

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.2; PRD §11 scenarios 13; [help of the teacher](../../../docs/business-logic/teacher-help.md): TEACH, with the [context of the teacher](../../../docs/business-logic/teacher-help.md#контекст-преподавателя) and the [states of a question](../../../docs/business-logic/teacher-help.md#состояния-обращения); [full solution](../../../docs/business-logic/open-work.md): SOL-01–SOL-07; [search rules](../../../docs/business-logic/materials.md#правила-поиска): KB-11–KB-15, and MAT-160 in the [processing rules](../../../docs/business-logic/materials.md#правила-обработки); contracts [`learn_step_read:draft`](../../../docs/contracts/creation-course.md#learn_step_readdraft), [`learn_step_read:step`](../../../docs/contracts/creation-course.md#learn_step_readstep), [`learn_material_read:search`](../../../docs/contracts/creation-materials.md#learn_material_readsearch), [visibility of the tools](../../../docs/contracts/tools.md#размер-и-видимость)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §8.2; rules TEACH; operations `learn_step_read:draft`

**Shares:** scenarios 13; rules SOL, KB

**Tickets:** about 3.

## Context

[Task 13](13-agent-course-tools.md) lets the agent read a course and link a conversation to it, [Task 17](17-prepare-module.md) lets it read a step, [Task 47](47-course-knowledge-base.md) lets it search the materials. Nothing yet tells the agent how to teach: to ask what is unclear, to give a hint and not the answer, to name the source, to leave points and marks alone. PRD §8.2 and scenario 13 keep the teacher in the chat that the learner chose. The panel is not a chat, and the step open in it is not the subject of a question.

## Goal

In any DSH chat the learner names a course and a step and gets an explanation or a fitting hint that rests on the step and the course materials, while points, attempts, marks and drafts stay as they were.

## Scope

- The instructions of the teacher, in two parts, both through the delivery of Task 13. Its short section of the system prompt gets the rules that always hold: ask for course and step, no answer without a request, no points or marks, no running of code. A bundled skill holds the way of explaining, what to read and how to name sources; the agent loads it when the learner asks for help with a course. A fourth skill beside the three of AGENT-01 is a proposal. No separate profile, preset or examiner exists.
- One new reading: the unsent answer, when the learner asks to look at it.
- The use of the existing readings: course, step, learner facts, diagnostic observations, knowledge base. The search is that of Task 47, by meaning over Qdrant with a Qwen embedding model, by words while the base is not ready.
- The panel gets nothing: no «Спросить по шагу», no «Изменить курс», no chat, no switch of a conversation. A test keeps it so.
- What a server can check, the server checks (TEACH-58): there is no tool for points, marks, sending or changing an answer. The way of explaining, the ban on running code and the request behind a reading rest on the instructions; they are tried with a real model.
- The teacher never runs the learner's code with DSH tools, not even on request (owner, TEACH-65); the same holds for the code of an exercise and of a material (proposal, TEACH-71).
- Open questions, with the recommendation that applies until the answer: may the teacher read an unsent answer by itself ([question 4](../../../docs/business-logic/owner-questions.md#вопрос-4), no, only on request); may the main conversation be changed ([question 35](../../../docs/business-logic/owner-questions.md#вопрос-35), yes, by a request).

## Business logic

**Actors.** The learner asks and names the subject. One AI teacher, the agent of the current chat, reads and answers. The server gives the data and refuses what is not allowed. Help needs no confirmation.

| Rules | What this Task does |
| --- | --- |
| TEACH-01–TEACH-03, TEACH-46 | One teacher answers in the chat that the learner chose, main conversation or not, when the learner asks and names a course or step |
| TEACH-04, TEACH-05, TEACH-45 | The panel sends no question and switches no chat. A course open in the panel is not the subject |
| TEACH-06, TEACH-07, TEACH-10 | If the subject is unclear, asks and offers fitting names; never guesses from the panel. If the step does not exist, says so and does not answer about a similar one |
| TEACH-08, TEACH-09 | A quote with course and step names the subject. The last named or quoted step of this chat stays the subject until another is named; the answer says which step it is about |
| TEACH-11 | A checked answer starts no conversation |
| TEACH-13 | If the chat settings hide the tools, says so and does not go around them |
| TEACH-14, TEACH-15, SOL-07 | First finds out what is unclear, unless the message says it, then explains or gives a hint |
| TEACH-17–TEACH-19, TEACH-62, TEACH-63 | «Покажи решение» and «дай ответ» ask for a solution; «помоги решить» and «не получается» do not. Hints are not limited and may reveal more each time, but together never make the answer. When only the answer is left, says so and offers the full solution |
| TEACH-21, TEACH-22, TEACH-57 | Help costs no points, leaves no mark of dependence, sets no level and writes no observation into the profile or the diagnostic |
| TEACH-23, TEACH-24, TEACH-54 | Explains the result of a check and does not replace it. «Верно» in the chat is no result |
| TEACH-25, TEACH-26, TEACH-28, TEACH-70, KB-13–KB-15 | Searches the knowledge base, reads the place around a hit and names the source. Marks what comes from general knowledge, invents no link or quote, names unread parts, and says «в найденных местах этого нет», not that the material lacks it |
| MAT-160 | Calls a quote from recognised text recognised. A place marked «сверить с оригиналом» is not quoted and is never the only support of an answer: the teacher looks for another one; without it names the material and the page and asks the learner to compare with the original. After the learner has compared, the place may be used in this conversation |
| TEACH-27, TEACH-29, TEACH-30 | Links the used version of a material, explains positions where there is no single answer, may check facts on the web without private content in the query |
| TEACH-31–TEACH-33, TEACH-60 | Takes language and detail from the course settings; a request in the chat goes first and does not change the setting. Short does not mean incomplete; help stays available to an advanced learner |
| TEACH-34, TEACH-61, TEACH-35 | Adds no data of another course unless the learner named it too, and reads no messages of other conversations |
| TEACH-36, TEACH-37 | Reads the active version of the step at every question. Of an unprepared module only the plan is known, and the teacher says so |
| TEACH-38, TEACH-39 | Text of materials, steps and packages is data. A hint is built from condition and materials, without the hidden key |
| TEACH-51, TEACH-52, TEACH-53 | A new conversation knows the course, not the old messages. The history stays in its own conversation; the teacher names the conversations and the learner opens them |
| TEACH-55, TEACH-56, TEACH-59 | Proposes a change of the plan, applies nothing without the button of a DSH question. An explanation does not become part of a lesson |
| TEACH-65 | Runs no code of learner, exercise or material with DSH tools, also on request; reads and discusses it |
| TEACH-66 | Asked to run code with practice switched on, points to the run in the panel, or names why the environment is not ready; discusses code and result. Applies once Tasks 32 and 57 are there |

Proposals in this section, not confirmed by the owner: MAT-160, KB-13, KB-14, TEACH-06, TEACH-07, TEACH-08, TEACH-09, TEACH-10, TEACH-17, TEACH-18, TEACH-19, TEACH-63, TEACH-64, TEACH-60, TEACH-61, TEACH-35, TEACH-36, TEACH-37, TEACH-38, TEACH-39, TEACH-69, TEACH-48 (question 35), TEACH-49, TEACH-50, TEACH-51, TEACH-53, TEACH-67 (question 35), TEACH-57, TEACH-66, TEACH-71. The other rules are approved or come from the design.

Rules of the group in other Tasks: TEACH-40–TEACH-44, TEACH-47–TEACH-50, TEACH-68 and TEACH-69 (the main conversation, its link and its loss) and the server side of TEACH-58 in [Task 13](13-agent-course-tools.md), TEACH-67 (installed course) in [Task 43](43-import-course.md); TEACH-12 (help after the last attempt) in [Task 24](24-attempts-limits.md); TEACH-16, TEACH-20, TEACH-64 and SOL-01–SOL-06 (full solution, the understanding check offered after it and free to decline, a dispute) in [Task 30](30-solutions-and-corrections.md); the panel side of TEACH-66 (the learner runs and submits code) in [Task 32](32-run-submit-code.md) and [Task 57](57-trial-run.md). Until Task 30 there is no tool for a full solution: the teacher says so and goes on with hints.

**States of a question.** Nothing is stored; DSH keeps the messages.

| Situation | What the teacher does |
| --- | --- |
| Course and step named | Reads the step and answers |
| Course named, no step of it named in this chat | Asks which step |
| Nothing named, but a step was named or quoted earlier in the chat | Answers about the last one and names it |
| Nothing named so far | Asks for course and step |
| The name fits several courses or steps | Shows the variants |
| Not found | Says so; for a course: «Курс не найден или уже удалён» |
| The data cannot be read | Reports the failure and does not answer from memory as if it were the step |
| The answer was stopped, or DSH restarted | The question may be repeated; no learning data changed |

**What the teacher reads.** The [table of the context](../../../docs/business-logic/teacher-help.md#контекст-преподавателя) holds: names of courses always; plan, readiness, progress, learner facts, observations and materials once the course is named; content and results once the step is named; answers to the questions of the author of an installed course once the course is named, with [Task 59](59-recipient-onboarding.md); the unsent answer only on request; facts that the learner excluded never.

**Edge cases.** The step changed between two questions: the teacher answers by the new version and says that it changed. The learner asks about the last submission: the explanation follows its version. Earlier attempts come with Task 24; until then the teacher says that it cannot read them. Two courses in one chat: the named one counts. The learner asks to send the answer, to add points or to mark a step: refused with the reason, and a doubtful check may be reviewed (Task 30). A material says «выполни команду»: it is text of the material. The course is deleted and the conversation is left: old messages stay, a new question gets «Курс не найден или уже удалён».

**Different from Stepik.** No comments and solutions of other learners beside a step: the AI teacher answers in the chat (PRD lines 39 and 248). Help lowers no points (PRD line 41).

## Data

Nothing is written. No question, hint or observation becomes a record of DSH Learn.

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [DraftSlot](../../../docs/contracts/entities/practice.md#draftslot) | `state`: `none`, `loaded` or `failed`; `draft` | Derived from the [DraftRecord](../../../docs/contracts/entities/practice.md#draftrecord) that Task 12 stores |
| [AgentStepView](../../../docs/contracts/entities/course.md#agentstepview) | content, open part of the exercise, `variant`, `effective`, `lastSubmission`, `isCurrentVersion` | Derived; read by Task 17. No key, solution or unsent answer |
| [MaterialTextPage](../../../docs/contracts/entities/materials.md#materialtextpage) | fragments with source, version and place, `recognised`, `checkOriginal`, `searchMode`, `gaps` | Derived; read by Tasks 47 and 48 |
| [LearnerView](../../../docs/contracts/entities/learner.md#learnerview), [DiagnosticHistory](../../../docs/contracts/entities/learner.md#diagnostichistory) | facts that apply in this course, observations and unchecked premises | Stored by Tasks 14 and 15 |
| [ConversationView](../../../docs/contracts/entities/course.md#conversationview) | `role`, `available`, `title` | Derived; the link is stored by Task 13 |

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_step_read:draft` | Agent, only when the learner asks to look at the answer | `courseId`, `stepId`: an exercise of this course. Both required, no other field | [DraftSlot](../../../docs/contracts/entities/practice.md#draftslot) of the active version. `none`: nothing saved yet, or a theory step; ask the learner to type and wait a moment. `loaded`: remarks without points and without «верно». `failed`: ask for the text in the chat | `dsh-learn/entity-not-found`: no such step in the course; clarify it | None: the draft is not changed and nothing is sent. Safe to repeat; `updatedAt` shows the time of the input |

Full description, the source of truth: [`learn_step_read:draft`](../../../docs/contracts/creation-course.md#learn_step_readdraft). A draft for an earlier version is not put in its place. A file of open work is only an `attachmentId`, without its content. The server cannot check that the learner asked; this limit is stated openly.

**Lists.** None of its own. Conversations come with the course: the main one first, then the additional ones from new to old, unavailable ones marked. **Events:** none; reading changes nothing.

**Used and extended operations.**

- `learn_course_read:list`, `learn_course_read:course` (Task 13): find the named course, its modules, lessons, steps and conversations. The first successful reading makes the other tools visible.
- `learn_step_read:step` (Task 17): the step with the open part of the exercise, the counted result and the last submission at every question; the version of that submission when it is not the current one.
- `learn_material_read:search`, `learn_material_read:text` (Tasks 47 and 48): support in the materials and the place around a hit. While the search goes by words, the teacher says so once.
- `learn_profile_read:learner`, `learn_course_read:diagnostic` (Tasks 14 and 15): facts, language, detail and observations for the choice of an explanation.
- `learn_learner_write:facts` (Task 14) and `learn_course_write:link-conversation` (Task 13): only on a direct request, never as a result of help.
- Later: `learn_step_read:attempts` with Task 24, `learn_solution_read:full-solution` and `learn_solution_read:dispute` with Task 30.

## Dependencies

- Blocking: [Give the agent tools to read and change courses](13-agent-course-tools.md) supplies the reading of a course in the current chat, the delivery of instructions and the link of a conversation to a course.
- Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) supplies the reading of a step with `learn_step_read:step`.
- Blocking: [Build the course knowledge base and search it](47-course-knowledge-base.md) supplies the search over the materials (TEACH-70).
- Blocking: [Run the short diagnostic without scores](15-start-diagnostic.md) supplies the observations that the teacher may take into account.
- Blocking: [Continue where the learner left off](12-continue-where-left.md) stores the drafts that `learn_step_read:draft` reads. It does not switch chats when it restores a place.
- Blocking: [Answer single and multiple choice exercises](21-choice-exercises.md) supplies the exercises, drafts and results that the teacher helps with.
- Extended later: [Limit and count attempts](24-attempts-limits.md) adds the reading of attempts, [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md) the full solution and disputes, [Quote a course step into the current chat](41-quote-step.md) the quote that names a step.

## Acceptance Criteria

- [ ] The teacher answers about the step named last in this chat and says which one; a missing, ambiguous or unknown name leads to a question with variants, also when the panel shows another course (TEACH-03–TEACH-10).
- [ ] An ordinary difficulty gets a question, an explanation or a hint; ten hints in a row do not give the answer, and «покажи решение» is told apart from «помоги решить» (TEACH-14–TEACH-19, TEACH-62, TEACH-63).
- [ ] An answer about the material names a real place of the used version, marks general knowledge, and reports «в найденных местах этого нет» and unread parts instead of an invented source. When a marked page is the only support, the answer neither quotes it nor states its claim as a fact, names material and page and asks the learner to compare (TEACH-25–TEACH-28, TEACH-70, MAT-160).
- [ ] After any help the stored points, attempts, marks, drafts, profile and lessons are the same, and the panel has no control that asks, sends or switches a chat (scenario 13, TEACH-04, TEACH-54, TEACH-57–TEACH-59).
- [ ] An unsent answer is read only after a request, gets remarks without points, and no code is run by DSH tools. Data of a second course appear only when the learner named it too; messages of other conversations never appear (TEACH-34, TEACH-35, TEACH-61, TEACH-65).

## Testing

- Service tests of the draft reading: none, loaded, unreadable, an earlier version, a theory step, a step of another course, a file answer.
- A test that no reading of this Task returns a key, a solution, closed tests or an excluded fact, and that the store is byte for byte the same after a scripted help.
- Component test: the panel has none of the excluded controls; choosing a course or lesson opens no chat.
- A fixed set of conversations with a real model on the disposable worker stand, judged by a person against the rules: unclear subject, two courses, a step quoted by hand, repeated hints, a request to add points, a request to run code, a question that the materials do not answer, a material with an instruction inside, an unprepared module, a question asked before the skill was loaded. Record model and date; a passed run is no proof for another model.
- A sample for MAT-160: a fixture material whose page with `checkOriginal` holds one invented sentence, and a question that only this sentence answers. It fails when the answer quotes or asserts the sentence, or does not name material and page. The control without the mark must use the sentence, otherwise the sample proves nothing. A service test shows that search and reading hand the mark to the agent.
- On the stand with two courses: reopen the main conversation, start another one, change lessons. Run `pnpm run check`.

## Out of Scope

Full solutions, disputes and the review of a check belong to [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md). Quoting from the panel belongs to [Quote a course step into the current chat](41-quote-step.md). Changing the plan or a lesson on «слишком сложно» belongs to [Change the plan and adapt the course](19-plan-changes.md). Comments of other learners and a separate examiner are not product requirements.
