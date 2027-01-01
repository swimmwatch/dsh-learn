# 47: Build the course knowledge base and search it

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 46, 48

**Issue:** #27

**Status:** resolved

**Sources:** [PRD](../../dsh-learn/prd.md) §5.4, §7.4; [course knowledge base](../../../docs/business-logic/materials.md#база-знаний-курса): rules KB; [plan and modules](../../../docs/business-logic/plan-and-modules.md): PLAN-49, PLAN-50, MOD-47, OP; [teacher help](../../../docs/business-logic/teacher-help.md): TEACH-70; contracts [`learn_material_read:search`](../../../docs/contracts/creation-materials.md#learn_material_readsearch), [`learn_preview:knowledge-base`](../../../docs/contracts/creation-materials.md#learn_previewknowledge-base), [`learn_work_start:knowledge-base`](../../../docs/contracts/creation-materials.md#learn_work_startknowledge-base), [`learn_course_read:operations`](../../../docs/contracts/creation-course.md#learn_course_readoperations), [`learn_stop:operation`](../../../docs/contracts/creation-course.md#learn_stopoperation); [store](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний), [how a base is built](../../../docs/contracts/entities/materials.md#как-строится-база); [trial of the search](../../../docs/research/knowledge-base-search.md)

**Designs:** none: this Task has no panel screen.

**Owns:** rules KB; operations `learn_course_read:operations`, `learn_material_read:search`, `learn_preview:knowledge-base`, `learn_stop:operation`, `learn_work_start:knowledge-base`

**Shares:** PRD §5.4, §7.4; rules MAT, MENV, PLAN, MOD, TEACH, OP, AGENT

**Tickets:** 14; [groups and blocking edges](../../dsh-learn-roadmap-47/map.md#groups-and-blocking-edges).

## Context

The owner decided on 2026-11-15 and 2026-12-24 that the knowledge base is built from the supplied materials while the first course is created. Building it is the first long operation of the product, so the shared record of an operation, its reading and its stop are needed here.

[Task 48](48-add-materials.md) supplies read fragments. [Task 46](46-processing-environment.md) ships the rule for the Session agent to prepare and verify needed tools; it does not install Qdrant or Qwen3-Embedding 4B. Task 48's native stored-text route still contains the separate disclosure gate that the owner removed from the contract on 2026-12-29.

## Goal

While a course is being created, its read materials become a knowledge base that the plan, module preparation and the teacher search by meaning. The plan waits for the base; the learner sees the state of the build, can stop it and can choose not to wait.

## Scope

- **The build.** As part of the course request, the Session agent follows [Task 46](46-processing-environment.md) and the [course material tools rule](../../../docs/agents/task-description-template.md#course-material-tools). Once read fragments and both tools are ready, it embeds the fragments with local Qwen3-Embedding 4B and stores them in Qdrant without asking again to build the draft. It uses direct commands and preserves progress in the course operation; the plugin neither provisions tools nor starts a detached build when the Session is absent.
- **What the learner hears while the plan waits.** The onboarding skill of [Task 14](14-onboarding-profile.md) gets this step: the agent says once what the plan waits for, about how long it takes on this computer, and that the plan can be made without waiting. While the environment is installed it names the loaded volume and promises no time.
- **Search boundary.** Keep the product search interface and filter by the authorized course and eligible versions before searching. The agent starts Qdrant and `llama-server` as needed and follows the skill's direct commands for embeddings, indexing and querying. Do not expose service details or vectors in course results or add a plugin process manager.
- **Search by words** in the saved text, as the fallback. It is not a first delivery instead of the base (MAT-129); on a computer below the minimum it stays (MAT-151).
- **Native material reads.** With the provider the learner connected or selected in DSH, return authorized course text, search results and material continuations through the normal tool route, local or external, without a separate consent dialog, record, fingerprint, recipient proof or special transport. Remove the obsolete Task 48 gate. Retain the existing course, conversation, version and ownership checks, result validation, native permissions and cursor isolation. An absent provider route does not authorize another endpoint.
- **The shared long operation:** its record, its four states, its reading in any chat and its stop. This Task fills it for the kind `knowledge-base`; Tasks [17](17-prepare-module.md), [18](18-long-preparation.md), [42](42-export-course.md), [43](43-import-course.md) and [49](49-local-documents.md) use it for theirs.
- **What this Task checks and records:** the proposed numbers of a passage and a portion, the measured build rate for an ordinary material and the corresponding estimate for a 300-page book (the earlier calculation was 40–80 minutes on a fast laptop), and the quality on the fixed questions. An estimate is not a second vendor benchmark.
- **A cloud search model is not in this Task.** Choosing a configured processor, its costs and unknown outcomes belong to [Task 55](55-cloud-processing.md) (MAT-143).

## Business logic

**Actors.** The Session agent prepares and calls the local tools and names what was not searched. The plugin owns course and operation records, the eligible search scope and the disclosure boundary. The learner sees the state in the chat, stops and continues.

| Rules | What this Task does |
| --- | --- |
| KB-01, KB-02, PLAN-49 | Every course made from materials has a base, from the first course on, built after reading and before the plan rests on it. It grows with each material that is read |
| MAT-16 | Only versions of this course's materials enter it: no conversation, no answer, no generated lesson |
| MAT-137, MAT-128, MAT-142 | Search by meaning, through vectors of the local Qwen model in our own Qdrant |
| KB-23 | A passage is a fragment as [Task 48](48-add-materials.md) cut it, up to 700 characters. The port divides a longer one, which comes back whole and once |
| KB-03, MAT-94 | Each passage has its text, material, version, result, place and the mark "verbatim" or "derived"; a found one always comes with them |
| KB-04, KB-12, MAT-50 | Unread parts do not enter the base, which is then partly ready. An answer says how the search was done and which parts were not searched. A found passage does not prove that the document was read completely |
| KB-21 | A draft searches the current versions of all materials that are not excluded, also the agent's candidates; an active course those of its approved and recorded materials. A version that the learner has not accepted stays out, and so does a subtitle file whose text already stands in its video |
| KB-05, KB-07 | One base, one model for its passages and its questions. Another model means a new base; the earlier one answers until the new one is finished. If its model can no longer answer, search by words applies |
| KB-06, MAT-117 | An added or excluded material, a newly read part or an accepted version changes only what is different. The whole index can be built again from the saved results |
| KB-08 | A build or a finished base changes no plan, module, link or quote: a link leads to the version of a material, never to a passage of the base |
| KB-09, PLAN-50 | `missingForPlan` names `knowledge-base` while the base is built, could be built and was not begun, or its environment is being installed with the learner's consent — not when either was stopped or failed, or the environment is missing, refused or not possible here. Additions of places that the learner decided to go on without do not count |
| PLAN-50, OP-06 | The message of the Scope while the plan waits; the time is an estimate. Not waiting is `withoutFullBase` of [Task 16](16-plan-from-sources.md). It does not stop the work, but does not create a background executor either |
| KB-10, OP-09, OP-12, OP-13 | After a stop, an error and a restart the finished passages stay. Only the rest is built, and only when the learner asks. After any stop or failure a new material starts no build either: it joins the rest, and the agent offers to continue |
| KB-11, MOD-47, TEACH-70 | One search serves the plan, module preparation, the check of facts and the teacher |
| MAT-93, KB-18, AGENT-19 | The search is limited to one course and its versions before it starts, not by dropping results after it. The same material in two courses gives two bases |
| KB-13, KB-14 | Closeness is not reported as truth. The agent reads around a passage before relying on it. "Not found" is said as "not in the places that were found"; the agent tries other words and looks at the section |
| MAT-129 | Search by words covers the read content that the base does not hold yet. The agent says once how it searches, why, and what would help |
| MAT-130, KB-16 | The model is known before the first build: the local one, chosen for the profile. No question is asked |
| KB-17, MAT-37 | A failure of the local model moves nothing to a cloud model |
| MENV-09 | After setup the agent can build the current draft or update a course approved with `withoutFullBase` in its [plan version](../../../docs/contracts/entities/course.md#planversionrecord). It says what it did. For another active course without a base, it offers to build one and waits for the learner's request |
| MENV-13, MENV-15, MENV-17 | Deleting a course removes only its base. If Qdrant is unavailable, the course is still deleted and its base is cleaned up when next accessible. Report confirmed loss of a local base and offer recovery, for example from saved results; do not rebuild before the learner decides. Tool changes must not lose published portions or restart an interrupted build unasked |
| OP-01–OP-05, OP-22, OP-25 | Four states, readable in any chat with the course; known counts, no percentage; a cost only for a cloud service (Task 55); ready content stays usable |
| OP-08, OP-10, OP-11, OP-31 | A stop needs no further question and erases nothing. After a restart nothing is shown as running that nobody runs |

Proposals in this section, not confirmed by the owner: KB-03–KB-10, KB-12–KB-14, KB-16, KB-17, KB-21, KB-23, MAT-93, MAT-129, MENV-09, MENV-13, MENV-15, MENV-17, OP-09–OP-11, OP-22, OP-25, OP-31, PLAN-50. The other rules are approved.

**Rules of the group in other Tasks.** KB-15 (support from model knowledge is marked) in [Task 16](16-plan-from-sources.md), [Task 17](17-prepare-module.md) and [Task 20](20-teacher-help.md); KB-19 and KB-20 (the base of an installed course) in [Task 43](43-import-course.md); the cloud part of KB-16 and KB-17 with MAT-97 in [Task 55](55-cloud-processing.md). The other rules OP concern modules and belong to Tasks 17 and 18.

**States of the base.** One per course, calculated; the first matching row applies.

| State | When | How the agent searches |
| --- | --- | --- |
| `none` | No base, nothing read, or no passage stored and no build running | By words |
| `building` | The first build runs | By meaning in the stored passages, by words in the rest; only by words until the first is stored |
| `failed` | The last build ended with an error, the reason is named | The same |
| `outdated` | A version, a result or the model changed and the rebuild is not finished | By meaning in the passages that still apply, by words in the new content |
| `partly-ready` | Some read passages are not stored yet, or there are unread parts | The same; unread parts are not searched at all |
| `ready` | Everything read of the current versions is stored | By meaning |

**States of the build.**

| State | Event | New state |
| --- | --- | --- |
| None | The agent has read material and usable tools for the current draft or a course approved with `withoutFullBase`. [Task 43](43-import-course.md) adds the import flow (KB-19). For another active course the first build needs a preview and request; later materials join as the agent processes them | `running` |
| `running` | No portion is left | `done` |
| `running` | The learner stops it; DSH restarts; the plugin is disabled; the environment is removed | `stopped` with the reason |
| `running` | The model or Qdrant does not answer; the disk is full | `failed` with the reason |
| `stopped`, `failed` | The learner asks to continue, after a preview | `running`, only the missing passages |

**Edge cases.**

- New content arrives while a build runs: it waits for the end and is added by the next one. A second chat gets the running one.
- An excluded material leaves the search at once, its passages with the next build; if it returns earlier, nothing is calculated again.
- Two equal paragraphs on one page are two passages.
- A restart between storing and recording a portion: the port says whether it is complete, and it is not calculated twice.
- The collection is gone or smaller than recorded: the real number is taken over and the state changes.
- Memory is not enough for reading and the model together: the build waits, search goes by words with its reason.
- Nothing was read: an empty answer with the gaps, not an error.
- The computer is too slow for one text in the time limit: the build is `failed`, the reason says so, and the plan goes on by words.
- The course is deleted during a build: the portion is dropped.

**Different from Stepik.** On Stepik the author writes the lesson, and the help pages we read know no link to a version of its source. Here every lesson and answer names a place in the learner's own material (PRD line 150).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [KnowledgeBaseRecord](../../../docs/contracts/entities/materials.md#knowledgebaserecord) | `baseNumber`, `model`, `sources` with `resultNumber`, `fragmentCount`, `indexedCount`, `operationId`, `completedAt` | Stored. At most two per course: the one that answers and the one being built with another model |
| [KnowledgeBaseView](../../../docs/contracts/entities/materials.md#knowledgebaseview) | `state`, `model`, `sources`, `operationId`, `expectedSeconds`, `reason` | Derived from the record, the operation and the current versions |
| [KnowledgePointPayload](../../../docs/contracts/entities/server-only.md#knowledgepointpayload) | `versionKey`, `resultNumber`, `position`, `fragmentKey`, `textStart`, `fragmentKind`, `batchId` | In Qdrant with the vector, without the text. Can be built again |
| [OperationRecord](../../../docs/contracts/entities/changes.md#operationrecord) | `kind`, `subject`, `starts`, `state`, `stopReason`, `failure`, `processingCounts`, `actualCost`, `outcome`, `finishedAt` | Stored for every kind of long operation. `processingCounts` is calculated from the parts again at each start |
| [ProcessingPartRecord](../../../docs/contracts/entities/materials.md#processingpartrecord) | `processingKind: 'search-data'`, `fragmentRange`, `state`; `sends` stays empty for the local model | Stored, one per portion |
| `missingForPlan`, `operations` of `learn_course_read:course` | `knowledge-base`; the unfinished operations | Derived, filled by this Task |

A build takes effect with **`operations`**, a portion with its **`processing_parts`** after the passages were stored, the finished base with **`knowledge_bases`** ([order](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда)). One base is one Qdrant collection; the record in SQLite decides which one answers.

## Contract

All five are variants of agent tools; the panel has none.

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_material_read:search` | Agent in the authorized course chat, through its normal DSH provider route | Required: `courseId`: one course; `query`: 1–200 characters after trimming. Optional: `materialId`: a material of the searched set, default all; `fragmentKind`: `verbatim` or `derived`, default both; `limit`: 1–50, default 20 | [MaterialTextPage](../../../docs/contracts/entities/materials.md#materialtextpage): `fragments` with `foundBy`, `searchMode` `meaning` or `words`, `knowledgeBase` with the reason and what is not stored, `gaps`; `nextOffset` is always `null` | `dsh-learn/entity-not-found`: the material is excluded or foreign, read the list. `dsh-learn/content-unavailable`: the saved text cannot be read, search the others | None. A repeat uses the same addressed access and current eligible scope. Without Qdrant or the embedding model the search goes by words and says why; it never switches to a cloud search processor |
| `learn_preview:knowledge-base` | Agent, before it continues, repeats or rebuilds; not needed for the ordinary build | `courseId`, required. The server decides what is built and with which model | [ProcessingPreview](../../../docs/contracts/entities/materials.md#processingpreview): `materials` that are not stored completely, one entry in `recipients`, `scope`, `expectedSeconds` from the measured speed, `failedChecks`: `nothing-to-process`, `processor-not-ready`, `processor-not-selected`. For the local model `confirmationRequired` is `false` | None of its own: a condition that is not met is in `failedChecks` | None. Each call gives a new preview for this conversation; it dies with a restart or a changed basis |
| `learn_work_start:knowledge-base` | Agent, on request | `courseId`, `previewId`, both required | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome): `applied` with the running operation and `confirmationId: null`; `already-applied` with the running or finished one. The other results come with the question of Task 55 | `dsh-learn/preview-outdated`: new preview. `dsh-learn/precondition-failed` with `failedChecks`. `dsh-learn/processor-unavailable`: `reason` names the model or Qdrant. `dsh-learn/confirmation-unavailable`: only with a question | Writes `processing_parts`, for another model a new `knowledge_bases`, then `operations`. The agent runs the local commands. A repeat with the same `previewId` starts nothing, also after a restart |
| `learn_course_read:operations` | Agent, in any chat | All optional: `courseId`: without it only installations that have no course yet; `moduleId`: only with `courseId`; `operationId`: fills `details`; `offset`: from 0, default 0; `limit`: 1–50, default 10 | [OperationPage](../../../docs/contracts/entities/changes.md#operationpage): `items` without parts, `total`, `details` with the unfinished parts; `allowedActions`: `stop` for a running one, `resume` for a stopped or failed build, none for a finished one | `dsh-learn/entity-not-found`: read without `operationId` | None. Safe to repeat; shows the outcome of a lost start |
| `learn_stop:operation` | Agent, at the request of the learner, from any chat | `courseId`, `operationId`, both required | [OperationEndResult](../../../docs/contracts/entities/changes.md#operationendresult): the operation in `stopped` with the reason `learner`; `queue` is `null` for a build | `dsh-learn/operation-state-conflict`: already finished or closed, say so | Writes `operations`. Finished portions stay. A stopped or failed operation comes back as it is. No question |

**The build itself.** Compare the searched set with `sources` and take only missing passages. For each portion, record work, request embeddings and write vectors with the skill's commands, then record the completed portion and `indexedCount`. Keep stable point identifiers so repeats overwrite. Apply the model instruction only to queries. A different instruction means a different base.

**Portions and recovery.** Keep calls bounded and reduce the portion on timeout; if one passage cannot complete, report the failure and keep ready portions. When using the store again, reconcile its counts and pending course cleanup against the saved records. Filter by version in the query, not after it. Use the [storage and failure rules](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний) without a service startup hook or a new watcher.

**Lists.** Passages: those found by meaning first, then those found by words, the best on top, last by `materialId` and `position`. There is no paging and no closeness value. Operations: unfinished ones first, then the others, newest first by `createdAt`, last by `operationId`; a page behind the end is empty with the right `total`.

**Events:** none; the panel shows no base. The agent reads `learn_course_read:operations` for the progress and `learn_material_read:list` for `state`, `sources` and `expectedSeconds`.

**Used and extended operations.**

- `learn_material_write:add` and `learn_material_write:update` (Task 48): after reading, the agent adds eligible fragments to the base. Excluded materials leave the search immediately. `learn_material_read:list` gets the real `knowledgeBase`.
- `learn_material_read:text` and its `more` continuation (Task 48): remove only the extra disclosure gate. Keep addressed placement, version and integrity checks, answer limits, and material-only, same-conversation continuation.
- `learn_course_read:course` (Task 13): `missingForPlan` and `operations`. `learn_discard:course` (Task 13): `removeCourse`.

## Dependencies

- Blocking: [Task 46](46-processing-environment.md) supplies the course skill rule for preparing missing dependencies, not an installer or processor lifecycle.
- Blocking: [Add course materials in the chat and see what was read](48-add-materials.md) supplies the read fragments with material, version and place.
- Consumed by Tasks [16](16-plan-from-sources.md), [17](17-prepare-module.md) and [20](20-teacher-help.md) for the search and [18](18-long-preparation.md) for the operation. Extended by Tasks [49](49-local-documents.md), [53](53-local-recordings.md), [38](38-books-large-files.md) and [40](40-source-versions.md): they fill the same base.

## Acceptance Criteria

- [ ] In a course creation Session the agent builds the draft's base without a separate build request when read fragments and tools are ready, whichever came last. `missingForPlan` shows `knowledge-base` while the plan waits, not when ready, stopped, failed or unavailable. Embeddings and indexing remain local (KB-01, KB-02, KB-16, MENV-09, PLAN-49, PLAN-50).
- [ ] The right passage is among the first five for at least 90% of the questions of each fixed set: at least 1,071 hits out of 1,190 each for Russian and English, with material, version and place (MAT-94, MAT-137). The [independent Astra review](../../dsh-learn-roadmap-47/spec.md#t4-independent-benchmark-review) checks the retrieval implementation and exact evidence before completion. A normal DSH chat using a learner-configured provider reads authorized text, including `more`, and receives search results without a separate consent gate or new transport.
- [ ] A search never returns other-course passages, excluded materials or proposed versions, and names the unread and not yet indexed parts. If the pair is unavailable, words search still returns eligible read text with one explanation and no cloud search processor (KB-09, KB-12, KB-14, KB-17, KB-18, KB-21, MAT-93, MAT-129). A foreign material or version, unauthorized course/conversation, stale or foreign cursor, and missing or altered stored content do not release text. No attempt is routed to an unconfigured endpoint.
- [ ] While the plan waits, the agent says once what it waits for, the estimated time and that waiting is not needed. The learner stops the build from another chat; after that, a killed process or a restart, confirmed passages stay, nothing continues by itself, and continuation calculates only the rest without duplication (KB-10, PLAN-50, OP-08–OP-13, `learn_stop:operation`).
- [ ] A new material adds only its own passages; another model builds a second base while the first one answers. When ordinary use confirms that a previously indexed collection is absent, tell the learner and offer recovery, for example from saved results; rebuild only after the learner decides. Deleting a course removes its collection when the store is accessible. Explain affected courses before any tool action that would remove their bases (KB-06, KB-07, MENV-12, MENV-13, MENV-15).

## Testing

- One ordinary real connection per owned adapter to the pinned local model and Qdrant: embed a known passage, store it and find it through Learn to verify our arguments and readback. Use substitutes for each remaining method and failure-table row, equal paragraphs, a long fragment, a version filter, and a repeated portion; do not rerun this matrix against the vendors.
- Service tests on a temporary store: every state of the base and of the build; an interruption before and after each write; two chats; exclusion and return; a video with a subtitle file, found once; another model; a removed environment.
- The fixed questions are the Russian and English sets of the trial of 2026-12-24, public texts with known passages: the corpus and the way to load the rest, with their licences, lie in the [experiments](../../experiments/README.md#vectors). In the trial 4B reached 98.4% and 99.3%. A Russian question to an English text (96.8% in the trial) and an own textbook sample with tables and formulas are reported and are no limit. A test of the call itself checks that only a question carries the instruction and that pooling is `last`.
- Use controlled command results for partial completion, timeouts, failure, and a search during a build. Verify the agent's order and the course records, not the vendors' runtimes.
- In a Session continuing a course whose plan has `withoutFullBase`, verify that the agent builds the base after setup without a separate build request; for another active course without a base it asks.
- Keep the fixed-question quality check as a Learn outcome and retain the exact scoring inputs and native retrieval evidence for the [additional product-check review](../../dsh-learn-roadmap-47/map.md#independent-t4-quality-review). Record the observed rate, time, memory and disk from the ordinary owned integration; distinguish any estimate for a 300-page book from a measurement. Use controlled failures to prove Learn's behavior if Qdrant or DSH stops during a build. Report an unrun required check or review as blocked, not as evidence.
- Replace tests of synthetic recipient/consent evidence with tests of the existing native admission, data placement and continuation boundaries. Exercise plain text, isolated material `more`, meaning/words search and the normal success path without injecting recipient evidence. Keep independent wrong-course/version, stale/foreign cursor, cancellation, transcript integrity and unavailable-content cases. Use controlled adapter results to check no automatic external routing.
- On the disposable stand with an ordinary configured real model and synthetic course sources: read authorized text and get a search result through native tools, without a separate consent prompt. Create a draft with two materials before the environment is ready, ask what the course waits for, stop and continue the build, and refuse local setup in a second profile. Run `pnpm run check`.

## Out of Scope

Plugin installation and lifecycle management for material tools are out of scope. The Session agent follows Task 46's rule for needed local tools. Reading scans and recordings belongs to Tasks 49 and 53, cloud processors to [Task 55](55-cloud-processing.md), new versions to Task 40, and the base of an installed course to Task 43.

## Preparation

### Facts from the project

- **Surface.** [Design entry](../../design-remaining-2084/coding-agent-current/README.md#что-читать)
  (3–13), [screen and component inventory](../screens.md#screen-groups) (20–68) and PRD §11
  scenario 13 agree with `Designs: none` and the chat-only contract here. No board, later-owned
  board element or missing SDK component for this Task. Task 18 owns the later C-13 module
  preparation states, not this build. No Penpot export or component inspection was needed.
- **Rules and scope.** [PRD §5.4](../../dsh-learn/prd.md#54-версии-и-неполнота) and
  [§7.4](../../dsh-learn/prd.md#74-длительная-подготовка-и-ошибки) (141–151, 224–232) preserve
  source versions, name gaps and require honest progress, stop and continuation. Scenarios 11–13
  are directly relevant; 1, 2 and 22 constrain consumers and disclosure, not a plan, diagnosis
  or external fact-check workflow here. [KB/MAT](../../../docs/business-logic/materials.md#база-знаний-курса)
  (393–468), [PLAN/MOD/OP](../../../docs/business-logic/plan-and-modules.md#долгие-операции)
  (49–50, 195, 314–356) and [TEACH-70](../../../docs/business-logic/teacher-help.md#L118) share
  one search for the plan, module preparation, fact-checking and the teacher. Task 16 owns
  `withoutFullBase` at plan approval; Task 47 supplies the base/operation and wait reason.
- **Search and evidence.** The [search contract](../../../docs/contracts/creation-materials.md#learn_material_readsearch)
  (429–475) fixes the addressed course, prefiltered eligible versions, query bounds, whole ranked
  fragments with provenance, gaps, no numerical similarity and no search offset. The
  [base records](../../../docs/contracts/entities/materials.md#база-знаний-курса) (492–596)
  distinguish unread content from read but not indexed and the base from its build. A draft includes
  current nonexcluded versions, including candidates; an active course uses current approved and
  recorded materials. Suppress the subtitle source if its video already represents it. Keep the
  old base for the same eligible versions during a model change; never mix vectors from models.
- **Existing gate to remove in implementation.** [Material composition](../../../packages/learn/src/host/materials/index.ts#L117-L127)
  passes no evidence to the text/continuation handlers, so native reading is refused. Remove
  [the output policy and data fingerprint](../../../packages/learn/src/host/materials/service/authorize-material-output.ts#L9-L54),
  the two evidence types and the now-unused material-only error mapping. Keep the text handler's
  framing and typed failures, [placement and stored-result validation](../../../packages/learn/src/host/materials/service/read-material-page.ts#L70-L95),
  and cancellation. Remove only fingerprint/evidence parts of the material continuation anchor;
  retain its course for transcript settlement, material-only routing and the
  [same-conversation expiry](../../../packages/learn/src/host/library/tools/course-answer-cursor.ts#L62-L65).
  Update the [onboarding text](../../../packages/learn/src/host/authoring/agent/course-onboarding.md#materials-in-the-same-draft)
  that still instructs the agent to wait for the obsolete gate. No course record migration: the
  DSL-48 evidence is supplied in memory, not persisted as a material grant. Keep decoding existing
  gap reasons. Open-work consent and unrelated confirmation flows are not part of this removal.
- **Existing seams.** [Readiness](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L156-L178)
  has four draft reasons, not `knowledge-base`; the [material list](../../../packages/learn/src/host/materials/service/list-materials.ts#L59-L74)
  returns a `none` placeholder. Reuse the course-aware tool registry, guarded response owner,
  acknowledged course write scope, transcript settlement and generation fence in
  [Architecture](../../../docs/ARCHITECTURE.md#native-write-scopes) (103–118, 184–202), not a new
  runner, raw SQLite connection, disclosure channel or panel endpoint.
- **Durable boundaries.** [Preview/start](../../../docs/contracts/creation-materials.md#learn_previewknowledge-base)
  (2090–2126, 2179–2214) and [operation read/stop](../../../docs/contracts/creation-course.md#learn_course_readoperations)
  (2790–2835, 2949–2976) distinguish a read-only preview, idempotent start, read from any authorized
  chat and non-destructive stop. The [write order](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда)
  (209–211, 230–241) is `operations` for start/stop, `processing_parts` for a confirmed portion and
  `knowledge_bases` for the published base. The [local index](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний)
  (3405–3480) is derived; it contains no material text. Stable point keys distinguish equal
  paragraphs at the same place and make repeats replace, not duplicate. After course deletion,
  prove ownership before deferred index cleanup; unavailability does not keep the course visible.
- **Evidence target.** [Trial](../../../docs/research/knowledge-base-search.md#measured-quality)
  (47–61, 63–86) used 1,190 questions per language in the fixed XQuAD sets plus the 2,000-fragment
  Wikipedia corpus. Hit@5 98.4% RU→RU and 99.3% EN→EN are historical, not DSL-47 evidence. The
  [pinned corpus and licenses](../../experiments/README.md#vectors) (64–83) distinguish the fixed
  sets from 30 extra questions. No complete 300-page CPU run was measured. The [artifact inventory](../../../docs/contracts/local-search-installation-plan.md#закреплённые-артефакты)
  (5–50, 67–94) pins Qdrant 1.21.0, llama.cpp b13683 and official Qwen3-Embedding-4B Q4_K_M,
  not a tested compatible pair or an approved container fallback.

### Decided by Dot

- Adopt the recommendations KB-03–KB-10, KB-12–KB-14, KB-16/17/21/23, MAT-93/129,
  MENV-09/13/15/17, OP-09–OP-11/22/25/31 and PLAN-50 in this Task, subject to the later
  ownership decision below. Do not copy their cloud branches, environment lifecycle or other
  Task kinds. Setting up tools still does not select a different chat or search model.
- Read “no need to keep the chat open” as no requirement to keep that UI visible while the agent
  still works. No executor, no running build: show `stopped` on interruption, preserve confirmed
  portions and resume only on request, even if a new material arrives. “Do not wait” is neither
  stop nor a promise of background progress. The `withoutFullBase` path may build later if never
  begun; it does not resume a stopped or failed build automatically.
- Use DSL-48's persisted whole fragments, including long paragraphs. Split only index inputs at
  the search boundary (initial 700-character parts, whole fragment once in the result). Keep
  `last` pooling and the query-only instruction. Treat the historic 30-second target and 1–64
  bounds as measurement inputs, not a speed promise. No invented hardware threshold or automatic
  0.6B/cloud substitution. If the pair is unavailable, words search covers eligible read text;
  if a build failed but its confirmed index and model still work, keep meaning search on the
  valid subset and words on the rest as the search table specifies. Words fallback changes only
  local retrieval, not DSH's selected model or course access.
- Keep the Learn result at hit@5 ≥90% separately on the fixed RU and EN sets. Verify one ordinary
  owned end-to-end search path and the actual rate on one material; label the 300-page number an
  estimate. Prove our arguments, isolation, races, decisions and readback with controlled failures
  and temporary stores, not vendor lifecycle matrices. Prove ordinary successful native reading
  and search with the configured provider, not a synthetic recipient port or historical denial.
- 2026-12-30 — G9/ticket 13 may attach bounded agent-only working data to the existing
  `learn_discard` response and consume its results through the existing G8 native handler. This
  connects the independent Authoring receipt check to the ordinary route without changing the
  public answer, existing confirmation, permissions, or storage generation 13. The basis is
  [US-25](../../dsh-learn-roadmap-47/spec.md#L49), [D6](../../dsh-learn-roadmap-47/spec.md#L211-L215)
  and [T2](../../dsh-learn-roadmap-47/spec.md#L230). Only the exact confirmed course's collection
  may be retired. A bare `404` does not prove absence on the original owned store; unknown owner,
  scope or effect leaves cleanup pending. No new tool, wrapper, additional consent, or real
  deletion in development checks.
- 2026-12-30 — G10/ticket 11 may retain one optional immutable set of exact material-version,
  saved-result and fragment-count pins on the existing same-base build operation. The old
  publication pointer cannot also describe the newer operation while it is being prepared or
  while its deciding acknowledgement is unknown. The pins let recovery reconstruct that exact
  plan without repointing the base, guessing a receipt, or changing prior published content.
  Basis: [D6](../../dsh-learn-roadmap-47/spec.md#L195-L210),
  [ticket 11 on G9](../../dsh-learn-roadmap-47/issues/11-reconcile-current-index-coverage.md#acceptance-criteria)
  at `2757e9fb`, and [ordered publication](../../../docs/contracts/entities/persistence.md#L209-L211).
  Append provisional generation 16 after checking the actual published history; keep generations
  1–15 unchanged. No text, vectors, new table, API, dependency, consent, hidden restart or blind
  retry. The ordinary agent route and settled native write order still apply.
- 2026-12-30 — G11/ticket 12 may keep an optional retirement receipt on the existing
  knowledge-base record: the acknowledged exact attempt and independently proved absence of a
  superseded owned collection. The confirmed replacement publication is the decision; the receipt
  must not change its order or erase operation history, source results or versioned links. Basis:
  [KB-07](../../../docs/contracts/creation-materials.md#L3454-L3456) and
  [D6](../../dsh-learn-roadmap-47/spec.md#L185-L216). No cleanup with unknown ownership, scope or
  effect, no blind repeat, and no new table, API or consent. Published main `6e768778` was checked
  before using any new ordinal; preserve published 1–11 and provisional 12–16 byte-for-byte, and
  append only if the existing record gains that field. Verify offline only.
- 2026-12-31 03:34 MSK — Dot decided the technical G9 replay boundary, not a separate owner
  approval: a confirmed decision and retained exact receipt allow only a refusal of the same
  addressed DELETE from its original chat, even without a current qualification. An unverified
  listener or different port grants no authority to retry. The receipt proves neither ownership
  of a listener nor absence of the collection. Leave other chats, collections and commands alone.
  The ordinary ownership check still governs permitted effects. No new records or schema.
  Basis: [collection ownership and exact address](../../../docs/contracts/creation-materials.md#L3403-L3409),
  [addressed removal and recovery](../../../docs/contracts/creation-materials.md#L3430-L3457), and
  [profile tools and build rules](../../../docs/contracts/entities/materials.md#как-строится-база).

### Owner answers

- 2026-12-31 03:34 MSK — Owner instruction on a lost collection, verbatim as relayed:

  > если база знаний удалена/пропала, агент при штатной проверке доступности/рабочих запросах замечает отсутствие, сообщает пользователю и предлагает подходящие варианты восстановления, например заново построить базу знаний из сохранённых результатов обработки материалов. Не вводить жёсткий список вариантов, отдельное меню, новую систему согласий, дополнительные проверки на каждый запрос или автоматическую перестройку без решения пользователя. Qdrant/модель переиспользуются в профиле, коллекции раздельны по курсу.

  This clarifies [MENV-15](../../../docs/business-logic/materials.md#среда-обработки-материалов),
  the [index contract](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний) and
  [D6](../../dsh-learn-roadmap-47/spec.md#d6-durable-publication-recovery-and-cleanup). It does not
  change first-ever build admission, the existing explicit start/resume flow or course deletion.

- 2026-12-29 13:41–13:43 UTC — The Session agent prepares tools and runs embedding, indexing
  and search commands under the Markdown rule, using existing permissions and required consent.
  No JS/TS installer, plugin process or service manager, vendor wrapper or detached worker.
  This supersedes older server ownership in [MAT-128 and the KB actor table](../../../docs/business-logic/materials.md#база-знаний-курса)
  (395, 407, 468), [technical design](../../dsh-learn/technical-design.md#поиск-по-материалам) (472),
  [preview/start](../../../docs/contracts/creation-materials.md#learn_work_startknowledge-base)
  (2094–2096, 2183, 2208), [base construction](../../../docs/contracts/entities/materials.md#как-строится-база)
  (582–594) and the lifecycle wording of the old search port. Search, version/ownership, records,
  stop/resume and fallback still apply. The clarified boundary is recorded in
  [ADR 0002](../../../docs/adr/0002-local-material-processing-and-rebuildable-search.md).
- 2026-12-29 16:16 UTC — Owner correction, verbatim:

  > Нет, стоп, если пользователь подключает какой-то провайдер, значит он осознает, что его документы куда-то отошлются. Не нужно никакое согласие от него брать. Ты зачем лишнюю какую-то работу сделал? Убери это, пожалуйста, это лишнее

  Both preparation questions are closed. Connecting/selecting a provider authorizes normal
  processing of already-authorized course material on that route. No special protected command
  handoff, recipient proof prerequisite, consent dialog/record/fingerprint, extra approval or
  new Task. If a standalone configured processor is later used, do not add a separate transfer
  consent; retain actual paid-operation approvals, limits and unknown-outcome safeguards. This
  does not add a cloud processor to DSL-47 or change installation, export, deletion or open-work
  rules. No bypass of native permissions or cross-course, version or ownership checks.
- 2026-12-30 10:58:21 MSK — Owner answer, verbatim: «Да, сохранять статус удаления».
  This authorizes a narrow extension of the existing confirmed deletion record for ticket 13:
  acknowledge the exact owned attempt before DELETE and the independently proved absence after it.
  Use the existing durable scope identity. A restart must not turn an unknown effect into success
  or authorize another DELETE. This decision follows [US-25](../../dsh-learn-roadmap-47/spec.md#L49),
  [D6](../../dsh-learn-roadmap-47/spec.md#L211-L215), [T2](../../dsh-learn-roadmap-47/spec.md#L230)
  and the [existing deletion order](../../../docs/contracts/entities/persistence.md#удаление-курса).
  No new tool, consent, UI, process, dependency orchestration, or real deletion in development.
  If the stable scope cannot identify the original search store, report that gap instead of
  inferring authority from a port or a bare `404`.
- 2026-12-31 00:57:08 MSK — Owner answer, verbatim: «Ну да, всё правильно так и задумано.»
  This confirms the G12 distinction in [D4](../../dsh-learn-roadmap-47/spec.md#d4-build-eligibility-progress-and-plan-readiness)
  and [ticket 14](../../dsh-learn-roadmap-47/issues/14-show-when-the-plan-waits-for-the-base.md#acceptance-criteria).
  When Qdrant and the embedding model are already ready, use their existing qualification without
  a separate check or approval. When the agent is actually installing those local dependencies,
  explain that wait in the current chat; `missingForPlan` reflects only verified readiness and the
  acknowledged operation. The native command allowance or an unfinished probe does not establish
  consented installation. No installation flag, tracker, orchestration, new consent or change to
  ordinary native permission. The other G12 criteria stand.

## Outcome

[Replacement PR #197](https://github.com/swimmwatch/dsh-learn/pull/197) targets base
`6e768778237332b002b53be9e52ad3632b7439da`. The original [PR #196](https://github.com/swimmwatch/dsh-learn/pull/196)
and claim branch are preserved; #196 is not a merge candidate. [All 14 tickets and review closures](../../dsh-learn-roadmap-47/map.md#whole-task-review-and-locked-checks)
are retained. The [accepted product evidence](../../dsh-learn-roadmap-47/map.md#accepted-product-evidence)
records the owner's 02:27 MSK decision and the two live scenarios that were not demonstrated.
It also records the exact scored run, independent Astra review and passing integrated local
and package checks. Verify the final PR checks on the pushed resolved head separately before
merge; this entry is not approval to merge or deploy.

In a course chat, add readable material and search it by words or by meaning with a qualified
local pair. Stop an active course build in another authorized chat; on explicit continuation,
Learn keeps confirmed progress and offers only the unfinished work.

## Comments

- 2026-12-29 — Claim: the owner explicitly selected DSL-47 at 15:46:09 UTC. Branch
  `task-dsh-learn-roadmap-47` from `35fa437518f1ee7ae850ca3991a0d24878acb10e`.
  DSL-46 and DSL-48 were resolved on `origin/main`, and both GitHub blockers of #27 were
  closed. No additional `Starts when` condition, duplicate issue/PR or Task branch.
  The card was in `Очередь`; only DSL-80 counted as active before the claim (1/5).
- 2026-12-29 — **Disposable stand reservation: `43184` for DSL-47.** No TCP listener or
  active reservation on that port. `43180` remains reserved by DSL-71; DSL-80 holds `43182`.
  Use only this Task's isolated stand and recheck the port before its first start.
  GitHub push and board update permissions, Node, pnpm and the DSH runner were verified;
  `pnpm install --frozen-lockfile` passed in the Task worktree. Repository sources and public
  URLs for pinned Qdrant, `llama-server`, Qwen3-Embedding-4B weights and both fixed XQuAD sets
  were accessible. Native CPU preparation is in scope for the product session, but compatibility
  and live readiness were not verified at Claim. No stand, download or local service was started.
- 2026-12-29 — Temporary owner override at 15:23 UTC: all six roles use `openai-codex`.
  Ordinary and implementer: `gpt-6.2-sol` / `high`; complex and reviewer: `gpt-6.2-sol` /
  `xhigh`; researcher: `gpt-6.1-terra` / `medium`; simple: `gpt-6-luna` / `low`.
  All pairs verified in the enabled model catalogue. Ordinary selection and effort read back
  as confirmed; other roles not invoked. No change to `WORKFLOW.md`.
- 2026-12-29 — Owner correction at 13:41–13:43 UTC: the product Session agent checks and
  prepares only the needed dependencies with existing permissions and required consent, then
  embeds and indexes with direct commands from a Markdown skill. No JavaScript/TypeScript
  installer, plugin process or service management, wrapper or detached worker. Preserve the
  search contract, records, consent checks, course/version isolation and stop/resume semantics.
  For Preparation: reconcile the old “plugin server builds” wording above and the older
  [background build contract](../../../docs/contracts/creation-materials.md#learn_work_startknowledge-base)
  and [installation plan](../../../docs/contracts/local-search-installation-plan.md#граница-плана)
  with the [agent-owned rule](../../../docs/agents/task-description-template.md#course-material-tools).
  The older plan does not establish a ready native pair or authorize a container fallback.
- 2026-12-29 — Preparation: Claim ordinary `openai-codex/gpt-6.2-sol` / `high` and
  Preparation complex `openai-codex/gpt-6.2-sol` / `xhigh` confirmed by readback. Requested one
  researcher on `openai-codex/gpt-6.1-terra` / `medium` for the pinned native seam; no other
  delegation or provider change. The temporary override stays in force until GAT1765 is usable.
  No implementation, installation, stand or product model check.
- 2026-12-29 — Waiting for the owner: decide the allowed private direct-command handoff and
  the owner of trusted native disclosure evidence. No specification started.
- 2026-12-29 — Resumed at 16:16 UTC. The owner superseded both questions; the agreed boundary
  and the scope of the next specification are recorded above. Complex route confirmed:
  `openai-codex/gpt-6.2-sol` / `xhigh`; no new delegation. Preparation documentation only.
- 2026-12-29 — [Specification](../../dsh-learn-roadmap-47/spec.md) maps PRD §11 scenarios and
  records no applicable screen groups. It uses the existing native tool, temporary store,
  controlled result and disposable stand seams. Integrated DSL-80 from `origin/main`
  `2c30c40121aba3d483f36b43e3cb2fb568db666f` in `1c2c440071809f39c5854237ced803c071201104`,
  with no conflicts or local code changes. Complex `openai-codex/gpt-6.2-sol` / `xhigh` confirmed;
  no subagents. Dot reads the exact spec before tickets. No implementation or stand run.
- 2026-12-29 — Dot directly read and approved `bed6d08bf96467ce7f3a973bf70d724e3a2a014a`.
  [Ticket map](../../dsh-learn-roadmap-47/map.md) records 14 vertical cuts on the approved seams,
  no screen groups, the gate removal and both fixed-set quality gates. The actual direct-command
  result binding belongs to the confirmed-portion slice, not a new authorization or runner. Dot
  reviews the exact ticket cut before implementation. No code change or stand run.
- 2026-12-29 — [G1 confirmed](../../dsh-learn-roadmap-47/map.md#group-1-check-receipts), 2/14.
  Native stored-text pages no longer need recipient proof and still fence late cancellation.
  The existing Markdown skill qualifies only an owned, verified local pair. Standards and Spec
  closed their findings, and the locked aggregate passed on `18b77e47`. No stand or provider was
  run. The next group is 03, the remaining material continuation gate; it was not started.
- 2026-12-29 — [G2 confirmed](../../dsh-learn-roadmap-47/map.md#group-2-check-receipts), 3/14.
  The ordinary native material continuation no longer needs consent, recipient evidence or a
  fingerprint. It checks the original course, exact version/result, transcript, live conversation,
  route, expiry and cancellation. The reviewers closed their blocking finding; the locked aggregate
  passed on `91de5e0d`. Ordinary course continuation and diagnostic siblings were left intact.
  No stand, provider call or G3 work.
- 2026-12-29 — [G3 confirmed](../../dsh-learn-roadmap-47/map.md#group-3-check-receipts), 4/14.
  Native word search uses confirmed eligible material, stable provenance and named gaps without a
  consent gate or vendor tools. The same reviewers closed their findings. A single corrected locked
  aggregate passed on `cf8cdaef`. No-model disposable activation passed; official cleanup remains
  unverified with 43184 free and state retained. No G4 or product check was started.
- 2026-12-29 19:33:59 UTC — The owner added one independent knowledge-base and benchmark quality
  review at the existing product check. Request `provider=openai-codex`, `model=gpt-6.3-astra`,
  `reasoning_effort=xhigh` explicitly for that reviewer. Catalogue support was confirmed; no
  reviewer was launched at this boundary. The [T4 review](../../dsh-learn-roadmap-47/spec.md#t4-independent-benchmark-review)
  is additional to the ordinary Sol roles and uses the existing benchmark, not another full run.
  This documentation update leaves G3, the ticket graph and `WORKFLOW.md` unchanged.
- 2026-12-29 — [G4 confirmed](../../dsh-learn-roadmap-47/map.md#group-4-check-receipts), 5/14.
  Native read-only preview consumes only current scoped observations and reports missing readiness
  honestly. The real producer stays in ticket 09, and the live T4 witness and Astra review remain
  unchanged. Both reviewers closed their findings; the locked check passed on `06c4d696`. Fresh
  no-model activation passed; the official stop could not verify cleanup, port 43184 is free, and
  both disposable states remain intact. No G5 or product check was started.
- 2026-12-29 21:08 UTC — At the completed G4 boundary, applied the owner's correction to
  [agent-owned local construction](../../../docs/contracts/entities/materials.md#как-строится-база)
  and [the setup and build contract](../../../docs/contracts/creation-materials.md#learn_environment_changeinstall-processing).
  Approved PR 187 (`50196545`) was already merged at `36165f7b`. The agent prepares and calls the
  local tools; the plugin admits the operation and validates and records confirmed results. This
  changes no ticket plan, readiness, stop/resume or configured-provider consent rule, G4 outcome,
  or T4/Astra requirement. Milestone 2 has no unclaimed description that assigns construction to
  the server. Running Task [15](15-start-diagnostic.md#scope) is a related consumer for Dot to
  notify at its own boundary; its description and branch are unchanged. Later milestones wait
  for acceptance reconciliation.
- 2026-12-29 — [G5 confirmed](../../dsh-learn-roadmap-47/map.md#group-5-check-receipts), 6/14.
  The native local-build start admits one acknowledged operation, preserves confirmed work and
  replays durable history. Both reviewers closed their findings and the corrected locked check
  passed at `7380fdaf`. Generation 11 is provisional against published generation 10; the eventual
  serialized merge must preserve the cumulative history with DSL-11. No-model activation passed;
  cleanup remains unverified with 43184 free and all disposable states preserved. No G6, product
  check or Astra review was started.
- 2026-12-30 — [G6 confirmed](../../dsh-learn-roadmap-47/map.md#group-6-check-receipts), 7/14.
  Native operations list/detail reads confirmed course state without writing, with whole-row pages,
  precise allowed actions, and guarded ordinary continuation for large details. Both review axes
  closed and the corrected locked check passed at `da42a8fd`. No-model activation passed; the official
  stop could not verify cleanup and left the state intact, with 43184 free. The provisional storage
  generation and cumulative merge rule are unchanged. No G7 or T4/Astra work was started.
- 2026-12-30 — [G7 confirmed](../../dsh-learn-roadmap-47/map.md#group-7-check-receipts), 8/14.
  Authorized native stop and pre-ready recovery preserve confirmed work and fence late dispatch by
  exact admission. Both review axes closed; the corrected locked check passed at `4bf9a19b`.
  Provisional generation 12 records the strict closed-operation shape with unchanged table inventory
  and the full 1–11 prefix. The serialized merge rule with DSL-11 remains. No-model activation
  passed; cleanup was unverified, the port is free and the state retained. No G8 or T4/Astra work.
- 2026-12-30 — [G8 confirmed](../../dsh-learn-roadmap-47/map.md#group-8-check-receipts), 9/14.
  The ordinary native command observation qualifies previews and publishes exact acknowledged
  portions without an extra consent, wrapper or transport. Both reviews closed; the corrected locked
  check passed at `93c5f942` with 100% branches. Generation 13 is provisional; DSL-11 merge order
  and older history are preserved. No live stand, vendor, T4/Astra or G9 work was run.
- 2026-12-30 — [G9 implementation and offline checks passed](../../dsh-learn-roadmap-47/map.md#group-9-implementation-and-review-receipts)
  at `ba5981f7`, both review axes closed. Confirmed progress remains 9/14: Host activation was
  mandatory and could not safely run against the retained disposable state. No alternative port,
  restart, cleanup, actual DELETE or live vendor/T4/Astra run. The published DSL-11 prefix through
  generation 11 is preserved, with cumulative provisional generations 12–15 above it. No G10 work.
- 2026-12-30 — [G9 confirmed](../../dsh-learn-roadmap-47/map.md#group-9-native-activation), 11/14.
  The exact published candidate `ac29b92e` activated on a fresh no-model disposable stand on
  reserved 43184. Native startup exit 0 and HTTP 401; the two reviews and passing aggregate were
  reused. The launcher stopped and the port is free, but home ownership was not verified. Both
  stand roots remain intact; no reset, vendor/T4/Astra or G10 work.
- 2026-12-30 — [G10 confirmed](../../dsh-learn-roadmap-47/map.md#group-10-check-receipts), 12/14.
  [Ticket 11](../../dsh-learn-roadmap-47/issues/11-reconcile-current-index-coverage.md#g10-resolution)
  closed after both review axes and the full locked gate at `1df1dba4` (3,574 tests passed, 3
  skipped, 13,347/13,347 branches, 174 offline stand tests). The published DSL-15 lifecycle passed
  no-model activation and verified namespace retirement on the reserved port; earlier roots were
  not touched. Provisional generation 16 only adds the authorized immutable same-base pins. No
  G11/G12, live vendor/model, T4 or Astra work.
- 2026-12-30 17:39 MSK — **Paused by the owner for Worker shutdown.** Resume only on the owner's
  next instruction. Confirmed progress remains 12/14 at published `04caf5378d8f173bb2160e8f06407e3f8ec99f26`;
  G11/ticket 12 is not resolved. The local Task base immediately before this note is
  `aa007250ecbdec79bd9d5e977d53746667802b25` (published main `6e768778` merged and Dot's retirement
  decision recorded). Ticket work stays unmerged and unpublished on `ticket-dsh-learn-roadmap-47-12`,
  HEAD `bd066151137fb831eeb93981164350f5ab411fd8`, in the existing ticket worktree.
- The ticket worktree retains 13 tracked edits and one new source file. Private recovery copies
  and hashes are in `.local/task-runs/dsh-learn-roadmap-47/group-11/shutdown-ticket.*` and
  `shutdown-native-base-retirement.ts`; the ticket worktree retains `12-focused-native-2`
  (6/6 on an earlier diff), and failed `12-type-1`/`12-lint-1`. The latest edits are unverified.
  Open work: connect `work.command` and `work.release()`, finish G9 `absent`/`attempted` handling,
  verify the append-only generation 17 digest and current-generation fixtures, then check the
  exact candidate, merge the pinned Task tip, and finish self-check before review and aggregate.
  No G11 review, aggregate, activation or live service; earlier stand roots and CI were untouched.
- 2026-12-30 21:54 MSK — **Resumed by the owner** in the original Task session, from local pause
  commit `f3749d4be012893badce3a77b4669f223ab27f60`. The ticket 12 files match the pause copies
  byte-for-byte, and the published Task still confirms G10, 12/14, at `04caf537`. The fetched
  main remains `6e768778`; the Task-branch CI list has no runs. No new confirmed group supersedes
  the pause. Resume at the unfinished handoff, retirement inventory and focused checks above;
  then G11 review and group gate, followed by G12/ticket 14. Keep T4 and the owner's additional
  Astra review at the scheduled product-check stage, not during either group.
- [G11 confirmed](../../dsh-learn-roadmap-47/map.md#group-11-check-receipts), 13/14. Ticket 12 is
  resolved after both review axes and the full locked check at `70800ea4` (3,678 tests passed, 3
  skipped, 13,699/13,699 branches, 174 offline stand tests). Model replacement switches only on the
  deciding acknowledgement; provisional 17 adds the exact superseded-base retirement receipt.
  The G11 scope used no live vendor or model, stand activation, T4 or Astra. Next: G12/ticket 14.
- [G12 confirmed](../../dsh-learn-roadmap-47/map.md#group-12-check-receipts), 14/14. Ticket 14 is
  resolved after both review axes and the full locked check at `d75fe3a1` (3,696 tests passed, 3
  skipped, 13,842/13,842 branches, 174 offline stand tests). Corrected Host activation and isolated
  shutdown passed without a model. The Task is not resolved: the whole-Task review is next, then
  the scheduled product check with T4 and the owner's additional Astra review.
- [Whole-Task reviews and offline gate passed](../../dsh-learn-roadmap-47/map.md#whole-task-review-and-locked-checks).
  Both original reviewers closed their findings, including the narrowed replay refusal and the
  owner's lost-collection instruction. The locked check at `971a1c15` exited 0: 3,711 tests passed,
  3 skipped, 13,919/13,919 branches and 174 offline stand tests. Next: the disposable product check,
  real T4 retrieval and then independent `dt-gateway/gpt-6.3-astra xhigh` on the retained artifacts.
  Reuse the owner's [Python level and goal](13-agent-course-tools.md#owner-answers): practical
  backend threading, multiprocessing and `asyncio`, with basic theory already familiar. No live
  request or benchmark was run on this candidate; the Task stays `claimed`.
- 2026-12-31 04:44 MSK — The owner authorized serialized merges in order DSL-47, DSL-12, DSL-21,
  DSL-86 after their required checks, with the goal of preparing DSL-65 by 12:00 MSK. For DSL-47,
  finish real T4, its independent DT Gateway Astra review, and PR/CI. Report the exact PR, head,
  CI, checks and current main to Dot and wait for Dot's explicit merge command. No direct merge,
  other Task changes or release. If the pinned embedding server needs libgomp, the owner permits
  a verified, fixed package to be extracted only into this run's temporary environment, without
  system installation or a persistent dependency.
- 2026-12-31 10:33 MSK — **Native T4 in progress; not an acceptance result.** The same owned run
  confirmed both 2,240-fragment indexes (RU 9,931.184 s, EN 7,517.694 s). At the timing snapshot,
  the native route had attempted 40 questions and returned 39 results, all RU: 39 hits, no misses,
  tool failures or isolation findings; EN retrieval had not begun. Mean 69.40 s, median 68.69 s per
  completed query, including the fixture's prompt-independent qualification of each new turn.
  At that mean the remaining 2,341 queries would take about 45.1 hours; this is a projection, not
  a committed finish time. The 12:00 MSK goal cannot be met at that pace. Raw results remain in
  the owned product tree at `.local/t4-local-native/full-kTEKkj/whole-hits.jsonl`; launch receipt
  is `.local/task-runs/dsh-learn-roadmap-47/product-check/t4-full-tmpfs/` in the Task worktree.
  Leave the active run unchanged. Neither per-language Hit@5 gate, Astra, nor PR/CI is complete.
- 2026-12-31 11:31 MSK — The owner stopped the original T4 to fix search performance first.
  The stopped run retained 92 attempts and 91 complete RU hits, no tool errors; mean 69.63 s.
  EN retrieval did not start. Owned processes and temporary state were retired; no live store
  snapshot was taken. Keep the sealed partial result under `product-check/t4-stopped-owner-1131/`
  in the private Task receipts. Do not count it towards T4 on the corrected candidate.
- 2026-12-31 11:51:48 MSK — Owner answer, verbatim: «Нет, давай сразу сделаем нормальную архитектуру. Вот посмотри, как в проекте референсы, который я тебе скинул. Надо сделать примерно так же. И в целом нужно придерживаться этого в проекте, что у нас мы не должны зависеть от конкретной реализации, мы должны зависеть от абстракции».
  [ADR 0002](../../../docs/adr/0002-local-material-processing-and-rebuildable-search.md) records
  the narrow vector-store interface and the single Qdrant adapter. Keep agent-owned execution,
  current data, exact authority and native results. No second database or new runtime. Before
  the next full T4, use the fixed corpus for a small native RU/EN sample and require a projection
  below 11 hours; do not lower any acceptance criterion or restart the stopped run. The later
  explicit Astra route is `openai-codex/gpt-6.3-astra xhigh`, only on the complete real artifacts.
- 2026-12-31 12:21:23 MSK — Owner answer: «давай включим необходимые параметры: индексы по payload и прочее ... проставим их, чтобы они сразу учитывались».
  The Qdrant adapter sets the approved HNSW and optimizer defaults for new collections and verifies
  the effective configuration and the three required payload indexes on the owned native path.
  Reuse does not automatically alter or recreate existing collections. Exact cosine and its grouped
  cutoff stay mandatory; ANN and `hnsw_ef` are not enabled. The next native sample also checks the
  configuration and index readback. See the [collection contract](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний).
- 2026-12-31 12:30:18 MSK — Owner answer: «Ну давай использовать автоматический режим».
  This supersedes the exact-only ranking decision above. Use the Qdrant planner with the same
  exact scope and cosine measure; approximate results never prove a global cutoff. Use exact
  ranking where proof is necessary. Keep fixed questions, placements, per-language quality gates
  and independent review. The paired preflight uses the same query vectors and indexes, no new
  paid calls and no second full run. See [D3](../../dsh-learn-roadmap-47/spec.md#d3-eligible-content-and-search-contract).
- 2026-12-31 14:31 and 14:46 MSK — Owner approved the already installed laptop Ollama GPU for the
  heavy scored T4, [test-only route](../../dsh-learn-roadmap-47/spec.md#t4-gpu-quality-route-only).
  The reported warm batch was 16 × 2,560 in 0.825 s, not a T4 time. Keep real pinned local auth and
  short retrieval evidence separate. Stop and seal only the owned CPU benchmark after the GPU
  fixture passes its short readiness witness; never overlap full runs or mix vectors. Both counts
  remain 1,190, each needs at least 1,071 hits, and the cap, independent Astra and CI are unchanged.
- 2026-12-31 14:51:56 MSK — The owner specified the laptop hardware QA profile as the default in
  its launcher, without a manual provider switch. It uses only the laptop's existing loopback
  Ollama. Do not configure the Worker stand for the laptop or repeat the full pinned CPU run.
- 2026-12-31 15:48:18 MSK — The owner authorized the laptop's private LAN Ollama endpoint and
  moved the disposable Learn/Qdrant QA execution back to the Worker. No local or production
  access rule changes. The first laptop attempt exited 1 in 18.53 s after backend qualification;
  the final native search returned `processor-not-ready`, so do not count it or retry on laptop.
  At 15:50 MSK the Worker reached Ollama 0.30.10 and verified the expected model digest. One
  synthetic RU/EN API batch returned two 2,560-value vectors in 3.131 s; this is not a Learn pass.
  Keep the CPU run until the relocated real native probe passes. All scored gates remain unchanged.
- 2027-01-01 02:13 MSK — Owner clarified that Learn does not deliver or guarantee installation or
  startup of a vendor embedding server. [T4](../../dsh-learn-roadmap-47/spec.md#testing-decisions) tests Learn
  against a configured, available provider through its existing native contract. Do not repeat
  vendor startup diagnostics or the scored GPU run. Keep the real pinned integration and
  Astra-reviewed scored results separate from the real chat scenarios. Awaiting live evidence for
  any remaining scenario is not a pass, and controlled substitutes are not live witnesses. No change
  to public provider support, native permission, Task 46 or the merge requirements.
- 2027-01-01 02:27 MSK (2026-12-31 23:27 UTC) — Owner decision: «Принять проверенную интеграцию и
  завершать». The [accepted product evidence](../../dsh-learn-roadmap-47/map.md#accepted-product-evidence)
  replaces only the remaining exact live-native witness. It combines native 64/65 stop and
  same-operation last-passage resumption, foreign-scope rejection and unavailable handling,
  real native access/indexing/semantic retrieval, real-chat reads/word search, and the scored
  T4 with its independent Astra review. The live chat did not demonstrate stop/resume. The second
  physical profile returned `forbidden` before login; its refusal and search were not executed.
  These are not live passes. All 2,380 outcomes are retained (2,378 qualified, two invalid RU misses),
  with RU 1,171/1,190, EN 1,183/1,190 and no wrong scope. Other product and merge checks remain.
- 2027-01-01 03:18:43 MSK (00:18:43 UTC) — Owner decision: «Да, создай заменяющий PR».
  Use `review-dsh-learn-roadmap-47` for the replacement against the same issue #27. Preserve
  `task-dsh-learn-roadmap-47`, its claim and original PR #196 without rewriting their history;
  do not merge #196. From `ee579528` the 26 linear patches reproduce every original tree, with
  only the overlong line of the `b43fee14` message wrapped. The Windows offline QA-cache and
  macOS CI heap corrections do not change the Learn product tree or the accepted T4 evidence.
  All five checks and Dot's fresh, serialized merge verification still apply to the replacement.
