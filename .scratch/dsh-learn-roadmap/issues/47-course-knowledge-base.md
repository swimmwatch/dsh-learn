# 47: Build the course knowledge base and search it

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 46, 48

**Issue:** #27

**Status:** claimed

**Sources:** [PRD](../../dsh-learn/prd.md) §5.4, §7.4; [course knowledge base](../../../docs/business-logic/materials.md#база-знаний-курса): rules KB; [plan and modules](../../../docs/business-logic/plan-and-modules.md): PLAN-49, PLAN-50, MOD-47, OP; [teacher help](../../../docs/business-logic/teacher-help.md): TEACH-70; contracts [`learn_material_read:search`](../../../docs/contracts/creation-materials.md#learn_material_readsearch), [`learn_preview:knowledge-base`](../../../docs/contracts/creation-materials.md#learn_previewknowledge-base), [`learn_work_start:knowledge-base`](../../../docs/contracts/creation-materials.md#learn_work_startknowledge-base), [`learn_course_read:operations`](../../../docs/contracts/creation-course.md#learn_course_readoperations), [`learn_stop:operation`](../../../docs/contracts/creation-course.md#learn_stopoperation); [store](../../../docs/contracts/creation-materials.md#хранилище-базы-знаний), [how a base is built](../../../docs/contracts/entities/materials.md#как-строится-база); [trial of the search](../../../docs/research/knowledge-base-search.md)

**Designs:** none: this Task has no panel screen.

**Owns:** rules KB; operations `learn_course_read:operations`, `learn_material_read:search`, `learn_preview:knowledge-base`, `learn_stop:operation`, `learn_work_start:knowledge-base`

**Shares:** PRD §5.4, §7.4; rules MAT, MENV, PLAN, MOD, TEACH, OP, AGENT

**Tickets:** about 5–6.

## Context

The owner decided on 2026-11-15 and 2026-12-24 that the knowledge base is built from the supplied materials while the first course is created. Building it is the first long operation of the product, so the shared record of an operation, its reading and its stop are needed here.

[Task 48](48-add-materials.md) supplies read fragments, [Task 46](46-processing-environment.md) Qdrant and the Qwen3-Embedding 4B model. Nothing connects them yet: the agent can only read a material from beginning to end.

## Goal

While a course is being created, its read materials become a knowledge base that the plan, module preparation and the teacher search by meaning. The plan waits for the base; the learner sees the state of the build, can stop it and can choose not to wait.

## Scope

- **The build.** As part of the course request, the Session agent follows [Task 46](46-processing-environment.md) and the [course material tools rule](../../../docs/agents/task-description-template.md#course-material-tools). Once read fragments and both tools are ready, it embeds the fragments with local Qwen3-Embedding 4B and stores them in Qdrant without asking again to build the draft. It uses direct commands and preserves progress in the course operation; the plugin neither provisions tools nor starts a detached build when the Session is absent.
- **What the learner hears while the plan waits.** The onboarding skill of [Task 14](14-onboarding-profile.md) gets this step: the agent says once what the plan waits for, about how long it takes on this computer, and that the plan can be made without waiting. While the environment is installed it names the loaded volume and promises no time.
- **Search boundary.** Keep the product search interface, course/version filtering and consent checks. The agent starts Qdrant and `llama-server` as needed and follows the skill's commands for embeddings, indexing and querying. Do not expose service details or vectors in course results or add a plugin process manager.
- **Search by words** in the saved text, as the fallback. It is not a first delivery instead of the base (MAT-129); on a computer below the minimum it stays (MAT-151).
- **Search and disclosure are separate.** Apply the existing [chat disclosure rule](../../../docs/contracts/creation-materials.md#общее-для-области) before issuing the search, even in words mode, and before returning any result or continuation. A known local chat model needs no external consent. An external recipient needs matching, current consent for that recipient and data; an unknown recipient is refused. Naming the provider, installing the environment and choosing a search processor do not grant chat disclosure consent. Expiry, revocation or a switch to an uncovered recipient stop delivery. Do not retry until the cause is resolved or switch handlers to bypass the refusal.
- **The shared long operation:** its record, its four states, its reading in any chat and its stop. This Task fills it for the kind `knowledge-base`; Tasks [17](17-prepare-module.md), [18](18-long-preparation.md), [42](42-export-course.md), [43](43-import-course.md) and [49](49-local-documents.md) use it for theirs.
- **What this Task checks and records:** the proposed numbers of a passage and a portion, the measured build rate for an ordinary material and the corresponding estimate for a 300-page book (the earlier calculation was 40–80 minutes on a fast laptop), and the quality on the fixed questions. An estimate is not a second vendor benchmark.
- **A cloud search model is not in this Task.** Choosing one, its consent, price and unknown outcomes come with [Task 55](55-cloud-processing.md) (MAT-143).

## Business logic

**Actors.** The plugin server builds. The agent searches and names what was not searched. The learner sees the state in the chat, stops and continues.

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
| PLAN-50, OP-06 | The message of the Scope while the plan waits; the time is an estimate. Not waiting is `withoutFullBase` of [Task 16](16-plan-from-sources.md), which comes later; build and installation go on |
| KB-10, OP-09, OP-12, OP-13 | After a stop, an error and a restart the finished passages stay. Only the rest is built, and only when the learner asks. After any stop or failure a new material starts no build either: it joins the rest, and the agent offers to continue |
| KB-11, MOD-47, TEACH-70 | One search serves the plan, module preparation, the check of facts and the teacher |
| MAT-93, KB-18, AGENT-19 | The search is limited to one course and its versions before it starts, not by dropping results after it. The same material in two courses gives two bases |
| KB-13, KB-14 | Closeness is not reported as truth. The agent reads around a passage before relying on it. "Not found" is said as "not in the places that were found"; the agent tries other words and looks at the section |
| MAT-129 | Search by words covers the read content that the base does not hold yet. The agent says once how it searches, why, and what would help |
| MAT-130, KB-16 | The model is known before the first build: the local one, chosen for the profile. No question is asked |
| KB-17, MAT-37 | A failure of the local model moves nothing to a cloud model |
| MENV-09 | After setup the agent can build the current draft or update a course approved with `withoutFullBase` in its [plan version](../../../docs/contracts/entities/course.md#planversionrecord). It says what it did. For another active course without a base, it offers to build one and waits for the learner's request |
| MENV-13, MENV-15, MENV-17 | Deleting a course removes only its base. If Qdrant is unavailable, the course is still deleted and its base is cleaned up when next accessible. Rebuild a lost local base from saved fragments. Tool changes must not lose published portions or restart an interrupted build unasked |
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
| `learn_material_read:search` | Agent; the server checks chat disclosure before search and before issuing results | Required: `courseId`: one course; `query`: 1–200 characters after trimming. Optional: `materialId`: a material of the searched set, default all; `fragmentKind`: `verbatim` or `derived`, default both; `limit`: 1–50, default 20 | [MaterialTextPage](../../../docs/contracts/entities/materials.md#materialtextpage): `fragments` with `foundBy`, `searchMode` `meaning` or `words`, `knowledgeBase` with the reason and what is not stored, `gaps`; `nextOffset` is always `null` | `dsh-learn/entity-not-found`: the material is excluded or foreign, read the list. `dsh-learn/content-unavailable`: the saved text cannot be read, search the others. `dsh-learn/consent-required` with `purpose: 'material-processing'` and `recipient` (known label or `null`): no material data, text, excerpts or fragments | None. A repeat rechecks consent. Without Qdrant or the model the search goes by words and says why, but this never bypasses the disclosure check |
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
- `learn_course_read:course` (Task 13): `missingForPlan` and `operations`. `learn_discard:course` (Task 13): `removeCourse`.

## Dependencies

- Blocking: [Task 46](46-processing-environment.md) specifies how the agent prepares Qdrant and the Qwen model.
- Blocking: [Add course materials in the chat and see what was read](48-add-materials.md) supplies the read fragments with material, version and place.
- Consumed by Tasks [16](16-plan-from-sources.md), [17](17-prepare-module.md) and [20](20-teacher-help.md) for the search and [18](18-long-preparation.md) for the operation. Extended by Tasks [49](49-local-documents.md), [53](53-local-recordings.md), [38](38-books-large-files.md) and [40](40-source-versions.md): they fill the same base.

## Acceptance Criteria

- [ ] In a course creation Session the agent builds the draft's base without a separate build request when read fragments and tools are ready, whichever came last. `missingForPlan` shows `knowledge-base` while the plan waits, not when ready, stopped, failed or unavailable. Nothing is sent out (KB-01, KB-02, KB-16, MENV-09, PLAN-49, PLAN-50).
- [ ] The right passage is among the first five for at least 90% of the questions of the fixed Russian set and of the fixed English set, and comes with material, version and place (MAT-94, MAT-137).
- [ ] A search never returns a passage of another course, an excluded material or a version that was not accepted, and names the unread and the not yet stored parts. Without the environment and after a failure it goes by words and the agent says so once with the reason; nothing goes to a cloud service (KB-09, KB-12, KB-14, KB-17, KB-18, KB-21, MAT-93, MAT-129).
- [ ] While the plan waits, the agent says once for what, the estimated time and that waiting is not needed. The learner stops the build from another chat; after that, a killed process or a restart the stored passages stay, nothing continues by itself, and a continuation calculates only the rest and leaves no double (KB-10, PLAN-50, OP-08–OP-13, `learn_stop:operation`). The [search contract](../../../docs/contracts/creation-materials.md#learn_material_readsearch) refuses an unknown or uncovered external recipient with `dsh-learn/consent-required` and no material data, text or fragments, even in words mode or after expiry, revocation or recipient change between search and output. A known-local or matching consented recipient can read; no handler change bypasses refusal.
- [ ] A new material adds only its own passages; another model builds a second base while the first one answers; a lost collection is rebuilt from saved fragments. Deleting a course removes its collection when the store is accessible. Explain affected courses before any tool action that would remove their bases (KB-06, KB-07, MENV-12, MENV-13, MENV-15).

## Testing

- One ordinary real connection per owned adapter to the pinned local model and Qdrant: embed a known passage, store it and find it through Learn to verify our arguments and readback. Use substitutes for each remaining method and failure-table row, equal paragraphs, a long fragment, a version filter, and a repeated portion; do not rerun this matrix against the vendors.
- Service tests on a temporary store: every state of the base and of the build; an interruption before and after each write; two chats; exclusion and return; a video with a subtitle file, found once; another model; a removed environment.
- The fixed questions are the Russian and English sets of the trial of 2026-12-24, public texts with known passages: the corpus and the way to load the rest, with their licences, lie in the [experiments](../../experiments/README.md#vectors). In the trial 4B reached 98.4% and 99.3%. A Russian question to an English text (96.8% in the trial) and an own textbook sample with tables and formulas are reported and are no limit. A test of the call itself checks that only a question carries the instruction and that pooling is `last`.
- Use controlled command results for partial completion, timeouts, failure, and a search during a build. Verify the agent's order and the course records, not the vendors' runtimes.
- In a Session continuing a course whose plan has `withoutFullBase`, verify that the agent builds the base after setup without a separate build request; for another active course without a base it asks.
- Keep the fixed-question quality check as a Learn outcome. Record the observed rate, time, memory and disk from the ordinary owned integration; distinguish any estimate for a 300-page book from a measurement. Use controlled failures to prove Learn's behavior if Qdrant or DSH stops during a build. Report an unrun required check as blocked, not as evidence.
- With synthetic fragments and recipient/consent substitutes, verify refusal before the search port is called, even in words mode, and before output or continuation on expiry, revocation or an uncovered recipient change. Verify the exact code, no material data/text/fragments, known-local and matching-consent cases, and no bypass through handler changes.
- On the disposable stand with a real model: create a draft with two materials before the environment is ready, ask what the course still waits for, stop and continue the build, refuse the environment in a second profile. Use a known-local chat or matching current consent for disclosure; environment-install consent never covers it. Run `pnpm run check`.

## Out of Scope

Installing belongs to Task 46, reading scans and recordings to Tasks 49 and 53. A cloud model and its consent belong to [Process materials in a cloud service on request](55-cloud-processing.md), new versions to Task 40, the base of an installed course to Task 43.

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
