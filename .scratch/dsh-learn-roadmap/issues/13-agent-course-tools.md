# 13: Give the agent tools to read and change courses

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 01, 02, 05, 21

**Issue:** #22

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.4 (lines 290–295); PRD §11 scenarios 13 (line 438); [technical design](../../dsh-learn/technical-design.md) §4.3 (lines 142–168), §4 (lines 86–113); [agent actions](../../../docs/business-logic/plan-and-modules.md#действия-агента-с-курсами): AGENT; [course structure](../../../docs/business-logic/course-structure.md#правила-кто-и-как-меняет): COURSE-07–COURSE-09, COURSE-47–COURSE-53, COURSE-59–COURSE-73, COURSE-95–COURSE-98, COURSE-101, COURSE-103, COURSE-104; [teacher help](../../../docs/business-logic/teacher-help.md): TEACH-40–TEACH-58, TEACH-68, TEACH-69; contracts: [agent tools](../../../docs/contracts/tools.md), [confirmations](../../../docs/contracts/conventions.md#подтверждения), [unreadable records](../../../docs/contracts/entities/persistence.md#что-видно-если-запись-не-читается)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §8.4; TD §4.3; rules AGENT; operations `learn_course_read:list`, `learn_course_read:course`, `learn_step_read:step`, `learn_course_write:update`, `learn_course_write:link-conversation`, `learn_discard:course`

**Shares:** TD §4; scenarios 13; rules COURSE, TEACH

**Tickets:** about 4–5.

## Context

The panel shows courses and changes none of them: PRD §8.1 and §8.4 put course management into the chat. The agent can neither see nor change a course. This Task builds the first agent operations and the parts that every later one uses: the tool adapter, the delivery of skills, the errors for the model and the question with buttons. Courses come from a fixture until [Task 14](14-onboarding-profile.md) creates them.

## Goal

In any chat of the DSH profile the learner asks the agent to find a course, describe it, correct its texts, make this chat its main conversation or delete it. Nothing is deleted without a button that the learner pressed.

## Scope

- **Tools.** Four of the twenty tools start here: `learn_course_read`, `learn_step_read`, `learn_course_write`, `learn_discard`, each with the variants of the table below; the first two also with the `more` view. Later Tasks add variants and tools by the [rules](../../../docs/contracts/tools.md#как-добавить-вариант) and keep the adapter.
- **Adapter.** Tools are registered with `defineTool` and `ctx.tools.register` and call the same course services as the panel. The input is one field `request`. The adapter picks the branch by `view` or `kind`, checks it before `execute` and names every wrong field in one `dsh-learn/invalid-input`; the DSH schema alone names none ([form of the input](../../../docs/contracts/tools.md#форма-входа)).
- **Skills and instructions.** The package delivers skills through the public skills API as a bundled provider, and one short instruction section through `ctx.systemPrompt.section`. This Task proves the delivery with a short skill about finding, changing and deleting courses; Tasks 14, 16 and 17 each ship their own skill through it. No own dispatcher or loader.
- **Visibility in stages.** Any chat sees `learn_course_read` only. The other tools except `learn_module_write` appear after its first successful answer, a loaded DSH Learn skill or a link of the chat to a course. The service takes a further stage: `learn_module_write` is shown by [Task 17](17-prepare-module.md) after `learn_preview:preparation` and in the chat that carries out a preparation, by [Task 30](30-solutions-and-corrections.md) after `learn_solution_read:dispute`. The set only grows and is restored after a restart. If this fails on the running DSH, all tools are visible ([size and visibility](../../../docs/contracts/tools.md#размер-и-видимость)).
- **Question with buttons.** One service asks through `ctx.userQuestions.ask` and reads the answer itself (see Contract). `learn_discard:course` is its first user; later questions use it unchanged.
- **Failure handling.** `dsh-learn/write-failed` means that nothing took effect. After `ABORTED` and `dsh-learn/storage-unavailable` the outcome is unknown: the agent reads the state before it repeats a call.
- Measure on the running DSH the size of the tools and the limit of one answer, and correct the contract if they differ.
- Open questions, with the recommendation that applies until then: conversations that DSH cannot delete ([question 36](../../../docs/business-logic/owner-questions.md#вопрос-36): offer archiving under its real name); a change of the main conversation ([question 35](../../../docs/business-logic/owner-questions.md#вопрос-35): by a request in the chat); a draft in the library ([question 37](../../../docs/business-logic/owner-questions.md#вопрос-37): not shown).

## Business logic

**Actors.** The learner names the course, asks and presses the button. The agent calls the tools and reports. The plugin server checks and writes.

| Rules | What this Task does |
| --- | --- |
| AGENT-01–AGENT-04 | Delivers tools, skills and short instructions into the current chat, without a preset or a change of the learner's instruction files. A capability that the chat settings hide is reported, not worked around |
| AGENT-05, AGENT-19 | The agent sees all courses of the DSH profile, whatever the working folder is, and does not mix the content of two courses |
| AGENT-06, AGENT-07, COURSE-07, COURSE-08 | Every call names the course. The selection in the panel does not count. With several matches or none the agent asks first |
| COURSE-09 | A module, lesson or step of another course is refused as not found |
| AGENT-08–AGENT-10, AGENT-13, AGENT-14, COURSE-53, TEACH-58 | The server applies the same rules to the agent and the panel. Reading changes nothing and needs no confirmation. A refused call changes nothing and names the reason; success is reported only after the write |
| AGENT-11, AGENT-23, TEACH-56 | Only a person confirms, and only with a button of the DSH question that the plugin action itself asked. Words in the chat, the agent's retelling, source texts and packages are not consent, and no input field takes one |
| AGENT-24 | The agent passes an identifier. The server writes the subject, the changes and the consequences of the question from stored data |
| AGENT-25, AGENT-26, AGENT-31 | Consent is exactly the chosen consent option. A refusal option is always there. A skipped or closed question, own text, or an option together with own text is no consent; the agent answers the text and asks again |
| AGENT-27, AGENT-29 | A subagent, a chat without anybody to answer and a hidden capability get a refusal with its reason. A question waits without a limit; a stopped turn or a restart closes it without an answer. Nothing changes |
| AGENT-12, AGENT-28, COURSE-50, COURSE-51 | The answer belongs to what was shown and works once. After it the server checks the source of the answer, the subject, the course change number and the conditions again |
| AGENT-15, COURSE-52 | A saved change shows in the panel. After a lost notification the panel reads the stored state |
| AGENT-16, AGENT-17, TEACH-54 | Conversation changes no points, attempts or marks. There is no tool to mark a step as studied, to send an answer or to change its draft |
| AGENT-18 | Reading a step never returns the key, hidden tests, notes for the grader or the full solution |
| AGENT-20, AGENT-21, TEACH-43, COURSE-59–COURSE-63 | Deleting a conversation deletes no course data. Deleting a course is a separate action. The question shows what disappears and what stays. Course data, local copies, progress and attempts go; originals, other courses and conversations stay |
| COURSE-64–COURSE-66 | Shared facts, both environments, exported packages and observations already written into another course stay |
| COURSE-67–COURSE-69, COURSE-95 | The course leaves the lists at once, there is no undo. Running operations stop and late results are dropped. The question names a running operation, and that sent data and paid money do not come back |
| COURSE-70–COURSE-72, COURSE-97 | A second question lists the course's conversations, none chosen. One that belongs to another course too is marked, the current one is not offered. The option names what DSH can really do, «архивировать» or «удалить»; if neither, the conversations are only named. One that could not be removed does not stop the deletion |
| COURSE-73, COURSE-96, COURSE-98 | An interrupted cleanup ends after a restart; the course record goes last. Afterwards the only answer is «Курс не найден или уже удалён» |
| COURSE-101, COURSE-103, COURSE-104 | A course or a record that cannot be read is named with its reason, never reported as missing. A course changed by a newer DSH Learn is only read, and the agent asks to update the plugin. A damaged one can be deleted after a question that says it cannot be read and, if it holds newer records, that they go too |
| AGENT-22 | Disabling the plugin removes its tools, skills and instructions from the chats; courses and chat history stay |
| COURSE-47–COURSE-49 | Only the agent changes a course; the panel has no form. Title, short description, description, icon, language and detail change on an exact request without a question. Everything else needs a shown proposal |
| TEACH-40–TEACH-42, TEACH-47–TEACH-49 | A course has one main conversation. Another chat is linked only at creation, at installation or on request, as an additional one, and becomes the main one only on request. One question about a course creates no link |
| TEACH-68, TEACH-69 | A main conversation of one course does not become the main one of another. The agent offers a new chat and names the reason; until then the course has none |
| TEACH-44–TEACH-46, TEACH-50–TEACH-53 | Selecting a course does not switch the chat and the other way round. Help works in any chat that names the course. A deleted main conversation is shown as unavailable and keeps its role. A new chat knows the course data, not old messages. The learner opens the conversations that the agent names |
| TEACH-55, TEACH-57 | The agent proposes changes and applies none without a confirmation. Observations from ordinary help are not written into the profile or the diagnostic |

Proposals in this section, not confirmed by the owner: COURSE-08, COURSE-09, COURSE-49–COURSE-51, COURSE-64–COURSE-73 (COURSE-72: question 36), COURSE-95–COURSE-98, COURSE-101, COURSE-103, COURSE-104, MOD-45, AGENT-07, AGENT-10–AGENT-14, AGENT-17, AGENT-18, AGENT-22, AGENT-30–AGENT-32, TEACH-48 (question 35), TEACH-49–TEACH-51, TEACH-53, TEACH-57, TEACH-69. The other rules are approved.

Rules of the group in other Tasks. AGENT-32: Task 14. AGENT-30: the plan and `learn_proposal_confirm` for every later proposal in Task 16, changes of the plan and of ready content in Task 19, course rules in Task 24, a check in Task 30, restart or removal of a preparation in Task 18, a package in Task 42, materials for an external processor in Task 55. The guard that starts work only from the learner's own turn (MOD-45) comes with the first `learn_work_start` in [Task 47](47-course-knowledge-base.md).

**States of a course** ([full table](../../../docs/business-logic/course-structure.md#состояния-курса)), the deletion part.

| State | Event | New state |
| --- | --- | --- |
| Draft, active | Deletion confirmed, course unchanged since the question | Deleting; the course leaves all lists |
| Draft, active | No consent, a stopped turn | The same; the conversations stay too |
| Draft, active | The change number grew meanwhile | The same; the agent asks again with the new state |
| Deleting | Cleanup fails or DSH restarts | Deleting; the cleanup goes on by itself |
| Deleting | Cleanup finished | No course and no trace of it |

**Edge cases.** New attempts or marks between the question and the answer do not cancel a deletion; a new change number does. Two chats delete one course: the first answer counts, the second gets `dsh-learn/course-deleting`. Consent to the first question with the second one skipped keeps all conversations. Two chats rename a course: the last request wins. The order of `activity` may change between two pages, so the whole list is read by `title`.

**Different from Stepik.** The chat replaces the course editor (PRD §8.1). Deletion is final: the data is local.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [CourseRecord](../../../docs/contracts/entities/course.md#courserecord) | `title`, `shortDescription`, `description`, `iconFileId`, `preferences`, `mainSessionId`, `state`, `changeNumber`, `deletion` with the chosen `sessionIds` | Stored. This record makes an update, a new main conversation and a deletion take effect |
| [ConversationLinkRecord](../../../docs/contracts/entities/course.md#conversationlinkrecord) | `courseId`, `sessionId`, `linkedAt` | Stored. The role is derived from `mainSessionId`, the availability is asked from DSH at each reading. No copy of messages |
| [CourseChangeRecord](../../../docs/contracts/entities/changes.md#coursechangerecord) | The changed texts, the basis `direct-request` | Stored before the course record |
| [ConfirmationRecord](../../../docs/contracts/entities/changes.md#confirmationrecord) | The subject, the shown text, the answer, the chat, the time | Stored before the change that it allows. A refusal is stored too; a skipped question and own text create no record |
| [DeletionPreview](../../../docs/contracts/entities/changes.md#deletionpreview) | `removed`, `kept`, `conversations`, `conversationRemoval`, `operations`, `changeNumber` | Derived for the question, not stored |
| [AgentCoursePage](../../../docs/contracts/entities/course.md#agentcoursepage), [AgentCourseView](../../../docs/contracts/entities/course.md#agentcourseview), [AgentStepView](../../../docs/contracts/entities/course.md#agentstepview) | See the contract | Derived |

- An update writes the icon file, `course_files`, `course_changes`, last `courses`. In a draft, `language` and `detail` live in `learner_profiles.ownPreferences` and do not raise the number.
- This Task adds the tables `conversation_links`, `confirmations` and `learner_profiles`; [Task 14](14-onboarding-profile.md) fills the last one. [Task 16](16-plan-from-sources.md) creates `proposals` and adds the closure of a shown plan by an update of a draft.
- A deletion writes `confirmations`, then `courses` with `state: 'deleting'`: this is the moment of the decision. The rest follows, the course record last ([order](../../../docs/contracts/entities/persistence.md#удаление-курса)). Every step can be repeated, and a start of DSH finishes an interrupted one. For a damaged course the deciding record is the confirmation, removed last. In a store of a newer version the question and the answer say that data of the course added by that version go only when it starts again; the agent never says «стёрто полностью» ([rule](../../../docs/contracts/entities/persistence.md#удаление-по-просьбе-в-более-новой-базе)).

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_course_read:list` | Agent, any chat | All optional. `state`: `draft` or `active`, default both; `search`: up to 200 characters; `sort`: `activity` or `title`, default `activity`; `offset`: integer from 0, default 0; `limit`: 1–100, default 20 | `AgentCoursePage`. `metrics` is `null` for a draft. `unreadable` and `unreadableProfileRecords` name what cannot be read | Common only | None. Safe to repeat |
| `learn_course_read:course` | Agent | `courseId`: required; `moduleId`: optional, a module of the current plan, otherwise no lessons are read; `conversationsOffset`: integer from 0, default 0 | `AgentCourseView`: one state of one `changeNumber`. Up to 10 conversations and `totalConversations` | `dsh-learn/entity-not-found` for a foreign or unknown module. `dsh-learn/course-deleting` with `lastFailure`: name it | None. Safe to repeat |
| `learn_step_read:step` | Agent | `courseId` and exactly one of `stepId` and `draftId`: required; `stepVersion`: integer from 1, only with `stepId`, default the current version; `presentationRevision`: integer from 0, only with `stepVersion`, default the last one | `AgentStepView` without key, hidden tests, grader notes, solution and unsent answer | `dsh-learn/entity-not-found`: `step`, `step-version` or `step-draft`. `dsh-learn/content-unavailable`: say what is lost, invent nothing | None: it creates no variant of an exercise and moves no place. Safe to repeat |
| `learn_course_write:update` | Agent, on a request with the exact new value | `courseId`: required, and at least one of: `title`: 1–200 characters; `shortDescription`: 1–500; `description`: all five sections, 1–2,000 characters each; `iconPath`: PNG, JPEG or WebP up to 1 MiB, read only [through DSH for this chat](../../../docs/contracts/tools.md#файлы-и-адреса-от-агента); `language`: BCP 47, `null` only for a draft; `detail`: 1–500 characters or `null`. A field that is not sent stays | `AgentCourseView` after the write | `dsh-learn/material-unavailable`: the icon was not read, nothing is written. `dsh-learn/invalid-input`: `format` or `too-large` for the icon, `required` without a field and for `language: null` in an active course | Raises `changeNumber`; `language` and `detail` of a draft do not raise it. The same value writes nothing |
| `learn_course_write:link-conversation` | Agent, on request | `courseId`: required; `sessionId`: optional, a conversation of this profile that is not a subagent's, default the calling chat; `role`: `main` or `additional`, required | [ConversationView](../../../docs/contracts/entities/course.md#conversationview) with the role in force. `additional` for the main conversation changes nothing and returns `main` | `dsh-learn/precondition-failed` with `main-conversation-taken`: offer a new chat or `additional`. `dsh-learn/entity-not-found`: `conversation` | Writes `conversation_links`, for `main` then `courses.mainSessionId`, without a new `changeNumber`. The same call returns the same link |
| `learn_discard:course` | Agent, on a separate request | `courseId`: required. The learner chooses conversations in the question | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome): `applied` with `failedSessions`, `declined`, `no-answer` or `course-changed` | `dsh-learn/course-deleting`: it ends by itself. `dsh-learn/course-not-found`. `dsh-learn/content-unavailable` with `record-newer`, when only newer records close the course: update the plugin first. `dsh-learn/confirmation-unavailable` with `subagent`, `no-live-agent` or `no-answerer` | Asks the DSH question, then deletes. A repeat gives `course-deleting` during the cleanup and `course-not-found` after it |

Full descriptions, the source of truth: [list](../../../docs/contracts/creation-course.md#learn_course_readlist), [course](../../../docs/contracts/creation-course.md#learn_course_readcourse), [step](../../../docs/contracts/creation-course.md#learn_step_readstep), [update](../../../docs/contracts/creation-course.md#learn_course_writeupdate), [link-conversation](../../../docs/contracts/creation-course.md#learn_course_writelink-conversation), [deletion](../../../docs/contracts/creation-course.md#learn_discardcourse).

**List of courses.** `state` is an equality, `search` is "contains" in the title, without case, ends trimmed. `activity`: courses with study first, the latest above, then the others, the newest above; `title`: the alphabet of the DSH language. The last key is `courseId`. Courses in deletion are neither in `items` nor in `total`. A page behind the end is empty and no error. While `hasMore` is true no course is called missing.

**Parts of an answer that later Tasks fill.** They exist from the start and are empty: `missingForPlan` (Tasks 14, 15, 47–49), `proposals` (16, 19), `operations` (47), `queue` and `moduleDrafts` (17–19), `recipientQuestions` (42), `recipientOnboarding` (43), `draftId` of a step (17). `budget` of a step counts a limit from Task 24 on.

**Errors for the model.** One line with the code, what happened, the next useful step and the details as JSON, up to 4,000 characters, without keys, server paths and secrets ([tool errors](../../../docs/contracts/tools.md#ошибка-инструмента)).

**Answers.** The adapter builds one [form](../../../docs/contracts/tools.md#общий-вид-ответа) for every variant: `{ answer, text, nextCursor }`. `text` has a first line in the words of DSH Learn (variant, outcome, next step, no foreign text), then the whole `answer` as JSON between two lines with a random mark, new in each answer. All between them is data, not instructions (MAT-23, TEACH-38). `render` returns `text` and adds nothing. With this frame a text has at most [40,000 characters](../../../docs/contracts/tools.md#размер-ответа-и-продолжение); a longer answer ends with the call that continues it, the `more` view with a cursor. `more` reads the same snapshot, kept in memory for this chat for an hour; then it gives `dsh-learn/entity-not-found` with `answer-page`.

**Question to the learner.** The order, the composition of labels and the meaning of each answer are fixed in [DSH question](../../../docs/contracts/conventions.md#вопрос-dsh). The queue of the course is not held while the question waits.

**Events.** An update of an active course sends `course`; the panel reads `getCourse` (once Task 06 is there), `getProgram` and `listCourses`. A confirmed deletion sends `course-removed`; the panel reads `listCourses` and closes the open course. An update of a draft and a change of conversations send nothing.

**Used and extended operations.**

- `watchChanges` (Task 05): this Task sends `course` and `course-removed`.

## Dependencies

- Blocking: [Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on](01-dsh-interfaces.md) supplies the checked behaviour of tools, visibility, skills, the question with buttons and the removal of a conversation.
- Blocking: [Decide how course content and learning state are stored](02-course-storage-design.md) supplies the owner of each record and the order of a deletion.
- Blocking: [See the course library in the panel](05-course-library.md) supplies the course service, the list and the stream of changes.
- Blocking: [Answer single and multiple choice exercises](21-choice-exercises.md) supplies, with the Tasks before it, the reading of a step, its open part apart from the key, the marks and the last submission.
- Consumed by every Task with an agent operation.

## Acceptance Criteria

- [ ] In an ordinary chat of an activated plugin the agent finds a course by a part of its name, reads its program, points and one step, and loads the bundled skill in full. With two matches it asks. The step contains no key and no hidden test, and its text is marked as data (AGENT-01–AGENT-07, AGENT-18).
- [ ] An exact request changes the title, and the open panel shows it, also when the notification was lost. An invalid call names every wrong field and changes nothing. The panel has no form for it (scenario 13, AGENT-14, AGENT-15, COURSE-47–COURSE-49).
- [ ] Deletion happens only after the learner chose the consent button of the question that the plugin asked. «Да, удаляй» in the chat, own text, a skipped or closed question, a refusal, a subagent and a chat without an answerer change nothing (AGENT-23–AGENT-29, AGENT-31).
- [ ] The question names what goes and what stays. Afterwards originals, other courses, shared facts, packages and every conversation that was not chosen are still there, and a cleanup interrupted by a restart ends without the course coming back (COURSE-59–COURSE-73, COURSE-95–COURSE-98).
- [ ] A chat that is the main conversation of one course is refused as the main one of another, with an offer of a new chat. After the plugin is disabled its tools and skills are gone, and courses and chat history are there (TEACH-68, TEACH-69, AGENT-22).

## Testing

- Table-driven tests of the adapter: each variant with a missing, a surplus and a wrong field at the root and deeper; the text of each error; a long answer read to its end with `more`, and an expired cursor; a step whose text contains an instruction and an imitated end of the data stays inside the mark.
- Service tests on a temporary store: a step without key, hidden tests and solution; list order, pages and search; update of a draft and of an active course; the link rules; a deletion interrupted after every step; a damaged and a newer record in the list, in a course and at the deletion, also both in one course, and a deletion in a store of a newer version; two chats at once.
- A test of the question service with a fake `ctx.userQuestions` for every row of the [table of answers](../../../docs/contracts/conventions.md#вопрос-dsh); no input field can carry a consent.
- On the disposable stand with a real model: discovery and load of the skill, stages of visibility, a hidden tool, one renaming, one deletion with a kept and an archived conversation, a restart during the cleanup, disabling the plugin. Run `pnpm run check`.

## Out of Scope

Creating a course and the facts about the learner belong to [Onboard a new course in the chat](14-onboarding-profile.md), the plan and the confirmation of proposals to [Build a personal plan from the learner's sources](16-plan-from-sources.md), prepared content to [Prepare a module when the learner starts it](17-prepare-module.md), the teacher's help to [Get help from the AI teacher in the chat](20-teacher-help.md).
