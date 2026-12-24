# 04: Decide how books and large materials are processed

**Stage:** Stage 0: design decisions

**Blocked by:** None (can start immediately).

**Issue:** #24

**Status:** resolved

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD](../../dsh-learn/prd.md) §5.1, §5.2, §5.4, §13; [document ingestion](../../../docs/research/document-ingestion-design.md) with the owner's answers OCR-Q1–OCR-Q14; [materials](../../../docs/business-logic/materials.md): [processing rules](../../../docs/business-logic/materials.md#правила-обработки), [environment](../../../docs/business-logic/materials.md#среда-обработки-материалов), [knowledge base](../../../docs/business-logic/materials.md#база-знаний-курса), [consent](../../../docs/business-logic/materials.md#передача-данных-и-согласие) and [what is settled for this Task](../../../docs/business-logic/materials.md#что-уже-решено-для-задачи-04); [plan and modules](../../../docs/business-logic/plan-and-modules.md): OP-18–OP-20; contracts: [reading of ready text](../../../docs/contracts/creation-materials.md#чтение-готового-текста), [worker](../../../docs/contracts/creation-materials.md#рабочий-процесс-обработки), [store](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний); [document tools](../../../docs/research/document-processing-tools.md); [trial of MinerU](../../../docs/research/mineru-local-processing.md); [trial of the search](../../../docs/research/knowledge-base-search.md)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §13; TD §12, §12 › Чтение и распознавание, §12 › Согласие и хранение, §12 › Поиск по материалам, §12 › Установка по системам, §12 › Лицензии частей и весов, §12 › Что ещё проверяется

**Shares:** rules MAT, OP, MENV, KB

**Tickets:** about 3.

## Context

PRD §13 left the technology and the policy of material processing for later. Since then the owner has decided both, in the answers OCR-Q1–OCR-Q14 and on 2026-12-24. The technical design has no section about processing, so a reader of it still finds an open choice where there is none. What remains open is mostly a number: it needs a measurement, not a discussion. The worker and the store already have a proposed [internal contract](../../../docs/contracts/creation-materials.md#рабочий-процесс-обработки).

## Goal

The authors of the material Tasks find in one section of the technical design what is decided, which numbers were measured on which machine, and which number is still unknown together with the Task that measures it. The libraries for ready text, the bounds for a link, the way each part is installed and the licence conditions are settled here, because Tasks 48 and 46 start from them.

## Scope

- Add a section on material processing to the [technical design](../../dsh-learn/technical-design.md) and point PRD §5.2 and §13 to it. Link the rules and the contract; do not copy them.
- **Record as decided, not to be asked again:**

  | Decision of the owner | Rules |
  | --- | --- |
  | Everything runs locally by default. Each tool is installed the way that suits it and the system: a Docker container, or local scripts and ordinary programs. A cloud service is connected only when the learner asks, and is never offered in place of a missing or broken installation | MENV-18, MENV-19, MAT-28, MAT-29 |
  | MinerU reads PDF, scans, images, Word, presentations, tables and formulas. PDF, scans and images go through its `standard` tier as shipped; Word and presentations it reads only in its own `flash` mode, which leaves the pictures inside them unread (seen in the trial). There is no replacement engine: what it cannot read is shown as unread | MAT-139, MAT-140, MAT-152, MAT-157 |
  | faster-whisper recognises speech; FFmpeg prepares the sound track, key frames and time marks. MinerU reads the texts on frames | MAT-141, MAT-149 |
  | The search model is Qwen3-Embedding 4B. A processor is enough, and the model can be replaced for the languages of the materials. A computer too weak for it keeps search by words; 0.6B is not offered | MAT-142, MAT-151, MENV-22, MAT-45 |
  | The knowledge base lies in Qdrant, a separate server that DSH Learn installs, starts, checks, updates and removes | MAT-128 |
  | The knowledge base is built from the supplied materials while the first course is created. It is not an option and not a later improvement | KB-01, KB-02 |
  | One environment of four parts, with its own consent, apart from the code practice environment | MENV-01–MENV-03 |
  | The main path works on a processor on macOS, Linux and Windows; a graphics card is optional | MAT-46 |
  | Cloud services on the learner's request: MinerU Cloud for documents, Deepgram for speech, OpenAI Embeddings for search | MAT-143 |
  | EPUB and spreadsheets come in a later stage. Recordings are accepted in the formats that FFmpeg opens. The size limit is set after tests; until then the volume is shown and a question asked | MAT-169–MAT-171 |

  Proposals in this table: MAT-157 and MENV-22. The decision behind MENV-22 is only that a weak computer keeps search by words (MAT-151); the minimum of 16 GB is a proposal.

- **Measure and decide here.** Each result names the machine, the versions, the input and the command.

  | Open | What is known | What this Task settles |
  | --- | --- | --- |
  | The bounds of the 4B model (MAT-142, MENV-22) | The official Q4_K_M file has 2.497 GB, Apache-2.0. On the recorded search corpus 4B hit@5 was 98.4% RU→RU, 99.3% EN→EN and 96.8% RU→EN; 8B gave 98.9%, 99.2% and 97.2%. On the processor 4B peaked at 5.3 GB; query medians ranged from about 0.38 to 1.0 s by thread count (observed maximum 1.238 s). The 37–80 minutes for 300 pages are computed from samples. The single 8B CPU run was under different load: 30 tokens per second, 8.4 GB | Records the choice with these numbers and their limits. A computer sold with 16 GB is the proposed baseline, not a measured minimum; the exact number comes from [Task 46](46-processing-environment.md). Not measured: a whole book on the processor, a computer with 4–8 cores, a textbook with tables and formulas |
  | The engine of the model on each system | `llama-server` of llama.cpp was tried on Linux x64, on the processor and on a graphics card, where it embedded 14.8 passages a second. The search port calls it [directly](../../../docs/contracts/creation-materials.md#процесс-модели-поиска). There is no official build for a Mac with an Intel processor since December 2026 | What such a Mac gets. Whether a build with support for a graphics card is installed when a suitable card is present, with the processor as the fallback |
  | How each part is installed (MENV-20, MENV-24) | The [contract](../../../docs/contracts/creation-materials.md#learn_environment_changeinstall-processing) follows the owner: ordinary programs for Qdrant and the model, which open no file of the learner; containers for MinerU and faster-whisper where Docker is present, ordinary programs with a fixed minimum of protection where it is not. Only Linux x64 was tried. Qdrant 1.21.0 has no program for Windows on ARM; the official MinerU container is made for NVIDIA (MAT-146) | A table part × system × way with the spare way, or that there is none. For MinerU and faster-whisper without Docker the limits that are named before the consent |
  | Licences (MAT-148) | The code of MinerU 4.5.0 is Apache 2.0 with additional terms, unchanged since 4.2.2. The GGUF file of the vision weights that MinerU loads by default lies in the repository of a third person without a licence; [Task 49](49-local-documents.md) settles it first | For MinerU, each set of weights, FFmpeg, faster-whisper, Qwen and Qdrant: licence, attribution, may it be shipped or only downloaded by the learner. Weights without a clear licence are not shipped |
  | Reading of ready text without the environment (MAT-25, MAT-159, MAT-163) | [unpdf](../../../docs/research/ingestion-technology-options.md) is a candidate for PDF. For a web page the [rule](../../../docs/contracts/creation-materials.md#страница-по-ссылке) was tried on 14 pages: `main` or the only `article`, otherwise `@mozilla/readability` on `linkedom` | One library for PDF, DOCX and PPTX each: inside the plugin, without Python and Docker. PDF: number of pages, text of each page, the share of it that images take. DOCX and PPTX: headings, slides, notes, and the marks of tables, formulas and pictures. Confirms the rule for web pages |
  | Loading a link (MAT-17, MAT-18) | The plugin loads it itself: `ctx.web.fetch` of DSH returns no binary data and cuts HTML at 100,000 characters. Forbidden addresses are [settled](../../../docs/contracts/tools.md#файлы-и-адреса-от-агента) | The limits: size, time, number of redirects; how the address is checked after a redirect and after the name was resolved; how a login page is recognised |

- **Record what the MinerU 4.5.0 test proved,** on one Linux x64 computer: the character error rate of `standard` is 0.6% on a clean Russian scan and 1.8% on a poor one. It invents sentences on tilted pages: on 9 of 12 pages at 1.9 degrees, on none after they were [straightened](../../../docs/contracts/creation-materials.md#выравнивание-страниц) first. `basic` returned no Cyrillic letter on the clean Russian scan and still reported success. MinerU chooses text or recognition once per file: scanned pages inside a PDF with text were lost in every tier. It reports no confidence. Its vision library for Linux contains AVX, FMA and F16C instructions (seen in the file, not run without them). On very coarse scans it writes fluent text with words that are not on the page, also after straightening. An empty page keeps the model busy for minutes. ONNX Runtime has its own telemetry, on by default. Numbers, samples and scripts: the [results of the trial](../../../docs/research/mineru-local-processing.md). Hence the rules that DSH Learn checks every page itself, chooses the way per page, straightens every scan, does not send white pages, stores page by page and marks recognised text (proposals MAT-144, MAT-145, MAT-153, MAT-160, MAT-166, MAT-172–MAT-174).
- **Name the Task for every other number:** the exact minimum of memory, the disk limit of Qdrant and both parts on macOS and Windows, the processor instructions of Qdrant and `llama-server` — Task 46; size of a passage and of a portion, time of a build — [Task 47](47-course-knowledge-base.md); the page thresholds, the time reserve on a slow computer and the instructions of MinerU — [Task 49](49-local-documents.md); size of the speech model, languages, the frequency of frames and the instructions of faster-whisper and FFmpeg — [Task 53](53-local-recordings.md); the limit for large files — [Task 38](38-books-large-files.md).
- Review the proposed contract of the worker and of the store against these decisions. A change goes into the contract in the same pull request.
- Privacy and retention: see [Decided by Dot](#decided-by-dot) for chat-model notice and withdrawal; see [Owner answers](#owner-answers) for retaining full recordings.

## Business logic

**Actors.** The owner answers the open questions. The authors of Tasks 38–40, 46–49 and 53 read the result. The learner appears only as the person whose consent the design protects.

This Task implements no rule. It checks that the chosen technology can carry these, and records where it cannot:

| Rules | What the design must show |
| --- | --- |
| MAT-26–MAT-30, MAT-37, MAT-38 | A processor is chosen separately for documents, speech and search. A failure moves nothing to a cloud service, nor from one cloud service to another |
| MAT-31–MAT-36, OP-18, OP-19 | An attached file starts nothing paid. Known volume and price are shown first, an unknown price is not zero, and neither the agreed volume nor a request with an unknown outcome grows the cost silently. Local processing goes on without a new question when the volume grows |
| MAT-43, MAT-95–MAT-98, MAT-138, AGENT-23 | Every external recipient has a named consent for its kind of processing and its data, given with a button of a DSH question. Permission to read and search is not such a consent |
| MAT-51–MAT-57, MENV-14 | Processors run on demand with a folder per job and see neither SQLite, secrets, Docker nor Qdrant. Where an ordinary program cannot be closed off, the learner is told before the consent (MENV-20) |
| MAT-145, MENV-21 | Local processing sends nothing out: telemetry off, own settings only, models from the disk |
| MAT-49, MAT-73, MAT-115–MAT-117 | The source never changes, a result is a separate version with places, state lies in SQLite, the index can be rebuilt. A missing place is not invented |
| MAT-39–MAT-42, MAT-44, MAT-118, MAT-119 | Speech, frames and descriptions by a model are told apart. An essential scheme that was not read makes the result incomplete |
| KB-05, KB-07, KB-16 | One base has one model. Another model rebuilds the base. The local model starts without a question |
| OP-20, MAT-144 | "Done" does not mean "read completely": the unread parts are listed |

Proposals among them, not confirmed by the owner: MAT-38, MAT-57, MAT-96, MAT-97, MAT-144, MAT-145, MENV-14, MENV-21, KB-05, KB-07, KB-16, OP-20.

**Cases the design must answer.** A PDF whose pages are partly scans; a scan that MinerU reports as read and that holds only punctuation; a language nobody tested; a computer without Docker; a processor without AVX2; a computer with too little memory for MinerU and the search model at once, or for the search model alone; one where a book takes hours to build; a learner whose own MinerU settings point to a foreign server; a model or a licence that disappears from its source.

**Different from Stepik.** Stepik has no processing of sources: its author writes the content. A course of DSH Learn is built from the learner's materials (PRD line 25).

## Data

None: the Task decides and stores nothing. The records of a material, a result and a base are described in [materials](../../../docs/contracts/entities/materials.md); Tasks 48, 46 and 47 create them.

## Contract

This Task owns no operation: the protocol of the processors is internal ([catalogue](../../../docs/contracts/operations.md#операции-по-задачам)). It reviews and fixes four internal contracts:

- **Ready text:** which formats the plugin server reads itself and what stays a gap ([table](../../../docs/contracts/creation-materials.md#чтение-готового-текста)). Consumed by Task 48.
- **Worker:** one process for `documents` and one for `speech`, its calls, its [closed environment](../../../docs/contracts/creation-materials.md#закрытая-среда-процесса) and the [check of pages](../../../docs/contracts/creation-materials.md#проверка-страниц). Task 46 builds the start of any process; 49 and 53 bring these two.
- **Model server:** `llama-server` with the 4B model, called by the search port itself ([calls](../../../docs/contracts/creation-materials.md#процесс-модели-поиска)). Started by Task 46, used by 47.
- **Store:** one Qdrant server of our own on `127.0.0.1` with a key and one collection per base ([store](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний)). Consumed by Tasks 46 and 47.

The protocol of the three cloud services is decided in [Task 55](55-cloud-processing.md); until then no cloud processor is listed as available.

## Dependencies

None. The owner's answers, the research documents and the test of MinerU are the inputs.

- Related, not blocking: [Decide how course content and learning state are stored](02-course-storage-design.md) decides the store of the course, [Close the open questions of the execution server](03-execution-server-design.md) the isolation of learner code. They share PRD §13 with this Task.
- Consumers: [Add course materials in the chat and see what was read](48-add-materials.md) takes the reading of links and ready text; [Install the local material processing environment](46-processing-environment.md) the ways of installation and the licences.

## Acceptance Criteria

- [ ] The technical design has a section on material processing that names MinerU `standard`, faster-whisper with FFmpeg, the Qwen model and Qdrant as decided, local by default, and no text of the PRD or the design still calls one of them open. Every bullet of PRD §13 leads to a decision, to the Task that carries it, or to a numbered question with options.
- [ ] The design records the 4B model with its measured quality in Russian, in English and across both, its speed and memory, and what a computer below the minimum gets: search by words, said openly, and no smaller model. What was measured only on one computer or computed is marked so (MAT-142, MAT-151, MENV-22).
- [ ] For each of the four parts and each of macOS, Linux and Windows the design states the way of installation, or that there is none and what the learner loses; and for each program and set of weights the licence and whether it may be shipped (MENV-18, MAT-148).
- [ ] The design permits no transfer of a material without a consent that names the recipient, the kind of processing and the data, and shows what happens without it, after a withdrawal and after a local failure (MAT-37, MAT-96, MAT-98, MAT-100).
- [ ] A library for each format of ready text is chosen on sample files, the limits for loading a link are set, and every number that stays unknown is listed with the Task that measures it (MAT-17, MAT-18, MAT-25, MAT-159, MAT-163, MAT-164).

## Testing

- Measure with public texts whose content is known, never with files of the owner. Keep the questions, the expected passages and the raw output next to the numbers.
- Try the libraries for ready text on a text PDF, a PDF with scanned pages among text pages, a protected and a damaged file, DOCX and PPTX with a picture, a table and a formula, an article with a menu and code blocks, a page that is empty without scripts, a Russian text file in windows-1251.
- Walk through a document matrix: a readable excerpt, a scan without the environment, an unsupported format, a changed source, a refused consent. Each row ends in a rule and an outcome.
- A result from Linux x64 is not evidence for macOS or Windows; name an untested system as untested. The product check of WORKFLOW.md does not apply to a document Task.

## Out of Scope

Code. The environment is built in [Install the local material processing environment](46-processing-environment.md), the base in [Build the course knowledge base and search it](47-course-knowledge-base.md), the reading of documents in [Read documents and scans on this computer](49-local-documents.md) and of recordings in [Read audio and video on this computer](53-local-recordings.md), large files in [Build a course from books and large files](38-books-large-files.md). The faster tier for large scans is not part of the first delivery (MAT-156). gVisor and the runner belong to Task 03.

## Preparation

### Facts from the project

- [OCR-Q1–Q14](../../../docs/research/document-ingestion-design.md#ответы-первого-раунда), lines 11–37: independent processor choices, CPU baseline on macOS/Linux/Windows, explicit launch, versioned output with provenance and no invented locations. Speech, frames and derived descriptions are distinct. The on-demand worker uses staging but does not own the durable queue or publish results. The November deferrals were not decisions against the vector store or providers later selected.
- [Owner decisions of 24 December](../../../docs/business-logic/README.md#решения-от-2026-12-24), lines 64–91, and [source precedence](../../../docs/business-logic/materials.md#противоречия-источников), lines 681–701, update the deferrals in [PRD §13](../../dsh-learn/prd.md#13-отложено-в-technical-design): local by default, cloud only at the learner's request, and the four-part environment independent of code practice. MinerU `standard` for recognition with no substitute, faster-whisper with FFmpeg for recordings, Qwen3-Embedding 4B and Qdrant for search from the first course; word search on weak machines, not 0.6B. EPUB and spreadsheets come later. MENV-20 permits native installation under stated safeguards; it does not promise container-equivalent isolation. See [ADR 0002](../../../docs/adr/0002-local-material-processing-and-rebuildable-search.md#локальная-обработка-и-перестраиваемый-поиск-по-материалам).
- [PRD §5.2](../../dsh-learn/prd.md#52-дополнительные-материалы-и-внешняя-проверка), [OP-18–OP-20](../../../docs/business-logic/plan-and-modules.md#правила-op), lines 337–339, and [AGENT-23](../../../docs/business-logic/plan-and-modules.md#правила-agent), line 575: reading and non-disclosing verification are not consent to transfer. Attaching a file does not start processing. A plugin-initiated external transfer needs the native DSH answer. [Technical Design §4.3](../../dsh-learn/technical-design.md#43-агентские-возможности-инструменты-скиллы-и-инструкции) records Task 01 evidence, not proof of the Task 04 flow.
- [Task 02 storage](../../dsh-learn/technical-design.md#82-источники-истины-и-восстановление) and [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md): course files and SQLite records remain authoritative; Qdrant is rebuildable. Publication and deletion remain with the course store. [PRD §5.4](../../dsh-learn/prd.md#54-версии-и-неполнота) preserves the used version and requires disclosing gaps. [Onboarding](../../dsh-learn/onboarding.md#ход-онбординга) places reading before the diagnostic's questions.
- [MinerU trial](../../../docs/research/mineru-local-processing.md#quality), lines 30–73: on one Linux x64 machine `standard` gave 0.6%/1.8% character error on clean/poor Russian scans; mixed PDF lost scan pages under file-wide `auto`; 9 of 12 pages tilted at 1.9° showed invented text, 0 after straightening that set. There is no confidence field. [Network and licences](../../../docs/research/mineru-local-processing.md#network), lines 153–197, distinguish separate ONNX telemetry, untested platforms and the third-party GGUF without a declared licence. The [tool survey](../../../docs/research/document-processing-tools.md#mineru), lines 89–123, is older evidence, not approval of alternatives or of a later bundle.
- [Search trial](../../../docs/research/knowledge-base-search.md#measured-quality), lines 47–85: 4B hit@5 was 98.4% RU→RU, 99.3% EN→EN and 96.8% RU→EN on the reported corpus. The 5.3 GB CPU peak and query medians of roughly 0.38–1.0 s by thread count are sample observations; 37–80 min for 300 pages is an extrapolation, not a completed CPU book run. Neither a low-core laptop nor a scanned textbook is covered. The 16 GB figure remains a proposal, not a validated minimum.
- The [ready-text](../../../docs/contracts/creation-materials.md#чтение-готового-текста), [worker](../../../docs/contracts/creation-materials.md#рабочий-процесс-обработки), [model server](../../../docs/contracts/creation-materials.md#процесс-модели-поиска) and [store](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний) sections distinguish evidence from proposed contracts. Ready-text extraction is not an alternate recognizer. Final library samples, link limits, installation matrix and licences remain in this Task's design step; numeric platform and processing thresholds stay with Tasks 38, 46, 47, 49 and 53 as listed in Scope. No new runtime evidence was sought.
- The [design package](../../design-remaining-2084/coding-agent-current/README.md#что-читать) and [screen groups](../screens.md#screen-groups) assign no panel group, snapshot or component to this document Task.

### Decided by Dot

- [Question 2](../../../docs/business-logic/owner-questions.md#вопрос-2): warn before the first read in each course and repeat at each processing launch. Name the chat model's provider or say it is unknown. This is notice, not permission: a new plugin-initiated external transfer needs explicit consent for the named recipient, purpose and data; block it if the recipient is unknown. The plugin cannot recall content already sent by the learner through DSH. This distinguishes local processing from the chat without adding a consent prompt just for the notice. In the design step reconcile this cadence with the changed-provider-only display in the [draft preview contract](../../../docs/contracts/creation-materials.md#learn_previewprocessing).
- [Question 5](../../../docs/business-logic/owner-questions.md#вопрос-5): revocation stops new sends to that recipient, including search queries, but retains local results, including a response to an already-sent request. Unsent parts are marked unread; recall is not promised. Erasure is a separate explicit request using the existing confirmation. This preserves verifiable sources; revocation is not deletion. See the [draft revocation contract](../../../docs/contracts/creation-materials.md#learn_stopprocessor-consent), lines 1469–1491.
- Use per-page classification, straightening before recognition, skipping confirmed blank pages and listing unread parts (MAT-144, MAT-153, MAT-160, MAT-166, MAT-172–MAT-174; OP-20). This addresses observed false successes without claiming the checks catch every wrong word. Office `flash` leaves embedded images unread (MAT-157); do not introduce a fallback recognizer. Keep the existing proposal statuses and defer thresholds to the named validation Tasks.
- Require plugin-controlled offline settings, no inherited learner settings and separate telemetry controls (MAT-145, MENV-21); enforce the per-job boundary and keep Qdrant private to the plugin (MENV-14). Keep one model per searchable generation; rebuild separately before switching (KB-05, KB-07). Start the free local build without an extra question after the required inputs and environment are ready; keep cloud consent scoped (MAT-96, MAT-97, KB-16). These safeguards follow the proposed contracts and do not claim new platform support.

### Owner answers

- **2026-12-24 20:27:19 UTC — Question 12:** keep the full recording in the course when it can be saved, even when only transcript and frames are used. No special mode to omit it or remove it automatically to save space. Leave the external original untouched. If the learner wants to remove the course copy, use the existing explicit deletion mechanism; no new action or policy for what that deletion erases. See [MAT-71](../../../docs/business-logic/materials.md#версии-источников).

## Design evidence

The [retained synthetic fixtures and outputs](../../../docs/research/task-04-fixture-evidence.md) include reconstruction instructions. Local assertion outputs are under `.local/task-runs/dsh-learn-roadmap-04/fixtures/` in this worktree; the paths in the table identify the original probe commands and run files. All probes used Linux x64 and Node 24.22.3, synthetic inputs only. The releases review read public metadata; no new model, GPU, stand or product runtime was run.

| Fixture and command | Expected and observed | Limit |
| --- | --- | --- |
| PDF: `bash .local/task04-evidence/pdf/reproduce.sh`; `pdf/raw.log` | `unpdf` 3.1.0 / PDF.js 6.5.438: 8 pages; exact texts `Native text only`, empty, `Native text with diagram`, `Hidden OCR text`, then four empty. Expected and actual image fractions `[0,1,.25,1,0,.6,.1,1]`, raster pixels per placement `[[],[12],[12],[12],[],[12,12],[4],[12]]`. Text on 3/8, images on 6/8, both on 2/8. Repeated placement: 20 image ops and .20 coverage as expected. | Stock bounds overestimated clipping (.10 → 1) and rotation (.08 → .16); do not use as exact area. |
| Protected and damaged PDF: same command | No password supplied: `PasswordException` code 1. Truncation: `InvalidPDFException`. Missing XObject: text extraction `UnknownErrorException`, operator list resolved. Wrong `startxref` recovered to 8 pages. | Reject as unread on parsing failure; do not claim every damaged file is detected. No unlocking. |
| DOCX/PPTX: `node .local/task04-evidence/office/reproduce.mjs`; `office/{expected,actual,run}.json` | `fflate` 0.8.3 + `saxes` 6.0.0: expected/actual byte-identical. DOCX `pageCount: null`, heading levels 1/2 `Оптика & Light` / `Экран`. PPTX 2 slides ordered `slide2.xml`, `slide1.xml`, first slide notes `Заметка 1.` and `Note 2.`, second no notes. Both mark one formula and table as `no-recognition`, one image as `image-not-analysed`. | No Strict OOXML, layout, complete feature corpus or production memory limit demonstrated. |
| Web/encoding: `node .local/task04-evidence/web/probe.mjs <isolated-package-dir>`; `web/raw.log` and `package-lock.json` | `linkedom` 0.18.12 / Readability 0.6.0: `main`, `article` and fallback kept `const sum = 2 + 3;` and `console.log(sum);`, excluded menu/ad/comment. First run disproved the fallback heading expectation; rerun asserts the heading is absent but title is `Local fixture`. JS-only, sign-in form and 401 all `no-access`. Windows-1251 bytes `cee1f3f7e5ede8e520e820eaf3f0f1` failed strict UTF-8 and decoded to `Обучение и курс`. Seven groups passed. | Only own loopback fixture; no production redirect/DNS transport or encoding detection accuracy tested. |

### Document matrix

| Case | Expected design outcome | Rule and evidence |
| --- | --- | --- |
| Readable extract | Ready text, original location where known; PDF text without OCR or cloud. | MAT-25, MAT-49; PDF and Office probes. |
| Scan without the environment | No recognition; unread pages shown, no alternative engine or upload. | MAT-28, MAT-37, MAT-139; mixed PDF probe and [page rules](../../../docs/contracts/creation-materials.md#проверка-страниц). |
| Unsupported format | `format-unsupported`; ask for readable input, do not report the title as a source. | MAT-169 and [ready-text formats](../../../docs/contracts/creation-materials.md#чтение-готового-текста); design walkthrough. |
| Changed source | Offer new version; previous remains until decision. No change to prepared modules from the offer. | MAT-74–MAT-80 and [storage contract](../../dsh-learn/technical-design.md#82-источники-истины-и-восстановление); design walkthrough. |
| Consent refused | No send; affected parts remain unread. No implicit switching; local choices unchanged by refusal. | MAT-37, MAT-95–MAT-100; [consent](../../dsh-learn/technical-design.md#согласие-и-хранение); design walkthrough, not a transfer test. |
| Locally held fragments requested by an external or unknown chat model | `consent-required` with no fragments if the recipient is unknown or matching consent is missing or revoked, even with keyword search or consent on an embeddings query. Local content is retained. | Q2/Q5, [chat release boundary](../../../docs/contracts/creation-materials.md#общее-для-области); design walkthrough, not a transfer test. |

### Acceptance mapping

| Criterion | Evidence to review |
| --- | --- |
| 1 — settled tools and PRD trace | [Technical design §12](../../dsh-learn/technical-design.md#12-обработка-учебных-материалов), [PRD §13](../../dsh-learn/prd.md#13-отложено-в-technical-design). |
| 2 — measured search and fallback | [Search results and limits](../../dsh-learn/technical-design.md#поиск-по-материалам); 16 GB remains a proposal. |
| 3 — platform installation and rights | [Platform matrix](../../dsh-learn/technical-design.md#установка-по-системам) and [release evidence](../../../docs/research/task-04-processing-releases.md); availability is not a compatibility test. |
| 4 — no external send without named consent | [Consent and retention](../../dsh-learn/technical-design.md#согласие-и-хранение), Q2/Q5 and owner Q12; checked against draft contracts, no runtime transfer. |
| 5 — text parsers, link limits and follow-up | Fixture results above, [URL bounds](../../../docs/contracts/creation-materials.md#страница-по-ссылке), [remaining measurements](../../dsh-learn/technical-design.md#что-ещё-проверяется). |

### Design decisions by Dot

- Pick the measured ready-text readers above. Reuse the two Office parsers for DOCX/PPTX; no dependency for Windows-1251 decoding. Use unknown coverage instead of treating approximate PDF bounds as exact; Task 48 owns the adapter, Task 49 the scan thresholds.
- Bound a link to 32 MiB for a file, 4 MiB for HTML, 30 seconds total and five redirects; keep static extraction and reject unavailable content. These are conservative design limits, not performance or local-file size measurements. Revalidate each hop and connect only to checked addresses under the existing DSH policy, no new private-address policy.
- Prefer verified native CPU artefacts for the two search servers and a compatible Docker path for document and speech processing where installed. CPU remains the fallback for an optional verified GPU backend, not an engine change. Keep platform gaps explicit and do not supply artefacts with unverified distribution terms.

## Comments

- 2026-12-24T20:21:01Z — Claimed in `dsh-learn-roadmap-04 spec`, branch `task-dsh-learn-roadmap-04`, base `d344cc807ff3c5d407d8591ec4fca179b874ee58`.
- 2026-12-24 — Recorded Preparation, including the owner's answer on full recordings. No runtime probes or implementation.
- 2026-12-24 — Reconciled the design and contracts and recorded synthetic fixture evidence. Independent review is next; no product check for this document Task.
- 2026-12-24 — Full independent document review by Standards and Spec (`openai-codex/gpt-6.2-sol`). Reviewed `origin/main` and merge base `d344cc807ff3c5d407d8591ec4fca179b874ee58` through Task head `29dbde9effd31f12b185c7d99515f17e2d5dd542` (three commits, ten Markdown files). Both refs verified against `origin`; no integration at this step. One shared major finding remains open; no critical findings. No design corrections or pull request. Status stays `claimed`.
  - Standards — **major**: [material contract](../../../docs/contracts/creation-materials.md#learn_material_readtext), lines 14, 321–348 and 445–469. The shared transfer rule requires scoped consent for the external chat recipient, but the read/search outcomes do not say how they withhold fragments without it. Consent for the search service receiving a query does not cover the chat model receiving a result.
  - Standards — **minor**: [link limits](../../../docs/contracts/creation-materials.md#страница-по-ссылке), lines 2971 and 682–691: byte/time/redirect exhaustion does not say whether `add` returns an unread saved entry or `material-unavailable`; [error details](../../../docs/contracts/conventions.md#подробности-ошибок) already names `too-large`. **Minor**: Preparation lines 138–139 add prose line ranges for the technical design despite existing section anchors. **Minor**: the [consent glossary entry](../../../GLOSSARY.md#language) uses a heading instead of the glossary's term block. **Minor**: Design evidence lines 158–165 use a log path outside the [Task-run log convention](../../../docs/agents/task-size.md#context-of-coordinating-sessions). Compared 1,091 local link occurrences across the changed documents and checked incoming references to deleted anchors; no new broken path or anchor found.
  - Spec — **major** (same finding, criterion 4): [read/search and processor contracts](../../../docs/contracts/creation-materials.md#learn_material_readtext), lines 321–348, 445–469 and 1910–1942, and [consent recipient type](../../../docs/contracts/entities/materials.md#consentrecord), lines 484–489. There is no applicable named-consent or blocked-result path for first supplying local fragments to an external chat model. This is not content the learner already sent through DSH. **Minor** (criterion 2): the [search section](../../dsh-learn/technical-design.md#поиск-по-материалам) gives the range of CPU medians as per-query time (sample max 1.238 s); the [model-process contract](../../../docs/contracts/creation-materials.md#процесс-модели-поиска), line 3243, leaves the 8B speed comparison unqualified. The near-twofold comparison is supported by Vulkan, not the differently loaded CPU run. **Minor** (Testing): fixture logs exist in `.local/task04-evidence/`, outside Git; no retained copy is cited for after worktree removal. Search trial questions and logs are tracked.
  - Verified OCR-Q1–Q14, the 24 December decisions, Dot Q2/Q5, owner Q12 (full copy where possible, no omission mode or automatic deletion), and Task 02's authoritative course files/SQLite vs. rebuildable Qdrant. Reviewed the local-only policy, per-page/document controls, telemetry, job/staging ownership, build and fallback, and the Linux x64 PDF/Office/web/encoding logs without replaying probes. Compared the platform matrix and redistribution qualifications with the [primary release and licence sources](../../../docs/research/task-04-processing-releases.md). Release files and declared terms do not certify runtime compatibility or approve an assembled bundle. The URL limits and revalidation are design only; no live transfer, cross-platform or full-book CPU run was performed.
  - Checks at the reviewed head: `pnpm run check` passed (131 regular tests and 26 offline stand tests); worktree, index and three-dot `git diff --check` passed; `pnpm exec commitlint --from origin/main --to HEAD` and `pnpm run lint:commit` on all three full messages passed. Package contents did not change; package archive check not required. Product check, live stands, and model runs do not apply. Dot directs any corrections; the same reviewers then check only the relevant changed lines, not another full review.
- 2026-12-24 — Corrections `bb188abaf0360aecadabc9a0b5b896f10bec0540` received one targeted check by the same Standards and Spec reviewers against `4810ca84039f553f5817b34cef13b295383779ed`. Both closed the shared major: text and search now withhold material for an unknown chat recipient or absent/revoked matching consent, including keyword results and continuation. The existing error envelope and record fields are reused: the record distinguishes a chat provider from a processing service, with no new consent-grant operation, transport change or transfer. The learner's own already-sent DSH input is separate. Q12, authoritative course storage and local results are unchanged.
  - Standards: the four prior minors were addressed. The targeted check spotted a Scope table indentation error; restored the indent. The initial check failed on the glossary HTML anchor; removed it and redirected its tracked references to the existing glossary section without adding a lint exception. These Markdown changes do not reopen the consent review.
  - Spec: corrected the CPU median/maximum and qualified the Vulkan comparison. Remaining minor (not blocking): the [tracked reconstruction instructions and selected outputs](../../../docs/research/task-04-fixture-evidence.md) survive worktree removal, but the complete assertion logs are local only. Do not commit the full logs just to close this note. No fixture, model, live stand or product check was run. Status stays `claimed`; no PR or merge.
  - Final verification: `pnpm run check` passed with 131 regular and 26 offline stand tests. Diff and 11 changed Markdown link destinations checked; no broken targets or references to the retired glossary anchor. Full-message and range commitlint are push gates.
- 2026-12-24 — Resolution for [PR #82](https://github.com/swimmwatch/dsh-learn/pull/82), closing #24. Fresh base `d344cc807ff3c5d407d8591ec4fca179b874ee58` was already an ancestor; no integration commit or conflict. On initial head `242e219fe5413b78e7be0b0ab7766ea41292ee17`, `pnpm run check` passed (131 regular and 26 offline stand tests), diff and full-message/range commitlint passed, and [first CI](https://github.com/swimmwatch/dsh-learn/actions/runs/51666915682) passed Linux, macOS, Windows, `package` and `commits`. The resolve commit requires those same five checks before merge.
  - The same Standards and Spec reviewers closed the shared major; no critical or major findings remain. The only minor is local-only complete assertion logs; the tracked synthetic reconstruction and selected outputs remain. Measurements are bounded by Linux x64; CPU whole-book time is extrapolated, platform artefacts are not compatibility tests, and URL transport bounds are a design, not a runtime test. Changes are Markdown only: no local package check, product check or lasting stand update, and no new probes, live stand, model runs, transfers or deletion.
  - [Decided by Dot](#decided-by-dot): Q2 warning is not consent; a new plugin transfer requires a named recipient, purpose and data and is withheld when consent or recipient is missing. Q5 withdrawal stops new sends, not retention of local results. [Owner Q12](#owner-answers): keep the full recording where possible, with no omission mode or automatic deletion. Task 02's authoritative storage is unchanged.
