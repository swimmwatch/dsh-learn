# 54: Store courses safely

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 02, 45, 61

**Issue:** #14

**Status:** resolved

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

A record that is written once is read back after a restart and an update of the plugin. One unreadable record closes only its own item, and the data and routes of other plugins stay as they were. The internal last-place workflow is the first consumer of the repository and native write-scope interfaces. The [adaptation register](../../dsh-learn-roadmap-54/map.md#adaptation-register) assigns each foundation mechanism its own tracked ticket, evidence or later owner; it adds no product operation.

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

- [ ] In a `DSH_HOME` with two profiles, foreign storage routes, a default backend other than JSON and stored data, the storage routes of other plugins and of the other profile are byte for byte the same before installation and after installation, update, switching off and removal of the plugin, and the foreign domains open and return their data each time. Where the store cannot start, the plugin stays installed, answers `route-missing`, and no JSON store appears. Capture packed dependency/MIT/native activation evidence plus partial-startup and reverse-disposal assertions ([tickets 01, 07, 11, 25](../../dsh-learn-roadmap-54/map.md#adaptation-register)).
- [ ] The records of a course are read back after a restart, an update of the package and a change of the workspace, and are invisible to a second profile of the same `DSH_HOME` (COURSE-03, COURSE-04, COURSE-37, COURSE-39–COURSE-42, COURSE-87).
- [ ] With one damaged and one newer record in the database the domain opens, only their items are refused with `record-damaged` and `record-newer`, the latter with the version that is needed, the other courses can be read and changed, and both records are unchanged on disk (COURSE-101, COURSE-103). Test typed fake ports and native adapters; assert no mutation on pre-dispatch cancellation, confirmed results after acknowledgement, intact separate preservation and no retry on unknown outcome. Assert correlated outcome logs without payloads or paths ([tickets 13–15 and 23](../../dsh-learn-roadmap-54/map.md#adaptation-register)).
- [ ] An older version of the plugin opens a database to which a newer one added a table: it does not lower `generation`, removes no record, and answers that nothing may be cleaned. The same fence applies when the record of the generation cannot be read or is missing in an existing store; no stamp is written in those cases. A table, a kind of record or a reason to keep that is added without a higher `generation` fails `pnpm run check`. That files survive too is proved by Task 60.
- [ ] A second DSH process on the same profile does not open the database file at all and answers `not-open`, while the first one keeps working; after the first was killed, the next start gets the lock on Linux, macOS and Windows. Record actual per-OS results through the existing CI and verify unchanged import and coverage gates ([tickets 02 and 26](../../dsh-learn-roadmap-54/map.md#adaptation-register)).

**Required documentation acceptance (verified):** The project agent guide tells later agents how to use each adopted or deferred mechanism in the [adaptation register](../../dsh-learn-roadmap-54/map.md#adaptation-register). [Ticket 29](../../dsh-learn-roadmap-54/issues/29-adapt-agent-guidance.md#acceptance-criteria) records the verified owner, trigger, pinned source range and disposition. This acceptance is documentation only; existing DSH behavior and workflow remain unchanged.

## Testing

- Service tests on a temporary SQLite file: every schema accepts a full record and refuses a missing, a foreign and an extra field; a step of a kind that is not opened; a translation from an older kind and a failed one; a row that is no JSON; a full disk; a failed rollback; a storage pair that starts after the limit; writing over an unreadable last place; an unreadable envelope with and without `courseId` in its key; text of 2,000 and 2,001 characters; a path with spaces and Cyrillic.
- On the disposable stand: installation over the foreign configuration above, restart, two profiles, two processes, unloading and loading. Compare the patch files of both profiles and of `DSH_HOME` byte for byte and the effective `storage-domain` row of each profile at every stage. Repeat it where the shared patch already overrides the row. In the second process on one profile all foreign domains open. No model is needed.

## Out of Scope

The files of a course, changes of several records, the recovery and the sample course belong to [Write a course and recover after a failure](60-write-and-recover.md); operations, the stream and the library to [Task 05](05-course-library.md), the file route to [Read a text step](08-text-step.md), the deletion of a course to [Give the agent tools to read and change courses](13-agent-course-tools.md), the search data in Qdrant to [Build the course knowledge base and search it](47-course-knowledge-base.md). Moving data of other domains, repairing a damaged database and rewriting all records at an update are not built.

## Preparation

### Facts from the project

- [PRD §8.3.1](../../dsh-learn/prd.md#831-локальное-хранение-курса-и-состояния), lines 281–289, [technical design §8.1](../../dsh-learn/technical-design.md#81-принято-sqlite-для-состояния-файлы-курса-на-диске), lines 379–387, and [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md), lines 3–7: native SQLite per profile, independent of chat, package and workspace.
- [Storage conventions](../../../docs/contracts/conventions.md#хранилище), lines 55–79: private `storage`, `storageDomain` and `storage.backend.sqlite`, nested `ctx.inject`, no shared edits or JSON fallback. DSH `0.3.0-rc.4`: `dsh-app-boot/src/profile-context.ts:14–35`, `dsh/src/profile-boot.ts:325–340` provide launcher identity before plugins; installed composition reference:13–18 defines `isolate` and post-injection `!!js` config.
- Installed `dsh-storage-domain/src/index.ts:103–142,197–207,217–234` loads/validates records and waits for all configured backends; `src/domain.ts:324–349` acknowledges before memory/event updates. SQLite is not bundled. The pinned [manifest](https://unpkg.com/@deepseek-ai/dsh-storage-sqlite@0.3.0-rc.4/package.json) says MIT; [backend](https://unpkg.com/@deepseek-ai/dsh-storage-sqlite@0.3.0-rc.4/src/index.ts), lines 44–47, 70–75, 102–124 and 167–182, opens at construction, before domain open. [Schema](https://unpkg.com/@deepseek-ai/dsh-storage-sqlite@0.3.0-rc.4/src/schema.ts), lines 35–73, preserves existing modes and creates owner-only paths.
- [Storage trial](../../../docs/research/storage-and-lock.md), lines 15–45: strict native schema or non-JSON can stop open; two writers can see stale data. [Task 02](02-course-storage-design.md#native-routing-profiles-and-the-lock), lines 190–215 and 233–246: Linux fixture verified isolation, contention and crash-release; no packaged update or macOS/Windows proof. Reduced-schema timing is not a startup target.
- [Catalogue](../../../docs/contracts/entities.md#записи-хранилища), lines 57–88; [course records](../../../docs/contracts/entities/course.md#courserecord), lines 169–215, 297–313, 355–386, 482–602; [change record](../../../docs/contracts/entities/changes.md#coursechangerecord), lines 190–224; [preserved value](../../../docs/contracts/entities/persistence.md#setasiderecord), lines 110–132. File metadata only; text/image step shapes per lines 134–143 of persistence.
- [Persistence](../../../docs/contracts/entities/persistence.md#оболочка-и-проверка-записей), lines 16–40, 70–87, 103–143, 376–411: strict plugin schema, in-memory translation, damaged/newer distinct from missing. Non-JSON prevents open ([SQLite unit](https://unpkg.com/@deepseek-ai/dsh-storage-sqlite@0.3.0-rc.4/src/unit.ts), lines 74–105). Preserve the entire old value before an allowed last-place replacement; never overwrite an unreadable course record. A course with any newer record is read-only.
- [Generation contract](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 42–68: stamp only confirmed fresh or known lower generation. Native table creation does not prove freshness. Unknown generation, layout or ownership prevents unsafe mutation; Task 60 consumes the cleanup eligibility.
- [Architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24 and 26–36; [Host entry](../../../packages/learn/src/host/index.ts), lines 8–23; [existing integration](../../../tests/integration/host-service.test.ts), lines 9–27; [typed errors](../../../packages/learn/src/host/types.ts), lines 53–67. Reuse these seams, Vitest/temporary SQLite and the [stand guide](../../../docs/TEST-STAND.md#initialization-installation-and-lifecycle), lines 34–41. [Native write limits](../../dsh-learn-roadmap-54/spec.md#native-evidence-and-decision) cover single statements and backend `unknown-state`.
- **Design: N/A.** [Design package](../../design-remaining-2084/coding-agent-current/README.md), lines 3–13, and [ownership map](../screens.md#screen-groups), lines 14–62 and 74–92: no Task 54 screen, state, component or snapshot.

### Decided by Dot

Under [workflow decisions](../../../WORKFLOW.md#decisions), lines 62–69, the following recommendations apply without changing their source status:

1. **Q58/Q59:** retain published versions through course deletion; inline texts through 2,000 Unicode code points, otherwise immutable UTF-8 reference, not an input limit. [Task 02](02-course-storage-design.md#decided-by-dot), lines 173–176; [questions](../../../docs/business-logic/owner-questions.md#вопрос-58), lines 289–304; [StoredText](../../../docs/contracts/entities/common.md#storedtext), lines 1021–1035.
2. **COURSE-09, 11, 12, 14, 43, 87, 88:** opaque non-reused UUIDs; no foreign match or guessed profile. Current pointers are authoritative, derived values are not stored. [Rules](../../../docs/business-logic/course-structure.md), lines 332–348, 395–401, 409–411.
3. **COURSE-101/103:** preserve raw unreadable values and compatible reads; deny unsafe writes, including all writes to a course with newer records. Before whole replacement preserve the original. Log table/key and condition, never record contents. COURSE-102/104 stay with their owners ([rules](../../../docs/business-logic/course-structure.md#правила-хранение), lines 404–407).
4. **Readiness:** retry the lock only on a call at least five seconds later, not polling. This is separate from the `Opening` wait. The Linux probe establishes semantics, not portable implementation; proof is required on all three systems.

### Owner answers

- 2026-12-25 UTC — The approved native storage and profile boundary stays in force. No new owner-only decision was needed. The existing Glossary and ADR 0001 cover the relevant terms and storage decisions; neither needs a change.
- 2026-12-25 08:26:57 UTC — The owner confirmed a [service-owned repository interface](../../dsh-learn-roadmap-54/spec.md#owner-decision-repository-and-service), native constructor wiring, a typed fake and a real adapter test. Storage maps outcomes; the service sees no infrastructure types. No generic repository, framework or new operation.
- 2026-12-25 08:29:43 UTC — The owner requested [transaction-scope adaptation](../../dsh-learn-roadmap-54/spec.md#owner-decision-transaction-manager-and-adoption). Verified native support covers one deciding write only; no second connection, cross-record rollback or change to Task 60.
- 2026-12-25 08:32:51 and 08:33:34 UTC — The owner required [separate tracked mechanisms](../../dsh-learn-roadmap-54/map.md#adaptation-register), pinned references and measurable acceptance. Deferred items retain their named owners.

## Comments

- 2026-12-25 UTC — Claimed on `task-dsh-learn-roadmap-54` from `88fe0db79fbf04bb8c7aef9af4c92f9a84783407` (`origin/main`).
- **Decided by Dot:** Directly verified Group 6 and the ready Group 7 ticket at `b9dcd354b0f310a6d85d88b7c8d8b7f9d3abf00e`. Progress at that checkpoint was 16 of 22 implementation tickets resolved. Approved Group 7 only.
- Step 5 implementation and targeted final-review corrections [42–45](../../dsh-learn-roadmap-54/map.md#execution-order) are complete. The original final reviewers rechecked and cleared their three blockers. Integration code `81c475a5302a0384223888e83a7d669d257d73fb` passed 500 regular and 31 offline tests, 345/345 branches, frozen install, package, diff and full message lint. The adaptation register retains the named owners of deferred work and the inapplicable infrastructure disposition. The native fixtures, built Host and archive checks are local evidence, not actual three-OS CI or installed-product acceptance. Those remain unverified; Task 54 stays claimed, with step 6 and PR prohibited until Dot verifies this checkpoint.
- **Decided by Dot:** Accepted step 6 on `05e660acca00074d3759cc2d547f27148d3f2988`, archive SHA-256 `dd73ff159f839f708ac11dc7460fbf45cd8801d8806c1f177ab4a383afe237cb`. Packed startup returned HTTP 401; 11 installed and six build/patch files matched exactly. Linux native checks passed 6/6: packed replacement without removal, reopen after restart and workspace change, profile isolation, missing private route without fallback, live disable/re-enable and removal. Both profile patches and the home patch matched their byte baselines; effective foreign SQLite default/explicit routes and seeded reads remained intact, including with a shared override.
- Linux contention evidence: the traced contender did not open the private database or its sidecars; an early call at 1,701 ms remained `not-open`, and the call at 5,224 ms acquired the store. Orderly release and forced termination with the retained lock inode both allowed reacquisition. These are fixture observations, not timing guarantees. In the live re-enable retest, the first readiness wait was about 0.20 ms after the manager acknowledged the operation; this is not physical open or validation time.
- Product first failures and repeats were retained: eight Loader entries initially collided; native regression proved the three ID collisions and the qualified IDs restored stock and foreign storage. Live re-enable originally reported failure before publishing the gate; Host now awaits the first lock attempt, and both same-process cycles passed. Two initial Playwright runs timed out at the Workspace menu; the test now covers the direct directory dialog and the `Add workspace…` branch. Final ordinary Playwright passed 2/2 on the exact product archive, including both themes and Task 45 unary/reconnect/resume/withdrawal. The rebuilt fixture matched the live-tested bytes; the first NodeNext import failure and passing repeat were retained. No page errors or accessibility violations. The disposable stand stopped and reset successfully; credential absence was checked by presence only. No model or lasting stand used.
- [PR #92](https://github.com/swimmwatch/dsh-learn/pull/92), base `88fe0db79fbf04bb8c7aef9af4c92f9a84783407`. Main was unchanged and package source and lockfile matched the tested product. Local frozen install, `check` (501 regular and 31 offline), package and diff passed. On PR head `afd17dc6089127818ff52635b9871e5a8f93473a`, [CI](https://github.com/swimmwatch/dsh-learn/actions/runs/51872735761) passed Linux, macOS, Windows, package and commits. This CI evidence is separate from the Linux-only live stand. Recheck all five on the resolution commit before merging. Two nonblocking review findings and their dispositions remain in [45](../../dsh-learn-roadmap-54/issues/45-type-native-write-outcomes.md#comments).

## Adaptation coverage

The [implementation plan](../../dsh-learn-roadmap-54/map.md#adaptation-register) links each numbered ticket to pinned source sections. Before closing this Task, record the actual check and acceptance evidence for the current/native rows. Deferred rows keep their named owners and are not Task 54 release gates; the disposition of the not-applicable row is the result.

| Mechanism | Ticket | Required evidence or owner |
| --- | --- | --- |
| Native package and configuration | 01 | Pin + MIT; lock-gated archive. |
| Single-process access | 02 | Contention/crash release on three systems. |
| Startup checks and readiness | 07 | Fail closed; distinct wait and retry. |
| Typed storage outcomes | 08 | Missing, damaged, newer, unavailable. |
| Native write failures and ordered preservation | 10 | Disk-full, unknown, separate preservation. |
| Record validation | 12, 03–06 | Strict schemas in existing node project. |
| Repository/service | 13 | Typed fake and real adapter. |
| Transaction scope | 14 | Cancel before dispatch; no blind retry. |
| Correlation and safe diagnostics | 15 | Opaque correlation; no payload. |
| Composition and injection | 11 | Both ports in built Host; packed lifecycle. |
| Post-commit feature events | 16 | Task 05 and feature writers. |
| Transport adapters | 17 | Tasks 05/12 and later operation owners. |
| Request forms and DTOs | 18 | Tasks 05/12 and later operation owners. |
| Filtering and listing | 19 | Task 05. |
| Shared predicates | 20 | First owner and demonstrated reuse. |
| Publication and restart recovery | 21 | Task 60. |
| Worker context | 22 | Tasks 17 and 60. |
| Test traceability | 23 | Link fake, SQLite and composition outcomes. |
| Unsupported infrastructure | 24 | Not applicable; final scope review. |
| Resource lifecycle | 25 | Partial startup and reverse release. |
| Import and CI gates | 26 | Discovery, full check, package, actual OS runs. |
