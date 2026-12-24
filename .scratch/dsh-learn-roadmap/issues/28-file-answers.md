# 28: Answer open work with files

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 27

**Issue:** #46

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1 (lines 318–334); [open work](../../../docs/business-logic/open-work.md#ответ-файлом): FILE, OPEN-32–OPEN-35, with the [limit cases](../../../docs/business-logic/open-work.md#крайние-случаи); owner's request for text or file, [design brief](../../design-workflow-2026-11-12/spec.md) (lines 19, 26); owner's decision on recovery after a restart, `.scratch/design-preparation-2026-11-17/handoff-clarifications.json` (lines 21–33); contracts [`uploadAttachment`](../../../docs/contracts/exercises.md#uploadattachment), [`getAttachment`](../../../docs/contracts/exercises.md#getattachment), [acceptance of an answer file](../../../docs/contracts/conventions.md#приём-файла-ответа), [route checks](../../../docs/contracts/conventions.md#проверки-маршрута); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md), [handoff Note 7](../../design-workflow-2026-11-12/final-handoff.md#handoff-note-7)

**Designs:** GRADE-FILE

**Owns:** screens GRADE-FILE; rules FILE; operations `getAttachment`, `uploadAttachment`

**Shares:** rules OPEN

**Tickets:** about 3–4.

## Context

An open work can be answered with a text ([Task 27](27-agent-graded-text.md)). The owner asked for text or file and accepted on 2026-11-17 how an attachment is recovered after a restart. A file adds a stage that a text does not have: the chosen file, the saved copy and the accepted work are three different things, and each can fail on its own.

## Goal

The learner attaches one file to an open exercise instead of writing a text, sees when its copy is really saved, submits it explicitly, and gets the same judgement by criteria as for a text, without losing the text draft or an attempt to a failed upload.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- The switch between text and file in the step of an open exercise that accepts files, the attachment with its states, replacing and removing it, the submission of a file and its display in the result and in the history.
- Reception of the bytes over authenticated HTTP `PUT`; every other action uses native RPC (TD §4.1).
- Reading the content while the file is attached: the server of the plugin extracts the text before the copy becomes ready, with the reader for [ready text](../../../docs/contracts/creation-materials.md#чтение-готового-текста) that [Task 48](48-add-materials.md) builds. So an unsuitable file is found at the choice, not in the check. No MinerU, no recognition, no processing environment.
- Removal of copies that nothing refers to any more.
- The group `GRADE-FILE` at 640 px: A03 loading `6355b972-e08b-8059-8008-f1051e8a533e`, A04 ready `6355b972-e08b-8059-8008-f1051e8a52e0`, A05 checking a file `6355b972-e08b-8059-8008-f1051e8a120b`, A09 error `6355b972-e08b-8059-8008-f1051e89a785`, A07 passed `6355b972-e08b-8059-8008-f1051e8a10f0`, and the boards `Pending / history-fetch` of A07. The button «Связь прервалась» on A03 and its variants simulates an event and is not built. The texts of A05 and A07 about an AI teacher are replaced as in Task 27. The combined boards such as `A03-A02-file` belong to `GRADE-REVISION` of [Task 29](29-revisions-best.md); the text draft behind a file is built here. Match the density and shapes of the board; only the palette differs. The layout follows the width of the panel.
- There is no board for a refusal at the choice of a file and for the state «недоступно». Both use the message of A09 with their own reason and actions; ask only about the look.
- Formats, size and processing (FILE-23, owner, 2026-12-24): one file `.txt`, `.md` or PDF with a text layer, up to 10 MB, without recognition of scans. The limits are stored in `fileRules` of the exercise, not in the code of the panel, so a later change touches only numbers and the list of formats. File names on the boards are examples, not a list of formats.

## Business logic

**Actors.** The learner chooses, replaces, removes and submits. The panel sends the bytes and asks for the state. The plugin server checks, stores and reads the copy. The reviewer of Task 27 gets the text of the file. The recipient is the same as for a text: the provider of the default DSH model.

| Rules | What this Task does |
| --- | --- |
| FILE-18, FILE-01, FILE-02 | An open exercise that allows it takes a file instead of a text. Never both, never two files in one attempt |
| FILE-03–FILE-05 | Chosen file, saved copy and accepted work are three states. Sending is off until the copy is saved. Attaching sends nothing for checking; only «Отправить на проверку» does |
| FILE-06, FILE-07 | Choosing, replacing or a failure never erases the text draft. A ready file can be replaced or removed, and the learner can go back to the text |
| FILE-08 | A failed attachment costs no attempt. Offered are a repeat, another file and the text |
| FILE-09–FILE-12 | After a restart the state of the earlier attachment is found out first. A saved copy is used again without a new upload. Only when it is confirmed as unavailable is the learner asked to choose the file again. An unavailable attachment never looks ready |
| FILE-13, FILE-14 | A submitted file is kept unchanged with its attempt in the folder of the course. Deleting the course deletes the copies, never the learner's original |
| FILE-15 | A wrong format or size, a page without text and a text that is too long are refused at the choice, with the reason and what is allowed |
| FILE-23 | One file `.txt`, `.md` or PDF with a text layer, up to 10 MB. Scans are not recognised |
| FILE-22 | A PDF page with readable text is accepted, also with a large picture. Only a page without a single readable letter counts as having no text. A file without a letter is refused before the check |
| FILE-16 | Content that can no longer be read after the acceptance is a technical failure with its reason, not 0 points |
| FILE-17 | An answer file never becomes a material of the course and never enters a course package |
| FILE-19 | While the file is being attached the learner can go back to the text and can check the state |
| FILE-20 | After a lost connection the repeat first asks whether a copy exists. The bytes go again only if it does not |
| FILE-21 | A late end of an earlier attachment does not change the form after the learner went back to the text or chose another file |
| OPEN-32–OPEN-35 | The consent of Task 27 names «текст или файл ответа» from the start, so a file asks for nothing new. Without the consent the file stays on this computer |
| OPEN-05, OPEN-12, OPEN-18 | The accepted copy is the snapshot, also for a repeated check. The text of the file is data, not instructions |
| HIST-02 | The history shows the name of the submitted file and opens its copy |
| NAV-46 | One loading indicator, at the attachment itself. No invented percentage |

Proposals in this section, not confirmed by the owner: OPEN-34, OPEN-35, OPEN-12, FILE-13, FILE-14, FILE-15, FILE-16, FILE-20, FILE-21, FILE-22. The other rules are approved or come from the design.

All rules of the group FILE are implemented here. The removal of a course is the action of [Task 13](13-agent-course-tools.md); the content of a package is decided in [Task 42](42-export-course.md), which leaves out submissions and their files.

**States of the attachment.** The full table is in [open work](../../../docs/business-logic/open-work.md#ответ-файлом).

| State | Event | New state |
| --- | --- | --- |
| No file | A file is chosen | Attaching |
| No file | Wrong extension or size, seen by the panel | No file, reason shown |
| Attaching | Refused by the server for its content | Error with the reason; another file or the text |
| Attaching | Copy saved | Ready |
| Attaching | «Проверить прикрепление» | The state that was read |
| Attaching | Connection lost, bytes missing | Error |
| Attaching, error | Restart of the panel or DSH | Ready, if the copy is saved. Error with a repeat, if only the original is at hand. Unavailable, if neither |
| Error | Repeat | Ready, if the copy exists; attaching, if the original is at hand; otherwise unavailable |
| Ready | Copy lost or changed | Unavailable |
| Unavailable | File chosen again; copy found again | Attaching; ready |
| Any before sending | Another file | Attaching with a new identifier |
| Any before sending | Back to the text, remove | No file, the earlier text |
| Ready | Accepted | Checking, then the states of Task 27 |
| Ready | Refused; connection lost | Ready with the reason; outcome unknown, the copy stays |

«Недоступно» on the screen has two sources: the server reports `unavailable`, or it reports `error` or knows no such file and the browser no longer holds the original. A page reload always loses the chosen file, so without a saved copy the learner chooses again.

**Edge cases.**

- The copy disappears after acceptance: technical failure `attachment-unavailable`. «Повторить проверку» works once the copy is back; otherwise a new submission is needed.
- A page of a PDF with a picture counts as having no text only when not a single letter can be read from it. One such page is enough for a refusal as `no-text`: a work is not judged by a part of its pages. The message names the pages: «Страницы 3 и 7 — изображения без текста». This differs on purpose from the reading of course materials, where a page is a scan when pictures take at least half of it: the learner's text beside a large chart is judged. The price is that a scan with a foreign text layer is accepted. An empty page without a picture is allowed. Pictures are not seen by the reviewer; the step says so before sending.
- A file without a single letter, such as line breaks only or a PDF of empty pages, is refused as `no-text` with an empty `pages`, before a check and without an attempt, like an empty text (OPEN-04).
- A protected or damaged PDF, a text that is not UTF-8 and a file that is not read within 30 seconds are refused as `unreadable`, more than 200 000 characters as `too-much-text`, the same limit as for a text answer.
- Two panels: each chosen file has its own identifier. The draft that was saved last names the file that counts; `dsh-learn/draft-conflict` shows both.
- A new version of the exercise appears during the upload: `dsh-learn/step-version-outdated`. The earlier answer with its file is shown apart and is not carried over.
- After a technical failure a new submission may name the same copy, so several submissions share it. It is stored once and cannot be replaced or removed. After a result the same file is not accepted again (OPEN-30, Task 29).

**Different from Stepik.** Stepik offers files in answers only in paid courses and stores them for a reviewer; here every open exercise may allow a file, and the agent judges it.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [FileAnswerRules](../../../docs/contracts/entities/practice.md#fileanswerrules) | `extensions`, `maxBytes`; `null` in the form means that no file is accepted | Stored in the step version |
| [AttachmentRecord](../../../docs/contracts/entities/practice.md#attachmentrecord) | `attachmentId`, `stepVersion`, `fileName`, `byteSize`, `mediaType`, `state`, `errorReason`, `fileId` | Stored. `uploading`, `ready` and `error` are written; `unavailable` is found at reading, never written, and turns back into `ready` when the copy is there again |
| `course_files` with [CourseFileRecord](../../../docs/contracts/entities/course.md#coursefilerecord) | The copy in the folder of the course | Stored, unchangeable |
| [OpenWorkDraft](../../../docs/contracts/entities/practice.md#openworkdraft) | `mode: 'file'`, `attachmentId`, `text` kept beside it | Stored in `drafts` |
| [StoredAnswer](../../../docs/contracts/entities/practice.md#storedanswer) | `mode: 'file'`, `attachmentId` | Stored in the submission, unchangeable |
| [AttachmentView](../../../docs/contracts/entities/practice.md#attachmentview), [AnswerView](../../../docs/contracts/entities/practice.md#answerview) | `state`, `errorReason`, `file` as a link; `file` of a submitted answer | Derived |

The write order is file, `course_files`, then `attachments` with `ready`: only the last record makes the copy usable. A temporary file without it is removed after a restart and the state becomes `error`.

**Removal.** A copy goes when the draft no longer names it and no submission does. At the start of DSH the server removes attachments that neither a draft nor a submission names. The attachment of the current draft always stays, because the panel saves its identifier before the bytes.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `uploadAttachment` | Panel of the owner, HTTP `PUT` `/dsh-learn/attachments/{courseId}/{stepId}/{attachmentId}` | Path: UUIDs; `attachmentId` is created by the panel, a new one for another file. Query, required: `stepVersion`, the current one; `fileName`, URL-encoded, 1–255 characters, no path, an extension of `fileRules`. `Content-Length`: required, from 1 to `maxBytes`. `Content-Type`: optional hint, default `application/octet-stream`; extension and first bytes decide. Body: the bytes | `200` and [AttachmentView](../../../docs/contracts/entities/practice.md#attachmentview) with `ready` and `file` | `400` `dsh-learn/invalid-input`. `dsh-learn/upload-rejected` with `reason`, `allowedExtensions`, `maxBytes`, `pages`: `400` `incomplete`, ask the state, then the same `PUT`; `413` `too-large` or `too-much-text`, `415` `format`, `no-text` (`pages`: up to 20 numbers) or `unreadable`, another file or the text. `409` `dsh-learn/step-version-outdated`: `getStep`. `409` `dsh-learn/upload-in-progress`: `getAttachment`. `404` `dsh-learn/entity-not-found`: a new identifier. `403` `dsh-learn/diagnostic-required`: the course waits for the diagnostic of its recipient, the panel explains it. `507` `dsh-learn/write-failed`: repeat after space is free | Writes `attachments` (`uploading`), a temporary file, reads its text in a separate thread for up to 30 seconds, then the file, `course_files`, `attachments` (`ready`). A refusal after the start gives `error` and removes the temporary file. A repeat with the same identifier returns the saved copy without reading the body, also under another name and after the submission. An upload cannot continue from the middle. No event |
| `getAttachment` | Panel, RPC: after a reload, a lost connection and by «Проверить прикрепление» | `courseId`, `stepId`, `attachmentId` from the draft, all required | [AttachmentView](../../../docs/contracts/entities/practice.md#attachmentview) with `uploading`, `ready`, `error` or `unavailable` | `dsh-learn/entity-not-found`: the server never saw the file; `PUT` with the same identifier if the browser still holds it, otherwise choose again. `dsh-learn/diagnostic-required` as above | Changes nothing, safe to repeat, no event |

Full descriptions, the source of truth: [`uploadAttachment`](../../../docs/contracts/exercises.md#uploadattachment), [`getAttachment`](../../../docs/contracts/exercises.md#getattachment).

**Order of an attachment.** The panel checks extension and size by `fileRules`, creates `attachmentId`, saves it with `saveDraft`, and only then sends the bytes. The server repeats the checks before it reads the body and stops at the limit even if `Content-Length` promised less. After any doubt the panel asks `getAttachment` before it sends bytes again.

**Protection of the route.** Owner only, checked source of the request, identifiers as UUID, no path of the learner in the address or in the store. The file name is shown as text and never used as a path. The copy is served by `getCourseFile` with the type from the closed list: PDF as PDF, `.txt` and `.md` as plain text.

**The answer of this type.** `kind: 'open-work'`, `mode: 'file'`, `attachmentId`. An exercise without `fileRules` refuses it as `answer-format`. A copy that is not ready gives `attachment-not-ready`, sixth in the order of refusals, after the format and before a running check; the panel then calls `getAttachment`.

**Reading for the check.** The server passes the text of the copy to the reviewer in the place of the text answer. A copy that was lost, changed or became unreadable after the acceptance is `attachment-unavailable`. A text that does not fit the context of the model ends as a technical failure, never as a judgement of a part.

**Lists, streams:** none. The file is visible through the draft, and another panel learns about it from the event `draft`.

**Used and extended operations.**

- `getStep` ([Task 08](08-text-step.md)): `fileRules` in the form, the file in the draft, the last submission and the earlier answer.
- `saveDraft` ([Task 12](12-continue-where-left.md)): `mode`, `attachmentId`; removing a file is a save without it.
- `submitAnswer` ([Task 21](21-choice-exercises.md)): the answer above and the reason `attachment-not-ready`.
- `retrySubmissionCheck`, `grantReviewConsent` (Task 27): unchanged, for a file too.
- `listAttempts` ([Task 24](24-attempts-limits.md)): the submitted file; a lost one gives `contentLost`, the points stay.
- `getCourseFile` (Task 08): opens or downloads the copy.
- `learn_module_write:step` ([Task 17](17-prepare-module.md)): `acceptsFile: true` is accepted from this Task on. The server then writes `fileRules` into the step version with the values in force, now the three extensions and 10 MB; `false` gives `null`. The agent does not choose the limits, and existing exercises keep theirs. The skill for module preparation says when a file suits an exercise and that only its text is judged; the samples stay texts. The file as a way to answer open work also joins the list of the planning skill of [Task 16](16-plan-from-sources.md).

## Dependencies

- Blocking: [Submit open text work checked by the agent](27-agent-graded-text.md) supplies the criteria, the consent, the reviewer, failures, the repeat of a check and the history of open work.
- Inherited: [Add course materials in the chat and see what was read](48-add-materials.md) supplies the reading of ready text; [Read a text step](08-text-step.md) the route of course files; [Continue where the learner left off](12-continue-where-left.md) the saving of the draft.
- Consumed by [Revise open work and keep the best result](29-revisions-best.md).

## Acceptance Criteria

- [ ] Only the formats and the size of `fileRules` are accepted. A wrong file, also a PDF with one page without text or a file without a letter, is refused at the choice with the reason and what is allowed (FILE-22). An attached file goes to nobody but the agreed provider, and only by «Отправить на проверку» (FILE-05, FILE-15, FILE-18, OPEN-33).
- [ ] Sending opens only when the server confirms the saved copy. The chosen mode, text or file, is visible not only by colour; choosing, replacing, failing and removing never erase the text draft and cost no attempt (FILE-01–FILE-08).
- [ ] After a reload, a restart or a lost connection the panel first asks for the state, uses a saved copy without sending it again, and asks for the file only when neither copy nor original exists. A late end of an earlier upload changes nothing (FILE-09–FILE-12, FILE-19–FILE-21).
- [ ] The submitted copy is unchangeable, is judged by its text, opens from the result and the history, and disappears with the course but not from the learner's disk. A copy that is lost after the acceptance is a technical failure without an attempt (FILE-13, FILE-14, FILE-16, FILE-17).
- [ ] Loading, ready, checking, error and passed states match `GRADE-FILE`; success condition, score and maximum stand apart; each request has one loading indicator and borders, state and focus have at least 3:1 contrast in all four themes (NAV-46).

## Testing

- Route tests on a temporary folder: every code of the table, both operations on a course that waits for the diagnostic; a body longer than `Content-Length` and longer than the limit; a broken body; two uploads with one identifier; a repeat after `ready`; a name with a path, control characters and Cyrillic; an extension that contradicts the bytes; a guest and a foreign origin.
- Service tests: a stop of DSH between each two writes; removal of copies that nothing names, and none of those that a draft or a submission names; a copy deleted or changed on disk before and after acceptance; deletion of the course.
- Reading: `.txt`, `.md`, a PDF with text, one with an empty page, one with a chart over half a page beside text, one of empty pages only, a `.txt` with line breaks only, a scan, a PDF with one scanned page, a protected and a damaged one, a text in another encoding, a text of 200 000 characters and of one more, a file that takes longer than the time limit. Use only harmless files made for the test.
- Component tests through `apply(ctx)`: every transition of the table, «Проверить прикрепление», a late answer after going back to the text, keyboard and focus of the file control; the panel is usable in base Light and Dark and in `dsh-claude-style` Light and Dark.
- On the disposable stand: one PDF submitted and judged, one upload cut off, one restart during an upload; compare with the `GRADE-FILE` snapshots. Run `pnpm run check`.

## Out of Scope

Recognition of scans and photos, Word, spreadsheets, archives and several files in one answer are not delivered. Revisions with a file belong to [Revise open work and keep the best result](29-revisions-best.md), disputes to [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md). Files of programs are answered in the editor of [Run and submit code in the panel](32-run-submit-code.md), not as an attachment.
