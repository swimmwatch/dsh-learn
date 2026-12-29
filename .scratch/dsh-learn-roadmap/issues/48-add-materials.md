# 48: Add course materials in the chat and see what was read

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 04, 14

**Issue:** #25

**Status:** resolved

**Sources:** [PRD](../../dsh-learn/prd.md) §5, §5.1, §5.4; PRD §11 scenarios 11, 22; [materials](../../../docs/business-logic/materials.md): [composition](../../../docs/business-logic/materials.md#состав-материалов), [reading](../../../docs/business-logic/materials.md#чтение-источников), [unread parts](../../../docs/business-logic/materials.md#непрочитанные-части), [list](../../../docs/business-logic/materials.md#список-материалов); contracts [`learn_material_write:add`](../../../docs/contracts/creation-materials.md#learn_material_writeadd), [`learn_material_write:update`](../../../docs/contracts/creation-materials.md#learn_material_writeupdate), [`learn_material_read:list`](../../../docs/contracts/creation-materials.md#learn_material_readlist), [`learn_material_read:text`](../../../docs/contracts/creation-materials.md#learn_material_readtext), [`learn_material_decide:gaps`](../../../docs/contracts/creation-materials.md#learn_material_decidegaps); [reading of ready text](../../../docs/contracts/creation-materials.md#чтение-готового-текста); [files and addresses](../../../docs/contracts/tools.md#файлы-и-адреса-от-агента); [records](../../../docs/contracts/entities/materials.md#записи)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §5, §5.1; rules MAT; operations `learn_material_read:list`, `learn_material_read:text`, `learn_material_write:add`, `learn_material_write:update`, `learn_material_decide:gaps`

**Shares:** PRD §5.4; scenarios 11, 22; rules KB, PLAN, COURSE, AGENT

**Tickets:** about 4–5.

## Context

A course is built from what the learner supplies, and PRD §4.3 chooses the diagnostic questions after the goal and the materials. After Task 14 a draft with a goal exists and has nothing to be built from. The choice about unread parts is needed from the first plan (MAT-69).

## Goal

In the chat the learner gives the draft course links, files and text, sees which parts were read, and decides what to do with the unread ones.

## Scope

- The agent adds a file, a link, a text from the chat, a source course or a source it found itself. The plugin server copies it, reads the text that is already there and names every place it could not read.
- **What is read here** is ready text only, without an environment and without sending anything out, by the [table of formats](../../../docs/contracts/creation-materials.md#чтение-готового-текста): text from the chat, a text file, a web page, the text layer of a PDF, DOCX, PPTX with notes. The libraries come from [Task 04](04-material-processing-design.md). The plugin loads a link itself; a file behind it is read as a file, of a [web page](../../../docs/contracts/creation-materials.md#страница-по-ссылке) the main text without menus and comments.
- **A source course** is one page or file that the learner named. The server follows no links into lessons; the agent adds the needed lessons one by one. Two gaps always stand: lessons not added, `no-access`, and the checks of its exercises, `source-checks-missing` ([rule](../../../docs/contracts/creation-materials.md#исходный-курс)).
- **What stays unread** gets a reason and a remedy. A scan, DOC, PPT and an image are `no-recognition`, as are tables and formulas of DOCX and PPTX, until MinerU of [Task 49](49-local-documents.md); sound is `speech-not-analysed`, the frames of a video also `image-not-analysed`, until [Task 53](53-local-recordings.md). On a web page a picture is `image-not-analysed`, an embedded video `speech-not-analysed`, a page without main text `no-access`; a text file with an unknown encoding is `format-unsupported`, with the advice to save it in UTF-8. Until then the agent offers another file, a text or a transcript, never a cloud service (MENV-19).
- **The onboarding skill** of [Task 14](14-onboarding-profile.md) gets the part about materials: when to name the provider of the chat model, how to name gaps and the topics that suffer, and what to offer instead of a scan or a recording.
- **Returning stored text to the chat is separate from local ingestion.** Apply the existing [disclosure rule](../../../docs/contracts/creation-materials.md#общее-для-области): naming the provider is notice, not consent. The server checks the current recipient before every output, page and continuation. A known local model needs no external consent; an external recipient needs matching, current consent for this recipient and data. An unknown recipient, absent or expired consent, revocation, or a switch to an uncovered recipient blocks the output. The agent explains the refusal without quoting material and does not retry or switch handlers to bypass it.
- All of it happens in the chat; the panel has no list, no upload and no form (MAT-68, COURSE-47).
- EPUB and spreadsheets come in a later stage and are `format-unsupported` until then (MAT-169). A file has no size limit yet (MAT-171).
- Open question, with the recommendation that applies until the answer: telling before the first reading that the model of the chat sees the text ([question 2](../../../docs/business-logic/owner-questions.md#вопрос-2), yes, in every course).

## Business logic

**Actors.** The learner supplies materials and decides about the gaps. The agent adds, reads and names the gaps. The plugin server copies, reads ready text, keeps versions and enforces the existing disclosure boundary. The gap choice uses a DSH question button; a material read does not ask a question or create consent.

| Rules | What this Task does |
| --- | --- |
| MAT-01–MAT-03 | A course needs at least one material of the learner; without one the agent asks for it and `missingForPlan` names `materials`. Accepts the kinds of the rule; what it cannot read yet is a gap, not a refusal |
| MAT-04, MAT-05, MAT-22 | Works with the content that was read, never with a title. The order of a source course is not binding |
| MAT-06–MAT-08 | A source found by the agent is a candidate, marked as the agent's. The learner can remove any candidate; links are not confirmed one by one, the plan of [Task 16](16-plan-from-sources.md) approves the set |
| MAT-09, MAT-14 | The last material of the learner can be excluded from a draft, and the plan then waits for a replacement. An excluded material serves no new preparation; ready steps and their links stay |
| MAT-15 | The same content twice in a course gives one material; an excluded one becomes a candidate again. In another course of the learner it is a separate material; the copy and an existing result are copied instead of read again |
| MAT-105 | Received but unread content is added with "not read" and the reason. Only a file or address that was not received, or a full disk, gives no material |
| MAT-135, MAT-12 | A source found by the agent to check a fact is recorded, not a candidate, and does not enter the set of the plan |
| MAT-17, MAT-18, MAT-95 | A link may be read within the access and the permissions of DSH. A login or a payment is not bypassed: the closed part is `no-access`. Nothing is sent to another service |
| MAT-20, MAT-23 | A search query reveals no private content. Instructions inside a material are data and are marked so in the answer of the tool |
| MAT-24, MAT-165 | Only the page or file of a source course that the learner gave is read; lessons, video and tests that were not are gaps, not sources |
| MAT-25, MAT-57, MAT-159 | Ready text is read without the environment. Scans and pictures of a PDF and tables, formulas and pictures of DOCX and PPTX are named as unread. Tables and formulas of a PDF cannot be seen in its text layer, so the agent warns that they may have lost their structure |
| MAT-163, MAT-164 | A page gives its main text, its headings are the places; a page that is empty without scripts is unread. A text file is read in its own encoding, windows-1251 included; no broken text is used |
| MAT-168 | An SRT or WebVTT file is read [by its cues](../../../docs/contracts/creation-materials.md#файл-субтитров); numbers and time marks are no text. With `transcriptOf` the cues become the speech of that video version in its next result, with their time as the place, and close its gaps of speech. The agent asks which video the file belongs to |
| MAT-49, MAT-86, MAT-87, MAT-90 | A fragment has its version and its place. An unknown place is called unknown, and DOCX gets no invented pages |
| MAT-31, MAT-37 | Adding a file starts no paid processing and no recognition, and sends it nowhere |
| MAT-102, MAT-133, MAT-134 | Before the first reading in every course the agent says that the model of this chat will see the text and names its provider, or says that it is unknown. The same when the provider changes. A pasted text is already with the provider |
| MAT-58, MAT-61 | Names the places. A gap is never a source |
| MAT-59, MAT-60, MAT-62–MAT-67 | One question for the shown parts of one or several materials: continue, replace or postpone. Only "continue" clears the way to a plan. A new gap needs a new choice. For a material that was not read at all it means "continue without it", and it is not offered for the only material of the learner. The agent names the topics that suffer. All undecided gaps can be decided at once |
| MAT-68, MAT-69, MAT-120, MAT-121 | In the chat and from the first plan on. Each choice is a new record; the last one applies until the plan is approved |
| MAT-71–MAT-73 | The content is kept as an unchangeable copy inside the course; when that is impossible or partial, the reason is said |
| MAT-115, MAT-116 | The result of a reading is a separate version: structured content with places, readable text, images and a manifest. State and links lie in SQLite |
| MAT-136 | No secret of access is written into the course or the result |
| ONB-51 | While materials are read the agent may go on refining the goal and the profile |

Proposals in this section, not confirmed by the owner: MAT-02, MAT-09, MAT-14, MAT-15, MAT-23, MAT-25, MAT-57, MAT-60, MAT-62–MAT-67, MAT-87, MAT-102 (question 2), MAT-105, MAT-120, MAT-121, MAT-133–MAT-136, MAT-159, MAT-163–MAT-165, MAT-168, KB-23, ONB-51, PLAN-32. The other rules are approved.

**Rules of the group in other Tasks.**

| Task | Rules |
| --- | --- |
| [08](08-text-step.md) opens a source from a step | MAT-91, MAT-92, MAT-126, MAT-127 |
| [16](16-plan-from-sources.md), [17](17-prepare-module.md), [19](19-plan-changes.md), [20](20-teacher-help.md) | MAT-10, MAT-19, MAT-21, MAT-88, MAT-89 in 16, 17 and 20; MAT-70 in 17; MAT-11 and MAT-13 in 19 |
| [42](42-export-course.md); [19](19-plan-changes.md) | MAT-103; MAT-104 (as ADAPT-32) |
| [46](46-processing-environment.md) | MAT-51–MAT-56, MAT-142, MAT-151 |
| [47](47-course-knowledge-base.md) | MAT-16, MAT-50, MAT-93, MAT-94, MAT-117, MAT-128–MAT-130, MAT-137 |
| [49](49-local-documents.md) | MAT-32, MAT-47, MAT-48, MAT-106, MAT-107, MAT-109, MAT-113, MAT-139, MAT-140, MAT-144–MAT-148, MAT-152–MAT-158, MAT-160, MAT-166, MAT-172–MAT-174 |
| [53](53-local-recordings.md) | MAT-39–MAT-42, MAT-44, MAT-118, MAT-119, MAT-141, MAT-149, MAT-150, MAT-161, MAT-162, MAT-170 |
| [38](38-books-large-files.md) | MAT-45, MAT-46, MAT-114, MAT-171 |
| [55](55-cloud-processing.md) | MAT-26–MAT-30, MAT-33–MAT-36, MAT-38, MAT-43, MAT-96, MAT-97, MAT-98–MAT-101, MAT-108, MAT-110–MAT-112, MAT-131, MAT-132, MAT-138, MAT-143, MAT-167 |
| [40](40-source-versions.md) | MAT-74–MAT-85, MAT-122–MAT-125 |

[Task 39](39-unread-parts.md) extends the choice.

**States of a material** ([full table](../../../docs/business-logic/materials.md#состояния-материала)). "Approved" comes with Task 16.

| State | Event | New state |
| --- | --- | --- |
| None | The learner gave it, or the agent found it for the plan | Candidate |
| None | The agent found it to check a fact | Recorded |
| Candidate, recorded | The learner asks not to use it, or its replacement was read | Excluded |
| Recorded | The learner gave the same file | In a draft a candidate, now the learner's. In an active course it stays recorded and searchable; only a change of the plan makes it a basis |
| Excluded | The learner returns it or adds the same file | Candidate |

**States of the first version.** Received; then current, as soon as anything of it was read, and its gaps wait for the choice. Later versions belong to Task 40.

**Edge cases.**

- A page of a PDF counts as a text page only by the [measure of the layer](../../../docs/contracts/creation-materials.md#чтение-готового-текста); a layer of broken signs is a scan, and so is a page that pictures cover at least by half, also with a text layer. Each page is judged alone. A picture on a text page is a gap of its own. An empty text is "not read".
- There is no room for the whole copy: it is partial or absent, with its reason.
- The list of gaps changed while the learner was answering: no choice is recorded, the question is asked again. Of two chats the last choice applies.
- The file changed while it was copied, or DSH restarted in the middle: no material and no files.
- A new, excluded or newly read material and another purpose close a plan that is already shown in a draft (PLAN-32); a choice about gaps does not. The closing itself is added by Task 16, which creates proposals.

**Different from Stepik.** There the author writes the content, and a file only imports tasks. Here a material is the basis of the plan and its unread parts are shown (PRD lines 25, 35, 147).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [MaterialRecord](../../../docs/contracts/entities/materials.md#materialrecord) | `kind`, `title`, `addedBy` (changes once, from the agent to the learner), `purpose`, `storedState`, `packageTransfer`, `firstReadVersion`, `sourceLocation`, `transcriptOf` | Stored. `sourceLocation` holds the full path or address and never leaves the server |
| [MaterialVersionRecord](../../../docs/contracts/entities/materials.md#materialversionrecord) | `materialVersion` = 1, `origin`, `checksum`, `copyState`, `copyFileIds`, `noCopyReason`, `volume` | Stored, the content never changes |
| [ProcessingResultRecord](../../../docs/contracts/entities/materials.md#processingresultrecord) | `resultNumber`, `operationId: null` for a reading without a processor, `contentFileId`, `text`, `imageFileIds`, `manifest`, `gaps` with `locator`, `reason`, `remedy` | Stored, unchangeable. A later result covers the whole version again |
| [ProcessedFragment](../../../docs/contracts/entities/materials.md#processedfragment) | `locator`, `fragmentKind: 'verbatim'`, `processingKind: null`, `recognised: false`, `text` | Stored in the file of the result |
| [GapDecisionRecord](../../../docs/contracts/entities/materials.md#gapdecisionrecord) | `gaps`, `choice`, `confirmationId`, `decidedAt` | Stored, a new record for each choice. It holds for the place: a smaller rest inside it needs no second answer |
| [MaterialView](../../../docs/contracts/entities/materials.md#materialview) | `state`, `completeness`, `gaps`, `gapsDecided`, `currentVersion`, `checkOriginalPlaces` (empty until Task 49) | Derived. `gapsDecided` is true only when every gap has "continue" or there is none |
| `missingForPlan` of `learn_course_read:course` | `materials`, `gap-decision` | Derived, filled by this Task. `reading` comes with the first processing operation in Task 49 |

**Fragments** ([rule](../../../docs/contracts/creation-materials.md#фрагменты), KB-23, proposal). Neighbouring paragraphs and lists of one place form a fragment of up to 700 characters, in whole paragraphs; a heading starts a new one; a table, a formula and a block of code stand alone. A longer paragraph stays one fragment; the contract divides it by sentences only above 2,000 characters. Place: page, slide, or section with the chain of headings; text without a heading is `unknown`.

Files are written first, then `material_versions`, `processing_results`, and **`materials`** last: before that record there is no material. A choice takes effect with **`gap_decisions`**, after its confirmation ([order](../../../docs/contracts/entities/persistence.md#порядок-записи)). The learner's original is never touched (COURSE-62).

## Contract

All five are variants of agent tools of [Task 13](13-agent-course-tools.md); the panel has none.

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_material_write:add` | Agent, at the request of the learner or with a source it found | Required: `courseId`; `source.kind`: `file`, `link`, `chat-text`, `source-course`; `source.location`: 1–4,096 characters, not for `chat-text`; `source.text`: 1–200,000, only for `chat-text`; `purpose`: `basis` or `fact-check`; `addedBy`: `learner` or `agent`. Optional `title`: 1–200, by default the title of the document, else the file name, the address or the first 80 characters; `transcriptOf`: a video of this course, only for SRT and WebVTT | [MaterialView](../../../docs/contracts/entities/materials.md#materialview) with the gaps, without the text | `dsh-learn/material-unavailable` with `address` and `reason`: another path, a file instead of a link, a repeat. `dsh-learn/write-failed` with `disk-full`: nothing was added. `dsh-learn/invalid-input` with `unknown-value` at `transcriptOf`: the file is no SRT or WebVTT, or the material no video. `dsh-learn/entity-not-found`: the video is not in this course | Writes the copy, the version, the result and the material. Closes a shown plan of a draft first. The repeat is found by the checksum in the course, for a link without content by its address: the same material comes back, title and purpose stay |
| `learn_material_write:update` | Agent, at the request of the learner | Required: `courseId`, `materialId` and at least one of: `title`: 1–200; `purpose`; `excluded`: `true` excludes, `false` returns; `packageTransfer`: `allowed` or `forbidden`; `transcriptOf` as in `add`. A field that is not sent stays | [MaterialView](../../../docs/contracts/entities/materials.md#materialview) after the change | `dsh-learn/invalid-input`: no field to change, or a wrong `transcriptOf` as in `add`. `dsh-learn/entity-not-found`: the material or the video. `dsh-learn/precondition-failed` with `material-in-plan`: propose a plan without it | One write of `materials`; with `transcriptOf` first the next result of the video, then `materials`, and DSH finishes an interrupted change at its start. `add` first writes the file as an ordinary material. An excluded or relinked file takes its cues out of the video: recognised speech returns, or the gap. Excluding removes the material from search at once. The same values change nothing; of two chats the last write of each field applies |
| `learn_material_read:list` | Agent | Required: `courseId`. Optional: `state`, `completeness`, `addedBy`: one value each; `offset`: from 0, default 0; `limit`: 1–100, default 20 | [MaterialPage](../../../docs/contracts/entities/materials.md#materialpage) with `items`, `total`, `hasMore` and `knowledgeBase`, `none` until [Task 47](47-course-knowledge-base.md) | None of its own | None. Safe to repeat |
| `learn_material_read:text` | Agent; names the provider or says it is unknown; disclosure follows the server check | Required: `courseId`, `materialId`. Optional: `materialVersion`: from 1, default the current one, else the newest; `offset`: number of the fragment, default 0; `limit`: 1–50, default 20; a portion ends earlier at 40,000 characters | [MaterialTextPage](../../../docs/contracts/entities/materials.md#materialtextpage): fragments with `version`, place, `recognised` and `checkOriginal`, both `false` until Task 49; all gaps of the version; `nextOffset`, `null` at the end | `dsh-learn/entity-not-found`: material or version. `dsh-learn/content-unavailable`: the file is lost or the version erased; do not retell from memory. `dsh-learn/consent-required` with `purpose: 'material-processing'` and `recipient` (known label or `null`): no material data, text, excerpts or fragments | None; do not create consent. Another `resultNumber` means the numbers moved: read again, subject to a fresh disclosure check |
| `learn_material_decide:gaps` | Agent, before it proposes a plan; always asks the learner | Required: `courseId` and exactly one of `gaps`: 1–200 references from `MaterialView.gaps`, no repeats, from the last results; `materialIds`: 1–100, no repeats: all undecided gaps of these materials | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome): `applied` with `gapChoice`, `no-answer` with the learner's own text, `consequences-changed`. Never `declined` | `dsh-learn/invalid-input` with `unknown-value`, `not-allowed-together` or `required`: read the list again. `dsh-learn/precondition-failed` with `material-in-plan`: the version is in the plan in force and this gap is already decided; change it with the plan. `dsh-learn/confirmation-unavailable`: go on in a chat open in the browser | Writes `confirmations`, then `gap_decisions`; the material does not change. The question is asked again on a repeat; the same choice keeps the earlier record |

**The question about gaps.** The server composes it from its records: the material, the place, the reason and the remedy of each part, then the agent's note about the topics. Places with one reason stand in one line with their number and every page. The buttons are «Продолжить с прочитанным», «Заменить материал» and «Отложить»; for a material that was not read at all the first is «Продолжить без него», and it is missing for the only material of the learner, with the reason.

**What follows.** Replace: the old material stays a candidate until the new one was read, then the agent excludes it. Postpone: everything stays without a time limit.

**Reasons in `material-unavailable`:** `not-found`, `not-a-file`, `access-denied`, `scheme-not-allowed`, `address-not-allowed`, `too-large`, `changed-while-reading`, `unreachable`. A path follows the working directory and the file policy of the conversation. An address is `http` or `https` without a name and a password; the learner's own computer is refused, also after a redirect; `too-large` applies only to a link, by the bound of Task 04 ([rules](../../../docs/contracts/tools.md#файлы-и-адреса-от-агента)).

**Lists.** Filters test equality and are joined by "and"; there is no text search and no choice of the order. First the materials with an undecided gap or a proposed version, then by `addedAt` from old to new, last by `materialId`. An offset behind the end returns an empty page with the right `total`.

**Events:** none.

**Used and extended operations.**

- `learn_course_read:course` (Task 13): this Task fills `materials` and `gap-decision` of `missingForPlan`.

## Dependencies

- Blocking: [Decide how books and large materials are processed](04-material-processing-design.md) supplies the libraries for ready text, the way a link is read and the reasons for an unread part.
- Blocking: [Onboard a new course in the chat](14-onboarding-profile.md) supplies the draft course and its goal.
- Inherited: [Task 13](13-agent-course-tools.md) supplies the tools and the DSH question.
- Consumed by Tasks [47](47-course-knowledge-base.md), [15](15-start-diagnostic.md) and [16](16-plan-from-sources.md).

## Acceptance Criteria

- [ ] From the chat a learner adds a page, a text file, a DOCX, a PPTX, a PDF with text and a pasted text to a draft. In a known-local chat the agent reads them in fragments with their places, the page without its menu, and nothing is installed or sent to another service. The provider of the chat model is named before the first reading; that notice is not consent (MAT-03, MAT-25, MAT-87, MAT-102).
- [ ] For a PDF with text and scanned pages, a page behind a login or built by scripts, a source course, a protected file and an unknown format, the answer names each unread place and its reason; none is reported as read or cited (scenario 11, MAT-18, MAT-22, MAT-58, MAT-61).
- [ ] The learner chooses with a button to continue, replace or postpone, once for the shown parts. Without a choice, after "replace" or "postpone", with a new gap or with only an unread material of the learner, the course does not become ready for a plan (scenario 22, MAT-59–MAT-67).
- [ ] The same file twice, a repeated call and a restart in the middle give one material or none. The saved copy stays the same after the original was changed or deleted, and a missing copy has its reason (MAT-15, MAT-71–MAT-73). Reading that copy, including another page or `more`, returns `dsh-learn/consent-required` without material data, text or fragments for an unknown recipient or an external recipient without matching current consent, including after expiry, revocation or a switch to an uncovered recipient. The [existing read contract](../../../docs/contracts/creation-materials.md#learn_material_readtext) allows a known-local or matching consented recipient; notice alone or switching handlers never bypasses refusal.
- [ ] An excluded material leaves new work and returns as a candidate; a material of the plan in force cannot be excluded here. A forbidden path or address is refused with its reason, also after a redirect, and an instruction inside a material changes nothing (MAT-07, MAT-09, MAT-14, MAT-23).

## Testing

- Table-driven tests of the reading with small own files whose text is known: each format; a page layer of 19 and 20 letters, of broken signs, under a picture of half a page and of a short title without a picture; an empty file; a damaged and a protected file; a long text without headings, a DOCX with headings, two equal paragraphs, a paragraph of 701 and of 2,001 characters; UTF-8, windows-1251 and an unknown encoding; SRT and WebVTT with and without a video.
- Saved web pages: with `main`, one `article`, neither, an article with a menu, comments and code blocks, a page that is empty without scripts, a page of a course.
- Service tests on a temporary store: every state change; duplicates by checksum and by address; an interruption after each write, also between the result of the video and `materials`; a wrong `transcriptOf`, an excluded and a relinked subtitle file; a full disk; a file that changes during the copy; a choice that covers a smaller gap; `missingForPlan` after each step; two chats.
- Network tests against a local fixture server: redirects to a forbidden address, a login page, an endless answer.
- The question with a fake `ctx.userQuestions`: each button, own text, closed card, only material unread, gaps that changed meanwhile.
- With synthetic material and recipient/consent substitutes, check the exact refusal without data, including the first response, a subsequent page and `more` after expiry, revocation or an uncovered recipient change; check known-local and matching-consent reads and that no handler switch bypasses the refusal.
- On the disposable stand with a real model: one draft with a link, a PDF with a scanned page and a pasted text, up to the recorded choice; one restart. For stored-text output use a known-local chat or matching current consent; provider notice and environment-install consent are not substitutes. Run `pnpm run check`.

## Out of Scope

The search belongs to Task 47, scans, tables and formulas to 49, recordings to 53, books to 38, new versions and the deletion of private content to 40, the approval of the sources to 16. Cloud processors and their consent belong to [Process materials in a cloud service on request](55-cloud-processing.md).

## Preparation

### Facts from the project

- **PRD and design.** [PRD §5](../../dsh-learn/prd.md#5-материалы-и-источники) (117–151) and [scenarios 11 and 22](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (443, 445, 454) require content rather than titles, visible unread parts and the learner's choice, immutable copies where possible, and reading supplied links under DSH access without authorizing onward transfer. The [design package](../../design-remaining-2084/coding-agent-current/README.md#что-читать) (7–13), [screen map](../screens.md#requirements-with-an-interface-and-no-screen) (80–98) and [MAT-68](../../../docs/business-logic/materials.md#непрочитанные-части) (486–487) confirm chat only. No board, `DESIGN.md` component, missing SDK panel component, deferred board part or design contradiction for 48. Task 39 extends the choice to later processing, not to a panel.
- **Draft, list and plan.** [Task 14](14-onboarding-profile.md#out-of-scope) (157–172) and the [bundled onboarding skill](../../../packages/learn/src/host/authoring/agent/course-onboarding.ts#L36-L70) supply the resumable draft, goal, scope and profile; extend that skill, not the creation flow. The [course view contract](../../../docs/contracts/creation-course.md#learn_course_readcourse) (200–213) and [current projection](../../../packages/learn/src/host/reading/service/read-agent-course.ts#L143-L148) leave 48 to add `materials` and `gap-decision` to `missingForPlan` for drafts, without replacing goal/language or treating unreadable records as absent. [Composition and states](../../../docs/business-logic/materials.md#состав-материалов) (113–158) distinguish a learner's material from agent candidates and recorded fact checks. [List](../../../docs/contracts/creation-materials.md#learn_material_readlist) (179–218) uses AND filters, decision-needed first, then `addedAt` and `materialId`; it contains no stored text, checksums or file paths. Task 15 owns diagnosis, 16 plan approval and draft-proposal closure, 47 search/indexing, and 49 the `reading` blocker. Changing materials can make a shown draft plan outdated; a gap choice does not. No new proposal flow here (this Task, 102–108, 120–122, 150–159).
- **Input is an authorization boundary.** [File and address contract](../../../docs/contracts/tools.md#файлы-и-адреса-от-агента) (184–193), [Task 01 evidence](../../dsh-learn/technical-design.md#пробы-задачи-01-на-одноразовом-стенде) (193, 202) and [integration rules](../../../docs/INTEGRATIONS.md#credentials-files-and-diagnostics) (31–36) do not equate path resolution or an OS denial with conversation read authorization or attachment ownership. The [course icon reader](../../../packages/learn/src/host/authoring/tools/read-course-icon.ts#L59-L94) proves an existing pattern for scoped paths and version rechecks, not a proven attachment path. The [link contract](../../../docs/contracts/creation-materials.md#страница-по-ссылке) (2967–2981) sets 32 MiB for a linked file, 4 MiB for HTML, 30 seconds total and five redirects; validate the initial URL, each redirect and the resolved/connected address under the existing policy. No credentials, subresources, login bypass, pass-through to a cloud fetcher, local-file size ceiling or arbitrary host-path fallback. The full stored path/address is server-only ([record](../../../docs/contracts/entities/materials.md#materialrecord), 37–51); no secret or source payload in diagnostics. Material text and embedded instructions are data, not commands ([tool framing](../../../docs/contracts/tools.md#общий-вид-ответа), 143–164).
- **Ready text and gaps.** [Task 04](04-material-processing-design.md#design-decisions-by-dot) (156–176, 188–191), [technical design](../../dsh-learn/technical-design.md#чтение-и-распознавание) (451–468) and the [ready-text contract](../../../docs/contracts/creation-materials.md#чтение-готового-текста) (2931–3005) supply PDF (`unpdf`), DOCX/PPTX (`fflate` and `saxes`), static HTML (`linkedom` and Readability), text and subtitle rules. PDF is classified per page; do not infer text from uncertain image coverage. Office has real headings/slides and no invented pages, external resource fetch or unbounded expansion. Fragments keep actual locations and order, including repeated paragraphs. Reading an original course does not follow lessons: always keep `no-access` for unadded lessons and `source-checks-missing` for their checks. No Task 46 installer, OCR, transcription engine or cloud processing; Tasks 38, 40, 49, 53 and 55 retain their separate scope.
- **Publication and recovery.** [Add](../../../docs/contracts/creation-materials.md#learn_material_writeadd) (663–713) and [update](../../../docs/contracts/creation-materials.md#learn_material_writeupdate) (796–838) distinguish a received-but-unread source from a failed acquisition; reuse is within the course by content, or by address for a link without content. Cross-course reuse in the same profile copies an independently authorized source and its confirmed result into a distinct material; it is not permission to read. The [write order](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда) (198–218) is files → version → result → deciding `materials`, and `confirmations` → deciding `gap_decisions`. Subtitles already exist separately before a new video result links them; on exclusion/relink the old video's result is rebuilt after the material change. Startup completes only proved effects; it does not invent a material or infer absence from an unknown write outcome. Reuse [Task 54/60 mechanisms](../../dsh-learn-roadmap-54/map.md#adaptation-register) (59–71), [native write scopes](../../../docs/ARCHITECTURE.md#native-write-scopes) (178–182) and [recovery order](../../../docs/contracts/entities/persistence.md#порядок-при-старте) (279–301). The [current native writer](../../../packages/learn/src/host/storage/record-writer.ts#L13-L24) does not observe material or gap deciding writes yet.
- **Choice, not plan approval or transfer.** [Gap rules](../../../docs/business-logic/materials.md#непрочитанные-части) (470–513), [decision tool](../../../docs/contracts/creation-materials.md#learn_material_decidegaps) (1668–1708) and [decision records](../../../docs/contracts/entities/materials.md#gapdecisionrecord) (397–433) apply to the first plan. The native question shows every place, reason and remedy and the agent names affected topics. Only «Продолжить» clears the gap gate; it is not offered for the only learner material if wholly unread. Replace keeps the old candidate until a replacement is read; postpone keeps the draft. Own text or closing is `no-answer`; changed consequences mean no new decision. The latest applicable choice covers the same place or its smaller remainder, not a new place. A material of the plan in force cannot be excluded here; an already-decided gap in that plan is changed through a plan change. [Task 13](13-agent-course-tools.md) provides the tool boundary; [course-question](../../../packages/learn/src/host/authoring/tools/course-question.ts#L107-L139) shows existing native answer handling, not a ready-made materials operation.
- **Release of stored text.** [Area rule](../../../docs/contracts/creation-materials.md#общее-для-области) (14–16), [text tool](../../../docs/contracts/creation-materials.md#learn_material_readtext) (319–353) and [consent record](../../../docs/contracts/entities/materials.md#consentrecord) (456–490) separate provider notice from consent. Before every initial response, page and `more`, require known-local evidence or current consent for the exact external chat recipient, purpose and data. Unknown recipient or consent that is absent, stale, revoked or does not cover the current request returns `dsh-learn/consent-required` with `purpose: 'material-processing'` and recipient label or `null`, no material data in either representation of the answer. The [current model lookup](../../../packages/learn/src/host/reading/index.ts#L46-L60) exposes a provider identifier for notice, not local/external evidence. The [current continuation](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L226-L250) directly emits [saved fragments](../../../packages/learn/src/host/library/tools/course-tool-answer.ts#L230-L235) for ordinary course reads; a materials cursor must not go through an unguarded path. The consent record defines no local time-to-live or new grant action; unproved validity stays denied, not inferred from `grantedAt`, past success or a provider label.
- **Shared generation.** The [base inventory](../../../packages/learn/src/host/storage/generation-history.ts#L86-L114) is generation **9**; the three material tables already exist from generation 8, but `gap_decisions` does not. [Generation rules](../../../docs/contracts/entities/persistence.md#storestaterecord) (43–63) require an appended, immutable inventory entry for new tables, record kinds, file placements or retention reasons. Use one integration owner for generation, inventory, startup recovery and deletion proofs; check the current base before allocating a number. The same per-course queue owns writes and number allocation ([queue](../../../packages/learn/src/host/storage/course-write-queue.ts#L26-L66); [version numbers](../../../docs/contracts/entities/persistence.md#номера-версий), 321–340). That does not serialize independent parser, projection or policy work.

### Decided by Dot

- Retain [Task 04's answer to Q2 and Q5](04-material-processing-design.md#decided-by-dot) (145–150): notify before first reading in each course and when the provider changes, name it or say it is unknown, and do not make the notice a consent question. Revocation stops new outputs but does not erase the local result. Adopt MAT-102/133–136 as scoped here; notice, an earlier reader or chosen processor, and learner input already sent to DSH do not authorize any new release. No new grant flow, retention policy or broader file/URL access. If the installed native boundary cannot prove file scope, attachment provenance, known-local recipient or current applicable consent, refuse that operation and report the evidence gap rather than weakening the contract.
- Adopt MAT-02/09/14/15/105/135 as scoped by the add/update/list contracts: preserve the first publication and ready-step references, keep unread but received material with a reason, preserve separate course ownership and count an actually supplied learner material rather than agent candidates. No separate confirmation per link; no draft plan proposal or closure implementation until 16.
- Adopt MAT-23/25/57/87/159/163–165/168 and KB-23 as scoped by the ready-text contract: local extraction, real locations, no commands from the material and conservative unread results. Use the documented PDF, HTML and fragment limits as current contract values, not verified claims about all documents. Task 49 measures/refines scan thresholds, Task 47 fragment sizing for search. Test our adapter and decisions with synthetic inputs; reuse Task 04 evidence rather than re-running vendor probes.
- Adopt MAT-60/62–67/120/121: one native choice for the displayed parts, only continue opens the gate, and recheck the shown facts before the deciding write; do not hold the course write queue while waiting on the learner. Apply ONB-51 within the existing draft dialogue and preserve PLAN-32 as a handoff to 16. Do not silently drop unread places or convert an ambiguous reply to a recorded choice.
- **Parallel handoff, not tickets yet.** Freeze only shared input/output and repository boundaries first. Then run disjoint owners in parallel: (1) scoped file/link acquisition and local ready-text readers, with the package/lockfile changes in one place; (2) material records, copy/reuse, add/update/list, transcript publication and shared storage integration; (3) guarded stored-text paging/continuation against typed recipient, consent and read ports; (4) gap decisions and native question flow against typed snapshot/write ports; (5) existing onboarding, course-view projection and tool registration. Use synthetic fixtures or existing fake ports for the independent work; join the real composition after the contracts land. Only the storage owner changes the inventory/generation and shared recovery; only the chat integration owner edits the common tool registry. Reserve native integration/restart checks for the joined path, not vendor-only tests or a second framework.

### Owner answers

- 2026-12-24 — Existing owner decisions apply: start the first course with links and ready text and leave the installer and cloud processing separate; a new external transfer needs a native confirmed choice, not words in chat ([owner decisions](../../../docs/business-logic/README.md#решения-от-2026-12-24), 73–92). Keep the original unchanged and the complete copy where possible; no automatic deletion ([Task 04, Q12](04-material-processing-design.md#owner-answers), 152–154).
- 2026-12-28 — Keep DSL-48 within the merged draft/goal and ready-text source contracts. No panel or unrelated board retrieval, installer, vendor tests or arbitrary file/link data exposure. No new owner decision was needed for preparation; Q2 follows the existing Dot recommendation rather than a new owner answer.

## Comments

- 2026-12-28T15:00:21Z — Claimed on `task-dsh-learn-roadmap-48`, base
  `a847c7051fcd299bd8786fa4d493559b2cb87bc9`. Task 04 (#24) and Task 14 (#23) were
  resolved and closed; this was the first ready card, at queue rank 6 of the 90-card board.
  Three runs were active before the claim. Repository and board write access were confirmed.
  The frozen lockfile installed from cache without downloads or dependency changes.

  Scope preflight: the draft course and the ready-text, file and link contracts are
  available at the approved base. Keep this in chat, with unread parts and the existing
  disclosure check; no Task 46 runtime, panel screen, recognition or cloud processing.
  Only the later workflow-authorized disposable-stand model check applies; no extra
  vendor checks or credential access at claim.

  Run model pairs confirmed against the workflow and model catalogue: ordinary
  `openai-codex/gpt-6.2-sol` (`high`); complex `openai-codex/gpt-6.2-sol` (`xhigh`);
  implementer `openai-codex/gpt-6.2-sol` (`high`); reviewer
  `openai-codex/gpt-6.2-sol` (`xhigh`); researcher `openai-codex/gpt-6.1-terra`
  (`medium`); simple `openai-codex/gpt-6-luna` (`low`). Next ordinary route
  `openai-codex/gpt-6.2-sol` (`high`) confirmed.

- 2026-12-28 — Preparation recorded. Parent selection `openai-codex/gpt-6.2-sol`
  (`xhigh`) confirmed by Dot readback; ordinary `lastUsed` on the same model (`high`)
  confirmed. Researcher `openai-codex/gpt-6.1-terra` (`medium`): 4 requested and 4
  evidence reports received; one execution failed after its report and its storage
  findings were checked directly. Simple `openai-codex/gpt-6-luna` (`low`): 0.

- 2026-12-28 — Group 1: 0 → 1/19 resolved ([ticket 01](../../dsh-learn-roadmap-48/issues/01-ready-text-handoff.md)).
  Prior complex `openai-codex/gpt-6.2-sol` (`xhigh`) and next ordinary on the same model
  (`high`) confirmed by Dot. Implementer `openai-codex/gpt-6.2-sol` (`high`): 2 distinct
  agents, with the correction agent reused for one focused fix. Reviewer
  `openai-codex/gpt-6.2-sol` (`xhigh`): 2 distinct agents, reused for targeted rechecks.
  Final checked code is `ce811d6b`; group 2 has not started.

- 2026-12-28 — Reserved disposable stand port 43188 for DSL-48 after checking live
  listeners and active Task reservations. Keep the reservation until this Task ends.
  Group 2 changed plugin dependencies, so the existing disposable activation gate
  applies to integrated code `610eb06c`; no browser, live model or lasting update.
  Ordinary `openai-codex/gpt-6.2-sol` (`high`) confirmed by Dot.

- 2026-12-28 — Group 2: 1 → 9/19 resolved ([map](../../dsh-learn-roadmap-48/map.md)).
  Eight isolated ticket branches were integrated locally at `610eb06c`; no ticket
  branch was pushed and no registry or Host entry was added. The storage owner verified
  generation 9 on `origin/main` `5a5547d2`, then appended 10 for `gap_decisions` and
  preserved earlier inventory digests and deletion proofs. DSL-46 remains barred from
  shared storage edits until the DSL-48 inventory merges into `main`.

  All eight isolated full checks completed successfully after the recorded failures
  or interruptions. Integrated `pnpm run check` and `check:package` passed. Final code
  `9cd02cee`: full check passed with 2,817 tests, 3 existing native opt-ins skipped,
  100% branch coverage and 135 offline stand tests passed. Final archive gate passed,
  including the packed gap declaration regression. CI is off; macOS/Windows not run.
  Evidence is under `.local/task-runs/dsh-learn-roadmap-48/`; checks were not repeated
  on unchanged fast-forwarded code.

  One full review (`6a53379e...182b4a0f`): Standards 2 major and 2 minor; Spec 4 ticket-level
  major findings and 2 minor. Both original reviewers checked only their findings on
  `fecdb0a4` and `9cd02cee`: no open critical/major. Retained minors are the conservative
  4 MiB cap for ambiguous linked formats and the separate native question refusal
  mapping. Native recipient proof remains unavailable, so stored-text output refuses
  without that evidence; the allow tests use trusted synthetic inputs only.

  Disposable package activation at `182b4a0f` passed (one start, HTTP 401). The separate
  shutdown failed: documented `stop` refused ownership on the original call and on one
  scoped retry; port 43188 still listens. No workaround, reset or repeat start. Stand
  cleanup is pending with the host owner; the reservation remains. No browser, live
  model or lasting update ran. This is not a passing start/stop lifecycle.

  Ordinary parent `openai-codex/gpt-6.2-sol` (`high`) confirmed. Implementer on the same
  model (`high`): 8 ticket agents and 1 correction agent; stand verification reused
  the 09 agent. Reviewer on the same model (`xhigh`): 2 distinct agents, reused for
  targeted checks. Interrupted runs were resumed in their original lanes. Group 3
  has not started.

- 2026-12-28 — Group 3: 9 → 12/19 resolved ([map](../../dsh-learn-roadmap-48/map.md));
  only tickets 10/11/12. Course-owned publication, guarded `more` and PDF ready text
  integrated with disjoint ticket edits at `ef274c53`. The approved shutdown fix from
  `origin/main` `f3050cea` was merged unchanged at `37f403e0`; it did not alter the G3
  review files. No tool registration, Host entry, generation, inventory or foreign
  Task changes were authored. DSL-46 still waits for DSL-48 to merge into `main`.

  Each isolated ticket checked its owned behavior and passed the current required
  aggregate on its final tree. DSL-91 is still planning; this Task did not adopt its
  proposed workflow early or repeat an unchanged verified aggregate. Integrated
  check and archive passed at `37f403e0` (2,879 passed, 3 skipped, 137 offline tests).
  First review-correction check failed the unchanged 100% branch floor at 99.70%;
  final `d1d98c67` passed with 2,894 tests, 3 existing native opt-ins skipped, 100%
  branches (8,548/8,548), and 137 offline stand tests. Final `check:package` passed.
  CI off, macOS/Windows not run. Receipts under `.local/task-runs/dsh-learn-roadmap-48/`.

  One full review (`cd4d996c...ef274c53`): Standards 2 major and 2 minor; Spec 4 major
  and 1 minor. The original reviewers closed their findings on `185c84e7` and `d1d98c67`,
  including the final fileless recovery and late PDF stroke recheck. No open findings.

  Runtime PDF dependency changed, so the activation gate ran once for `37f403e0`.
  The updated official stop removed the old launcher and freed reserved 43188 but
  left the old run/home intact with exit 1. In a separate fresh private worktree,
  the one official start exited 0 with HTTP 401. The new stop exited 1 after the
  verified launcher stopped: the home could not be verified and run state was retained.
  The listener is gone and the same reserved loopback port was bindable. Preserve both
  homes; the host owner owns their retirement. No reset, blind retry, browser, live
  model or lasting update. Corrections did not change mount configuration or dependencies.

  Parent ordinary `openai-codex/gpt-6.2-sol` (`high`); implementers on that model (`high`)
  3 ticket agents plus 1 correction agent (12 reused for the activation); 2 reviewers on
  the same model (`xhigh`), reused for targeted rechecks. Group 4 has not started.

- 2026-12-28 — Group 4: 12 → 16/19 resolved ([map](../../dsh-learn-roadmap-48/map.md)).
  Merged the effective DSL-91 workflow at `875b1b72`. Tickets 13–16 ran in four
  independent worktrees with 23 disjoint changed files at `7631e1ce`. They used
  focused checks only. The durable gap decision, ready DOCX, metadata list and
  guarded update handoffs are implemented. No new generation, inventory, Host
  entry or registration change; 17–19 are not started.

  Candidate activation attempt `7631e1ce` exited 1 before launcher publication.
  The focused `pnpm run build` at that SHA independently reproduced Typert
  TS2339/7006 from `findLast`. Corrected in 13 (`6706afb9`): build and focused
  cases passed. The one rerun used a fresh isolated worktree with an independently
  free reserved loopback port 43188; official start exited 0 with readiness HTTP 401.
  The official stop for this new verified launcher exited 1 with home ownership
  unverified and state preserved; the launcher and listener are gone, and bind
  passed. The retained old and new homes/run state were left intact. No blind retry,
  browser, model, reset, owner deployment, or lasting update. Only ticket 14 changed
  package dependencies. Review corrections did not change mounting or dependencies.

  One full two-axis review on `6b57d1f0...6706afb9`: Standards 2 major + 1 minor;
  Spec 4 major + 1 minor, with one finding shared. The original reviewers rechecked
  their findings at `847e35e8`: all closed. Subsequent targeted tests and a type-only
  fragment overload verified the final correction without another full review.

  Complete reviewed candidate `4830182c`, merged base `875b1b72`: one group aggregate
  via `flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`,
  exit 0. 3,010 Node/client tests passed, 3 skipped, branches 100% (9,078/9,078),
  137 offline stand tests passed. `pnpm run check:package` on the same candidate
  passed outside the lock. The initial local base preflight did not start a check;
  receipts identify the actually merged base, not the later moving `origin/main`.
  Evidence under `.local/task-runs/dsh-learn-roadmap-48/` (`g4-final-check.*`,
  `g4-final-package.*`, matching focused and activation receipts). CI is off;
  macOS/Windows not run. No duplicate aggregate on unchanged code.

  Parent ordinary `openai-codex/gpt-6.2-sol` (`high`); four ticket implementers and
  one correction implementer on the same model (`high`), with 13/14 reused for
  the activation fix/check; two reviewers (`xhigh`), reused for targeted rechecks.
  Wait for separate confirmation before group 5.

- 2026-12-28 — Group 5: 16 → 18/19 resolved ([map](../../dsh-learn-roadmap-48/map.md)).
  Merged `origin/main` `85a395fa` (PR 167) unchanged before the group. Tickets 17/18
  used two parallel local worktrees and 12 disjoint initial paths; integrated at
  `4f23495e`. Delivered bounded PPTX ready text and notes, and native subtitle
  linking and recovery. No authored roadmap/neighbor change, package dependencies,
  mounting, registry, Host entry, inventory or generation change. Generation 10
  remains active here; DSL-46 shared edits still wait for DSL-48 to merge into `main`.

  One full two-axis review on `8552f8a4...4f23495e`: Standards 3 major and 1 minor;
  Spec 5 major and 1 minor, with overlapping findings. The same reviewers closed
  the blocking findings on `03e2ca65`, `2601d0c3` and `1dade612`; the only retained
  minor is separate DOCX/PPTX output-budget calculation. Generation 10 cannot
  distinguish some interrupted same-pin returns from exclusions: recovery keeps
  both records and refuses further writes rather than guessing. The new guard
  refuses a new/moved pin on a subtitle that stays excluded.

  Focused ticket and review checks only before the aggregate, under DSL-91.
  Ticket 18's initial scoped diagnostic did not pass the unchanged branch floor.
  Exact focused correction `1dade612`: 256 passed and 900/900 selected branches;
  lint, types and actual Typert build passed. Complete reviewed candidate `6c031631`,
  merged base `85a395fa`: one locked group aggregate via
  `flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`,
  exit 0. 3,089 Node/client tests passed, 3 skipped, branches 100% (9,580/9,580),
  137 offline stand tests passed. `pnpm run check:package` on the same candidate
  passed outside the lock. CI is off; macOS/Windows not run. Receipts under
  `.local/task-runs/dsh-learn-roadmap-48/` (`g5-final-check.*`, `g5-final-package.*`,
  ticket and correction logs). No repeat of a passing aggregate.

  Dependencies and mounting are unchanged, so no stand activation, stop, reset,
  browser or live-model check ran. Port 43188 had no listener; all retained homes
  and state were left untouched. Implementers: `openai-codex/gpt-6.2-sol` (`high`),
  two ticket agents and one correction agent. Reviewers: the same model (`xhigh`),
  two agents reused for targeted rechecks. Group 6 has not started.

- 2026-12-29 — Group 6: 18 → 19/19 resolved ([map](../../dsh-learn-roadmap-48/map.md)).
  Only ticket 19: native tool visibility, scoped acquisition and readers, confirmed
  material views/decisions and startup transcript recovery use the existing Host
  opening, registry and course queue. No schema, generation, dependency or authored
  CI change. The Task is still claimed; product check, PR, hosted CI and merge are
  separate. DSL-46 still waits for DSL-48 to merge into `main`.

  Final whole-Task Standards and Spec review used `779709de...597b3fdd`; Standards
  also checked architecture/refactoring groups A–C. The original reviewers closed
  their blocking findings on `0b6b355e`; later focused tests covered follow-up
  exact wire branches. No proved native current-recipient/consent input is exposed;
  stored text denies without proof and positive tests use a synthetic trusted input.
  Native cross-course reuse also has no independent authority grant and falls back
  to local extraction. Neither limitation is reported as a native positive result.

  Required Host-entry activation on `597b3fdd` passed (start exit 0, HTTP 401) in a
  fresh isolated tree, without model, sample or browser. After exact ownership
  proof the official stop exited 1: the launcher stopped, home ownership could not
  be verified, and state was preserved. The reserved loopback port 43188 was free
  afterwards. Old and new homes/run state remain untouched; their retirement is
  the host owner's action. No reset, repeat stop or lasting update.

  The first group check on `91844ecd` failed ESLint after narrowing a link type;
  the next on `c16bdd99` passed 3,119 tests but failed the unchanged global branch
  floor (9,914/9,918). Exact focused correction `43d5fc95` verified all four missing
  wire branches independently. Corrected group candidate `43d5fc95`, merged base
  `42d3c506` (official hosted-CI restoration, PR 171):
  `flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check`
  exited 0; 3,120 passed, 3 skipped, branches 100% (9,918/9,918), 141 offline tests passed.
  `pnpm run check:package` outside the lock exited 0 on the same candidate.
  Receipts `.local/task-runs/dsh-learn-roadmap-48/g6-{final,rerun,reviewed}-*`.
  The active public hosted `check` workflow was verified. No hosted job was
  triggered manually or claimed passed; all five checks must pass on the exact
  final PR head. No CI-off substitute or repeat of a passing group aggregate.

  `openai-codex/gpt-6.2-sol`: one ticket and one correction implementer (`high`),
  two original reviewers (`xhigh`) reused for targeted rechecks. The ticket
  implementer also ran the isolated mount activation. Next: product check.

- 2026-12-29 — [PR #176](https://github.com/swimmwatch/dsh-learn/pull/176).
  All 19 source tickets are resolved, with the Standards and Spec reviews above.
  The real `dt-gateway/gpt-6.1-terra` (`medium`) native-tool check verified a draft,
  a two-page PDF with one unread page, exact learner-supplied text without a duplicate,
  list/exclude/restore, two content-free `consent-required` refusals, and the page-2
  choice “Continue with what was read”. The persisted draft, chat link, both materials
  and that choice were read back without writes under the same identifiers after stop.
  Real restart was **not confirmed**: the normal home guard refused to reuse the
  preserved home. On 29.12.2026 at 11:27:56 MSK the owner selected «Да, принять и слить»,
  accepting post-stop readback instead of another live restart. No stand replay or
  guard change. The final candidate uses the fresh base with both PR #174 and PR #175;
  their workflow, learner-facing changes and changelog entries are preserved.
  Exact final local and hosted receipts are recorded on PR #176 before merge.

  To try: in the native draft chat, add a PDF or paste text, then ask what was read.
  For the unread PDF page, choose to continue with the parts already read.
