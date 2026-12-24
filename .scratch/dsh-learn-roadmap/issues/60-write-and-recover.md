# 60: Write a course and recover after a failure

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 54

**Issue:** #15

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.3.1 (lines 280–289); [technical design](../../dsh-learn/technical-design.md) §8.1 (lines 318–327); [course structure](../../../docs/business-logic/course-structure.md#правила-изменение-нескольких-записей): COURSE-38, COURSE-44–COURSE-46, COURSE-86, COURSE-89–COURSE-94; [persistence](../../../docs/contracts/entities/persistence.md): [order at the start](../../../docs/contracts/entities/persistence.md#порядок-при-старте), [start with an unreadable record](../../../docs/contracts/entities/persistence.md#старт-с-нечитаемой-записью); [simultaneous changes](../../../docs/contracts/conventions.md#одновременные-изменения); [`CourseFileRecord`](../../../docs/contracts/entities/course.md#coursefilerecord), [`StoredText`](../../../docs/contracts/entities/common.md#storedtext); [trial of the storage](../../../docs/research/storage-and-lock.md)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:** PRD §8.3.1; TD §8.1; rules COURSE

**Tickets:** about 3.

## Context

[Task 54](54-safe-storage.md) opens the store of the plugin, checks every record and keeps the storage of others unchanged, but it writes single records only. A course consists of many records and of files beside them, and the storage has no transaction over two records or over a record and a file. Without an order of writing, a crash would leave half a course. Tasks 05–08 also need a course to show, and the lock of Task 54 lets no second process write one. This was part of Task 54 and became a Task of its own, because together they exceeded the size of one Task.

## Goal

A change of a course with its files takes effect as a whole or not at all, also when DSH is stopped in the middle, and two changes of one course never mix. The test stand has a sample course that can be read and changed while DSH runs.

## Scope

- **Files of a course.** One folder per course inside `DSH_HOME`, beside the database, with the name of the DSH profile in the path (COURSE-87). Write a file completely, read it whole or by a range, check it, remove it; read and delete only inside that folder.
- **Texts.** A text of up to 2,000 characters stays in its record, a longer one goes into a file. The border waits for [question 59](../../../docs/business-logic/owner-questions.md#вопрос-59); until the answer this recommendation applies.
- **Queue of a course.** Changes of one course run one after another, different courses do not wait for each other. Waiting for an answer of the learner does not hold the queue.
- **Change of a course.** One write of files and several records with a deciding record at the end.
- **Recovery at the start.** The six steps in their order, for the tables of Task 54; a place where a later Task adds its line.
- **Cleaning.** Leftovers are removed only after the store of Task 54 has answered that cleaning is allowed. Every removal asks, also one during work.
- **Sample course.** A small plugin of the disposable stand, never delivered, uses `ctx.dshLearn` inside the same DSH process: it writes the sample course of Tasks 05–08 at the start and changes it on a command of the stand script while the panel is open. The script itself is another process and could not write past the lock. The course holds text steps only, one module without content, two prepared ones, and texts on both sides of the 2,000 characters. The delivered package has no operation for it. Later Tasks extend the plugin of the stand: [Task 05](05-course-library.md) adds the set of courses for sections and pages and the one that waits for the diagnostic, [Task 08](08-text-step.md) images and sources, [Task 12](12-continue-where-left.md) an exercise with one line of input, [Task 21](21-choice-exercises.md) the choice exercises. The README, "Test stand", says how the owner starts a stand with the sample course and opens it, from another computer through an SSH tunnel for its port, as README, "Lasting stand", does it.
- Every version of the content stays until the course is deleted ([question 58](../../../docs/business-logic/owner-questions.md#вопрос-58), recommendation).

## Business logic

**Actors.** The server of the plugin is the only writer. The agent, the panel and the learner cause a change in later Tasks; here only the plugin of the stand does.

This Task owns no rule group. It builds the mechanism for these rules of the group COURSE, which [Task 02](02-course-storage-design.md) owns:

| Rules | What this Task does |
| --- | --- |
| COURSE-38, COURSE-46, COURSE-86 | Stores files in the folder of the course and reads and deletes only there; a link of the file system does not lead out |
| COURSE-42 | Never leaves a temporary file as the only copy |
| COURSE-44 | Writes a file under a temporary name, gives it its name when it is complete, and only then writes a record that names it |
| COURSE-45 | Checks the sum of a text that is read whole and the size of a file that is served or read by a range, and reports a lost or changed file instead of showing a part of it |
| COURSE-87 | Keeps the files of two profiles of one `DSH_HOME` apart |
| COURSE-89, COURSE-90 | Puts a change into force by one last record, the course record, in the order files, content records, change record, course record, cleaning |
| COURSE-91 | Ignores parts whose number is higher than that of the course, and removes them before the next change |
| COURSE-92, COURSE-94 | Applies nothing by itself after an interruption, and writes only the records that a change names. The proposal is kept by [Task 16](16-plan-from-sources.md), marks, drafts and answers by Tasks [11](11-mark-studied-progress.md), [12](12-continue-where-left.md) and [21](21-choice-exercises.md) |
| COURSE-93 | Checks the basis of a change in the queue, directly before the write |
| COURSE-101, COURSE-103 | Cleans nothing in a course with an unreadable record, and changes nothing in a course with a newer one |

Proposals among them, not confirmed by the owner: COURSE-44–COURSE-46, COURSE-87, COURSE-89–COURSE-94, COURSE-101, COURSE-103, COURSE-104.

**States of a change.**

| State | Event | New state |
| --- | --- | --- |
| Waiting in the queue | The former change ended | Checked: basis, numbers and conditions again |
| Checked | The basis has changed | Refused, nothing written |
| Checked | Files and records are written | Written, not in force |
| Written | The course record is confirmed | In force; cleaning and the announcement follow |
| Written | A write fails or the process stops | Not in force: the former state applies, the parts are leftovers |

**Start with unreadable records** ([table](../../../docs/contracts/entities/persistence.md#старт-с-нечитаемой-записью)). Step 2 runs in a course with a damaged record too, because it finds its records by their number and not by a reference. It does not run when the course record cannot be read or the course holds a newer record; such a course is not changed anyway. The other steps treat an unreadable record as unknown and neither apply nor discard anything by it. A failed step 2 blocks the next change of the course, not its reading. A damaged change record above the number of the course never came into force: step 2 moves its value to `set_aside_records` and removes it by its key, because the next change needs that key.

**An older plugin on newer data.** Task 54 answers "may anything be cleaned?"; here is what obeys the answer. With a higher or unreadable `generation`, or with an unreadable record without an owner, the server removes nothing by its own judgement: no file and no leftover, in any course, neither at the start nor during work. The newer version cleans later. What still runs:

- What the learner asked for after a question that named it, exactly in the scope of the question: the deletion of a course by [Task 13](13-agent-course-tools.md), of a package, of the content of a source version, of an unfinished preparation or assembled replacement, of an interrupted installation. It runs only when every record it has to touch can be read; a damaged course may still be deleted as a whole by COURSE-104, also with newer records in it; the question then says that they go too. Otherwise nothing is removed, the answer is `dsh-learn/content-unavailable`, and with `record-newer` the agent names the version of DSH Learn that is needed. When an unfinished preparation or an assembled replacement is discarded in a newer store, its records go and its files stay for the newer version, because an unknown table may name them. The older plugin does not see unknown tables. For a course the question and the answer say that data added by the newer version go when that version starts again; for a package, a source version, a preparation and an installation only that such data may remain. The agent never says «стёрто полностью» ([rule](../../../docs/contracts/entities/persistence.md#удаление-по-просьбе-в-более-новой-базе), proposal).
- Step 2, also before the next change after a failed one. It removes only records of an interrupted change that never came into force and touches no file.
- A temporary file that this process began and gave up is removed at once: no record can name it.

**Edge cases.** A crash between a file and its record leaves a file without a record; between two records, a record that nobody names. A record of a version of the plan, a composition or a content stays even as a leftover, because it holds its number; only its files go. Leftovers are listed at the start and removed in the background, so a new file cannot be taken for one. A record whose file is lost is no leftover. The disk is full in the middle of a file. The next change of a course comes while its leftovers are being removed.

**Different from Stepik.** Nothing: the learner sees no change.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| Folder of a course | content under `relativePath`; a temporary name until the content is complete | Files |
| [CourseFileRecord](../../../docs/contracts/entities/course.md#coursefilerecord) | `relativePath`, `role`, `audience`, `mediaType`, `byteSize`, `checksum` | Stored, never changed; other content means another `fileId` |
| [StoredText](../../../docs/contracts/entities/common.md#storedtext) | `inline` or `file` with `length`, `checksum`, `excerpt` | Stored; the server chooses by the length |
| [CourseChangeRecord](../../../docs/contracts/entities/changes.md#coursechangerecord) | `changeNumber` | Stored; in force when the course record has reached its number |
| [CourseRecord](../../../docs/contracts/entities/course.md#courserecord) | `changeNumber`, plan version, compositions | Stored; the deciding record |
| [Version numbers](../../../docs/contracts/entities/persistence.md#номера-версий) | largest stored number plus one, taken from the keys, so that an unreadable record keeps its number | Derived |
| Queue of a course, list of leftovers | — | In memory |

A file counts when a record names its `fileId`. The next `changeNumber` is that of the course plus one; the number of an interrupted change is used again after its parts are gone.

## Contract

This Task owns no operation. It extends the service inside the server that Task 54 delivers; the names of its functions are free.

| Part | What it guarantees |
| --- | --- |
| Files | Write in parts from a stream, read whole or by a range, check and remove a file of a course. Ranges are needed by [Task 08](08-text-step.md), writing from a stream by Tasks [28](28-file-answers.md) and [48](48-add-materials.md) |
| Texts | One function stores a text and one reads it whole; a caller never sees whether it lies in a file, and `excerpt` is never given for the whole text |
| Change | Takes a course, the expected basis or none, and what is to be written; without a basis the last request counts (COURSE-49); answers "in force" with the new `changeNumber`, "basis changed" or an error |
| Other writes | A mark, a draft or an answer is one record and uses the same queue when it depends on the state of the course ([rules](../../../docs/contracts/conventions.md#одновременные-изменения)) |
| Start | The [order](../../../docs/contracts/entities/persistence.md#порядок-при-старте): steps 1–5 before the first answer, leftovers in the background. For the tables here that is step 2 and step 6; step 1 comes with Task 13, steps 3–5 with the Tasks of their tables |
| Leftovers | [What counts as one](../../../docs/contracts/entities/persistence.md#что-считается-остатком) and what is done with it. A file is named when its `fileId` stands [anywhere in a readable record](../../../docs/contracts/entities/persistence.md#где-ищется-fileid) of any table, `set_aside_records` included, other than its own `course_files` record and records that are leftovers themselves. The search goes through all tables of the domain and needs no list. A Task that adds a table adds only its own reasons to keep or remove a record, and raises the generation of Task 54 |
| Announcement | A change in force is announced inside the server; [Task 05](05-course-library.md) connects it with the stream. `domain/changed` of DSH is not a journal |

**Errors for the callers,** with the codes of Task 45:

- `dsh-learn/write-failed`: `disk-full` or `backend-error`. The former state is in force; the caller first reads the state.
- `dsh-learn/content-unavailable` with `entity` and `id`: `missing`, `altered` or `unreadable` for a file; `record-newer` when a change meets a course with a newer record, `record-damaged` when it needs a damaged one.
- `dsh-learn/storage-unavailable`: as in Task 54; a change is not queued while the store is unavailable.

## Dependencies

- Blocking: [Store courses safely](54-safe-storage.md) supplies the open store with its lock and generation number, the strict check of a record, the tables for reading a course and the treatment of unreadable records.
- Inherited: [Decide how course content and learning state are stored](02-course-storage-design.md) supplies the border between files and records, the deciding record and the order of recovery; [Build the package and the typed RPC foundation](45-package-rpc-storage.md) the service and the error codes.
- Consumed first by [See the course library in the panel](05-course-library.md), which shows the sample course. A Task that adds a table adds its line of the recovery here.

## Acceptance Criteria

- [ ] A process stopped before, at and after the deciding record leaves the former or the new state of the course with its files, never a mixture. After the next start the change record above the number of the course and the files that nobody names are gone; records of a plan version, a composition or a content stay unseen and keep their numbers (COURSE-44, COURSE-82, COURSE-89–COURSE-92).
- [ ] Two simultaneous changes of one course run one after another, the second one, when it names a basis, meets the new one and is refused, without a basis it is applied after the first, and a change of another course does not wait for them (COURSE-93).
- [ ] A text and a file are read back whole and by a range after a restart; a lost and a changed file are errors, and a link, a foreign course and a second profile do not lead to a file (COURSE-38, COURSE-45, COURSE-46, COURSE-87).
- [ ] After a newer version stored a file that only a table unknown to the older one names, the older version keeps the file and its record through a start, a change of the course and a second start; the same holds with an unreadable generation. In a course with an unreadable record nothing is cleaned, while leftovers of a sound course are removed. The newer version then removes the true leftovers.
- [ ] The stand writes the sample course at its start and changes it on a command while DSH runs, and the npm archive `dsh-learn` contains neither the plugin of the stand nor the course.

## Testing

- Recovery tests stop a separate process at each step of a write, not by a thrown exception alone: after a file, after each record, after the deciding record, during the cleaning. A power failure is not tested; say so.
- Recovery with unreadable records: an interrupted change is cleaned in a course with a damaged step and left alone in one with a newer record or a damaged course record; a failed step 2 blocks the change and not the reading; a damaged change record above the number of the course is set aside, and the next change succeeds.
- The test of the older plugin builds two versions, the newer with one more table that names a file, on one database; it is the second half of the proof that Task 54 begins with the generation number.
- A table that only the test adds names a file, directly and inside a long text: the file stays without a change of the search. A deletion on request in a newer database, once with readable and once with newer records.
- File tests: missing, changed and longer than the record says; a link that leads out; paths with spaces, Cyrillic and Windows separators; text of 2,000 and 2,001 characters; a full disk; a broken stream.
- On the disposable stand: the sample course after a restart, a change by the command, a stop of DSH during a change. No model is needed. Run on Linux, macOS and Windows what CI can run without the stand.

## Out of Scope

The store, its lock, the envelope and the tables belong to [Store courses safely](54-safe-storage.md), the stream and the library to [See the course library in the panel](05-course-library.md), the HTTP route for files to [Read a text step](08-text-step.md), the deletion of a course to [Give the agent tools to read and change courses](13-agent-course-tools.md). The publication of a module is [Prepare a module when the learner starts it](17-prepare-module.md); it uses the change of this Task. A trash can and an undo of a change are not product requirements.
