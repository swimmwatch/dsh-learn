# 42: Export a prepared course

**Stage:** Stage 6: export, import, quoting and the rest

**Blocked by:** 17, 68, 75

**Issue:** #67

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.5, §9.1.1; PRD §11 scenarios 16; [technical design](../../dsh-learn/technical-design.md) §4.1, §8.2; [export rules](../../../docs/business-logic/course-sharing.md#1-экспорт-готового-курса): EXP; [materials](../../../docs/business-logic/materials.md): MAT-103, MAT-115; contracts [export](../../../docs/contracts/reading.md#агент-экспорт-курса) and [`downloadPackage`](../../../docs/contracts/reading.md#downloadpackage), [PackageManifest](../../../docs/contracts/entities/server-only.md#packagemanifest), [write order](../../../docs/contracts/entities/persistence.md#материалы-пакеты-и-среда), [limits](../../../docs/contracts/conventions.md#технические-пределы)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §8.5; scenarios 16; rules EXP; operations `downloadPackage`, `learn_profile_read:packages`, `learn_preview:export`, `learn_course_write:recipient-questions`, `learn_discard:package`, `learn_work_start:export`

**Shares:** rules MAT

**Tickets:** about 5–6.

## Context

A prepared course lives in the records and files of one DSH profile. Copying its folder would take the learner's history along and still miss the records. What is transferred is a ready course with its adaptation, not a template for generation and not a personal backup (PRD line 298).

## Goal

The author asks the agent in the chat, sees what will be transferred and what will not, confirms it, and downloads one file from which another person can install the finished course. No personal history and no secret is in it.

## Scope

- Everything happens in the DSH chat that the author chose. The panel has no button and no screen for it (EXP-41).
- **Agree the archive format first,** together with the reader of [Task 43](43-import-course.md), as the first ticket. Fixed already: [PackageManifest](../../../docs/contracts/entities/server-only.md#packagemanifest) in `manifest.json`, its `sha256` beside it in `manifest.sha256`, every other file listed with relative path, size and checksum, and a `formatVersion`. This Task chooses the container and the file extension (`.dshcourse` in the examples is conditional). Use a format that can be read as a stream, by the platform or an installed dependency.
- **Choose how secrets and personal examples are found.** Secrets: local patterns of logins in addresses, passwords and access keys. Personal examples: comparison with the facts about the author. Nothing is sent outside for this.
- Secrets never enter a package (approved, EXP-17). How this is kept is a proposal (EXP-32, EXP-33): the search covers every text that enters the archive: the description, the plan, steps, conditions, checks, solutions and exercise files, the questions to the recipient, addresses, texts of sources and what was read from them. A place that the author confirms as a fictional teaching example may stay.
- **[Files of steps](../../../docs/contracts/entities/sharing.md#файлы-шагов-в-пакете) follow their sources** (proposal, EXP-50, EXP-52). An image, slides, an illustration or a video with its first frame and transcript enters only when every source of its block is allowed, or when it has none because it was made for the course. A separate subtitle file has a source of its own: it needs this permission and that of the video, and without its own only the subtitles stay out. Otherwise the exported step has `null` in place of the file, a video also `absence: 'not-passed-on'`; block, caption, text alternative and links stay.
- **A missing source is not trusted.** A file whose checksum equals a copy or a picture of any material of this course, of any version, follows the permission of that material, and of all of them if it equals several. A changed copy is not recognised: the shown contents say so and list the files without a source.
- **Data, tests and closed data of an exercise** cannot be left out (proposal, EXP-51): without the permission the export stops and names step, source and what was taken. A data set comes from a source if `origin.source` names it, checks and solutions if there is `origin.source` and `checkIsOwn` is `false`, and each of them if the checksum of its file matches. A test that was rewritten or copied in parts and marked as own is not recognised: the shown contents say so and list the exercises with a source and an own check.
- The export runs on the server as a long operation and never starts the preparation of a module.
- Prove on the stand that the relative link opens from the DSH chat, and how many parts of one DSH question can be read and answered. [Task 01](01-dsh-interfaces.md) makes the first probe of the second.
- Open questions, with the recommendation that applies until the answer: who decides about a source with unclear rights ([question 7](../../../docs/business-logic/owner-questions.md#вопрос-7), the author for each source, with a reminder of his responsibility); is the text already read from an allowed source transferred ([question 61](../../../docs/business-logic/owner-questions.md#вопрос-61), yes, together with the source).
- **Instruction of the agent.** This Task writes the export into the bundled skill about courses of [Task 13](13-agent-course-tools.md) and tries it on the stand in a new chat. Its description names «передать курс» as a trigger.

## Business logic

**Actors.** The author asks, decides about each source and confirms. The agent names the course, shows the contents and calls the operations. The server checks, asks the DSH question itself and builds the archive.

| Rules | What this Task does |
| --- | --- |
| EXP-01, EXP-02, EXP-03 | Produces one archive of a finished, adapted course. No distribution server, no marketplace, no updates of packages |
| EXP-04, EXP-05, EXP-06 | Refuses while a module is not prepared, lists these modules and offers to prepare them; starts no preparation and makes no partial package |
| EXP-07, EXP-08, EXP-25, EXP-35 | Before the export shows contents, sources, limitations, places with possible personal examples, and every file that a step needs but the package lacks, with lesson and step |
| EXP-29, EXP-30 | Names lesson, step or exercise and the text of each such place, found by comparison with the author's facts, and says that the list may be incomplete |
| EXP-09, AGENT-30 | Builds only after the author confirms the shown contents with the buttons of a DSH question |
| EXP-10–EXP-14 | Includes only sources the author allowed. An undecided source is not allowed. Others stay external, each with what the recipient must supply or open. A package with limitations is never called self-contained, and no link or quote is invented |
| EXP-47, MAT-115 | Adds the text, transcript, images and frames already read from an included source; for an external one nothing |
| EXP-50, EXP-51 | Leaves out a file of a step without the permission for every source, keeps its place and names it before the export; stops for data or tests |
| EXP-52 | Recognises an unchanged copy of a source by its checksum and says that changed copies are not checked. [Task 17](17-prepare-module.md) lets the server write the source of a file |
| EXP-48, KB-19 | Leaves out the author's knowledge base and vectors; the recipient builds his own from the package |
| EXP-15, EXP-16, EXP-31 | Leaves out profile, diagnostic, chats, attempts, progress, drafts, «Изучено», last place and panel settings, and offers no way to include them |
| EXP-17, EXP-32, EXP-33, MAT-103 | Never transfers secrets. A found place blocks the package until it is removed or the author confirms a fictional example; the secret is named by its place and shown hidden |
| EXP-18, EXP-34 | Transfers threshold, attempt limit, counting rule, language and level of detail as starting values, and no other preference |
| EXP-19, EXP-20 | Saves the author's questions with required mark, hint, default and options as data. They run nothing and ask for no secret |
| EXP-21, EXP-22 | Names the languages and versions the exercises were checked with. Docker, the Exercism Test Runners, their installer and the settings of the author's server stay out |
| EXP-23, EXP-39 | Writes relative paths and random identifiers without names or paths of the author |
| EXP-24, EXP-43, EXP-46 | Changes nothing in the course, progress and history. The file stays in the DSH profile outside the course until the author asks to delete it, also after the course is deleted (COURSE-65) |
| EXP-26, EXP-27 | Builds at one change number, whatever is edited meanwhile. A change of the course, of a decision about a source, of the questions, or of the copy or the read text of an included source, also its erasure, or of the list of step files that stay out or of exercise files that may not be passed on, for example because a new result of an external source recognises its picture, makes the shown contents outdated |
| EXP-28, EXP-45 | A stop, an error or a restart leaves no file that looks like a package; after a restart the export is «Остановлено» with the reason and a repeat is offered |
| EXP-36 | One export per course at a time; a second request returns the state of the running one |
| EXP-37, EXP-38, EXP-40 | Numbers finished packages of a course from 1; a stopped export and a deleted package do not free or take a number. Same package means same identifier and checksum. The checksum finds damage and proves no authorship |
| EXP-41, EXP-42 | Works in the chat only; the agent names the course first, and neither the folder nor the panel chooses it |
| EXP-44 | An installed course is exported by the same rules as a new source course: external sources stay external, and only the questions of the new author travel |
| EXP-49 | Refuses a package above the limits when the contents are shown, and names the largest parts |
| AGENT-23, OP-02 | Deletion is confirmed with buttons; the chat need not stay open while the export runs |

Proposals in this section, not confirmed by the owner: EXP-29, EXP-30, EXP-09, EXP-12, EXP-47 (question 61), EXP-31, EXP-16, EXP-32, EXP-33, EXP-34, EXP-23, EXP-24, EXP-35, EXP-26, EXP-27, EXP-28, EXP-36, EXP-37, EXP-38, EXP-39, EXP-40, EXP-42, EXP-43, EXP-44, EXP-45, EXP-46, EXP-48, EXP-49, EXP-50, EXP-51, EXP-52, KB-19, COURSE-65.

**States.** Before the operation the author moves between shown contents and corrections; the operation has the four states of PRD line 227.

| State | Event | New state |
| --- | --- | --- |
| Contents requested | A module is not prepared, a secret is found, data of an exercise may not be passed on or the package is too large | Contents with the reasons; no start is possible |
| Contents with a found place | The author calls it an example, and the agent shows the contents again with its `findingId` in `suspectedExampleIds` | Contents shown; the start still asks about each place |
| Contents requested | Every check passes | Contents shown |
| Contents shown | The basis changes (EXP-26) | Outdated: show again |
| Contents shown | «Создать пакет» and every found place is an example | «В работе» |
| Contents shown | Refusal, «это секрет», skipped or closed question | Not started, no file, nothing changed |
| «В работе» | The record of the package is written | «Готово» with name, version, size, limitations and link |
| «В работе» | The author stops it or DSH restarts | «Остановлено» with the reason; a repeat needs new contents and a new confirmation |
| «В работе» | No space, a write error or a lost file | «Ошибка» with the reason, no file |

**Edge cases.**

- A processing result that appears after the contents were shown makes them outdated: nobody saw its text or searched it for secrets.
- A block with an allowed and an undecided source: its file stays out, also in a course that came from a package.
- The course is deleted while the export runs: the export stops; finished packages stay and are found by the title they had.
- Every version of a source that the plan and the steps refer to is listed.

**Different from Stepik.** There a course is published on the platform. Here it is a file, because a distribution server and a marketplace are excluded (PRD lines 51 and 300).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [ExportedPackageRecord](../../../docs/contracts/entities/sharing.md#exportedpackagerecord) | `packageId`, `sourceCourseId`, `packageVersion`, `title`, `fileName`, `relativePath`, `byteSize`, `checksum`, `limitations`, `createdAt` | Stored, table `exported_packages`. Survives the course |
| [RecipientQuestionsRecord](../../../docs/contracts/entities/sharing.md#recipientquestionsrecord) | `questions`, `updatedAt` | Stored, table `recipient_questions`. Separate from the questions received with an installed course |
| [CourseRecord](../../../docs/contracts/entities/course.md#courserecord) | `lastPackageVersion` | Stored; raised with a finished package, so a deleted number does not return |
| [ExportPreview](../../../docs/contracts/entities/sharing.md#exportpreview) | `previewId`, `changeNumber`, `basisChecksum`, `modules`, `sources`, `limitations`, `personalFragments`, `secretFindings`, `failedChecks`, `shown` | Derived; in memory, belongs to one chat, gone after a restart |
| [PackagedSource](../../../docs/contracts/entities/sharing.md#packagedsource) | `state`, `requiredAction`, `resultIncluded`, `address` without the author's path, `checksum` | Derived from the author's decision `packageTransfer` of the material |
| [PackageManifest](../../../docs/contracts/entities/server-only.md#packagemanifest) | `formatVersion`, identity, plan, compositions, steps, checks and solutions, `languageRequirements`, `sources`, `results`, `rules`, `recipientQuestions`, `limitations`, `files` | Derived; written into the archive only |
| Operation of the kind `course-export` | `state`, `stopReason`, `failure`, `previewId`, `exportedPackage` | Stored in `operations` of Task 47; `exportedPackage` is derived |

- **Order of writing:** `confirmations`, `operations` with `running`, the archive under a temporary name, check of the checksums and rename, then **`exported_packages`**, `courses.lastPackageVersion`, `operations` with `done`. The package exists from the record on; a file without one is removed at the start.
- **New tables** `exported_packages` and `recipient_questions` get a strict schema, their owner and their line of the recovery, and raise `generation` ([Task 54](54-safe-storage.md)).
- **Deletion:** `confirmations`, `courses.lastPackageVersion` when the course exists, then **the record**, then the file.
- **Limits:** archive 4 GiB; unpacked 8 GiB together, 2 GiB per file, 20 000 files, `manifest.json` 64 MiB.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `learn_preview:export` | Agent, tool `learn_preview` | `courseId`: required, an active course, also an installed one. `suspectedExampleIds`: optional `findingId` values of an earlier answer without repeats, default empty; a hint of the agent, not a consent | [ExportPreview](../../../docs/contracts/entities/sharing.md#exportpreview); `failedChecks`: `modules-not-prepared`, `secret-found`, `exercise-file-not-allowed`, `package-invalid`. Empty means that the export is possible | `dsh-learn/course-not-found`, `dsh-learn/course-deleting`: find the course. `dsh-learn/precondition-failed`: a draft, condition `plan-not-approved`. `dsh-learn/entity-not-found`: a finding is gone, show again without it. `dsh-learn/content-unavailable`: the text of a step is lost, name the step | None. Every call gives a new `previewId`; an older one holds while its basis is unchanged |
| `learn_course_write:recipient-questions` | Agent, tool `learn_course_write` | All required. `courseId`: draft or active course. `questions`: 0–20, the whole list; empty removes all. Each: `questionId` 1–64 characters without repeats, `text` 1–500, `required` boolean, `hint` up to 500 or `null`, `defaultValue` up to 2 000 or `null` and one of `options` if there are any, `options` empty or 2–20 different ones of 1–200 characters | [RecipientQuestionsView](../../../docs/contracts/entities/sharing.md#recipientquestionsview) | `dsh-learn/invalid-input`: correct the named fields. `dsh-learn/course-not-found`, `dsh-learn/course-deleting`. `dsh-learn/write-failed`: read the saved list, then repeat | Replaces the list and makes shown contents outdated; the change number does not grow. The same list writes nothing. Of two chats the last write wins, so the agent reads the list first |
| `learn_work_start:export` | Agent, tool `learn_work_start`, on request and in the chat that showed the contents | All required: `courseId` of the shown contents, `previewId` | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome): `applied` with a running operation, `already-applied`, `declined`, `no-answer`, `consequences-changed` | `dsh-learn/invalid-input`: contents of another kind or course. `dsh-learn/course-not-found`, `dsh-learn/course-deleting`. `dsh-learn/preview-outdated`: show again. `dsh-learn/precondition-failed`: `failedChecks` are open. `dsh-learn/confirmation-unavailable`. `dsh-learn/write-failed`: read the operations first | The server asks one DSH question: the contents with every file that stays out and every file without a source, and each found place separately. Only consent in every part starts the export. Repeat key is `previewId`, kept after a restart; a finished export repeated with new contents gives the next version |
| `learn_profile_read:packages` | Agent, tool `learn_profile_read` | All optional. `sourceCourseId`: UUID, default all; a deleted course is not an error. `search`: up to 200 characters after trimming, default none. `offset`: integer from 0, default 0. `limit`: 1–100, default 20 | [PackagePage](../../../docs/contracts/entities/sharing.md#packagepage) with `url` of each package; no checksum and no path | `dsh-learn/invalid-input`: correct the field. `dsh-learn/storage-unavailable`: never say that there are no packages | None, safe to repeat |
| `learn_discard:package` | Agent, tool `learn_discard` | `packageId`: required, from the list | [ConfirmationOutcome](../../../docs/contracts/entities/changes.md#confirmationoutcome): `applied`, `declined`, `no-answer` | `dsh-learn/content-unavailable`: the data or their owner are not fully known; then no question and no cleaning ([rule](../../../docs/contracts/entities/persistence.md#удаление-по-просьбе-в-более-новой-базе)). `dsh-learn/entity-not-found`: «Пакет не найден»; after a lost answer this is the success. `dsh-learn/confirmation-unavailable`. `dsh-learn/write-failed`: read the list, then repeat | Always asks with course title, version, file name, size and date. Removes record and file; the course and downloaded copies stay. A repeat answers `entity-not-found` |
| `downloadPackage` | Browser of the owner, HTTP `GET` and `HEAD` `/dsh-learn/packages/{packageId}` | `packageId`: required, UUID in lower case. `Range`: optional, one range, default the whole file. `If-Range`, `If-None-Match`: optional | The bytes, always as an attachment, `application/octet-stream`, `ETag` is the `packageId`; `200`, `206`, `304`, `416` | `400` `dsh-learn/invalid-input`. `401`, `403` of the platform: not signed in, not the owner, foreign origin. `404` `dsh-learn/entity-not-found`: deleted or still being built. `503` `dsh-learn/content-unavailable`: the file is lost, export again. `503` `dsh-learn/storage-unavailable`: repeat | None. An interrupted download continues by `Range`. It does not depend on the course |

Full descriptions, the source of truth: [`learn_preview:export`](../../../docs/contracts/reading.md#learn_previewexport), [`learn_course_write:recipient-questions`](../../../docs/contracts/reading.md#learn_course_writerecipient-questions), [`learn_work_start:export`](../../../docs/contracts/reading.md#learn_work_startexport), [`learn_profile_read:packages`](../../../docs/contracts/reading.md#learn_profile_readpackages), [`learn_discard:package`](../../../docs/contracts/reading.md#learn_discardpackage), [`downloadPackage`](../../../docs/contracts/reading.md#downloadpackage).

**List of packages.** Filter `sourceCourseId` is exact equality, `search` is a part of the title at the time of the export; both are joined by "and". The only order is `createdAt`, newest first, then `packageId` ascending. `total` counts after filter and search; an `offset` behind the end returns an empty page with the correct `total`. A page may be shorter than `limit` because of the size of the answer: continue at `offset + items.length` while `hasMore`. Unprepared modules follow the plan; sources come as included, external, not available. Neither has pages.

**Answers to the agent** have the [common form of a tool's answer](../../../docs/contracts/tools.md#размер-ответа-и-продолжение): texts of the course are marked as data. A record that cannot be read gives `dsh-learn/content-unavailable` in every operation that needs it.

**Failure after the start** is a state of the operation, not an error of the tool: `storage-error` or `source-file-missing`. No stream event is sent; the agent reads the operation.

**Used and extended operations:**

- `learn_course_read:operations` of Task 47: this Task adds the kind `course-export` and the field `exportedPackage` with the link. `learn_stop:operation` of Task 47 stops the export, and nothing continues it: a repeat starts with new contents.
- `learn_material_write:update` of Task 48 stores the decision about a source, `learn_material_read:list` shows the sources.
- `learn_course_read:course` of Task 13 returns the saved `recipientQuestions`, also of a draft.
- `learn_work_start:preparation` of Task 17 runs only after a separate request of the author.

## Dependencies

- Blocking: [Accept milestone 5: code and large materials](68-accept-code-large.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) supplies prepared modules with their compositions, checks and the state that says which are missing.
- Inherited through it: [Decide how course content and learning state are stored](02-course-storage-design.md) for the border between content and personal history, [Build the course knowledge base and search it](47-course-knowledge-base.md) for the record of long operations, [Add course materials in the chat and see what was read](48-add-materials.md) for the decision about a source.
- Related, not blocking: [Import a course](43-import-course.md) reads the archive; both agree on the format.

## Acceptance Criteria

- [ ] For a course with a missing module the agent lists the module, no preparation starts and no file appears. For a finished course the author sees contents, sources in three groups, limitations and possible personal examples, and after the buttons gets a file through the link in the chat (scenario 16, EXP-04–EXP-09, EXP-25, EXP-29).
- [ ] The archive holds all prepared modules, checks, starting rules, questions and only allowed sources with their read text; an image and a video of a source that is not allowed, also when the block names no source, are left out and named before the export. It is restored under another root without the author's data. Profile, diagnostic, chats, attempts, progress, drafts, knowledge base and absolute paths are not in it (EXP-10–EXP-23, EXP-47, EXP-48, EXP-50, EXP-52).
- [ ] A marker secret in each kind of text named in Scope blocks the package and is shown hidden. After it is removed, or after the author confirms a fictional example with the button, the export continues; words of the agent alone do not unlock it (EXP-17, EXP-32, EXP-33).
- [ ] A forbidden data set, a change after the contents were shown, a refusal, a stop, a restart, a full disk and a lost file leave no package and no changed course, and the reason is named. A repeat of the same start gives one export (EXP-24, EXP-26–EXP-28, EXP-36, EXP-45, EXP-51).
- [ ] Packages are numbered, listed with search and pages, downloaded in ranges by the owner only, still available after the course is deleted, and removed only after the DSH question (EXP-37, EXP-43, EXP-46, AGENT-23).

## Testing

- Service tests on a temporary store and disk: every row of the state table, the order of writing with a break after each step, numbers after a deleted package, limits, two exports at once, each row of the table of step files with an image, slides, an illustration and a video with separate subtitles, a data set, a test with `checkIsOwn: false` and one marked as own, a picture of a forbidden material in a block without a source, a result that finishes after the contents were shown, an installed course as the source.
- Search tests with harmless markers: a login in an address, a password in a condition, a key in a solution, in a description, in recognised text and in a question to the recipient; a personal example from the facts about the author.
- Contract tests of the archive: the reader of Task 43 or, before it exists, an independent check of manifest, checksums, relative paths and the absence of excluded tables, without the author's root.
- HTTP tests: owner, guest and foreign origin, `Range`, a removed package, a Russian file name.
- On the disposable stand: request, contents, question, link in the chat, download, restart during the export. Run `pnpm run check`.

## Out of Scope

Reading the archive and opening the lessons after the recipient's diagnostic belong to [Import a course](43-import-course.md), the recipient's answers to [Onboard the recipient of a course](59-recipient-onboarding.md). A personal backup, transfer of progress, proof of authorship, a marketplace and updates of an installed course are not product requirements.
