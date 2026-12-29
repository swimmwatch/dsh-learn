# 46: Install the local material processing environment

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 04, 14, 90

**Issue:** #26

**Status:** claimed

**Sources:** [PRD](../../dsh-learn/prd.md) §13; [processing environment](../../../docs/business-logic/materials.md#среда-обработки-материалов): rules MENV, its [states](../../../docs/business-logic/materials.md#состояния-среды-обработки) and [local processing](../../../docs/business-logic/materials.md#локальная-среда-обработки); contracts [`learn_profile_read:processors`](../../../docs/contracts/creation-materials.md#learn_profile_readprocessors), [environment changes](../../../docs/contracts/creation-materials.md#изменения-среды-обработки), [`learn_stop:processing-environment`](../../../docs/contracts/creation-materials.md#learn_stopprocessing-environment), [worker](../../../docs/contracts/creation-materials.md#рабочий-процесс-обработки) and [knowledge base store](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний); [records of the environment](../../../docs/contracts/entities/materials.md#среда-обработки-материалов); [document ingestion](../../../docs/research/document-ingestion-design.md); [trial of the search](../../../docs/research/knowledge-base-search.md)

**Designs:** none: this Task has no panel screen.

**Owns:** rules MENV; operations `learn_profile_read:processors`, `learn_environment_change:install-processing`, `learn_environment_change:restore-processing`, `learn_environment_change:update-processing`, `learn_environment_change:remove-processing`, `learn_stop:processing-environment`

**Shares:** PRD §13; rules MAT, ENV

**Tickets:** about 5–6.

## Context

The owner chose local processing by default with MinerU for documents, faster-whisper with FFmpeg for speech, the Qwen3-Embedding 4B model for search and a separate Qdrant server (2026-12-24). They form one environment with its own consent, apart from the code practice environment. No Task installed it. All four parts at once exceed the size of one Task, and the first plan needs only two of them: Qdrant and the Qwen model. Nor does anything make the agent offer them: without the offer the first course would be planned with search by words.

## Goal

After one consent DSH Learn installs, starts, checks, updates, repairs and removes the processing environment on the learner's computer. This Task delivers the whole life cycle with the two parts that the knowledge base needs, Qdrant and the Qwen search model; Tasks 49 and 53 add MinerU and faster-whisper with FFmpeg as parts of the same environment.

## Scope

- **The offer.** The onboarding skill of [Task 14](14-onboarding-profile.md) gets this step: in a new course, before the materials, the agent reads `learn_profile_read:processors`. With `choice: 'undecided'` it explains what the environment gives and offers the installation; with `declined` it does not raise it again by itself; on a computer that does not fit it says so once and offers nothing ([order of creation](../../../docs/contracts/creation-course.md), step 5).
- **The life cycle for any part:** consent, DSH permission, download by pinned address and checksum, installation, a real check, measured speed, start on demand, sleep when idle, repair, update, removal, and stopping a change that runs.
- **Two parts, installed only together:** `vector-store` is Qdrant, `search-model` is `llama-server` of llama.cpp with Qwen3-Embedding 4B. Both are ordinary programs first and containers as the spare way (MENV-18, MENV-20). DSH Learn never installs Docker; the learner installs neither Python nor Qdrant.
- **Parts that this version does not deliver.** `documents` and `speech` stay `not-supplied` until Tasks 49 and 53; the question says that they come later. The environment can be `ready` without them. After an update of DSH Learn such a part becomes `missing`, the environment `partially-ready`, and the agent offers to add it.
- **What this Task checks and records:** Learn's compatibility checks, the 4B model's memory minimum, configured threads, context size and idle sleep time, and the Qdrant disk limit. The proposal remains 16 GB of total memory; the check must allow a computer sold with 16 GB when the system reports a little less. Establish the pinned releases' required processor instructions from official release metadata or source, not build names. One ordinary supported integration per owned adapter must verify Learn's actual calls and readiness on the pinned local parts; record the `search-text` timing for eight 700-character texts as part of that ordinary integration, not as a vendor benchmark. Use substitutes for CPU, platform, installation and failure branches; do not run vendor binaries separately under emulators without AVX, AVX2, FMA or F16C, benchmark their speed there, or run both vendor installation routes as a macOS/Windows matrix. Record unsupported and unverified cases separately, without claiming support. Historical observations on one fast Linux x64 computer: the model file was 2.5 GB, peak CPU memory use was 5.3 GB, and a query took 0.4–1.1 s; Qdrant 1.21.0 was a 36 MB download and used about 115 MB when idle. The earlier release sources reported no Qdrant program for Windows on ARM and no official llama.cpp build for Intel Mac; recheck the pinned releases rather than treating those observations as current support claims.

## Business logic

**Actors.** The learner agrees with a button and can stop. The agent explains, asks and reports. The plugin server chooses versions and ways of installation, installs and checks; the agent passes none of them. DSH gives its own permission for the action. No panel screen takes part.

| Rules | What this Task does |
| --- | --- |
| MENV-01, MAT-128 | One environment of four parts. DSH Learn itself installs, starts, checks, updates, repairs and removes it, Qdrant included, even if the learner already runs a Qdrant of their own |
| MENV-02, MAT-53 | Its consent, readiness, repair, update and removal are apart from the code practice environment. Refusing one refuses nothing in the other, in both directions |
| MENV-03, MENV-04, DIAG-36 | The agent offers it while the first course from materials is created, before they are added; the first set-up does not ask. Nothing is downloaded without consent |
| MENV-05, MENV-24 | Before the consent the learner sees each part, its purpose, way of installation, version, download, disk, memory, needed processor instructions, the changes on the computer and what remains without the environment. An unknown value is called unknown. |
| MENV-06, MAT-51 | The consent is a button of a DSH question and holds for the DSH profile. No answer installs nothing and is not a refusal: the agent asks again when the environment is needed. After a refusal it does not return to it by itself |
| MENV-07 | A part is ready only after real work: the model returned a vector of the expected length, Qdrant stored, found and erased a trial point. The base needs both |
| MENV-22, MENV-23, MAT-151 | When the model or Qdrant does not fit this computer, neither is offered nor installed. The agent names the reason once: memory, disk, system or missing processor instructions, which the owner of a virtual machine may have hidden. The course is created with search by words. No repair, no cloud service and no smaller model, 0.6B included, is offered in their place |
| MENV-08, MAT-52, MAT-57 | Without the environment the plugin works and a course can be created: ready text and search by words. The agent says what stays unread, that the search is worse and what installing would change. |
| MENV-18 | Local by default; Docker is one way of installation, not a condition |
| MENV-19, MAT-37 | A missing or broken environment leads to an offer to install or repair it, never to a cloud service |
| MENV-09, KB-16 | The choice can be changed in any chat. As soon as both parts are ready the server builds the bases of drafts, of installed courses (from Task 43 on) and of courses that did not wait for one, by itself ([Task 47](47-course-knowledge-base.md)). For other active courses and unread parts the agent only offers it |
| MENV-10 | On a failure the agent names the part and the reason and offers the repair, which starts only after consent |
| MENV-11 | An update runs on request after the changes were shown. The earlier version works until the new one was checked. The points of Qdrant are carried into a new folder while the old server answers, which needs twice the space for that time |
| MENV-12 | Removal is confirmed with a button after the list of courses that lose their base and the space that is freed. Programs, models and bases go; materials, results, lessons and the code environment stay |
| MENV-14, MAT-54 | Both parts start on demand and may stop when idle. Only the plugin server on this computer reaches them; both receive text and vectors and open no file of the learner |
| MENV-16 | The panel has no button for any of this |
| MENV-21, MAT-145 | A part gets only the settings of DSH Learn; nothing of the learner's environment is inherited, telemetry is off, models are read from the disk |
| MAT-142, MAT-46 | Qwen3-Embedding 4B works on a processor; a graphics card is optional. Speed is measured here, not promised |
| MAT-148 | Only parts and weights whose licence Task 04 cleared are offered |
| MAT-27, MAT-29, MAT-130, MAT-131 | `learn_profile_read:processors` shows for each kind the choice that applies: local unless the learner changed it. It is kept for the profile. Changing it belongs to [Task 55](55-cloud-processing.md) |

Proposals in this section, not confirmed by the owner: KB-16, MAT-57, MAT-131, MAT-145, MAT-148, MENV-04–MENV-07, MENV-09–MENV-12, MENV-14, MENV-16, MENV-21–MENV-24. The other rules are approved.

**Rules of the group in other Tasks.** MENV-13 (a deleted course takes only its base, a leftover goes at the next start of the server), MENV-15 (a lost base is built again) and MENV-17 (what a running operation does during an update or a removal) need bases and operations and come with [Task 47](47-course-knowledge-base.md); for documents and speech MENV-17 is completed by Tasks 49 and 53. MAT-55 and MAT-56 (closed jobs, a result checked before it is published) belong to Task 49.

**States of the environment.** The choice of the learner (`undecided`, `accepted`, `declined`) is a field apart from the state.

| State | Event | New state | What works |
| --- | --- | --- | --- |
| `not-installed` | Consent and DSH permission | `installing` | Ready text, search by words |
| `not-installed` | Refusal, no answer or no permission | `not-installed` | The same |
| `installing` | Every part that this version delivers passed its check | `ready` | Everything delivered |
| `installing` | Some parts passed, others failed | `partially-ready`, with the reason of each | What the ready parts allow; Qdrant or the model alone gives no base |
| `installing` | Stop, restart of DSH or the computer | `stopped` | Checked parts |
| `partially-ready`, `stopped` | Installation asked again | `installing`, only the remaining parts | Checked parts |
| `ready`, `partially-ready` | Qdrant, the model or Docker, if used, does not answer | `unavailable`, part and reason named | The other parts; without Qdrant search by words |
| `unavailable` | Repair confirmed and checked | `ready` or `partially-ready` | By the ready parts |
| `unavailable` | The part answers again and passes its check | `ready` or `partially-ready`, without a consent: nothing was repaired | By the ready parts |
| `unavailable`, `partially-ready` | Repair stopped, failed or interrupted | The state before; repaired parts stay | As before |
| `ready`, `partially-ready` | Update confirmed | `updating` | The earlier version |
| `updating` | New version checked | `ready` or `partially-ready` | By the ready parts |
| `updating` | Stop, error or restart | The state and version before | As before |
| Any installed | Removal confirmed | `removing` | Ready text, search by words |
| `removing` | All erased | `not-installed` | The same |
| `removing` | Error or restart | `removing`; asking again goes on without a second question | The same |

**Edge cases.**

- A foreign program holds the port, perhaps the learner's own Qdrant: `/readyz` and `/health` answer without a key and prove nothing. Ready means that our process lives, refuses a request without the key and answers one with it. Otherwise another port is taken and nothing is written.
- A program that DSH Learn started can outlive a killed DSH. The server keeps its PID, port and path, for a container the name, and ends it before a new start. Two Qdrant servers never open one data folder.
- The learner has `QDRANT__…`, `LLAMA_ARG_…`, `HF_ENDPOINT` or a proxy set: none of it reaches a part.
- A complete download with another checksum is erased, the part fails, and nothing of it is started. An incomplete one is kept after a stop and continued.
- Two chats ask for a change: the first consent wins, the other gets `environment-busy`.
- The end of the agent's turn does not stop a change; only the learner's request does.
- Something changed between question and answer: the agent asks again.
- Enough memory in total and too little free at a start: the parts stay installed, the search goes by words, and the reason asks to close other programs.
- The processor instructions cannot be read before the download: the question says so. A program that the system ends for an illegal instruction gives the reason "the processor lacks instructions" and no offer of a repair.
- A damaged collection keeps Qdrant from starting: the repair puts the data folder aside, and the bases count as lost.

**Different from Stepik.** Stepik runs in the cloud and installs nothing; here the materials stay on the learner's computer, so the tools come to it (MENV-18).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [ProcessingEnvironmentRecord](../../../docs/contracts/entities/materials.md#processingenvironmentrecord) | `state`, `choice`, `parts`, `pendingChange`, `checkedAt` | Stored, one per DSH profile |
| [ProcessingEnvironmentPart](../../../docs/contracts/entities/materials.md#processingenvironmentpart) | `part`, `installation`: `native`, `container` or `null` when there is no way for this system; `state` with `not-supplied`; `version`; `modelName`; `sizeBytes`; `downloadedBytes`; `speed` with `search-text`; `missingRequirements`, the same reason at both parts; `reason` | Stored; each part is written on its own |
| [ProcessingEnvironmentView](../../../docs/contracts/entities/materials.md#processingenvironmentview) | `freeableBytes`, `affectedCourses`, `updateAvailable` | Derived. `affectedCourses` stays empty until Task 47 writes bases |
| [ProcessorsView](../../../docs/contracts/entities/materials.md#processorsview) | `available`, `selections`, `environment`, `consents` | Derived. No row in `selections` means that the local processor of this kind applies |
| Keys and ports of Qdrant and of the model | — | The key of Qdrant lies among the secrets of DSH; ports are chosen at each start. None of them is in a course, a log, an answer or the arguments of a program |
| Data folder of Qdrant, programs, models, images | — | Files outside the folders of the courses, inside the place of this DSH profile. In a container the data lie in its volume |

A change takes effect with **`processing_environment`** and its `pendingChange`, after `confirmations`; then the parts change one by one, and `pendingChange` becomes `null` last. After a restart an installation is `stopped`, an update falls back to the earlier version and data, a repair keeps its state and a removal stays `removing`. Everything here can be installed again; no text of a material lies in this environment.

## Contract

All six are variants of agent tools; the panel has none.

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_profile_read:processors` | Agent | Only `view: 'processors'`; no course | [ProcessorsView](../../../docs/contracts/entities/materials.md#processorsview). A processor that cannot work is listed with `ready: false` and the reason; keys and addresses never | None of its own; a missing environment is the answer `not-installed` | None. Safe to repeat |
| `learn_environment_change:install-processing` | Agent, at the request of the learner; always asks | Only `kind`. Parts, versions and ways are chosen by the server | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome) with `processingEnvironment`: `applied` means started, not finished; `already-applied`; `declined`; `no-answer`; `consequences-changed` | Common errors below. `environment-not-ready` when the model or Qdrant does not fit: neither is installed, and `missingRequirements` names the reason | Records the choice, then installs part by part. An interrupted installation goes on without a second question and with the files it already has; ready parts are not installed again |
| `learn_environment_change:restore-processing` | The same | Only `kind` | The same; all delivered parts ready is `already-applied` | Common errors below. `environment-not-ready` when nothing is installed | Starts or installs only the parts that are not ready, checks the data of Qdrant in place first. A repeat goes on with the part that is not ready |
| `learn_environment_change:update-processing` | The same | Only `kind` | The same; no newer pinned version is `already-applied` | Common errors below. `environment-not-ready` when nothing is installed | Installs the new version beside the old one, checks, then removes the old one. For Qdrant: start the new server on an empty folder, carry over all points with their vectors while the old one answers, compare their number and a trial search, then erase the old folder. No vector is calculated again |
| `learn_environment_change:remove-processing` | The same | Only `kind` | The same; nothing installed is `already-applied` | Common errors below | Erases the data of Qdrant, programs, models and images of this environment. Docker, foreign images and programs and the code environment stay. Cloud choices and consents stay. A repeat goes on without a second question |
| `learn_stop:processing-environment` | Agent, at the request of the learner; no question, because nothing ready is erased | Only `kind: 'processing-environment'`: a profile has one environment and one change at a time | [ProcessorsView](../../../docs/contracts/entities/materials.md#processorsview) with the state after the stop | None of its own. A running removal goes on, and the answer keeps `removing`; when nothing runs, nothing changes | Ends downloads and programs, erases the new Qdrant folder of an update, keeps incomplete downloads, then writes `pendingChange: null` with the state of the table above. A part that passed its check in time stays ready. A repeat returns the current state |

**Common errors of the four changes.** `dsh-learn/precondition-failed` with `environment-not-ready`: act by its `detail`. `dsh-learn/environment-busy` with `pendingChange`: wait for its end, read `learn_profile_read:processors`. `dsh-learn/permission-denied` with `action`: name the setting of DSH, do not go around it. `dsh-learn/confirmation-unavailable`: go on in a chat open in the browser.

**Two answers for one change.** First the learner's consent in a DSH question about `processing-environment-change`, then the permission of DSH through `ctx.approval.request`. Neither replaces the other. Conditions and consequences are checked again after both ([order](../../../docs/contracts/creation-materials.md#изменения-среды-обработки)).

**Downloads.** Programs, models and images come only from the [pins and route decisions of Task 90](90-local-processing-plan.md), with version and SHA-256 checksum, or digest for an image. This Task implements download, verification, installation and the real readiness checks for the two parts; it does not invent fallback pins or treat a planned route as ready.

**Internal contract: the model server** ([section](../../../docs/contracts/creation-materials.md#процесс-модели-поиска)). `llama-server` with the pinned 4B file (`Q4_K_M`, vectors of 2,560 numbers), `--pooling last`, `--offline`, `127.0.0.1`, a free port and a key file that only the owner of the account can read. There is no program of ours around it: the search port of Task 47 calls `POST /v1/embeddings` itself. This Task calls it for the check and the measured speed.

**Internal contract: the Qdrant server** ([section](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний)). Own server, own free port, `host: 127.0.0.1`, API key in its settings file, no gRPC, no CORS, telemetry off, a disk limit. This Task writes only its trial collection; the collections of courses and the search port belong to Task 47.

**For Tasks 49 and 53** the same start serves their [worker processes](../../../docs/contracts/creation-materials.md#рабочий-процесс-обработки): an empty environment, a key file, a chosen port, the check for our own process and the end of one without an owner.

**Lists and streams:** none. The order of `available` is the kind of processing, then the identifier; `consents` go from new to old. The end of a change is read with `learn_profile_read:processors`.

## Dependencies

- Blocking: [Decide how books and large materials are processed](04-material-processing-design.md) supplies the way each part is installed on each system and the licence conditions.
- Blocking: [Onboard a new course in the chat](14-onboarding-profile.md) supplies the onboarding skill, which this Task extends with the offer.
- Blocking: [Pin local processing parts and decide eligible installation routes](90-local-processing-plan.md) supplies verified source metadata and deterministic paired-part route decisions. The offer, consent, runtime installation, profile state and readiness remain here.
- Inherited: [Give the agent tools to read and change courses](13-agent-course-tools.md) supplies the agent tools and the DSH question that asks for consent.
- Related: [Task 31](31-execution-build-consent.md) installs the code practice environment.
- Consumed by Task [47](47-course-knowledge-base.md), extended by Tasks [49](49-local-documents.md) and [53](53-local-recordings.md).

## Acceptance Criteria

- [ ] A learner asks only for a course and does not mention the environment: before the materials the agent offers it with both parts, size, memory and changes, and the learner answers with a button. A refusal, silence, own text and a denied DSH permission leave the computer unchanged; on a computer below the minimum or without the needed processor instructions nothing is offered or downloaded and the reason is named. The course goes on in every case (MENV-03–MENV-08, MENV-22, MENV-23).
- [ ] After consent Qdrant and the Qwen model become ready only when a vector was calculated on the processor and a point was stored and found. A failed part names its reason, and a repair installs only what is missing (MENV-07, MENV-10).
- [ ] A stop, a restart in the middle and a repeat keep the checked parts and continue with the rest and with the files already loaded, without a second question; an update leaves the earlier version with its data, and a removal goes on to its end (MENV-11, MENV-12, `learn_stop:processing-environment`).
- [ ] With trap addresses in the learner's own settings, variables and proxy no part opens a connection out; Qdrant and the model refuse a request without the key and are not reachable from another computer (MENV-14, MENV-21, MAT-145).
- [ ] Removal shows the space that is freed, erases only what this environment brought and leaves materials, Docker and the code environment. A broken environment leads to an offer to repair it, never to a cloud service (MENV-02, MENV-12, MENV-19).

## Testing

- Table-driven tests of the states with fake parts: every row of the table, each change interrupted before and after every write, two chats, a changed condition between question and answer, no permission.
- Tests of the start with a foreign Qdrant on the port, a living process of a killed DSH, a wrong checksum, a broken download, a full disk; memory just below and at the minimum, a computer whose system fits only one part, a processor without the needed instructions, and a program ended by an illegal instruction.
- One ordinary real connection per owned readiness adapter to the pinned local parts on a disposable environment. Verify Learn's call and normal result: calculate a vector, store and find a point, and recognize readiness only after those checks pass. Record the actual platform and versions. Do not run a separate vendor installation, update, removal or ISA matrix.
- Use substituted installers, platform/CPU checks and child processes for both installation routes and their errors, interruption, a collection kept through update, and removal. Cover missing AVX, AVX2, FMA and F16C and the illegal-instruction exit through the owned check and failure mapping, not by retesting both vendor binaries. Exercise Learn's [closed-environment](../../../docs/contracts/creation-materials.md#закрытая-среда-процесса) invocation for both parts and routes, including trap settings, loopback and authentication arguments. Use platform substitutes for Docker Desktop availability and Windows process termination. A required check that cannot run is blocked; do not claim support for an untested system.
- On the disposable stand with a real model, in new chats whose first message only asks for a course: the offer appears before the materials, and it does not appear with the step taken out of the skill. Then refuse, install, stop, continue and remove. Run `pnpm run check`.

## Out of Scope

Building and searching a base belong to [Build the course knowledge base and search it](47-course-knowledge-base.md), MinerU to [Read documents and scans on this computer](49-local-documents.md), faster-whisper with FFmpeg to [Read audio and video on this computer](53-local-recordings.md). Choosing a cloud processor and its consent belong to [Process materials in a cloud service on request](55-cloud-processing.md), the environment that runs code to [Choose and install the optional execution build](31-execution-build-consent.md).

## Preparation

### Facts from the project

- **Product and design.** [PRD §13](../../dsh-learn/prd.md#13-отложено-в-technical-design) (476–486)
  points to the [technical design](../../dsh-learn/technical-design.md#12-обработка-учебных-материалов)
  (451–489); the [December 24 decisions](../../../docs/business-logic/README.md#решения-от-2026-12-24)
  (73–81) supersede earlier deferrals in [OCR-Q1–Q14](../../../docs/research/document-ingestion-design.md#ответы-первого-раунда)
  (11–37). DSL-46 contributes to [PRD §11](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части)
  scenarios 1, 11 and 13 as a prerequisite for search and as the chat-only fallback; scenario 22
  constrains private-source disclosure, not installation. Scenarios 23–30 concern the separate
  code-practice environment. The [design package](../../design-remaining-2084/coding-agent-current/README.md#что-читать)
  (7–13) and [screen index](../screens.md#requirements-with-an-interface-and-no-screen) (80–98)
  assign no DSL-46 screen, component sheet or board. MENV-16 and the Task agree: existing DSH chat
  and questions, no panel control. No boards to export, board components to defer, or SDK component
  gaps for this Task. The later document and speech work (49 and 53) is not a deferred board part.
- **First course, not first set-up.** [DIAG-36](../../../docs/business-logic/onboarding-and-diagnostic.md#диагностика-вне-нового-курса)
  (221), the [creation order](../../../docs/contracts/creation-course.md) (35), and the shipped
  [onboarding skill](../../../packages/learn/src/host/authoring/agent/course-onboarding.ts#L11-L29)
  distinguish initial practice choice from the new processors read before materials. The offer
  follows an eligible pair and `undecided`; an explicit decline is remembered, no answer is not a
  decline, and incompatibility is explained once without blocking course creation. The installers
  never receive model-selected versions or routes. The [processors read](../../../docs/contracts/creation-materials.md#learn_profile_readprocessors)
  (20–49) is profile-wide, safe to repeat and exposes neither keys nor addresses. The record and
  projections are in [materials entities](../../../docs/contracts/entities/materials.md#среда-обработки-материалов)
  (960–1071, 1263–1319). `documents` and `speech` are `not-supplied`; the shipped pair can be `ready`
  without them. The real search port, collections and automatic knowledge-base building belong to
  DSL-47; cloud selections and consent management to DSL-55.
- **Eligibility and pin source.** [DSL-90's canonical plan](../../../docs/contracts/local-search-installation-plan.md)
  (3–65, 67–110) is the sole source: Qdrant `v1.21.0`, llama.cpp `b13683` and the official
  Qwen3-Embedding-4B `Q4_K_M` weight at the recorded revision, with exact addresses and checksums or
  digests. Native first; container or mixed only for an explicitly approved and eligible pair.
  The current inventory confirms no complete eligible pair and no approved container or mixed
  fallback. It records no native Qdrant for Windows ARM64 and no native `llama-server` for Intel
  macOS; other candidates are not support claims. The [install contract](../../../docs/contracts/creation-materials.md#learn_environment_changeinstall-processing)
  (2344–2360) explicitly supersedes this Task's old unknown-instruction wording at line 99 for the
  search pair: unknown required facts mean no offer; unknown descriptive values can be named.
- **Decision and recovery.** [Common changes](../../../docs/contracts/creation-materials.md#изменения-среды-обработки)
  (2300–2333) and [DSH question](../../../docs/contracts/conventions.md#вопрос-dsh) (519–549) define
  a learner button, separate native DSH permission and rechecks after both. No download before both
  and the deciding write; own text or silence does not authorize anything. The install contract
  retains `declined` as the learner's choice, not a component change. `confirmations` comes before
  `processing_environment` with `pendingChange`; `applied` means started, not ready. One change per
  profile, no panel event; checked parts are recorded singly and `pendingChange` clears last.
  [Restore, update, removal and stop](../../../docs/contracts/creation-materials.md#learn_environment_changerestore-processing)
  are specified in lines 2476–2488, 2592–2604, 2717–2729 and 2833–2859. Stop or restart preserves
  completed checks and resumable partial downloads, rolls an unfinished update back to the old
  version, and does not undo a removal already started. Update copies Qdrant points and vectors to
  a new directory, checks count and a trial search before dropping the old copy; no re-embedding.
  Removal affects only owned components and derived Qdrant data. For damaged Qdrant data, confirmed
  restore checks in place first and sets aside the damaged store; rebuilding course bases is DSL-47.
- **Trust boundary and proof.** [Closed process](../../../docs/contracts/creation-materials.md#закрытая-среда-процесса)
  (3028–3048, 3224–3235), [model process](../../../docs/contracts/creation-materials.md#процесс-модели-поиска)
  (3237–3260), [Qdrant](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний)
  (3401–3415, 3465–3474), and [integration rules](../../../docs/INTEGRATIONS.md#credentials-files-and-diagnostics)
  (31–42) require empty-by-default environments, offline model, loopback and owner-only key files,
  no inherited proxy/settings, and ownership checks before calls or cleanup. Public health endpoints
  do not prove identity. The authenticated model check must return finite 2,560-value vectors;
  Qdrant must write, find and delete a trial point, not touch user collections. The
  [search trial](../../../docs/research/knowledge-base-search.md#speed-and-memory-of-the-model)
  (63–108, 131–153) and [technical design](../../dsh-learn/technical-design.md#что-ещё-проверяется)
  (470–474, 505–513) document one Linux x64 trial, not a support matrix, measured minimum or promise.
- **Persistence boundary.** [Persistence](../../../docs/contracts/entities/persistence.md#storestaterecord)
  (45–67, 198–208, 279–288), [native write scopes](../../../docs/ARCHITECTURE.md#native-write-scopes)
  (178–182), [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#публикация-и-восстановление)
  (5–9) and the [adaptation register](../../dsh-learn-roadmap-54/map.md#adaptation-register)
  (47–71) keep native acknowledgement, the profile lock and the generation fence in common
  storage. An unknown deciding-write result is neither success nor rollback; read after reopen
  before retry. Unknown generation or ownership prevents cleanup or stamping. The
  [parallel plan](../../../docs/agents/milestone-2-parallel-plan.md) (40–44) requires integrating
  the preceding merge before allocating a generation.

### Decided by Dot

- Apply the existing MENV-04–07, MENV-16, MAT-57 and MAT-131 recommendations to this slice:
  continue the course with ready text and word search when no eligible pair exists; distinguish
  no answer, refusal and denied permission. Use the existing chat question, tool and approval
  boundaries, with no panel control, extra prompts or event stream. MENV-09/KB-16 do not pull DSL-47
  knowledge-base building into this Task.
- Apply MENV-05/22–24 and MAT-148 within the DSL-90 boundary: check required platform, processor,
  total memory and disk facts before offering both parts, allow for the OS reporting less on a
  nominal 16 GB computer, and treat temporarily low free memory separately at start. The 16 GB
  target is a policy proposal, not a benchmark result. Confirm exact requirements from release
  metadata or source, not build names; leave version-specific resource limits and evidence to
  the specification and verification. Do not select GPU, emulation, another model, cloud or an
  unapproved image if the facts do not close a pair. This avoids downloads on a machine that
  cannot use the pair and does not mistake a plan, permission or consent for readiness.
- Apply MENV-10–12/14/21 and MAT-145: reuse the profile change and recovery sequence, disclose
  native residual filesystem access before consent, and keep settings and keys private. Repair
  only after consent for real changes; recovery of a simply unavailable service may recheck it
  without repair. Keep old data until an update checks out; resume only a confirmed removal of
  owned data. These are existing safeguards, not new permissions or cleanup policy.
- Keep the required real adapter and chat checks distinct from controlled tests. Use substitutes
  for routing, failure, interruption and installer branches, not as evidence of actual runtime
  readiness. Time eight 700-character texts as part of the one ordinary model adapter run, not
  as a vendor benchmark. Real installation and the positive chat scenario require a documented
  eligible pair and an authorized compatible disposable environment off the Worker; neither
  has been established here. Preserve these gates and report them as blocked if still unavailable
  at verification; do not make a one-part install, skip the checks or infer platform support.

### Owner answers

- 2026-12-28 — Use the exact merged DSL-90 pins and route contract with no unapproved fallback. No
  real installation on the Worker. Permanent stand (43181) migration is deferred to acceptance.
- 2026-12-28 — DSL-48 owns `gap_decisions`, the next shared inventory/recovery generation and the
  overlapping files. DSL-46 may prepare disjoint work; defer shared `native-domain.ts`,
  `generation-history.ts`, inventory and recovery integration edits until DSL-48 merges. Select the
  next generation only on fresh `main`; never rewrite a published generation or commit.
- No further owner product decision is needed for preparation. The unresolved facts concern
  eligibility and where the required real checks can run, not permission to change the policy.

## Comments

- 2026-12-28 — Claimed DSL-46 on `task-dsh-learn-roadmap-46` from approved `main`
  `5a5547d23215209146aa221188025f54175ede5f` (PR #160). Issue #26 was first ready, sixth in the
  queue. DSL-04, DSL-14 and DSL-90 were resolved and their issues closed. No duplicate branch;
  two active runs before the claim.
- 2026-12-28 — Scope preflight: project sources, GitHub repository and board permissions, and the
  public release and weight metadata were accessible. `pnpm install --frozen-lockfile` passed.
  DSL-46 consumes the [exact DSL-90 pins and paired route contract](../../../docs/contracts/local-search-installation-plan.md)
  for the onboarding offer, consent and local Qdrant/Qwen pair lifecycle through stop, recovery,
  update and removal. Unknown required facts rule out an offer; DSL-90 approves no container pair.
  The workflow already authorizes later disposable-stand checks with `dt-gateway/gpt-6.1-terra`
  through `pnpm run stand start --with-model`. No weight download, vendor or stand run, new paid
  access, or deployment is needed for Claim; live access and runtime readiness were not exercised.
- 2026-12-28 — DSL-48 owns `gap_decisions`, the next storage generation and shared inventory,
  including `native-domain.ts` and `generation-history.ts`. DSL-46 may prepare and implement
  disjoint work, but defers shared edits and generation allocation until DSL-48 merges. Use the
  next fresh generation then; do not rewrite published history.
- 2026-12-28 — Model and effort pairs confirmed against the workflow and available catalogue:
  ordinary `openai-codex/gpt-6.2-sol` high; complex `openai-codex/gpt-6.2-sol` xhigh;
  implementer `openai-codex/gpt-6.2-sol` high; reviewer `openai-codex/gpt-6.2-sol` xhigh;
  researcher `openai-codex/gpt-6.1-terra` medium; simple `openai-codex/gpt-6-luna` low.
  The owner confirmed `openai-codex/gpt-6.2-sol` high for the next Session.
- 2026-12-28 — Preparation only. Dot confirmed Claim `openai-codex/gpt-6.2-sol` high (ordinary)
  and Preparation `openai-codex/gpt-6.2-sol` xhigh (complex). Researcher requested:
  `openai-codex/gpt-6.1-terra` medium ×1; no implementer, reviewer or simple-role delegation.
  No installation, stand run, storage changes or implementation.
- 2026-12-28 — Dot directly read and auto-approved the full [specification](../../dsh-learn-roadmap-46/spec.md)
  at `46b7ce7222debc7ae8fee0b0fb4518089452cd18`: 22 stories, D1–D6, PRD mapping and no boards.
  Cut uses confirmed `openai-codex/gpt-6.2-sol` xhigh; no subagents. The [ticket map](../../dsh-learn-roadmap-46/map.md)
  separates independent implementation from the post-DSL-48 storage gate. No implementation or live
  verification took place; the plan awaits Dot's readback before implementation.
- 2026-12-28 — Dot read and approved the map and all 15 tickets at
  `8c47c57022f372d2be0994c0e0792cbc02778efe`. Confirmed Sol xhigh for Cut and Sol high for Group 1.
  [Group 1 outcome](../../dsh-learn-roadmap-46/map.md#group-1-result): 7/15 tickets resolved, both
  review axes clear of major and critical findings, required offline checks passed. Live evidence
  remains blocked; nothing is visible to the learner yet. Group 2 did not start.
- 2026-12-28 — [Group 2 independent outcome](../../dsh-learn-roadmap-46/map.md#group-2-independent-result):
  tickets 08–12 resolved, 12/15 total. Both review axes closed their major findings and the final
  offline checks passed. Ticket 13 still waits for the DSL-48 merge on fresh `main`; no shared
  generation or runtime/stand changes were made.
- 2026-12-29 — The previous DT Gateway turn failed during compaction before executing the step;
  the owner confirmed its pending prompt was removed. The exact provider error was not visible.
  For this turn the owner confirmed `openai-codex/gpt-6.2-sol` high instead, with no change to the
  model or effort. Ticket 13 used `dt-gateway/gpt-6.2-sol`: high for one implementer and one
  correction implementer, xhigh for two reviewers. Targeted checks reused the same reviewers;
  no role needed a provider fallback. DSL-48's merged inventory was integrated before assigning
  generation 11. Earlier groups were not rerun or reopened.
- 2026-12-29 — [Storage group outcome](../../dsh-learn-roadmap-46/map.md#group-2-storage-result):
  ticket 13 resolved, 13/15 total. Both review axes and corrected local checks passed. The next
  group is 14; 15 is still blocked on 14. No product or stand changes were deployed.
