# 55: Process materials in a cloud service on request

**Stage:** Stage 5: books and large materials

**Blocked by:** 27, 38, 53

**Issue:** #64

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §5.2, §13; [processing rules](../../../docs/business-logic/materials.md#правила-обработки): MAT-26–MAT-30, MAT-33–MAT-38, MAT-43, MAT-106–MAT-112, MAT-138, MAT-143, MAT-158, MAT-160, MAT-167; [data transfer and consent](../../../docs/business-logic/materials.md#передача-данных-и-согласие): MAT-95–MAT-101, MAT-131–MAT-133, MAT-136; [processing environment](../../../docs/business-logic/materials.md#среда-обработки-материалов): MENV-19; [knowledge base](../../../docs/business-logic/materials.md#база-знаний-курса): KB-16, KB-17; contracts in [materials and processing](../../../docs/contracts/creation-materials.md), [order of one part](../../../docs/contracts/entities/materials.md#processingpartrecord)

**Designs:** none: this Task has no panel screen.

**Owns:** operations `learn_material_write:check-unknown`, `learn_material_decide:processor`, `learn_work_start:unknown-parts`

**Shares:** PRD §5.2, §13; rules MAT, MENV, KB, OP, AGENT

**Tickets:** about 4–5.

## Context

By default material processing is local. The owner chose MinerU Cloud for documents, Deepgram for speech and OpenAI Embeddings for search on 2026-12-24, each only on the learner's request. The [2026-12-29 correction](47-course-knowledge-base.md#owner-answers) removes the extra transfer-consent flow for a learner-configured provider. This Task still owns those integrations and recovery of a possibly paid request whose answer was lost.

## Goal

A learner who asks for it can process authorized material through the named service they configured, without a separate transfer question. A paid operation still has a shown scope and cost approval, and an unknown paid request is not repeated silently.

## Scope

- **The choice of a recipient** for one kind of processing at a time: documents, speech, search data. The learner names the service; the agent never offers one, also not when the local environment is missing or broken (MENV-19).
- **Provider boundary.** Use only the configured service explicitly chosen for that work. If it is disconnected, stop new sends to it without deleting received results or substituting another service. No separate transfer consent, fingerprint, grant or revocation mechanism.
- **The mark before each request** and the parts whose outcome is unknown: the check, and the repeat after a warning about a second payment.
- **The question for a paid set** at the start of a paid operation, in the operations of Tasks 47 and 49. It approves the expense and scope, not the configured provider.
- **The interface of a cloud service is decided first.** The [contract](../../../docs/contracts/creation-materials.md#облачные-обработчики) leaves open: the time after which a missing answer counts as an unknown outcome, whether the service can say that a request ran (`outcomeCheckable`), who splits a PDF or takes out the sound when the local environment is missing, whether the service returns the places of its blocks, how the price is estimated. The first ticket settles this for MinerU Cloud, Deepgram and OpenAI Embeddings from their current official documentation and writes it into the contract, before any code of an adapter. One adapter for each service, no general framework.
- **Local preparation is separate.** If the configured cloud path needs local PDF splitting, audio extraction or conversion, the Session agent follows the [tool instructions](../../../docs/agents/task-description-template.md#course-material-tools); do not add a converter installer or supervisor. Keep request records and paid-scope checks.
- **The page check stays ours.** The answer passes the same check as local MinerU output (MAT-144). Send the page as it is, even when local OCR is usable. Mark a scanned page for checking against the original unless its tilt is known and its block locations can be verified (MAT-160, MAT-167; proposal). Tell the learner before starting.
- **Keys** of a service are kept among the secrets of DSH, never in the course or a result, and are not asked for in the chat. How the learner enters one is settled with the interface of the service.
- **Not in this Task:** a service that describes pictures (MAT-43): its kind exists in the contract, no service for it was chosen.

## Business logic

**Actors.** The learner configures and names a service, can disconnect it, and decides about costs and possibly duplicate payments. The agent shows recipients, scope and estimate and does not choose an external recipient. No panel screen takes part (MAT-68, OP-21).

| Rules | What this Task does |
| --- | --- |
| MAT-26, MAT-28, MAT-29, MENV-19 | Every kind is local unless the learner asks for a named cloud service. Before the first request the agent explains which data will go there |
| MAT-27, MAT-30, MAT-131 | The choice is separate for documents, speech and search data, lives in the DSH profile and holds for later courses. It stays when a course is deleted |
| MAT-143 | The services: MinerU Cloud for documents, Deepgram for speech, OpenAI Embeddings for search. Each has its own configured choice |
| MAT-43 | Without an explicit choice no model describes pictures |
| MAT-95, MAT-96, MAT-97 | Send only to the provider the learner configured and selected for that kind; never to an arbitrary service. For search data the learner is told that queries go there too |
| MAT-98, MAT-99, MAT-138 | A paid operation still needs its button answer; it does not grant transfer consent. Without the needed provider or cost approval no request is sent and the earlier selection stays |
| MAT-100, MAT-132 | Disconnection stops new requests to that provider. Unsent parts are unread with the unavailability reason; unaffected parts and received results stay. What was sent cannot be taken back |
| MAT-101 | A new choice holds for new starts. A started operation keeps its recipients, also when it is continued |
| MAT-107, MAT-108, MAT-133 | Show all cloud recipients and the material scope. One answer covers the paid set, not future expenses; a paid rerun of already sent parts requires approval of that expense |
| MAT-33–MAT-35, MAT-109, OP-19 | Show known pages or length and the estimate; an unknown price is not zero. Extra parts remain unread (`scope-exceeded`) until a new requested run and any required cost approval |
| MAT-36, MAT-110 | The mark is written before the request. A part with a mark and without an answer has an unknown outcome after a restart; it is not «not sent» |
| MAT-111, MAT-158 | Such a part goes again only if the service says that it did not run it, or after the learner's answer to the warning about a second payment. The answer holds for one request. A new start never takes it |
| MAT-112 | Each request stays within the assigned, still configured route and the operation's authorized scope and costs |
| MAT-37, MAT-38 | A failure of a local engine sends nothing to the cloud, a failure of one service nothing to another |
| MAT-136 | Keys are never written into the course, a result, a manifest or a log |
| MAT-25 | A cloud or paid recipient does not get pages that the server could read itself, unless the learner asks for it |
| KB-16, KB-17 | A configured cloud search model handles the shown fragments and queries of the requested operation. A new expense needs its own approval. If that model is disconnected, no more requests go to it; words search is available without a usable local base |

Proposals in this section, not confirmed by the owner: MAT-25, MAT-38, MAT-97, MAT-99–MAT-101, MAT-107, MAT-108, MAT-110–MAT-112, MAT-131–MAT-133, MAT-136, MAT-144, MAT-158, MAT-160, MAT-167, KB-16, KB-17. The other rules are approved, including the 2026-12-29 correction about provider choice.

**States.** This Task adds to the tables of [Task 49](49-local-documents.md) the rows of a cloud recipient:

| State | Event | New state |
| --- | --- | --- |
| Operation: `running` | Assigned provider disconnected | `running` while other recipients have parts, then `done` |
| Operation: `stopped`, `failed` | Continue, no assigned provider is available for any remaining part | `done`, the rest unread |
| Operation: `stopped`, `failed` | Continue, only parts with an unknown outcome are left | Unchanged: the check or the question |
| Part: `not-started` | Provider and scope still apply, the mark is saved and the request is sent | `processing` |
| Part: `not-started` | Assigned provider disconnected | `unread`, processor unavailable |
| Part: `processing` | Stop or disconnection | `processing` until the answer, which is kept |
| Part: `processing` | Restart, lost connection, no answer in time, end without the rest | `outcome-unknown` |
| Part: `outcome-unknown` | The check or a late answer brings the result | `read` |
| Part: `outcome-unknown` | The service ran it and failed | `unread`, `processor-failed` |
| Part: `outcome-unknown` | The service did not run it, or the learner agreed to a repeat | `not-started` |
| Part: `outcome-unknown` | It cannot be checked and there is no answer | Unchanged, shown among the unread places |

**Edge cases.**

- Disconnecting a provider does not change a stopped operation. On continuation, its assigned provider must still be usable; a start with another provider is a separate choice.
- To begin with the parts already read ([Task 38](38-books-large-files.md)) the agent first waits for the answers to parts already sent: in a finished operation their outcome would be unknown.
- A late answer arrives after the operation ended: a new result is published, the operation does not change. If a repeat is allowed but not sent yet, it is not sent.
- A part of a finished operation keeps `outcome-unknown` for ever, because a repeat is a new operation. It counts as settled as soon as a newer part of the same place and kind exists: it is no longer in `unknownParts`, no question names it, and nothing is sent or paid; `learn_work_start:unknown-parts` answers `already-applied` with the newer operation. If the outcome of the newer part is unknown too, that one is repeated. A late answer to a settled part is kept, but does not replace newer content.
- A crash after the parts were allowed and before the operation was written: nothing was sent, and `learn_preview:processing` continues without a second warning.
- The recipient was changed while an operation was stopped: continuing names the earlier one and uses it only if it is still configured and available.
- If service inputs change the shown scope or paid estimate, refresh the preview; do not silently expand what is sent or charged.
- `null` for search data means search by words only. Nothing is erased; the earlier model makes the base usable again.
- A crash before the processor selection is acknowledged leaves no confirmed switch and sends nothing.

**Different from Stepik.** Stepik runs in the cloud and has no such choice. Here local work is the default by the owner's decision of 2026-12-24.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [ProcessorSelectionRecord](../../../docs/contracts/entities/materials.md#processorselectionrecord) | `processingKind` as the key, `processorId`, `null` for none | Stored in the profile. No record means the local recipient |
| [ProcessingPartRecord](../../../docs/contracts/entities/materials.md#processingpartrecord) | `sends`, `repeatConfirmationId`, `cost`, `state: 'outcome-unknown'` | Stored. `sends` is only appended |
| [PartSend](../../../docs/contracts/entities/materials.md#partsend) | `requestId`, `sentAt`, `repeatConfirmationId`, `externalRequestId` | Stored before the request; the last field as soon as the service gives it |
| [UnknownOutcomePart](../../../docs/contracts/entities/materials.md#unknownoutcomepart) | `operationId`, `part`, `sentAt` | Derived for the preview |

- **Choice:** `processor_selection` records the requested, configured route. It does not start processing or approve expense.
- **One part:** the mark, the request, the answer as a file, the content files, then the part. After a restart a complete answer file finishes the part without a new request.
- **Disconnection:** use the ordinary provider configuration; do not keep sending to the disconnected service.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_material_decide:processor` | Agent, on the learner's request | `processingKind`: `documents`, `speech`, `search-data` or `image-description`; `processorId`: a recipient of this kind from `ProcessorsView.available`, or `null` for none. Both required, no course | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome): `applied`, `confirmationId: null` | `dsh-learn/entity-not-found`: not supported. `dsh-learn/invalid-input` with `unknown-value`: a recipient of another kind. `dsh-learn/processor-unavailable`: the requested service is not configured or available | Writes the choice, starts no processing. A changed search model makes the base outdated. The same choice changes nothing |
| `learn_material_write:check-unknown` | Agent; no request needed, it costs nothing and sends no content | `courseId`, `operationId`: a processing of materials or a building of the base in any state. Both required | [OperationView](../../../docs/contracts/entities/changes.md#operationview); `partCounts.outcomeUnknown` is what is left | `dsh-learn/entity-not-found`. `dsh-learn/operation-state-conflict`: another kind of operation. `dsh-learn/processor-unavailable`: no answer about any part, try later | Settles each part once: `read`, `not-started`, `unread`, or unchanged. New content of a finished operation gives a new result and feeds the base. Safe to repeat. A service that cannot check is not an error: `outcomeCheckable: false` |
| `learn_work_start:unknown-parts` | Agent, on request; asks about possible repeat payment | `courseId`, `operationId`: a processing or a building that is not running; `partIds`: 1–1 000 parts of it, without repeats. All required | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome). `applied`: the operation runs again, or a new one if it was finished. `already-applied`: nothing is left to repeat, no question. `declined`, `no-answer`: still unknown. `consequences-changed`: settled or provider disconnected meanwhile | `dsh-learn/entity-not-found`: the operation or a part. `dsh-learn/operation-state-conflict`: it runs, or another building runs. `dsh-learn/processor-unavailable`. `dsh-learn/confirmation-unavailable` | Checks the outcome before asking about repeat payment. A stopped operation sends its other waiting parts too, and the cost preview lists them. The repeat approval is used up by one request |

Full descriptions, the source of truth: [`learn_material_decide:processor`](../../../docs/contracts/creation-materials.md#learn_material_decideprocessor), [`learn_material_write:check-unknown`](../../../docs/contracts/creation-materials.md#learn_material_writecheck-unknown), [`learn_work_start:unknown-parts`](../../../docs/contracts/creation-materials.md#learn_work_startunknown-parts).

**What is shown.** On provider choice, explain the kind, service, data and possible cost without a separate transfer question. For a paid start, show each recipient, the materials, scope and estimate or that it is unavailable. For a possible repeat payment, also show the places, first send and the warning «эти части могут быть оплачены второй раз».

**Lists and streams:** none.

**Used and extended operations.**

- `learn_preview:processing` and `learn_work_start:processing` (Task 49): this Task adds configured cloud recipients, `unknownParts`, and the paid-operation question if needed, with the results `declined`, `no-answer` and `consequences-changed`. Continuing does not send parts whose service was disconnected.
- `learn_preview:knowledge-base` and `learn_work_start:knowledge-base` (Task 47): the same for a cloud search model.
- `learn_stop:processing-rest` (Task 38): parts that were sent and not answered become `outcome-unknown`, and a late answer is still taken.
- `learn_profile_read:processors`: cloud recipients in `available` and the current choices. Open-work consent is outside this Task.
- `learn_course_read:operations` and `learn_stop:operation` (Task 47): cloud parts that wait for an answer after a stop, and real costs.

## Dependencies

- Blocking: [Build a course from books and large files](38-books-large-files.md) supplies the processing of large materials in parts, the end without the rest and the start with the parts already read.
- Roadmap order retains [Task 27](27-agent-graded-text.md); its open-work consent and withdrawal are not reused for materials.
- Blocking: [Read audio and video on this computer](53-local-recordings.md) supplies recordings with speech and frames in parts, and the check of speech, which the answer of a cloud service passes too.
- Inherited: [Task 49](49-local-documents.md) owns `learn_preview:processing` and `learn_work_start:processing`; this Task extends them. [Task 47](47-course-knowledge-base.md) owns building the base, which a cloud search model extends. Keep provider selection and expense separate from [Task 46](46-processing-environment.md)'s local tool instructions.
- Not blocked by this Task: [See unread parts of materials and choose what to do](39-unread-parts.md) and [Keep prepared modules when a source changes](40-source-versions.md).

## Acceptance Criteria

- [ ] An explicitly requested operation uses only the configured and selected service for that kind, without separate transfer consent. A broken local engine, an unconfigured endpoint, attaching a file, or a saved choice alone starts no external work (MAT-37, MAT-96–MAT-99, MAT-107, MAT-138).
- [ ] After a provider is disconnected, no further request goes to it. Received results stay, unsent parts are unread with their reason, and no other endpoint is selected automatically (MAT-100, MAT-112, MAT-132).
- [ ] A request without an answer is never sent again by itself, neither by continuing nor by a new start or another recipient. It goes once more only after the warning about a second payment (MAT-36, MAT-110, MAT-111, MAT-158).
- [ ] Before the start the learner sees the volume and the estimate or that there is none, and nothing beyond this volume is sent (MAT-33–MAT-35, MAT-109).
- [ ] Each connected service reads a safe sample; its answer passes the same page check or check of speech, and no key of it is found in the course folder, a result, a manifest or a log (MAT-136, MAT-144).

## Testing

- Service tests with a fake service that counts requests: a crash around the mark, request or answer; a late answer; known and unknown outcomes; a repeat approved and then settled; disconnection between parts; two chats; a recording longer than shown; an idempotent repeat; a scanned page whose unknown tilt is marked.
- Tests of each operation: every error, the question that cannot be asked, a repeat after a restart, the order of writes.
- One run with each real service, with an own sample without private content and a price limit agreed with the owner. Without a key the run is reported as not done, not as passed.
- On the disposable stand, with a real model: configured choice without a separate transfer prompt, paid-scope confirmation where applicable, and no new sends after disconnect. When a local tool is unavailable, check that the agent explains local setup or the gap and offers no automatic cloud route. Run `pnpm run check`.

## Out of Scope

Local processing belongs to [Read documents and scans on this computer](49-local-documents.md), [Read audio and video on this computer](53-local-recordings.md) and [Build a course from books and large files](38-books-large-files.md). The consent for checking open work, its question and the operation that withdraws a consent belong to [Submit open text work checked by the agent](27-agent-graded-text.md). Comparing services and offering one to the learner are not planned.
