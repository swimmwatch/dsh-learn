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

- **faster-whisper with FFmpeg as a part of the environment.** This Task adds the part `speech` to the environment of [Task 46](46-processing-environment.md): pinned versions, a multilingual speech model, the control recording, the measured speed, update and removal. It has its own worker process and its own environment or image, apart from MinerU: on Windows their packages overwrite the same files. The telemetry of ONNX Runtime, which the voice filter uses, is switched off (MAT-145).
- **How it is installed** (MENV-18, MENV-20, MENV-24): a container where Docker is present, otherwise an ordinary program, with the way and its limits named before consent. The learner installs neither Python nor FFmpeg. This Task establishes which processor instructions the pinned builds of faster-whisper and FFmpeg need and checks them before the consent (MENV-05, MENV-23): without them the part is not offered, the other parts are, and the reason stands in `missingRequirements`. The words about a virtual machine, an unknown need and an illegal instruction are those of Task 49.
- **Two results of one video**: the speech by faster-whisper, and the key frames taken by FFmpeg and read by MinerU. A sound file has only the first.
- **Key frames** (MAT-40 leaves their choice open). Proposal to start with, changed by the measurement: one frame at the start of a stretch and one after each change of the picture. The owner confirms the final rule.
- **Subtitles inside a video file.** The worker takes the text tracks out with FFmpeg, and the server puts one of them into the video step of [Task 10](10-media-step.md), which until now accepts only a separate file. This Task sets the time limit and the largest size of the job.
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
| MENV-17 | As in Task 49: an update lets the part in work end and keeps the queue for the new version; a removal then stops the operation with `environment-removed`, and what was read stays |
| MENV-07, MENV-08 | The part `speech` is ready only after it recognised the control recording. Without it the recording stays unread and the course is still created |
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
- The part `speech` of the environment is missing: a video is not read at all, because FFmpeg belongs to it. `processor-not-ready` comes only if no installed part can read any place.
- The length is not in the file, as with a screen recording: the preview says so. One part takes the first 10 minutes, and its answer names the length, found by decoding. The server writes the parts for the rest, then makes the first `read`. A restart in between creates no part twice, and no new start is needed.
- Subtitle tracks made of pictures (DVD, Blu-ray) give no text and are not recognised. No track, a failed job, the end of its time or no part `speech`: the step is written without subtitles. If the part is installed later, the track appears when the step is written again.
- A step with the same video in the same version keeps the subtitles that it has, the learner's file or the extracted one, whatever else changes in it. Only a new `subtitles` replaces them. For another video or version they are not taken over.
- The cues end inside a stretch: it is divided there, before it only the frames, after it the ordinary two parts. Without MinerU, or without the part `speech`, which holds FFmpeg, nothing is processed where cues stand: the frames stay a gap, said before the start, and the cues are used all the same. If no other place is left, the preview answers `nothing-to-process`. A later start takes and reads the frames.
- Times are counted from the beginning of the recording, not of the part.
- A damaged file or an unknown format is a gap for the whole file with its reason.
- Each worker process does one job at a time, except the short job for subtitles. The queue is with the server and survives a restart.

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
| [ProcessingEnvironmentPart](../../../docs/contracts/entities/materials.md#processingenvironmentpart) `speech` | `installation`, `state`, `version`, `modelName`, `sizeBytes`, `speed` with `media-second` | Stored in the record of Task 46 |

A subtitle track is stored in `course_files` with the role `step-media` and named by `subtitlesFileId` of the [video step](../../../docs/contracts/entities/course.md#stepvideo), with `subtitlesSource: null`. It is no source and does not enter the base.

The write order is that of Task 49: the content files, then the part, then the result, then the operation.

## Contract

This Task owns no operation: a recording goes through the operations of Tasks 46 and 49, to which it adds the second worker process and its cases.

**Internal contract: the worker of the part `speech`.** The calls, the key, the closed environment and the job folder are those of the [worker section](../../../docs/contracts/creation-materials.md#рабочий-процесс-обработки). This Task implements:

| Step | What happens |
| --- | --- |
| Split | Stretches of at most 10 minutes (proposal; this Task checks it), for a video two parts each |
| Request | [MediaJobRequest](../../../docs/contracts/entities/materials.md#mediajobrequest): `file`, `interval`, `language` or `null` to detect it, `modelSize`, `words`, `keyFrames` (`false` for sound), `limits`; `speech`: `false` takes only the frames, and `modelSize` is then `null` |
| Result | [MediaJobResult](../../../docs/contracts/entities/materials.md#mediajobresult): `durationSeconds`, `language`, `voiceSeconds` (`null` if speech was not asked for), `segments` with `start`, `end`, `text`, `words`, `avgLogProb`, `compressionRatio`, `noSpeechProb`, `frames`, `failed`, `manifest` with the versions of FFmpeg and faster-whisper and the model |
| Check | Files lie inside the job folder, number and size are within the limits, frames are images by their bytes, times lie inside the stretch. Then the check of speech, a pure function in the server |
| Frames | The part `documents` starts when its speech part is `read`: one job of the MinerU worker with the stored frames as `files`, `pages: null`, `pageText: 'scanned'`. Frames are straightened and [checked](../../../docs/contracts/creation-materials.md#проверка-страниц) like scans; one without text is `image-not-analysed` |
| Frames where cues stand | The part `documents` takes them itself, by two jobs in a row: `{operationId}.{partId}.frames` at this worker with `speech: false` and `keyFrames: true`, then the `document` job. Its result touches no place of speech |
| Publish | Each part is published by its own write |

The time limit of a job is its length multiplied by the measured speed and the margin of the contract. The worker sets its threads to the cores that it was given. [Failures](../../../docs/contracts/creation-materials.md#ошибки-процесса): `nothing-recognised` becomes `speech-not-analysed`; `file-damaged` and `format-unsupported` keep their reason; `timeout`, `out-of-memory`, `output-too-large` and `engine-error` become `processor-failed`; `model-missing` leaves the part waiting and fails the operation.

**The job for subtitles.** The same worker, `PUT /jobs/subtitles.{materialId}.{materialVersion}` with a [SubtitleJobRequest](../../../docs/contracts/entities/materials.md#subtitlejobrequest); it does not wait for a recognition that is running. The server asks for it when a video step is written without `subtitles`, a copy of the video exists and the step has no earlier file for this video. The [SubtitleJobResult](../../../docs/contracts/entities/materials.md#subtitlejobresult) names all tracks, each text track as a WebVTT file. The server takes one that has text and is not `isForced`: in the language of explanations, else `isDefault`, else the first (proposal). It checks that the file begins with `WEBVTT`, is UTF-8 and within the size. Another language is given as a separate file.

**Lists and streams:** none. The agent reads the progress in `learn_course_read:operations`.

**Used and extended operations.**

- `learn_preview:processing` and `learn_work_start:processing` (Task 49): recordings enter the volume with their length. `recipients` names faster-whisper for `speech`, and MinerU for `documents` when there are frames and MinerU is ready; otherwise `shown` calls the frames unread. `places` takes seconds of a recording. Repeats, refusals and errors stay as they are.
- `learn_environment_change:install-processing`, `learn_environment_change:restore-processing`, `learn_environment_change:update-processing`, `learn_environment_change:remove-processing` (Task 46): this Task supplies the part `speech`. In an environment installed before, an update of the plugin turns it from `not-supplied` to `missing` and the environment from `ready` to `partially-ready`; the agent offers the installation, which adds only this part.
- `learn_profile_read:processors` (Task 46): faster-whisper as a local recipient for `speech`, with readiness, languages and speed.
- `learn_module_write:step` (Task 17, for video opened by Task 10): this Task adds the subtitles from inside the file. A failure never stops the writing of the step.
- `learn_course_read:operations` and `learn_stop:operation` (Task 47): progress and stop, unchanged.
- `learn_material_read:list`, `learn_material_read:text` (Task 48) and `learn_material_read:search` (Task 47): return speech and frames with their time, their kind, `recognised` and `checkOriginal`.
- `learn_material_write:add` and `learn_material_write:update` (Task 48): their `transcriptOf` names the video that a subtitle file belongs to. Task 48 reads the file; this Task lets its cues replace recognised speech and leaves their places out of the volume of the speech.

## Dependencies

- Blocking: [Accept milestone 4: exercises, attempts and points](67-accept-exercises.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Read documents and scans on this computer](49-local-documents.md) supplies the processing request, its operation, the worker and MinerU, which also reads the frames.
- Inherited: [Install the local material processing environment](46-processing-environment.md) supplies the environment to which this Task adds faster-whisper with FFmpeg. [Add course materials in the chat and see what was read](48-add-materials.md) supplies the recording as a material and the choice about unread parts.
- Related, not blocking: [Watch a video step and read formulas](10-media-step.md) shows a video with its transcript; [Build a course from books and large files](38-books-large-files.md) adds the ways to work with very long processing.
- Consumed by [See unread parts of materials and choose what to do](39-unread-parts.md): unclear speech and frames without text.

## Acceptance Criteria

- [ ] After consent the part `speech` is ready only when it recognised the control recording on the processor. A refusal or a failure of it changes neither MinerU nor the knowledge base, and with trap addresses in the learner's own settings no connection leaves the computer (MAT-141, MAT-145, MENV-07).
- [ ] Before the start the learner sees the length and the expected time or that it is unknown, and a warning for a language without measurements (MAT-150, MAT-154).
- [ ] A video with speech and slides gives speech and frame text as separate fragments with correct times, both marked as recognised, and the search finds each with its time. A text subtitle track inside the file appears in the video step (MAT-40, MAT-41, MAT-149, KB-06, VIDEO-22).
- [ ] A stretch of silence is read without a gap. A damaged stretch, a stretch with voice and no text, a doubtful segment and a frame without text are shown as unread with their time and reason, and none of them is a source (MAT-44, MAT-58, MAT-61, MAT-118, MAT-161).
- [ ] A failure of the frames keeps the speech. After a stop or a restart no stretch is recognised twice. A video processed without MinerU gives its speech and names the frames unread before the start; a later start with MinerU reads the stored frames only (MAT-113, MAT-162, OP-08, OP-12).

## Testing

- The check of speech is a pure function: table-driven tests of every row and of each threshold.
- Service tests with a fake worker on a temporary store: splitting, both kinds of parts, every row of the table of states, each failure, a restart at each step, a video without sound, sound inside a video container, times at the border of two stretches, an update and a removal of the environment, a deleted course. A screen recording without a length in its header, with a restart between the parts of the rest and the first `read`.
- Subtitles, with real FFmpeg: several languages, a default and a forced track, a track of pictures, a broken track, no track, a job beyond its time and its size, a job during a recognition, a step that is corrected and keeps the learner's file or the extracted one, a step without a file that is asked again.
- A subtitle file with `transcriptOf`, before and after the speech was recognised: the speech model does not run there, the frames are read, the cues are unchanged and found once; cues that end inside a stretch; no MinerU; a restart between the two jobs.
- With the real engines on homelab-worker (Linux x64, 8 cores, 16 GB, AVX2 since 2026-12-24), otherwise on the owner's laptop after asking him: own short recordings with a known text in Russian and English, clean and with noise, with silence and music, and one video with slides. Record the share of wrong words, invented text over silence and music, quiet speech lost by the check, the time and the memory for each model size with the processor used. Without these numbers no size and no language is named as supported.
- The trap test of the [closed environment](../../../docs/contracts/creation-materials.md#закрытая-среда-процесса), in a container and as an ordinary program. An untested system is reported as untested. A processor without the needed instructions: the part is not offered, and nothing crashes.
- On the disposable stand, with a real model: add a short video, ask to process it, ask what was said at a time and what was not read. Run `pnpm run check`.

## Out of Scope

Cloud speech services belong to [Process materials in a cloud service on request](55-cloud-processing.md), very long recordings to [Build a course from books and large files](38-books-large-files.md). Playing a video and showing its transcript belong to [Watch a video step and read formulas](10-media-step.md). Telling speakers apart and translating speech are not planned.
