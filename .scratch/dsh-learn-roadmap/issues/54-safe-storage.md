# 54: Store courses safely

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 02, 45, 61

**Issue:** #14

**Status:** claimed

**Sources:** [PRD](../../dsh-learn/prd.md) §8.3.1; [technical design](../../dsh-learn/technical-design.md) §8.1; [course structure](../../../docs/business-logic/course-structure.md#правила-хранение): COURSE-37, COURSE-39–COURSE-43, COURSE-87, COURSE-88, COURSE-101–COURSE-104; [storage](../../../docs/contracts/conventions.md#хранилище) and [the way to SQLite](../../../docs/contracts/conventions.md#как-направить-домен-на-sqlite); [records](../../../docs/contracts/entities.md#записи-хранилища); [persistence](../../../docs/contracts/entities/persistence.md), [generation](../../../docs/contracts/entities/persistence.md#storestaterecord), [one process](../../../docs/contracts/entities/persistence.md#один-процесс-на-базу); errors [`content-unavailable`, `storage-unavailable`, `write-failed`](../../../docs/contracts/conventions.md#подробности-ошибок); [trial of the storage](../../../docs/research/storage-and-lock.md)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:** PRD §8.3.1; TD §8.1; rules COURSE

**Tickets:** about 4.

## Context

[Task 45](45-package-rpc-storage.md) gives the plugin its package layout and typed RPC, but it stores nothing. The storage of DSH `0.3.0-rc.4` sets three traps:

- a Cordis patch replaces the whole `config` of the shared row `storage-domain`, and that row starts only when every backend it names is there. A shipped route could erase the routes of an existing installation, and one left behind would close all its domains;
- a domain checks every record with its schema when it opens, and one record that does not fit closes the whole domain. This was seen by running the packages of `0.3.0-rc.4`;
- every process keeps all records in memory and does not notice the writes of another one. Two DSH processes may open one profile, and the backend does not lock the file.

## Goal

A record that is written once is read back after a restart and an update of the plugin. One unreadable record closes only its own item, and the data and routes of other plugins stay as they were.

## Scope

- **Own store.** Lead the domain `dsh_learn` to `@deepseek-ai/dsh-storage-sqlite` `0.3.0-rc.4`, which is shipped with the plugin, in the [way](../../../docs/contracts/conventions.md#как-направить-домен-на-sqlite) that [Task 02](02-course-storage-design.md) chose. The only candidate is an own pair of storage and domain in a group of the plugin's patch; `isolate` closes `storage`, `storageDomain` and `storage.backend.sqlite`. No row of others is touched.
- **Foreign storage stays.** The storage routes, the default backend and the data of other plugins and of every other profile of the same `DSH_HOME` stay through installation, update, switching off and removal.
- **Start without a store.** The service waits for `storageDomain` in a nested `ctx.inject`, not in its own `inject`, so that a call gets an error of the product and not `gateway/service-unavailable`. The specification sets how long "Opening" may last before `route-missing` is answered.
- **One process per database.** A lock lies beside the database, in the form that Task 02 tried. It is taken before the SQLite backend starts, because the backend opens the file as soon as its row is mounted: a small service of the plugin takes the lock and is provided only while it holds it, and the row of the backend names this service in `inject`. A process that does not get the lock opens nothing. The state of the lock (held here, held by another process, failed) can be asked separately and does not depend on that service: `dshLearn` takes the reason `not-open` from it, and a new try goes through it.
- **Generation of the store.** A plugin does not see the tables that a newer version added, and would take the files named only there for leftovers. Follow the [generation contract](../../../docs/contracts/entities/persistence.md#storestaterecord): initialize the stamp only when creation of a fresh store is confirmed, or raise a known lower stamp. This Task reports whether cleanup is allowed; it removes nothing itself. [Task 60](60-write-and-recover.md) builds the cleaning and asks first.
- **Records.** The envelope, the strict check by the plugin, the reading of older kinds, and the behaviour of records that cannot be read.
- **Tables** for reading a course. Files, a change of several records and the recovery at the start follow in Task 60; here a write is one record.
- The SQLite backend is MIT; record it with the other licences.
- Open questions, with the recommendation that applies until the answer: the border between files and records for texts ([question 59](../../../docs/business-logic/owner-questions.md#вопрос-59), up to 2,000 characters in the record, longer in a file), and keeping every version until the deletion ([question 58](../../../docs/business-logic/owner-questions.md#вопрос-58), yes).

## Business logic

**Actors.** The server of the plugin is the only writer. The agent, the panel and the learner cause a write in later Tasks. The owner of DSH installs, updates and removes the plugin.

This Task owns no rule group. It builds the mechanism for these rules of the group COURSE, which Task 02 owns:

| Rules | What this Task does |
| --- | --- |
| COURSE-03, COURSE-04, COURSE-87 | Puts the name of the DSH profile into the path of the database; two profiles of one `DSH_HOME` do not see each other |
| COURSE-09, COURSE-11, COURSE-12, COURSE-14 | Issues random UUIDs that say nothing about the title and are not used again; an entity of another course is not found |
| COURSE-37, COURSE-39 | Keeps state in SQLite through the storage of DSH, never only in the browser or a chat |
| COURSE-40, COURSE-42 | Has one source of truth for each kind of data; a cache is never the only copy |
| COURSE-41 | Keeps all data outside the package and the workspace; an update of the plugin removes nothing |
| COURSE-43, COURSE-88 | Keeps what is in force in the course record; the schemas have no field for a derived value |
| COURSE-101 | Closes only the item of an unreadable record, names it, and neither corrects nor deletes it |
| COURSE-103 | Refuses every write into a course that holds a record of a newer kind, and keeps it readable |

Proposals among them, not confirmed by the owner: COURSE-09, COURSE-11, COURSE-12, COURSE-14, COURSE-43, COURSE-87, COURSE-88, COURSE-101, COURSE-103.

Built elsewhere: files and changes (COURSE-38, COURSE-44–COURSE-46, COURSE-86, COURSE-89–COURSE-94) by Task 60, «Курс не читается» in the library by [Task 05](05-course-library.md), the unreadable attempt (COURSE-102) by Task 21 and [Task 24](24-attempts-limits.md), the deletion of a damaged course (COURSE-104) by [Task 13](13-agent-course-tools.md).

**States of the store.**

| State | Event | New state |
| --- | --- | --- |
| Opening | Lock taken, domain open, all records checked; own generation written only for a confirmed fresh store or a known lower stamp. Task 60 adds the applicable steps 1–5 of the start here | Ready for compatible reads; writes require the generation fence to permit them |
| Opening | The pair of storage did not start or the domain does not lead to SQLite | Unavailable, `route-missing`. No second store in JSON appears |
| Opening | Another process holds the lock, the database is unreadable, a row is no JSON (`malformed-medium`), or the version of the domain is foreign | Unavailable, `not-open`; the diagnostic names the reason, for a row also table and key. The database is not changed and no new one is made |
| Ready | A write fails | Ready with the former values; the caller gets `write-failed` |
| Unavailable, `route-missing` | The pair of storage starts after the limit | Opening |
| Unavailable, `not-open` because of the lock | A call at least 5 seconds after the last attempt (proposal) | Opening, if the lock is free now; otherwise unchanged |
| Ready | A rollback fails (`unknown-state` of the backend) | Unavailable, `read-failed`, until the plugin is loaded again; nothing is retried blindly |
| Any | The plugin is unloaded | Closed: running writes end first, then the domain and at last the lock are released |

A call during "Opening" waits for its end or for the limit above. The tab and the other plugins of DSH work in every state.

**Edge cases.** A killed process leaves its lock. An unreadable record is neither missing nor a leftover. A damaged step can still be replaced: the new content gets its own key and number, and the damaged record stays.

**An older plugin on newer data.** A higher, unreadable or missing `generation` in an existing store leaves its generation unknown; a table the plugin does not know may name any file or record. Do not write a stamp or mutate affected data when generation, layout or ownership is unknown. Compatible reads remain available under COURSE-103. Task 60 obeys this fence before recovery or confirmation; it does not partially delete or promise later cleanup.

**Without a profile.** DSH runs without one: Task 02 decides the path, and the plugin does not guess it.

**Different from Stepik.** Nothing: the learner sees no change.

## Data

Every record of every table lies in one [envelope](../../../docs/contracts/entities/persistence.md#recordenvelope):

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| Domain `dsh_learn` | version 1, `compatibleVersions` empty; its schema accepts any JSON value | Stored in one SQLite database inside `DSH_HOME` with the profile name in the path, with `-wal` and `-shm` beside it while it is open; mode `0600` on Linux and macOS |
| [RecordEnvelope](../../../docs/contracts/entities/persistence.md#recordenvelope) | `v`: kind of the record in this table, from 1; `owner`: empty, `courseId` or `courseId/stepId`; `data` | Stored |
| `courses`, `plan_versions`, `compositions`, `step_contents`, `course_files`, `course_changes`, `last_places` | [types and keys](../../../docs/contracts/entities.md#записи-хранилища); parts of a key are joined with `/` | Stored; strict schemas follow the types field by field. `step_contents` accepts here only `kind: 'text'` with the blocks of text and image, `video: null` and `exercise: null` |
| [`set_aside_records`](../../../docs/contracts/entities/persistence.md#setasiderecord) | `table`, `key`, `raw`, `problem`, `at` | Stored: the former value under which a person wrote a new one |
| [`store_state`](../../../docs/contracts/entities/persistence.md#storestaterecord), key `profile` | `generation`: integer from 1, raised by every version of the plugin that adds a table or a kind of record, keeps files in a new place, or keeps something that the former version would remove as a leftover; `pluginVersion`: the version of DSH Learn that wrote the number, changed together with it; `updatedAt` | Stored; where the generation contract permits, written before any other write, never lowered. The form of this record never changes, or an older plugin could not read it. A damaged or missing stamp in an existing store is not repaired by assuming the store is fresh: cleaning stays off, and the diagnostics of DSH say so |
| [RecordProblem](../../../docs/contracts/entities/persistence.md#recordproblem) | `damaged` or `newer-version` | Derived when the domain opens |
| State of the store | — | In memory |
| [StoredText](../../../docs/contracts/entities/common.md#storedtext) | `inline` up to 2,000 characters, otherwise `file` with `length`, `checksum`, `excerpt` | Stored. Here only the form and the length are checked; Task 60 writes and reads the file |

- Every other table is added by the Task that first writes or reads it, with its schema, its `owner` and its line of the recovery of Task 60: `diagnostics` by Task 05, which shows «Ждёт диагностики», the tables of materials by [Task 08](08-text-step.md). SQLite creates a missing table when the domain opens; the version of the domain stays 1, `generation` grows.
- A list in the code holds for each generation the tables with their `v`, the places of files and the reasons to keep a leftover; former lines are not edited. A test compares it with the schemas and the rules of cleaning, and fails when one of them changed and `generation` did not grow. The Task that makes such a change names the new generation in its Data.
- When the envelope itself cannot be read, the record is `damaged` and its owner comes from the key. A key without `courseId` gives no owner: such a record is named among the unreadable records of the profile, and the answer to "may anything be cleaned?" is no for every course.
- Any change of a form, even a new optional field, raises `v` of its table and adds a translation from the former kind. It runs in memory; on disk a record changes only with its next ordinary write.
- The Task that opens a kind of step or block for writing adds its schema, raises `v` of `step_contents` and gives a translation that changes nothing.
- Removing the plugin does not delete the data.

## Contract

This Task owns no operation. It delivers a service inside the server on which every operation stands; the names of its functions are free.

| Part | What it guarantees |
| --- | --- |
| Reading | One record, or all records of a course, from memory; filters and pages are made there. The result is a record, "missing" or "unreadable" with its problem; the last two are never mixed up |
| Check | Envelope, `v`, strict schema and the [conditions](../../../docs/contracts/entities/persistence.md#инварианты) of one record, once when the domain opens and before every write. Nothing is converted silently |
| Writing | One record, confirmed only after SQLite has it; no write when generation, layout or ownership of affected data is unknown |
| Cleaning allowed | "No" for every course with an unknown store generation or an unreadable record with no known owner; "no" for automatic cleanup of a course with an unreadable record, subject to the [startup contract](../../../docs/contracts/entities/persistence.md#старт-с-нечитаемой-записью) when generation, layout and ownership are known. Learner-requested deletion does not bypass that fence; COURSE-104 allows only a separately confirmed damaged course with known inventory and ownership |
| Writing over an unreadable record | Within the same write fence, only where a person gives the whole value, and first the old value goes into `set_aside_records`; course records are never overwritten. In a course with a newer record nothing is written |
| Start | Opens, checks all records and writes the own `generation` only where the generation contract permits. Task 60 runs the applicable [startup steps](../../../docs/contracts/entities/persistence.md#порядок-при-старте); cleanup steps are not run with an unknown generation |

**Errors for the callers,** with the codes of Task 45:

- `dsh-learn/storage-unavailable`: `route-missing`, `not-open` or `read-failed`. A reading operation shows an error with a retry, never an empty list.
- `dsh-learn/write-failed`: `disk-full` or `backend-error`. The former state is in force; after a changing operation the caller first reads the state.
- `dsh-learn/content-unavailable` with `entity` and `id`: `record-damaged` or `record-newer` for a record. With `record-newer` the `message` names `pluginVersion`, so that the agent can say which version is needed; when the record of the generation cannot be read, it asks for the newest one. [What each unreadable record closes](../../../docs/contracts/entities/persistence.md#что-видно-если-запись-не-читается).

The diagnostics of DSH get table, key and the violated condition, never the content of a record.

## Dependencies

- Blocking: [Decide how course content and learning state are stored](02-course-storage-design.md) supplies the domain, the owner of each record, the record envelope and the way the domain is led to SQLite.
- Blocking: [Build the package and the typed RPC foundation](45-package-rpc-storage.md) supplies the package that ships the storage backend, the server service and the error codes.
- Blocking: [Decide the code structure](61-code-structure.md) supplies the folders and layers of the store and its storage modules, the import boundaries and the rules for code.
- Followed by [Write a course and recover after a failure](60-write-and-recover.md): the files of a course, the queue and the record of a change, the recovery at the start and the sample course of the stand.

## Acceptance Criteria

- [ ] In a `DSH_HOME` with two profiles, foreign storage routes, a default backend other than JSON and stored data, the storage routes of other plugins and of the other profile are byte for byte the same before installation and after installation, update, switching off and removal of the plugin, and the foreign domains open and return their data each time. Where the store cannot start, the plugin stays installed, answers `route-missing`, and no JSON store appears.
- [ ] The records of a course are read back after a restart, an update of the package and a change of the workspace, and are invisible to a second profile of the same `DSH_HOME` (COURSE-03, COURSE-04, COURSE-37, COURSE-39–COURSE-42, COURSE-87).
- [ ] With one damaged and one newer record in the database the domain opens, only their items are refused with `record-damaged` and `record-newer`, the latter with the version that is needed, the other courses can be read and changed, and both records are unchanged on disk (COURSE-101, COURSE-103). Test the internal last-place service with typed fake repository and transaction manager ports and no database, and test the concrete adapters against the native store. The manager confirms only the deciding record, refuses unsafe or cancelled work before dispatch, and does not undo a confirmed preservation write or retry an unknown outcome.
- [ ] An older version of the plugin opens a database to which a newer one added a table: it does not lower `generation`, removes no record, and answers that nothing may be cleaned. The same fence applies when the record of the generation cannot be read or is missing in an existing store; no stamp is written in those cases. A table, a kind of record or a reason to keep that is added without a higher `generation` fails `pnpm run check`. That files survive too is proved by Task 60.
- [ ] A second DSH process on the same profile does not open the database file at all and answers `not-open`, while the first one keeps working; after the first was killed, the next start gets the lock on Linux, macOS and Windows.

## Testing

- Service tests on a temporary SQLite file: every schema accepts a full record and refuses a missing, a foreign and an extra field; a step of a kind that is not opened; a translation from an older kind and a failed one; a row that is no JSON; a full disk; a failed rollback; a storage pair that starts after the limit; writing over an unreadable last place; an unreadable envelope with and without `courseId` in its key; text of 2,000 and 2,001 characters; a path with spaces and Cyrillic.
- On the disposable stand: installation over the foreign configuration above, restart, two profiles, two processes, unloading and loading. Compare the patch files of both profiles and of `DSH_HOME` byte for byte and the effective `storage-domain` row of each profile at every stage. Repeat it where the shared patch already overrides the row. In the second process on one profile all foreign domains open. No model is needed.

## Out of Scope

The files of a course, changes of several records, the recovery and the sample course belong to [Write a course and recover after a failure](60-write-and-recover.md); operations, the stream and the library to [Task 05](05-course-library.md), the file route to [Read a text step](08-text-step.md), the deletion of a course to [Give the agent tools to read and change courses](13-agent-course-tools.md), the search data in Qdrant to [Build the course knowledge base and search it](47-course-knowledge-base.md). Moving data of other domains, repairing a damaged database and rewriting all records at an update are not built.

## Preparation

### Facts from the project

- [PRD §8.3.1](../../dsh-learn/prd.md#831-локальное-хранение-курса-и-состояния), lines 281–289, and [technical design §8.1](../../dsh-learn/technical-design.md#81-принято-sqlite-для-состояния-файлы-курса-на-диске), lines 379–387, require native SQLite for state and files on disk, outside the installed package and the workspace. Courses belong to the DSH profile, not to the current chat or workspace. [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md), lines 3–7, already records the storage split, profile isolation, and the decision against shared routing.
- [Storage conventions](../../../docs/contracts/conventions.md#хранилище), lines 55–79, require a private group isolating `storage`, `storageDomain` and `storage.backend.sqlite`. The product service stays mounted and waits for its own domain in a nested `ctx.inject`. Missing SQLite route is `route-missing`; unreliable profile identity, denied lock and failed opens are `not-open`. No JSON fallback or shared row edits. Installed DSH `0.3.0-rc.4`, paths relative to `node_modules/@deepseek-ai/`: `dsh-app-boot/src/profile-context.ts:14–35` declares launcher-owned name and home and limits the service to profile launches; `dsh/src/profile-boot.ts:325–340` provides it before configured plugins mount. The installed composition reference, lines 13–18, documents `inject`, `isolate` and evaluation of `!!js` config after injection.
- In installed `dsh-storage-domain/src/index.ts:103–142,197–207,217–234`, the facility waits for all configured backends, loads records into memory on open and rejects a bad native schema match. `src/domain.ts:324–349` reads those maps and awaits the backend before changing memory or emitting. SQLite is not bundled in the installed distribution or yet a dependency of the Learn package. The exact [SQLite package manifest](https://unpkg.com/@deepseek-ai/dsh-storage-sqlite@0.3.0-rc.4/package.json) declares MIT. Its [backend source](https://unpkg.com/@deepseek-ai/dsh-storage-sqlite@0.3.0-rc.4/src/index.ts), lines 44–47, 70–75, 102–124 and 167–182, defaults to WAL, starts opening at construction, creates declared tables and provides `storage.backend.sqlite`. Its [schema source](https://unpkg.com/@deepseek-ai/dsh-storage-sqlite@0.3.0-rc.4/src/schema.ts), lines 35–73, creates missing directories and the database with owner-only POSIX modes, without changing existing modes. The lock must gate backend mounting; no application open in a contender is not enough if its backend already has the file open.
- The [storage trial](../../../docs/research/storage-and-lock.md), lines 15–45, showed whole-domain refusal on invalid native schemas or non-JSON rows and stale data with two writers. [Task 02 native evidence](02-course-storage-design.md#native-routing-profiles-and-the-lock), lines 190–215, then verified separate profiles, untouched foreign stores, two real Linux processes, crash release despite a remaining lock file, and distinct unavailable-store cases. This was a fixture, not a packaged update or a macOS/Windows lock test. The [opening measurements](02-course-storage-design.md#native-open-measurements), lines 233–246, used reduced schemas; they do not justify a new product limit or prove end-to-end startup.
- [Record catalogue](../../../docs/contracts/entities.md#записи-хранилища), lines 57–88, gives the keys. Use the named [course records](../../../docs/contracts/entities/course.md#courserecord), lines 169–215, 297–313, 355–386 and 482–602, and [change record](../../../docs/contracts/entities/changes.md#coursechangerecord), lines 190–224. Task 54 defines seven course-reading tables plus `store_state` and `set_aside_records`; the latter includes `setAsideId` per [contract](../../../docs/contracts/entities/persistence.md#setasiderecord), lines 110–132. File metadata and references are in scope, file I/O is not. `step_contents` accepts text and image blocks only, with `video` and `exercise` null ([persistence](../../../docs/contracts/entities/persistence.md#новый-вид-записи), lines 134–143).
- [Persistence](../../../docs/contracts/entities/persistence.md#оболочка-и-проверка-записей), lines 16–40, 70–87, 103–143 and 376–411, separates the domain's permissive JSON schema from strict validation of envelopes, keys, individual records and their invariants at open and before write. Older record kinds translate in memory; a failed translation is damaged, and a higher `v` is newer. Neither is missing, neither is rewritten at open, and an unreadable record holds its key. A non-JSON row instead stops open (`malformed-medium`; [SQLite unit source](https://unpkg.com/@deepseek-ai/dsh-storage-sqlite@0.3.0-rc.4/src/unit.ts), lines 74–105). The supported replacement of an unreadable last place saves the entire previous envelope to `set_aside_records` before writing the new whole value; it is not an atomic multi-record change. A course record is never overwritten this way; a course with any newer record is read-only.
- [Generation contract](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 42–68: `store_state/profile` is an independent stamp, not the domain version or a record `v`. Write the stamp first only for confirmed fresh storage or a known lower generation. A missing stamp in an existing database, an unreadable stamp or a higher generation is not permission to restamp or clean. Check known ownership and affected layout before mutation; keep compatible reads. Native creation of declared SQL tables on open is not evidence that the store is fresh. The generation regression protects the recorded table/version and retention inventory. Task 60 consumes the fence for recovery and file work; Task 54 deletes nothing.
- [Architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24 and 26–36, places composition in the Host entry, lock/open/envelope/generation in common Host storage, and table schemas and access in their feature owners. The current [Host entry](../../../packages/learn/src/host/index.ts), lines 8–23, and [built-Host integration test](../../../tests/integration/host-service.test.ts), lines 9–27, register and dispose one `dshLearn` without storage. The existing [typed errors](../../../packages/learn/src/host/types.ts), lines 53–67, already match the [contracts](../../../docs/contracts/conventions.md#подробности-ошибок), lines 267–278. Use the existing Host composition test, temporary SQLite service tests, tooling and the isolated native stand ([stand guide](../../../docs/TEST-STAND.md#initialization-installation-and-lifecycle), lines 34–41). No new endpoint, browser driver or model is required. The SQLite unit reports `unknown-state` after a failed explicit rollback, but ordinary writes on a current unit use a single statement ([unit source](https://unpkg.com/@deepseek-ai/dsh-storage-sqlite@0.3.0-rc.4/src/unit.ts), lines 146–175); exercise the state transition without adding a product transaction.
- **Design: N/A.** This Task has no panel screen (header, line 13). The [design package](../../design-remaining-2084/coding-agent-current/README.md), lines 3–13, and [screen and component ownership](../screens.md#screen-groups), lines 14–62 and 74–92, name no group or component for Task 54. No snapshot or `DESIGN.md` component applies. Unreadable-course and other visible states stay with their owning Tasks.

### Decided by Dot

Under [workflow decisions](../../../WORKFLOW.md#decisions), lines 62–69, the following recommendations apply without changing their source status:

1. **Q58 and Q59: retain published history; use the documented text threshold.** Carry forward [Task 02's decisions](02-course-storage-design.md#decided-by-dot), lines 173–176, and [owner questions](../../../docs/business-logic/owner-questions.md#вопрос-58), lines 289–304. Retain all published versions until explicit course deletion so past attempts keep their conditions. Validate [`StoredText`](../../../docs/contracts/entities/common.md#storedtext), lines 1021–1035: up to 2,000 Unicode code points inclusive inline, longer text by immutable UTF-8 file reference, not a limit on entered text. Task 54 validates the record, not the actual file.
2. **Identity and authority: COURSE-09, 11, 12, 14, 43, 87 and 88.** Apply [course rules](../../../docs/business-logic/course-structure.md), lines 332–348, 395–401 and 409–411: opaque random UUIDs, never reassigned; no cross-course match; one profile per store, no guessed default profile; current pointers in the course record, not duplicated derived values. This preserves ownership and a single source of truth.
3. **Unreadable state: COURSE-101 and 103.** Keep raw unreadable values in place and preserve compatible reads; refuse unsafe writes, including every write to a course with a newer record. Preserve the previous value before the documented whole-value replacement. Report documented table and record-key metadata and the violated condition in native storage diagnostics, not raw records, caught error payloads, credentials or paths. These rules distinguish missing data from unreadable data without discarding learner work. COURSE-102 and the separately confirmed COURSE-104 deletion stay in their owning Tasks ([course rules](../../../docs/business-logic/course-structure.md#правила-хранение), lines 404–407).
4. **Lock retry and readiness.** Apply the proposed five-second minimum between lock attempts, triggered by a later call, not by polling (Task, lines 66–79). This allows start after the holder exits without opening SQLite without the lock. Preserve the required behavior on Linux, macOS and Windows; the Linux `flock` probe is evidence of semantics, not a choice of portable implementation. The specification sets the separate `Opening` wait; the five seconds are not that timeout or a startup-performance cap.

### Owner answers

- 2026-12-25 UTC — The approved native storage and profile boundary stays in force. No new owner-only decision was needed. The existing Glossary and ADR 0001 cover the relevant terms and storage decisions; neither needs a change.
- 2026-12-25 08:26:57 UTC — The owner confirmed the repository/service dependency direction for Task 54. An actual feature service defines the narrow TypeScript repository interface it consumes and receives it through the constructor; the feature's storage adapter implements it, importing the interface by type only. Native Host composition supplies the concrete adapter. Services and pure models do not import concrete storage, DSH storage handles, SQLite or Cordis. Common storage owns lifecycle, locking and the generation/ownership fence; feature storage maps records and typed outcomes. Prove the seam with a small typed fake and with the native store. This applies the existing [architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), not a new framework, generic repository or product operation.
- 2026-12-25 08:29:43 UTC — The owner requested a transaction-manager adaptation with typed operation scope, confirmed completion, cancellation, lifecycle and test seams. [The specification](../../dsh-learn-roadmap-54/spec.md#owner-decision-transaction-manager-and-adoption) records the verified native API limit and the mapping of mechanisms. The Task 54 adapter can manage one deciding record through native acknowledgement only; no application `BEGIN`, savepoints, cross-record rollback or second connection. The previously approved separate preservation write and Task 60 ownership remain unchanged.

## Comments

- 2026-12-25 UTC — Claimed on `task-dsh-learn-roadmap-54` from `88fe0db79fbf04bb8c7aef9af4c92f9a84783407` (`origin/main`).
