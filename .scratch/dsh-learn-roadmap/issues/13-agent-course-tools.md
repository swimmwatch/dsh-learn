# 13: Give the agent tools to read and change courses

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 01, 02, 05

**Issue:** #22

**Status:** claimed

**Sources:** [PRD](../../dsh-learn/prd.md) §8.4; PRD §11 scenarios 13; [technical design](../../dsh-learn/technical-design.md) §4.3, §4; [agent actions](../../../docs/business-logic/plan-and-modules.md#действия-агента-с-курсами): AGENT; [course structure](../../../docs/business-logic/course-structure.md#правила-кто-и-как-меняет): COURSE-07–COURSE-09, COURSE-47–COURSE-53, COURSE-59–COURSE-73, COURSE-95–COURSE-98, COURSE-101, COURSE-103, COURSE-104; [teacher help](../../../docs/business-logic/teacher-help.md): TEACH-40–TEACH-58, TEACH-68, TEACH-69; contracts: [agent tools](../../../docs/contracts/tools.md), [confirmations](../../../docs/contracts/conventions.md#подтверждения), [unreadable records](../../../docs/contracts/entities/persistence.md#что-видно-если-запись-не-читается)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §8.4; TD §4.3; rules AGENT; operations `learn_course_read:list`, `learn_course_read:course`, `learn_course_write:update`, `learn_course_write:link-conversation`, `learn_discard:course`

**Shares:** TD §4; scenarios 13; rules COURSE, TEACH

**Tickets:** about 4.

## Context

The panel shows courses and changes none of them: PRD §8.1 and §8.4 put course management into the chat. The agent can neither see nor change a course. This Task builds the first agent operations and the parts that every later one uses: the tool adapter, the delivery of skills, the errors for the model and the question with buttons. Courses come from a fixture until [Task 14](14-onboarding-profile.md) creates them.

## Goal

In any chat of the DSH profile the learner asks the agent to find a course, describe it, correct its texts, make this chat its main conversation or delete it. Nothing is deleted without a button that the learner pressed.

## Scope

- **Tools.** Three of the twenty tools start here: `learn_course_read`, `learn_course_write`, `learn_discard`, each with the variants of the table below; the first one also with the `more` view. The reading of one step, `learn_step_read:step`, comes with [Task 17](17-prepare-module.md), so this Task does not wait for the steps and exercises of the panel (owner, 2026-12-26). Later Tasks add variants and tools by the [rules](../../../docs/contracts/tools.md#как-добавить-вариант) and keep the adapter.
- **Adapter.** Tools are registered with `defineTool` and `ctx.tools.register` and call the same course services as the panel. The input is one field `request`. The adapter picks the branch by `view` or `kind`, checks it before `execute` and names every wrong field in one `dsh-learn/invalid-input`; the DSH schema alone names none ([form of the input](../../../docs/contracts/tools.md#форма-входа)).
- **Skills and instructions.** The package delivers skills through the public skills API as a bundled provider, and one short instruction section through `ctx.systemPrompt.section`. This Task proves the delivery with a short skill about finding, changing and deleting courses; Tasks 14, 16 and 17 each ship their own skill through it. No own dispatcher or loader.
- **Visibility in stages.** Any chat sees `learn_course_read` only. The other tools except `learn_module_write` appear after its first successful answer, a loaded DSH Learn skill or a link of the chat to a course. The service takes a further stage: `learn_module_write` is shown by [Task 17](17-prepare-module.md) after `learn_preview:preparation` and in the chat that carries out a preparation, by [Task 30](30-solutions-and-corrections.md) after `learn_solution_read:dispute`. The set only grows and is restored after a restart. If this fails on the running DSH, all tools are visible ([size and visibility](../../../docs/contracts/tools.md#размер-и-видимость)).
- **Question with buttons.** One service asks through `ctx.userQuestions.ask` and reads the answer itself (see Contract). `learn_discard:course` is its first user; later questions use it unchanged.
- **Failure handling.** `dsh-learn/write-failed` means that nothing took effect. After `ABORTED` and `dsh-learn/storage-unavailable` the outcome is unknown: the agent reads the state before it repeats a call.
- Measure on the running DSH the size of the tools and the limit of one answer, and correct the contract if they differ.
- Open questions, with the recommendation that applies until then: a change of the main conversation ([question 35](../../../docs/business-logic/owner-questions.md#вопрос-35): by a request in the chat); a draft in the library ([question 37](../../../docs/business-logic/owner-questions.md#вопрос-37): not shown).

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
| AGENT-18 | No answer of this Task holds a key, a hidden test, notes for the grader or a full solution. The reading of a step follows the rule in [Task 17](17-prepare-module.md) |
| AGENT-20, AGENT-21, TEACH-43, COURSE-59–COURSE-63 | Deleting a conversation deletes no course data. Deleting a course is a separate action. The question shows what disappears and what stays. Course data, local copies, progress and attempts go; originals, other courses and conversations stay |
| COURSE-64–COURSE-66 | Shared facts, both environments, exported packages and observations already written into another course stay |
| COURSE-67–COURSE-69, COURSE-95 | The course leaves the lists at once, there is no undo. Running operations stop and late results are dropped. The question names a running operation, and that sent data and paid money do not come back |
| COURSE-70–COURSE-72, COURSE-97 | A second question lists the course's conversations, none chosen. One that belongs to another course too is marked, the current one is not offered. The option names what DSH can really do, «архивировать» or «удалить»; archiving is never called deletion, and the learner hears that the history stays (owner, 2026-12-24); if neither, the conversations are only named. One that could not be removed does not stop the deletion |
| COURSE-73, COURSE-96, COURSE-98 | An interrupted cleanup resumes after a restart when the storage contract permits it; the course record goes last. Afterwards the only answer is «Курс не найден или уже удалён» |
| COURSE-101, COURSE-103, COURSE-104 | A course or a record that cannot be read is named with its reason, never reported as missing. A course changed by a newer DSH Learn is only read, and the agent asks for a compatible version. A damaged course can be deleted only when complete inventory and ownership are known, after separate confirmation naming the damage and irreversibility |
| AGENT-22 | Disabling the plugin removes its tools, skills and instructions from the chats; courses and chat history stay |
| COURSE-47–COURSE-49 | Only the agent changes a course; the panel has no form. Title, short description, description, icon, language and detail change on an exact request without a question. Everything else needs a shown proposal |
| TEACH-40–TEACH-42, TEACH-47–TEACH-49 | A course has one main conversation. Another chat is linked only at creation, at installation or on request, as an additional one, and becomes the main one only on request. One question about a course creates no link |
| TEACH-68, TEACH-69 | A main conversation of one course does not become the main one of another. The agent offers a new chat and names the reason; until then the course has none |
| TEACH-44–TEACH-46, TEACH-50–TEACH-53 | Selecting a course does not switch the chat and the other way round. Help works in any chat that names the course. A deleted main conversation is shown as unavailable and keeps its role. A new chat knows the course data, not old messages. The learner opens the conversations that the agent names |
| TEACH-55, TEACH-57 | The agent proposes changes and applies none without a confirmation. Observations from ordinary help are not written into the profile or the diagnostic |

Proposals in this section, not confirmed by the owner: COURSE-08, COURSE-09, COURSE-49–COURSE-51, COURSE-64–COURSE-71, COURSE-73, COURSE-95–COURSE-98, COURSE-101, COURSE-103, COURSE-104, AGENT-10–AGENT-14, AGENT-17, AGENT-18, AGENT-32, TEACH-48 (question 35), TEACH-49–TEACH-51, TEACH-53, TEACH-57, TEACH-69. The other rules are approved.

Rules of the group in other Tasks. AGENT-32: Task 14. AGENT-30: the plan and `learn_proposal_confirm` for every later proposal in Task 16, changes of the plan and of ready content in Task 19, course rules in Task 24, a check in Task 30, restart or removal of a preparation in Task 18, a package in Task 42, materials for an external processor in Task 55.

**States of a course** ([full table](../../../docs/business-logic/course-structure.md#состояния-курса)), the deletion part.

| State | Event | New state |
| --- | --- | --- |
| Draft, active | Deletion confirmed, course unchanged since the question | Deleting; the course leaves all lists |
| Draft, active | No consent, a stopped turn | The same; the conversations stay too |
| Draft, active | The change number grew meanwhile | The same; the agent asks again with the new state |
| Deleting | Cleanup fails or DSH restarts | Deleting; cleanup can resume only when the storage contract permits it |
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
| [AgentCoursePage](../../../docs/contracts/entities/course.md#agentcoursepage), [AgentCourseView](../../../docs/contracts/entities/course.md#agentcourseview) | See the contract | Derived |

- An update writes the icon file, `course_files`, `course_changes`, last `courses`. In a draft, `language` and `detail` live in `learner_profiles.ownPreferences` and do not raise the number.
- This Task adds the tables `conversation_links`, `confirmations` and `learner_profiles`; [Task 14](14-onboarding-profile.md) fills the last one. [Task 16](16-plan-from-sources.md) creates `proposals` and adds the closure of a shown plan by an update of a draft.
- A deletion writes `confirmations`, then `courses` with `state: 'deleting'`: this is the moment of the decision. The rest follows, the course record last ([order](../../../docs/contracts/entities/persistence.md#удаление-курса)). Steps can be repeated when the storage contract permits recovery. For a damaged course with known inventory and ownership the deciding record is the confirmation, removed last. Apply the [generation and deletion fence](../../../docs/contracts/entities/persistence.md#удаление-по-просьбе-в-более-новой-базе) before showing a question: unknown generation, inventory or ownership means no confirmation, mutation, partial deletion or promise of future cleanup.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_course_read:list` | Agent, any chat | All optional. `state`: `draft` or `active`, default both; `search`: up to 200 characters; `sort`: `activity` or `title`, default `activity`; `offset`: integer from 0, default 0; `limit`: 1–100, default 20 | `AgentCoursePage`. `metrics` is `null` for a draft. `unreadable` and `unreadableProfileRecords` name what cannot be read | Common only | None. Safe to repeat |
| `learn_course_read:course` | Agent | `courseId`: required; `moduleId`: optional, a module of the current plan, otherwise no lessons are read; `conversationsOffset`: integer from 0, default 0 | `AgentCourseView`: one state of one `changeNumber`. Up to 10 conversations and `totalConversations` | `dsh-learn/entity-not-found` for a foreign or unknown module. `dsh-learn/course-deleting` with `lastFailure`: name it | None. Safe to repeat |
| `learn_course_write:update` | Agent, on a request with the exact new value | `courseId`: required, and at least one of: `title`: 1–200 characters; `shortDescription`: 1–500; `description`: all five sections, 1–2,000 characters each; `iconPath`: PNG, JPEG or WebP up to 1 MiB, read only [through DSH for this chat](../../../docs/contracts/tools.md#файлы-и-адреса-от-агента); `language`: BCP 47, `null` only for a draft; `detail`: 1–500 characters or `null`. A field that is not sent stays | `AgentCourseView` after the write | `dsh-learn/material-unavailable`: the icon was not read, nothing is written. `dsh-learn/invalid-input`: `format` or `too-large` for the icon, `required` without a field and for `language: null` in an active course | Raises `changeNumber`; `language` and `detail` of a draft do not raise it. The same value writes nothing |
| `learn_course_write:link-conversation` | Agent, on request | `courseId`: required; `sessionId`: optional, a conversation of this profile that is not a subagent's, default the calling chat; `role`: `main` or `additional`, required | [ConversationView](../../../docs/contracts/entities/course.md#conversationview) with the role in force. `additional` for the main conversation changes nothing and returns `main` | `dsh-learn/precondition-failed` with `main-conversation-taken`: offer a new chat or `additional`. `dsh-learn/entity-not-found`: `conversation` | Writes `conversation_links`, for `main` then `courses.mainSessionId`, without a new `changeNumber`. The same call returns the same link |
| `learn_discard:course` | Agent, on a separate request | `courseId`: required. The learner chooses conversations in the question | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome): `applied` with `failedSessions`, `declined`, `no-answer` or `course-changed` | `dsh-learn/course-deleting` while cleanup is pending. `dsh-learn/course-not-found`. `dsh-learn/content-unavailable` before confirmation when complete inventory or ownership cannot be established: `record-newer` requires a compatible version, otherwise `record-damaged`. `dsh-learn/confirmation-unavailable` with `subagent`, `no-live-agent` or `no-answerer` | Asks the DSH question only when the storage contract permits deletion. A repeat gives `course-deleting` during cleanup and `course-not-found` after it |

Full descriptions, the source of truth: [list](../../../docs/contracts/creation-course.md#learn_course_readlist), [course](../../../docs/contracts/creation-course.md#learn_course_readcourse), [update](../../../docs/contracts/creation-course.md#learn_course_writeupdate), [link-conversation](../../../docs/contracts/creation-course.md#learn_course_writelink-conversation), [deletion](../../../docs/contracts/creation-course.md#learn_discardcourse).

**List of courses.** `state` is an equality, `search` is "contains" in the title, without case, ends trimmed. `activity`: courses with study first, the latest above, then the others, the newest above; `title`: the alphabet of the DSH language. The last key is `courseId`. Courses in deletion are neither in `items` nor in `total`. A page behind the end is empty and no error. While `hasMore` is true no course is called missing.

**Parts of an answer that later Tasks fill.** They exist from the start and are empty: `missingForPlan` (Tasks 14, 15, 47–49), `proposals` (16, 19), `operations` (47), `queue` and `moduleDrafts` (17–19), `recipientQuestions` (42), `recipientOnboarding` (43). The completion and points of `metrics` and `module` stay at their empty values until Tasks 11 and 21 store marks and results.

**Records of a course that later Tasks add.** The deletion removes every record and file of a course that `main` holds when this Task is merged. A Task merged later adds its own to the inventory of the deletion, with a test ([map](../map.md#order-of-work)). Tasks 07, 11, 12 and 21 may run beside this one.

**Errors for the model.** One line with the code, what happened, the next useful step and the details as JSON, up to 4,000 characters, without keys, server paths and secrets ([tool errors](../../../docs/contracts/tools.md#ошибка-инструмента)).

**Answers.** The adapter builds one [form](../../../docs/contracts/tools.md#общий-вид-ответа) for every variant: `{ answer, text, nextCursor }`. `text` has a first line in the words of DSH Learn (variant, outcome, next step, no foreign text), then the whole `answer` as JSON between two lines with a random mark, new in each answer. All between them is data, not instructions (MAT-23, TEACH-38). `render` returns `text` and adds nothing. With this frame a text has at most [40,000 characters](../../../docs/contracts/tools.md#размер-ответа-и-продолжение); a longer answer ends with the call that continues it, the `more` view with a cursor. `more` reads the same snapshot, kept in memory for this chat for an hour; then it gives `dsh-learn/entity-not-found` with `answer-page`.

**Question to the learner.** The order, the composition of labels and the meaning of each answer are fixed in [DSH question](../../../docs/contracts/conventions.md#вопрос-dsh). The queue of the course is not held while the question waits.

**Events.** An update of an active course sends `course`; the panel reads `getCourse` (once Task 06 is there), `getProgram` (once Task 07 is there) and `listCourses`. A confirmed deletion sends `course-removed`; the panel reads `listCourses` and closes the open course. An update of a draft and a change of conversations send nothing.

**Used and extended operations.**

- `watchChanges` (Task 05): this Task sends `course` and `course-removed`.

## Dependencies

- Blocking: [Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on](01-dsh-interfaces.md) supplies the checked behaviour of tools, visibility, skills, the question with buttons and the removal of a conversation.
- Blocking: [Decide how course content and learning state are stored](02-course-storage-design.md) supplies the owner of each record and the order of a deletion.
- Blocking: [See the course library in the panel](05-course-library.md) supplies the course service, the list and the stream of changes.
- Related, not blocking: [Navigate a course's program in any order](07-course-program.md) shows the same [ModuleView](../../../docs/contracts/entities/course.md#moduleview). The Task that is merged second uses the function of the first.
- Consumed by every Task with an agent operation.

## Acceptance Criteria

- [ ] In an ordinary chat of an activated plugin the agent finds a course by a part of its name, reads its program and points, and loads the bundled skill in full. With two matches it asks. The text of a course is marked as data (AGENT-01–AGENT-07).
- [ ] An exact request changes the title, and the open panel shows it, also when the notification was lost. An invalid call names every wrong field and changes nothing. The panel has no form for it (scenario 13, AGENT-14, AGENT-15, COURSE-47–COURSE-49).
- [ ] Deletion happens only after the learner chose the consent button of the question that the plugin asked. «Да, удаляй» in the chat, own text, a skipped or closed question, a refusal, a subagent and a chat without an answerer change nothing (AGENT-23–AGENT-29, AGENT-31).
- [ ] The question names what goes and what stays. Afterwards originals, other courses, shared facts, packages and every conversation that was not chosen are still there, and a cleanup interrupted by a restart ends without the course coming back (COURSE-59–COURSE-73, COURSE-95–COURSE-98).
- [ ] A chat that is the main conversation of one course is refused as the main one of another, with an offer of a new chat. After the plugin is disabled its tools and skills are gone, and courses and chat history are there (TEACH-68, TEACH-69, AGENT-22).

## Testing

- Table-driven tests of the adapter: each variant with a missing, a surplus and a wrong field at the root and deeper; the text of each error; a long answer read to its end with `more`, and an expired cursor; a course whose description contains an instruction and an imitated end of the data stays inside the mark.
- Service tests on a temporary store: list order, pages and search; update of a draft and of an active course; the link rules; a deletion interrupted after every step; a damaged and a newer record in the list, in a course and at the deletion, also both in one course, and a deletion in a store of a newer version; two chats at once.
- A test of the question service with a fake `ctx.userQuestions` for every row of the [table of answers](../../../docs/contracts/conventions.md#вопрос-dsh); no input field can carry a consent.
- On the disposable stand with a real model: discovery and load of the skill, stages of visibility, a hidden tool, one renaming, one deletion with a kept and an archived conversation, a restart during the cleanup, disabling the plugin. Run `pnpm run check`.

## Out of Scope

Creating a course and the facts about the learner belong to [Onboard a new course in the chat](14-onboarding-profile.md), the plan and the confirmation of proposals to [Build a personal plan from the learner's sources](16-plan-from-sources.md), prepared content to [Prepare a module when the learner starts it](17-prepare-module.md), the teacher's help to [Get help from the AI teacher in the chat](20-teacher-help.md).

## Preparation

### Facts from the project

- In the [glossary](../../../GLOSSARY.md#language), the panel's library is not the agent's list of drafts; the main course conversation is a role, not the current chat; and deleting a personal course is distinct from archiving its conversations. The [course rules](../../../docs/business-logic/course-structure.md#удаление-курса) (lines 336–338, 404–407, 448–454, 499–530) fix these boundaries. The request variants at `docs/contracts/tools.md:214–228,393–397,408–424,1050–1053` cover only `list`, `course`, `more`, `update`, `link-conversation` and `course` discard in this Task.
- The [milestone order](../map.md#order-of-work) (lines 13–28) puts 13 in Milestone 1; `Stage 2` is the older capability grouping, not a gate. The [design package](../../design-remaining-2084/coding-agent-current/README.md#что-читать) (lines 5–13) and [screen and component ownership](../screens.md#screen-groups) (lines 14–62) assign no states or components to 13. There are no Task 13 snapshots or `DESIGN.md` components to review. The native chat question is not a panel dialog; the panel reads saved state. [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа), [§8.4](../../dsh-learn/prd.md#84-удаление) and [§11 scenario 13](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (lines 242–259, 293–297, 441) agree.
- The [technical design §4](../../dsh-learn/technical-design.md#4-разделение-ответственности-и-взаимодействие) and [§4.3](../../dsh-learn/technical-design.md#43-агентские-возможности-инструменты-скиллы-и-инструкции) (lines 127–140, 157–182) put tools, the bundled skill and a short prompt section in the selected DSH chat, without a new preset, loader or instruction-file edits. The installed manifest reported `@deepseek-ai/dsh 0.3.0-rc.4`; `dsh-tools/README.md:34–45,87` documents `defineTool`, registration and `AgentToolRegistry`; `dsh-skill/README.md:53` and `dsh-system-prompt/lib/types/index.d.ts:315` expose disposable registrations. These are source facts, not evidence that the Task 13 bundle is running.
- [Agent tool framing](../../../docs/contracts/tools.md#форма-входа) (lines 58–181, 1124–1159) specifies one `request`, strict variant fields at every depth, one error with all field issues, and no consent field. The model sees sanitized coded errors of at most 4,000 characters and framed data with a fresh non-colliding marker, not instructions. The proposed 40,000-character limit includes the frame; list paging uses `offset`, long detail uses `more` on the same conversation-bound snapshot for an hour. A successful read, loading the bundled skill or an existing link unlocks the rest of the Task 13 tool set. Task 01 saw a live transition; program-mode and restart restoration were not proved. The documented fallback only changes visibility of the implemented tools; it does not bypass Host restrictions or server checks.
- [List](../../../docs/contracts/creation-course.md#learn_course_readlist) and [course](../../../docs/contracts/creation-course.md#learn_course_readcourse) (lines 104–134, 184–230) read the current DSH profile, not the workspace or panel selection. The list includes drafts by default, excludes `deleting`, distinguishes unreadable from absent and does not claim absence while `hasMore` is true. Course detail is one snapshot at one `changeNumber`. A named module must be in the current plan; its lessons have markers, not step bodies, keys, hidden tests or learner answers. The [shared `ModuleView`](../../../docs/contracts/entities/course.md#moduleview) (lines 730–765) has one owner: the second of 07 and 13 to merge reuses the first projection.
- [Update](../../../docs/contracts/creation-course.md#learn_course_writeupdate) (lines 417–457) changes only the six named fields on an exact request. Identical values do not write; omitted fields stay. Active updates publish `courses` last and raise `changeNumber`; draft language and detail are course-specific `ownPreferences` without a bump. [Onboarding rules](../../../docs/business-logic/onboarding-and-diagnostic.md#общий-контекст-и-профиль-ученика) (ONB-15–17, ONB-31, ONB-52, ONB-62) and the [onboarding handoff](../../dsh-learn/onboarding.md#переиспользование-и-границы) (lines 42–48) distinguish these from shared defaults. The icon is a bounded copy of an authorized regular file through the calling conversation's DSH file facilities; resolution alone is not proof of read access ([file contract](../../../docs/contracts/tools.md#файлы-и-адреса-от-агента), lines 183–190; [integration boundary](../../../docs/INTEGRATIONS.md#credentials-files-and-diagnostics), lines 31–36).
- [Conversation link](../../../docs/contracts/creation-course.md#learn_course_writelink-conversation) (lines 557–586) is explicit and idempotent. Scope is the same profile without delegated conversations. Assigning `main` checks profile-wide uniqueness (including drafts) in the shared profile queue and publishes `courses.mainSessionId` last, without a change-number bump or a panel event. Reading does not link chats or read their messages. An unavailable main conversation keeps its role until another is assigned ([TEACH-40–58, 68–69](../../../docs/business-logic/teacher-help.md#беседы-курса), lines 120–171).
- [AGENT-23–29, 31](../../../docs/business-logic/plan-and-modules.md#действия-агента-с-курсами) and the [DSH question](../../../docs/contracts/conventions.md#вопрос-dsh) (lines 516–546) require a native answer to the plugin's own question in the same live non-delegated conversation. The service builds the preview and unique option labels, accepts only the consent option alone, and takes no course queue while waiting. The installed `dsh-user-questions/src/types.ts:55–86` returns question IDs, selected labels and separate free text. Task 01's [bounded evidence](../../dsh-learn/technical-design.md#пробы-задачи-01-на-одноразовом-стенде) (lines 188–216) distinguishes refusal, dismissal, abort and provider errors; a closed browser window alone is not proof of `NO_PROVIDER`.
- [Deletion](../../../docs/contracts/creation-course.md#learn_discardcourse) (lines 3983–4025) removes only the personal course's owned records and copies. Originals, other courses, shared facts and preferences, both environments, exported packages and unselected conversations remain. The optional second question starts with nothing selected, excludes the current conversation and marks shared ones. The installed `dsh-workspace/lib/types/index.d.ts:243–266` exposes durable archive and its default active-work refusal; Task 01 did not find public plugin deletion. Archiving preserves history; failed selections are reported without blocking course cleanup.
- The [generation fence](../../../docs/contracts/entities/persistence.md#storestaterecord) (lines 42–68, 89–108) applies before the question, again after the answer, and to restart recovery. Unknown generation, inventory or ownership means no question, deciding write, partial deletion or promise of cleanup. A newer record is not a damaged record. The damaged-course exception is only for proven complete ownership and inventory, after separate disclosure of damage and irreversibility. [Deletion order and recovery](../../../docs/contracts/entities/persistence.md#удаление-курса) (lines 229–240, 278–300) keep the deciding record through cleanup: `courses` for a readable course, the approved `confirmations` row for a damaged one. The choice applies once; a later invocation reads `course-deleting` or `course-not-found` rather than replaying consent.
- At `origin/main` base `f01a1e4c5de6e2c054e90de53cb630ff1571d2a5`, [the native domain](../../../packages/learn/src/host/storage/native-domain.ts#L22-L38) has `courses`, `plan_versions`, `compositions`, `step_contents`, `course_files`, `course_changes`, `last_places`, `diagnostics`, `set_aside_records` and profile `store_state`. The [classified publication inventory](../../../packages/learn/src/host/authoring/storage/publication-inventory.ts#L13-L38) covers the nine non-stamp tables; diagnostics and preserved rows can be course-owned, but table membership does not prove ownership. [Generation history](../../../packages/learn/src/host/storage/generation-history.ts#L24-L65) is at 5 and covers temporary, final and cleanup-receipt files. New link, confirmation and learner-profile records need a new generation row. Check for newly merged ownership at merge time; later Tasks extend the deletion inventory with their own tests ([map](../map.md#order-of-work), line 27).
- [Tasks 54, 60 and 05 handoff](../../dsh-learn-roadmap-54/map.md#adaptation-register) (lines 55–72), [native write scopes](../../../docs/ARCHITECTURE.md#native-write-scopes) and [startup recovery](../../../packages/learn/src/host/storage/startup-recovery.ts#L4-L10) give one guarded native write path, ordered publication and a slot for deletion recovery. Use typed feature ports, not a second store, transaction or rollback. The [library window](../../../docs/ARCHITECTURE.md#worked-example-listcourses) (lines 109–123) already handles `course`/`course-removed` and rereads on a new baseline. Publish after durable acknowledgement and queue release; a lost notice is not a failed write. Share stored reads and projection where agent and panel contracts agree, not the panel's active-only rules or paging.

### Decided by Dot

- Use the reversible recommendations for [question 35](../../../docs/business-logic/owner-questions.md#вопрос-35) and [question 37](../../../docs/business-logic/owner-questions.md#вопрос-37): reassign `main` on an explicit chat request without a second question, and keep drafts out of the panel library but visible in the agent list. Retain the one-main constraint and preserve the old link as additional. Which chat is initially main on installation remains outside 13.
- Take the in-scope COURSE-08/09/49–51, AGENT-10–14/17–18 and TEACH-48–51/53/57/69 recommendations as scoped by their operation contracts. They prevent guessing and accidental writes, keep direct edits limited to course metadata/overrides and never broaden confirmation or disclosure. Use the specified tool grouping, framed answers and visibility fallback, without importing later variants or the AGENT-32 notice owned by Task 14 ([architecture](../../../docs/ARCHITECTURE.md#where-a-change-goes), line 97).
- Apply the conservative COURSE-64–71/73/95–98/101/103/104 recommendations as the existing deletion contract specifies: preserve everything outside proven course ownership, no trash or undo, no implicit archiving, and resume only an already acknowledged deletion with a verified inventory. This does not authorize deleting data on a real profile. Use the default native archive call for explicitly selected synthetic conversations; do not request `stopActivity` or escalate a refusal. Stopping a course's own operations is not permission to stop unrelated work in a shared chat.
- Treat the question's scope as part of the approval. If another chat changes `changeNumber` while the question is open, use `course-changed`; if ownership, generation, available conversation actions or shown consequences change, recheck under the queue and do not apply the stale choice. New attempts or marks alone do not invalidate full-course deletion. A skipped optional question preserves all conversations. Free text is never permission. Where a damaged course has no trustworthy `changeNumber`, the separate path must bind to verified inventory and authority, not a fabricated number; its representation belongs to the next step.
- Use `write-failed` only when the requested change is known not to have taken effect. On `ABORTED` or `storage-unavailable`, read authoritative state before retrying. A separately acknowledged draft preference cannot be reported rolled back merely because a later course write failed ([update order](../../../docs/contracts/creation-course.md#learn_course_writeupdate), lines 442–455; [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#публикация-и-восстановление)).
- Apply [What to test](../../../AGENTS.md#what-to-test): one real native path for our question adapter; cover the answer matrix, races, failures and restart boundaries with fakes and temporary stores. Reuse Task 01 evidence rather than re-proving UI limits or platform behavior. Later check our actual published tools, answer framing and synthetic course flow on the disposable stand only; no owner data, profile or direct credential access. Reserve the port and ask for the learner level/goal only at the applicable later gate, not during Preparation.

### Owner answers

- 2026-11-15 — PRD §8.1 and technical design §4.3: course management in the selected native chat, using bundled agent capabilities; no separate preset or panel editor.
- 2026-12-24 — AGENT-23–29 and AGENT-31: the plugin asks through DSH and only its exact consent-button answer counts. [COURSE-72](../../../docs/business-logic/course-structure.md#удаление-курса): explicitly chosen archive may be offered in place of unsupported deletion and must say that history remains.
- 2026-12-26 — Task 13 does not wait for Task 17 or panel lesson work; see Scope and the milestone order. This step received no new owner answers and found no unresolved owner decision blocking specification.

## Comments

- 2026-12-26 — Claimed in `dsh-learn-roadmap-13` on `task-dsh-learn-roadmap-13`, from `f01a1e4c5de6e2c054e90de53cb630ff1571d2a5` (`origin/main`).
- 2026-12-26 — Preparation recorded. Specification, tickets, implementation and stand checks were not started.
- 2026-12-26 — Reserved disposable port 43182 at the first start, the Group 2 activation smoke at `076909aa18d793b5c8f2c17f20078e5608ac5550`. Port 43180 was reserved by another active Task. The disposable stand reached HTTP 401 and was stopped; keep 43182 for the rest of this Task. No model or product scenario ran.
