# 10: Watch a video step and read formulas

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 11, 17

**Issue:** #35

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8, §9.2; [video step](../../../docs/business-logic/lesson-steps.md#3-видеошаг): VIDEO; [formulas](../../../docs/business-logic/lesson-steps.md#4-формулы): FORM; [the mark](../../../docs/business-logic/attempts-scores-progress.md#отметка-изучено): STUDY-01–STUDY-03; [navigation](../../../docs/business-logic/library-and-navigation.md): NAV-46; contracts [`getStep`](../../../docs/contracts/reading.md#getstep), [`getCourseFile`](../../../docs/contracts/reading.md#getcoursefile), [`markStudied`](../../../docs/contracts/reading.md#markstudied), [`learn_module_write:step`](../../../docs/contracts/creation-course.md#learn_module_writestep), [delivery of files](../../../docs/contracts/conventions.md#отдача-файлов); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** VIDEO-STEP, C-15

**Owns:** screens VIDEO-STEP, C-15; rules VIDEO, FORM

**Shares:** PRD §9.2; rules STUDY, NAV, STEP

**Tickets:** about 3–4.

## Context

[Task 08](08-text-step.md) reads any step and serves the files of a course over HTTP, but shows only text; a video step has no player, and formulas are not proven. [Task 11](11-mark-studied-progress.md) made the studied mark for text and video, and shows it on the text step only. Video comes from the learner's materials, never from generation (PRD line 235). [Task 17](17-prepare-module.md) writes the steps of a module and refuses a video step until this Task opens it.

## Goal

The learner watches the video of a step, reads its text and formulas, and marks the step as studied; the agent can put such a step into a module it prepares. A video that cannot be played or stored still leaves a readable step that can be completed.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform). Uses `visible`: a hidden copy of the tab stays mounted, so the player pauses when `visible` becomes `false` or the page of the browser is hidden (VIDEO-24). The copies of [one window](../../../docs/contracts/conventions.md#панель-копии-вкладки-и-окно) share the step and the mark, not the player; one video plays per window, also when two copies are visible, one of them in the bottom area (VIDEO-25).
- The player of a video step: the browser's own `<video>` element with the controls of the board, built from DSH SDK components. No player library is approved and none is needed.
- `VIDEO-STEP` anchors at 480 px: normal `6355b972-e08b-8059-8008-f104ef87d8e4`, loading `f66d7d1d-7e5f-802a-8008-f30a37097cee`, media error `6355b972-e08b-8059-8008-f104ef87d9a5`. The boards with the hidden program at 1440 px show the same step.
- «Отметить изученным» and «Следующий шаг» under the material. The video boards have only the second: the place, the states and the spacing of the first follow the text step (`STUDIED`), and the drawing is still to be made ([screens](../screens.md#requirements-with-an-interface-and-no-screen)). «Следующий шаг» is Primary and stands 32 px below the content, as on every step.
- The kind `video` opens for writing: the server accepts it in a step draft, the bundled skill of Task 17 says when and how to use it, and samples come with this Task ("Writing a video step" below).
- Formulas through the SDK component `MarkdownText`, which Task 08 uses for the text. In the installed version 0.3.0-rc.4 it renders TeX with KaTeX: `$…$` or `\(…\)` in a line, `$$…$$` or `\[…\]` as a block, wide blocks scroll, and a source that KaTeX cannot parse stays visible as text. This Task proves each point against FORM and adds only what is missing.
- To verify, not to assume: `MarkdownText` writes the MathML of KaTeX as ordinary HTML elements, so a screen reader may not read it as mathematics. If the check of FORM-03 fails, the formula gets its accessible notation from the plugin.
- C-15 here means the parts for formulas and video. Images belong to [Task 08](08-text-step.md), diagrams to [Task 09](09-lesson-diagrams.md), slides and illustrations to [Task 50](50-slides-illustrations.md), which reuses the block with loading, error and retry of this Task.
- Layout follows the width of the panel. Resizing keeps the step, the focus and the running video (NAV-28).
- Open questions, with the recommendation that applies until the answer: may an external video that cannot be stored be played inside the panel ([question 11](../../../docs/business-logic/owner-questions.md#вопрос-11), no: the limit and a link are shown); is a transcript required when speech was not recognised ([question 44](../../../docs/business-logic/owner-questions.md#вопрос-44), no: «Расшифровки нет»).

## Business logic

**Actors.** The learner plays, reads, downloads and marks. The server serves the file and stores the mark. The agent writes a video step while it prepares a module and takes no part in watching. Nothing here needs a confirmation of its own.

| Rules | What this Task does |
| --- | --- |
| VIDEO-01 | Plays and accepts only video from the materials of the course. Creates no video and no voice |
| VIDEO-02, VIDEO-03, STUDY-01–STUDY-03 | Video is worth 0 points. Watching, also to the end, completes nothing; only the mark does, and it changes progress, never points |
| VIDEO-04 | Shows «Отметить изученным» on the video step with all states of Task 11, the overlay of an unknown outcome included |
| VIDEO-05 | Never starts by itself |
| VIDEO-06, VIDEO-21 | Has play and pause, sound, the scale, the time left and the full screen. Speeds 0.5, 0.75, 1, 1.25, 1.5 and 2, at first 1. Space plays and pauses, the arrows on the scale move by 5 seconds |
| VIDEO-07 | On a narrow panel first the separate window and the download disappear, then speed and quality. On the boards 640 px has all four, 480 px speed and quality, 300 px none |
| VIDEO-08 | Hides a control that does nothing for this video. A course stores one file per video, so the choice of quality stays hidden |
| VIDEO-09 | Shows the text of the lesson under the video, also while the video loads or fails |
| VIDEO-10, VIDEO-17, VIDEO-20 | With `subtitles` the action «Субтитры» under the video turns them on and off, at first off. With `transcript` the action «Открыть расшифровку» reads the file by its `url` and shows its text under the video through the renderer of untrusted text of Task 08; a second press closes it. A failed read stays at this place with its own retry. Without a transcript the step says «Расшифровки нет» |
| VIDEO-22, VIDEO-23 | Subtitles come only from what the learner gave or the source has: here a separate WebVTT or SRT file; a track inside the video comes with [Task 53](53-local-recordings.md). Recognised speech is a transcript and never becomes subtitles; the agent neither writes nor translates them. Without subtitles there is no action «Субтитры» |
| VIDEO-11 | Takes the file from the directory of the course by its link, never from the database |
| VIDEO-12 | If no copy could be stored, says so and links the source; the step stays readable and can be marked |
| VIDEO-13 | Names the source of the video and does not claim that its content was read. A block that cites a video without a transcript, neither recognised speech nor a linked subtitle file, is refused |
| VIDEO-14, VIDEO-15 | Leaving the step stops the video. Playing in one panel does not control another; two panels are two windows of the browser |
| VIDEO-24 | A hidden tab, for example after a change of the chat, pauses the video. It never goes on by itself |
| VIDEO-25 | One video plays per window: with two visible copies of the tab, the one where the learner started it last |
| VIDEO-16 | Shows «Теория · 0 баллов» after the text and above the buttons, as the text step |
| VIDEO-19, STEP-19 | Keeps «Отметить изученным» available when the step is shown and only its video failed or has no copy |
| VIDEO-18 | Offers the download of a video stored in the course, with the name of the file. An external video is not offered |
| FORM-01, FORM-02 | Shows formulas inside the text, in a line and as a block of their own |
| FORM-03 | Gives a formula an accessible mathematical notation for a screen reader |
| FORM-04 | Takes LaTeX as the source of a formula, stored once in the text of the step |
| FORM-05 | A formula that cannot be built shows its source; the rest of the text stays |
| FORM-06 | A wide formula scrolls inside its block and does not move the text |
| FORM-07 | The same formulas work in the text of a video step and in the condition of an exercise. One renderer serves all three; [Task 21](21-choice-exercises.md) shows the first condition |
| NAV-46 | One loading indicator: in the area of the video for the video, in the button for the mark |

Proposals in this section, not confirmed by the owner: MAT-168, STEP-20, VIDEO-16, VIDEO-21, VIDEO-08, VIDEO-17 (question 44), VIDEO-22, VIDEO-23, VIDEO-20, VIDEO-19, VIDEO-14, VIDEO-15, VIDEO-24, VIDEO-25, FORM-04, FORM-05, FORM-06, FORM-07, POS-15. The other rules are approved or come from the design.

**States of the video.** The step itself is read first, with the loading and the errors of Task 08; these states begin when its text is on the screen.

| State | Event | New state |
| --- | --- | --- |
| Loading, «Загрузка видео…» in the area of the video | The browser can show the first frame | Ready: first frame and controls |
| Loading, Ready, Playing | The file is missing or cannot be read, or the browser cannot decode an MP4 or WebM | Error: «Не удалось воспроизвести видео», «Повторите загрузку. Текст урока доступен ниже.», «Повторить загрузку» and, with a source, «Открыть источник» |
| A stored copy that is neither MP4 nor WebM | The step is opened | «Не удалось воспроизвести видео» with the reason, the download and, with a source, «Открыть источник». No retry; the text of the lesson is there |
| Error | «Повторить загрузку» | Loading of the video only; the text and the mark are not touched |
| Ready | Play | Playing; pause returns to Ready at the same time |
| Playing | The tab or the page is hidden | Paused at its time, also after the return, until the learner plays it |
| Playing | Another step, another course or the library | Stopped. Opening the step again starts at the beginning (POS-15) |
| No stored copy, `absence: 'no-copy'` | The step is opened | «Видео недоступно» with the limit and, if there is one, the link. Nothing is loaded and there is no retry |
| Not in the package, `absence: 'not-passed-on'` | The step is opened | «Материал не передан вместе с курсом» at the place of the video, with the link if there is one |

The mark is independent of these states (VIDEO-19): otherwise a course with such a step could never reach 100%.

**Edge cases.**

- The mark, a new version of the text or the hiding of the program does not restart a running video of the same file.
- The step gets a new version while the video plays: the video goes on, and the panel offers the new version (STEP-20).
- The link `externalUrl` is `null` when the address is neither `http` nor `https`: the state is shown without a link.
- A file that disappears during playback cannot change the HTTP status: the server breaks the connection, and the player shows the error.
- Subtitles or a transcript that cannot be read do not stop the video (STEP-21).
- Before [Task 53](53-local-recordings.md) a video is added as an unread material: its speech is not recognised, `poster` stays `null`, and the player shows the first frame that the browser reads. The step has a transcript only from a linked subtitle file, and only then can a text cite the video. The recognised speech appears as a transcript in steps that are written later. A subtitle track inside the video is not used before Task 53; the agent says so and offers to add a separate file.
- The step is written again with the same video of the same version: it keeps its subtitles, and only a new `subtitles` replaces them. Another video or version takes none over, because the times may differ; the agent passes the file again if it fits.
- In the right sidebar another conversation has its own copy of the tab: it shows the same step with the video at its beginning. The first copy keeps its time and stays paused. In the bottom area one copy may serve several conversations: it stays visible when the chat changes, so its video is not interrupted.
- Two copies are visible at once, in the right sidebar and in the bottom area: starting the video in one pauses the other.
- Full screen covers the page only while the learner wants it; leaving it returns the focus to its button.

**Different from Stepik.** The set of controls repeats the player that was observed. Added are the mark, because Stepik's own completion rule is not established (PRD line 360), and the text that stays available when the video fails. An external video is not embedded, unlike an author's iframe in Stepik: it would tell an outside service what the learner watches (question 11).

## Data

This Task adds no table. It adds the strict form of `video` to a step draft and to the stored step, raises `v` of `step_contents` and `step_drafts` and gives a translation that changes nothing; this version of the plugin raises `generation` of the store ([Task 54](54-safe-storage.md), [new kind of record](../../../docs/contracts/entities/persistence.md#новый-вид-записи)). The mark is written through the operation of Task 11.

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [StepVideo](../../../docs/contracts/entities/course.md#stepvideo) in [StepContentRecord](../../../docs/contracts/entities/course.md#stepcontentrecord) | `fileId`, `absence`, `externalUrl`, `posterFileId`, `subtitlesFileId`, `subtitlesSource`, `transcriptFileId`, `source` | Stored with the version of the step, only for the kind `video`. `source` is the material as a whole. `subtitlesSource` is the material with the subtitle file; `null` without subtitles and for a track of the video itself; `absence` is set exactly when `fileId` is `null` |
| [StepVideoView](../../../docs/contracts/entities/course.md#stepvideoview) | `file`, `absence`, `externalUrl`, `poster`, `subtitles`, `transcript`, `source` | Built from the record. `file: null` always has its reason in `absence`; `transcript: null` means «Расшифровки нет» |
| [FileLink](../../../docs/contracts/entities/common.md#filelink) | `url`, `fileName`, `mediaType`, `byteSize`, `downloadable` | `url` and `downloadable` derived; the panel never builds an address itself |
| [TextBlockView](../../../docs/contracts/entities/course.md#textblockview) | `markdown` | Stored text; the look of a formula is derived when it is shown |
| Length, position, sound, speed | — | In the memory of the open step. The length comes from the file |

## Contract

This Task owns no operation: reading a step and its files belongs to Task 08, the mark to Task 11 and the writing of a step to Task 17. It opens the kind `video` in them.

**Writing a video step,** [`learn_module_write:step`](../../../docs/contracts/creation-course.md#learn_module_writestep) of Task 17:

- `stepKind: 'video'` with `video`, the identifier and version of a material of this course that holds a video. A file from the disk is first added with `learn_material_write:add`. `blocks` holds the text of the lesson, at least one block (VIDEO-09); an empty list is refused.
- Optional `subtitles`, only together with `video`: the identifier and version of a material of this course with a WebVTT or SRT file. The server turns SRT into WebVTT and stores the file with the step. Without it the step keeps its former subtitles while the video is the same version, and otherwise has none until Task 53 adds the track inside the video.
- A subtitle file that is linked to the video by `transcriptOf` ([Task 48](48-add-materials.md)) also serves as its transcript (proposal, [subtitle file](../../../docs/contracts/creation-materials.md#файл-субтитров)): the step shows the text of its cues, without numbers and time codes. The cues of the learner replace recognised speech. The cues are then the speech of the video: a text of the step cites the video with the time (MAT-168).
- The server itself takes the copy, the first frame, the recognised speech and the source from the material of `video`. The panel plays MP4 and WebM; the type is known by the first bytes of the file. A stored copy of another kind is not `no-copy`: the step shows the error state without a retry, offers the download (VIDEO-18) and, with a source, the link.
- Refusals: a material without a video, or `video` at another kind, is `dsh-learn/invalid-input`; neither a copy nor an address is `dsh-learn/material-unavailable`; a material of another course is `dsh-learn/entity-not-found`. `subtitles` without `video` is `dsh-learn/invalid-input` with `not-allowed-together`; a file that is neither WebVTT nor SRT is `dsh-learn/invalid-input`, path `request.subtitles`, reason `format`. A block that names a video without a transcript as its source is `dsh-learn/precondition-failed` with `source-invalid` (VIDEO-13). Nothing is stored then.
- The server does not play the file, so a video that no browser plays is found only on the screen.
- The skill says: use a video when it helps the goal of the step, not for each lesson; write what to watch for and what to do after it; do not claim to have watched it.
- Samples: MP4 and WebM with text, an address without a copy, a container that the panel does not play, a sound file, a video of another course; a WebVTT file, an SRT file with Cyrillic, a text file that is no subtitles; a text that cites a video without a transcript, and one that cites a video whose transcript is a subtitle file.

**Used and extended operations.**

- `learn_module_write:check` (Task 17): this Task adds one exception to `sources`. The source of the video is the material as a whole, `locator.kind: 'whole'`, and passes although the speech is not recognised yet. The blocks of the step are checked as always; `completeness` and `origin` apply unchanged.
- `getStep` (Task 08): this Task fills and shows `video` of the kind `video`; `blocks` is the text under it and `exercise` is `null` ([cases of the answer](../../../docs/contracts/reading.md#getstep)).
- `getSource` (Task 08): «Открыть источник» sends `video.source.ref`. `externalUrl` is used only for the link of a video without a stored copy.
- `getCourseFile` (Task 08): `GET` for the video, the first frame, the subtitles and the transcript, always by the `url` of the answer. This Task is the first to need ranges: seeking sends a new request with `Range`, the answer is `206` with `Content-Range`, a range behind the end is `416`. `?download=1` turns the answer into a download and is used only with `downloadable: true`. Video types are MP4 and WebM, subtitles are `text/vtt`.
- `markStudied` (Task 11): the same call for the kind `video`, with the version shown.
- `watchChanges` (Task 05): `course` offers a new version of the open step, `progress` shows a mark made in another panel.

**Errors of the file.** A `<video>` element reports a failure without its reason, so every failure of the file is the one error state with its retry. `dsh-learn/content-unavailable` with status 503 is the usual cause: the file is lost or has another size. `dsh-learn/entity-not-found` for the step is handled by Task 08.

**Access.** The route is served by DSH to its owner only. That the browser sends the DSH authentication with the requests of a `<video>` element, and that seeking works on the installed DSH, is not verified yet ([list of checks](../../../docs/contracts/README.md#что-проверить-на-работающем-dsh)): prove it on the stand first.

## Dependencies

- Blocking: [Mark theory as studied and see progress](11-mark-studied-progress.md) supplies the mark with its states and the overlay; its operation already accepts a video step.
- Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) supplies the writing of a step and its checks; it refuses a video step until this Task opens it.
- Inherited: [Read a text step](08-text-step.md) supplies the reading of a step, the files over HTTP with their protection, the text renderer and the errors of a block; [Navigate a course's program in any order](07-course-program.md) the program, the markers and «Следующий шаг».
- Consumed by [See slides and interactive illustrations](50-slides-illustrations.md): the block with loading, error and retry.

## Acceptance Criteria

- [ ] The agent writes a video step from a material of the course, the module is published with it although the speech of the video was not recognised. A text that cites a video without a transcript and the other wrong samples are refused with nothing stored; a stored copy in another container is accepted; a text that cites a video with a linked subtitle file is accepted (VIDEO-01, VIDEO-12, VIDEO-13). The video plays, pauses, seeks forward and back, changes its sound and opens in full screen by mouse and keyboard. It does not start by itself and stops when the learner leaves the step. Hiding the tab, for example by changing the chat in the right sidebar, pauses it, and coming back does not start it; one video plays per window (VIDEO-05, VIDEO-06, VIDEO-14, VIDEO-21, VIDEO-24, VIDEO-25).
- [ ] Watching to the end changes neither progress nor points. «Отметить изученным» on the video step stores the mark, survives a restart and raises progress, also when the video failed or has no stored copy (VIDEO-02–VIDEO-04, STUDY-01–STUDY-03).
- [ ] Loading, media error, no copy and the hidden program match the boards or the rules, the text of the lesson stays readable in all of them, and the retry loads only the video. Subtitles from a separate WebVTT and SRT file can be turned on and off, and without them the action is absent; an existing transcript opens in the step, a missing one is said. A download is offered only for a stored file (VIDEO-09–VIDEO-12, VIDEO-17, VIDEO-18, VIDEO-20, VIDEO-22, VIDEO-23).
- [ ] Formulas in a line and as a block match C-15 in a text step and in a video step; a wide one scrolls in its block, a broken one shows its source, and a screen reader gets a mathematical notation (FORM-01–FORM-07).
- [ ] At 300, 480 and 640 px the controls disappear in the order of VIDEO-07 without overlap. In base Light and Dark and in `dsh-claude-style` Light and Dark controls, scale, state and focus have at least 3:1 contrast, and each request shows one loading indicator (NAV-46).

## Testing

- Service tests on a temporary store and a small MP4 and WebM fixture: the three forms of a range, a range behind the end, `If-Range` with another tag, a lost file and one of another size, a file of another course, the name of a download, a step without a copy and with an address that is not `http` or `https`; every sample of the writing, its refusal and a repeat of the same draft; subtitles kept, replaced and not taken over; a step written before this Task is read unchanged, and a plugin without this Task sees a new video step as `newer-version`.
- Component tests through `apply(ctx)` with a stubbed media element: every transition of the table, a hidden control, the mark in each state of the video, no restart of the player after an event, `visible` to `false` and back during playback, a hidden page, two visible copies in one window, where the second start pauses the first, and two panels.
- Renderer tests of formulas: both forms, all delimiters, a price such as `$5 and $10` that is not a formula, a broken source, a wide block, a formula in a table and in a list.
- On the disposable stand, with a real model: a module with a video step prepared from a file. Then the real player with seeking and authentication, subtitles, the download, the keyboard, a change of the chat and of the browser tab during playback, and one formula in a screen reader or in the accessibility tree of the browser. Compare with the `VIDEO-STEP` snapshots. Run `pnpm run check`.

## Out of Scope

A formula as an answer belongs to [Formulas and random values](58-formulas-random-values.md). Reading speech and adding recordings belong to [Task 53](53-local-recordings.md), the change of a video step in a ready module to [Change the plan and adapt the course](19-plan-changes.md). The position of the video is not kept between openings (POS-15). Embedded external players and generated lectures are not part of the product.
