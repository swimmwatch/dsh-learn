# 08: Read a text step

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 07

**Issue:** #18

**Status:** claimed

**Sources:** [PRD](../../dsh-learn/prd.md) §9.2; [rules of a text step](../../../docs/business-logic/lesson-steps.md#1-текстовый-шаг-и-общие-правила): STEP; [the next step](../../../docs/business-logic/library-and-navigation.md#33-правила-урока-шага-и-оглавления): NAV-21–NAV-24, NAV-30, NAV-48; [source references](../../../docs/business-logic/materials.md): MAT-86–MAT-92, MAT-126, MAT-127; [course structure](../../../docs/business-logic/course-structure.md): COURSE-25, COURSE-38, COURSE-45, COURSE-46; contracts [`getStep`](../../../docs/contracts/reading.md#getstep), [`getSource`](../../../docs/contracts/reading.md#getsource), [`getCourseFile`](../../../docs/contracts/reading.md#getcoursefile), [HTTP routes](../../../docs/contracts/conventions.md#http-маршруты), [what must not reach the browser](../../../docs/contracts/conventions.md#что-не-попадает-в-браузер); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** TEXT-STEP, C-04, C-07, C-14

**Owns:** screens TEXT-STEP, C-04, C-07, C-14; rules STEP; operations `getStep`, `getSource`, `getCourseFile`

**Shares:** PRD §9.2; rules MEDIA, COURSE

**Tickets:** about 5–6.

## Context

[Task 07](07-course-program.md) opens a lesson with its header and markers around an empty frame. The product teaches in the panel, not in the chat (STEP-01), so this frame is where the learner spends his time. The text comes from a model, from foreign materials and later from packages of other people: it is untrusted. The page of DSH and a file of a course share one address, so a script in such a file would act in the name of the owner if the route let it.

## Goal

The learner reads a text step in the panel with formatted text, code, images and marked sources, opens a source at the version that was used, and goes on to the next step.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- Show a step of the kind `text`: headings, paragraphs, bold and italic, lists, quotes, links, tables, inline code and code blocks (STEP-07; the owner approved headings, bold and italic on 2026-11-10), images, sources and the mark of a model supplement.
- Boards at 480 px: step `6355b972-e08b-8059-8008-f104ef87953d`, loading `f66d7d1d-7e5f-802a-8008-f30a31ab2cbc`, load error `6355b972-e08b-8059-8008-f104ef8795a5`; S3 at 1440 px `56dfeee2-bda7-806c-8008-f105dc76d4eb` and with the outline hidden `56dfeee2-bda7-806c-8008-f105dc7728ee`; outline error over a loaded step at 1440 px `56dfeee2-bda7-806c-8008-f105dc772764`. The last one is the failed outline of Task 07 (NAV-31), not a failed step. Other widths: [screen map](../screens.md#screen-groups). The strip «Прототип: …» at the foot of a board is [not built](../screens.md#where-the-designs-are).
- C-04, C-14 and C-07 are the references for code, text and source chips. Build on the DSH SDK components, semantic theme roles and the font roles of DSH; no font is bundled. Icons are SVG.
- «Следующий шаг» is a Primary button 32 px below the content, the same on every step. It is the dark one of the boards (`action-neutral`), as the owner decided on 2026-11-11 (STEP-34); in a dark theme the role gives its light counterpart. Tasks [10](10-media-step.md), [11](11-mark-studied-progress.md), [21](21-choice-exercises.md), [22](22-numeric-matching.md) and [32](32-run-submit-code.md) use this place. «Отметить изученным» beside it comes with Task 11 and is not shown before.
- On a wide panel the line of prose is limited in length; code, tables and diagrams may be wider (STEP-33). Layout, density and shapes follow the board, the width of the panel decides, only the palette differs.
- The route of course files is the first HTTP route of the product; video, slides, answers and packages build on it. Check it on a running DSH: owner only, ranges, protecting headers. Check also whether the PDF viewer of the browser opens a PDF under the header `sandbox`; only if it does not, PDF is served without it.
- Formulas, videos, diagrams, slides and illustrations come with later Tasks. The store accepts no video, diagram, slide or illustration before its Task opens the kind ([Task 54](54-safe-storage.md)); formulas are drawn by `MarkdownText` as it does; Task 10 proves and completes them. The sample course of this step holds text steps only.
- Use the shared `SafeMarkdown` and native DSH code rendering. Raw HTML is inert and visible, only HTTP(S) links activate, and Markdown-authored images do not load. Keep the [owner-accepted SDK limitations](#owner-answers); do not add another renderer.
- No open question of the owner belongs to the text step.

## Business logic

**Actors.** The learner reads, copies code, opens a source and goes on. The agent writes the content; a changed step reaches the panel by an event. Nothing here needs a confirmation.

| Rules | What this Task does |
| --- | --- |
| STEP-01, STEP-24 | Shows the content in the panel from the stored course, whatever the workspace and after a restart |
| STEP-02, STEP-26, STEP-27 | Shows text, code and images; the other formats join as blocks. Not every lesson needs all of them |
| STEP-03–STEP-05 | Labels the step «Теория · 0 баллов»; reading and scrolling complete nothing |
| STEP-06 | Puts «Следующий шаг» below the material and keeps the place of «Отметить изученным» |
| STEP-07 | Supports the named Markdown and nothing that executes |
| STEP-08, STEP-09 | Code is read-only and non-executing. Use native copy, with «Скопировано» only for confirmed success and the [owner-accepted SDK limitations](#owner-answers) |
| STEP-10, STEP-32 | Highlights a named and known language; otherwise shows the code as plain text |
| STEP-11, STEP-33 | Scrolls wide code inside its block and limits the line of prose |
| STEP-12 | Treats the content as untrusted: HTML and scripts do not run. The isolated illustration is the only exception, in [Task 50](50-slides-illustrations.md) |
| STEP-13, STEP-28, STEP-29 | Marks a supplement of the model at its own block with «Из знаний модели» |
| STEP-14, STEP-30, MAT-86, MAT-91 | A chip names the material and leads to the version that was used, marked «Более ранняя версия» when the course has a newer one |
| STEP-15, MAT-88, MAT-92 | Says «Источник недоступен» and never leads to another version |
| STEP-16, STEP-17, MAT-126, MAT-127 | Opens the saved copy; without one it shows version, time of reading and the reason, and opens the original as a separate action outside the panel, with the note that it may have changed |
| MAT-87, MAT-90 | Names the page, section or time when it is known and shows the text read at this place (`excerpt`) when there is one; a derived description is labelled as a description, not shown as a quotation |
| STEP-18, STEP-25 | An image has caption, alternative text and source; on an error the alternative text stays, with «Повторить» and «Открыть источник». An image that was not passed on with a package has no file: caption and alternative text stay, and the block says so (EXP-50) |
| STEP-19 | While loading and on an error offers no action that needs the material |
| STEP-20 | Keeps the open text when the agent changed the step and offers to show the new version or presentation; place in the lesson and the next step are updated at once |
| STEP-21 | One failed block does not hide the rest; its retry loads only this block |
| STEP-22 | Two panels may show one step; each reads the stored state |
| STEP-23, NAV-34 | A deleted step is reported, the program is read again and the former step stays |
| NAV-21–NAV-24 | Leads to the next step, the next lesson, the first lesson of the next prepared module with a note about the skipped ones, or to the program |
| NAV-30 | Shows the requested step in its error state; the retry loads the same step and nothing is lost |
| NAV-46 | One loading indicator per request: a skeleton for the material |
| NAV-48 | The server gives no content of a course that waits for the diagnostic |
| COURSE-25, COURSE-45, COURSE-101 | Reads a version as it was published; a lost or changed text file and an unreadable record are an error of this step, not a new version; other steps work |
| COURSE-38, COURSE-46 | Serves only files of the named course that are allowed for the browser |

Proposals in this section, not confirmed by the owner: STEP-08, STEP-12, STEP-16, STEP-17, STEP-20, STEP-22, STEP-23, STEP-25, STEP-28, STEP-29, STEP-31, NAV-23, NAV-24, NAV-34, NAV-48, COURSE-25, COURSE-45, COURSE-46, COURSE-101, EXP-50, MAT-87, MAT-126, MAT-127. The other rules are approved or come from the design.

Rules of the group in other Tasks: STEP-31 (a mark carries the shown version) in [Task 11](11-mark-studied-progress.md). Quoting from a step is [Task 41](41-quote-step.md).

**States of a step.**

| State | Event | New state |
| --- | --- | --- |
| Any step | Marker, lesson or «Следующий шаг» | Loading: header, title, markers and points stay, the material is a skeleton |
| Loading | Answer | Material |
| Loading | Error or an empty step | «Не удалось загрузить шаг», «Повторить», the markers and the program |
| Material | Event `course` with a newer version or presentation | The same text with an offer to show the new one |
| Material | Event `course`, the same version and presentation | The same text; place, lesson and next step are renewed |
| Material | Event `course`, the step is gone | The same text and the message that the step was removed (NAV-34) |
| Material | Offer accepted | Loading of the current version |
| Material | One file fails | The block in its error state, the rest readable |

**Edge cases.** A late answer for a step that is no longer open is dropped. A prepared step without blocks is an error, not an empty page. A link with another scheme than `http` or `https` is text. A copy may consist of several files: they are listed, because the data do not say which one holds the place. An SVG image is a file with a possible script and is shown only as an image. A course that is deleted leads to the library. Native copy failure can leave the control unchanged; only confirmed success is announced (see [Owner answers](#owner-answers)).

**Different from Stepik.** Theory is completed by «Изучено», not by opening; there are no comments, reactions and solutions of others; the source and its version are visible. Reasons: [differences](../../../docs/business-logic/lesson-steps.md#16-отличия-от-stepik).

## Data

Nothing is written. The schemas of `materials`, `material_versions` and `processing_results` are added here for reading; [Task 48](48-add-materials.md) writes them, a fixture does so before.

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [StepContentRecord](../../../docs/contracts/entities/course.md#stepcontentrecord) | `kind`, `stepVersion`, `presentationRevision`, `blocks` | Stored, never edited |
| [StoredTextBlock](../../../docs/contracts/entities/course.md#storedtextblock), [ImageBlock](../../../docs/contracts/entities/course.md#imageblock) | text or `fileId`, `altText`, `caption`, `modelSupplement`, `sources` | Stored; text over 2,000 characters lies in a file and is read whole for the answer |
| [CourseFileRecord](../../../docs/contracts/entities/course.md#coursefilerecord) | `audience`, `relativePath`, `mediaType`, `byteSize` | Stored; the path never leaves the server |
| [StepView](../../../docs/contracts/entities/course.md#stepview) | `blocks`, `kind`, versions, `isCurrentVersion`, `lesson`, `position`, `next` | `lesson`, `position`, `isCurrentVersion`, `completed` and `next` derived. `studied` is `null` until Task 11, `video` until Task 10, `exercise` until Task 12 stores its test exercise |
| [SourceChip](../../../docs/contracts/entities/course.md#sourcechip), [SourceView](../../../docs/contracts/entities/course.md#sourceview) | `ref`, `title`, `available`, `olderVersion`; `availability`, `excerpt`, `files`, `originalUrl`, `readAt`, `noCopyReason` | Reference and read text stored, availability derived. `excerpt` comes from `processing_results` and is `null` when nothing was read there |
| [FileLink](../../../docs/contracts/entities/common.md#filelink) | `url`, `mediaType`, `byteSize`, `downloadable` | Derived; the panel never composes an address. For an image, `file: null` without `fileUnavailable` means not passed on; `fileUnavailable: true` means no authorized link could be issued for the recorded file |

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `getStep` | Panel of the owner, RPC | `courseId`, `stepId`: required UUIDs. `stepVersion`: optional integer from 1, default the version in force. `presentationRevision`: optional integer from 0, only with `stepVersion`, default the last one that was in force | [StepView](../../../docs/contracts/entities/course.md#stepview); an earlier version comes with `isCurrentVersion: false` and offers no action; a step removed from the course has `lesson: null` | `dsh-learn/invalid-input`: a revision without a version. `dsh-learn/course-not-found`, `dsh-learn/course-deleting`: library. `dsh-learn/diagnostic-required`: explanation of LIB-56. `dsh-learn/entity-not-found`: report, read the program, keep the former step. `dsh-learn/module-not-prepared`: note of NAV-10. `dsh-learn/content-unavailable` (`missing`, `altered`, `unreadable`, `record-damaged`, `record-newer`): error of the step, the agent offers the repair. `dsh-learn/write-failed`: only for exercises with variants, from Task 21 on | None for a text step: no mark and no last place. Safe to repeat |
| `getSource` | Panel of the owner, RPC | `courseId`, `stepId`: required UUIDs; the step may be a removed one opened from the history. `ref`: required, must stand in a version of this step that was in force; all fields are compared | [SourceView](../../../docs/contracts/entities/course.md#sourceview) with `availability` `copy`, `original-only` or `unavailable`, and with `excerpt` | Course errors and `dsh-learn/diagnostic-required` as above. `dsh-learn/entity-not-found`: `step`, or `material` when the reference does not stand in the step; read the step again. A lost copy is an answer, not an error | None; the server does not call the original. Safe to repeat |
| `getCourseFile` | Browser of the owner by `FileLink.url`: `GET`, `HEAD` `/dsh-learn/files/{courseId}/{fileId}` | Both UUIDs in lower case. `download`: only `1`, default show. `Range`: one range, default the whole file. `If-Range`, `If-None-Match`: the former `ETag` | Bytes: `200`, `206`, `304`, `416`; `ETag` is the `fileId` | `400` `dsh-learn/invalid-input`; `401`, `403` of the platform; `403` `dsh-learn/diagnostic-required`; `404` `dsh-learn/course-not-found` or `dsh-learn/entity-not-found`; `410` `dsh-learn/course-deleting`; `503` `dsh-learn/content-unavailable` or `dsh-learn/storage-unavailable`: error of one block | None. Safe to repeat and to run in parallel; a closed connection ends the reading |

Full descriptions, the source of truth: [`getStep`](../../../docs/contracts/reading.md#getstep), [`getSource`](../../../docs/contracts/reading.md#getsource), [`getCourseFile`](../../../docs/contracts/reading.md#getcoursefile).

**Lists.** None. Sources come in the order of the text.

**Route of files.**

- Checks in this order: owner and form of the address; course exists, is no draft and is not being deleted; the file belongs to it and has `audience: 'browser'`; a waiting course serves only its icon; the file lies inside the folder of the course and has the recorded size.
- A missing file, a file of another course and a file for the server only give the same `404`, so that the address does not betray a hidden test. A file of an illustration gives it too until [Task 50](50-slides-illustrations.md) proves the isolation.
- Every answer carries `X-Content-Type-Options: nosniff`, a `Content-Security-Policy` with `sandbox` and `default-src 'none'`, `Cache-Control: private, no-cache` and `Accept-Ranges: bytes`. The [content type](../../../docs/contracts/conventions.md#отдача-файлов) comes from the closed list after a look at the first bytes; everything else is a download.
- A range is `bytes=a-b`, `bytes=a-` or `bytes=-n`. Several ranges give the whole file. DSH does no ranges itself.

**Events.** On `course` of this course the panel calls `getStep` without a version and compares; [what is renewed at once](../../../docs/contracts/reading.md#открытый-шаг-после-изменения-курса) depends on version and presentation; on `progress` of this step and on `lessons-opened` it reads the step again; `course-removed` closes it.

**Used and extended operations.** `getProgram` of Task 07 gives header and markers. Later Tasks fill `getStep`: [Task 09](09-lesson-diagrams.md) diagrams, Task 10 the video, Task 11 the mark, Tasks 21–24, 27–29, 31–33 and 36 the exercise, [Task 50](50-slides-illustrations.md) slides and illustrations. Saving the last place after a shown step is added by [Task 12](12-continue-where-left.md); nothing is called here.

## Dependencies

- Blocking: [Navigate a course's program in any order](07-course-program.md) supplies the chosen step, the header, the markers and the outline around the text.
- Inherited: [Write a course and recover after a failure](60-write-and-recover.md) supplies the files of a course, read whole or by a range.
- Related, not blocking: [Mark theory as studied and see progress](11-mark-studied-progress.md) completes the step.

## Acceptance Criteria

- [ ] A text step shows the Markdown of STEP-07, native read-only code and copying subject to the [owner-accepted SDK limits](#owner-answers), images with caption and alternative text, and «Из знаний модели» at its block. Raw HTML is inert, link activation is HTTP(S)-only and no Markdown image loads implicitly (STEP-07–STEP-13, STEP-18, STEP-25, STEP-28, STEP-29, STEP-32).
- [ ] A source chip opens the saved copy of the version that was used and shows the text read at its place, a derived description labelled as such; an older version, a missing copy and an unavailable source are told apart as the rules say (STEP-14–STEP-17, STEP-30, MAT-87, MAT-90, MAT-126, MAT-127).
- [ ] «Следующий шаг» leads through lessons and prepared modules to the program and marks nothing; a failed step keeps the way back, and a changed step is replaced only when the learner asks (STEP-05, STEP-20, STEP-21, NAV-21–NAV-24, NAV-30).
- [ ] On the stand the file route serves the owner only, answers whole files and the three forms of a range, sends the protecting headers, and gives the same `404` for a foreign, hidden and missing file (COURSE-46, NAV-48).
- [ ] Normal, hidden outline, loading and errors match the boards at 300, 480, 640 and 1440 px with one loading indicator per request; the step is usable by keyboard in base Light and Dark and in `dsh-claude-style` Light and Dark, essential borders and focus have at least 3:1 contrast, axe-core reports no violation, and prose has a limited line on a wide panel (STEP-33, NAV-46).

## Testing

- Service tests: current, earlier, rejected and removed versions; a text in a file that is missing or changed; a damaged and a newer record; an empty step; the next step over unprepared modules and at the end; a reference of another step; a waiting course.
- Route tests: every row of the [table of codes](../../../docs/contracts/conventions.md#коды-http) that applies, a link out of the folder, a wrong size, an SVG with a script, an HTML file named as an image, a Russian file name for a download, a closed connection.
- Component tests through `apply(ctx)`: two steps of one lesson in quick succession, a new version, a new presentation, a moved and a removed step during reading, one failed image and one not passed on, code wider than the panel, and integration with the existing native render/copy controls without asserting unsupported clipboard feedback.
- On the disposable stand: samples in Latin, Cyrillic and code with the font roles of DSH; images; a saved PDF under `sandbox`; a call of the route without authentication and from a foreign origin. Compare with the Light snapshots and the Dark tokens, then `pnpm run stand:browser <chrome>` and `pnpm run check`.

## Out of Scope

Diagrams belong to [See Mermaid diagrams in lessons](09-lesson-diagrams.md), video and formulas to [Watch a video step and read formulas](10-media-step.md), slides and illustrations to [See slides and interactive illustrations](50-slides-illustrations.md), quoting to [Quote a course step into the current chat](41-quote-step.md). Running code from theory, comments and an editor of a step are not product requirements.

## Preparation

### Facts from the project

- PRD [§5.3](../../dsh-learn/prd.md#53-дополнения-модели), [§5.4](../../dsh-learn/prd.md#54-версии-и-неполнота), [§8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа), [§8.3.1](../../dsh-learn/prd.md#831-локальное-хранение-курса-и-состояния) and [§9.2](../../dsh-learn/prd.md#92-теория-и-практика-по-ориентиру-stepik) separate panel reading from chat, pin sources to the used version, and give theory zero points without automatic completion. [STEP](../../../docs/business-logic/lesson-steps.md#L18-L98), [NAV](../../../docs/business-logic/library-and-navigation.md#L265-L296), and [NAV errors/removal](../../../docs/business-logic/library-and-navigation.md#L317-L359) add read-only formatted text and code, a local image failure, the next prepared step or the program, one pending indicator per request, and retry of the same requested step. The outline may fail while the material stays readable. Task 11 owns «Отметить изученным» and Task 12 owns `saveLastPlace`; neither is called here. The text-only sample is a reading fixture, not a change to the [positive-weight practice rule for complete courses](../../dsh-learn/prd.md#94-порог-и-изменение-правил).
- [The design package](../../design-remaining-2084/coding-agent-current/README.md#L5-L13), [screen map](../screens.md#L5-L26) and [handoff](../../design-workflow-2026-11-12/final-handoff.md#L248-L270) distinguish a board from a runtime panel. Opened all 14 available Light 2295 TEXT-STEP PNGs: normal, loading and step error at 300/480/640; S3 shown/hidden, step errors shown/hidden and outline-only error at 1440. The two 1440 loading boards exist in the state index, [with outline](../../design-preparation-2026-11-17/handoff-state-index.json#L46265) and [without outline](../../design-preparation-2026-11-17/handoff-state-index.json#L50684), but have no PNG in the captured revision. The narrow loading boards keep the header and show the material skeleton, not a second spinner. The loaded 1440 boards keep material in both outline layouts; the outline-only error keeps it too. The prototype footer is excluded; width is panel width, not viewport width.
- Opened C-04 (copy/copy feedback, unknown language, local code overflow), C-07 (saved/earlier/unavailable source and excerpt), C-14 (headings, emphasis, links, lists, quote, table, inline code), and the image samples on C-15 (caption, alternative text, retry, source). [DESIGN](../../../DESIGN.md#L198-L243), [components](../../../DESIGN.md#L296-L342) and [current design caveats](../../design-remaining-2084/design-verification-current.md#L3-L12) give native font/theme roles, not a second palette or bundled font. Use the neutral Primary for Next with the Task's 32 px separation; keep prose narrow and code/table overflow local. Dark has token evidence, not equivalent full-screen screenshots or proof of browser accessibility.
- Merged 07 already has one [Client mount and subscription](../../../packages/learn/src/client/index.ts#L21-L40); [the stream](../../../packages/learn/src/client/watch-changes.ts#L86-L134) emits invalidations, and [LibraryWindow](../../../packages/learn/src/client/library/window.ts#L293-L330) owns route and selection. [Panel composition](../../../packages/learn/src/client/panel.tsx#L92-L127) renders the existing [LessonFrame](../../../packages/learn/src/client/reading/lesson-frame.tsx#L193-L243) with header, markers and outline, but an empty material area. [Program snapshot](../../../packages/learn/src/host/reading/storage/program-snapshot.ts#L24-L122) and [published plans/compositions](../../../packages/learn/src/host/library/storage/course-list.ts#L64-L106) read metadata in one synchronous capture; `getProgram` does not load step bodies. [Window and stream rules](../../../docs/contracts/conventions.md#L550-L585) place reads/selection at window scope, while copies keep local focus/selection/scroll.
- [Task 54 record reader](../../../packages/learn/src/host/storage/record-reader.ts#L16-L64) and [envelope](../../../packages/learn/src/host/storage/record-envelope.ts#L24-L70) distinguish missing, damaged and newer records. `step_contents` already validates non-empty text content, text/image blocks, sources and model supplements ([step record](../../../packages/learn/src/host/reading/storage/step-content-record.ts#L19-L49), [blocks](../../../packages/learn/src/host/reading/storage/text-blocks.ts#L9-L27)). The active composition has both step numbers; [history at or below the deciding course number](../../../docs/contracts/entities/changes.md#L190-L216) can prove earlier publication, not the mere existence of a content key. [`getStep`](../../../docs/contracts/reading.md#L537-L568) excludes rejected/unpublished revisions, and returns a removed step only by an explicitly named published version, with no current lesson or place. Diagnostic gating precedes content; a broken text file fails the step without touching progress, but a failed image file is local to its block ([errors](../../../docs/contracts/reading.md#L612-L631)).
- Task 60's [file repository](../../../packages/learn/src/host/reading/storage/course-file-repository.ts#L46-L64) binds immutable metadata to the owning course and profile; [verified placement](../../../packages/learn/src/host/storage/verified-course-file.ts#L34-L68) checks ownership/identity. [`readCourseFile`](../../../packages/learn/src/host/storage/read-course-file.ts#L15-L73) closes its descriptor, verifies the full-read checksum, and checks size/identity for ranges; it returns a `Buffer`, not an abortable HTTP stream. [StoredText](../../../packages/learn/src/host/reading/storage/stored-text.ts#L52-L64) reuses the full read for text, not the stored prefix. [Technical design §8.2](../../dsh-learn/technical-design.md#82-источники-истины-и-восстановление) keeps records and file bytes in one profile store, with no parallel authority. [Current native domain](../../../packages/learn/src/host/storage/native-domain.ts#L22-L37) lacks `materials`, `material_versions` and `processing_results`; their addition is a [generation inventory](../../../packages/learn/src/host/storage/generation-history.ts#L24-L65) change, not just another transport type.
- [`getSource`](../../../docs/contracts/reading.md#L712-L755) compares all fields of [SourceRef](../../../docs/contracts/entities/common.md#L1134-L1145) against published content of the same step, including a removed step's history. [Material records](../../../docs/contracts/entities/materials.md#L54-L79) define the effective version; a newer record alone does not make the linked one older. [Processing results](../../../docs/contracts/entities/materials.md#L156-L239) preserve the pinned result and typed fragment locations. A verified copy wins; partial copies list surviving files in order without guessing which holds the location. Otherwise a usable `http`/`https` original is a separate action with version, time and reason; the server does not probe it. A true excerpt comes from the exact stored place and pinned result; an absent excerpt stays absent, a derived description is labeled, and an erased version exposes no retained content ([materials rules](../../../docs/business-logic/materials.md#L561-L573), [erasure](../../../docs/contracts/entities/materials.md#L117-L131)).
- The installed DSH `0.3.0-rc.4` `@deepseek-ai/dsh-host-webserver` public declarations (`lib/types/index.d.ts:79–128,263–268`) and README lines 59–67 show ordinary prefix registration with `resource(Request, peer)` for GET/HEAD, Fetch response streaming and cancellation on disconnect. `required` means an admitted live Peer, not necessarily owner; the route checks the native principal after Connection admission. The application owns the [HTTP contract](../../../docs/contracts/reading.md#L1193-L1244): one `404` for missing, foreign, server-only or excluded illustration files; diagnostic gate with the icon exception; verified placement/size, Range/ETag/HEAD, MIME and protecting headers; no path, checksum or private fields in the [browser contract](../../../docs/contracts/conventions.md#L747-L767). Admission refusals are platform responses before dispatch, not product file responses. [Technical design §4.1](../../dsh-learn/technical-design.md#41-принято-resthttp-и-rpc-по-назначению) uses RPC for metadata and HTTP only for file content. No route ran in this preparation.
- The installed `@deepseek-ai/dsh-client-ui-primitives/client` exposes `MarkdownText`, `CodeBlock`, `ReferenceChip` and `writeClipboard` (`src/client/index.ts:75–81,121–132`). GFM and TeX are native (`markdown/MarkdownText.tsx:30–58`); raw HTML is literal by default (`markdown/render.tsx:376–378`). Native URL filtering is broader than HTTP(S), and absolute HTTP(S) Markdown images can auto-load without the path resolver (`render.tsx:55–118`). The native fence delegate only sees nonempty fences with a language (`render.tsx:418–465`); `CodeBlock` supports plain unknown-language display and localized copy success, but does not signal a failed built-in copy (`markdown/CodeBlock.tsx:18–53,228–242`). The installed sidebar document preview describes workspace PDF preview, not a verified public consumer of course `FileLink`s (`@deepseek-ai/dsh-client-ui-sidebar-documentpreview/README.md:61–70`); browser PDF under the required product headers has not been exercised. These are source findings, not runtime acceptance.

### Decided by Dot

- Keep the three Host responsibilities independent at their owning boundaries: published step/text and `next`; pinned source read/projection; authenticated file/bytes adapter. Share actual ownership/diagnostic/projection facts within the existing profile, not a generic wrapper, another database, or an RPC loopback. Full stored text must keep its integrity check. For HTTP reuse Task 60's verified file boundary and prefer the native cancellable GET/HEAD resource; the existing buffered read is not proof of streaming. For the new source records use Task 54's strict readers and generation fence; do not extend unknown-generation cleanup or add the Task 48 write workflow.
- Apply the reversible STEP/NAV/MAT/COURSE proposals in this Task: inert but visible raw HTML, read-only code, labels on the contributing block, exact source/place and explicit original-only fallback, no document replacement during reading, local image error with preserved caption/alt and source action when available, current-order Next skipping unprepared modules with an explanation, no reads of gated content, and no mutations. Present course images only as structured blocks reached through server-issued links; do not auto-load URLs authored inside Markdown. Keep existing native components and layout roles, and do not build marks, citation, other media or even empty controls for later Tasks.
- **Decided by Dot, open to the owner:** for `course` refresh use the canonical [getStep refresh table](../../../docs/contracts/reading.md#L597-L608), which is more specific than the unconditional shorthand in STEP-20 above. Same version/revision: update navigation and state without remounting the text unnecessarily; new presentation of the same version: update navigation but keep the displayed material and offer replacement; new semantic version: keep the shown `StepView` and offer replacement, without copying fields from the new version into the old view. The separately owned 07 program still refreshes; validate navigation against the current published program and retain the prior material with a notice if a target was removed. Use the existing notice treatment for freshness/removal: there is no separate freshness board. For wide loading use the indexed 1440 layouts and the same material skeleton seen at 300/480/640; this is not pixel evidence for the two uncaptured states.
- Keep `LibraryWindow` and the existing cursor/subscription; scope reads by course/step and discard obsolete responses. `course`, matching `progress`, `lessons-opened` and reconnect/re-read feed that owner; course removal leaves for the library. Source/user-triggered image retry is local; outline refresh does not clear a loaded step. Share Markdown with Task 06 ticket 03; Task 06 ticket 04 owns About freshness. Before UI integration inspect the published renderer contract and reconcile HTTP(S)-only links, inert literal markup, no implicit image loads and native code copy feedback at that owner. The untagged-fence and clipboard-failure gaps are integration checks, not permission for a second renderer: use native code/clipboard/controls where exposed and report any remaining gap before dependent UI work. No changes to another branch or Task's UI ownership.
- Keep `nosniff` and the full CSP including `sandbox` on product file responses; prefer safe native viewing, otherwise offer download of the saved PDF. [The existing conditional PDF exception](../../../docs/contracts/conventions.md#L693-L703) is not authorized by a speculative compatibility concern or a failed viewer check. Only actual evidence and a separate owner decision could authorize weakening security; none is needed to choose download. Leave Connection admission untouched; read its implementation and test the owned handler's responses, not the vendor's invariants.
- Apply [What to test](../../../AGENTS.md#what-to-test): one later normal integration call through the actual owned HTTP route; use service ports, the existing temp store, handler inputs and `apply(ctx)` for the other owned behavior and simulated failures. Verify our admission policy/owner gate, status, scope, headers, byte ranges, cancellation, safe render, actual panel state and accessibility; do not retest SDK internals, the browser PDF engine or the database. Test the fallback the product chose, not a sandbox exception. No stand, browser/runtime checks or model runs in preparation.

### Owner answers

- 2026-12-27 — No new direct owner answer was needed. Safe PDF viewing or Download and reuse of the Markdown renderer owned by 06 are the Dot decisions above, not new owner approvals. No owner consent to weaken file protections was given.
- 2026-12-27, 10:18 Moscow time (07:18 UTC) — Owner: «Оставить нативный SDK, ограничения записать». Keep shared `SafeMarkdown` unchanged: DSH `0.3.0-rc.4` offers no general authored Markdown image opt-out before rendering without modifying source, and the existing word joiner changes literal `![`, including fenced code and its copy. Keep native copy behavior and confirmed-success feedback; there is no native outcome callback for all code blocks and no promise of general failure feedback. Exact authored code is passed directly to native CodeBlock only where an existing structured block provides it. No alternate renderer/parser, weaker security, vendor change, or new clipboard behavior. Possible later SDK improvements: pre-render image opt-out and an accessible clipboard outcome for all fences. No external issue or new Task was requested.

## Comments

- 2026-12-27 — Claimed on `task-dsh-learn-roadmap-08` from `origin/main` at `16149e7ebfb8b67651523cc5ce13a5b59fb2264b`.
- 2026-12-27 — Recorded preparation and the existing read boundaries. No product code or runtime changes.
- 2026-12-27 — Reserved disposable port `43180` at first ordinary start. At `29becf7207f9b6bd37d81f626ee5097d184a25ec`, installed files matched the built archive and every entry activated. The script's anonymous readiness probe returned `401`; start, stop and final status exited 0. No disposable process or listener remains. No model or sample was enabled.
- 2026-12-27 — Decided by Dot for fixture 10: preserve both ordinary Task 60 authored samples and the exact single `change-sample`/readback to prove real publication and explicit replacement. A separate fully synthetic rich course may be seeded only through the existing opt-in test boundary and native temporary-store pattern, in the verified disposable profile under the same storage owner/readiness before product reads. Verify the rich course through actual `getStep`, `getSource` and authorized files, without claiming that the existing writer publishes or updates it. No production interface, store, writer, endpoint or manual event is added. If that boundary is insufficient, report the precise test-only setup question without changing the product.
- 2026-12-27 — **Decided by Dot:** accept the installed Learn-owned outcome under the owner's 2026-12-26 12:42 [What to test](../../../AGENTS.md#what-to-test) rule. Learner reading, exact sources, PDF, images, Next, explicit replacement, sixteen width/theme compositions and the own focus/contrast checks were verified. The strict whole-pane axe run exited 1 on native reference-chip and syntax colors and undecided code checks; the [measured limits](../../dsh-learn-roadmap-08/map.md#product-scope-decision-for-merge) stay visible for 64. No SDK/palette change, test suppression or full zero-axe claim. No second update of the confirmed sample.
- 2026-12-27 — Waiting for the owner: [merge preflight](../../dsh-learn-roadmap-08/map.md#merge-preflight-blocker) found that advancing to generation 8 before startup recovery would prevent finishing exact generation-7 deletions already confirmed by Task 13. Stopped before merging or altering generations/deletion; awaiting an approved compatibility policy. No PR or merge to main.
