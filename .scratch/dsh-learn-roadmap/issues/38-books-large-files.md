# 38: Build a course from books and large files

**Stage:** Stage 5: books and large materials

**Blocked by:** 16, 49, 67, 74

**Issue:** #60

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §5.1, §13; PRD §11 scenarios 1; [processing rules](../../../docs/business-logic/materials.md#правила-обработки): MAT-45, MAT-46, MAT-108, MAT-109, MAT-113, MAT-114, MAT-154, MAT-155, MAT-158, MAT-173, MAT-169–MAT-171; [unread parts](../../../docs/business-logic/materials.md#непрочитанные-части): MAT-58–MAT-63; [states of processing](../../../docs/business-logic/materials.md#состояния-обработки); [plan and long operations](../../../docs/business-logic/plan-and-modules.md): PLAN-32, PLAN-50, OP-01–OP-06, OP-18–OP-20; contracts [`learn_stop:processing-rest`](../../../docs/contracts/creation-materials.md#learn_stopprocessing-rest) and «Начать с прочитанного» in [`learn_work_start:processing`](../../../docs/contracts/creation-materials.md#learn_work_startprocessing); [order of one part](../../../docs/contracts/entities/materials.md#processingpartrecord); [document ingestion](../../../docs/research/document-ingestion-design.md) OCR-Q1–OCR-Q14

**Designs:** none: this Task has no panel screen.

**Owns:** operations `learn_stop:processing-rest`

**Shares:** PRD §5.1, §13; scenarios 1; rules MAT, OP, KB, MENV, AGENT

**Tickets:** about 3–4.

## Context

[Task 49](49-local-documents.md) reads a document of ordinary size on this computer: it splits it, straightens scans, checks every page, can be stopped and continued. A book of several hundred scanned pages takes hours, and its text becomes a source only when the whole operation ends. Until then the plan waits, and there is no way to end an operation without the rest.

## Goal

A learner builds a personal course from a book or another large file together with links and other materials. The learner can begin with the parts already read while the rest is processed, or end the processing without the rest, and nothing that was not read is used.

## Scope

- **Large files on this computer.** MinerU in the `standard` tier stays the engine, without a replacement (owner, 2026-12-24); recordings follow the same path after [Task 53](53-local-recordings.md). This Task proves the path of Task 49 on a whole book: many parts, a stop, a return, a restart, a failed part, the disk space, and the knowledge base that grows with it.
- **End without the rest** (MAT-114): `learn_stop:processing-rest`.
- **Begin with what is read** (MAT-155): the order of existing operations below, the instruction for the agent's skill, and the plan that does not wait for the rest.
- **Personal plan from several sources** (scenario 1): a book, a link and a ready course feed one plan for a narrow goal. The plan itself belongs to [Task 16](16-plan-from-sources.md); this Task checks it with large sources.
- **Files** are copied by the server from the place that the agent names ([Task 48](48-add-materials.md)); their bytes go neither through a tool call nor through RPC ([technical design](../../dsh-learn/technical-design.md) §4.1).
- **The size limit** (MAT-171) is set by this Task after its tests and written into the contract. Until then the agent shows the volume and the time and asks in the chat before it starts, as for every document (Task 49).
- **What this Task measures and records:** time, memory and disk space for a scanned book of at least 100 pages, and whether parts of at most 20 pages are right for it. Expect hours: 100 scanned pages take about one and a half hours on 8 cores and three on 4, calculated from the [trial](../../../docs/research/mineru-local-processing.md#speed-and-memory). No speed is promised.
- **Not in this Task:** a cloud service, its consent and parts with an unknown outcome ([Task 55](55-cloud-processing.md)). Every recipient here is local and free.

## Business logic

**Actors.** The learner asks to stop, to begin or to end, and decides about the gaps with a button. The agent carries out the steps, names what was read and what was not. The plugin server publishes and keeps the order. No panel screen takes part (MAT-68, OP-21).

| Rules | What this Task does |
| --- | --- |
| MAT-114 | A stopped or failed processing can end without the rest. What was read becomes a source, the ready pages of an unfinished part included; what waited becomes unread, `processing-stopped` |
| MAT-155 | The learner may begin with the parts already read. A new operation reads the rest; it does not hold the plan, closes no shown plan and changes no approved one |
| MAT-58, MAT-59, MAT-62, MAT-63 | Before the plan the unread places are named and decided. For a book one answer covers all of them; a new gap needs a new one |
| MAT-108, MAT-171 | This Task sets the size limit after its tests. Until then the volume and the time are shown, and the agent asks once for the whole set in the chat. Free local processing needs no button; asking is an instruction of the skill, not a check of the server |
| MAT-113, OP-20 | A failed part is recorded and the others go on. The operation ends in «Готово» with a list of unread places |
| MAT-109, MAT-158, OP-19 | When the volume of the local work grows, the agent names the new volume and goes on without a new question. A place that waits in an unfinished operation enters no new start |
| MAT-45, MAT-46 | A book in any language may be processed; for a language without measurements the warning of Task 49 applies. A processor is enough, only the time is longer |
| MAT-154, OP-06 | The expected time comes from the speed of this computer. The agent says that a book takes hours, and may offer to begin with its first parts |
| MAT-04, MAT-05, MAT-22 | The plan follows the content that was read and the learner's goal, not titles and not the order of the book |
| MAT-86, MAT-87, MAT-61 | A lesson refers to the version and to the page, section or time. An unread place is no source |
| OP-01–OP-05, OP-18 | The conversation may be closed; the learner studies ready content meanwhile. States are shown, and an attached file starts nothing |
| KB-04, KB-06, KB-10 | Every published result feeds the same base of [Task 47](47-course-knowledge-base.md); only what changed is indexed again. In a draft, in a course that has a base and in one whose plan was approved without waiting for it this needs no request. After a stop, an error or a restart of the building, and in any other running course, the agent offers it |
| PLAN-32, PLAN-50 | The plan does not wait for the rest of a book, nor for the additions to the base that come from it, once the learner chose to continue without them |

Proposals in this section, not confirmed by the owner: MAT-62, MAT-63, MAT-87, MAT-108, MAT-113, MAT-114, MAT-154, MAT-155, MAT-158, MAT-173, OP-20, KB-04, KB-06, KB-10, PLAN-32, PLAN-50. The other rules are approved.

**Begin with what is read.** There is no operation of its own for it. The order is a proposal of the [contract](../../../docs/contracts/creation-materials.md#learn_work_startprocessing):

1. The learner asks to begin. The agent stops the operation, `learn_stop:operation`.
2. It ends the operation without the rest, `learn_stop:processing-rest`. The result is published and enters the knowledge base.
3. It asks about the gaps, `learn_material_decide:gaps`, for a book by `materialIds`. Only «Продолжить с прочитанным» leaves the plan free; after «Заменить материал» or «Отложить» no plan follows.
4. It shows the remaining places, asks whether to process them and ends its turn; it starts after the answer, `learn_preview:processing` and `learn_work_start:processing`. The ready pages of the interrupted part are already a source; only the page in work is read again.
5. The plan is built from what was read, and can be approved, while the rest is processed. When that ends, the agent names what was read and offers a change of the plan, `learn_plan_propose:change`.

**States.** This Task adds to the tables of Task 49:

| State | Event | New state |
| --- | --- | --- |
| Operation: `stopped`, `failed` | End without the rest | `done`, the rest unread |
| Part: `not-started`, no ready page | End without the rest | `unread`, `processing-stopped` |
| Part: `not-started` with ready pages (MAT-173) | End without the rest | `read` after the page check; the other pages are inner gaps, `processing-stopped` |

**Edge cases.**

- Nothing was read before the end: the result has only gaps, and the material is unread.
- A part that was read stays read, also when it stands between unread ones; the learner sees ranges of pages.
- Two chats: one continues, the other ends without the rest. The first in the queue of the course wins; the other gets `dsh-learn/operation-state-conflict` or the state that was reached.
- DSH stops between the parts and the result: at its start the server finds no waiting part and completes the end by itself.
- Step 4 is forgotten or refused: the rest stays unread and can be started later. Nothing starts by itself.
- The disk is full during a book: the operation fails with the reason, read parts are kept.
- No local part gets the reason `scope-exceeded`: the volume is the parts themselves.

**Different from Stepik.** Stepik imports only test tasks from a file. Here a book is the ground for a plan and exercises, not an import format (PRD line 35).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [ProcessingPartRecord](../../../docs/contracts/entities/materials.md#processingpartrecord) | `state`, `unreadReason: 'processing-stopped'` | Stored |
| [ProcessingResultRecord](../../../docs/contracts/entities/materials.md#processingresultrecord) | A cumulative result after the first operation and one after the second; `includedPartCount` | Stored, unchangeable. The highest number applies |
| [GapDecisionRecord](../../../docs/contracts/entities/materials.md#gapdecisionrecord) | `gaps`, `choice` | Stored by Task 48. It holds for the places, so also while the second operation reads them |
| `missingForPlan` of [`learn_course_read:course`](../../../docs/contracts/creation-course.md) | `reading`, `knowledge-base` | Derived. Neither stands for places that are decided with "continue" |

The end without the rest writes: the parts, the files, `processing_results`, which decides, `materials.firstReadVersion`, `operations` as `done`, then the base ([order](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда)). A stop, a restart and an end lose at most the page that was being read (of a recording, the stretch).

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_stop:processing-rest` | Agent, on the learner's request | `courseId`, `operationId`: a processing of this course that is `stopped` or `failed`. Both required | [OperationView](../../../docs/contracts/entities/changes.md#operationview) in `done`; `outcome` names the published results, `parts` the unread places | `dsh-learn/entity-not-found` with `entity: 'operation'`: read `learn_course_read:operations`. `dsh-learn/operation-state-conflict`: still running, first `learn_stop:operation`; or no processing of materials | Makes waiting parts unread, except those with ready pages, publishes what was read, feeds the base. No question: nothing ready is lost, and the rest can be processed again. A finished operation is returned as it is. No event is sent; the agent lists the new gaps and asks about them |

Full description, the source of truth: [`learn_stop:processing-rest`](../../../docs/contracts/creation-materials.md#learn_stopprocessing-rest).

**Lists and streams:** none.

**Used and extended operations.**

- `learn_preview:processing` and `learn_work_start:processing` (Task 49), `learn_stop:operation` and `learn_course_read:operations` (Task 47): unchanged, checked with hundreds of pages.
- `learn_material_decide:gaps` (Task 48): used with `materialIds`, one answer for all undecided gaps of a book.
- `learn_course_read:course` (Task 13): Tasks 49 and 47 already leave places decided with "continue" out of `reading` and `knowledge-base` in `missingForPlan`; this Task proves it with a book.
- `learn_plan_propose:change` ([Task 19](19-plan-changes.md)): offered after the rest was read; without Task 19 the agent only names what was read.

## Dependencies

- Blocking: [Accept milestone 4: exercises, attempts and points](67-accept-exercises.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Build a personal plan from the learner's sources](16-plan-from-sources.md) supplies the plan and its sources, which large materials feed.
- Blocking: [Read documents and scans on this computer](49-local-documents.md) supplies the processing request, its operation with parts and continuation, the page check and MinerU.
- Inherited: [Decide how books and large materials are processed](04-material-processing-design.md) supplies the formats, limits and data handling; [Build the course knowledge base and search it](47-course-knowledge-base.md) supplies the base that grows with every result and the stop of an operation; [Add course materials in the chat and see what was read](48-add-materials.md) supplies the choice about gaps.
- Independent of [Read audio and video on this computer](53-local-recordings.md), which adds recordings. The operation of this Task treats them like documents.
- Consumed by [Process materials in a cloud service on request](55-cloud-processing.md) and [See unread parts of materials and choose what to do](39-unread-parts.md).

## Acceptance Criteria

- [ ] A scanned book, a link and a ready course give one plan for a narrow goal, and its lessons refer to pages that were read (scenario 1, MAT-04, MAT-61, MAT-87).
- [ ] A stop, a restart and a failed part in the middle of the book lose no read part, and continuing reads only the rest (MAT-113, OP-02, OP-03).
- [ ] After an end without the rest the read pages are a source and in the knowledge base, and the others are named as unread (MAT-114, KB-04, KB-06).
- [ ] After «Продолжить с прочитанным» the plan can be proposed and approved while the rest is still processed. The end of that processing closes no shown plan and changes no approved one, and no page is read twice (MAT-155, MAT-158, PLAN-32, PLAN-50).

## Testing

- Service tests with a fake worker on a temporary store: an end after no, some and all parts, and in the middle of a part; an end while running; a crash between every two writes; two chats; a full disk; a second operation that ends before and after the plan is shown and approved; each of the three answers in step 3; step 4 without a message of the learner after the preview, which is refused.
- With real MinerU on homelab-worker (Linux x64, 8 cores, 16 GB, AVX2 since 2026-12-24), otherwise on the owner's laptop after asking him: a scanned book of at least 100 pages without private content, made by the scripts of Task 49, with a stop, a restart and a begin with the read parts. Plan several hours. Record the time, the memory and the disk space with the processor used.
- On the disposable stand, with a real model: scenario 1, and a begin with the read parts of a book. Check that the agent asks about the gaps before it starts the rest. Run `pnpm run check`.

## Out of Scope

Cloud recipients and unknown outcomes belong to [Process materials in a cloud service on request](55-cloud-processing.md). Showing unread parts of books and recordings and their ways out belong to [See unread parts of materials and choose what to do](39-unread-parts.md), new versions of a source to [Keep prepared modules when a source changes](40-source-versions.md). EPUB and spreadsheets come in a later stage (MAT-169). The faster mode for large scans (MAT-156) is not in the first delivery.
