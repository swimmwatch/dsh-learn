# 18: Follow long preparation and its errors

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 17

**Issue:** #32

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §7.4 (lines 221–232); [long operations](../../../docs/business-logic/plan-and-modules.md#долгие-операции): OP, with the [transitions](../../../docs/business-logic/plan-and-modules.md#переходы-операции); [queue](../../../docs/business-logic/plan-and-modules.md#очередь-подготовки) and [captions](../../../docs/business-logic/plan-and-modules.md#готовность-и-подпись-модуля) of a module, MOD-41, MOD-44; contracts [`learn_stop:queued-module`](../../../docs/contracts/creation-course.md#learn_stopqueued-module), [`learn_work_start:restart-preparation`](../../../docs/contracts/creation-course.md#learn_work_startrestart-preparation), [`learn_discard:preparation`](../../../docs/contracts/creation-course.md#learn_discardpreparation), [confirmations](../../../docs/contracts/conventions.md#подтверждения), [start of the plugin](../../../docs/contracts/entities/persistence.md#порядок-при-старте); [screens](../screens.md#requirements-with-an-interface-and-no-screen)

**Designs:** C-13: the cards of a module in preparation and of a failed preparation; there is no full screen.

**Owns:** PRD §7.4; rules OP; operations `learn_stop:queued-module`, `learn_discard:preparation`, `learn_work_start:restart-preparation`

**Shares:** rules MOD, AGENT

**Tickets:** about 3.

## Context

[Task 17](17-prepare-module.md) prepares a module while the turn of its conversation lasts, keeps every draft, and stops the operation when the turn ends or DSH restarts. The learner cannot yet stop it by a request, take a module out of the queue, start again or drop the unfinished work, and the panel does not tell a stopped preparation from one that nobody asked for. PRD §7.4 asks for an honest state after a restart, without an invented percentage and without an open conversation.

## Goal

At any time and from any conversation of the course the learner knows what happens to a module, stops it, continues it, starts it again or drops it. Nothing already prepared is lost without the learner's own decision.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- The four states of a preparation with reason, finished lessons, known cost and possible actions, told in the chat; the caption of the module in the program of the panel.
- The learner's stop, the removal of a module from the queue, the start from the beginning and the removal of unfinished work.
- Telling the learner what the server did by itself: a failure of model, network, disk or environment, a restart of DSH, a disabled plugin, a lost executor, a dissolved queue. Task 17 records these ends, except the disabled plugin, which this Task adds; this Task explains all of them and offers the next step.
- This Task owns the preparation of modules. The shared operation record, its reading and its stop come from [Task 47](47-course-knowledge-base.md); Tasks [49](49-local-documents.md), [38](38-books-large-files.md) and [55](55-cloud-processing.md) own the processing of materials.
- The panel shows the state and has no button for it (OP-21). Sheet C-13 has the cards «Модуль подготавливается · ещё не готов» and «Модуль не готов · ошибка подготовки»; its button «Повторить подготовку» is not built. There is no board of the whole program with these states: take the cards of C-13 and the row of NAV-PROGRAM.
- Open questions, with the recommendation that applies until the answer: where the panel shows the state ([question 39](../../../docs/business-logic/owner-questions.md#вопрос-39), as a caption of the module in the program, without buttons); one module at a time ([question 29](../../../docs/business-logic/owner-questions.md#вопрос-29), one, with one queue per course).

## Business logic

**Actors.** The learner asks in the chat and answers the DSH question about losses. The agent reads the state and calls the operations. The server changes states, also when no agent is alive. The panel only shows.

| Rules | What this Task does |
| --- | --- |
| OP-02, OP-03, OP-15 | The learner studies prepared modules while another one is prepared, stopped or failed; no conversation has to stay open for that |
| OP-04, OP-05, OP-06, OP-07 | Tells «В работе», «Остановлено», «Ошибка» and «Готово» apart, with the known cost and the possible action. An unknown cost is called unknown, not zero. There is no percentage; «подготовлено 2 из 4 уроков» only when the number is known |
| OP-08, OP-31, MOD-41 | Stops at any moment on a request, without a question, because nothing is deleted. The learner can return to it |
| OP-09, OP-26 | Keeps all finished lessons and all stored drafts, also those outside a lesson, after a stop, an error and a restart. They go only when the learner starts again, drops the preparation or removes the module from the plan |
| OP-10 | Says that a stop does not return the money spent. A request already sent may end; its result publishes nothing |
| OP-11, OP-12 | After a restart the learner hears «Остановлено» with «DSH перезапущен», never «В работе». The agent offers to continue; nothing continues by itself |
| OP-13, OP-30 | On an error names cause and unfinished part. A request to continue or repeat is enough; the rest and the estimate are shown first, and only the rest is done |
| OP-14, OP-16 | A stop, a continuation and a repeat never make a second module or a second open operation |
| OP-21 | Stop, continue and repeat exist only in the chat |
| OP-22 | Tells the state in any conversation with access to the course |
| OP-23, OP-29 | Starting again and dropping ask with buttons and name what is lost. The operation is closed with a reason; a closed one cannot continue. After dropping the module is «Не подготовлен», without a trace of the interruption |
| OP-24 | Before a continuation compares the frame of the module, the materials and the practice choice. Only the parts that changed are prepared or checked again; a new plan number alone costs nothing |
| OP-27, OP-28 | One queue per course. A stop, an error, a restart or an unmet condition dissolves it; the agent names the modules that did not start and the reason. A removed module shifts the others |
| OP-32 | A stop and a publication at the same time: the one stored first counts, the other is refused |
| OP-33, OP-34 | Another conversation takes the preparation over: stop it if it runs, continue there; the earlier conversation cannot write any more |
| MOD-44 | No operation stays «В работе» without somebody who can end it |
| AGENT-23–AGENT-29, AGENT-30 | The action itself asks the DSH question and gets the answer; words in the chat do not count. A refusal changes nothing |

Proposals in this section, not confirmed by the owner: MOD-44, OP-09, OP-10, OP-11, OP-16, OP-17, OP-20, OP-22, OP-23, OP-24, OP-25, OP-26, OP-27, OP-28, OP-29, OP-31, OP-32, OP-33, OP-34, AGENT-30. The other rules are approved or come from the design.

Rules of the group in other Tasks: OP-01 and OP-25 (what processing and preparation have in common) are kept by the shared record of [Task 47](47-course-knowledge-base.md); OP-17 (several modules in one request) and the start of the next module in [Task 17](17-prepare-module.md); OP-18, OP-20 and the shown volume of OP-19 in [Task 49](49-local-documents.md); the paid request with an unknown outcome of OP-19 in [Task 55](55-cloud-processing.md); the closing by a module removed from the plan and the stop by a changed frame in [Task 19](19-plan-changes.md).

**States and transitions.** The full table is in the [business logic](../../../docs/business-logic/plan-and-modules.md#переходы-операции). Task 17 starts, publishes, ends with an error, and settles the end of a turn and a restart; this Task adds:

| State | Event | New state | Queue |
| --- | --- | --- | --- |
| Running | The learner asks to stop | Stopped, `learner` | Dissolved |
| Running | The plugin is disabled | Stopped, `plugin-disabled` | Dissolved |
| Stopped, failed | «Начать заново» confirmed | Closed, `restarted`; a new operation runs or waits | A place, if another module is prepared |
| Stopped, failed | Removal confirmed | Closed, `discarded` | Its own place goes |
| Stopped, failed | The question is refused, skipped or closed | The same | The same |
| Waiting | The learner asks to take the module out | No place; an earlier stopped operation stays | The others move up |
| Waiting | Its turn comes, but a condition of the start is no longer met (from Task 17) | No place, `conditions-changed`; the agent names the reason | Dissolved |
| Stopped, failed, closed | A late result or a publication | The same, the result is dropped | The same |

**Caption of the module.** Derived from the published content and the last operation that is not closed.

| Situation | Caption |
| --- | --- |
| No operation, a closed one, or waiting in the queue | «Не подготовлен» |
| Running | «Подготовка» |
| Stopped | «Подготовка остановлена» |
| Failed | «Ошибка подготовки» |
| Prepared, also while a replacement is prepared or waits | None: lessons, steps and points are shown |

**Edge cases.** The stop comes from another conversation than the executor: allowed. The queue reached the module just before its removal: refused, the agent offers the stop. The learner starts again while the module got another state during the question: nothing changes, a new preview. A crash after the closing and before the new operation: the module is not prepared and the learner asks again. The conversation of the executor is deleted: the course and the operation stay. The learner says only «готовь модуль 1» while a stopped preparation exists: the agent asks whether to continue, start again or drop it.

**Different from Stepik.** Stepik has no preparation by an agent; there is no behavior to follow. The state is worked from the chat, not from the panel, because the PRD puts course management there (PRD line 248).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [OperationRecord](../../../docs/contracts/entities/changes.md#operationrecord) | `state`, `stopReason`, `failure`, `closure`, `executorSessionId`, `lessons`, `repairs`, `actualCost`, `starts` | Stored. `closure` is a mark with a reason, not a fifth state. A new start from the beginning is a new record with corrections counted from zero |
| [PreparationQueueRecord](../../../docs/contracts/entities/changes.md#preparationqueuerecord) | `items`, `removed` with [reason](../../../docs/contracts/entities/common.md#queueremovalreason) | Stored. `removed` holds the last removal until a module is queued again |
| [ConfirmationRecord](../../../docs/contracts/entities/changes.md#confirmationrecord) | the shown losses, the answer | Stored for an answer of the learner; it changes nothing by itself |
| [StepDraftRecord](../../../docs/contracts/entities/changes.md#stepdraftrecord), [CheckReportRecord](../../../docs/contracts/entities/changes.md#checkreportrecord) | drafts and paid checks | Stored by Task 17. This Task removes them only after the operation is closed |
| [OperationView](../../../docs/contracts/entities/changes.md#operationview) | `partCounts`, `parts`, `executor`, `allowedActions` | Derived. `allowedActions`: `stop` while running; `resume`, `restart`, `discard` when stopped or failed; none when done or closed |
| [ModuleView](../../../docs/contracts/entities/course.md#moduleview) | `caption` of the type [ModuleCaption](../../../docs/contracts/entities/common.md#modulecaption) | Derived |

**What takes effect.** The write of `operations` decides about a stop and a closing; the queue and the removal of drafts follow. The change number of the course does not grow: the active content is the same.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_stop:queued-module` | Agent, any conversation | `courseId`; `moduleId`: a module of the active plan. Both required | [QueueView](../../../docs/contracts/entities/changes.md#queueview): the module in `removed` with `learner`, the others moved up | `dsh-learn/operation-state-conflict`: its preparation already runs; offer the stop. `dsh-learn/entity-not-found`: no such module; take one from the queue | One write of `preparation_queues`. No question, no event. A module that does not wait: the queue as it is |
| `learn_work_start:restart-preparation` | Agent, in a turn of the owner; asks the learner | `courseId`, `previewId`, both required: a preview of this conversation with exactly one module and the action `restart` | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome). `applied`: the new operation, or `null` with a place in `queue`. `declined`, `no-answer`: all as before. `consequences-changed`: new preview. `already-applied`: the operation this preview started | Before the question: `dsh-learn/invalid-input`: another action or several modules. `dsh-learn/human-request-required`, `dsh-learn/preview-outdated`, `dsh-learn/precondition-failed`: as for a start. `dsh-learn/operation-state-conflict`: still running, stop first. `dsh-learn/confirmation-unavailable` with `reason` | Writes `confirmations`, closes the old operation, writes the new one or the queue, then removes the drafts. Money spent is not returned. Key: `previewId` |
| `learn_discard:preparation` | Agent, any conversation; asks the learner | `courseId`; `operationId`: a stopped or failed preparation. Both required. From Task 19 also a built replacement | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome). `applied`: the operation closed with `discarded`. `declined`, `no-answer`: nothing is lost. `consequences-changed`: it was continued meanwhile | `dsh-learn/operation-state-conflict`: running, published, restarted or of another kind. `dsh-learn/confirmation-unavailable` with `reason` | Writes `confirmations`, closes the operation, frees its place in the queue, then removes drafts and files. A repeat returns `already-applied` without a question |

Full descriptions, the source of truth: [`learn_stop:queued-module`](../../../docs/contracts/creation-course.md#learn_stopqueued-module), [`learn_work_start:restart-preparation`](../../../docs/contracts/creation-course.md#learn_work_startrestart-preparation), [`learn_discard:preparation`](../../../docs/contracts/creation-course.md#learn_discardpreparation).

**Questions.** Start again: names the lessons that will be lost, the scope and the estimate of the new preparation; choices «Начать заново» and «Оставить как есть». Drop: names the lessons that will be lost and that the cost is not returned; choices «Убрать» and «Оставить». The server writes both texts from stored data. An own text, a skipped or a closed question is no consent.

**Lists.** None of its own. The operations of a course are listed by `learn_course_read:operations`: unfinished ones first, then newest first.

**Events.** `preparation` with the new caption after a stop, an error, a restart from the beginning and a removal; nothing for the queue, because a waiting module keeps its caption. After a restart of DSH the new `epoch` of the stream makes the panel read everything again.

**Used and extended operations.**

- `learn_stop:operation` (Task 47): this Task adds the preparation of a module. It answers with the operation and `queue.removed`, clears the executor and is refused after a publication.
- `learn_course_read:operations` (Task 47): state, reasons, cost, lessons and drafts by which another conversation continues; also the outcome of a lost start.
- `learn_preview:preparation` (Task 17): this Task opens the action `restart`, which names in `unfinished` what is lost; `resume` names the rest. `learn_work_start:preparation` refuses such a preview with `dsh-learn/invalid-input`: only the operation of this Task starts it.
- `learn_module_write:fail` (Task 17): the queue it dissolves is named to the learner.
- `getProgram` (Task 07), and `getCourse` if Task 06 is there, with `watchChanges` (Task 05): this Task fills `caption` with the stopped and the failed state, in the program and in the topics of «О курсе»; otherwise Task 06 shows them by the same function.
- Starts of processing, export and installation keep their own rules; `learn_work_start:processing`, `learn_work_start:export` and `learn_work_start:install` only share the record.

## Dependencies

- Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) supplies the preparation, its saved drafts, the queue record and the publication.
- Inherited: [Build the course knowledge base and search it](47-course-knowledge-base.md) supplies the shared operation record, its reading and its stop; [Navigate a course's program in any order](07-course-program.md) supplies the row of a module.
- Related, not blocking: [Change the plan and adapt the course](19-plan-changes.md) adds the replacement of a prepared module to the restart and the removal.

## Acceptance Criteria

- [ ] In any conversation of the course the agent names state, reason, finished lessons, known or unknown cost and possible actions; no answer has a percentage or a promised time (OP-04–OP-07, OP-13, OP-22).
- [ ] After a stop, an error, a closed chat and a restart of DSH every saved lesson, draft and paid check is there, nothing runs by itself, and a request continues only the rest, also in another conversation, without a second module (OP-08–OP-16, OP-24, OP-30, OP-33, OP-34).
- [ ] Starting again and dropping happen only after the button that names the losses; a refusal, a skipped question, an own text and a restart during the question change nothing (OP-23, OP-29, AGENT-23–AGENT-29).
- [ ] A stop, an error and a restart dissolve the queue and the agent names the modules that did not start; a module taken out by the learner moves the others up (OP-27, OP-28).
- [ ] The program shows the four captions, and so does «О курсе» if [Task 06](06-course-about.md) is there, without a button and without an invented state; captions wrap and are not cut at 300, 480 and 640 px, density follows the board, one loading indicator per request, at least 3:1 contrast of borders, state and focus, in base Light and Dark and in `dsh-claude-style` Light and Dark; prepared modules stay open meanwhile (OP-03, OP-15, OP-21, NAV-46).

## Testing

- Table-driven tests of every transition above and of `allowedActions`; a late result after a stop, a closing and the deletion of the course.
- Break tests after each write of the restart and the removal; what the agent tells after each end that Task 17 records.
- Races: stop with publication, stop with the start of the next module, removal with a continuation in another chat, two answers to one question.
- Component tests of the captions through `apply(ctx)`, keyboard and focus included.
- On the disposable worker stand: stop, close and reopen the chat, restart DSH, continue in another conversation, start again; one failed check. The check of a live DSH that a turn end, a closed agent and a deleted conversation stop the preparation is on the [list](../../../docs/contracts/README.md#что-проверить-на-работающем-dsh). Run `pnpm run check`.

## Out of Scope

Changes of the plan and the replacement of a prepared module belong to [Change the plan and adapt the course](19-plan-changes.md); processing of materials to [Read documents and scans on this computer](49-local-documents.md) and [Build a course from books and large files](38-books-large-files.md). Buttons for a preparation in the panel are not a product requirement.
