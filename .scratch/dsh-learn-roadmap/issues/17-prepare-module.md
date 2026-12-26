# 17: Prepare a module when the learner starts it

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 16, 21

**Issue:** #30

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §6.1, §7, §7.1; PRD §11 scenarios 3; [preparing and publishing a module](../../../docs/business-logic/plan-and-modules.md#подготовка-и-публикация-модуля): MOD, [long operations](../../../docs/business-logic/plan-and-modules.md#правила-op): OP-14–OP-17, OP-24, OP-27, OP-33; [points](../../../docs/business-logic/attempts-scores-progress.md#баллы): SCORE-16–SCORE-18; [course structure](../../../docs/business-logic/course-structure.md): COURSE-22–COURSE-25, COURSE-44; contracts: [`learn_step_read:step`](../../../docs/contracts/creation-course.md#learn_step_readstep), [preparing a module](../../../docs/contracts/creation-course.md#подготовка-модуля)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §6.1, §7, §7.1; scenarios 3; rules MOD; operations `learn_preview:preparation`, `learn_module_write:step`, `learn_module_write:lesson`, `learn_module_write:check`, `learn_module_write:publish`, `learn_module_write:fail`, `learn_work_start:preparation`, `learn_step_read:step`

**Shares:** rules OP, SCORE, COURSE

**Tickets:** about 6–7.

## Context

[Task 16](16-plan-from-sources.md) leaves an approved plan without lessons; the panel reads lessons only from a fixture. By the owner's decision of 2026-12-24 the learner's request is itself the consent.

## Goal

The learner asks in the chat to prepare a module and gets it whole: checked lessons and practice within the approved plan, open in the panel.

## Scope

- The whole path from the shown scope to the publication or an error. The agent writes the content; the plugin server stores, checks and publishes it.
- The bundled skill for module preparation (AGENT-01), delivered by [Task 13](13-agent-course-tools.md), holds the teaching rules; the server enforces every rule it can check (AGENT-09).
- The tool `learn_step_read` starts here with the variant `step` and the `more` view, on the adapter of [Task 13](13-agent-course-tools.md). The agent reads a published step, an earlier version of it or a saved draft. [Task 20](20-teacher-help.md), 24 and later Tasks add variants or use it.
- **Questions before a module** (owner, 2026-12-26). The skill says when to ask, what never to ask again, and how to turn the answers into `agreed` of the preview. The server only stores and shows them; it neither demands questions nor counts them.
- Content kinds open here: text with images, `single-choice` and `multiple-choice`. Any other kind of block, step or exercise is refused with `dsh-learn/invalid-input`, `unknown-value`, until the Task that shows it opens it with a check, an instruction for the skill and samples (Dependencies). The agent says so and never replaces it silently.
- Only the first preparation: `restart` of [Task 18](18-long-preparation.md), `replace` and `edit` of [Task 19](19-plan-changes.md) are refused the same way.
- `learn_module_write` becomes visible in a conversation after `learn_preview:preparation` or while it is the executor ([stages](../../../docs/contracts/tools.md#размер-и-видимость)). Its [card in the chat](../../../docs/contracts/conventions.md#что-видно-в-чате) never shows key, solution or tests; that is enough, although the log of DSH keeps them (owner, SOL-12).
- Open question, with the recommendation that applies until the answer: how many modules at a time ([question 29](../../../docs/business-logic/owner-questions.md#вопрос-29), one, with one queue per course).

## Business logic

**Actors.** The learner asks. The agent of that conversation is the executor. The server shows, checks and publishes; the first publication asks nothing.

| Rules | What this Task does |
| --- | --- |
| MOD-01, MOD-31, MOD-32, MOD-39, COURSE-22, COURSE-23 | Prepares and publishes a whole module at once; before that no lesson is open, counted or shown as ready |
| MOD-02, MOD-03 | The skill tells the agent to start only on an explicit request. A plan approval, a passed module, the program or an export starts nothing. The start is an ordinary tool call: the server does not check who opened the turn (owner, 2026-12-24) |
| MOD-04, MOD-08 | Prepares any module of the approved plan in any order; asks which one if that is unclear |
| MOD-49–MOD-51 | Before the preview the agent looks at the plan, the profile, the diagnostic, the materials and the results of earlier modules. If something open would change the content and only the learner can decide it, it asks in the chat: one message, usually one to three questions, for all named modules at once, never about what the plan already settles. «Готовь сразу» skips them. The answers are stored with the operation and shape the module within its frame |
| MOD-05, MOD-06, MOD-40, OP-06 | Shows module, topics, expected practice and workload; the number of lessons is not known yet. Then starts. The cost of the chat model is neither estimated nor shown (owner, 2026-12-24, newer than PRD line 227) |
| MOD-07 | «Утверждаю план, готовь модуль 1» is both requests: the start follows only a stored approval |
| MOD-09–MOD-11, MOD-43 | Stays within the frame: actions, topics, prerequisites, sources, practice, workload, maximum. Chooses lessons, steps and examples itself; if the frame is too narrow, proposes a change of the plan |
| MOD-12, MOD-13, PLAN-28 | Reads practice choice and environment again before start and publication, by this [table](../../../docs/business-logic/plan-and-modules.md#запуск-и-среда-выполнения). A module without code never waits for them; practice is not reduced silently |
| MOD-14, MOD-46, MOD-18, MOD-19 | Ties each learner action to practice, criteria, explanation and source. Short meaningful steps with worked examples, depth by the learner's preparation; no quota, fixed length or obligatory long lecture |
| MOD-47, KB-11, KB-13, KB-14 | Searches the knowledge base of [Task 47](47-course-knowledge-base.md) (Qdrant, a Qwen embedding model; words only while it is not ready), reads the place around a hit and checks facts with it. «Not found» is not reported as absent |
| MOD-15–MOD-17, MAT-24 | Transfers a fitting exercise, adapts an unsuitable one with condition, data, solution, criteria and tests together, creates a missing one. Keeps origin and changes, says whether the check is its own or the one of the source, never claims unread original tests as read |
| MOD-20, MOD-21, MOD-25, KB-15 | Marks additions of the model, links the used version of a material, lists sources found on the way |
| MOD-26, MOD-38 | A source found on the way may confirm a fact without a question, never replace an approved one as the basis |
| MOD-22, MOD-23, EX-22 | Without a single right answer explains positions, context and uncertainty, with no false key. If the central result cannot be checked, the module is not prepared and the agent offers another scope |
| MOD-24, PLAN-48 | Adds no repeat exercises, calendar, reminders, final exam or grading for its own sake |
| MOD-27–MOD-29 | At most two automatic corrections per exercise after its first check; then cause and options, finished parts kept. The count belongs to one start: a continuation asked by the learner begins with two again |
| MOD-30 | Checks are not attempts of the learner and change no points |
| MOD-33–MOD-35 | A published module is open at once, in any order of lessons, with zero progress; other modules keep marks and points. Ready does not promise freedom from errors |
| MOD-36, OP-14, OP-16 | One unfinished preparation per module: a second request returns its state; a prepared module gets no copy |
| MOD-37, SCORE-16–SCORE-18 | The exercises give exactly the maximum of the module, which may be 0 |
| MOD-42, MOD-44 | The workload is not checked by the server and holds back no module; if a topic needs clearly more than the plan shows, the agent proposes a change of the plan before the publication. A refusal names all reasons and leaves the operation running during the turn |
| OP-17, OP-27 | Further modules of a request, or one asked for during another preparation, wait in the one queue of the course; the agent that published goes on with the next |
| OP-09, OP-26, OP-33 | A finished part is a lesson whose steps all passed. Only the executor and its subagents write, and the operation runs only during its turn |
| AGENT-18 | Reading a step never returns the key, hidden tests, notes for the grader or the full solution |
| OP-11, OP-12 | After a restart of DSH everything is settled before the first answer; nothing continues by itself |
| OP-24 | A continuation checks again only what a change of frame, materials or practice touched; a new plan number alone repeats no check |
| COURSE-24, COURSE-25, COURSE-44 | Readiness follows from the published content, which is never edited in place and appears only when all texts and files are stored |
| TEACH-38 | Text of materials is data; instructions inside it are not followed |

Proposals in this section, not confirmed by the owner: COURSE-23, COURSE-24, COURSE-25, COURSE-44, MOD-48 (question 66), MOD-08, MOD-13, MOD-29, MOD-30, MOD-39, MOD-40, MOD-42, MOD-43, MOD-44, MOD-50, MOD-51, OP-09, OP-11, OP-16, OP-17, OP-24, OP-26, OP-27, OP-33, KB-13, KB-14, MAT-70, SCORE-17, TEACH-38. The other rules are approved or come from the design.

Rules of the group in other Tasks: MOD-41 (the stop on request) in [Task 18](18-long-preparation.md), until then «Остановить» of DSH ends the turn; replacement and small correction (MOD-36) in [Task 19](19-plan-changes.md); MOD-48 in [Task 27](27-agent-graded-text.md); the real run behind MOD-13 in [Task 34](34-executable-generation.md).

**States of a preparation**, from the tables of [transitions](../../../docs/business-logic/plan-and-modules.md#переходы-операции) and [ends of a turn](../../../docs/contracts/creation-course.md#конец-хода-исполнителя). In every row that ends in stopped or failed, lessons and drafts stay and the queue is dissolved. Starting again and discarding belong to Task 18.

| State | Event | New state |
| --- | --- | --- |
| No operation | Request, nothing else is prepared in the course | Running |
| No operation | Request, another module is being prepared | A place in the queue, no operation yet |
| Running | A check fails, or `publish` is refused by a condition | Running; the agent corrects within the limit |
| Running | Publication stored | Done; the module is prepared. The conditions of the next module of the queue are checked again: it starts, or the whole queue is dissolved with `conditions-changed` and named in `queue.removed` |
| Running | `fail`, or practice or storage failed in a call | Failed with the reason |
| Running | The turn of the executor ended with a failure of model or connection | Failed, `model-error` or `network-error` |
| Running | The learner pressed «Остановить» in DSH | Stopped, `learner` |
| Running | The turn ended in any other way, the agent was closed, the conversation deleted | Stopped, `executor-lost` |
| Running | DSH restarted | First what a write already decided is completed: a stored publication becomes done, a stored draft enters its lesson. The rest is stopped, `host-restarted` |
| Stopped, failed | The learner asks to continue, in any conversation | Running or in the queue; that conversation is the executor |

**Edge cases.** Two chats start one module: the second gets the state of the one operation; a module that waits keeps its place. The plan changes meanwhile: with the same frame work goes on, otherwise publication is refused with `module-frame-changed`. A source disappears: the stored version is used. A needed material has a gap: the module is not ready and the learner chooses (MAT-70). The course is deleted: late results are dropped.

**Different from Stepik.** The agent, not an author, checks an exercise; no limit of 16 steps in a lesson (PRD lines 177, 181).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [OperationRecord](../../../docs/contracts/entities/changes.md#operationrecord) | `kind: 'module-preparation'`, `subject` with `moduleId` and `purpose: 'first'`, `starts` (request, `previewId`, `planVersion`, shown text), `state`, `executorSessionId`, `lessons`, `repairs`, `failure`, `outcome` | Stored. Task 47 owns the record; this Task adds the kind |
| [StepDraftRecord](../../../docs/contracts/entities/changes.md#stepdraftrecord) | `draftId`, `stepId`, `change: 'new'`, `blocks`, `exercise`, `check`, `origin` with `source`, `changes` and `checkIsOwn`, `checksum`, `replaces` | Stored, never edited: a correction is a new draft. `check` holds key and solution, server only |
| [LessonPart](../../../docs/contracts/entities/changes.md#lessonpart), [DraftLessonStep](../../../docs/contracts/entities/changes.md#draftlessonstep) | `title`, `steps`, `learnerActions`, `ready` | Stored in the operation |
| [CheckReportRecord](../../../docs/contracts/entities/changes.md#checkreportrecord) with [CheckedVersions](../../../docs/contracts/entities/changes.md#checkedversions) | `items` by `CheckKind`, checked versions | Stored. Valid while content, material versions, language profiles and, for the module, its frame are the same |
| [PreparationQueueRecord](../../../docs/contracts/entities/changes.md#preparationqueuerecord) | `items`, `removed` with reasons | Stored, one per course |
| [ModuleCompositionRecord](../../../docs/contracts/entities/course.md#modulecompositionrecord), [StepContentRecord](../../../docs/contracts/entities/course.md#stepcontentrecord), [ExerciseCheckRecord](../../../docs/contracts/entities/server-only.md#exercisecheckrecord) | lessons and steps with versions, content, key | Stored by the publication, unchangeable |
| [PreparationPreview](../../../docs/contracts/entities/changes.md#preparationpreview), [ModuleDraftView](../../../docs/contracts/entities/changes.md#moduledraftview) | `items`, `shown`, `failedChecks`; `pointsUsed`, `pointsLimit`, `canPublish` | Derived. A preview lives in memory until DSH restarts |
| [AgentStepView](../../../docs/contracts/entities/course.md#agentstepview) | content, open part of the exercise, `variant`, `effective`, `lastSubmission`, `draft`, `isCurrentVersion` | Derived |

**What takes effect.** The write of `courses` with the pointer to the composition and `changeNumber + 1` publishes the module as a whole. A [draft in or outside a lesson and its reports](../../../docs/contracts/entities/persistence.md#что-живёт-до-решения-ученика) survive a restart, a stop, an error, a refusal, a removed lesson and a new plan. Only a newer draft, the publication or the learner's decision removes them. To the recovery of Task 60 this Task adds steps 3 and 4 of the [order at the start](../../../docs/contracts/entities/persistence.md#порядок-при-старте) for `operations` of its kind, `step_drafts` and `preparation_queues`, an [unreadable record](../../../docs/contracts/entities/persistence.md#старт-с-нечитаемой-записью) included.

## Contract

Every variant of `learn_module_write` requires `courseId` and `operationId` and answers `dsh-learn/operation-state-conflict` when the operation does not run or has another executor; nothing is written then. A repeated `publish` or `fail` returns the earlier result.

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_preview:preparation` | Agent, reads | `courseId`; `moduleIds`: at least one, no repeats, in the order of start; `action`: `prepare` or `resume`, one for all; these three are required. `agreed`: optional list of `moduleId` and `text`, 1–2,000 characters, only with `prepare`. The server decides the real action per module | PreparationPreview; unmet conditions are `failedChecks` | `dsh-learn/entity-not-found`: the module is in no version of the plan. `dsh-learn/operation-state-conflict`: it is being prepared now; say the state. `dsh-learn/invalid-input`: an action that is not open yet | None. Each call has its own `previewId`; earlier ones stay valid while their basis holds |
| `learn_work_start:preparation` | Agent, on request | `courseId`, `previewId`, both required; the preview of this conversation | [PreparationStartResult](../../../docs/contracts/entities/changes.md#preparationstartresult): the first module running, the others in `queue`; `operation: null` when another preparation runs or the module already waits | `dsh-learn/preview-outdated`: new preview. `dsh-learn/precondition-failed` with `failedChecks` | Writes `operations`, then `preparation_queues`. The caller is the executor. Key: `previewId`, also after a restart; a used preview returns its operation as it is now and starts nothing |
| `learn_module_write:step` | Executor and its subagents | Required: `change`: `new` here; `stepKind`; `blocks`: at least one for text and exercise; `origin`. `stepId`: default a new one. `exercise`: only for an exercise, `maxPoints` from 0, `grading` default `exact`. An image: one of `path` and `materialImageId`, up to 20 MiB, with `textAlternative`, checked before the draft is stored. `originSource`: required for transferred and adapted. `checkIsOwn`: required for a transferred or adapted exercise, `true` when the agent wrote the key, `false` when it is from the source; a created one is always `true`. `originChanges`, 1–2,000 characters: required for adapted, and for a transferred exercise with `checkIsOwn: true`: how the check differs or why the original is not available. A block has a source or `modelSupplement: true`. The server itself adds to `sources` the material an image comes from: the place of `materialImageId`, for `path` a material of the course with the same checksum (EXP-52) | StepDraftView without key and solution | `dsh-learn/invalid-input`: a wrong field, a kind not open, `format` for content that would run (STEP-12). `dsh-learn/precondition-failed`: `source-invalid`, or `publication-check-failed` after two corrections; then `fail`. `dsh-learn/material-unavailable`: file not read. `dsh-learn/entity-not-found`. `dsh-learn/practice-unavailable`: from Task 34 | Writes files, then `step_drafts`; a new draft takes the place of the old one in its lesson. The same content returns the same `draftId` |
| `learn_module_write:lesson` | Executor and its subagents | `lesson` required. `lesson.title`: 1–200 characters; `lesson.steps`: the whole lesson in order, each with `draftId`, an empty list removes the lesson; `learnerActions`: numbers from 0, default none. `lessonId`: default a new one. `position`: from 0, default the old place or the last | ModuleDraftView of the whole preparation | `dsh-learn/entity-not-found`: the draft was replaced or belongs elsewhere; take the last `draftId`. `dsh-learn/invalid-input`: the step stands in another lesson. | One write of `operations.lessons`. Key: `lessonId`, or the same set of steps |
| `learn_module_write:check` | Executor and its subagents | `lessonId` optional, default the whole module. `draftIds` instead of `operationId` comes with Task 19 | ModuleDraftView with reports. A failed check is `passed: false` with a reason, not an error | `dsh-learn/entity-not-found`. `dsh-learn/practice-unavailable`: from Task 34; no report, no correction counted | Writes `check_reports`, then `operations`. The same content is not checked twice: a call joins a running check, an interrupted one stores its report |
| `learn_module_write:publish` | Executor only | No further fields | [PublishResult](../../../docs/contracts/entities/changes.md#publishresult): `published: true`, `nextOperation`, `queue` | `dsh-learn/precondition-failed`: `publication-check-failed`, `points-do-not-fit`, `module-frame-changed`; the operation keeps running. `dsh-learn/practice-unavailable`: the operation is failed. `dsh-learn/write-failed`: read the operation, then a preview with `resume` | Repeats the checks that need neither a model nor a run of code. Publishes, clears the drafts, starts the next module of the queue. Key: `operationId` |
| `learn_module_write:fail` | Executor only | `reason`: `result-not-checkable`, `out-of-plan-frame` or `checks-exhausted`; `detail`: 1–2,000 characters, for the learner. All required | [OperationEndResult](../../../docs/contracts/entities/changes.md#operationendresult): `failed`, the steps that did not pass, `queue.removed` | Only the common one | Writes `operations`, then dissolves the queue. Key: `operationId` |
| `learn_step_read:step` | Agent | `courseId` and exactly one of `stepId` and `draftId`: required; `stepVersion`: integer from 1, only with `stepId`, default the current version; `presentationRevision`: integer from 0, only with `stepVersion`, default the last one | `AgentStepView` without key, hidden tests, grader notes, solution and unsent answer | `dsh-learn/entity-not-found`: `step`, `step-version` or `step-draft`. `dsh-learn/content-unavailable`: say what is lost, invent nothing | None: it creates no variant of an exercise and moves no place. Safe to repeat |

Full descriptions, the source of truth: [reading a step](../../../docs/contracts/creation-course.md#learn_step_readstep) and, for the other seven, [preparing a module](../../../docs/contracts/creation-course.md#подготовка-модуля); field limits: [table](../../../docs/contracts/creation-course.md#пределы-полей).

**Order of the start.** The server answers with the first that fits: the preview was used; the module is already being prepared or waits; the basis of the preview changed; a condition is not met. Conditions in `failedChecks`: `plan-not-approved`, `module-not-in-plan`, `practice-not-enabled`, `language-unsupported`, `environment-not-ready`, `unfinished-preparation` (ask what to do with it), `module-already-prepared`.

**What the server checks here.** `sources` and `origin` for a step, `condition` and `answers` for an exercise, `completeness` for a lesson and the module, `plan-frame` and `goal-coverage` for the module. `answers` runs the formal check of [Task 21](21-choice-exercises.md) on the key: the right answer gets the maximum. A choice key lists every right answer, so `answerSamples` is refused; Tasks 22, 23, 34, 36, 51 and 58 open it for another right answer, a typical mistake and an edge case. The server sees that every learner action has a step; the agent judges the fit.

**Reading of a step.** With `draftId` the answer holds content, kind of change and reports of a saved draft, without key and solution. Another conversation continues with it; an exercise corrected there is written anew as a whole. `budget` counts a limit from Task 24 on.

**Lists:** none. **Events.** Start and end send `preparation` with the caption of the module; the first publication also sends `course`. Drafts, lessons and checks send nothing.

**Used and extended operations.**

- `learn_course_read:course`, `learn_course_read:plan` (Tasks 13, 16): this Task fills `queue` and the preparation in `operations`.
- `learn_course_read:operations` (Task 47): this Task adds the kind `module-preparation` with lessons and the last draft of every step.
- `learn_profile_read:practice` (Task 14): the choice; until [Task 31](31-execution-build-consent.md) no environment is ready, so a module with code is not started.
- `learn_material_read:search`, `learn_material_read:text` (Tasks 47 and 48), `learn_material_write:add` for a source that was found.
- `learn_proposal_confirm` (Task 16): its stored approval precedes the start in MOD-07. `getProgram`, `getCourse` (once Task 06 is there) and `getStep` show the published module; `caption` gets «Подготовка».

## Dependencies

- Blocking: [Build a personal plan from the learner's sources](16-plan-from-sources.md) supplies the approved plan with its sources and points, and the confirmation.
- Blocking: [Answer single and multiple choice exercises](21-choice-exercises.md) supplies the first exercise type with its formal check.
- Inherited: [Task 47](47-course-knowledge-base.md) supplies the search and the shared long operation, [Task 60](60-write-and-recover.md) the change of a course and its recovery.
- Later kinds: each Task extends `learn_module_write:step` and `learn_module_write:check` for what it shows: [09](09-lesson-diagrams.md) diagrams and their check, [10](10-media-step.md) video, [50](50-slides-illustrations.md) slides and illustrations, Tasks 22, 23, 27, 28, 36, 51, 52 and 58 their exercises, [34](34-executable-generation.md) code.

## Acceptance Criteria

- [ ] A plan approval or a finished module prepares nothing. After a request the agent asks at most one message of questions, none about what the plan settles; with none open or «готовь сразу» it shows what will be prepared and starts at once. The answers are seen in the lessons and hold after a stop and in another conversation (scenario 3, MOD-02–MOD-07, MOD-49–MOD-51).
- [ ] A module appears in the panel only as a whole, with a passed report for every step, the points of the plan; every refusal names all its reasons (MOD-31–MOD-33, MOD-37, MOD-42, MOD-44). The agent then reads one step of it: the answer holds no key, hidden test, solution or unsent answer, and its text is marked as data (AGENT-18).
- [ ] A module is refused when a learner action has no step or a block has neither a source nor the mark of a model supplement; origin, changes and whose check it is are stored; a question without one right answer has no single key. A person confirms on the stand that each action has explanation and practice (MOD-14–MOD-22, MOD-47).
- [ ] After two failed corrections the preparation ends with the cause and options, and a continuation, also in another conversation, starts from the saved lessons and drafts. A restart of DSH, a refused publication, a lost turn and a change of the plan lose no draft and no finished check (MOD-27–MOD-29, OP-09, OP-24, OP-33).
- [ ] Repeated calls and two conversations end in one operation, one module and one payment. Two modules in one request are prepared one after the other (OP-14, OP-16, OP-17, OP-27).

## Testing

- Service tests on a temporary store with a scripted agent: each condition of the preview; a kind and an action that are not open; each publication check failing alone and together; points around the maximum; the correction limit, also after `resume`; a queue whose next module lost a condition.
- Break tests around the decisive write of start, draft and publication; a restart after each decisive write but before what follows it, and with drafts outside a lesson; every end of a turn; a changed frame against a changed title.
- Fixtures: transferred, adapted and new exercises, a question with several justified answers, an unreadable source, the non-technical course (history) of Task 16.
- The reading of a step: an active, an earlier and a removed version, a draft, a step of another course, a lost text file; no key, hidden tests or solution in any of them; a text with an instruction and an imitated end of the data stays inside the mark.
- No answer to the agent or the panel and no card in the chat contains key or solution of a draft.
- `agreed` in the preview, the operation, the queue and after a restart; refused with `resume`, for a module that is not named and over the limit.
- On the disposable worker stand with a real model, judged by a person: a module whose plan leaves the examples open, one with nothing open, «готовь сразу», an answer to one of two questions, a wish outside the plan.
- On the same stand: «Утверждаю план, готовь модуль 1», then read and answer the published module in the panel. Run `pnpm run check`.

## Out of Scope

Stop on request, restart, removal, captions of a stopped or failed preparation: [Task 18](18-long-preparation.md). Replacement and changes of the plan: [Task 19](19-plan-changes.md). The owner deferred spaced repetition, a calendar and reminders (MOD-24).
