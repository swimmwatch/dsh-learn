# 02: Decide how course content and learning state are stored

**Stage:** Stage 0: design decisions

**Blocked by:** None (can start immediately).

**Issue:** #12

**Status:** resolved

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD §8.3.1](../../dsh-learn/prd.md#831-локальное-хранение-курса-и-состояния), [§8.4](../../dsh-learn/prd.md#84-удаление); [technical design §§8–8.2](../../dsh-learn/technical-design.md#8-связь-с-курсами-и-хранением); [course structure](../../../docs/business-logic/course-structure.md): COURSE; [progress](../../../docs/business-logic/attempts-scores-progress.md): PROG-14; [materials](../../../docs/business-logic/materials.md): MAT-71–MAT-84, MAT-115–MAT-117; [course sharing](../../../docs/business-logic/course-sharing.md): RCPT-15; contracts: [storage conditions](../../../docs/contracts/conventions.md#хранилище), [records](../../../docs/contracts/entities.md#записи-хранилища), [persistence](../../../docs/contracts/entities/persistence.md), [`StoredText`](../../../docs/contracts/entities/common.md#storedtext), [`CourseFileRecord`](../../../docs/contracts/entities/course.md#coursefilerecord); [trial of the storage](../../../docs/research/storage-and-lock.md)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §8, §8.1, §8.2; rules COURSE

**Shares:** PRD §8.3.1, §8.4; rules PROG, MAT

**Tickets:** about 3.

## Context

The owner decided on 2026-11-15 that state lives in SQLite through the storage of DSH and that files of a course lie on disk (PRD §8.3.1). TD §8.2 still calls the split of texts a proposal and leaves the schemas, the recovery and the path open. Since then the [records](../../../docs/contracts/entities.md#записи-хранилища) and the [order of writing](../../../docs/contracts/entities/persistence.md) have been worked out as a proposal. DSH storage is "key → document": every record of a domain is held in memory, and there is no SQL, no index and no transaction over two records or over a record and a file. A throwaway plugin wrote a record to SQLite and read it after a restart; a crash, a foreign configuration, two profiles, two processes and a large course were not tried. A run of the storage packages showed that one record which fails its schema closes the whole domain, and that a higher version of the domain shuts out the former plugin.

## Goal

The implementers get one storage design with an authoritative location for each kind of data and explicit verification limits: a course stays readable, with its progress and history, after a change of the workspace, a deleted chat, a restart, an interrupted write or an update of the plugin.

## Scope

- Turn the proposed records, keys and orders of writing into the design of TD §8–§8.2: what lies in SQLite, what in files, which record makes a change take effect. Correct the contract where the check finds a fault; do not write a second schema into the technical design.
- **Settled, not to be asked again:** images, audio, video and other files lie in the folder of the course, state in SQLite; each kind of data has one source of truth; progress and points are calculated; whether the lessons of an installed course are open follows from the finished diagnostic of the recipient and is not stored (RCPT-15); the search data of materials lies in Qdrant behind [one port](../../../docs/contracts/entities/server-only.md#materialsearchport), never in this domain, and can be rebuilt (MAT-117).
- **Prove how the domain reaches SQLite in a DSH that already has its own storage settings.** The [contract](../../../docs/contracts/conventions.md#как-направить-домен-на-sqlite) keeps one candidate: the plugin's own pair of storage and domain, closed by `isolate`. It touches nobody else's row.
  - **Tried on 2026-12-24** with the real loader of DSH `0.3.0-rc.4` on Linux in a temporary home. The composition had a shared storage row with SQLite as default and a route to JSON, a foreign SQLite backend, and an isolated group with a lock row, `storage`, the own SQLite row that waits for the lock through `inject`, `storage-domain` and a service. `isolate` held for `storage`, `storageDomain` and `storage.backend.sqlite`; the service got its own pair, both databases existed, and services outside the group were reachable. Without the lock the own database file was not created, the foreign pair worked, and DSH started with a warning about a pending row. At the end the domain closed first and the lock was released last. This is a hint, not the evidence of this Task.
  - **Not tried in that historical run:** a form of the lock, a killed process, two real DSH processes, macOS and Windows, and installation, update and removal by the plugin manager. See [the results of this Task](#design-evidence) for the actual coverage.
  - **The trial that decides** repeats the first list on the disposable stand and adds the second: the foreign domains keep their routes and data after a restart, with the plugin switched off and after its removal.
  - **A route in the shared row is out,** whoever adds it: that row starts only when every named backend is there. With the plugin off or removed, or in a second DSH process that did not get the lock, none of the storage domains of that process would start. If the trial of the own pair fails, this Task stops and brings the owner the choice: the lock elsewhere, another store, or what a second process may do.
- **Choose the place on disk.** The database and the folder of files lie inside `DSH_HOME`, outside the package and the workspace, and both paths contain the name of the DSH profile (COURSE-87). `ctx.profileContext` gives the name by the code, and by the documentation of DSH a configuration row may read it with `!!js`; prove both in the isolated group on the stand, and decide what applies in a DSH started without a profile, where the service is absent.
- **One process per database.** The domain does not notice writes of another process, and the backend does not lock the file: with DSH started twice on one profile an older copy would overwrite a newer course record. Decide how the second process is kept out. Proposal of the [contract](../../../docs/contracts/conventions.md#хранилище): the server holds a lock beside the database; a process that does not get it leaves the database closed and answers `dsh-learn/storage-unavailable` with `not-open`. The backend opens the file as soon as its row is mounted, so the lock comes first: a small service takes it, and the row of the backend waits for that service through `inject`. The trial proves that the second process does not open the file at all, and covers a lock left by a killed process on Linux, macOS and Windows.
- **Records that cannot be read.** Try the proposed [envelope](../../../docs/contracts/entities/persistence.md#оболочка-и-проверка-записей) with real schemas: the domain accepts any JSON value, the plugin checks the kind `v` and the form, and one damaged or newer record closes only its own item (COURSE-101–COURSE-104). Older kinds are translated in memory; the version of the domain stays 1. Try also a table that the older plugin does not know: its cleaning must not remove the files that this table names. Proposal: the database holds a [generation number](../../../docs/contracts/entities/persistence.md#storestaterecord), and a plugin that finds a higher one cleans nothing by its own judgement. The number also grows when a version keeps something that the former one would take for a leftover. Task 54 writes the number and gives the answer, Task 60 builds the cleaning that obeys it.
- **Measure** the time to open the domain and the memory on the real schemas for the ordinary and the worst course of the [calculation](../../../docs/contracts/entities/persistence.md#память), 26 MB and 471 MB of JSON. The rules set no limit; if the ordinary library of several courses makes the start of DSH noticeably slow, bring the numbers and options to the owner.
- [Question 59](../../../docs/business-logic/owner-questions.md#вопрос-59) and [question 58](../../../docs/business-logic/owner-questions.md#вопрос-58) were presented to the owner; see [Decided by Dot](#decided-by-dot) for placement by threshold and retention of published history. Task 54 uses these design decisions when implementing the schemas.

## Business logic

**Actors.** The server of the plugin writes everything. The agent, the panel and the learner cause a write, none of them touches the store. Product decisions are handled by the [workflow](../../../WORKFLOW.md#decisions).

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
| COURSE-29, COURSE-30 | An attempt keeps the version of the step, the presentation and the check; published history and its files stay | [21](21-choice-exercises.md), 19; [54](54-safe-storage.md) and [60](60-write-and-recover.md) enforce retention |
| COURSE-33 | The origin and the changes of an exercise are stored | 17, 19 |
| COURSE-34 | Additions of the model are told apart from sources | 17, 08 |
| COURSE-35, COURSE-36 | The description comes with the plan and holds no changing numbers | 16, [06](06-course-about.md) |
| COURSE-37, COURSE-39, COURSE-41 | SQLite for state, outside the package and the workspace | 54 |
| COURSE-38, COURSE-46 | Folder of the course for files; only its own files are read and removed | [60](60-write-and-recover.md); a browser gets files by 08 |
| COURSE-40, COURSE-42, COURSE-43, COURSE-86, COURSE-88 | One source of truth for each kind; the course record says what is in force; caches and calculated values are never the only copy | [54](54-safe-storage.md) owns records and placement, [60](60-write-and-recover.md) files and publication, [05](05-course-library.md) and [11](11-mark-studied-progress.md) calculate course views |
| COURSE-47–COURSE-49 | Only the agent changes a course, after the consequences are shown | 13, 19 |
| COURSE-50, COURSE-51, COURSE-53 | A proposal remembers its basis; a repeated confirmation returns the first result; the server checks it | 16, 19 |
| COURSE-52 | The panel reads the stored truth again | 05 |
| COURSE-54, COURSE-56–COURSE-58 | A draft exists before its materials, has no expiry and is not in the panel ([question 37](../../../docs/business-logic/owner-questions.md#вопрос-37)) | 14, 05 |
| COURSE-59–COURSE-73, COURSE-95–COURSE-98 | Deletion with its boundaries, resumed after a restart, the course record last | 13 |
| COURSE-77, COURSE-78 | A corrected check gets its own version and spends no attempt | [30](30-solutions-and-corrections.md) |
| COURSE-89–COURSE-94 | One last record puts a change into force; unfinished parts do not count and are removed; answers and marks are separate records | 60 builds the mechanism; 13, 16, 17 and 19 use it |
| COURSE-101 | An unreadable record closes only its own item and is named, not repaired or erased | 54; 05 shows the course, 08 the step |
| COURSE-102 | An unreadable attempt counts neither for points nor for the limit | 21, [24](24-attempts-limits.md) |
| COURSE-103 | A course changed by a newer version of the plugin is read-only; no cleanup or deletion if the affected data or owner is unknown | 54, 60; every Task that writes |
| COURSE-104 | A damaged course with known scope and ownership is deleted only on request and after explicit confirmation | 13, 54, 60 |

Used from other groups: PROG-14 (a stored summary can always be rebuilt), MAT-71–MAT-84 (kept copies and versions of sources), MAT-115, MAT-116.

The rule texts carry their status. Approved in this group are COURSE-01, COURSE-03–COURSE-07, COURSE-17, COURSE-18, COURSE-20, COURSE-22, COURSE-26–COURSE-28, COURSE-32–COURSE-34, COURSE-37–COURSE-42, COURSE-47, COURSE-48, COURSE-52, COURSE-53, COURSE-59–COURSE-63, COURSE-72, COURSE-77 and COURSE-86. Dot adopted the write-order proposals for this design without changing their status.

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
- **Failures seen by a caller:** `dsh-learn/storage-unavailable` / `route-missing` when the SQLite route cannot be mounted, or `not-open` when profile identity, lock or opening the store fails. Never create a second store in JSON. Use `dsh-learn/write-failed` when a write did not commit, and `dsh-learn/content-unavailable` when a file is missing or its checksum differs, or a required record is damaged or newer.

## Dependencies

None. The storage requirements and the public declarations of DSH `0.3.0-rc.4` are the inputs.

- Related, not blocking: [Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on](01-dsh-interfaces.md) runs beside this Task. The check of the SQLite domain in a foreign configuration belongs here, not there.
- Consumers: [Store courses safely](54-safe-storage.md), [Write a course and recover after a failure](60-write-and-recover.md), [See the course library in the panel](05-course-library.md) and [Give the agent tools to read and change courses](13-agent-course-tools.md).

## Acceptance Criteria

- [x] TD §8.2 names one source of truth for every kind of data of PRD §8.3.1 and §8.4, question 59 is answered by the owner or stands before him with options and consequences, and no rule of COURSE lacks an implementing Task.
- [ ] The trial of Scope is recorded with steps and results, with every point that was not tried before: the foreign routes, default backend and data stay readable and unchanged while the plugin is on, off and removed, and `dsh_learn` lies in SQLite. When the way cannot be applied, no foreign row or data changes, the plugin stays installed without a store, its operations answer `dsh-learn/storage-unavailable` with `route-missing`, and the diagnostics of DSH name the reason.
- [ ] Two DSH profiles with one `DSH_HOME` do not see each other's courses, two processes on one profile never write to one database, one damaged and one newer record leave the rest of the store usable, an older plugin keeps the files that only a newer table names, and the course survives a change of the workspace, a deleted chat, an update of the package and a restart (COURSE-03–COURSE-06, COURSE-41, COURSE-87, COURSE-101, COURSE-103).
- [x] A walkthrough of an interruption before, at and after the deciding record is written down for the first publication, a change of the plan, a submission and a deletion; none leaves a Ready step without its content, a lost answer or a half-changed course (COURSE-44, COURSE-89–COURSE-94, COURSE-73).
- [ ] The time to open the domain and its memory are recorded for the ordinary and the worst course, with the machine and the version of Node.

## Testing

- Throwaway probes on an isolated DSH home, never on the owner's profile: the own isolated pair, two profiles, two processes and a lock left behind, a damaged and a newer record, a return to an older plugin after a new table, a stopped process between the writes, a full disk, a missing file. They are evidence for the document and are not merged.
- Measure with generated records that pass the real schemas; opening, not only parsing JSON.
- Review the design against each row of the write-order tables and against an old attempt whose step has changed since.
- What could not be tried, for example a power failure, stays named as unproven. The product check of WORKFLOW.md does not apply to a document Task.

## Out of Scope

Product code: the domain is built in [Task 54](54-safe-storage.md), the files, the queue and the recovery at start in [Task 60](60-write-and-recover.md). The format of a package belongs to [Export a prepared course](42-export-course.md), the search data to [Build the course knowledge base and search it](47-course-knowledge-base.md), the state of the execution environment to [Close the open questions of the execution server](03-execution-server-design.md).

## Preparation

### Facts from the project

- [PRD §8.3.1](../../dsh-learn/prd.md#831-локальное-хранение-курса-и-состояния) and [technical design §8.1](../../dsh-learn/technical-design.md#81-принято-sqlite-для-состояния-файлы-курса-на-диске) settle SQLite via native DSH storage for state, per-course files on disk and one authoritative copy. [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа) keeps courses independent of workspace and chat; [PRD §8.4](../../dsh-learn/prd.md#84-удаление) keeps originals, other courses and, by default, conversations. COURSE-72 is now approved in [course deletion](../../../docs/business-logic/course-structure.md#удаление-курса), although the Task's earlier list of approved rules omits it. The [onboarding boundary](../../dsh-learn/onboarding.md#переиспользование-и-границы) distinguishes reusable learner context from course-specific goals and diagnostics.
- [Storage records](../../../docs/contracts/entities.md#записи-хранилища) separate the active course pointers from versioned content and independent marks, drafts and submissions. [PROG-14](../../../docs/business-logic/attempts-scores-progress.md#прогресс) keeps progress and points derived; [recipient data, RCPT-15](../../../docs/business-logic/course-sharing.md#32-правила) derives lesson access from completed diagnostics. MAT-71–MAT-84 separate source copies and their versions from prepared course content; MAT-115–MAT-117 require a versioned processing result, SQLite state and references, and a rebuildable search index. See [source versions](../../../docs/business-logic/materials.md#версии-источников), [processing results](../../../docs/business-logic/materials.md#обработка-книг-сканов-аудио-и-видео) and the [search port](../../../docs/contracts/entities/server-only.md#materialsearchport). Qdrant is not a second primary store.
- At preparation, technical design §8.2 and Q59 proposed Markdown files for connected course text, while the record contract proposed splitting by length. The resulting [technical design §§8–8.2](../../dsh-learn/technical-design.md#8-связь-с-курсами-и-хранением) uses the [StoredText](../../../docs/contracts/entities/common.md#storedtext) threshold. [CourseFileRecord](../../../docs/contracts/entities/course.md#coursefilerecord) holds file metadata, ownership, a relative path, audience and checksum, not file bytes. The [memory estimate](../../../docs/contracts/entities/persistence.md#память) separately treats autosave drafts as strings. Its 26/471 MB JSON and 32/519 MB heap figures are estimates, not measured DSH opens.
- Installed DSH `0.3.0-rc.4`, paths relative to its `node_modules/@deepseek-ai/`: `dsh-storage-domain/src/index.ts:103–142` loads all records into maps and validates at open; `src/index.ts:197–207` returns `invalid-record` on validation failure; `src/domain.ts:344–349` writes the backend before updating memory and emitting. `dsh-storage-domain/src/index.ts:217–234` waits for every configured backend, not only the backend of the domain being opened. This is why a missing plugin backend in the shared row would also block unrelated domains.
- Installed `dsh-app-boot/src/profile-context.ts:14–35` declares the launcher-owned `name`, `dir` and `home` and limits the service to profile launches; `dsh/src/profile-boot.ts:325–340` provides it before configured plugins mount. `dsh-app-boot/src/index.ts:1376` provides `dshHomePath`. These are source facts, not evidence that the final `!!js` composition selects two distinct roots on a running stand. The public profile service, not a workspace, supplies the identity for both paths.
- [Recorded storage trials](../../../docs/research/storage-and-lock.md) distinguish valid JSON with an invalid record shape from non-JSON medium corruption; the latter still prevents opening the entire domain. Two SQLite connections in one process showed stale state and silent overwrite. The historical Linux loader run isolated three storage services and left the foreign pair operational without the lock; it is not evidence for two real processes, a killed process, additional OSes, package lifecycle or the final profile paths. No new runtime tests were run in preparation.
- [COURSE-30 and COURSE-82](../../../docs/business-logic/course-structure.md#правила-содержание-и-версии) distinguish keeping actual history from keeping version numbers. Before this Task, the proposals allowed removing files of unreferenced versions, expiring small edits after 30 days, and removing files of declined source versions. The current [leftover table](../../../docs/contracts/entities/persistence.md#что-считается-остатком) and [draft retention table](../../../docs/contracts/entities/persistence.md#что-живёт-до-решения-ученика) distinguish interrupted writes from intentional work and published history.
- Before this Task, the downgrade proposal allowed deleting known data and promised later cleanup by a compatible plugin. An old plugin cannot infer complete ownership from the tables it sees. The current [deletion contract](../../../docs/contracts/entities/persistence.md#удаление-по-просьбе-в-более-новой-базе) and [damaged-course exception](../../../docs/contracts/entities/persistence.md#запись-поверх-нечитаемой) require complete inventory and known ownership. COURSE-103/104 retain proposal status in the [storage rules](../../../docs/business-logic/course-structure.md#правила-хранение).
- The [design package](../../design-remaining-2084/coding-agent-current/README.md) and [screen and component ownership](../screens.md#screen-groups) were checked: Task 02 has no panel group, component or snapshot to open. No missing screen or design-versus-PRD decision applies to this Task.

### Decided by Dot

All decisions below were recorded on 2026-12-24 at 19:31 UTC under [the workflow's decision policy](../../../WORKFLOW.md#decisions). Existing source-rule statuses remain unchanged. See [the storage ADR](../../../docs/adr/0001-course-storage-and-recovery.md) and the [glossary](../../../GLOSSARY.md#language).

1. **Question 59 — text placement.** Use the proposed [StoredText](../../../docs/contracts/entities/common.md#storedtext) threshold: up to 2,000 Unicode code points inclusive inline, above it an immutable UTF-8 course file. Markdown stays Markdown; datasets and test files stay files. This is not a new input limit and does not change the separate autosave draft contract. Short values avoid extra files; long values need not be held fully in domain memory. Measure the effect on real schemas, not from the estimate alone.
2. **Question 58 — published history.** Keep all approved plans, published compositions, step content, presentation revisions and check versions, including their required files, until explicit course deletion even if no attempt references them. This preserves history and the exact condition of earlier attempts. Measure memory and disk; bring actual material slowdown to the owner rather than imposing a new cap. Unpublished work and source snapshots are separate.
3. **Automatic cleanup.** Remove only proven remnants of interrupted changes and temporary files. Neither a timer nor refusal alone is a command to delete intentional drafts or source copies. Keep already approved rules unchanged; leave new exceptions to the Tasks that own those rules, with explicit agreement when they risk losing data. This separates invisible temporary remnants from work the learner may still need.
4. **No profile.** Without a reliable native `profileContext` do not open or create the database or course directory; return diagnosable storage unavailability. Do not invent a shared `default`, infer the profile from the workspace or create a fallback store. This preserves the agreed profile boundary. Test the final profile-aware paths under `DSH_HOME` on the isolated stand in the design step.
5. **Downgrade.** If the complete data set or ownership is unknown, do not start deleting, partially clean or promise later cleanup; require a compatible version. Keep COURSE-104's separately confirmed damaged-course exception only where ownership and the complete affected data are known. This avoids irreversible partial deletion. In the design step align the conflicting persistence section and add to the synthetic downgrade trial an assertion that deletion never begins.
6. **Unreadable attempts.** Follow COURSE-102: keep the unreadable record and its occupied number, omit it from points and the attempt limit, and identify it in history. Do not masquerade an unknown result as zero or success; other attempts remain usable.
7. **Interrupted confirmation.** For COURSE-88–COURSE-94 adopt the existing deciding-record order: write files and dependent records first, serialize a course's changes and check the basis in that queue. Before the deciding record, prior state remains authoritative and old consent is not replayed; after it, complete only technical recovery and return the same result on retry without asking again. The deciding record for submitted results is the submission itself, not the course record. This prevents a surprising state change on restart and keeps answers and marks independent.
8. **Native storage candidate, not runtime proof.** Proceed with the private `storage`/`storageDomain`/SQLite group and a lock before backend mount as proposed in the [storage conventions](../../../docs/contracts/conventions.md#как-направить-домен-на-sqlite): a contender must not open the database. Leave shared routing alone, use no JSON fallback; distinguish an unavailable SQLite route (`route-missing`) from failure to open the store (`not-open`, including lock contention). Start with the record-envelope proposal: domain version 1, shape and `v` validated in the plugin, no in-place bulk conversion, and automatic cleanup fenced by the store generation. These follow the observed platform constraints without claiming an untested lock or package lifecycle works. A failed trial that changes the boundary goes to the owner, not to an automatic workaround.

### Owner answers

- 2026-12-24 — The owner had already approved SQLite/files and the DSH-profile boundary; neither was reopened. At 19:31 UTC the owner clarified that recommended noncritical planning points are to be resolved independently and recorded under `Decided by Dot`, not as direct owner approvals. That clarification applies here, including the presented question 59. No direct answer approving all seven options is recorded; no preparation question is left waiting for the owner.

## Design evidence

### Native routing, profiles and the lock

Linux x64, DSH CLI/loader and native storage packages `0.3.0-rc.4`, Node `24.22.3`. The distribution did not include `dsh-storage-sqlite`; the fixture used the exact pinned package from the existing experiment lock, verified against its integrity value. The bundle was linked only into fresh synthetic homes and started real headless DSH processes without listeners, models or credentials. The first run failed on fixture domain names with hyphens; the corrected runs used names with underscores. Safe output: `.local/stand/task02-native/evidence.jsonl`.

Native `!!js` expressions and `ctx.profileContext.name` independently resolved the same fixture root, `DSH_HOME/task02-data/<profile>`; `state.sqlite` and the course files lived below it. The fixture held Linux `flock` on the open `state.lock` descriptor; the native loader did not activate its SQLite row before the injected lock service existed. The descriptor, not the presence of the file, conferred ownership.

| Trial and expected outcome | Observed |
| --- | --- |
| Add, restart, disable, re-enable and remove the fixture through native `pluginManager`; private routing and foreign defaults unchanged | `installBundle`, `setBundleEnabled` and `removeBundle` returned `applied`. The foreign SQLite default retained `unchanged-sqlite`, the explicit JSON route `unchanged-json`, through restarts, disabled/re-enabled/removed and contender. Both records were inspected on their actual media. `dsh_learn` was on the separate private SQLite backend; no shared-row edit or JSON fallback |
| Two profiles share one `DSH_HOME`, use independent databases and file roots; switching workspace keeps course data | Both independently wrote and read the same test key with different values, from different SQLite inodes and directories; the original profile kept its records and files after a workspace change |
| Second real process on the same profile should never open the private database | Native loader left the private backend/domain pending on the lock; fixture reported `not-open`. `strace -f` saw the contender open its lock and foreign SQLite, but no open of private SQLite or a sidecar; foreign reads worked |
| Crash of the owner and subsequent start must not require deleting the lock path | `SIGKILL` of the owned process ran no disposer, the lock-file inode stayed, and a fresh DSH got the lock and read the original record. Graceful close closed the domain before releasing the lock |
| Bare native boot without `profileContext` must not select a default | Real `dsh-app-boot.boot` had no profile service; the private domain/backend stayed pending, no course root was created, the fixture returned `dsh-learn/storage-unavailable` / `not-open` |
| Disable only the private SQLite row with the lock held and bundle still installed | The fixture reported `route-missing`; `strace` saw no private DB open and both foreign routes worked. The loader emitted no warning for this explicit disable, unlike the pending `inject` diagnostic for lock/no-profile; the plugin must report this reason using DSH diagnostics rather than relying on a loader warning |

Linux evidence does not establish a Windows or macOS lock implementation. No direct mutation of a conversation store was used to simulate chat deletion; real chat lifecycle remains for Tasks 05/13. The data-path separation and restart cases do not alone prove a packaged update. The probe's status adapter and lock are not shipped code.

### Record validation and downgrade

The probe used the native Hub, domain and SQLite packages `0.3.0-rc.4`, Node `24.22.3`, SQLite `3.54.1`, Linux x64; it did not use product RPC or a user profile. The native domain accepts valid JSON in the fixture, while strict fixture schemas validate `RecordEnvelope` and its data at the plugin boundary. Safe output: `.local/stand/task02-recovery/evidence-attempt-03.jsonl`. The first two successful runs used narrower fixtures; the third includes the retry handler and deletion cleanup.

| Trial and expected outcome | Observed |
| --- | --- |
| Open domain version 1 with one current and one older supported row, bad envelope/body and unknown record version; only the affected item fails | Valid and translated older values were readable; malformed envelope/body and newer value were classified individually. All five raw records were unchanged |
| Strict schema, incompatible domain version and a non-JSON stored row are distinct platform failures | `invalid-record`, `version-mismatch`, `malformed-medium`, respectively |
| Open a newer store with the old fixture definition; the future table is not exposed and no programmatic cleanup or deletion starts | Higher, unreadable and missing-on-existing-store generation cases all blocked startup/runtime cleanup and deletion before confirmation; zero mutator calls; SQL rows and file bytes unchanged. This proves the guard in the fixture, not in the future product |

### Interruption and files

For each deciding write, a separate process was killed before the write, from an `AFTER UPDATE` or `AFTER INSERT` trigger while the native SQLite statement was uncommitted, or just after native acknowledgement; a fourth run was not killed. Each restart reopened the same fixture store. The checkpoint inside SQLite was observed, not inferred from a timer. All 20 stores returned `integrity_check: ok`. This tests interruption by process death, not loss of power or the full product scheduler.

| Operation | Before the deciding record and at rollback inside it | After acknowledgement and recovery |
| --- | --- | --- |
| First module publication | No active composition; staged file survives; operation reads stopped, not Ready | File and references already exist; composition is active, and the fixture persisted technical completion of the operation from the deciding record |
| Plan change | Previous plan and pointers remain authoritative; the fixture reported `fresh-confirmation-required` and made zero writes | Fixture handler returned plan version 2 and change number 2 on both calls. Initial call wrote four records, retry zero; SQLite bytes unchanged on retry |
| Submission acceptance | Submission absent; staged answer intact, same submission ID can be retried | Answer file and accepted submission exist. Reopened fixture handler returned the same acceptance with zero writes and unchanged SQLite bytes |
| Submission result | Saved answer remains; pending submission has no charged attempt when result write rolls back | Answer and result are present and attempt number is `1`; no additional attempt appears on reopen |
| Course deletion | Course is still active; consent alone does not remove it | Course is `deleting`, hidden from live reads. Two further fixture kills during destructive cleanup demonstrated resume: absent children were skipped, remaining owned files and rows removed, course row removed last, then a repeat made no writes. Unrelated course and file unchanged |

Failure checks: writing a staged file through `/dev/full` gave real `ENOSPC` without filling a disk; neither the final filename nor metadata was published. A per-connection cap of 27 pages returned `ERR_SQLITE_ERROR` / SQLite code `13` (`SQLITE_FULL`) on the deciding write; in-memory and reopened state kept the old course, with the staged file intact. Missing content and a same-size payload with the wrong checksum both returned the fixture's read failure; the sibling step, metadata, marks and submissions were unchanged across two reopens. A later loss or corruption of an already-published file is a read error, not proof of an incomplete publication.

The [write-order tables](../../../docs/contracts/entities/persistence.md#порядок-записи) also cover profile and material preparation, diagnostics, export/import and environment operations. These rows were checked as design dependencies, not run as scenarios: state/data/settings changes use their own deciding record and post-write markers; source processing and indexing retain the separate paid-work recovery protocol; archive and environment side effects remain with their owning Tasks. No fresh constraint was added to those operations. For an old attempt the [recorded step version, presentation revision and check version](../../../docs/business-logic/course-structure.md#версии-шага) still resolve to their own retained content, not the current composition.

### Native open measurements

Linux `7.0.0-48` x86_64 QEMU, 8 vCPU, ext4, Node `24.22.3`, SQLite `3.54.1`, pinned DSH domain and backend `0.3.0-rc.4`, WAL. Before seeding: 16,763,109,376 B RAM, 14,504,099,840 B available, no swap, 150,446,800,896 B disk free; no cgroup caps visible, AS/RSS ulimits unlimited. The serial fixture had V8 old heap capped at 1,536 MiB, file size at 768,000,000 B, and bounded timeouts. These are probe safety bounds, not product limits.

Three fresh processes per database; OS filesystem cache was not cleared. Open includes backend construction, native `storageDomain.open` and JSON loading into its maps. Checks measure fixture envelope and selected record fields and invariants separately without cloning every value. Each run verified row count, byte count and SQLite `quick_check`. Peak RSS is for the process through validation, not retained heap, not a whole DSH boot. Safe output: `.local/stand/task02-measure/final/summary.jsonl`.

| Data set | JSON bytes / SQLite bytes / rows | Native opening, ms | Fixture validation, ms | Peak RSS, KiB |
| --- | --- | --- | --- | --- |
| Empty | 0 / 131,072 / 0 | 2.662 / 3.234 / 2.833 | 0.259 / 0.266 / 0.238 | 69,940 / 69,468 / 69,444 |
| One ordinary course | 26,100,311 / 30,621,696 / 15,264 | 261.443 / 266.771 / 267.188 | 35.001 / 34.313 / 37.657 | 195,208 / 195,064 / 195,364 |
| One worst-case course | 471,118,261 / 487,182,336 / 22,782 | 3,129.283 / 3,059.847 / 3,104.687 | 36.891 / 35.711 / 38.857 | 918,536 / 1,007,028 / 1,006,648 |
| Five ordinary courses | 130,501,095 / 152,666,112 / 76,316 | 1,201.117 / 1,209.325 / 1,169.331 | 114.014 / 104.443 / 102.869 | 506,480 / 507,640 / 504,644 |

All 12 final opens passed. An early empty seed exited 1 in report formatting after native close; corrected and rerun. Oversized calibration databases were excluded. The initial hypothesis about startup cost now has a measured decomposition: five ordinary courses took about 1.31 s at the measured stage even without controlled cold I/O; one worst case took about 3.14 s and peaked at almost 1 GiB RSS. The worst-case data was dominated by submissions and autosave drafts. This is worth reporting, but it does not measure end-to-end startup or establish a limit. Keep the agreed native design; Task 54 repeats with final runtime schemas (not yet implemented), and then either keeps native opening as measured or identifies where validation/copies can be reduced without changing retention. Any change to when courses become available needs an owner decision if actually required. The fixture did not materialize referenced course-file payloads.

### Acceptance and cleanup

1. **Design complete:** TD §8–8.2 names each owner without restating schemas. Question 59 was presented with alternatives and recorded as a Dot decision. All 104 COURSE rules map to implementing Tasks and retain their statuses.
2. **Native routing passed on Linux:** shared default and foreign routes/data survived the tested lifecycle. The missing-route control passed with a fixture/service diagnostic, not a loader warning. Packaged update and other OSes are not covered.
3. **Boundary and stored data partially verified:** same-home profiles, workspace change, restart, two native processes, killed-holder recovery, record isolation and downgrade protection passed. A real deleted chat, native packaged update and macOS/Windows remain unverified.
4. **Interruption walkthrough complete:** 20 native deciding-record checkpoints and two synthetic cleanup interruptions, actual zero-write retries and bounded write/read failures passed. This is not a product workflow or a power-loss test.
5. **Measurement partial against final schemas:** ordinary and worst volumes opened using native SQLite and representative fixture validation; final Task 54 schemas and end-to-end startup were unavailable. Results include several ordinary courses and no new cap.

All synthetic homes, runtime caches, databases, sidecars and generated course files were discarded; ignored fixture sources and safe reports remain. Native fixture processes exited; the selected disposable ports had no listeners. No fixture, package change, model, UI/product check or lasting stand is part of this document Task.

### Downstream verification

- [54](54-safe-storage.md): implement native integration, portable lock semantics and an explicit diagnostic for unavailable routing. Repeat uncontended/contended/crash cases on macOS and Windows, and validate the final runtime schemas, real packaged update and representative open/load. A missing generation in an existing database is not initialization of a fresh store.
- [60](60-write-and-recover.md): implement bounded writes and restart recovery on the actual records and verify platform rename/cleanup. Its earlier partial-deletion and automatic phase-2 cleanup sketch for unknown generations is superseded by the [storage contract](../../../docs/contracts/entities/persistence.md#удаление-по-просьбе-в-более-новой-базе). Keep published history and no timer/refusal-only removal of intentional work.
- [05](05-course-library.md), [08](08-text-step.md), [13](13-agent-course-tools.md) and [24](24-attempts-limits.md): test the real library, errors on missing/unreadable content, archived or removed conversation independence where the host supports it, the safe refusal of deletion when the affected inventory is unknown, and unreadable attempts without fabricated results. Task 13's earlier partial/future deletion promise is superseded by the same contract; COURSE-104 remains distinct.

## Comments

- 2026-12-24 — Claim: Session title `dsh-learn-roadmap-02 spec`, branch `task-dsh-learn-roadmap-02`, base `9974fba6a5c3442ee0a68e1955274b3a3f288ac4`.
- 2026-12-24 — Question 59 on the 2,000-sign threshold was awaiting the owner. At 19:31 UTC the owner clarified that Dot should decide recommended noncritical points and record the reasons, not treat the choices as direct owner approvals. Recorded all seven presented decisions in Preparation; the claim is unchanged.
- 2026-12-24 — Merged main base `78ba0afb97dec54e3092f1bc3d0af9a50d5c29e9`; preserved PR 79, the module-generation decision and current review rules. Updated TD §8–8.2 and storage contracts to match the eight Preparation decisions. [Evidence, verification limits and cleanup](#design-evidence): native Linux routing and contention passed, 20 deciding checkpoints plus two cleanup interruptions passed, and 12 native opens measured representative volumes. Packaged update, chat deletion, macOS/Windows and final runtime-schema timing are not claimed. A check rerun initially rejected a reference to a retired rule in this note; the reference was removed without changing that rule's retirement. Package and live product checks do not apply to a document-only update. Status remains `claimed`.
- 2026-12-24 — Document review: fresh `origin/main` base `78ba0afb97dec54e3092f1bc3d0af9a50d5c29e9` was already an ancestor of reviewed head `48d1d18060c39d1909691bbf4ab5507a709b6b21`. PR 79 section citations and the module-generation decision are preserved. No additional merge was needed. Review outcome: not ready for a pull request; status remains `claimed`.
  - **Standards — 0 critical, 1 major, 2 minor.** Major: [small correction retention](../../../docs/contracts/entities/persistence.md#что-живёт-до-решения-ученика) adds learner-initiated deletion of a small correction, but its draft has no `operationId` and existing preparation discard requires one; do not introduce a deletion behavior or restore the timer. Minor: the [ADR](../../../docs/adr/0001-course-storage-and-recovery.md) and [Decision 1](#decided-by-dot) use an ambiguous unit instead of the canonical Unicode code points; the ADR also calls Linux-tested composition unverified without distinguishing fixture from product. The [preparation facts](#facts-from-the-project) describe past proposals in present tense using links to updated sections. Minors are recorded, not corrected in this step.
  - **Spec — 0 critical, 2 major, 1 minor.** Major: [Task 60](60-write-and-recover.md) still directs cleanup and partial deletion with unknown generation, [Task 13](13-agent-course-tools.md) promises deferred deletion and gives a narrower refusal, and the handoff check found [Task 54](54-safe-storage.md) still permits writing a generation when it is missing, even without proving the store is fresh. This conflicts with [the generation fence and bounded exception](../../../docs/contracts/entities/persistence.md#storestaterecord); visible tables do not prove complete ownership. Major: [Task 19](19-plan-changes.md) still expires intentional small corrections after 30 days, against [Decision 3](#decided-by-dot). Minor: the ADR still describes the native group only as a candidate, as also found by Standards. No design edits in this step.
  - **Acceptance and evidence limits.** The five criteria were reviewed against the sources and the three retained evidence reports. TD §8.2 assigns sources of truth and all 104 COURSE rules map to Tasks without changing their status. Q59 was presented and decided by Dot as directed, not separately approved by the owner. Native Linux fixture: foreign SQLite and JSON survived install, disable, restart and removal; native profile identity matched loader paths; the second process did not open private SQLite; a killed holder released the lock. The route diagnostic is fixture evidence, not a loader warning; no profile is `not-open`. Unknown generation blocked fixture mutation; the known-inventory damaged-course exception is a design constraint, not a tested product operation. Twenty deciding-record cases and two cleanup interruptions covered retries, write failures and read failures. Native open was 261–267 ms / 3,060–3,129 ms / 1,169–1,209 ms for ordinary / worst / five ordinary courses, with peak process RSS about 191 / 984 / 496 MiB. These are representative fixture measurements, not final-schema validation, cold I/O or end-to-end startup. Packaged update, real chat deletion, macOS/Windows and power-loss recovery are unverified; see [downstream verification](#downstream-verification).
  - **Decided by Dot, unchanged.** (1) Inline short texts avoid extra files; immutable long files limit loaded text without an input cap. (2) Retain published versions and required files to preserve exact history. (3) Clean only proven remnants so abandoned writes are not confused with intentional work. (4) Refuse to open without native profile identity to avoid a shared fallback. (5) Fence unknown inventory and ownership to prevent irreversible partial deletion. (6) Preserve unreadable attempts and their numbers without fabricating a result or counting them. (7) Use the deciding record to separate fresh consent before commitment from recovery and idempotent retry after it. The separate native storage candidate keeps the shared routes intact and gates private SQLite on the lock; Linux evidence does not settle portability.
  - **Checks.** `pnpm run check` exited 0: type coverage 99.82% and 100%; Markdown 48 files, 0 issues; format and build passed; 131 tests and 26 offline stand tests passed. Changed local links/section anchors, semantic references, `git diff --check` and commitlint passed. Package, live product and lasting stand checks are not applicable; no new runtime probes were run in review.
  - **Next.** Dot aligns the contract and downstream instructions with the recorded decisions, then requests only a targeted correction check from these same reviewers. No pull request, merge, or status change in this step.
- 2026-12-24 — Bounded corrections from `d9c58fa` on base `78ba0afb97dec54e3092f1bc3d0af9a50d5c29e9`. Before editing, Tasks 13, 19, 54 and 60 were `needs-triage` on main and had no claim branches. Only conflicting documentation was corrected; no Task status changed.
  - **Decided by Dot, unchanged.** [Decision 3](#decided-by-dot) keeps intentional work and published history distinct from interrupted writes: the [retention contract](../../../docs/contracts/entities/persistence.md#что-живёт-до-решения-ученика) and [Task 19](19-plan-changes.md) keep small corrections until replacement or application, without expiry or a new operation to discard them. [Decision 5](#decided-by-dot) protects unknown data from irreversible partial deletion: [Task 54](54-safe-storage.md) initializes only a confirmed fresh store or raises a known lower generation; [Tasks 60](60-write-and-recover.md) and [13](13-agent-course-tools.md) fail closed on unknown generation, inventory or ownership before mutation or confirmation, including startup cleanup. There is no deferred deletion promise. COURSE-104 stays limited to a separately confirmed damaged course with known complete inventory and ownership. These corrections preserve data, adding no deletion path or data-loss risk.
  - **Same-reviewer targeted check against `d9c58fa`.** Standards closed 1 major and 2 minor; Spec closed 2 major and 1 minor. Both found no remaining blockers on the changed lines. [Decision 1](#decided-by-dot) and the [ADR](../../../docs/adr/0001-course-storage-and-recovery.md) now use 2,000 Unicode code points; the ADR distinguishes the observed Linux fixture from unverified product and platform behavior. Historical preparation facts are marked as such. No new full review or runtime probes.
  - **Checks.** `pnpm run check` exited 0: type coverage 99.82% and 100%; Markdown 48 files, 0 issues; format and build passed; 131 tests and 26 offline stand tests passed. Changed local links and section anchors resolve; no new line-number ranges or changes to PR 79 citations. `git diff --check` and commitlint for the full commit message and range from `origin/main` passed. Package, live product and lasting stand checks do not apply.
  - **Outcome.** The review is clean. Status remains `claimed`; Dot confirms before the pull request step. No pull request or merge in this step.
- 2026-12-24 — Resolution for [PR #81](https://github.com/swimmwatch/dsh-learn/pull/81), closing issue #12. Fresh main base `78ba0afb97dec54e3092f1bc3d0af9a50d5c29e9` was already integrated. At initial PR head `9821cc159e11732b472759c680a07788032fa21d`, `pnpm run check` exited 0 (131 tests, 26 offline stand tests, 0 Markdown issues); `git diff --check`, full messages and range commitlint passed. The [initial CI run](https://github.com/swimmwatch/dsh-learn/actions/runs/51658327130) passed Linux, macOS, Windows, package and commits. This resolution commit requires all five checks again on its exact head before merge.
  - **Review and decisions.** The same reviewers closed all 3 major and 3 minor findings, with no critical findings or remaining blockers. The seven [Decided by Dot](#decided-by-dot) decisions remain unchanged: threshold by Unicode code points; retain published history; clean only proven remnants; no default profile fallback; refuse mutation on unknown ownership; preserve unreadable attempts without counting them; recover and retry by the deciding record. They are not separate owner approvals.
  - **Verification boundary.** Markdown-only design, downstream contracts and tracker; local package, product and lasting stand checks do not apply. CI package is still required. Existing [Linux native fixtures and measurements](#design-evidence) do not verify final schemas, end-to-end startup, packaged update, chat deletion, power loss or native locks on macOS and Windows. No new runtime probes.
