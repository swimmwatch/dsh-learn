# 53: Read audio and video on this computer

**Stage:** Stage 5: books and large materials

**Blocked by:** 49, 67, 74

**Issue:** #61

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §5.1, §5.4; [processing rules](../../../docs/business-logic/materials.md#правила-обработки): MAT-39–MAT-46, MAT-118, MAT-119, MAT-141, MAT-149, MAT-150, MAT-161, MAT-162, MAT-170, MAT-171; [unread parts](../../../docs/business-logic/materials.md#непрочитанные-части): MAT-58, MAT-61; [environment](../../../docs/business-logic/materials.md#среда-обработки-материалов): MENV-05, MENV-07, MENV-08, MENV-17–MENV-21, MENV-23; [subtitle files](../../../docs/contracts/creation-materials.md#файл-субтитров): MAT-168; [worker](../../../docs/contracts/creation-materials.md#рабочий-процесс-обработки), its [check of speech](../../../docs/contracts/creation-materials.md#проверка-речи) and its [types](../../../docs/contracts/entities/materials.md#рабочий-процесс-обработки); [subtitles inside a video](../../../docs/contracts/creation-materials.md#субтитры-внутри-видео) with VIDEO-22 and VIDEO-23 of the [video step](../../../docs/business-logic/lesson-steps.md); [document ingestion](../../../docs/research/document-ingestion-design.md) OCR-Q3, OCR-Q6 (lines 15 and 21); [speech tools](../../../docs/research/document-processing-tools.md); [trial of MinerU](../../../docs/research/mineru-local-processing.md#container-and-systems)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:** PRD §5.1, §5.4; rules MAT, MENV, KB, OP

**Tickets:** about 4–5.

## Context

After [Task 49](49-local-documents.md) the learner can process documents on this computer. An audio or video file is still added with its length at most, and the whole file is unread with the reason `speech-not-analysed`. Both are in scope (OCR-Q3). The owner chose faster-whisper for speech and FFmpeg to prepare the sound track, key frames and time marks; MinerU reads the text on the frames (2026-12-24). On silence, noise and music a speech model can invent text, so the server checks every segment before it becomes a source.

## Goal

The learner asks in the chat to process a recording and gets its speech and the text of its key frames with time marks in the course and in the knowledge base. Unread stretches are shown as unread.

## Scope

- **Recording tools.** Extend the Markdown skill of [Task 46](46-processing-environment.md) under the [course material tools rule](../../../docs/agents/task-description-template.md#course-material-tools). Document pinned FFmpeg and faster-whisper, the multilingual model, prerequisites and resource limits. The agent checks what is usable, explains the supported setup before consent and installs only what is missing. Keep speech dependencies separate from MinerU where they conflict, isolate input files and disable ONNX Runtime telemetry (MAT-145). Do not build a worker, plugin installer or separate runtime schema.
- **Two results of one video**: the speech by faster-whisper, and the key frames taken by FFmpeg and read by MinerU. A sound file has only the first.
- **Key frames** (MAT-40 leaves their choice open). Proposal to start with, changed by the measurement: one frame at the start of a stretch and one after each change of the picture. The owner confirms the final rule.
- **Subtitles inside a video file.** The agent extracts a text track with FFmpeg for the video step of [Task 10](10-media-step.md), which until now accepts only a separate file. This Task sets the extraction time and output limits.
- **The border of two stretches.** This Task decides how a phrase is not cut there, by an overlap or by a cut in a pause, and writes it into the contract.
- **Formats:** what the shipped FFmpeg opens (MAT-170). There is no size limit yet (MAT-171); the length and the time are shown. This Task records the list of the shipped build.
- **What this Task measures and records**: quality and speed of the model sizes on the processor for Russian and English recordings, the memory, the thresholds of the check on quiet speech, noise and music, and the number of key frames. The size of the speech model and the list of languages follow from it (MAT-150).
- **Licences** of faster-whisper, its converted model, the FFmpeg build with its codecs and any voice-detection model are checked before shipping, by the rule of MAT-148.
- **Not in this Task:** a cloud service for speech ([Task 55](55-cloud-processing.md)), long recordings that are ended without the rest or used while they are still read ([Task 38](38-books-large-files.md)), and a description of what a frame shows made by a model (MAT-43).

## Business logic

**Actors.** The learner asks in the chat and sees the length and the expected time. The plugin server splits, checks and publishes; the agent names the gaps. There is no panel screen (MAT-68).

| Rules | What this Task does |
| --- | --- |
| MAT-39, MAT-141, MAT-170 | Recordings are accepted in the formats that FFmpeg opens. Speech in audio and video is recognised by faster-whisper on this computer. FFmpeg prepares the sound track, the frames and the time marks. A processor is enough |
| MAT-40, MAT-149 | A video is processed by sound and by picture: speech, key frames or slides, the text on them, time marks. MinerU reads the frames like any image |
| MAT-41 | Fragments of speech and of a frame differ in kind, also at the same time |
| MAT-42, MAT-43, MAT-119 | Speech and text on a frame are `verbatim` and marked as recognised. No model that describes pictures is called |
| MAT-44, MAT-118 | A frame without text is a gap, `image-not-analysed`: what it shows was not understood. Text read on a frame does not mean that the scheme or the action was understood |
| MAT-45, MAT-46, MAT-150 | Languages are not limited to Russian and English. Before the measurements, and for a language without them, the agent promises neither speed nor quality and says so before the start. A graphics card is optional |
| MAT-37, MAT-139, MENV-19 | A failure of either engine sends nothing to a cloud service and starts no other engine. The agent offers to restore the part |
| MAT-161 | Silence and noise are left out by the voice filter. A segment with a compression ratio above 2.4, a mean log probability below -1 or a no-speech probability above 0.6 is a gap for its time and never a source. The numbers are proposals |
| MAT-162 | Without MinerU a video is read by its speech; the frames are named unread before the start and can be read later without new speech recognition. If the speech of a stretch could not be read, its frames are unread too |
| MAT-31, MAT-106–MAT-108, MAT-154, MAT-171 | As in Task 49: the agent asks once in the chat before the start. The preview names the length, the frames as part of the work, and the expected time from the speed measured here, or that it is unknown |
| MAT-58, MAT-61, MAT-22 | A stretch that was not read is shown with its time, for example 12:30–18:00. A recording is never called used because of its title or link |
| MAT-49 | A time that is not known is not invented. Times of segments are estimates of the model |
| MAT-113 | A failed stretch does not stop the others, and failed frames do not discard the speech |
| VIDEO-22, VIDEO-23 | Subtitles come only from the learner's file or from a track inside the video. Recognised speech never becomes subtitles. Without a track the step has none |
| MAT-168 | Where the learner gave a subtitle file as the transcript of a video, its cues are the speech of the video. They close the gap `speech-not-analysed`, replace speech recognised earlier and are never replaced by a new recognition. Where cues stand, pauses between them included, there is no part `speech`; only the frames are read. The base holds this text once |
| MAT-160 | Frames are checked like scans: a frame with few words often has no known tilt, and its text is then marked to be checked against the original |
| MENV-17 | As in Task 49: keep published parts if a tool changes or becomes unavailable. On request the agent continues from the first outstanding stretch once the tool is usable |
| MENV-07, MENV-08 | The agent checks whether the needed recording tools can run. If they cannot, report the unread stretches and let the course proceed |
| KB-04, KB-06, KB-10 | Speech and frame text enter the knowledge base of [Task 47](47-course-knowledge-base.md) with their time; unread stretches do not. When this happens without a request, Task 49 says |

Proposals in this section, not confirmed by the owner: MAT-107, MAT-108, MAT-113, MAT-150, MAT-154, MAT-160, MAT-161, MAT-162, MAT-168, MENV-05, MENV-07, MENV-17, MENV-23, MENV-24, KB-04, KB-06, KB-10, VIDEO-17 (question 44), VIDEO-22, VIDEO-23. The other rules are approved.

**States.** Those of the operation and of its parts are in [Task 49](49-local-documents.md#business-logic). A video has two parts for each stretch: one of the kind `speech` recognises the speech and stores the key frames, one of the kind `documents` waits for it and reads the stored frames. Each ends by itself:

| Part `speech` | Part `documents` of the same stretch | Result |
| --- | --- | --- |
| `read` | `read` | Speech and frame text; frames without text are inner gaps |
| `read` | `unread` | The speech stays, the frames are a gap with the reason of the failure |
| `read` | `not-started` after a stop or a restart | Speech and stored frames are kept; continuing reads only the frames |
| `read` | None: MinerU is not installed | The speech is read, the frames are a gap `image-not-analysed` of the kind `documents` |
| `unread` or dropped | `unread` at once, with the same reason | There are no frames, and the operation can end |
| `not-started` | `not-started` | Both wait |
| None: the learner's cues stand there | `read` | The cues stay, the frame text is added |

**What the server makes of a stretch.** The first matching row of the [check of speech](../../../docs/contracts/creation-materials.md#проверка-речи): named in `failed`, a gap with its reason; `voiceSeconds` is 0, read and without speech; voice but no segment, a gap `speech-not-analysed`; a doubtful segment, a gap for its time; everything else is read.

**Edge cases.**

- Silence is no gap and gives the learner no question.
- A video without a sound track has `voiceSeconds: 0`: no gap of speech, the frames are read. A file without a picture has no frames, even if its container is a video format.
- If FFmpeg is unavailable, the audio and frames that need it stay unread. `processor-not-ready` applies only when no available tool can read any place.
- The length is not in the file, as with a screen recording: the preview says so. One part takes the first 10 minutes, and its answer names the length, found by decoding. The server writes the parts for the rest, then makes the first `read`. A restart in between creates no part twice, and no new start is needed.
- Subtitle tracks made of pictures (DVD, Blu-ray) give no text and are not recognised. If FFmpeg is unavailable, extraction fails or there is no text track, write the step without subtitles. The agent can try again when the step is edited and FFmpeg is usable.
- A step with the same video in the same version keeps the subtitles that it has, the learner's file or the extracted one, whatever else changes in it. Only a new `subtitles` replaces them. For another video or version they are not taken over.
- The cues end inside a stretch: divide there, taking only frames before the boundary and both parts after it. Without MinerU or FFmpeg the frames remain a gap, explained before the start, and the cues still apply. If no other place is left, the preview answers `nothing-to-process`. A later request reads only the missing frames.
- Times are counted from the beginning of the recording, not of the part.
- A damaged file or an unknown format is a gap for the whole file with its reason.
- The agent takes only outstanding stretches from the saved course operation. The result and progress survive a restart, without a separate tool queue. Embedded subtitles do not wait for recognition.

**Different from Stepik.** On Stepik the author adds subtitles to a video. Here the recognised speech is a source for the course, and [Task 10](10-media-step.md) shows it as the transcript of a video step (VIDEO-17). Whether a transcript is required is [question 44](../../../docs/business-logic/owner-questions.md#вопрос-44), recommendation: no.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [ProcessingPartRecord](../../../docs/contracts/entities/materials.md#processingpartrecord) | `processingKind: 'speech'` with `processorId: 'faster-whisper'`; for a video a second record `processingKind: 'documents'` with `processorId: 'mineru'` and the same `locator` of kind `time`; `state`, `unreadReason`, `contentFileId`, `imageFileIds`, `innerGaps` | Stored. The part `speech` keeps the frames |
| [ProcessedContent](../../../docs/contracts/entities/materials.md#processedcontent) | `fragments`; `frames` with `at` and `imageFileId`, also for frames that nobody read yet | Stored in the JSON file of the part and of the result |
| [SourceLocator](../../../docs/contracts/entities/common.md#sourcelocator) | `kind: 'time'`, `start`, `end` in seconds from the beginning, the end is not included; `label` for the learner | Stored with every fragment and gap |
| [ProcessedFragment](../../../docs/contracts/entities/materials.md#processedfragment) | Speech: `processingKind: 'speech'`, consecutive segments joined by the [rule of fragments](../../../docs/contracts/creation-materials.md#фрагменты). Frame: `processingKind: 'documents'`, a place from this frame to the next, `imageFileId`. Both have `recognised: true`; a frame can also have `checkOriginal: true` | Stored in the JSON file of the result |
| [ProcessingResultRecord](../../../docs/contracts/entities/materials.md#processingresultrecord) | `imageFileIds` with the key frames, `text` with time marks, `manifest`, `gaps` | Stored, cumulative |
| [MaterialVolume](../../../docs/contracts/entities/materials.md#materialvolume) | The length of the recording | Stored in the version, unchangeable. A file that does not name its length has `null`, and the preview calls the length and the time unknown; the answer of the first part names it for the splitting |

A subtitle track is stored in `course_files` with the role `step-media` and named by `subtitlesFileId` of the [video step](../../../docs/contracts/entities/course.md#stepvideo), with `subtitlesSource: null`. It is no source and does not enter the base.

The write order is that of Task 49: the content files, then the part, then the result, then the operation.

## Contract

This Task owns no operation. Extend the material processing operations of Task 49 with recordings; the Session agent runs the tools.

**Command order.** Take outstanding stretches in order. Use FFmpeg to prepare audio, key frames and absolute time marks; invoke faster-whisper on stretches not covered by supplied cues, then MinerU on the extracted frames. With cues, extract and read only the frames. Check file locations, size, media type and timestamps; apply the [speech check](../../../docs/contracts/creation-materials.md#проверка-речи) before publication. Publish each part independently; preserve speech on a frame failure and name unread places with their reason. No internal job API or process polling.

**Embedded subtitles.** When writing a video step without `subtitles` and without a saved subtitle file for that material version, the agent extracts a text track to WebVTT with FFmpeg. Prefer the language of explanations, then the default track, then the first non-forced text track (proposal). Keep the existing UTF-8, format and size checks. A failed extraction never prevents writing the step.

**Lists and streams:** none. The agent reads the progress in `learn_course_read:operations`.

**Used and extended operations.**

- `learn_preview:processing` and `learn_work_start:processing` (Task 49): recordings enter the volume with their length. `recipients` names faster-whisper for `speech`, and MinerU for `documents` when there are frames and MinerU is ready; otherwise `shown` calls the frames unread. `places` takes seconds of a recording. Repeats, refusals and errors stay as they are.
- `learn_module_write:step` (Task 17, for video opened by Task 10): this Task adds the subtitles from inside the file. A failure never stops the writing of the step.
- `learn_course_read:operations` and `learn_stop:operation` (Task 47): progress and stop, unchanged.
- `learn_material_read:list`, `learn_material_read:text` (Task 48) and `learn_material_read:search` (Task 47): return speech and frames with their time, their kind, `recognised` and `checkOriginal`.
- `learn_material_write:add` and `learn_material_write:update` (Task 48): their `transcriptOf` names the video that a subtitle file belongs to. Task 48 reads the file; this Task lets its cues replace recognised speech and leaves their places out of the volume of the speech.

## Dependencies

- Blocking: [Accept milestone 4: exercises, attempts and points](67-accept-exercises.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Read documents and scans on this computer](49-local-documents.md) supplies the processing operation and instructions for MinerU, which also reads the frames.
- Inherited: [Task 46](46-processing-environment.md) supplies the Markdown skill to extend with faster-whisper and FFmpeg. [Add course materials in the chat and see what was read](48-add-materials.md) supplies the recording as a material and the choice about unread parts.
- Related, not blocking: [Watch a video step and read formulas](10-media-step.md) shows a video with its transcript; [Build a course from books and large files](38-books-large-files.md) adds the ways to work with very long processing.
- Consumed by [See unread parts of materials and choose what to do](39-unread-parts.md): unclear speech and frames without text.

## Acceptance Criteria

- [ ] The skill checks prerequisites and describes the ordered, isolated commands. Refusal or tool failure changes neither MinerU nor the knowledge base, and the invocation does not inherit learner settings, credentials or telemetry (MAT-141, MAT-145, MENV-07).
- [ ] Before the start the learner sees the length and the expected time or that it is unknown, and a warning for a language without measurements (MAT-150, MAT-154).
- [ ] A video with speech and slides gives speech and frame text as separate fragments with correct times, both marked as recognised, and the search finds each with its time. A text subtitle track inside the file appears in the video step (MAT-40, MAT-41, MAT-149, KB-06, VIDEO-22).
- [ ] A stretch of silence is read without a gap. A damaged stretch, a stretch with voice and no text, a doubtful segment and a frame without text are shown as unread with their time and reason, and none of them is a source (MAT-44, MAT-58, MAT-61, MAT-118, MAT-161).
- [ ] A failure of the frames keeps the speech. After a stop or a restart no stretch is recognised twice. A video processed without MinerU gives its speech and names the frames unread before the start; a later start with MinerU reads the stored frames only (MAT-113, MAT-162, OP-08, OP-12).

## Testing

- The check of speech is a pure function: table-driven tests of every row and of each threshold.
- Use stored outputs to check both kinds of parts, interruption between writes, missing sound or duration, boundary times, a deleted course and retained speech when frames fail. Check track choice, limits, broken and missing tracks, and retained subtitles on step edit.
- Verify cue precedence and no duplicate speech with `transcriptOf`, including cues that end within a stretch. Keep the existing fallback and later frame-only reading when MinerU is missing.
- Use one ordinary invocation through the skill with a nonprivate recording to verify the commands, isolation and published output. Report observed time, accuracy and limits; do not claim support for untested systems or languages.
- On the disposable stand, with a real model: add a short video, ask to process it, ask what was said at a time and what was not read. Run `pnpm run check`.

## Out of Scope

Cloud speech services belong to [Process materials in a cloud service on request](55-cloud-processing.md), very long recordings to [Build a course from books and large files](38-books-large-files.md). Playing a video and showing its transcript belong to [Watch a video step and read formulas](10-media-step.md). Telling speakers apart and translating speech are not planned.
