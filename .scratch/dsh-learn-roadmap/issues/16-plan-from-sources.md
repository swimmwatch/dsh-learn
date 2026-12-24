# 16: Build a personal plan from the learner's sources

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 15, 47

**Issue:** #29

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §5 (lines 117–118), §5.1 (lines 119–124), §5.2 (lines 125–132), §5.3 (lines 133–140), §6 (lines 152–169), §7.1 (lines 189–198); PRD §11 scenarios 1 (line 426), 22 (line 447), 2 (line 427); [plan](../../../docs/business-logic/plan-and-modules.md#план-курса): PLAN, [what is shown](../../../docs/business-logic/plan-and-modules.md#что-показано-перед-утверждением), [what the server checks](../../../docs/business-logic/plan-and-modules.md#что-проверяет-серверная-часть-при-утверждении), AGENT-11–AGENT-14, AGENT-23–AGENT-31; [materials](../../../docs/business-logic/materials.md): MAT-06–MAT-10, MAT-19, MAT-21, MAT-58–MAT-62, MAT-88, MAT-89, MAT-155, KB-09, KB-11–KB-15, KB-22; [threshold](../../../docs/business-logic/attempts-scores-progress.md): PASS-02, PASS-07; [onboarding](../../../docs/business-logic/onboarding-and-diagnostic.md): ONB-38, ONB-46–ONB-49, ONB-52; contracts: [confirmations](../../../docs/contracts/conventions.md#подтверждения)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §5.2, §5.3, §6; scenarios 1, 22; rules PLAN; operations `learn_course_read:plan`, `learn_plan_propose:first`, `learn_proposal_confirm`

**Shares:** PRD §5.1, §7.1; scenarios 2; rules MAT, KB, PASS, AGENT, ONB, COURSE, MOD

**Tickets:** about 4.

## Context

The draft now has a goal and a scope ([Task 14](14-onboarding-profile.md)), materials with their unread parts ([Task 48](48-add-materials.md)), a knowledge base ([Task 47](47-course-knowledge-base.md)) and a finished diagnostic ([Task 15](15-start-diagnostic.md)). It is still not a course: nothing says what will be taught, from what and how it counts. This Task turns the draft into an active course. It also builds the stored proposal and its confirmation, on which every later change of a course stands.

## Goal

In the chat the learner sees one proposal for the whole course: modules, sources, unread parts, a summary of what is known about them, and the settings. They correct it as often as they like and approve it with one button. The course then appears in the library, and nothing is prepared yet.

## Scope

- **Building the plan.** The agent works from what was read, not from titles, tables of contents and links. It searches the course knowledge base, reads the place around a passage before relying on it, and checks facts by external search without asking for each query. Private content never goes into a query, and access limits are not bypassed.
- **Waiting for the base.** The base is built before the plan, with Qdrant and Qwen3-Embedding 4B of the processing environment. The plan waits while the base is being built or could be, and while that environment is being installed with the learner's consent. The agent says once what the plan waits for, how much is ready, for a build about how long the rest takes, and that the learner need not wait. At the learner's request, and only then, the plan is proposed with `withoutFullBase`: it rests on the ready part and on the search by words, building and installation go on, also after the approval: the version keeps `withoutFullBase`, and [Task 47](47-course-knowledge-base.md) starts by itself a build that never began, while a stopped, interrupted or failed one goes on by request (KB-10); the proposal says which part was ready. Nothing is waited for when building or installation was stopped or failed, or the environment is missing, refused or impossible on this computer: then the search by words applies and is said openly (PLAN-50, KB-09, KB-22).
- **Additional sources.** The agent may find and offer more materials or courses for the goal. They are candidates until the plan is approved.
- **Practice.** The plan names the kinds of practice, without a final exam. Exercises that need the execution engine appear only when the learner enabled them; a broken environment is named and reduces nothing silently. Until [Task 31](31-execution-build-consent.md) no language is available, so a plan with code is refused with `language-unsupported`, and the agent says that this comes later. The same holds for the other kinds of practice: `expectedPractice` names only kinds that this version can prepare, at first one and several choice. The planning skill holds this list, and the Task that opens a kind adds it there. If the goal needs a kind that is not there yet, the agent says so before the approval and offers practice with the present kinds or a narrower goal.
- **Proposal and confirmation.** The proposal is stored and shown; the learner answers a DSH question that the plugin asks through the service of [Task 13](13-agent-course-tools.md). `learn_proposal_confirm` starts with a first plan; later kinds reuse its order.
- **Skill.** Ships the planning skill through the delivery of Task 13.

## Business logic

**Actors.** The agent proposes and corrects. Only the learner approves; they may correct, refuse or put off. The plugin server composes what is shown, checks and writes.

| Rules | What this Task does |
| --- | --- |
| PLAN-01, PLAN-29, PLAN-33, PLAN-37 | Proposed, corrected and approved in the chat; the panel has no form. Any part can be changed before the approval. The approval is explicit; the server enforces it |
| PLAN-02, PLAN-03, PLAN-38, ONB-38 | No plan without a goal with its scope, a material of the learner that was read at least in part, and a finished diagnostic. Model knowledge and pages found by the agent do not replace it |
| PLAN-04, PLAN-05, PLAN-18, MAT-88 | Based on content that was read, free to combine sources and to leave their order. No invented links or quotes |
| PLAN-49, PLAN-50, KB-09, KB-11, KB-22 | Uses the materials through the course knowledge base and waits for it as the Scope says; the learner may choose not to wait. Places that the learner decided to go on without are not waited for (MAT-155) |
| KB-12–KB-15 | A passage carries material, version and place. Closeness proves nothing, and "not found" is not "not there". What has no support is marked as an addition |
| PLAN-06, PLAN-45 | The goal decides what is taken. Shows the topics taken and left out with the reason. Full coverage is a valid goal |
| PLAN-07, PLAN-08, PLAN-41 | The whole course in modules, without lists of lessons and exercises. Each module has actions of the learner, topics, prerequisites, sources, expected practice, workload as a range, weight and maximum |
| PLAN-09–PLAN-11 | Weight and maximum are fixed before preparation: whole percent from 1, together 100; whole points from 0. A plan whose maximums add up to 0 is refused |
| PLAN-46, PLAN-48 | Any subject; practice without code is enough where the subject needs none. No final exam |
| PLAN-12, PLAN-13, PASS-02, PASS-07 | The agent proposes a threshold for this amount of theory and practice and says why; there is no general default such as 80%. Shown with it: no limit of attempts and the best result, the only values until Tasks 24 and 26 open others. If the learner wants another one, the agent says that this rule is not available yet; nothing is stored that has no effect. The threshold is a whole number from 1 to the maximum of the course |
| PLAN-14, PLAN-15, MOD-18 | Workload is a guide. Too little time leads to a narrower goal or a longer period, without a promise of the former result and without a quota of exercises |
| PLAN-16, PLAN-17, MAT-10, MAT-89 | A needed topic without a source is a block of its own marked «из знаний модели». The learner accepts it, gives a material or changes the goal |
| PLAN-19–PLAN-21, MAT-19, MAT-21 | External search checks facts without a question, reveals nothing private, bypasses no login and does not widen the goal. The agent examines contradictions itself and names what stays disputed |
| PLAN-22, PLAN-47, MAT-06–MAT-08 | Sources are shown with the plan, first the learner's, then the agent's. The learner removes a surplus one. Approving the plan approves the set; single links are not confirmed |
| PLAN-23, MAT-58–MAT-62 | Unread parts are shown by name from the first plan and never count as used. Without the learner's choice the plan is not approved; for a material that the plan uses, only «продолжить» opens the approval |
| PLAN-24, PLAN-25, ONB-46, ONB-47 | The summary keeps apart the learner's words, observations, assumptions, unverified prerequisites with their support, and the effect on the program. No level and no percentage |
| PLAN-26–PLAN-28 | Without a «да» about the engine the plan has no exercises that need it. If the goal depends on them, the limit is named before the approval: change the formats, the goal or the choice. A failure of the environment is not a refusal |
| PLAN-30, PLAN-31, ONB-48 | One action approves summary, plan, sources and settings |
| PLAN-34, PLAN-35, ONB-49 | The approval prepares nothing; all modules are «не подготовлен» |
| PLAN-32, PLAN-42, ONB-52 | One proposal is open. A new one from any chat, changed facts, a new, excluded or newly read material, another purpose of any material and a new mandatory diagnostic close the former. A decision about unread parts does not, nor does a result with only places the learner went on without, a source version not accepted yet (MAT-79), or the end of a build or installation |
| PLAN-39, PLAN-43, PLAN-44 | Silence, a closed chat, a skipped question and an unclear answer approve nothing. A refused first plan leaves the draft with everything in it. The conditions are checked before the question and after the answer |
| AGENT-11–AGENT-14, AGENT-23–AGENT-29, AGENT-31 | The approval is the consent button of the question that this action asks. The answer belongs to the shown version and works once; the agent reports success only after the write |
| COURSE-35, COURSE-50, COURSE-51, COURSE-88, COURSE-89, COURSE-92 | Both descriptions are proposed with the plan. The course record is written last and makes everything valid at once. An applied proposal returns its result before any check; a grown change number closes it; after a failed write it is shown again and needs a new answer |

Proposals in this section, not confirmed by the owner: PLAN-10, PLAN-32, PLAN-36, PLAN-38–PLAN-44, PLAN-50, AGENT-11–AGENT-14, AGENT-30, AGENT-31, COURSE-35, COURSE-50, COURSE-51, COURSE-88, COURSE-89, COURSE-92, KB-09, KB-12–KB-14, KB-22, MAT-60, MAT-62, MAT-155, ONB-52, PASS-07. The other rules are approved.

Rules of the group in other Tasks: PLAN-36 and PLAN-40 (a changed plan is a new version, its settings come from the rules in force) in [Task 19](19-plan-changes.md). AGENT-30 (the same confirmation for other proposals): the part `content` and a changed plan in Task 19, `rules` in [Task 24](24-attempts-limits.md), `check` and `regrade` in [Task 30](30-solutions-and-corrections.md), `material-version` in [Task 40](40-source-versions.md).

**States of a plan version** ([full table](../../../docs/business-logic/plan-and-modules.md#состояния-плана)).

| State | Event | New state | Course |
| --- | --- | --- | --- |
| None | Conditions met, the agent proposes | Proposed | Draft |
| Proposed | Approved, checks passed | Approved | Active |
| Proposed | Approved, a check fails | Proposed, all reasons named | Draft |
| Proposed | A correction, or a proposal from another chat | Closed: `revised` or `newer-exists`; the new one is proposed | Draft |
| Proposed | Facts, materials or a mandatory diagnostic changed | Closed: `outdated` | Draft |
| Proposed | Refused | Declined | Draft |
| Proposed | Skipped, own text, closed chat, restart, failed write | Proposed; asked again on request | Draft |
| Closed, declined | An approval arrives | The same; the agent shows the present state | Unchanged |
| Approved | The same confirmation again | The same, with the former result | Active |

**Edge cases.** Two chats work on the plan: only the last shown version can be approved, and a late answer from the other chat changes nothing. The learner removes the source that carries a module: the agent offers another source, a block from model knowledge or another scope before the approval. All materials of the learner are removed: no approval. DSH stops during the write: either the draft or the active course with plan, texts and settings, nothing between. The confirmation does not check the base again.

**Different from Stepik.** There an author writes one program for all; here the learner approves a plan for their own goal.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [PlanVersionRecord](../../../docs/contracts/entities/course.md#planversionrecord) | `planVersion`, `modules`, `materials`, `rules`, `courseTexts`, `summary`, `limitations`, `coverage`, `withoutFullBase` | Stored, never changed. Its state is derived from the last proposal that names it. Numbers are not reused |
| [PlannedModule](../../../docs/contracts/entities/course.md#plannedmodule) | `moduleId`, `learnerActions`, `topics`, `prerequisites`, `sources`, `fromModelKnowledge`, `expectedPractice`, `workload`, `weightPercent`, `maxPoints`, `execution` | Stored in the version. `moduleId` stays when a correction names it |
| [LearnerSummary](../../../docs/contracts/entities/course.md#learnersummary), [TopicCoverage](../../../docs/contracts/entities/course.md#topiccoverage) | Five separate parts; topic, taken or not, reason | Stored in the version |
| [ProposalRecord](../../../docs/contracts/entities/changes.md#proposalrecord) | `parts`, `reason`, `comparison`, `basis`, `closure` | Stored. `comparison` is composed by the server from the version |
| [ConfirmationRecord](../../../docs/contracts/entities/changes.md#confirmationrecord), [CourseChangeRecord](../../../docs/contracts/entities/changes.md#coursechangerecord) | What was shown, the answer, the chat, the time; the change with its number | Stored |
| [CourseRecord](../../../docs/contracts/entities/course.md#courserecord) | `state: 'active'`, `currentPlanVersion`, `rules`, texts, `preferences`, `changeNumber` | Stored. The deciding write |
| [PlanView](../../../docs/contracts/entities/course.md#planview), [ProposalView](../../../docs/contracts/entities/changes.md#proposalview) | `state`, `maxScore`, `materials` with gaps, `versions`; `failedChecks` | Derived |

- This Task adds the table `proposals`. A proposal writes `plan_versions`, `proposals`, then the closure of the former one. The draft itself does not change.
- An approval writes `confirmations`, `course_changes`, last `courses` ([order](../../../docs/contracts/entities/persistence.md#курс-и-план)). The approval copies the preferences in force into the course; from then on shared ones do not reach it. A refusal writes `confirmations` and the closure.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_course_read:plan` | Agent | `courseId`: required; `planVersion`: integer from 1, default the version in force, for a draft the last shown one | [PlanView](../../../docs/contracts/entities/course.md#planview) with sources, gaps and all versions, the newest first | `dsh-learn/entity-not-found` with `plan-version`: look at `missingForPlan`, then propose | None. Safe to repeat |
| `learn_plan_propose:first` | Agent, when `missingForPlan` is empty, or holds only `knowledge-base` and the learner chose not to wait; again after each correction, then with the same `withoutFullBase` | All required except `modules[].moduleId` and `withoutFullBase`: `courseId` of a draft; `reason`; `modules`: at least one, in the recommended order; `materials`: at least one, with every used source; `rules`; `texts` with both descriptions; `summary`: five parts; `limitations`, may be empty; `coverage`; `withoutFullBase`: default `false`, `true` only at the learner's request | [ProposalView](../../../docs/contracts/entities/changes.md#proposalview) with one part `plan`, `comparison` and `failedChecks`; `consequences: null` | `dsh-learn/precondition-failed` with all conditions (below). `dsh-learn/entity-not-found` for a material, version or module. `dsh-learn/invalid-input` with `unknown-value` for an active course: that is a change of the plan | Writes version and proposal, closes the former one. The same content on the same basis returns the open proposal. Changes no course, costs nothing |
| `learn_proposal_confirm` | Agent; the plugin asks the learner | `courseId`, `proposalId`: required. No field for consent | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome): `applied`, `already-applied`, `declined`, `no-answer`, `consequences-changed`, `course-changed` | `dsh-learn/precondition-failed`: before the question or after the answer, the proposal stays. `dsh-learn/proposal-closed` with `replacedBy`. `dsh-learn/confirmation-unavailable`. `dsh-learn/write-failed`: read the course, then ask again | Asks, then writes. The key is `proposalId`: an applied one returns the former result before any check |

Full descriptions, the source of truth: [plan](../../../docs/contracts/creation-course.md#learn_course_readplan), [proposal](../../../docs/contracts/creation-course.md#learn_plan_proposefirst), [confirmation](../../../docs/contracts/creation-course.md#learn_proposal_confirm).

**Other fields.** `reason`, each limitation, each part of the summary and each reason of a topic: 1–2,000 characters; title 1–200, short description 1–500, each section of the description 1–2,000. `passThreshold`: integer from 1 to the sum of the maximums; required and shown from the start. `attemptLimit`: only `null` until [Task 24](24-attempts-limits.md) opens an integer from 1; `countingRule`: only `best` until [Task 26](26-best-or-last.md) opens `last`. Another value is refused with `rules-invalid`, whose `detail` says that the rule is not available yet.

**Fields of a module.** `title`: 1–200 characters; `learnerActions` and `topics`: at least one each; an action, a topic and a prerequisite have 1–500 characters; `sources`: empty only with `fromModelKnowledge: true`; `minHours` and `maxHours`: above 0 and in order; `weightPercent`: integer from 1; `maxPoints`: integer from 0; `expectedPractice`: 1–500 characters; `executionLanguages`: values of `language` from `learn_profile_read:practice`, empty when no code runs. The place of a source is the label that the reading of the material returned; a range is accepted when at least one of its places was read.

**Conditions.**

| When | Conditions |
| --- | --- |
| Refused, nothing written: the agent corrects the plan or finishes the step that `missingForPlan` names | `goal-missing`, `diagnostic-missing`, `learner-material-missing`, `knowledge-base-building`, `explanation-language-missing`, `module-field-missing`, `module-without-source`, `source-invalid`, `weights-invalid`, `max-points-invalid`, `no-graded-practice`, `threshold-invalid`, `rules-invalid`, `language-unsupported`, `summary-missing` |
| Saved with the proposal, blocks the confirmation: the learner's decision removes it | `gaps-undecided`, `practice-not-enabled` |

**What the learner sees.** The server composes it from the stored version in this order: title and descriptions; goal and scope with what is left out; summary; modules with all fields and marks; sources, topics taken and left out, unread parts with the decisions; settings and maximum; limits, with the state of the base, which the server adds by itself: «План составлен, пока база знаний не готова: N из M фрагментов», or «Базы знаний нет, поиск шёл по словам» when no passage is ready; and the sentence «Утверждение сохранит план. Подготовку модуля вы запустите отдельно». Then comes `reason` of the proposal, marked as the agent's own words. The state of the base stands in the question too. The buttons are «Утвердить план» and «Не утверждать».

**Events.** `library` and `course` after the approval; the panel reads `listCourses`, `getCourse` (once Task 06 is there) and `getProgram`. A proposal and a refusal send nothing.

**Lists.** `versions` in the answer of the plan, from new to old, without pages. A long plan is continued with the `more` view.

**Used and extended operations.**

- `learn_course_read:course` (Task 13): this Task fills `proposals`; `modules`, `rules` and `metrics` get their first real plan here.
- `learn_profile_read:learner`, `learn_profile_read:practice` (Task 14) and `learn_course_read:diagnostic` (Task 15): the basis of the summary and of the practice.
- `learn_course_write:update` (Task 13): records the language of the conversation when `explanation-language-missing` came back.
- `learn_material_read:list`, `learn_material_read:text`, `learn_material_write:add`, `learn_material_write:update`, `learn_material_decide:gaps` (Task 48): content, candidates of the agent, exclusion of a source, the choice about unread parts.
- `learn_material_read:search`, `learn_preview:knowledge-base`, `learn_work_start:knowledge-base`, `learn_stop:operation` (Task 47): search, the start of a base that was stopped or failed, and a stop.
- `learn_learner_write:facts`, `learn_course_write:update`, `learn_learner_write:diagnostic-start` for a mandatory record, `learn_learner_write:diagnostic-update` with `interpretations`, `learn_material_write:add`, `learn_material_write:update` with `excluded` or another `purpose` (a new title and `packageTransfer` close nothing) and a new reading result: this Task adds the closure `outdated` of a shown plan, written before the change itself.

## Dependencies

- Blocking: [Run the short diagnostic without scores](15-start-diagnostic.md) supplies the observations and the unverified prerequisites.
- Blocking: [Build the course knowledge base and search it](47-course-knowledge-base.md) supplies the search on which the plan is based, its states and the search by words as the fallback.
- Inherited: [Add course materials in the chat and see what was read](48-add-materials.md) owns adding and reading materials, their local copies and the choice about unread parts; [Onboard a new course in the chat](14-onboarding-profile.md) supplies the goal, the preferences and the practice choice; [Give the agent tools to read and change courses](13-agent-course-tools.md) supplies the question with buttons.
- Consumers of `learn_proposal_confirm`: Tasks 17, 19, 24, 25, 26, 30 and 40.

## Acceptance Criteria

- [ ] From a narrow goal, two materials and the diagnostic the learner gets one proposal for the whole course that copies neither source. It shows which topics are taken or left out and why, which parts are unread, what comes from model knowledge and what the agent only suggests (scenario 1, PLAN-04–PLAN-08, PLAN-16, PLAN-22–PLAN-25, PLAN-47).
- [ ] The consent button approves summary, plan, sources and settings at once: the course appears in the library with all modules «не подготовлен», and no preparation starts. Words in the chat, a skipped question, own text and a refusal leave the draft as it was (scenario 2, PLAN-30–PLAN-35, PLAN-39, PLAN-43).
- [ ] The server refuses a plan without a goal, a read material of the learner, a finished diagnostic or practice worth a positive score, and one with wrong weights or threshold, an attempt limit or the last result while Tasks 24 and 26 have not opened them. It names all reasons at once and changes nothing. A plan that uses a material with undecided unread parts, or needs the engine without a «да», is shown with this reason and cannot be approved until the learner decides; for a used material only «продолжить» opens the approval (PLAN-02, PLAN-03, PLAN-10, PLAN-11, PLAN-23, PLAN-26, PLAN-27, PASS-07, MAT-60).
- [ ] Facts are checked by external search without a question, no query contains private content, a closed link stays closed and unread, and a contradiction is named. While the base is built or its environment installed, the plan waits and the agent says for what; at the learner's request it is made from the ready part, and the proposal names that part. Without an environment the search by words is used and said (scenario 22, PLAN-19–PLAN-21, PLAN-49, PLAN-50, KB-09, KB-22).
- [ ] With too little time the agent offers a narrower goal or a longer period. A changed fact or material, also another purpose of one, closes the shown plan; of two chats only the last proposal can be approved, and a repeated confirmation returns the first result (PLAN-15, PLAN-32, PLAN-42, PLAN-44).

## Testing

- Table-driven tests of every condition, alone and several at once; both groups; the check after the answer when a condition broke while the question waited.
- Service tests on a temporary store: every row of the table of states, two chats, an interruption after each write of the approval, a repeat, version numbers after closed proposals; the version keeps `withoutFullBase`.
- A test that a first plan with `attemptLimit: 3` or `countingRule: last` gives `rules-invalid`, writes neither a version nor a proposal and names the rule as not available yet; with `null` and `best` it passes. Tasks 24 and 26 turn their half around.
- A test of the composed text: every field of the version appears, the agent's words are marked, gaps are named.
- Fixtures: a non-technical course (history) whose practice needs no code; conflicting sources; a denied link; a private excerpt with captured search queries; only candidates of the agent; a goal that needs a refused engine; a goal that asks for numeric and open exercises while only choice is open; each state of the knowledge base and of its environment, with and without `withoutFullBase`.
- On the disposable stand with a real model: one plan from start to approval with one correction, one refusal and a restart while the question waits. Run `pnpm run check`.

## Out of Scope

Adding materials, their copies and the choice about unread parts belong to [Add course materials in the chat and see what was read](48-add-materials.md), books and scans to [Build a course from books and large files](38-books-large-files.md). Lessons and exercises belong to [Prepare a module when the learner starts it](17-prepare-module.md), a change of an approved plan to [Change the plan and adapt the course](19-plan-changes.md), passing by the threshold to [Pass a course by its score threshold](25-pass-threshold.md).
