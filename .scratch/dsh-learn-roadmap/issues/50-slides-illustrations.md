# 50: See slides and interactive illustrations

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 10, 17, 67, 74

**Issue:** #65

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8, §9.2; [technical design](../../dsh-learn/technical-design.md) §7; [slides and interactive illustrations](../../../docs/business-logic/lesson-steps.md#17-слайды-и-интерактивные-иллюстрации): MEDIA; [text step](../../../docs/business-logic/lesson-steps.md#12-правила): STEP-12–STEP-21, STEP-26, STEP-27; contracts [`getStep`](../../../docs/contracts/reading.md#getstep), [`getCourseFile`](../../../docs/contracts/reading.md#getcoursefile), [sending files](../../../docs/contracts/conventions.md#отдача-файлов), [SlidesBlock and IllustrationBlock](../../../docs/contracts/entities/course.md#slidesblock), [isolation of an illustration](../../../docs/contracts/conventions.md#изоляция-иллюстрации), [files of slides and illustrations](../../../docs/contracts/creation-course.md#файлы-слайдов-и-иллюстраций); [screens](../screens.md), [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** C-15

**Owns:** rules MEDIA

**Shares:** PRD §8, §9.2; screens C-15; rules STEP, STUDY, COURSE

**Tickets:** about 6.

## Context

PRD §8 names slides and interactive illustrations among the explanations of a lesson, next to text, images, diagrams and video. The contract already carries both blocks in a step, but the panel can show neither, and [Task 17](17-prepare-module.md) refuses to write them until a Task opens them. The design has only samples of the blocks and their states on sheet C-15, no screen. It also says that connecting embedded material is not confirmed.

## Goal

The learner looks through slides and tries an interactive illustration inside a lesson step, and reads a text alternative when one of them is not available. The agent can put both into a module that it prepares. An illustration gets no access to DSH, to the learner's data or to the network.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- Two blocks inside the material of a step, built on the media block of [Task 10](10-media-step.md): frame, caption, source, loading, error and retry. States by sheet C-15: `Slides · static preview`, `Slides · loading`, `Slides · error`, `Slides · recovery`, `Slides · unavailable`, and the same five for `Embed`.
- **Slides:** a PDF or one HTML file, up to 100 MiB. One slide is a page of the PDF or one `<section>` directly in `<body>` of the HTML file (MEDIA-11). The block shows the current slide, its number and the number of slides, counted by the panel. «Открыть слайды» opens them larger over the same step with «вперёд», «назад» and a way back.
- **Illustration:** one HTML file, up to 20 MiB, shown in an isolated frame, and only after the isolation is proven.
- **First ticket: prove the [isolation](../../../docs/contracts/conventions.md#изоляция-иллюстрации) before any illustration is shown.** The contract names the layers (sandboxed frame, headers of the file, an outer frame that allows only the address of this file, no messages) and the test in Chrome, Firefox and Safari against an own server that must not receive one connection. Until every attempt fails in every browser, the server answers `file: null` with `absence: 'not-isolated'`, the route of the file answers `404`, the panel shows «недоступно» with the text alternative and the source, and the kind `illustration` stays refused for writing. This is a valid end of the ticket: the slides are delivered without it.
- **Second ticket: show one slide.** The viewer of the browser does not tell the panel the number of pages of a PDF, so the panel has to draw them itself. No library is approved for that: compare what DSH already ships with one small library, and name its licence. HTML slides run no scripts and are opened in the same outer frame, because a link could lead the frame away; the ticket shows how one `<section>` is displayed there.
- **Open both kinds for writing** in `learn_module_write:step`: the [check of the file](../../../docs/contracts/creation-course.md#файлы-слайдов-и-иллюстраций) on the server, the instruction for the agent's skill and samples of good and bad files. The skill says that a format is chosen for its use in teaching and not added to every lesson (STEP-27).
- The layout follows the width of the panel: a slide and an illustration fit the width without moving the text beside them. Icons are SVG, colours are semantic theme roles.
- There is no open question of the owner for this Task: slides and illustrations are in scope.

## Business logic

**Actors.** The learner looks and tries. The panel shows files of the course. The agent writes the blocks while it prepares a module, as soon as this Task has opened their kinds for writing; the server checks their files. Nothing here needs a confirmation of its own.

| Rules | What this Task does |
| --- | --- |
| MEDIA-01 | Treats both as theory: 0 points, and only «Изучено» completes the step (STUDY-01, STUDY-03) |
| MEDIA-02 | Shows them as blocks inside the material; there is no separate kind of step |
| MEDIA-03 | Shows the slide, its number, the number of slides, the source and «Открыть слайды» |
| MEDIA-11 | Counts a page of a PDF or a `<section>` of an HTML file as one slide, in the order of the file, from 1 |
| MEDIA-04 | Opens the slides on the same step with moves in both directions and returns to the same place |
| MEDIA-05 | Shows the illustration, its caption, its source and «Открыть источник» |
| MEDIA-06 | Gives both a text alternative that carries their meaning, reachable also when the block is shown |
| MEDIA-07, COURSE-38, COURSE-46 | Reads their files from the folder of the course only |
| MEDIA-08, STEP-12 | Runs an illustration apart from DSH, from the learner's data and from the network. This is the one exception to the rule that scripts in a step do not run. Nothing in it is an answer, and nothing is sent to a check |
| MEDIA-09 | Keeps neither the slide nor the state of the illustration between openings of the step |
| MEDIA-10 | Shows «недоступно», the text alternative and a link to the source, if there is one, when an illustration cannot be connected safely. Before the isolation is proven this holds for every illustration |
| MEDIA-12 | Refuses at writing an HTML slide with scripts and any file that names an address outside itself. The protection while showing is the isolation, not this check |
| EXP-50 | When the author did not pass a file on with the package, keeps the block with caption and text alternative and says «Материал не передан вместе с курсом» |
| STEP-13, STEP-14, STEP-15, STEP-29 | Names the version of the source, says when it is not available, and marks an addition of the model «Из знаний модели» |
| STEP-20, STEP-21 | A new version of the step does not replace the block while it is open; an error of one block hides nothing else |
| STEP-26, STEP-27 | Delivers the two formats that the text step, diagrams and video do not cover |

Proposals in this section, not confirmed by the owner: MEDIA-02, MEDIA-04, MEDIA-08, MEDIA-09, MEDIA-10, MEDIA-11, MEDIA-12, EXP-50, COURSE-46, STEP-12, STEP-20, STEP-29. The other rules are approved or come from the design. All rules of the group MEDIA are implemented here.

**States of a block.**

| State | Event | New state |
| --- | --- | --- |
| Loading, «Загрузка слайдов…» | The file is ready | Shown |
| Loading | The server answers with an error or the file cannot be drawn | Error, «Слайды не загрузились», with «Повторить» and «Открыть источник» |
| Loading | The connection breaks | Interrupted, «Соединение прервано», with the same two actions |
| Error, interrupted | «Повторить» | Loading of this block only |
| Step read | The block has no file | Not available, with the reason: text alternative and source, no retry |
| Shown | «Открыть слайды» | Opened slides on the same slide |
| Opened slides | Close or Escape | Shown; the focus returns to «Открыть слайды» |

Labels of an illustration (proposal): «Загрузка иллюстрации…», «Иллюстрация не загрузилась», «Соединение прервано»; before the isolation is proven «Иллюстрация недоступна». Slides and an illustration that were not passed on: «Материал не передан вместе с курсом».

**Isolation of an illustration.**

- The four layers and the exact headers are in [the contract](../../../docs/contracts/conventions.md#изоляция-иллюстрации). An illustration has a foreign origin without cookies, storage, forms, pop-ups, downloads or access to the page around it.
- The panel accepts no message of the frame and sends it nothing: no theme, no name, no course.
- The test covers every way out that the contract lists, among them requests, a nested frame, a form, a link, a change of its own address, DNS and WebRTC. One success in one browser keeps the display off.
- The isolation also protects from files of a foreign package, which never passed the check at writing.

**Edge cases.**

- An error of the server inside a frame looks like a page to the browser. The panel asks for the state of the file before it shows the frame, so that an error becomes the state of the block.
- One slide: no moves, the number reads «1 из 1». On the first and the last slide the arrow that leads nowhere is disabled.
- The learner moves to another step while a file loads: the late answer is dropped, and the frame of the left step is removed, so its scripts stop.
- The focus can leave the frame by the keyboard, and an illustration does not take it when the step opens.
- Two panels show the block independently. A step of an older version from the history shows the file of that version.
- HTML slides of a foreign package without a single `<section>`: the state error of this block, not of the step.
- A step whose file was not passed on with the package is written again: `keepBlockId` keeps the empty place.

**Different from Stepik.** No interactive material was confirmed in the lessons of Stepik that were looked at. Slides and illustrations are added because the PRD requires them.

## Data

This Task adds no table. It opens two kinds of blocks of the step content that Task 17 writes. The strict forms of `slides` and `illustration` are both added to a step draft and to the stored step, also when the isolation is not proven: a stored illustration is then read and shown as not available. Only the writing of the kind `illustration` by `learn_module_write:step` waits for the proof. The Task raises `v` of `step_contents` and `step_drafts` and gives a translation that changes nothing; this version of the plugin raises `generation` of the store ([Task 54](54-safe-storage.md), [new kind of record](../../../docs/contracts/entities/persistence.md#новый-вид-записи)).

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [SlidesBlock](../../../docs/contracts/entities/course.md#slidesblock), [IllustrationBlock](../../../docs/contracts/entities/course.md#illustrationblock) | `blockId`, `fileId` (`null` only for a file that the author did not pass on), `altMarkdown`, `caption`, `modelSupplement`, `sources` | Stored in the version of the step |
| [SlidesBlockView](../../../docs/contracts/entities/course.md#slidesblockview), [IllustrationBlockView](../../../docs/contracts/entities/course.md#illustrationblockview) | `file` (`null`: slides were not passed on, an illustration has the reason in `absence`), `absence` of an illustration (`not-passed-on`, `not-isolated`; slides have only the first reason and no field), `altMarkdown`, `caption`, `modelSupplement`, `sources` | Derived by `getStep` |
| Number of slides | An integer from 1 | Derived in the panel from the file |
| Current slide, opened slides, state of an illustration | — | In the memory of one opened step (MEDIA-09) |

## Contract

None of the operations belongs to this Task: it shows blocks that the operations of Task 08 deliver and opens them in an operation of Task 17.

**Used and extended operations:**

- [`getStep`](../../../docs/contracts/reading.md#getstep) of Task 08 returns both blocks in `blocks`. This Task adds their display. A missing file is `file: null` with the text alternative, not an error of the step; for an illustration the server also gives `absence`.
- [`getCourseFile`](../../../docs/contracts/reading.md#getcoursefile) of Task 08 delivers the file by the `url` of the block; the panel never builds an address. This Task adds the headers of the illustration, turns its display on and proves it. `503` with `dsh-learn/content-unavailable` is the error of one block, `404` with `dsh-learn/entity-not-found` means that the step is read again; it is also the answer for an illustration before the isolation is proven, `403` with `dsh-learn/diagnostic-required` shows how to go on in the chat.
- [`getSource`](../../../docs/contracts/reading.md#getsource) of Task 08 serves «Открыть источник».
- [`learn_module_write:step`](../../../docs/contracts/creation-course.md#learn_module_writestep) of Task 17: this Task opens the block kinds `slides` and, after the proof, `illustration`. Input of a block: exactly one of `path` (a new file) and `keepBlockId` (the file of the same block of the current step); `textAlternative`, required, 1–10 000 characters; a caption, optional, 1–10 000; a source or `modelSupplement: true`. The server checks the file before the draft is saved. A broken rule is `dsh-learn/invalid-input` with the path of the file and `format`, or `too-large`, and names the place in the file; the agent corrects the file and writes again.

| File | Accepted | Refused |
| --- | --- | --- |
| PDF slides | The first bytes are `%PDF-`, up to 100 MiB | A password. A damaged page is found only when it is shown |
| HTML slides | UTF-8, up to 100 MiB, at least one `<section>` directly in `<body>` and nothing else there, common styles in `<style>` of `<head>`, images as `data:` | `<script>`, attributes `on…`, addresses `javascript:`, and everything refused for an illustration |
| Illustration | UTF-8, up to 20 MiB, scripts and styles inside the file, images as `data:` | An address outside the file in `src`, `href`, `url()` or `@import`; `<iframe>`, `<object>`, `<embed>`, `<link>`, `<base>`, `<meta http-equiv>` |

**Headers of a file.** Every answer has `X-Content-Type-Options: nosniff` and the protective `Content-Security-Policy`. `text/html` is used for slides and illustrations only; the type comes from the first bytes, not from the name. Source of truth: [sending files](../../../docs/contracts/conventions.md#отдача-файлов).

**Events.** On `course` the open block stays, and the panel offers the new version of the step. There is no list and no stream of its own.

## Dependencies

- Blocking: [Accept milestone 4: exercises, attempts and points](67-accept-exercises.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Watch a video step and read formulas](10-media-step.md) supplies the media block with loading, error and retry, and sheet C-15.
- Inherited through it: [Read a text step](08-text-step.md) for the step, its files over authenticated HTTP and the sources; [Mark theory as studied and see progress](11-mark-studied-progress.md) for «Изучено».
- Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) supplies the writing of a step and its checks; it refuses slides and illustrations until this Task opens them.
- Related, not blocking: [Export a prepared course](42-export-course.md) and [Import a course](43-import-course.md) carry the files and leave out those that may not be passed on.

## Acceptance Criteria

- [ ] In a step with text, slides and an illustration the learner sees the slide, its number and the number of slides, opens the slides, moves in both directions by mouse and keyboard and returns to the same place with the focus on «Открыть слайды». The illustration reacts to him, if the first ticket proved the isolation, and is «недоступно» with its text alternative otherwise. No points change, and only «Изучено» completes the step (MEDIA-01–MEDIA-05, MEDIA-09–MEDIA-11).
- [ ] A hostile test illustration reaches neither the network, nor DSH, nor cookies and storage, nor the page around it in any of the three browsers by any way of the contract's list; with one success no illustration is shown. HTML slides run no script and do not leave their address (MEDIA-08, MEDIA-10, STEP-12).
- [ ] Loading, error, interruption and a missing file are distinct for both blocks and match sheet C-15. A retry loads this block only, the rest of the step stays readable, and the text alternative is there in every state (MEDIA-06, MEDIA-10, STEP-21, NAV-46).
- [ ] At 300, 480 and 640 px both blocks fit the panel, and resizing keeps the slide and the focus. In base Light and Dark and in `dsh-claude-style` Light and Dark the controls, borders and focus have at least 3:1 contrast, and the keyboard can leave the frame.
- [ ] The agent writes a step with slides and, after the proof, with an illustration. Every refused file of the table is rejected before the draft is saved, with the place of the fault; before the proof the kind `illustration` is rejected (MEDIA-11, MEDIA-12, STEP-27).

## Testing

- Service tests: a step written before this Task is read unchanged; a plugin without this Task sees the new step as `newer-version`; without the proof a stored illustration is read and comes as `not-isolated`; a file of a material used as slides gets its source from the server (EXP-52).
- Component tests through `apply(ctx)` with fake answers: every row of the state table, one slide, first and last slide, a late answer, two panels, an older version, a missing source, an addition of the model.
- Safe sample files: a PDF with pages of different size, a damaged PDF, a large PDF, good HTML slides, one bad file for every refused item of the table, a working illustration and the hostile one. The hostile file calls an own test server, which must not receive one connection.
- HTTP tests of the headers for a PDF, HTML slides, an illustration and an HTML file under another role.
- On the disposable stand in Chrome, Firefox and Safari. A browser that was not tested is no proof: the display of illustrations stays off, and the report says so. The headers, the PDF and the frame are on the [list of checks](../../../docs/contracts/README.md#что-проверить-на-работающем-dsh). Compare with the samples of C-15. Run `pnpm run check`.

## Out of Scope

Images belong to [Read a text step](08-text-step.md), diagrams to [See Mermaid diagrams in lessons](09-lesson-diagrams.md), video to [Watch a video step and read formulas](10-media-step.md). Reading presentations as materials belongs to [Read documents and scans on this computer](49-local-documents.md). Checked interactive exercises, embedded pages of other sites, notes of the speaker and generated video lectures are not product requirements.
