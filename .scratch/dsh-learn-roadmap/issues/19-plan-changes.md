# 19: Change the plan and adapt the course

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 17, 18, 66, 73

**Issue:** #45

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §7.3; PRD §11 scenarios 12; [changing the plan and adapting the course](../../../docs/business-logic/plan-and-modules.md#изменение-плана-и-адаптация-курса): ADAPT, with the tables of [weights](../../../docs/business-logic/plan-and-modules.md#вес-максимум-и-удаление-модулей), [replacement](../../../docs/business-logic/plan-and-modules.md#замена-содержания-готового-модуля) and [proposal states](../../../docs/business-logic/plan-and-modules.md#состояния-предложения-изменения); [course structure](../../../docs/business-logic/course-structure.md): COURSE-28, COURSE-50, COURSE-74, COURSE-75, COURSE-84, COURSE-85, COURSE-89–COURSE-94, COURSE-100; [passing and points](../../../docs/business-logic/attempts-scores-progress.md): PASS-09, PASS-11, SCORE-23; contracts [`learn_plan_propose:change`](../../../docs/contracts/creation-course.md#learn_plan_proposechange) and [changing prepared content](../../../docs/contracts/creation-course.md#изменение-готового-содержания), [built replacement](../../../docs/contracts/entities/changes.md#собранная-замена)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §7.3; rules ADAPT; operations `learn_plan_propose:change`, `learn_content_propose:edit`, `learn_content_propose:move`, `learn_content_propose:remove-module`

**Shares:** scenarios 12; rules COURSE, PASS, SCORE, AGENT, RULE

**Tickets:** about 5–6.

## Context

[Task 16](16-plan-from-sources.md) approves the first plan, [Task 17](17-prepare-module.md) publishes the first content of a module. After that the course cannot be adapted: a new goal, a new material, «слишком сложно» or a typo in a lesson has no way in. PRD §7.3 lets the plan of the remaining course change and protects prepared modules, attempts and progress from a silent rewrite.

## Goal

The learner asks in the chat to change the plan or a prepared lesson, sees what changes, why and what happens to attempts, points, progress and marks, and decides with a button. Without that button nothing changes, and content already built is not lost by a refusal.

## Scope

- Changes of the active plan: new, removed, split and joined modules, order, weights, maximum points, topics, sources, practice.
- Changes of prepared content: a small correction, a whole replacement prepared anew, the move of a lesson or a step, the removal of a prepared module.
- A combined proposal of a plan part and a content part for changes that need both.
- This Task owns the three kinds of change to an exercise and the display of their consequences; [Task 30](30-solutions-and-corrections.md) uses them for a disputed result.
- Everything happens in the chat. The panel has no editor (ADAPT-29) and shows the new state after its stored data changed.
- Open questions, with the recommendation that applies until the answer: does a moved lesson keep its results ([question 23](../../../docs/business-logic/owner-questions.md#вопрос-23), yes); is the weight of a prepared module kept ([question 24](../../../docs/business-logic/owner-questions.md#вопрос-24), yes, with three exceptions); may a prepared module be removed ([question 25](../../../docs/business-logic/owner-questions.md#вопрос-25), yes, with one answer); is a refused replacement kept ([question 65](../../../docs/business-logic/owner-questions.md#вопрос-65), yes, until the learner drops it).
- **Instruction of the agent.** This Task writes the change of a plan and of ready content into the bundled skill for planning of [Task 16](16-plan-from-sources.md) and tries it on the stand in a new chat.

## Business logic

**Actors.** The learner asks, or the agent proposes for a reason of ADAPT-01. The agent builds the proposal and divides the weights. The server checks it, calculates the consequences, asks the DSH question and applies the answer.

| Rules | What this Task does |
| --- | --- |
| ADAPT-01–ADAPT-04, COURSE-48 | A new material, a new goal, «слишком сложно» and «слишком легко» are reasons to propose. Shows what changes, why and the effect on attempts, points, progress and marks, or says that there is none. A refusal or no answer changes nothing |
| ADAPT-05, ADAPT-06 | Details of an unprepared module within the agreed goals change without a question; an essential change of topics or their order needs one |
| ADAPT-07, ADAPT-08, ADAPT-30 | A change of the plan is: goals, learner actions, topics, sources, volume, weight, maximum, names and order of modules, a new block of model knowledge, giving up practice that a goal needs |
| ADAPT-09, COURSE-89–COURSE-93 | Applies the whole change or none, also after a crash: the last write is the one of the course |
| ADAPT-10, COURSE-50 | A proposal remembers its basis. Another change of the course closes it; new attempts and marks only refresh the consequences, and a new answer is needed only when the change between «before» and «after» differs from the shown one, not when both sides moved alike |
| ADAPT-11, ADAPT-18, COURSE-94 | Leaves prepared modules, attempts, marks, drafts and progress as they are. New profile facts or another practice choice change no prepared module |
| ADAPT-12, ADAPT-13, ADAPT-35, ADAPT-40 | Keeps the weight of a prepared module, except when unprepared ones cannot give or take it, when the learner asks, or when the module goes. The agent divides in proportion to the old weights, whole numbers from 1; progress, points and passing are shown before and after |
| ADAPT-14, ADAPT-31, PASS-09, PASS-11 | The threshold does not move by itself. When it exceeds the new maximum, the change needs a new threshold in the same proposal. The plan passes the checks of the first one, without a new diagnostic |
| ADAPT-15, ADAPT-16 | Moving modules changes the recommended order only. A new module is not prepared and waits for its own request |
| ADAPT-17, ADAPT-19, ADAPT-39 | Removes an unprepared module with its unfinished preparation, told before the answer. The last module and the last practice with a positive maximum stay |
| ADAPT-20, PLAN-36, PLAN-40 | A changed plan is a new version with the rules in force; earlier versions stay with reason and time |
| ONB-32, MAT-11, MAT-13, MAT-82, PROG-15 | A new material, or a changed fact about the learner that affects the rest, leads to a separate proposal. Steps and weights change the figures only after the shown consequences. Adapting a ready step to a new source version is a change of content |
| ADAPT-21–ADAPT-24 | Changing prepared content is its own action; agreeing to a plan alone does not replace it. Names the kind of each change, several kinds separately in one proposal, and the progress before and after |
| ADAPT-25, ADAPT-26, COURSE-75 | A request to prepare a ready module again starts a new content after the questions of MOD-49, if any, and after showing what will be prepared. The old content stays open until the learner agrees to the replacement with its real consequences. A step with the same meaning keeps identifier and version |
| ADAPT-27, ADAPT-36–ADAPT-38 | The maximum of a prepared module changes only with its exercises, and a prepared module goes only by a combined proposal: two parts and one answer to a question that names both and the consequences for attempts and points; applied together, a refusal rejects all (owner, 2026-12-24). Attempts and marks stay in the history |
| ADAPT-28, ADAPT-32 | The rules hold for an installed course; its packaged materials count as its basis |
| ADAPT-41 | When a change spoils a built replacement, the question names the module and says whether its drafts stay |
| COURSE-28, COURSE-99 | A new meaning of theory keeps the mark «Изучено», and with it progress and completion |
| COURSE-74, ADAPT-24 | A moved lesson or step keeps identifier, versions, marks, attempts and drafts; only into a prepared module |
| COURSE-84, COURSE-85 | One waiting replacement per module. It survives a restart and changes elsewhere, and a refusal keeps its drafts: the agent offers a corrected variant from them, not a new preparation |
| COURSE-100, COURSE-101 | A correction made from an outdated step is not applied; the agent repeats it on the active version. An unreadable step can still be replaced |
| SCORE-23 | A new version with another maximum fits the maximum of the module, or the proposal changes other exercises or the plan too |
| MOD-29, MOD-36 | After two automatic corrections of a small correction the skill names what failed and asks; the server does not count them |
| AGENT-23–AGENT-29, AGENT-31 | The action asks with buttons and gets the answer itself. Words in the chat, a skipped question and an own text are no consent |

Proposals in this section, not confirmed by the owner: COURSE-74 (question 23), COURSE-75, COURSE-100, COURSE-99, COURSE-84 (question 65), COURSE-85, COURSE-101, COURSE-89, COURSE-90, COURSE-91, COURSE-92, COURSE-93, COURSE-94, COURSE-50, PLAN-36, PLAN-40, MOD-29, MOD-43, ADAPT-41, ADAPT-09, ADAPT-10, ADAPT-12, ADAPT-13, ADAPT-14, ADAPT-15, ADAPT-17, ADAPT-20, ADAPT-30, ADAPT-31, ADAPT-32, ADAPT-33, ADAPT-34, ADAPT-35, ADAPT-36, ADAPT-38, ADAPT-39, ADAPT-40, ADAPT-23, ADAPT-25, ADAPT-27, SCORE-23, PASS-09, PASS-11, NAV-35. The other rules are approved or come from the design.

Rules of the group in other Tasks: ADAPT-33 and ADAPT-34 (a new version of a source) in [Task 40](40-source-versions.md); the review of attempts after a corrected check, one row of the table below, in [Task 30](30-solutions-and-corrections.md); the operation that changes threshold, limit or counting rule alone, and the rules RULE, in [Task 24](24-attempts-limits.md), [Task 25](25-pass-threshold.md) and [Task 26](26-best-or-last.md).

**Kinds of change to an exercise.**

| Kind, `change` of the draft | Earlier result | Which number grows |
| --- | --- | --- |
| Presentation, `presentation` | Stays and counts | `presentationRevision` |
| Wrong check, `check-correction` | The same attempt may be reviewed, no new attempt is spent | `checkVersion` |
| New condition or criterion, `new-condition` | Stays in the history, does not count; the exercise is done again | `stepVersion` |

**States of a proposal.**

| State | Event | New state | Course |
| --- | --- | --- | --- |
| None | Request or reason | Shown | The same |
| Shown | The learner refines it | Closed, a new one shown | The same |
| Shown | Agreed, conditions met, consequences as shown | Applied | New plan, new content or both |
| Shown | Agreed, but a condition is not met | Shown, the reason named | The same |
| Shown | Agreed, but attempts or marks changed the difference between «before» and «after» | Shown with new ones, a new question | The same |
| Shown | The course changed elsewhere | Closed; built content that still fits comes back in a new proposal | The same |
| Shown | Refused | Declined; drafts stay | The same |
| Shown | Skipped, chat closed, DSH restarted, write failed | Shown, asked again on request | The same |
| Applied | The same answer again | Applied, the earlier result | The same |

**Replacement of a prepared module.** The request with `replace` runs an operation as in Task 17; «Готово» then means "checked and waiting", not "published". Stopping, continuing and errors follow [Task 18](18-long-preparation.md). A small correction starts at "waiting for a decision". The full table is in the [business logic](../../../docs/business-logic/plan-and-modules.md#замена-содержания-готового-модуля).

**Edge cases.** The plan changes while a module is prepared: with the same frame (MOD-43) the work goes on; with another frame the question says that it will be stopped with `plan-changed` and its queue dissolved, and fitting parts stay. A waiting module with a changed frame, or a removed one, leaves the queue with `plan-changed` and the others move up; the question says so. A small correction is asked while a replacement waits: the agent asks whether to accept, refuse or put the correction into it. Two chats: the second proposal closes the first. The learner studies while the change is discussed: the consequences are counted again before the write. All modules are prepared and a topic is added: the weight comes from the prepared ones, with progress before and after. The stored content of a step cannot be read: the agent offers to replace it, only with `new-condition`; the new content gets the next number and the damaged record stays. If only its check is unreadable, `check-correction` of Task 30 is possible too. A course with a newer record is not changed. The open step in the panel was moved: it stays open, its number and neighbours change (NAV-35).

**Different from Stepik.** An author edits lessons there in an editor; here the agent does it on request in the chat (PRD lines 166 and 537). A mark of theory stays after a change of meaning by the owner's decision of 2026-12-24 (COURSE-28).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [PlanVersionRecord](../../../docs/contracts/entities/course.md#planversionrecord) | the whole new plan | Stored with the proposal, unchangeable; it is active only when the course points to it. For an earlier change the reason comes from its proposal and the time from `createdAt` of the CourseChangeRecord |
| [ProposalRecord](../../../docs/contracts/entities/changes.md#proposalrecord) with [ProposalPart](../../../docs/contracts/entities/changes.md#proposalpart) | parts `plan` and `content` (`compositions`, `removedModuleIds`, `exerciseChanges`), `reason`, `comparison`, `basis`, `closure` | Stored. The state is derived |
| [Consequences](../../../docs/contracts/entities/common.md#consequences) | `before`, `after`, `modules`, `steps`, `affectedAttempts`, `operationsToStop`, `replacementsToClose`, `unchanged` | Derived, counted again before the question and before the write; the shown value is kept with the proposal |
| [ModuleCompositionRecord](../../../docs/contracts/entities/course.md#modulecompositionrecord) | next `compositionNumber`, `reason`, `operationId` | Stored before the decision; numbers only grow and a refused one is not used again |
| [StepDraftRecord](../../../docs/contracts/entities/changes.md#stepdraftrecord) | `operationId: null` for a small correction, `change`, `base` | Stored until replaced or applied under the [retention contract](../../../docs/contracts/entities/persistence.md#что-живёт-до-решения-ученика). Age or refusal of a proposal does not remove it |
| [ConfirmationRecord](../../../docs/contracts/entities/changes.md#confirmationrecord), [CourseChangeRecord](../../../docs/contracts/entities/changes.md#coursechangerecord) | the shown consequences, the answer, the number of the change | Stored. A refusal is stored too |

**What takes effect.** One write of `courses` with all pointers and `changeNumber + 1`. A lesson moved between modules is therefore never in two places. A built replacement survives a restart, a change elsewhere and a refusal; it goes only when it is applied, dropped, prepared again or its module is removed ([what lives until a decision](../../../docs/contracts/entities/persistence.md#что-живёт-до-решения-ученика)).

## Contract

All four are called by the agent on request, write a proposal and change nothing active. Common fields: `courseId`, an active course, and `reason`, 1–2,000 characters, both required.

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_plan_propose:change` | Agent | `modules`: the whole new plan in order, at least one; an earlier module by `moduleId`, a missing one is removed; `materials`: the whole set; `limitations` and `coverage` as in the first plan. All required. `rules`: default the active ones, needed when the threshold exceeds the new maximum. `texts`: default the earlier texts; `summary`: default `null` in the new version | [ProposalView](../../../docs/contracts/entities/changes.md#proposalview) with the part `plan` and `consequences` | `dsh-learn/precondition-failed`: `plan-not-approved`, `last-module`, `threshold-invalid`, weights, sources and practice as in the first plan. `dsh-learn/entity-not-found`. `dsh-learn/invalid-input` with `duplicate`: equal to the active plan | Writes `plan_versions`, then `proposals`, closes the earlier plan proposal. A changed frame of a prepared module is stored with `prepared-module-changed` and needs a content part; `gaps-undecided` and `practice-not-enabled` are stored too and block only the confirmation. The same content on the same basis returns the open proposal |
| `learn_content_propose:edit` | Agent, after checked drafts | `moduleId`: prepared; `lessons`: the whole new content, at least one lesson and step, an unnamed one is removed; each step by `stepId` or `draftId`. Required. `learnerActions`: default the earlier ones, none for a new step. `planProposalId`: default a separate proposal | ProposalView with `content`, or `plan` and `content`; the kind of each change and what changes in the lessons | `dsh-learn/invalid-input` with `not-allowed-together`: a draft with `check-correction`. `dsh-learn/precondition-failed`: `publication-check-failed` (no passed check, a forbidden format, a learner action left without its step), `points-do-not-fit`, `module-would-be-empty`, `replacement-awaiting-decision`, `step-changed`. `dsh-learn/proposal-closed`. `dsh-learn/module-not-prepared`. `dsh-learn/entity-not-found` | Writes content and `compositions`, then `proposals`; closes the earlier proposal of the module with `newer-exists`. Drafts stay until agreement. The same content returns the open proposal |
| `learn_content_propose:move` | Agent | Exactly one pair: `lessonId` with `toModuleId`, or `stepId` with `toLessonId`; `position`: from 0 to the number of elements in the new place minus 1. Required. `learnerActions`: only for a step, default the earlier ones in the same module, none in another. `planProposalId` optional | ProposalView with one or two compositions and the progress of both modules | `dsh-learn/precondition-failed`: as for `edit`, for both modules. `dsh-learn/module-not-prepared`: the new place. `dsh-learn/proposal-closed`. `dsh-learn/invalid-input`: both pairs, half a pair or the same place | Writes a composition per module, then `proposals`. Copies no content |
| `learn_content_propose:remove-module` | Agent, after `learn_plan_propose:change` without this module | `moduleId`: prepared; `planProposalId`: the shown proposal whose plan has no such module. Both required | ProposalView with `plan` and `content`; `progressAfter` and `scoreAfter` of the module are `null` | `dsh-learn/invalid-input`: the module is still in that plan. `dsh-learn/proposal-closed`. `dsh-learn/module-not-prepared`: the plan change is enough | Writes `proposals` with both parts and closes the plan proposal. A repeat is found by module, plan version and basis |

Full descriptions, the source of truth: [`learn_plan_propose:change`](../../../docs/contracts/creation-course.md#learn_plan_proposechange), [`learn_content_propose:edit`](../../../docs/contracts/creation-course.md#learn_content_proposeedit), [`learn_content_propose:move`](../../../docs/contracts/creation-course.md#learn_content_proposemove), [`learn_content_propose:remove-module`](../../../docs/contracts/creation-course.md#learn_content_proposeremove-module).

**Frame of a module:** actions, topics, prerequisites, sources, practice, workload, maximum, the mark of model knowledge. Name, weight and place are not part of it (MOD-43).

**Combined proposal.** Order: the plan change, then `edit` or `remove-module` with its `planProposalId`. A second content part joins the combined one by the same field. When a changed step runs code and the practice or environment is not ready, the proposal is stored with the condition and cannot be confirmed yet; corrections of other steps are not affected.

**Lists:** none. **Events.** A proposal sends nothing. After agreement the confirmation sends `course`, `progress` for changed steps and `preparation` for stopped modules; the panel reads the program, the course, the library and the open step again. A new version or presentation of the open step is offered, not put under the learner's input ([open step](../../../docs/contracts/reading.md#открытый-шаг-после-изменения-курса)).

**Used and extended operations.**

- `learn_proposal_confirm` (Task 16): this Task adds the change of a plan and the part `content`: «Изменить план» or «Оставить прежний», «Заменить содержание» or «Оставить прежнее», for both together one question «Изменить план и содержание» or «Оставить прежние», the lines about spoiled replacements, and the outcomes `consequences-changed` and `course-changed`. It stops a preparation whose frame changed, closes that of a removed module, takes waiting modules out of the queue as above, and starts the next module of the queue.
- `learn_preview:preparation` (Task 17): this Task opens `edit` and `replace`. The text shown for a replacement says «замену вы подтвердите отдельно». `learn_work_start:preparation`, `learn_module_write:lesson` and `learn_module_write:publish` then prepare a replacement; `publish` answers `published: false` with a proposal.
- `learn_module_write:step` (Task 17): this Task adds `moduleId` instead of `operationId`, the kinds `presentation`, `check-correction` and `new-condition`, and `textFixes`, so that a typo is corrected without reading the key. `learn_module_write:check` gets `draftIds`. A draft with `check-correction` exists only with `moduleId`; it is written and checked here and proposed by `learn_regrade_propose:check` of Task 30 together with the review of attempts (REGR-11, REGR-17). Until then the agent says that the check cannot be corrected yet and earlier results stay.
- `learn_work_start:restart-preparation` and `learn_discard:preparation` (Task 18): this Task adds the built replacement, also a refused one.
- `learn_course_read:course` and `learn_course_read:plan`: open proposals, drafts of corrections and earlier versions of the plan.
- `getProgram`, `getCourse`, `getStep`: unchanged; they show the new version.

## Dependencies

- Blocking: [Accept milestone 3: an own course from own materials](66-accept-own-course.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) supplies the prepared content, its drafts and checks, and the publication that adaptation must respect.
- Inherited: [Build a personal plan from the learner's sources](16-plan-from-sources.md) supplies the plan, its checks and the confirmation with buttons.
- Blocking: [Follow long preparation and its errors](18-long-preparation.md) supplies the stop, restart and discard of a preparation; this Task opens them for a built replacement.

## Acceptance Criteria

- [ ] Every proposal shows reason, difference and the effect on attempts, points, progress, passing and marks, or says there is none. Only the button applies it; a refusal, a skipped question, an own text and a chat message change nothing (ADAPT-02–ADAPT-04, AGENT-23–AGENT-29).
- [ ] A change of the plan rewrites no prepared module, attempt or mark; the weights, progress and threshold follow the five examples of the document, and an impossible threshold blocks the change until a new one is agreed (scenario 12, ADAPT-11–ADAPT-14, ADAPT-35–ADAPT-40).
- [ ] The kinds of change to an exercise are shown separately, with the result kept or left in the history; a corrected check never enters by this way; a new meaning of theory keeps «Изучено» (ADAPT-22, ADAPT-23, COURSE-28).
- [ ] The earlier content of a module stays open until agreement. The built replacement survives a restart, a change elsewhere and a refusal, and a corrected variant is built from its drafts without paying for passed checks again (ADAPT-25, ADAPT-26, COURSE-84, COURSE-85).
- [ ] A change with two parts asks one question that names both and applies both or none, also after a crash and with two chats answering; attempts made during the question lead to a new question only when they change the difference between «before» and «after» (ADAPT-09, ADAPT-10, ADAPT-37).

## Testing

- Table-driven tests of the weights, the progress and the threshold with the examples of the document, and of the frame against name, weight and place.
- Service tests on a temporary store: each state of a proposal and of a replacement; a break before and after the last write; a move of a lesson with attempts and drafts; an outdated base of a draft; two proposals for one module; a queue with a waiting module that changes or goes.
- Tests of the consequences with attempts: a presentation edit, a new condition, a removed step, a removed module, a course that loses its pass.
- On the disposable worker stand with a real model: «слишком сложно» for an unprepared module, a typo in a lesson, a refused and then corrected replacement, a restart while a replacement waits. Read the result back in the panel. Run `pnpm run check`.

## Out of Scope

[Keep prepared modules when a source changes](40-source-versions.md) owns new versions of a source and the learner's decision about them. [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md) owns the dispute of a grade and the review of attempts. Deleting a course belongs to [Give the agent tools to read and change courses](13-agent-course-tools.md).
