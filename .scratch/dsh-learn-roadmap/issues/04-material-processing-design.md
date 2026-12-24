# 04: Decide how books and large materials are processed

**Stage:** Stage 0: design decisions

**Blocked by:** None (can start immediately).

**Issue:** #24

**Status:** claimed

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD](../../dsh-learn/prd.md) §5.1, §5.2, §5.4, §13; [document ingestion](../../../docs/research/document-ingestion-design.md) with the owner's answers OCR-Q1–OCR-Q14; [materials](../../../docs/business-logic/materials.md): [processing rules](../../../docs/business-logic/materials.md#правила-обработки), [environment](../../../docs/business-logic/materials.md#среда-обработки-материалов), [knowledge base](../../../docs/business-logic/materials.md#база-знаний-курса), [consent](../../../docs/business-logic/materials.md#передача-данных-и-согласие) and [what is settled for this Task](../../../docs/business-logic/materials.md#что-уже-решено-для-задачи-04); [plan and modules](../../../docs/business-logic/plan-and-modules.md): OP-18–OP-20; contracts: [reading of ready text](../../../docs/contracts/creation-materials.md#чтение-готового-текста), [worker](../../../docs/contracts/creation-materials.md#рабочий-процесс-обработки), [store](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний); [document tools](../../../docs/research/document-processing-tools.md); [trial of MinerU](../../../docs/research/mineru-local-processing.md); [trial of the search](../../../docs/research/knowledge-base-search.md)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §13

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
  | The bounds of the 4B model (MAT-142, MENV-22) | The official Q4_K_M file has 2.497 GB, Apache-2.0. The right passage was among the first five for 98.4% of the Russian and 99.3% of the English questions, and for 96.8% of Russian questions to an English text; 8B gave 98.9%, 99.2% and 97.2%. On the processor 4B peaked at 5.3 GB and needed 0.4–1.1 s for a question; a book of 300 pages takes 40–80 minutes, computed from samples. 8B was measured once under foreign load: 30 tokens a second against 110, 8.4 GB | Records the choice with these numbers and their limits. The minimum is a computer sold with 16 GB, the exact number comes from [Task 46](46-processing-environment.md). Not measured: a whole book on the processor, a computer with 4–8 cores, a textbook with tables and formulas |
  | The engine of the model on each system | `llama-server` of llama.cpp was tried on Linux x64, on the processor and on a graphics card, where it embedded 14.8 passages a second. The search port calls it [directly](../../../docs/contracts/creation-materials.md#процесс-модели-поиска). There is no official build for a Mac with an Intel processor since December 2026 | What such a Mac gets. Whether a build with support for a graphics card is installed when a suitable card is present, with the processor as the fallback |
  | How each part is installed (MENV-20, MENV-24) | The [contract](../../../docs/contracts/creation-materials.md#learn_environment_changeinstall-processing) follows the owner: ordinary programs for Qdrant and the model, which open no file of the learner; containers for MinerU and faster-whisper where Docker is present, ordinary programs with a fixed minimum of protection where it is not. Only Linux x64 was tried. Qdrant 1.21.0 has no program for Windows on ARM; the official MinerU container is made for NVIDIA (MAT-146) | A table part × system × way with the spare way, or that there is none. For MinerU and faster-whisper without Docker the limits that are named before the consent |
  | Licences (MAT-148) | The code of MinerU 4.5.0 is Apache 2.0 with additional terms, unchanged since 4.2.2. The GGUF file of the vision weights that MinerU loads by default lies in the repository of a third person without a licence; [Task 49](49-local-documents.md) settles it first | For MinerU, each set of weights, FFmpeg, faster-whisper, Qwen and Qdrant: licence, attribution, may it be shipped or only downloaded by the learner. Weights without a clear licence are not shipped |
  | Reading of ready text without the environment (MAT-25, MAT-159, MAT-163) | [unpdf](../../../docs/research/ingestion-technology-options.md) is a candidate for PDF. For a web page the [rule](../../../docs/contracts/creation-materials.md#страница-по-ссылке) was tried on 14 pages: `main` or the only `article`, otherwise `@mozilla/readability` on `linkedom` | One library for PDF, DOCX and PPTX each: inside the plugin, without Python and Docker. PDF: number of pages, text of each page, the share of it that images take. DOCX and PPTX: headings, slides, notes, and the marks of tables, formulas and pictures. Confirms the rule for web pages |
  | Loading a link (MAT-17, MAT-18) | The plugin loads it itself: `ctx.web.fetch` of DSH returns no binary data and cuts HTML at 100,000 characters. Forbidden addresses are [settled](../../../docs/contracts/tools.md#файлы-и-адреса-от-агента) | The limits: size, time, number of redirects; how the address is checked after a redirect and after the name was resolved; how a login page is recognised |

- **Record what the MinerU 4.5.0 test proved,** on one Linux x64 computer: the character error rate of `standard` is 0.6% on a clean Russian scan and 1.8% on a poor one. It invents sentences on tilted pages: on 9 of 12 pages at 1.9 degrees, on none after they were [straightened](../../../docs/contracts/creation-materials.md#выравнивание-страниц) first. `basic` returned no Cyrillic letter on the clean Russian scan and still reported success. MinerU chooses text or recognition once per file: scanned pages inside a PDF with text were lost in every tier. It reports no confidence. Its vision library for Linux contains AVX, FMA and F16C instructions (seen in the file, not run without them). On very coarse scans it writes fluent text with words that are not on the page, also after straightening. An empty page keeps the model busy for minutes. ONNX Runtime has its own telemetry, on by default. Numbers, samples and scripts: the [results of the trial](../../../docs/research/mineru-local-processing.md). Hence the rules that DSH Learn checks every page itself, chooses the way per page, straightens every scan, does not send white pages, stores page by page and marks recognised text (proposals MAT-144, MAT-145, MAT-153, MAT-160, MAT-166, MAT-172–MAT-174).
- **Name the Task for every other number:** the exact minimum of memory, the disk limit of Qdrant and both parts on macOS and Windows, the processor instructions of Qdrant and `llama-server` — Task 46; size of a passage and of a portion, time of a build — [Task 47](47-course-knowledge-base.md); the page thresholds, the time reserve on a slow computer and the instructions of MinerU — [Task 49](49-local-documents.md); size of the speech model, languages, the frequency of frames and the instructions of faster-whisper and FFmpeg — [Task 53](53-local-recordings.md); the limit for large files — [Task 38](38-books-large-files.md).
- Review the proposed contract of the worker and of the store against these decisions. A change goes into the contract in the same pull request.
- Open questions, with the recommendation that applies until the answer: the model of the chat sees the text ([question 2](../../../docs/business-logic/owner-questions.md#вопрос-2), said in every course); withdrawn consent ([question 5](../../../docs/business-logic/owner-questions.md#вопрос-5), results stay, sending stops); large recordings not kept whole ([question 12](../../../docs/business-logic/owner-questions.md#вопрос-12)).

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

## Comments

- 2026-12-24T20:21:01Z — Claimed in `dsh-learn-roadmap-04 spec`, branch `task-dsh-learn-roadmap-04`, base `d344cc807ff3c5d407d8591ec4fca179b874ee58`.
