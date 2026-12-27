# 14: Onboard a new course in the chat

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 13, 64, 71

**Issue:** #23

**Status:** claimed

**Sources:** [PRD](../../dsh-learn/prd.md) §4, §4.1, §4.2, §4.4, §10; PRD §11 scenarios 13; `.scratch/dsh-learn/onboarding.md` (all sections); [onboarding](../../../docs/business-logic/onboarding-and-diagnostic.md): ONB, [data](../../../docs/business-logic/onboarding-and-diagnostic.md#данные), [course settings](../../../docs/business-logic/onboarding-and-diagnostic.md#настройки-курса), DIAG-36; [course states](../../../docs/business-logic/course-structure.md#состояния-курса): COURSE-54–COURSE-58; [agent actions](../../../docs/business-logic/plan-and-modules.md#правила-agent): AGENT-32; [panel](../../../docs/business-logic/library-and-navigation.md): LIB-58; [practice with the engine](../../../docs/business-logic/code-practice.md): ENV-02–ENV-07, ENV-11, ENV-32; contracts: [`learn_course_write:create`](../../../docs/contracts/creation-course.md#learn_course_writecreate), [learner](../../../docs/contracts/creation-course.md#ученик-и-диагностика), [`learn_profile_read:practice`](../../../docs/contracts/exercises.md#learn_profile_readpractice), [`learn_learner_write:practice`](../../../docs/contracts/exercises.md#learn_learner_writepractice), [learner data](../../../docs/contracts/entities/learner.md)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §4, §4.1, §4.2, §4.4, §10; rules ONB; operations `learn_profile_read:learner`, `learn_profile_read:practice`, `learn_course_write:create`, `learn_learner_write:facts`, `learn_learner_write:practice`

**Shares:** scenarios 13, 23; rules COURSE, ENV, DIAG

**Tickets:** about 5–6.

## Context

[Task 13](13-agent-course-tools.md) gave the agent tools to read, rename and delete courses, and the delivery of skills. Nothing creates a course yet, and DSH Learn knows nothing about the learner. Three conversations are easy to mix up: the first set-up of DSH Learn, the onboarding of a new course, and the onboarding of an installed course, which belongs to Tasks [43](43-import-course.md) and [59](59-recipient-onboarding.md).

## Goal

The learner says in any chat what they want to learn, even vaguely, answers a few short blocks of questions, and gets a draft course that remembers the goal, the scope, their context and their preferences. A second course asks only about what is new.

## Scope

- **First set-up.** At the first use of DSH Learn in a profile the agent asks one thing: does the learner want exercises that need the execution engine. It asks in the current chat; when the learner came with a request to create a course, the question is part of the same conversation. Nothing else is asked: there are no subject questions before a goal and materials (DIAG-36). It asks while the reading says `asked: false`. If no answer comes, it records `unanswered`: other chats then do not repeat the set-up, and the agent asks again only when the choice matters for a course (ONB-63).
- **New course.** The agent looks for an unfinished draft on the topic, creates a draft with a working title, turns a vague interest such as «хочу разобраться в теме» into outcomes and a scope, and fills the gaps in blocks of two or three related questions. Every block is saved into the draft at once, so another chat or a restart goes on from what is missing.
- **Shared facts and course profile.** Facts and preferences belong to the DSH profile and start every course. Goal, scope, time, experience in the subject and difficulties belong to one course. A course may override a preference or leave a shared fact out. If it is unclear whether the learner means all courses or this one, the agent asks before it saves.
- **Practice.** This Task owns the question, the stored answer and its reading. [Task 31](31-execution-build-consent.md) installs the environment: Exercism Test Runners in the local Docker Engine, which is local execution and not the exercism.org service. Until then the reading reports `not-installed`, and after a «да» the agent says that installation comes later.
- **Missing or untried panel.** Without Better Sidebar there is no panel, and it cannot say so itself. With another version than `0.36.0` the panel may work but has not been tried ([platform](../map.md#panel-platform)). The server knows it by `ctx.pluginManager.listBundles({ names: ['dsh-better-sidebar'] })`, which [Task 05](05-course-library.md) tries on the stand. When a course is asked for, it puts the message into the [first line](../../../docs/contracts/tools.md#общий-вид-ответа) of the first `learn_course_read:list` answer in this chat, and the agent tells the learner: what is missing, or that this version has not been tried and `0.36.0` has, and that courses, chat and exercises are kept. It says so once. The onboarding goes on.
- **Skill.** Ships the onboarding skill through the delivery of Task 13: the order of the conversation, what is never asked, what is saved, and what is a guess.
- **Failure handling.** After a failed or interrupted write the agent reads the draft again and saves what is missing from this chat; it asks again only if the answer is nowhere. A shared fact or a choice whose record cannot be read counts as unknown, is named and asked again (COURSE-101). If the settings of the chat hide the tools, it says so.
- Open question, with the recommendation that applies until the answer: is a draft visible in the library ([question 37](../../../docs/business-logic/owner-questions.md#вопрос-37): no, only in the chat).

## Business logic

**Actors.** The learner tells, corrects, skips and decides. The agent asks, records only the learner's words and shows what is saved. The plugin server stores and derives the values in force. No confirmation with buttons happens here: the words of the learner about themselves are the decision, and every value can be changed back.

| Rules | What this Task does |
| --- | --- |
| ONB-01, ONB-12, ONB-35, ENV-02, DIAG-36 | The set-up and the onboarding run in the chat that the learner chose. The panel has no form for them. The set-up starts with the first use of DSH Learn and asks only about the engine |
| ONB-02, ONB-03, ENV-03 | The question is about exercises that run programs. The agent says that tests, questions and open work stay with any answer |
| ONB-04, ONB-08, ONB-10, ONB-11, ENV-04, ENV-06 | The answer is stored for the DSH profile and used by every course; ready courses do not change. It is not asked again without a reason and not derived from Docker, a profession, an age or a self-assessment. After a refusal nothing is installed even when Docker is there |
| ONB-05–ONB-07, ONB-09, ONB-63, ENV-05, ENV-32 | No answer is neither consent nor refusal. The profile stores only that the question was asked. DSH Learn works anyway; the question returns only when the choice matters for the goal of a course |
| ENV-07, ENV-11 | A refusal removes nothing that is installed, and a failed installation does not change the choice |
| ONB-55, ONB-56 | If the goal needs refused formats, the agent explains the limit; the learner changes the formats, the goal or the choice. Without an answer the agent goes on without dependent exercises and names the limit |
| COURSE-54, COURSE-56, COURSE-57 | The draft exists before the materials and is kept without a time limit. For the same topic the agent offers to continue the draft instead of silently creating a second one |
| COURSE-55, COURSE-58 | An active course never becomes a draft again. A draft shows in the chat, not in the library |
| ONB-36, ONB-37 | An interest without a project is accepted. Outcomes and scope are settled with the learner before a plan |
| ONB-39–ONB-42 | First goal and context, then limits and experience; blocks of two or three related questions; no fixed total and no duty to fill every group; known things are not asked again |
| ONB-13–ONB-15, ONB-43 | Shared facts and preferences are kept for later courses and are the starting values of a new one. The agent shows the applicable ones briefly with their dates. Goal, time, experience and diagnostic are settled anew |
| ONB-16, ONB-17, ONB-61 | A change inside a course touches neither the shared value nor other courses. A shared change reaches new courses, and drafts that have no value of their own; an active course is changed separately |
| ONB-18–ONB-20, ONB-62 | Any fact can be corrected, left out of this course or cleared. «Не использовать» erases nothing; erasing needs a separate direct request. A cleared preference falls back to the shared value: a draft follows it, an active course takes it once |
| ONB-21–ONB-24, ONB-29 | Personal facts can be skipped and block nothing. Unknown stays unknown: no invention, no stereotypes. No birth date, employer or biography. Age, education and profession prove no knowledge, and there is no general level |
| ONB-25–ONB-28 | Difficulties are the learner's words, not a diagnosis. Wishes and limits are stored apart. There are no types such as «визуал». A wish for brevity removes no necessary explanation |
| ONB-30 | Time is a guide: a range, «пока не знаю» and «без срока» are fine. No schedule, deadline or reminder comes from it |
| ONB-31 | A change of facts rewrites no ready lesson, criterion, attempt or result |
| ONB-34 | Without a named language the course takes the language of the conversation, and the agent records it in the course before a plan |
| ONB-44, ONB-53 | A limit that may make practice impossible cannot be skipped. An impossible format is not used; an inconvenient one only when the goal needs it and the learner agrees |
| ONB-50, ONB-58 | Answers go into the draft after every block. The steps between the goal and the plan may alternate |
| ONB-54, ONB-60 | Shared facts are not copied into a course but read there, except the excluded ones. After erasing a fact the agent names the courses where it is still used |
| AGENT-32 | Once in the chat in which a course is asked for, the agent says that Better Sidebar is missing and so there is no panel, or that its version has not been tried and which one has, and what is kept |
| LIB-58 | At the first request for a course in a chat the agent says where the panel is: the tab «DSH Learn» on the start page of the right sidebar, with many tabs in its «More» menu. The skill holds the sentence. It is not said when Better Sidebar is missing |
| TEACH-47, TEACH-68, TEACH-69 | The chat of the request becomes the main conversation, unless it is already the main one of another course. Then the course is created all the same, this chat is linked as additional, and the agent offers a new chat |

Proposals in this section, not confirmed by the owner: ONB-06, ONB-09, ONB-11, ONB-12, ONB-16, ONB-17, ONB-20, ONB-34, ONB-50–ONB-54, ONB-56–ONB-63, LIB-58, COURSE-54–COURSE-58 (COURSE-58: question 37), AGENT-32, COURSE-101, ENV-32, TEACH-69. The other rules are approved.

Rules of the group in other Tasks: ONB-38 (no plan without materials), ONB-46–ONB-49 (one summary, confirmed together with the plan) and ONB-52 (a changed fact closes a shown plan) in [Task 16](16-plan-from-sources.md); ONB-45, ONB-57 and ONB-59 (the diagnostic as a stage of its own, its answers) in [Task 15](15-start-diagnostic.md); ONB-51 (questions while materials are read) in [Task 48](48-add-materials.md); ONB-32 (a plan change after new facts) in [Task 19](19-plan-changes.md); ONB-33 (the profile stays out of a package) in [Task 42](42-export-course.md).

**Settings of a course** ([table](../../../docs/business-logic/onboarding-and-diagnostic.md#настройки-курса), PRD §10). This Task stores the first two rows. The skill knows the rest as defaults and asks nothing about them.

| Setting | Starting value | Takes effect in |
| --- | --- | --- |
| Goal, preparation, limits | From this onboarding | This Task |
| Language, detail and other preferences | The shared value until the course has its own | This Task; fixed in the course by the plan approval of Task 16 |
| Supplements of the model | Allowed, always marked | Tasks 16 and 17 |
| External search to check facts | Allowed without a question, nothing private is sent | Tasks 16 and 17 |
| Pass threshold | Proposed by the agent, changed by the learner | Tasks 16 and 25 |
| Attempts and counted result | No limit; the best one | Tasks 24 and 26 |
| Preparation of modules, also in advance | Only when the learner asks | Task 17 |
| Formats with the engine | The choice of the DSH profile | This Task and Task 31 |

**States.**

| Subject | State | Event | New state |
| --- | --- | --- | --- |
| Course | None | Request to create a course | Draft with a working title |
| Course | Draft | Pause, closed chat, restart | Draft with everything saved |
| Practice choice | `unanswered` | The question was asked; no answer or an unclear one | `unanswered` with `asked: true`; the agent clarifies or goes on |
| Practice choice | `enabled`, `disabled` | Asked again without an answer | The same; the answer stays |
| Practice choice | Any | A clear yes or no | `enabled` or `disabled`; nothing is installed or removed |

What a draft still needs is read from `missingForPlan`; there is no separate state "onboarding".

**Edge cases.** Two chats answer different questions of one draft: both answers stay. They name different values of one fact: the last one is stored, and the second agent shows it and asks. Two chats create a course on one topic: two drafts, the agent names both and offers to delete one. A repeat of the same request in the same turn returns the same draft. A shared fact corrected during the onboarding of a draft applies there, unless the draft has its own value. The deleted chat of an onboarding takes nothing with it. Surplus personal data that has no field is not saved.

**Different from Stepik.** A Stepik course is written for many learners; here it follows the goal and the profile of one. The saved Stepik materials show no such conversation, so there is no pattern to follow. Time is a guide and not a deadline.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [LearnerContextRecord](../../../docs/contracts/entities/learner.md#learnercontextrecord) | `facts` with a key, values and a date | Stored, one per DSH profile. Survives the deletion of courses |
| [LearnerProfileRecord](../../../docs/contracts/entities/learner.md#learnerprofilerecord) | `goal`, `scope`, `motivation`, `subjectExperience`, `difficulties`, `time`, `ownPreferences`, `excludedFacts` | Stored, one per course, empty at creation. Deleted with the course |
| [CourseRecord](../../../docs/contracts/entities/course.md#courserecord) | `title`, `state: 'draft'`, `creationKey`, `mainSessionId`, `changeNumber: 0`; `preferences` and `rules` stay `null` | Stored. Written last: without it there is no course |
| [ConversationLinkRecord](../../../docs/contracts/entities/course.md#conversationlinkrecord) | The chat of the request | Stored |
| [PracticeChoiceRecord](../../../docs/contracts/entities/practice.md#practicechoicerecord) | `choice`, `updatedAt` | Stored, one per DSH profile. No record: never asked. A record with `unanswered`: asked, no answer |
| [LearnerView](../../../docs/contracts/entities/learner.md#learnerview) | `context`, `profile`, `preferences`, `ownPreferences`, `erasedStillUsedIn` | Derived. `preferences` of a draft: the own value, otherwise the shared one; of an active course: its record |
| [PracticeView](../../../docs/contracts/entities/practice.md#practiceview) | `choice`, `asked`, `environment`, `languages`, `availableLanguages`, `affected` | Derived. `asked` is true when a record of the choice exists. Until Task 31 `environment` is `not-installed` and the lists are empty |

- This Task adds the tables `learner_context` and `practice_choice`. A new value over a record that cannot be read first moves the old one into `set_aside_records` ([rule](../../../docs/contracts/entities/persistence.md#запись-поверх-нечитаемой)).
- Creation writes `learner_profiles`, `conversation_links`, then `courses` ([order](../../../docs/contracts/entities/persistence.md#курс-и-план)). After a failure before the last write there is no course, and the server removes the rest.
- Facts are checked as a whole before the first write; then each record takes effect by itself, and a repeat completes the rest.
- Never stored: a birth date, an employer, a level of the learner, a guess of the agent.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_course_write:create` | Agent, on the learner's request | `title`: 1–200 characters, required. Equal titles are allowed | [AgentCourseView](../../../docs/contracts/entities/course.md#agentcourseview) of the draft with `missingForPlan`; `needsOwnConversation: true` when this chat is the main one of another course | Common only. After `dsh-learn/write-failed` there is no course: repeat | Writes profile, link and course. The key of a repeat is computed by the server from the chat, the message that opened the turn and the title: the same draft comes back |
| `learn_profile_read:learner` | Agent, before the questions about a goal and on request | `courseId`: optional, a draft or an active course, default only the shared facts | [LearnerView](../../../docs/contracts/entities/learner.md#learnerview) without excluded facts of the course; unknown is `null` or absent. No answers of a diagnostic | Common only | None. Safe to repeat |
| `learn_learner_write:facts` | Agent, after each block, only with the learner's words | At least one of `facts`: 1–11 entries, no key twice; `profile`: at least one field; `clearProfile`: field names, none twice and none that is in `profile` too. `courseId`: required for `profile`, `clearProfile`, `exclude` and `include`. An entry has `key`, `action` (`set`, `erase`, `exclude`, `include`) and for `set` its `values` | [LearnerView](../../../docs/contracts/entities/learner.md#learnerview) after the write; `erasedStillUsedIn` only after `erase` | `dsh-learn/invalid-input`: `required` without a course, `not-allowed-together`, `duplicate`, `format` for a birth date in `age` | Writes `learner_context`, `learner_profiles`, or for an active course `course_changes`, then `courses.preferences` with a new change number. The same value changes nothing, not even the date. Erasing what is not there is no error |
| `learn_profile_read:practice` | Agent | None | [PracticeView](../../../docs/contracts/entities/practice.md#practiceview) | None of its own. An unreachable environment is a value, not an error | None in this Task. Safe to repeat |
| `learn_learner_write:practice` | Agent, after the question | `choice`: `enabled`, `disabled` or `unanswered`, required, no default. `unanswered` only when the question was asked and got no answer | [PracticeView](../../../docs/contracts/entities/practice.md#practiceview) with the unchanged `environment` | `dsh-learn/invalid-input` with `unknown-value`: ask the learner | Writes `practice_choice` and installs nothing. `unanswered` never replaces an answer. The same value changes nothing; of two chats the last answer counts |

Full descriptions, the source of truth: [`learn_course_write:create`](../../../docs/contracts/creation-course.md#learn_course_writecreate), [`learn_profile_read:learner`](../../../docs/contracts/creation-course.md#learn_profile_readlearner), [`learn_learner_write:facts`](../../../docs/contracts/creation-course.md#learn_learner_writefacts), [`learn_profile_read:practice`](../../../docs/contracts/exercises.md#learn_profile_readpractice), [`learn_learner_write:practice`](../../../docs/contracts/exercises.md#learn_learner_writepractice).

**Facts.** Keys: `age`, `education`, `occupation`, `interests`, `familiar-areas`, `learning-experience`, `explanation-detail`, `example-context`, `explanation-language`, `reading-languages`, `format-limits`. Values of a `set`: one of 1–500 characters; `explanation-language` one BCP 47 tag; `reading-languages` 1–20 different tags; `format-limits` at least one of `impossible` and `inconvenient`, up to 20 values each and none in both. A text field of the course profile has 1–2,000 characters. The language and the detail of a course are changed by `learn_course_write:update`, not here.

**Events.** `practice` after a new choice, not after `unanswered`. `course` only when a preference of an active course changed. A draft sends nothing, because the panel does not show it.

**Lists:** none.

**Used and extended operations.**

- `learn_course_read:list` (Task 13): finds an unfinished draft on the topic before a new one is created. This Task adds the message about a missing panel to the first line of its first answer in a chat; the fields of the answer stay the same.
- `learn_course_read:course` (Task 13): this Task fills `missingForPlan` with `goal` while the goal or the scope is empty, and with `explanation-language` while no language is known, neither in the course nor in the shared facts. Task 48 adds the materials, Task 49 `reading`, Task 47 the knowledge base, Task 15 the diagnostic.
- `learn_course_write:update` (Task 13): records the language of the conversation and the wish for detail in the draft.
- `learn_course_write:link-conversation` (Task 13): makes a new chat the main one when the first chat was taken.
- `learn_profile_read:practice` and `learn_learner_write:practice` are extended by [Task 31](31-execution-build-consent.md): the checked state of the environment, its running change, the languages and the affected exercises, and stopping an installation after a «нет».

## Dependencies

- Blocking: [Accept milestone 1: open and read a course](64-accept-reading.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Refactor the project after milestone 1](71-refactor-milestone-1.md). The owner requires the refactored build before milestone 2; no panel correction blocks this chat task.
- Blocking: [Give the agent tools to read and change courses](13-agent-course-tools.md) supplies the tool adapter, the delivery of skills, the list of courses, the link of a conversation and the change of course details.
- Consumed by [Add course materials in the chat and see what was read](48-add-materials.md), which needs the draft as the owner of materials; [Run the short diagnostic without scores](15-start-diagnostic.md), which reads goal, experience and difficulties; [Build a personal plan from the learner's sources](16-plan-from-sources.md), which reads goal, time, preferences and the practice choice.
- Related, not blocking: [Choose and install the optional execution build](31-execution-build-consent.md) acts on the stored choice.

## Acceptance Criteria

- [ ] In an empty profile a request for a course leads through one conversation: the question about the engine, a draft, goal and scope from a vague interest, blocks of two or three questions. The panel shows no form and no draft (scenario 13, ONB-01–ONB-03, ONB-35–ONB-37, ONB-39, ONB-40, COURSE-58).
- [ ] In the second course the agent shows the applicable facts and asks only about gaps. The learner corrects one fact, leaves another out and overrides a preference: only this course changes, and the excluded fact is still there for the next one (ONB-13–ONB-20, ONB-42, ONB-43, ONB-54, ONB-61, ONB-62).
- [ ] A yes, a no and no answer about the engine are read as three different states. None of them installs anything. No answer stores only that the question was asked, counts neither as consent nor as refusal, and does not bring the question back in every chat (scenario 23, ONB-04–ONB-11, ONB-63, ENV-05).
- [ ] Skipped personal facts stay unknown and block nothing. A birth date is refused, nothing is stored that the learner did not say, and a limit that endangers the practice is settled (ONB-21–ONB-30, ONB-44).
- [ ] After a restart in the middle of the onboarding and in another chat, the agent goes on with what is missing. A repeated creation in one turn gives one draft, and a chat that is taken by another course does not become its main one (ONB-50, COURSE-54–COURSE-57, TEACH-68, TEACH-69).

## Testing

- Service tests on a temporary store: values in force for a draft and an active course from shared, own, excluded and cleared values; each action with each kind of fact; limits; an interruption after every write; the repeat of a creation; `unanswered` with no record, over a yes and over a no; two chats.
- A test of AGENT-32 with Better Sidebar missing, in another version and in `0.36.0`: the first list answer of a chat says "no panel" only when it is missing; with another version it says "not tried", names `0.36.0` and does not deny the panel. Both name what is kept. The second answer in this chat says nothing, another chat gets it again; with `0.36.0` it never appears.
- Conversation fixtures: a first use without a course request, a vague interest, a returning learner, a refused engine with a goal that needs it, skipped facts, a taken conversation.
- On the disposable stand with a real model: one onboarding from an empty profile, one with a restart and a change of chat, one without Better Sidebar where the agent says it once and creates the draft, one where the agent says once where the tab is, and the check that the stored facts contain only what the learner said. On the same stand: `agent/inbox/claimed` names the message that opened the turn, and a repeated `learn_course_write:create` in this turn returns the same draft. Run `pnpm run check`.

## Out of Scope

Materials belong to [Add course materials in the chat and see what was read](48-add-materials.md), the questions about knowledge to [Run the short diagnostic without scores](15-start-diagnostic.md), the summary and its confirmation to [Build a personal plan from the learner's sources](16-plan-from-sources.md), the installation of the engine to [Choose and install the optional execution build](31-execution-build-consent.md), the onboarding of a recipient to [Onboard the recipient of a course](59-recipient-onboarding.md).

## Comments

- 2026-12-27 — Claimed on branch `task-dsh-learn-roadmap-14` from `bb0b42191fd10191d8ac6c5db49563fc12194e18`. Reserved disposable stand port 43186; no stand started. Ordinary route: `openai-codex/gpt-6.2-sol`, `high` (selection and readback reported by Dot). No subagents requested.
