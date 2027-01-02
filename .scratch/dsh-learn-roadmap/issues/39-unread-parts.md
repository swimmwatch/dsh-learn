# 39: See unread parts of materials and choose what to do

**Stage:** Stage 5: books and large materials

**Blocked by:** 38, 53

**Issue:** #62

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §5.4; PRD §11 scenarios 11; [unread parts](../../../docs/business-logic/materials.md#непрочитанные-части): MAT-58–MAT-69, MAT-120, MAT-121; MAT-48, MAT-160–MAT-162, MAT-166 in the [processing rules](../../../docs/business-logic/materials.md#правила-обработки); [plan](../../../docs/business-logic/plan-and-modules.md): PLAN-23, PLAN-32; [search](../../../docs/business-logic/materials.md#правила-поиска): KB-04, KB-12, KB-14; contracts [`learn_material_decide:gaps`](../../../docs/contracts/creation-materials.md#learn_material_decidegaps), [`learn_material_read:list`](../../../docs/contracts/creation-materials.md#learn_material_readlist), [page check](../../../docs/contracts/creation-materials.md#проверка-страниц), [check of speech](../../../docs/contracts/creation-materials.md#проверка-речи)

**Designs:** none: this Task has no panel screen.

**Owns:** scenarios 11

**Shares:** PRD §5.4; rules MAT, PLAN, KB

**Tickets:** about 3.

## Context

Since [Task 48](48-add-materials.md) the learner sees unread places and chooses before the first plan. That Task knows whole files without recognition, closed sections and pictures. Books, scans and recordings bring other gaps: single pages in the middle of a book, frames, unclear speech, failed parts and parts that wait. Some pages are read but may hold sentences that the source does not have. There can be very many of them, several can have different ways out, and new ones appear when processing ends. A success reported by MinerU is not proof of reading, so this list is what keeps the course honest.

## Goal

For a book, a scan or a recording that was read only in part, the learner sees the exact pages and times that were not read, why, and what can help, and decides before anything built on the material is shown as complete.

## Scope

- **Every new reason of Tasks 38, 49 and 53** in the display, the question and the plan: `no-recognition` and `blank-or-damaged` for single pages, `image-not-analysed` for schemes and frames, `speech-not-analysed`, `processor-failed`, `processing-stopped`. The reasons `no-transfer-consent`, `scope-exceeded` and `outcome-unknown` appear only with a cloud service; [Task 55](55-cloud-processing.md) adds their ways out.
- **Many gaps in one material.** The question takes a whole material by `materialIds` and groups its places by reason, every place named.
- **Pages to be checked against the original** (`checkOriginal`). They are read and no gap, and they hold no plan. The agent finds them in `checkOriginalPlaces` of the list of materials, names them beside the gaps and uses them only with other support.
- **A way out for each reason** before the choice, and the choice between continuing, replacing and postponing for one or several materials at once.
- **The whole path of scenario 11** with a partly read book and a partly read recording, up to a plan and a lesson that cite only what was read.
- The question itself, `learn_material_decide:gaps`, with both of its inputs, and its record belong to Task 48. Unread parts and the choice are shown in the chat; no panel screen is needed (MAT-68).
- **Instruction of the agent.** This Task writes the dialogue about unread parts into the bundled skill for onboarding of [Task 14](14-onboarding-profile.md) and tries it on the stand in a new chat.

## Business logic

**Actors.** The learner decides with the buttons of a DSH question. The agent names the places, the topics that suffer and the ways out. The plugin server composes the list from its own records and lets no plan be approved without the decision.

| Rules | What this Task does |
| --- | --- |
| MAT-58, PLAN-23 | Shows the exact pages, sections and times of each material, apart from what was read, before a plan is approved. «Прочитано не всё» alone is not enough |
| MAT-59, MAT-62 | One answer for all shown places, also of several materials and also when there are hundreds: continue, replace or postpone |
| MAT-60, MAT-120 | Without a choice, and after «Заменить материал» or «Отложить», the plan with this material is not approved |
| MAT-61, MAT-22 | An unread page, frame or stretch is never named as a source, neither in the plan nor in a lesson or an answer. A page is read only after the server's own check |
| MAT-63, MAT-121 | A choice holds for its place and for any smaller rest inside it after new processing. A new unread place needs a new choice. The last choice applies |
| MAT-64, MAT-65 | A material that was not read at all: «Продолжить без него», and not even that for the only material of the learner |
| MAT-66 | The agent names the topics of the learner's goal that suffer and offers a marked block from the model's knowledge, another material or a changed goal |
| MAT-67 | «Отложить» keeps the draft, the read parts and the list. There is no time limit |
| MAT-42, MAT-44, MAT-118 | An essential scheme or demonstration that was not understood makes the material incomplete, even if the text around it was read. A description by a model is marked as derived |
| MAT-114, MAT-155 | Places that wait for their processing are shown as unread too, when the learner begins with the read parts |
| MAT-160, MAT-166 | A page marked «сверить с оригиналом» is not quoted and carries no fact alone. The agent names the material and the page; the learner compares with his own file, or opens the saved copy in the panel by the source of a lesson |
| MAT-161, MAT-162 | Silence is no gap. A doubtful segment is one, and so are the frames of a video that was read without MinerU |
| MAT-48 | On request exactly one place is read again, also a read one in which the learner found a mistake |
| MENV-19, MAT-139 | A way out is never «another engine» or an offered cloud service; a cloud service is named only if the learner asks |
| KB-04, KB-12, KB-14 | Unread places are not in the knowledge base. A search names them, and «not found» is not reported as absence from the material |

Proposals in this section, not confirmed by the owner: PLAN-32, MAT-60, MAT-62, MAT-63, MAT-64, MAT-65, MAT-66, MAT-67, MAT-114, MAT-48, MAT-120, MAT-121, MAT-155, MAT-160, MAT-161, MAT-162, MAT-166, MAT-172, KB-04, KB-12, KB-14. The other rules are approved.

**Ways out.** The agent takes the text of `remedy` and the operation that fits:

| Reason | What the agent offers |
| --- | --- |
| `no-recognition` | Without the part `documents`: install or restore it and process. After processing: a better copy of these pages, as a new material |
| `image-not-analysed` in a document or on a frame that MinerU read | The learner describes the scheme in own words or gives another source. No model is called without an explicit choice (MAT-43) |
| `image-not-analysed` on frames that MinerU never read | The agent checks MinerU and prepares it if needed under [Task 49](49-local-documents.md), then reads only the stored frames. The speech stays |
| `speech-not-analysed` | There was a voice, but no text or only a doubtful one: a transcript as a material, or a better recording |
| `blank-or-damaged` | The learner looks at the page in his own file: nothing to do if it is empty, else a better copy of these pages (MAT-172) |
| `processor-failed` | Retry those places on request. If the tool still fails, the agent checks the failed prerequisite or command and reports what remains unread |
| `processing-stopped` | A new start on the rest |
| `file-damaged`, `format-unsupported`, `no-access` | As in Task 48: a working file, another format, another source |

**Ways out for a page to be checked against the original.** No choice is asked for it. The agent offers: reading exactly this place again (`places`), best from a better scan; another material; or the learner compares it himself. After that the agent may rest on the place in this conversation, but the mark stays until a new reading (proposal of the contract).

**After the choice.**

| Choice | Material and processing | Plan |
| --- | --- | --- |
| «Продолжить с прочитанным» | Unchanged; the gaps stay in the list | Uses only the read places, and names what is missing |
| «Заменить материал» | The earlier one stays until the new one was read, then it is excluded; its waiting parts are dropped. In a running course this is a change of the plan | Not approved until the new material has no undecided gap |
| «Отложить» | Draft, read parts and gaps are kept | None. The course is not shown as ready |

**Edge cases.**

- The choice changes no operation. Processing that is running goes on until it ends or the learner stops it.
- Processing ends while the question is open: the list changed, no choice is recorded, and the question is asked again with the new list.
- Processing ends after a plan was shown: if it added only places with the choice «Продолжить с прочитанным», the plan stays and the agent offers a change (PLAN-32). Otherwise the plan closes once and is shown again; a rest inside a decided place needs no second answer.
- More than 200 places, usual for a book with pictures: the agent asks with `materialIds`. One answer covers every undecided gap of these materials, and the record keeps each. The question groups the places, «Не разобраны изображения, 214: страницы 3–9, 12, 15–180», and shortens no line. Different answers for parts of one book need calls with `gaps`.
- A gap without known limits is named «границы неизвестны» and never joined with another.
- A material of a running course was read again with fewer gaps: ready lessons and their references stay as they are.

**Different from Stepik.** Stepik has no sources of a lesson and no notion of an unread part. The rules come from PRD §5.4.

## Data

This Task stores nothing new. It reads and shows:

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [MaterialGapView](../../../docs/contracts/entities/materials.md#materialgapview) | `ref`, `locator`, `reason`, `remedy`, `decision` | Derived from the last result of the version and the last choice for the place |
| [MaterialView](../../../docs/contracts/entities/materials.md#materialview) | `completeness`, `gaps`, `gapsDecided`, `checkOriginalPlaces` | Derived. `gapsDecided` is true only when every gap has "continue" or there is none |
| [GapDecisionRecord](../../../docs/contracts/entities/materials.md#gapdecisionrecord) | `gaps`, `choice`, `decidedAt` | Stored by Task 48; a new record for each choice, kept over a restart |
| [ProcessingPartView](../../../docs/contracts/entities/materials.md#processingpartview) | `locator`, `state`, `unreadReason`, `outcomeCheckable` | Derived; shows places that still wait or whose outcome is unknown |

If a reason has no fitting `remedy` text yet, this Task adds the text in the server.

## Contract

This Task owns no operation: it uses those of Tasks 38, 47, 48 and 49 together and changes none of their inputs.

- `learn_material_read:list` (Task 48): `gaps`, `gapsDecided` and `checkOriginalPlaces` of books, scans and recordings, neighbouring places joined, all of the same version; materials that need a decision come first. The agent reads the whole list with `limit: 100`.
- `learn_material_decide:gaps` (Task 48): exactly one of `gaps`, 1–200 places from `MaterialView.gaps`, and `materialIds`, 1–100 materials with undecided gaps. `applied` with the choice, `no-answer` without one, `consequences-changed` when the list changed. After `dsh-learn/invalid-input` (`unknown-value`, `not-allowed-together`, `required`) the agent reads the list again. After `dsh-learn/precondition-failed` with `material-in-plan` the way is a change of the plan.
- `learn_material_read:text` (Task 48) and `learn_material_read:search` (Task 47): `checkOriginal` and `gaps` of what they return.
- `learn_stop:processing-rest` (Task 38): the way out for a stopped operation. [Task 55](55-cloud-processing.md) adds `learn_material_write:check-unknown` and `learn_work_start:unknown-parts` for an unknown outcome, which only a cloud service can leave. After an end without the rest the agent asks about the new gaps.
- `learn_preview:processing` and `learn_work_start:processing` (Task 49): `materialIds` takes unread parts and failed places. Inner gaps with `no-recognition` or `image-not-analysed` do not enter, because running the same engine again would not help; the answer is then `nothing-to-process`. On a direct request, `places` selects the exact pages or seconds to read again. After the preview and the learner's answer, the Session agent follows the skill's commands (MAT-108, MAT-171).
- `learn_course_read:operations` (Task 47): the places that still wait.
- `learn_plan_propose:first` (Task 16): saves a proposal whose material has an undecided gap, but names `gaps-undecided` in `failedChecks`, and it cannot be approved. A chapter with some unread pages is accepted as a source if at least one place in it was read; the unread ones stand among the gaps.

**Lists and streams:** none of its own.

## Dependencies

- Blocking: [Build a course from books and large files](38-books-large-files.md) supplies large documents that are read in parts, and the end without the rest.
- Blocking: [Read audio and video on this computer](53-local-recordings.md) supplies recordings with unread stretches and frames.
- Inherited: [Add course materials in the chat and see what was read](48-add-materials.md) shows the unread parts and asks for the choice from the first plan on (MAT-69). This Task adds the cases of books, scans and recordings.
- Related: [Prepare a module when the learner starts it](17-prepare-module.md) handles a gap that is found only while a module is prepared (MAT-70).

## Acceptance Criteria

- [ ] For a book with unread pages in the middle and a recording with an unread stretch, the learner sees the exact pages and times with their reason and a way out before the choice (scenario 11, MAT-58, PLAN-23).
- [ ] Each of the three answers has its effect, also for both materials at once and for a book with more than 200 gaps in one question: a plan from the read parts only, a replacement that is read first, or a kept draft without a ready course. Without an answer no plan is approved (MAT-59, MAT-60, MAT-62, MAT-67).
- [ ] No unread page, frame or stretch appears as a source in the plan, a lesson or an answer of the teacher, and a search names it as not searched (MAT-61, KB-04, KB-12, KB-14).
- [ ] After more processing the learner is asked only about places that no earlier choice covers (MAT-63, MAT-121).
- [ ] A page marked to be checked against the original is named and is the only support of no fact. No way out starts by itself or names a cloud service that the learner did not ask for (MAT-160, MAT-166, MENV-19).

## Testing

- Service tests with stored results: every reason, joined and unlimited places, a rest inside a decided place, a new place, more than 200 gaps by `materialIds`, two materials in one question, a list that changes while the question is open, a restart between answer and plan.
- An integration test of the plan: no approval with an undecided gap, after «Заменить материал» or after «Отложить»; approval after «Продолжить с прочитанным». A source that was not read at all is refused, and a range with some unread pages names them.
- On the disposable stand, with a real model, MinerU and faster-whisper on a disposable test host (AVX2-capable since 2026-12-24), otherwise on the owner's laptop after asking him: scenario 11 with a partly damaged scan and a recording with a stretch of unclear speech. Check that the agent names the places and does not invent their content, and says nothing about a silent pause. Run `pnpm run check`.

## Out of Scope

Reading better is not part of this Task: engines, tiers and the page check belong to [Read documents and scans on this computer](49-local-documents.md) and [Read audio and video on this computer](53-local-recordings.md). Choosing whether to adopt a changed source version belongs to [Keep prepared modules when a source changes](40-source-versions.md). A panel screen for unread parts is not planned (MAT-68).
