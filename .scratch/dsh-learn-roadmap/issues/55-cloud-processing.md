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

By default every material is processed on the learner's computer, and a cloud service is connected only when the learner asks for it (owner, 2026-12-24). Tasks 38, 46, 47, 49 and 53 know only local recipients. Nothing yet lets the learner name a cloud service, agree to the transfer or withdraw the consent, and nothing settles a request whose answer was lost and which may have been paid. The owner chose the services on 2026-12-24: MinerU Cloud for documents, Deepgram for speech and OpenAI Embeddings for search, each only on the learner's request.

## Goal

A learner who asks for it has one kind of processing done by a named cloud service, after a button answer that shows who gets which data. Nothing is sent without that answer, and nothing is sent or paid twice without another one.

## Scope

- **The choice of a recipient** for one kind of processing at a time: documents, speech, search data. The learner names the service; the agent never offers one, also not when the local environment is missing or broken (MENV-19).
- **Consent** by a button before anything is sent, its check before every request, and what its withdrawal does to processing.
- **The mark before each request** and the parts whose outcome is unknown: the check, and the repeat after a warning about a second payment.
- **The question for a whole set** at the start of a cloud or paid processing, in the operations of Tasks 47 and 49.
- **The interface of a cloud service is decided first.** The [contract](../../../docs/contracts/creation-materials.md#облачные-обработчики) leaves open: the time after which a missing answer counts as an unknown outcome, whether the service can say that a request ran (`outcomeCheckable`), who splits a PDF or takes out the sound when the local environment is missing, whether the service returns the places of its blocks, how the price is estimated. The first ticket settles this for MinerU Cloud, Deepgram and OpenAI Embeddings from their current official documentation and writes it into the contract, before any code of an adapter. One adapter for each service, no general framework.
- **Local preparation is separate.** If the approved cloud path needs local PDF splitting, audio extraction or conversion, the Session agent follows the [tool instructions](../../../docs/agents/task-description-template.md#course-material-tools); do not add a converter installer or supervisor. The cloud consent and request records still govern every transfer and payment.
- **The page check stays ours.** The answer passes the same check as local MinerU output (MAT-144). Send the page as it is, even when local OCR is usable. Mark a scanned page for checking against the original unless its tilt is known and its block locations can be verified (MAT-160, MAT-167; proposal). Tell the learner before starting.
- **Keys** of a service are kept among the secrets of DSH, never in the course or a result, and are not asked for in the chat. How the learner enters one is settled with the interface of the service.
- **Not in this Task:** a service that describes pictures (MAT-43): its kind exists in the contract, no service for it was chosen.

## Business logic

**Actors.** The learner names a service, answers the question with buttons, withdraws and decides about repeats. The agent shows recipients, volume and estimate, and never chooses a recipient. The plugin server asks the question itself, checks the consent and sends. No panel screen takes part (MAT-68, OP-21).

| Rules | What this Task does |
| --- | --- |
| MAT-26, MAT-28, MAT-29, MENV-19 | Every kind is local unless the learner asks for a named cloud service. Before the first request the agent explains which data will go there |
| MAT-27, MAT-30, MAT-131 | The choice is separate for documents, speech and search data, lives in the DSH profile and holds for later courses. It stays when a course is deleted |
| MAT-143 | The services: MinerU Cloud for documents, Deepgram for speech, OpenAI Embeddings for search. Each has its own choice and consent |
| MAT-43 | Without an explicit choice no model describes pictures |
| MAT-95, MAT-96, MAT-97 | Permission to read or to search is not permission to send. A consent names one recipient, one kind and the described data; another recipient needs a new one. For search data the learner is told that questions go there too |
| MAT-98, MAT-99, MAT-138 | Only the button of the DSH question is consent. Silence, a closed question and words in the chat are not. After a refusal the file stays here and the earlier recipient stays chosen |
| MAT-100, MAT-132 | A withdrawal stops new requests at once. In running operations the waiting parts of this recipient become unread, `no-transfer-consent`, and other recipients go on. Received results stay ([question 5](../../../docs/business-logic/owner-questions.md#вопрос-5), recommendation). What was sent cannot be taken back, and the agent says so |
| MAT-101 | A new choice holds for new starts. A started operation keeps its recipients, also when it is continued |
| MAT-107, MAT-108, MAT-133 | Every start, continuation and repeat names all cloud recipients and their materials, also in the second course with a saved choice. A cloud or paid set needs one answer for the whole set; the same set that was answered before needs no second one, unless a place already went to this recipient. So `places` and `onlyUnread: false`, which send and pay for read places again, always ask |
| MAT-33–MAT-35, MAT-109, OP-19 | Known pages or length and the available estimate come first. An unknown price is called unknown, never zero. What turns out larger than shown is not sent without a new consent and becomes unread, `scope-exceeded` |
| MAT-36, MAT-110 | The mark is written before the request. A part with a mark and without an answer has an unknown outcome after a restart; it is not «not sent» |
| MAT-111, MAT-158 | Such a part goes again only if the service says that it did not run it, or after the learner's answer to the warning about a second payment. The answer holds for one request. A new start never takes it |
| MAT-112 | Before every request, not only at the start, the server checks the consent for this recipient, kind and data |
| MAT-37, MAT-38 | A failure of a local engine sends nothing to the cloud, a failure of one service nothing to another |
| MAT-136 | Keys are never written into the course, a result, a manifest or a log |
| MAT-25 | A cloud or paid recipient does not get pages that the server could read itself, unless the learner asks for it |
| KB-16, KB-17 | A cloud search model gets fragments and questions only after a button answer to the shown volume. After a refusal or a withdrawal the base is built by the local model, and until then the search goes by words |

Proposals in this section, not confirmed by the owner: MAT-25, MAT-38, MAT-96, MAT-97, MAT-99, MAT-100 (question 5), MAT-101, MAT-107, MAT-108, MAT-110–MAT-112, MAT-131–MAT-133, MAT-136, MAT-144, MAT-158, MAT-160, MAT-167, KB-16, KB-17. The other rules are approved.

**States.** This Task adds to the tables of [Task 49](49-local-documents.md) the rows of a cloud recipient:

| State | Event | New state |
| --- | --- | --- |
| Operation: `running` | Consent withdrawn | `running` while other recipients have parts, then `done` |
| Operation: `stopped`, `failed` | Continue, no consent for any part that is left | `done`, the rest unread |
| Operation: `stopped`, `failed` | Continue, only parts with an unknown outcome are left | Unchanged: the check or the question |
| Part: `not-started` | Consent holds, the mark is saved, the request is sent | `processing` |
| Part: `not-started` | No consent for its recipient | `unread`, `no-transfer-consent` |
| Part: `processing` | Stop or withdrawal | `processing` until the answer, which is kept |
| Part: `processing` | Restart, lost connection, no answer in time, end without the rest | `outcome-unknown` |
| Part: `outcome-unknown` | The check or a late answer brings the result | `read` |
| Part: `outcome-unknown` | The service ran it and failed | `unread`, `processor-failed` |
| Part: `outcome-unknown` | The service did not run it, or the learner agreed to a repeat | `not-started` |
| Part: `outcome-unknown` | It cannot be checked and there is no answer | Unchanged, shown among the unread places |

**Edge cases.**

- A withdrawal changes no stopped operation; its continuation checks the consent. So the learner can still agree again or start anew with the local recipient.
- To begin with the parts already read ([Task 38](38-books-large-files.md)) the agent first waits for the answers to parts already sent: in a finished operation their outcome would be unknown.
- A late answer arrives after the operation ended: a new result is published, the operation does not change. If a repeat is allowed but not sent yet, it is not sent.
- A part of a finished operation keeps `outcome-unknown` for ever, because a repeat is a new operation. It counts as settled as soon as a newer part of the same place and kind exists: it is no longer in `unknownParts`, no question names it, and nothing is sent or paid; `learn_work_start:unknown-parts` answers `already-applied` with the newer operation. If the outcome of the newer part is unknown too, that one is repeated. A late answer to a settled part is kept, but does not replace newer content.
- A crash after the parts were allowed and before the operation was written: nothing was sent, and `learn_preview:processing` continues without a second warning.
- The recipient was changed while an operation was stopped: continuing uses the earlier one and names it.
- The service changes what it gets (`dataSent`): the old consent no longer fits, and the question is asked again.
- `null` for search data means search by words only. Nothing is erased; the earlier model makes the base usable again.
- A crash after the consent and before the choice leaves a consent and the earlier recipient, never a recipient without consent.

**Different from Stepik.** Stepik runs in the cloud and has no such choice. Here local work is the default by the owner's decision of 2026-12-24.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [ProcessorSelectionRecord](../../../docs/contracts/entities/materials.md#processorselectionrecord) | `processingKind` as the key, `processorId`, `null` for none | Stored in the profile. No record means the local recipient |
| [ConsentRecord](../../../docs/contracts/entities/materials.md#consentrecord) | `purpose: 'material-processing'`, `processorId`, `processingKind`, `data`, `grantedAt`, `revokedAt` | Stored in the profile, unchangeable except `revokedAt`. It holds only while `data` equals what the service declares now |
| [ProcessingPartRecord](../../../docs/contracts/entities/materials.md#processingpartrecord) | `sends`, `repeatConfirmationId`, `cost`, `state: 'outcome-unknown'` | Stored. `sends` is only appended |
| [PartSend](../../../docs/contracts/entities/materials.md#partsend) | `requestId`, `sentAt`, `consentId`, `repeatConfirmationId`, `externalRequestId` | Stored before the request; the last field as soon as the service gives it |
| [UnknownOutcomePart](../../../docs/contracts/entities/materials.md#unknownoutcomepart) | `operationId`, `part`, `sentAt` | Derived for the preview |

- **Choice:** `confirmations`, `consents`, then `processor_selection`, which decides.
- **One part:** the mark, the request, the answer as a file, the content files, then the part. After a restart a complete answer file finishes the part without a new request.
- **Withdrawal:** `consents.revokedAt` decides; the choice and the waiting parts of running operations follow.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_material_decide:processor` | Agent, on the learner's request; the plugin asks | `processingKind`: `documents`, `speech`, `search-data` or `image-description`; `processorId`: a recipient of this kind from `ProcessorsView.available`, or `null` for none. Both required, no course | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome): `applied`, `declined`, `no-answer`, `consequences-changed`. A local recipient and `null` are `applied` without a question, a local one also before its part is installed | `dsh-learn/entity-not-found`: not supported. `dsh-learn/invalid-input` with `unknown-value`: a recipient of another kind. `dsh-learn/processor-unavailable`: name what to set up; no question was asked. `dsh-learn/confirmation-unavailable`: go on in a chat open in the browser | Writes the consent and the choice, starts no processing. For `search-data` the base becomes outdated; a ready local model starts building, a cloud one waits for the answer to the volume. The same choice changes nothing; of two chats the last answer holds |
| `learn_material_write:check-unknown` | Agent; no request needed, it costs nothing and sends no content | `courseId`, `operationId`: a processing of materials or a building of the base in any state. Both required | [OperationView](../../../docs/contracts/entities/changes.md#operationview); `partCounts.outcomeUnknown` is what is left | `dsh-learn/entity-not-found`. `dsh-learn/operation-state-conflict`: another kind of operation. `dsh-learn/processor-unavailable`: no answer about any part, try later | Settles each part once: `read`, `not-started`, `unread`, or unchanged. New content of a finished operation gives a new result and feeds the base. Safe to repeat. A service that cannot check is not an error: `outcomeCheckable: false` |
| `learn_work_start:unknown-parts` | Agent, on request; the plugin always asks | `courseId`, `operationId`: a processing or a building that is not running; `partIds`: 1–1 000 parts of it, without repeats. All required | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome). `applied`: the operation runs again, or a new one if it was finished. `already-applied`: nothing is left to repeat, no question. `declined`, `no-answer`: still unknown. `consequences-changed`: settled or withdrawn meanwhile | `dsh-learn/entity-not-found`: the operation or a part. `dsh-learn/operation-state-conflict`: it runs, or another building runs. `dsh-learn/consent-required`: `learn_material_decide:processor`. `dsh-learn/processor-unavailable`. `dsh-learn/confirmation-unavailable` | Asks the service about the outcome before the question. A stopped operation sends its other waiting parts too, and the question lists them. The answer is used up by one request |

Full descriptions, the source of truth: [`learn_material_decide:processor`](../../../docs/contracts/creation-materials.md#learn_material_decideprocessor), [`learn_material_write:check-unknown`](../../../docs/contracts/creation-materials.md#learn_material_writecheck-unknown), [`learn_work_start:unknown-parts`](../../../docs/contracts/creation-materials.md#learn_work_startunknown-parts).

**What the questions show.** A choice: the kind, the name of the service, the data it gets and that it may cost money. A start: each recipient, the materials, the volume, the estimate or that there is none. A repeat: the places, the recipient, when they were first sent, the estimate and the warning «эти части могут быть оплачены второй раз». Every question has a refusal, which changes nothing.

**Lists and streams:** none.

**Used and extended operations.**

- `learn_preview:processing` and `learn_work_start:processing` (Task 49): this Task adds cloud recipients, `consent-missing`, `unknownParts`, `confirmationRequired: true` and the question for the whole set, with the results `declined`, `no-answer` and `consequences-changed`. Continuing makes parts without consent unread.
- `learn_preview:knowledge-base` and `learn_work_start:knowledge-base` (Task 47): the same for a cloud search model.
- [`learn_stop:processor-consent`](../../../docs/contracts/creation-materials.md#learn_stopprocessor-consent) ([Task 27](27-agent-graded-text.md), which owns it with the first consent): this Task extends it to consents of the kind `material-processing`. After `consents.revokedAt` no new request goes out; the choice of this recipient is removed, so the local one applies again; waiting parts of running operations become unread. A withdrawn search model: its building stops and the search goes by words at once. It asks no question, holds for all courses, and a repeat returns the first time.
- `learn_stop:processing-rest` (Task 38): parts that were sent and not answered become `outcome-unknown`, and a late answer is still taken.
- `learn_profile_read:processors` (Task 46): the cloud recipients in `available`, the choice and the consents.
- `learn_course_read:operations` and `learn_stop:operation` (Task 47): cloud parts that wait for an answer after a stop, and real costs.

## Dependencies

- Blocking: [Build a course from books and large files](38-books-large-files.md) supplies the processing of large materials in parts, the end without the rest and the start with the parts already read.
- Blocking: [Submit open text work checked by the agent](27-agent-graded-text.md) supplies the record of a consent and its withdrawal, `learn_stop:processor-consent`, which this Task extends.
- Blocking: [Read audio and video on this computer](53-local-recordings.md) supplies recordings with speech and frames in parts, and the check of speech, which the answer of a cloud service passes too.
- Inherited: [Task 49](49-local-documents.md) owns `learn_preview:processing` and `learn_work_start:processing`; this Task extends them. [Task 47](47-course-knowledge-base.md) owns building the base, which a cloud search model extends. Keep the product reading of recipients and consents separate from the local tool instructions in [Task 46](46-processing-environment.md).
- Not blocked by this Task: [See unread parts of materials and choose what to do](39-unread-parts.md) and [Keep prepared modules when a source changes](40-source-versions.md).

## Acceptance Criteria

- [ ] No byte leaves the computer without a button answer that names the recipient, the kind and the data. A refusal, a closed question, words in the chat, a broken local engine and a saved choice of the first course send nothing by themselves (MAT-37, MAT-96–MAT-99, MAT-107, MAT-138).
- [ ] After a withdrawal no further request goes to this recipient, in any course. Received results stay, the waiting parts of running operations are unread with their reason, and a stopped operation can go on with another start (MAT-100, MAT-112, MAT-132).
- [ ] A request without an answer is never sent again by itself, neither by continuing nor by a new start or another recipient. It goes once more only after the warning about a second payment (MAT-36, MAT-110, MAT-111, MAT-158).
- [ ] Before the start the learner sees the volume and the estimate or that there is none, and nothing beyond this volume is sent (MAT-33–MAT-35, MAT-109).
- [ ] Each connected service reads a safe sample; its answer passes the same page check or check of speech, and no key of it is found in the course folder, a result, a manifest or a log (MAT-136, MAT-144).

## Testing

- Service tests with a fake service that counts requests: a crash before and after the mark, after the request and after the answer; a late answer; a service that can and one that cannot check; a repeat that is allowed and then settled; withdrawal between two parts; two chats; changed `dataSent`; a recording longer than shown; the same repeat called twice after a finished operation, where the second sends nothing; a scanned page without a known tilt, which is marked.
- Tests of each operation: every error, the question that cannot be asked, a repeat after a restart, the order of writes.
- One run with each real service, with an own sample without private content and a price limit agreed with the owner. Without a key the run is reported as not done, not as passed.
- On the disposable stand, with a real model: the choice, consent, start and withdrawal by buttons. When a local tool is unavailable, check that the agent explains local setup or the gap and names no cloud service. Run `pnpm run check`.

## Out of Scope

Local processing belongs to [Read documents and scans on this computer](49-local-documents.md), [Read audio and video on this computer](53-local-recordings.md) and [Build a course from books and large files](38-books-large-files.md). The consent for checking open work, its question and the operation that withdraws a consent belong to [Submit open text work checked by the agent](27-agent-graded-text.md). Comparing services and offering one to the learner are not planned.
