# 02: Decide how course content and learning state are stored

**Stage:** Stage 0: design decisions

**Blocked by:** None (can start immediately).

**Issue:** #12

**Status:** claimed

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD](../../dsh-learn/prd.md) §8.3.1 (lines 280–289), §8.4 (lines 290–295); [technical design](../../dsh-learn/technical-design.md) §8 (lines 310–317), §8.1 (lines 318–327), §8.2 (lines 328–353); [course structure](../../../docs/business-logic/course-structure.md): COURSE; [progress](../../../docs/business-logic/attempts-scores-progress.md): PROG-14; [materials](../../../docs/business-logic/materials.md): MAT-71–MAT-84, MAT-115–MAT-117; [course sharing](../../../docs/business-logic/course-sharing.md): RCPT-15; contracts: [storage conditions](../../../docs/contracts/conventions.md#хранилище), [records](../../../docs/contracts/entities.md#записи-хранилища), [persistence](../../../docs/contracts/entities/persistence.md), [`StoredText`](../../../docs/contracts/entities/common.md#storedtext), [`CourseFileRecord`](../../../docs/contracts/entities/course.md#coursefilerecord); [trial of the storage](../../../docs/research/storage-and-lock.md)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §8, §8.1, §8.2; rules COURSE

**Shares:** PRD §8.3.1, §8.4; rules PROG, MAT

**Tickets:** about 3.

## Context

The owner decided on 2026-11-15 that state lives in SQLite through the storage of DSH and that files of a course lie on disk (PRD §8.3.1). TD §8.2 still calls the split of texts a proposal and leaves the schemas, the recovery and the path open. Since then the [records](../../../docs/contracts/entities.md#записи-хранилища) and the [order of writing](../../../docs/contracts/entities/persistence.md) have been worked out as a proposal. DSH storage is "key → document": every record of a domain is held in memory, and there is no SQL, no index and no transaction over two records or over a record and a file. A throwaway plugin wrote a record to SQLite and read it after a restart; a crash, a foreign configuration, two profiles, two processes and a large course were not tried. A run of the storage packages showed that one record which fails its schema closes the whole domain, and that a higher version of the domain shuts out the former plugin.

## Goal

The owner approves where every kind of course data lives, and the implementers get one checked storage design: a course stays readable, with its progress and history, after a change of the workspace, a deleted chat, a restart, an interrupted write or an update of the plugin.

## Scope

- Turn the proposed records, keys and orders of writing into the design of TD §8–§8.2: what lies in SQLite, what in files, which record makes a change take effect. Correct the contract where the check finds a fault; do not write a second schema into the technical design.
- **Settled, not to be asked again:** images, audio, video and other files lie in the folder of the course, state in SQLite; each kind of data has one source of truth; progress and points are calculated; whether the lessons of an installed course are open follows from the finished diagnostic of the recipient and is not stored (RCPT-15); the search data of materials lies in Qdrant behind [one port](../../../docs/contracts/entities/server-only.md#materialsearchport), never in this domain, and can be rebuilt (MAT-117).
- **Prove how the domain reaches SQLite in a DSH that already has its own storage settings.** The [contract](../../../docs/contracts/conventions.md#как-направить-домен-на-sqlite) keeps one candidate: the plugin's own pair of storage and domain, closed by `isolate`. It touches nobody else's row.
  - **Tried on 2026-12-24** with the real loader of DSH `0.3.0-rc.4` on Linux in a temporary home. The composition had a shared storage row with SQLite as default and a route to JSON, a foreign SQLite backend, and an isolated group with a lock row, `storage`, the own SQLite row that waits for the lock through `inject`, `storage-domain` and a service. `isolate` held for `storage`, `storageDomain` and `storage.backend.sqlite`; the service got its own pair, both databases existed, and services outside the group were reachable. Without the lock the own database file was not created, the foreign pair worked, and DSH started with a warning about a pending row. At the end the domain closed first and the lock was released last. This is a hint, not the evidence of this Task.
  - **Not tried:** a form of the lock, a killed process, two real DSH processes, macOS and Windows, and installation, update and removal by the plugin manager.
  - **The trial that decides** repeats the first list on the disposable stand and adds the second: the foreign domains keep their routes and data after a restart, with the plugin switched off and after its removal.
  - **A route in the shared row is out,** whoever adds it: that row starts only when every named backend is there. With the plugin off or removed, or in a second DSH process that did not get the lock, none of the storage domains of that process would start. If the trial of the own pair fails, this Task stops and brings the owner the choice: the lock elsewhere, another store, or what a second process may do.
- **Choose the place on disk.** The database and the folder of files lie inside `DSH_HOME`, outside the package and the workspace, and both paths contain the name of the DSH profile (COURSE-87). `ctx.profileContext` gives the name by the code, and by the documentation of DSH a configuration row may read it with `!!js`; prove both in the isolated group on the stand, and decide what applies in a DSH started without a profile, where the service is absent.
- **One process per database.** The domain does not notice writes of another process, and the backend does not lock the file: with DSH started twice on one profile an older copy would overwrite a newer course record. Decide how the second process is kept out. Proposal of the [contract](../../../docs/contracts/conventions.md#хранилище): the server holds a lock beside the database; a process that does not get it leaves the database closed and answers `dsh-learn/storage-unavailable` with `not-open`. The backend opens the file as soon as its row is mounted, so the lock comes first: a small service takes it, and the row of the backend waits for that service through `inject`. The trial proves that the second process does not open the file at all, and covers a lock left by a killed process on Linux, macOS and Windows.
- **Records that cannot be read.** Try the proposed [envelope](../../../docs/contracts/entities/persistence.md#оболочка-и-проверка-записей) with real schemas: the domain accepts any JSON value, the plugin checks the kind `v` and the form, and one damaged or newer record closes only its own item (COURSE-101–COURSE-104). Older kinds are translated in memory; the version of the domain stays 1. Try also a table that the older plugin does not know: its cleaning must not remove the files that this table names. Proposal: the database holds a [generation number](../../../docs/contracts/entities/persistence.md#storestaterecord), and a plugin that finds a higher one cleans nothing by its own judgement. The number also grows when a version keeps something that the former one would take for a leftover. Task 54 writes the number and gives the answer, Task 60 builds the cleaning that obeys it.
- **Measure** the time to open the domain and the memory on the real schemas for the ordinary and the worst course of the [calculation](../../../docs/contracts/entities/persistence.md#память), 26 MB and 471 MB of JSON. The rules set no limit; if the ordinary library of several courses makes the start of DSH noticeably slow, bring the numbers and options to the owner.
- Open questions, with the recommendation that applies until the answer:
  - [question 59](../../../docs/business-logic/owner-questions.md#вопрос-59): connected text in Markdown files, data sets and test files as files of the course, everything else as records. The contract today keeps a text of up to 2,000 characters in its record and a longer one in a file; put this threshold into the question. It must be closed before Task 54 fixes the schemas;
  - [question 58](../../../docs/business-logic/owner-questions.md#вопрос-58): keep every version of the content until the course is deleted.

## Business logic

**Actors.** The server of the plugin writes everything. The agent, the panel and the learner cause a write, none of them touches the store. The owner decides the open questions.

This Task owns the group COURSE as the design that all courses follow. It builds nothing; the right column says which Task implements the rule.

| Rules | What this Task fixes | Implemented in |
| --- | --- | --- |
| COURSE-01, COURSE-02, COURSE-15 | Course → module → lesson → step, one parent each; «2.1» is a place, not a name | [07](07-course-program.md), [17](17-prepare-module.md) |
| COURSE-03–COURSE-07, COURSE-87 | A course belongs to a DSH profile, not to a workspace or chat; profiles and courses do not mix | [54](54-safe-storage.md), 60 for files, [05](05-course-library.md) |
| COURSE-08, COURSE-16 | An unclear or repeated title is asked about; equal titles are allowed | [13](13-agent-course-tools.md), [14](14-onboarding-profile.md) |
| COURSE-09, COURSE-11–COURSE-14 | Random permanent identifiers, never reused, never derived from a title; an entity of another course is refused | 54; COURSE-13 in 13 and 19; every operation checks the course of an identifier |
| COURSE-10 | No limit on the number of modules, lessons and steps | [16](16-plan-from-sources.md), 17 |
| COURSE-17, COURSE-22–COURSE-24, COURSE-44, COURSE-81, COURSE-82 | A module gets its content whole, as one composition with a number; readiness follows from it | 17; COURSE-44 also 60 |
| COURSE-18, COURSE-76 | An installed package becomes a separate course with new identifiers | [43](43-import-course.md) |
| COURSE-19 | Two courses from one material have their own copies | [48](48-add-materials.md) |
| COURSE-20, COURSE-21, COURSE-55 | Versions of the plan; an active course never becomes a draft again | 16, [19](19-plan-changes.md) |
| COURSE-25, COURSE-45 | Published content is not edited in place; a damaged file is a read error, not a new version | 17, 60, [08](08-text-step.md) |
| COURSE-26, COURSE-27, COURSE-31, COURSE-32, COURSE-74, COURSE-75, COURSE-80, COURSE-84, COURSE-85, COURSE-99, COURSE-100 | What a new version, a move and an assembled replacement keep and change | 19 |
| COURSE-28, COURSE-79, COURSE-83 | A studied mark survives a changed theory; a new mark needs the current version | [11](11-mark-studied-progress.md) |
| COURSE-29, COURSE-30 | An attempt keeps the version of the step, the presentation and the check; earlier versions stay | [21](21-choice-exercises.md), 19 |
| COURSE-33 | The origin and the changes of an exercise are stored | 17, 19 |
| COURSE-34 | Additions of the model are told apart from sources | 17, 08 |
| COURSE-35, COURSE-36 | The description comes with the plan and holds no changing numbers | 16, [06](06-course-about.md) |
| COURSE-37, COURSE-39, COURSE-41 | SQLite for state, outside the package and the workspace | 54 |
| COURSE-38, COURSE-46 | Folder of the course for files; only its own files are read and removed | [60](60-write-and-recover.md); a browser gets files by 08 |
| COURSE-40, COURSE-42, COURSE-43, COURSE-86, COURSE-88 | One source of truth for each kind; the course record says what is in force; caches and calculated values are never the only copy | this design, then every Task that writes |
| COURSE-47–COURSE-49 | Only the agent changes a course, after the consequences are shown | 13, 19 |
| COURSE-50, COURSE-51, COURSE-53 | A proposal remembers its basis; a repeated confirmation returns the first result; the server checks it | 16, 19 |
| COURSE-52 | The panel reads the stored truth again | 05 |
| COURSE-54, COURSE-56–COURSE-58 | A draft exists before its materials, has no expiry and is not in the panel ([question 37](../../../docs/business-logic/owner-questions.md#вопрос-37)) | 14, 05 |
| COURSE-59–COURSE-73, COURSE-95–COURSE-98 | Deletion with its boundaries, resumed after a restart, the course record last | 13 |
| COURSE-77, COURSE-78 | A corrected check gets its own version and spends no attempt | [30](30-solutions-and-corrections.md) |
| COURSE-89–COURSE-94 | One last record puts a change into force; unfinished parts do not count and are removed; answers and marks are separate records | 60 builds the mechanism; 13, 16, 17 and 19 use it |
| COURSE-101 | An unreadable record closes only its own item and is named, not repaired or erased | 54; 05 shows the course, 08 the step |
| COURSE-102 | An unreadable attempt counts neither for points nor for the limit | 21, [24](24-attempts-limits.md) |
| COURSE-103 | A course changed by a newer version of the plugin is read-only | 54, 60; every Task that writes |
| COURSE-104 | A damaged course is deleted only on request, after a question that says it cannot be read | 13 |

Used from other groups: PROG-14 (a stored summary can always be rebuilt), MAT-71–MAT-84 (kept copies and versions of sources), MAT-115, MAT-116.

The rule texts carry their status. Approved in this group are COURSE-01, COURSE-03–COURSE-07, COURSE-17, COURSE-18, COURSE-20, COURSE-22, COURSE-26–COURSE-28, COURSE-32–COURSE-34, COURSE-37–COURSE-42, COURSE-47, COURSE-48, COURSE-52, COURSE-53, COURSE-59–COURSE-63, COURSE-77 and COURSE-86. All others are proposals; COURSE-88–COURSE-94, the core of the write order, is what this Task puts before the owner.

**States of a course.**

| State | Event | New state |
| --- | --- | --- |
| No course | Request to create one | Draft |
| No course | Installation of a package finished | Active |
| Draft | First plan approved | Active |
| Draft, active | Deletion confirmed | Being deleted |
| Being deleted | Cleaning finished | No course, no trace (COURSE-98) |

A restart changes none of these. «Пройден» and "all modules prepared" are calculated, not states. [Full table](../../../docs/business-logic/course-structure.md#состояния-курса).

**Edge cases the design must answer.** Two chats change one course. The process ends before the last record, after it, or between a file and its record. A file of a published step is missing. The disk is full. A part of the files cannot be deleted. A second DSH profile uses the same `DSH_HOME`. DSH is started twice with the same profile, for example on two ports. The plugin is updated or switched off.

**Different from Stepik.** A lesson belongs to one module of one course and is not shared; there is no limit of 16 steps; a published version does not change in all copies; deletion erases the progress. Reasons: [differences](../../../docs/business-logic/course-structure.md#отличия-от-stepik).

## Data

All state is one domain `dsh_learn`, every record in one [envelope](../../../docs/contracts/entities/persistence.md#recordenvelope) with its kind `v` and its `owner`; the full list has [its own table](../../../docs/contracts/entities.md#записи-хранилища). The groups that this Task checks:

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [CourseRecord](../../../docs/contracts/entities/course.md#courserecord) | `state`, current plan version, compositions, rules, `changeNumber` | Stored; the deciding record of every change of a course |
| Plan, composition, step content, check | version numbers, texts as [StoredText](../../../docs/contracts/entities/common.md#storedtext) | Stored, never overwritten |
| [CourseFileRecord](../../../docs/contracts/entities/course.md#coursefilerecord) | `relativePath`, `audience`, `checksum`, `byteSize` | Stored; the content lies in the folder of the course |
| Marks, answer drafts, submissions, last place | step version, result, attempt number | Stored, one record each; not rewritten by a change of the course |
| Proposals, confirmations, changes, operations | basis, `closure`, `operationId` | Stored; "approved", "replaced" and "applied" are derived |
| Learner context, panel settings, practice choice, environments, consents | key `profile` or their own key | Stored for the DSH profile; they survive the deletion of a course |
| Progress, points, passing, readiness, lesson numbers | — | Derived on every read |
| Previews, trial runs, stream events | — | In memory only |

Version numbers have no counter: the next one is the largest stored plus one, so the records that hold them stay ([numbers](../../../docs/contracts/entities/persistence.md#номера-версий)).

## Contract

This Task owns no operation: it fixes the storage contract under all of them. The implementers may rely on this:

- **One record is written whole or not at all.** Several records: files, then the records nobody refers to yet, then the deciding record, then cleaning ([tables](../../../docs/contracts/entities/persistence.md#порядок-записи)).
- **Changes of one course run one after another;** basis, numbers and [invariants](../../../docs/contracts/entities/persistence.md#инварианты) are checked in the same queue directly before the write.
- **At the start** the server follows the [six steps](../../../docs/contracts/entities/persistence.md#порядок-при-старте); steps 1–5 finish before the first answer.
- **Failures seen by a caller:** `dsh-learn/storage-unavailable` with the reason `route-missing` when the domain does not lead to SQLite, and never a second store in JSON; `dsh-learn/write-failed` when a write was not confirmed; `dsh-learn/content-unavailable` when a file is missing or its checksum differs, or when a record is damaged or newer.

## Dependencies

None. The storage requirements and the public declarations of DSH `0.3.0-rc.4` are the inputs.

- Related, not blocking: [Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on](01-dsh-interfaces.md) runs beside this Task. The check of the SQLite domain in a foreign configuration belongs here, not there.
- Consumers: [Store courses safely](54-safe-storage.md), [Write a course and recover after a failure](60-write-and-recover.md), [See the course library in the panel](05-course-library.md) and [Give the agent tools to read and change courses](13-agent-course-tools.md).

## Acceptance Criteria

- [ ] TD §8.2 names one source of truth for every kind of data of PRD §8.3.1 and §8.4, question 59 is answered by the owner or stands before him with options and consequences, and no rule of COURSE lacks an implementing Task.
- [ ] The trial of Scope is recorded with steps and results, with every point that was not tried before: the foreign routes, default backend and data stay readable and unchanged while the plugin is on, off and removed, and `dsh_learn` lies in SQLite. When the way cannot be applied, no foreign row or data changes, the plugin stays installed without a store, its operations answer `dsh-learn/storage-unavailable` with `route-missing`, and the diagnostics of DSH name the reason.
- [ ] Two DSH profiles with one `DSH_HOME` do not see each other's courses, two processes on one profile never write to one database, one damaged and one newer record leave the rest of the store usable, an older plugin keeps the files that only a newer table names, and the course survives a change of the workspace, a deleted chat, an update of the package and a restart (COURSE-03–COURSE-06, COURSE-41, COURSE-87, COURSE-101, COURSE-103).
- [ ] A walkthrough of an interruption before, at and after the deciding record is written down for the first publication, a change of the plan, a submission and a deletion; none leaves a Ready step without its content, a lost answer or a half-changed course (COURSE-44, COURSE-89–COURSE-94, COURSE-73).
- [ ] The time to open the domain and its memory are recorded for the ordinary and the worst course, with the machine and the version of Node.

## Testing

- Throwaway probes on an isolated DSH home, never on the owner's profile: the own isolated pair, two profiles, two processes and a lock left behind, a damaged and a newer record, a return to an older plugin after a new table, a stopped process between the writes, a full disk, a missing file. They are evidence for the document and are not merged.
- Measure with generated records that pass the real schemas; opening, not only parsing JSON.
- Review the design against each row of the write-order tables and against an old attempt whose step has changed since.
- What could not be tried, for example a power failure, stays named as unproven. The product check of WORKFLOW.md does not apply to a document Task.

## Out of Scope

Product code: the domain is built in [Task 54](54-safe-storage.md), the files, the queue and the recovery at start in [Task 60](60-write-and-recover.md). The format of a package belongs to [Export a prepared course](42-export-course.md), the search data to [Build the course knowledge base and search it](47-course-knowledge-base.md), the state of the execution environment to [Close the open questions of the execution server](03-execution-server-design.md).

## Comments

- 2026-12-24 — Claim: Session title `dsh-learn-roadmap-02 spec`, branch `task-dsh-learn-roadmap-02`, base `9974fba6a5c3442ee0a68e1955274b3a3f288ac4`.
