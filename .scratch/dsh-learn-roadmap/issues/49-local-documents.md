# 49: Read documents and scans on this computer

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 46, 47

**Issue:** #31

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §5.1 (lines 119–124), §7.4 (lines 221–232); [processing rules](../../../docs/business-logic/materials.md#правила-обработки): MAT-25, MAT-31–MAT-37, MAT-45–MAT-50, MAT-106–MAT-109, MAT-113, MAT-115, MAT-139, MAT-140, MAT-144–MAT-148, MAT-152–MAT-160, MAT-166, MAT-169, MAT-171–MAT-174; [local environment](../../../docs/business-logic/materials.md#локальная-среда-обработки): MAT-51–MAT-57; [states of processing](../../../docs/business-logic/materials.md#состояния-обработки); MENV-05, MENV-07, MENV-17, MENV-20, MENV-21, MENV-23–MENV-26; [long operations](../../../docs/business-logic/plan-and-modules.md): OP; contracts [`learn_preview:processing`](../../../docs/contracts/creation-materials.md#learn_previewprocessing), [`learn_work_start:processing`](../../../docs/contracts/creation-materials.md#learn_work_startprocessing), [reading ready text](../../../docs/contracts/creation-materials.md#чтение-готового-текста), [worker](../../../docs/contracts/creation-materials.md#рабочий-процесс-обработки); [order of writes](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда); [trial of MinerU](../../../docs/research/mineru-local-processing.md#quality); [licences and platforms of MinerU](../../../docs/research/document-processing-tools.md) (lines 98–124)

**Designs:** none: this Task has no panel screen.

**Owns:** operations `learn_preview:processing`, `learn_work_start:processing`

**Shares:** PRD §5.1, §7.4; rules MAT, MENV, KB, OP

**Tickets:** about 5–6.

## Context

[Task 48](48-add-materials.md) reads text that is already in a file: the text layer of a PDF, DOCX, PPTX, plain text, a link. A scan, an image, a DOC or PPT file stays unread, and tables and formulas of a PDF lose their structure. The owner chose MinerU for all documents, without a replacement engine, in the `standard` tier by default (2026-12-24).

MinerU cannot be trusted to say what it read. Version 4.5.0 chooses text or recognition once for the whole file: scanned pages inside a PDF with text came back without a Russian letter, and it reported success. Its output has no confidence value. On tilted scans `standard` adds sentences that the source does not have, on very coarse ones it writes fluent text with words that are not on the page. So DSH Learn chooses the way of reading for each page, straightens scanned pages before MinerU and checks every page itself.

## Goal

The learner asks in the chat to process a document of ordinary size, sees the recipient, the volume and the expected time first, and gets its text with pages in the course and in the knowledge base. What MinerU could not read is shown as unread.

## Scope

- **First step: the right to the model file.** The GGUF file of the vision model that MinerU loads for the processor lies in the repository of a third person, without a licence. This Task settles the right to use it, or converts the original model itself (Apache-2.0 by its card), and records the result. Until then DSH Learn neither downloads nor passes on the file, and the part `documents` stays `not-supplied` (MAT-148).
- **MinerU as a part of the environment.** This Task adds the part `documents` to the environment of [Task 46](46-processing-environment.md): the pinned version, the models of the `standard` tier (the small ONNX models and the vision model for llama.cpp), the control job, the measured speed, update and removal. The consent names the size and the needs: from 4 cores and 8 GB of memory, better 16, and 3 GB of disk (MENV-25).
- **How it is installed** (MENV-18, MENV-20, MENV-24). With Docker our own pinned image for the processor, closed as in the [contract](../../../docs/contracts/creation-materials.md#закрытая-среда-процесса); the official one is made for NVIDIA (MAT-146). Without Docker an ordinary program in its own Python environment, with its limits named before consent. On macOS with Intel and Windows on ARM only the container (MENV-26).
- **Processor instructions** (MENV-05, MENV-23). This Task establishes what the pinned builds need and checks it before the consent. The vision model library for Linux contains AVX, FMA and F16C; it was not run without them. Without them the part is not offered, the other parts are, and the reason stands in `missingRequirements`; in a virtual machine its owner may have hidden them, and the agent says so. If the need cannot be known before the download, the consent says that. A program ended for an illegal instruction gives the same reason, and restoring it is not offered.
- **The worker program and its protocol.** This Task builds them; Task 46 supplies the start of a process, the free port, the key and the closed environment.
- **Straightening.** The worker finds the tilt of every scanned page and image between -5 and 5 degrees, gives MinerU a straightened copy and records the angle. Neither the material nor MinerU is changed.
- **Threads and device.** The device is `cpu` for both kinds of small models, never `auto`; this Task chooses the values for an optional graphics card (MAT-46). The worker sets the threads of the small models and of the vision model to the cores that it was given: MinerU has no setting for the second; without it a page takes several times longer on few cores.
- **Page by page.** Each page is stored as soon as it was read (MAT-173). White pages are found before MinerU and not sent: on an empty one the model works for minutes (MAT-172).
- **Unknown words** (MAT-160). The worker counts the words that the dictionary of the page's language does not have. This Task chooses the dictionaries and checks their licences.
- **Formats** (MAT-140): PDF, PNG, JPG, WEBP, GIF, BMP, TIFF, JP2, DOC, DOCX, PPT, PPTX. EPUB and spreadsheets come in a later stage (MAT-169). There is no size limit yet; [Task 38](38-books-large-files.md) sets it after its tests (MAT-171).
- **Samples.** The generator of the test pages, their known text and the recorded answers of MinerU lie in [the experiments](../../experiments/README.md), «MinerU». This Task takes them into the tests and adds what is missing: answers for a tilt of 4.5, 5 and 7 degrees and for pages turned by 90 and 180.
- **What this Task measures and records:** seconds per page and memory on a slow and on a fast processor, the margin of the time limit, the share of pictures that makes a page a scan (with pages of exact text and a large picture, and slides with a full background), and the limits of the tilt, the page check, white pages, unknown words (texts full of terms included) and resolution. The numbers so far are in the [results of the trial](../../../docs/research/mineru-local-processing.md). Until then the proposals of the contract apply.
- **Not in this Task:** ending without the rest and starting with the parts already read ([Task 38](38-books-large-files.md)); a cloud recipient, its consent and parts with an unknown outcome ([Task 55](55-cloud-processing.md)). Until then every recipient is local and free.

## Business logic

**Actors.** The learner asks in the chat and answers whether to start (MAT-106, MAT-171). The agent shows the preview, asks and names gaps. The plugin server splits, sends, checks and publishes; its check decides what was read, not MinerU. There is no panel screen (MAT-68, OP-21).

| Rules | What this Task does |
| --- | --- |
| MAT-139, MAT-140 | MinerU reads every supported format. There is no second engine: what it did not read becomes a gap and goes nowhere else. Pictures and formulas inside Office files may stay unread |
| MAT-152, MAT-156, MAT-157 | Tier `standard` for PDF and images, `flash` for Word and presentations, which MinerU reads in no other way. A result with another tier is not accepted, and a missing model never lowers the tier. The faster mode is not delivered |
| MAT-144 | The whole document is read. The server counts the pages in its own copy, compares, and checks each page. The page that fails is unread, whatever MinerU reported |
| MAT-25, MAT-153, MAT-159 | Text layer or recognition is chosen for each page. A page of which pictures take at least half is a scan, even if another program put text into it. `auto` of MinerU is not used. With the part installed MinerU reads the whole document, also the pages with ready text |
| MAT-160, MAT-166 | Every scan and image is straightened before recognition. Recognised fragments are marked so. Where the tilt is not known, text regions still overlap or too many words are unknown, the page is read but marked «сверить с оригиналом»: the agent neither quotes it nor builds a fact on it without other support |
| MAT-172 | A white page is not sent. It is empty only if the file proves it; otherwise it is unread, «Страница пустая или повреждена» |
| MAT-113, MAT-173, OP-13 | A failed part does not stop the others. A stop, a failure and a restart lose at most one page |
| MAT-174 | Too coarse a scan is named before the start, with the advice to give a better one |
| MAT-31, MAT-32, MAT-106, OP-18 | Attaching a file starts nothing. A request such as «обработай материалы» leads to one preview and one question for the whole set, not for each file |
| MAT-107, MAT-108, MAT-133, MAT-171 | Before every start, continuation and repeat the agent names the recipient of each kind, the materials, the volume, and the provider of the chat model that will see the text. For free local work it then asks once in the chat for the whole set whether to start and ends its turn; the answer is an ordinary message, no button is needed. The server refuses a start before a message of the learner came after the preview. Continuing a set that was agreed needs only the learner's request (OP-30) |
| MAT-33, MAT-34, MAT-154, OP-06 | The preview has the known pages and the expected time from the speed measured on this computer, with the words «это оценка, плохой скан читается дольше». An unmeasured speed is called unknown, not zero |
| MAT-45, MAT-147, MAT-160 | A language that was not tested gets a warning before the start: quality is not promised. Without a dictionary the learner hears that the check by words does not work |
| MAT-35, MAT-109, OP-19 | Only the shown places are processed. More needs a new preview and a new start |
| MAT-37, MENV-19 | A failure of MinerU sends nothing to a cloud service. The agent offers to restore the environment |
| MENV-17 | An update lets the part in work end with the old version, and the waiting parts wait for the new one. A removal lets it end too, then stops the operation; it can be continued after a new installation |
| MAT-46, MAT-51, MAT-54, MAT-146, MENV-07 | Works on the processor; a graphics card is optional. Installed only with consent, runs on demand, stops when idle. Ready only when two control pages, a Russian scan and a page with ready text, passed the page check |
| MAT-55, MAT-56 | A job sees only its own folder. The server checks its result and publishes it |
| MAT-145, MENV-21 | Nothing leaves the computer. The telemetry of MinerU and, apart from it, that of ONNX Runtime (`ORT_DISABLE_TELEMETRY=1`, on by default) are off before the first start; with one of them on the worker takes no job. The settings and variables of the learner for MinerU do not apply |
| MAT-148 | The code licence (Apache 2.0 with extra terms) and the licence of each set of weights are checked before shipping. Weights without a clear licence are not shipped |
| MAT-42, MAT-44, MAT-119 | A picture without recognised text is a gap on a page that is otherwise read. No model describes pictures here |
| MAT-47, MAT-48, MAT-115 | Each processing gives a new result: JSON with places, Markdown, images and a manifest. The earlier one stays while something refers to it. Recognised text is not edited by hand. On request exactly that place is read again, not the whole material |
| MAT-49, MAT-50 | A DOCX has no page numbers: the place is a section or unknown. A found fragment does not prove that the document is read |
| MAT-57 | Without the part `documents` ready text is still read, and the rest is unread with the reason `no-recognition` |
| KB-02, KB-04, KB-06, KB-10 | A published result feeds the base of [Task 47](47-course-knowledge-base.md) without a further request in a draft, in a course that has a base, and in one whose plan was approved without waiting for it. After a stop, an error or a restart of the building, and in any other running course, the agent offers it. Unread places do not enter it |
| OP-01–OP-05, OP-08–OP-12, OP-22, OP-30, OP-31 | A long operation: the conversation may be closed, the state can be asked in any chat with the course, a stop keeps what was read, nothing continues by itself after a restart |
| OP-20 | Processing with unread places ends in «Готово» with their list. Then the learner decides through [Task 48](48-add-materials.md) |

Proposals in this section, not confirmed by the owner: MAT-25, MAT-47, MAT-48, MAT-57, MAT-107, MAT-108, MAT-109, MAT-113, MAT-133, MAT-144, MAT-145, MAT-146, MAT-147, MAT-148, MAT-153, MAT-154, MAT-156–MAT-160, MAT-166, MAT-172–MAT-174, MENV-05, MENV-07, MENV-17, MENV-21, MENV-23–MENV-26, KB-04, KB-06, KB-10, OP-09, OP-10, OP-11, OP-20, OP-22, OP-31, PLAN-32. The other rules are approved.

MAT-155 (begin with the parts already read) needs `learn_stop:processing-rest` and belongs to [Task 38](38-books-large-files.md). MAT-114 belongs there too; MAT-36, MAT-38 and MAT-110–MAT-112 belong to [Task 55](55-cloud-processing.md).

**States.** The full tables are in [states of processing](../../../docs/business-logic/materials.md#состояния-обработки). This Task implements the rows of a local recipient.

| State | Event | New state |
| --- | --- | --- |
| Operation: none | Start accepted | `running` |
| Operation: `running` | No part is waiting or in work | `done`, with completeness and gaps |
| Operation: `running` | The learner stops it, or DSH restarts | `stopped`; read parts are kept |
| Operation: `running` | Only waiting parts are left and the worker cannot run, or a result cannot be saved | `failed` with the reason |
| Operation: `running` | The environment is removed, after the part in work | `stopped`, `environment-removed` |
| Operation: `stopped`, `failed` | The learner asks to continue, after a new preview | `running`, only `not-started` parts |
| Part: `not-started` | Written as taken, then given to the worker | `processing` |
| Part: `processing` | Result checked, at least one page read | `read`; other places are inner gaps |
| Part: `processing` | Failure, a wrong tier or page count, or no page read | `unread` with its reason |
| Part: `processing` | Stop, restart or a broken environment, no checked result | `not-started`; its ready pages stay, a continuation reads the others |

**When a page counts as read.** The first matching row of the [page check](../../../docs/contracts/creation-materials.md#проверка-страниц) decides:

1. MinerU named the page as failed: a gap with that reason.
2. The file proves that the page is empty: read. Any other white page is named by the worker, `blank-or-damaged` (row 1).
3. A page with text, and at least 80 % of the letters and digits of its layer came back: read.
4. A scan or a page whose layer is unknown, at least 20 letters and digits and a share of at least 0.5 of all visible characters: read.
5. Anything else: a gap, `no-recognition` for a scan and `processor-failed` for a page with text.

An image is checked like a scan and a slide like a page with text. A DOCX has no pages and is checked as a whole against the text of the file; the layer of DOC and PPT is unknown.

**When a read page is marked.** All fragments of a recognised page get `checkOriginal: true` if its tilt is not known (`tilt: null`), if more than 15 % of its words are unknown (`unknownWords`; `null` without a dictionary or below 20 words), or if two blocks of the kinds `text`, `heading` or `list` of this page share more than 5 % of the page width and overlap by at least 0.6 % of its height. Two columns side by side are no sign. The page is no gap and holds no plan: its text is mostly right. The agent names the material and the page; the learner compares with his own file, or opens the saved copy in the panel by the source of a lesson (`getSource`, Task 08).

The numbers are proposals; this Task checks them. No check finds single wrong words or a lost line. A page upside down looks level: this Task looks for a sign that keeps its text from passing unmarked, and until one is proved the agent promises nothing about such pages.

**Edge cases.**

- A second chat starts the same places: it gets the running operation. If only some match, a new preview lists them in `activeParts` and takes the rest.
- A new start never takes a place that waits in a stopped operation: that one is continued (MAT-158).
- A page that lost its `/Contents` cannot be told from an empty one and counts as empty. Text of a picture that is only signs or the file name is no text.
- The saved copy is read, also when the original changes meanwhile. A removed material loses its waiting parts, the others go on. With a deleted course the job stops, its folder goes first, and a late result is dropped.
- A finished result for a draft whose plan was already shown closes that plan as outdated, once, and the closure is written before the result (PLAN-32). The plan stays if the result only added places for which the learner had chosen to continue, or if it belongs to a version that is not accepted yet; the agent then offers a change.
- The worker was restarted and does not know the job: it is given once more. It goes on with the first page that is not ready. A second failure in a row: the ready pages are kept, the others are `processor-failed`.

**Different from Stepik.** Nothing there reads an author's sources.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [ProcessingPartRecord](../../../docs/contracts/entities/materials.md#processingpartrecord) | `partId`, `version`, `locator`, `processingKind: 'documents'`, `processorId: 'mineru'`, `state`, `unreadReason`, `contentFileId`, `imageFileIds`, `innerGaps`. `sends` stays empty for a local recipient | Stored. This is the queue; the worker has none. A read part keeps its own content |
| [ProcessingResultRecord](../../../docs/contracts/entities/materials.md#processingresultrecord) | `resultNumber`, `operationId`, `contentFileId`, `text`, `imageFileIds`, `manifest` with version, tier and models, `gaps`, `includedPartCount` | Stored, unchangeable, cumulative: the highest number describes the whole version. Completeness is derived from it |
| [ProcessedFragment](../../../docs/contracts/entities/materials.md#processedfragment) | `locator`, `fragmentKind`, `processingKind`, `recognised`, `checkOriginal`, `text`, `imageFileId`, `area` with the boxes and the tilt, which cannot be restored later | Stored in the JSON file of the result |
| [ProcessingEnvironmentPart](../../../docs/contracts/entities/materials.md#processingenvironmentpart) `documents` | `installation`, `state`, `version`, `modelName`, `sizeBytes`, `speed` with `scanned-page` and `text-page` | Stored in the record of Task 46 |
| [ProcessingPreview](../../../docs/contracts/entities/materials.md#processingpreview) | `recipients`, `scope`, `estimate`, `expectedSeconds`, `activeParts`, `confirmationRequired`, `shown`, `failedChecks` | Derived, in the memory of the server; gone after a restart |

- A start takes effect with the record in `operations`; parts without an operation are leftovers. The result takes effect with the record in `processing_results`, after its files; then `materials.firstReadVersion`, if this is the first result with content, then `operations` as `done`, then the base. If DSH stops between the result and `operations`, the server finishes the operation at its start and sends nothing.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_preview:processing` | Agent; no turn of the owner needed | `courseId`, required. Exactly one of: `materialIds`, 1–100 without repeats, not removed; `places`, 1–100 of `materialId`, `start`, `end` with `start` ≤ `end`, pages or slides of materials not removed, read or not; `operationId`, a stopped or failed processing. `onlyUnread`: boolean, only with `materialIds`, default `true`; `false` reads again what MinerU already read, only on a direct request | [ProcessingPreview](../../../docs/contracts/entities/materials.md#processingpreview). The agent shows `shown` in full and asks in the chat whether to start; `confirmationRequired` is `false`, because no button is needed. `failedChecks` here: `processor-not-ready`, `processor-not-selected`, `nothing-to-process`; `consent-missing` comes with Task 55 | `dsh-learn/invalid-input`: not exactly one of the three, `onlyUnread` without `materialIds`, a place that the version does not have or a material without pages, a repeated or removed material. `dsh-learn/entity-not-found`: read the list. `dsh-learn/operation-state-conflict`: finished, make a new preview with `materialIds`; running, read its progress | Changes nothing and sends nothing. Each call gives a new preview for this conversation; it dies with a restart or a changed basis |
| `learn_work_start:processing` | Agent, only in a turn that the owner opened; without a button this turn must begin after the preview, except for a preview with `operationId` | `courseId` and `previewId`, both required: a preview of this conversation. The agent passes no volume, recipient or price | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome): `applied` with the running operation and `confirmationId: null`; `already-applied` with the operation that has all these places. `declined`, `no-answer` and `consequences-changed` come with the question of Task 55 | `dsh-learn/human-request-required`: ask the learner to write the request; with the reason `preview-unanswered` show volume and time, ask and end the turn. `dsh-learn/preview-outdated`: new preview. `dsh-learn/precondition-failed` with `failedChecks`: install or restore the environment. `dsh-learn/processor-unavailable`: name the reason, use no other recipient. `dsh-learn/confirmation-unavailable`: only with a question | Writes `processing_parts`, then `operations`. Then the server works alone. A repeat with the same `previewId` creates no second operation, also after a restart. No event is sent |

Full descriptions, the source of truth: the links in Sources.

**What enters the volume.** The newest version of the material; if it is closed, declined or erased, the active one. By default: places without a part, `unread` parts, pages that only the server read (MinerU keeps their tables and formulas), and inner gaps with `processor-failed`. An inner gap with another reason, such as `no-recognition` or `image-not-analysed`, enters only on request, by `places`: the same engine would give the same. A place that is in work or waits elsewhere never enters.

**Internal contract: the worker of the part `documents`.** Calls: `GET /health`, `PUT`, `GET` and `DELETE /jobs/{jobId}`, `POST /jobs/{jobId}/stop`. The search model has no such worker. The [worker section](../../../docs/contracts/creation-materials.md#рабочий-процесс-обработки) sets the calls, the key and the closed environment. This Task implements:

- [DocumentJobRequest](../../../docs/contracts/entities/materials.md#documentjobrequest) and [DocumentJobResult](../../../docs/contracts/entities/materials.md#documentjobresult). One part has consecutive pages of one kind, at most 20. `pageText` becomes `txt` or `ocr`. Each page becomes a [DocumentPageFile](../../../docs/contracts/entities/materials.md#documentpagefile), written under a temporary name and renamed.
- The [straightening](../../../docs/contracts/creation-materials.md#выравнивание-страниц): the page drawn at 300 dots per inch; the angle known if its score is at least 4 times the median and not at the edge of the search; turned from 0.3 degrees on. `pages` returns `blank`, `tilt` and `unknownWords` for each page; `box` refers to the straightened page.
- MinerU as a library, with an explicit tier and way of reading; its commands and server are not used.
- The order: record the part, `DELETE` (ready pages of the same part and version stay), `PUT`, poll once a second, read `out/result.json`, check files, tier (`standard` for PDF and images, `flash` for Word and presentations) and page count, check the pages, publish the part, delete the folder.
- The [failures](../../../docs/contracts/creation-materials.md#ошибки-процесса): `timeout`, `out-of-memory`, `output-too-large` and `engine-error` make the place `processor-failed`; `model-missing` and `file-missing` leave the part waiting and fail the operation. A job that runs out of time returns the pages it finished.

**Lists and streams:** none. The agent reads the progress in `learn_course_read:operations`.

**Used and extended operations.**

- `learn_environment_change:install-processing`, `learn_environment_change:restore-processing`, `learn_environment_change:update-processing`, `learn_environment_change:remove-processing` (Task 46): this Task supplies the part `documents`. In an environment installed before, an update of the plugin turns the part from `not-supplied` to `missing` and the environment from `ready` to `partially-ready`. The agent offers the installation, which adds only this part; nothing is installed by itself, and until then MinerU has `ready: false`.
- `learn_profile_read:processors` (Task 46): MinerU appears as a local recipient with its readiness, and its two speeds.
- `learn_course_read:operations` and `learn_stop:operation` (Task 47): this Task adds the kind `material-processing` with its parts.
- `learn_course_read:course` (Task 13): this Task fills `reading` in `missingForPlan`: it stands while a processing is not finished, a stopped one included, except when the learner chose to continue without all its open places.
- `learn_material_read:list` and `learn_material_read:text` (Task 48), `learn_material_read:search` (Task 47): read the new result, with `recognised` and `checkOriginal` on fragments from scans, and in the list `checkOriginalPlaces`.
- The bundled skills of Tasks 16 and 17: this Task adds the instruction for both marks. Call a quote from recognised text so; do not quote a marked place and build no fact on it without another support; name the page to the learner. [Task 20](20-teacher-help.md) writes the same rule into the instructions of the teacher and proves it.

## Dependencies

- Blocking: [Install the local material processing environment](46-processing-environment.md) supplies the environment to which this Task adds MinerU, its life cycle and the start of worker processes.
- Blocking: [Build the course knowledge base and search it](47-course-knowledge-base.md) supplies the shared long operation with its reading and its stop, and the base that the read fragments enter.
- Inherited: [Add course materials in the chat and see what was read](48-add-materials.md) supplies the material, its versions, the reading of ready text and the choice about unread parts. [Decide how books and large materials are processed](04-material-processing-design.md) supplies versions, licences and the PDF library.
- Consumed by [Read audio and video on this computer](53-local-recordings.md) and [Build a course from books and large files](38-books-large-files.md).

## Acceptance Criteria

- [ ] After consent MinerU is a ready part only when it read both control pages in the `standard` tier on the processor. With trap addresses in the learner's own MinerU settings and variables a control job is read and the trap gets no connection (MAT-145, MAT-146, MAT-152, MENV-07, MENV-21).
- [ ] Attaching a file starts nothing. On request the learner first sees the recipient, the chat model, the pages and the expected time or that it is unknown; then the agent asks once for the whole set. The server refuses a start in the turn of the preview, and nothing starts after a "no". Only the shown places are processed (MAT-31, MAT-106–MAT-109, MAT-154, MAT-171).
- [ ] In the 12-page PDF with scanned pages 4, 8 and 12 all pages are read. A page that MinerU reported as done but returned empty, damaged or as signs, and a white page that may be damaged, are unread with number and reason, and neither a source nor in the knowledge base (MAT-139, MAT-144, MAT-153, MAT-172, KB-04).
- [ ] Russian scans tilted from 0 to 4.5 degrees give no run of 8 or more letters that the page does not have. A page with an unknown tilt or too many unknown words is read but marked to be checked against the original, and no plan and no lesson rests on it alone; the material is unchanged. Text comes with its pages, tables and formulas, and a DOCX gets no invented page (MAT-49, MAT-73, MAT-115, MAT-160, MAT-166).
- [ ] A stop, a failed part and a restart of DSH or of the worker lose at most the page in work; continuing reads only the rest. Two chats never process one place twice, and no failure sends anything to a cloud service (MAT-37, MAT-113, MAT-173, OP-08–OP-13).

## Testing

- The page check is a pure function: table-driven tests on every sample that the [contract](../../../docs/contracts/creation-materials.md#проверка-страниц) lists, with stored worker answers and without MinerU. They include the mark `checkOriginal` by tilt, by overlap and by unknown words.
- Service tests with a fake worker on a temporary store: splitting, order of writes, each failure, a wrong tier and page count, a link out of the job folder, stop, restart at each step, a restarted worker, an update and a removal of the environment, `places`, a start in the turn of the preview and in the repeat of an earlier turn (`preview-unanswered`, nothing written), the same with `operationId` (accepted), two chats, a removed material, a deleted course.
- With real MinerU on Linux x64: Russian and English pages with a known text, as a text layer, a clean scan and a poor scan; two columns, a table with merged cells, formulas, DOCX, PPTX. Clean Russian scans at 0, 1, 1.5, 1.9, 2.5 and 4.5 degrees and a damaged one at 1.7: no invented run of letters, the angle right within 0.1 degree. At 5 and 7 degrees, turned by 90 degrees and with a picture only: `tilt: null` and the mark. A level scan with two columns: no mark. A scan of 90 dots per inch, 3 degrees and noise: the mark. A page with damaged content and an empty page: the model is not called. Upside down: record what MinerU returns. More wrong characters on a clean Russian scan than in the trial are a finding.
- The time of a page in a container with 4 cores shows that the threads are set.
- Record the measured numbers of the Scope with the processor and memory of each computer. These runs take place on homelab-worker (8 cores, 16 GB, AVX2 since 2026-12-24); if it does not have the instructions, on the owner's laptop after asking him. Report an untested system as untested. Without the needed instructions the part is not offered, and nothing crashes.
- The trap test of the [closed environment](../../../docs/contracts/creation-materials.md#закрытая-среда-процесса), in a container and as an ordinary program; both telemetries off, seen in the list of connections.
- On the disposable stand, with a real model: attach two scans, ask to process them, answer, stop, continue, ask what was not read. Only here it can be checked that the agent really showed volume and time and understood the answer: once answer "no" and once with a question; nothing starts. Run `pnpm run check`.

## Out of Scope

Books of hundreds of pages and ending without the rest belong to [Build a course from books and large files](38-books-large-files.md), cloud recipients and unknown outcomes to [Process materials in a cloud service on request](55-cloud-processing.md). Speech and key frames belong to [Read audio and video on this computer](53-local-recordings.md), new versions of a source to [Keep prepared modules when a source changes](40-source-versions.md).
