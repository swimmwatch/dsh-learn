# 40: Keep prepared modules when a source changes

**Stage:** Stage 5: books and large materials

**Blocked by:** 19, 38

**Issue:** #63

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §5.4 (lines 141–151); PRD §11 scenarios 12 (line 437); [versions of sources](../../../docs/business-logic/materials.md#версии-источников): MAT-71–MAT-85, MAT-122–MAT-125, and their [states](../../../docs/business-logic/materials.md#состояния-версии); [plan](../../../docs/business-logic/plan-and-modules.md): ADAPT-18, ADAPT-33, ADAPT-34, MOD-43; [knowledge base](../../../docs/business-logic/materials.md#база-знаний-курса): KB-06, KB-08, KB-18; contracts [`learn_material_write:refresh`](../../../docs/contracts/creation-materials.md#learn_material_writerefresh), [`learn_material_decide:version`](../../../docs/contracts/creation-materials.md#learn_material_decideversion), [`learn_discard:material-version`](../../../docs/contracts/creation-materials.md#learn_discardmaterial-version); the check of sources in [module preparation](../../../docs/contracts/creation-course.md#подготовка-модуля); [order of writes](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §5.4; scenarios 12; operations `learn_material_write:refresh`, `learn_material_decide:version`, `learn_discard:material-version`

**Shares:** rules MAT, ADAPT, KB

**Tickets:** about 3–4.

## Context

A page changes and a file moves after a lesson was made from it. [Task 48](48-add-materials.md) already saves a copy of what was read and says when it cannot, and every reference names the version it used. What is missing is the second version: nobody notices a change, the learner cannot accept or decline it, and the content of a private file cannot be erased.

## Goal

Prepared lessons and attempts stay tied to the source version they were made from. The learner sees that a source changed, what changed and what depends on it, and decides in the chat; the content of a version can be erased on request.

## Scope

- **Checking a source** on the learner's request, by `learn_material_write:refresh`, and before the preparation of a module that rests on it. The second is done by the server, not by the agent: Tasks 17 and 18 prepare modules without it, this Task adds it with its time limit. There is no background check ([question 10](../../../docs/business-logic/owner-questions.md#вопрос-10), recommendation).
- **Proposing, accepting and declining a new version** with one question that shows the difference, the modules, the lessons and the preparation that would stop. The same answer creates the plan version in which only the reference to the source changed ([question 30](../../../docs/business-logic/owner-questions.md#вопрос-30)).
- **The time limit of the check before a preparation.** Proposal: the sources of a module are checked at the same time, 10 seconds in all. This Task tries it with slow pages and large files and writes the number into the contract.
- **The difference of recognised text.** Two readings of the same scan differ in single characters, so a plain comparison calls every page changed. Proposal: pages are compared by their text, and a page counts as changed from 5 % of different characters on; this Task sets the number with two scans of one book. The answer says that small changes may be missing.
- **Returning** to an earlier or declined version, by the same question.
- **Erasing** the content of a version ([question 6](../../../docs/business-logic/owner-questions.md#вопрос-6), recommendation: the copy, the results and the search data go, quotes in ready lessons stay).
- **A new version that needs an engine** (a scan, a book, a recording): the agent says that the source changed and offers processing by MinerU or faster-whisper; it does not start by itself.
- The decision is made in the chat (MAT-85). The panel shows a source of a lesson in its version with the views of [Task 08](08-text-step.md); no new screen is needed.
- **Instruction of the agent.** This Task writes the dialogue about new versions of sources into the bundled skill for planning of [Task 16](16-plan-from-sources.md) and tries it on the stand in a new chat.

## Business logic

**Actors.** The learner asks for a check, accepts, declines and erases, by the buttons of a DSH question. The agent shows the difference and offers to adapt lessons apart from it. The plugin server compares, stores, asks and applies.

| Rules | What this Task does |
| --- | --- |
| MAT-71–MAT-73 | Every version keeps its own copy as far as possible, says when there is none, and is never changed. The learner's original file is never touched |
| MAT-74, MAT-79 | A moved file or an updated page replaces nothing. Until the decision everything works with the earlier version, the plan, the search and the preparation |
| MAT-75, MAT-83 | Changed content is offered as a new version. A declined one is not offered again until the source changes once more |
| MAT-76, MOD-43 | Checked on request, and by the server before the preparation that needs it, never in the background. A changed source stops no start: the preparation uses the version in force, the answer names the new one, and the agent tells the learner at once, because accepting it stops this preparation. A source that is gone or does not answer in time is unavailable, and its copy is used |
| MAT-77 | The same content at a new address is no new version; only the address is saved |
| MAT-78 | Before the decision the learner sees what was added, changed and removed, and which modules and ready lessons rest on the earlier version |
| MAT-80, ADAPT-18 | An accepted version changes no ready module, no attempt, no score and no reference |
| MAT-81, ADAPT-34 | If topics, order, volume or weight change too, it is a change of the plan with one answer for both, `learn_plan_propose:change` of [Task 19](19-plan-changes.md) |
| MAT-82 | Adapting a ready step to the new version is a separate action with its own consequences and answer, also in Task 19 |
| MAT-84 | The content of a version is kept while a plan, a step or an attempt refers to it or while it waits for a decision |
| MAT-85 | The decision is made in the chat |
| MAT-122 | Without an engine the difference is unknown: the agent says that the source changed and offers processing. The earlier version applies |
| MAT-123, ADAPT-33 | One answer accepts the version and creates the plan version that differs only in the reference. New preparation uses it. The learner is told before the answer which running preparation will stop |
| MAT-124 | A source that is only recorded (fact check) is outside the plan: the answer is needed, a plan version is not |
| MAT-125 | On request the copy, all results, the search data and temporary processing files of a version are erased. Title, number, checksum and reason stay, and so do quotes in ready lessons. A later check does not bring the content back; only the learner does, by giving the file again |
| KB-06, KB-08, KB-18 | The new version enters the base only when it was accepted, and only what changed is indexed. References lead to the version, not to a fragment of the base. An erased version loses its fragments |
| MAT-59, MAT-63 | Unread places of the new version need their choice before it can be accepted. They come from the reading of this version, not from the list of materials |

Proposals in this section, not confirmed by the owner: MAT-63, MAT-70, MAT-76 (question 10), MAT-77, MAT-78, MAT-83, MAT-84, MAT-122, MAT-123 (question 30), MAT-124, MAT-125 (question 6), MAT-168, ADAPT-33, ADAPT-34, MOD-43, PLAN-32, KB-06, KB-08. The other rules are approved.

**States of a later version.** All rows are in the [document](../../../docs/business-logic/materials.md#состояния-версии).

| State | Event | New state |
| --- | --- | --- |
| None | The source has other content | Received |
| Received | Read in full or in part | Proposed; the earlier one stays current |
| Received | Needs an engine, or cannot be read | Received; it cannot be accepted |
| Received, proposed | The source changed once more | Closed; the newer one is received |
| Received, proposed | The learner declines | Declined |
| Proposed again at the learner's wish to return | The learner declines | As before: previous or declined |
| Proposed | Accepted, all gaps decided | Current; the old one becomes previous |
| Previous, declined | The learner asks to return to it | Proposed |
| Current, previous | The original is gone | Unchanged, with the copy if there is one |
| Any with content | Erasing confirmed | Erased |
| Erased | The learner gives the same file again | Received; references open the copy again |

**Edge cases.**

- The source changed again while the question was open: the shown version is closed and cannot be accepted. The newer one is offered apart.
- The source returned to its earlier content: that earlier version is proposed, not a third copy.
- In a draft an accepted version closes the shown plan, and the agent proposes the plan again. Reading a version that nobody accepted closes nothing (PLAN-32).
- After a scan was processed, the check is called again: now it answers `proposed` with the difference.
- The next module of the queue starts by itself after a publication: its sources are checked too.
- The waiting parts of an erased version in stopped operations become unread, `processing-stopped`, so a continuation does not take them.
- A module that rests on an erased current version is not prepared until the learner decides (MAT-70). No other version takes its place by itself.
- A new version of a video does not take over the link `transcriptOf` of its subtitle file, because the times may have moved; the agent gives the link again. If the subtitle file is excluded or erased, the next result of the video is without its cues: recognised speech stands there again, or a gap. Earlier results that lessons refer to keep the cues until the version of the video is erased (MAT-168).
- A version that is being processed or indexed cannot be erased until that operation is stopped. A late answer for an erased version is dropped.
- Erasing does not reach the text that was already read in chats and the packages already exported. The question says so.

**Different from Stepik.** A Stepik lesson keeps no link to a version of its source. Here it does, because the learner must be able to check it (PRD line 150).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [MaterialVersionRecord](../../../docs/contracts/entities/materials.md#materialversionrecord) | `materialVersion`, `origin`, `checksum`, `copyState`, `copyFileIds`, `noCopyReason`, `storedState`, `erasedResultNumber` | Stored. Only the state, the copy and its reason change. `current`, `previous` and `proposed` are derived |
| [AcceptedVersion](../../../docs/contracts/entities/materials.md#acceptedversion) | `materialVersion`, `changeNumber` | Stored in `materials.acceptedVersions` for materials outside the plan. It holds from the course record with that change |
| [MaterialUpdateView](../../../docs/contracts/entities/materials.md#materialupdateview) | `result`, `version`, `difference`, `modules`, `steps`, `operationsToStop` | Derived at each check |
| `changedSources` of [PreparationStartResult](../../../docs/contracts/entities/changes.md#preparationstartresult) and [PublishResult](../../../docs/contracts/entities/changes.md#publishresult) | The new versions found before the preparation, not decided yet | Derived. Empty until this Task |
| `proposals` of the kind `material-version`, `plan_versions` | The version offered, the course change it rests on | Stored before the question. An open proposal with the same basis is used again |

- **New version:** the files, then `material_versions`, which decides. An older proposed version is closed by it.
- **Accepting:** in a plan in force `confirmations`, `course_changes`, and `courses`, which decides. Outside the plan and in a draft `confirmations`, `materials.acceptedVersions`, `course_changes`, and `courses`, which decides; there is no plan version. Before the last write the earlier version applies, also after a crash. Then the server stops the preparation of affected modules (`plan-changed`) and updates the base.
- **Declining:** `confirmations`, `proposals.closure`, which decides, then `declined`.
- **Erasing:** `confirmations`, `material_versions` with `erased`, which decides. From then on nobody gets the content; the files, results and fragments are cleaned up, also after a restart.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_material_write:refresh` | Agent, on the learner's request. Before a preparation the server makes the same check itself | Required: `courseId`, `materialId`. `location`: 1–4,096 characters, required only if no path is saved; default the saved path or address | [MaterialUpdateView](../../../docs/contracts/entities/materials.md#materialupdateview): `unchanged`, also for declined or erased content; `proposed` with the difference; `needs-processing`, where only `difference` is `null` and the lists are filled; `source-unavailable`, also for a text from the chat | `dsh-learn/invalid-input` with `required` for `location`: ask where the file is. `dsh-learn/material-unavailable`: the named place gave nothing. `dsh-learn/entity-not-found` | Writes the copy, what was read, and the version. Plan, lessons, references, base and change number stay. The same checksum gives the same version, also from two chats. `source-unavailable` writes nothing, `unchanged` only a new `location` |
| `learn_material_decide:version` | Agent, after a check or on the wish to return; always asks the learner | `courseId`, `version`: read, not closed, not erased. Both required | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome): `applied` with a new `changeNumber`, `already-applied`, `declined`, `no-answer` (the proposal stays open), `consequences-changed`, `course-changed` (it is closed) | `dsh-learn/precondition-failed` with all of `source-invalid`, `proposal-not-latest`, `gaps-undecided`: process it, take the newer one, or decide the gaps. `dsh-learn/entity-not-found`. `dsh-learn/confirmation-unavailable` | As in Data. Two chats: the first answer applies, the second gets `already-applied`. After a restart before the course record the question is asked again |
| `learn_discard:material-version` | Agent, on the learner's request; always asks | `courseId`, `version` in any state, one at a time. Both required | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome): `applied`, `already-applied`, `declined`, `no-answer`, `consequences-changed`; `changeNumber` is `null` | `dsh-learn/operation-state-conflict`: processed or indexed now, first `learn_stop:operation`. `dsh-learn/entity-not-found`. `dsh-learn/confirmation-unavailable` | Cannot be undone. An erased version gives `already-applied` without a question |

Full descriptions, the source of truth: [`learn_material_write:refresh`](../../../docs/contracts/creation-materials.md#learn_material_writerefresh), [`learn_material_decide:version`](../../../docs/contracts/creation-materials.md#learn_material_decideversion), [`learn_discard:material-version`](../../../docs/contracts/creation-materials.md#learn_discardmaterial-version).

**What the questions show.** A new version: the difference, the modules of the plan and the ready lessons on the earlier version, the preparation that stops, and that ready lessons do not change by themselves; the learner takes the new version or keeps the earlier one. Erasing: the version, the lessons that lose their source, the modules that need it, and what is not erased, for a subtitle file also the cues in earlier results of its video; the learner erases or keeps.

**Lists:** none of its own; the versions stand in `MaterialView.versions`.

**Events.** After accepting: `course` with the new number, and `preparation` for stopped modules; the panel reads `getProgram` and `getCourse` again. After erasing in an active course: `sources`; the panel reads an open source again and shows it as unavailable. A check and a refusal send nothing.

**Used and extended operations.**

- `getSource` and `getCourseFile` (Task 08): return the version named by the reference, with the mark of an earlier version, and nothing of an erased one.
- `learn_work_start:preparation` and `learn_module_write:publish` ([Task 17](17-prepare-module.md)): this Task adds the check before the operation is written, and `changedSources` for the module that starts.
- `learn_material_read:list` (Task 48): the versions and their states; a material with a proposed version stands among those that need a decision. Its `gaps` are those of the version in force.
- `learn_material_read:text` (Task 48) with `materialVersion`: the gaps of the proposed version with their `ref`. The agent decides them by `learn_material_decide:gaps` with `gaps`, not with `materialIds`, and then calls `learn_material_decide:version`.
- `learn_material_write:add` (Task 48): the same file given again brings back the content of an erased version.
- `learn_preview:processing` and `learn_work_start:processing` (Task 49): take the newest version, also one that is not accepted yet; if it is closed, declined or erased, the active one.
- `learn_plan_propose:change` and `learn_content_propose:edit` (Task 19): a change of the plan together with the version, and the adaptation of ready lessons.
- `learn_preview:knowledge-base` and `learn_work_start:knowledge-base` (Task 47): only if a cloud search model needs the learner's answer; the local model updates the base by itself.

## Dependencies

- Blocking: [Build a course from books and large files](38-books-large-files.md) supplies books and large files with parts, whose new versions are processed, and the end without the rest.
- Blocking: [Change the plan and adapt the course](19-plan-changes.md) supplies the proposal with its consequences, the change of the plan and the adaptation of a ready lesson.
- Inherited: [Add course materials in the chat and see what was read](48-add-materials.md) supplies the first version, its copy and the choice about gaps. [Build the course knowledge base and search it](47-course-knowledge-base.md) supplies the base that follows the current versions.
- Extended: [Prepare a module when the learner starts it](17-prepare-module.md) prepares modules; this Task adds the check of their sources.

## Acceptance Criteria

- [ ] After a page changed or a file moved, a ready module, an attempt and the reference of a lesson show the same version and content as before, also after a restart (scenario 12, MAT-74, MAT-80, MAT-86).
- [ ] A preparation whose page changed starts with the version in force, and the learner hears of the new one at once, without asking; a slow or missing source holds the start no longer than the limit. The learner sees the difference and all that depends on the source before one question. Without an answer and after a refusal the earlier version applies, and a declined version is not offered again until the source changes (MAT-76, MAT-78, MAT-79, MAT-83).
- [ ] Accepting creates one plan version that differs only in the reference; new preparation and the search use the new version, and ready lessons change only by a separate answer (MAT-82, MAT-123, KB-06, KB-08).
- [ ] A changed scan is reported as changed with an unknown difference, is not processed by itself and cannot be accepted before it was read and its gaps were decided (MAT-59, MAT-122).
- [ ] After erasing, no copy, result, search fragment or temporary file of this version is left, a check does not bring it back, and the lesson shows «источник недоступен» with its quotes intact (MAT-125, KB-18).

## Testing

- Service tests on a temporary store with a local page that changes, moves, disappears and returns to its earlier content, and with a file whose copy cannot be saved: each result of the check and every row of the table of states.
- The check before a preparation: a changed, a moved, a missing and a slow source, a changed scan, the next module of the queue, an accepted version that stops the running preparation.
- Crash tests between every two writes of accepting inside and outside the plan, declining and erasing; two chats that answer; a source that changes while the question is open; an erase during processing.
- After an erase the test searches the course folder, the job folders, the database and Qdrant for a marker text of the version.
- A regression test: the ready modules, references and attempts of a course are byte-for-byte the same after a check, after a refusal and after accepting.
- On the disposable stand, with a real model: scenario 12, one accepted, one declined and one erased version; check the source view of a lesson in the panel after each. Run `pnpm run check`.

## Out of Scope

Processing itself belongs to [Read documents and scans on this computer](49-local-documents.md), the choice about unread parts to [Add course materials in the chat and see what was read](48-add-materials.md) and [See unread parts of materials and choose what to do](39-unread-parts.md), general changes of the plan to [Change the plan and adapt the course](19-plan-changes.md). A missing source that the recipient of a package provides belongs to [Onboard the recipient of a course](59-recipient-onboarding.md). Background watching of sources is not planned.
