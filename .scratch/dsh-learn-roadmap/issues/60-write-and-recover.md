# 60: Write a course and recover after a failure

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 54

**Issue:** #15

**Status:** resolved

**Sources:** [PRD §8.3.1](../../dsh-learn/prd.md#831-локальное-хранение-курса-и-состояния); [technical design §8.1](../../dsh-learn/technical-design.md#81-принято-sqlite-для-состояния-файлы-курса-на-диске) and [§8.2](../../dsh-learn/technical-design.md#82-источники-истины-и-восстановление); [course structure](../../../docs/business-logic/course-structure.md#правила-изменение-нескольких-записей): COURSE-38, COURSE-44–COURSE-46, COURSE-86, COURSE-89–COURSE-94; [persistence](../../../docs/contracts/entities/persistence.md): [order at the start](../../../docs/contracts/entities/persistence.md#порядок-при-старте), [start with an unreadable record](../../../docs/contracts/entities/persistence.md#старт-с-нечитаемой-записью); [simultaneous changes](../../../docs/contracts/conventions.md#одновременные-изменения); [`CourseFileRecord`](../../../docs/contracts/entities/course.md#coursefilerecord), [`StoredText`](../../../docs/contracts/entities/common.md#storedtext); [trial of the storage](../../../docs/research/storage-and-lock.md)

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
- **Texts.** Up to 2,000 Unicode code points inclusive stay in the record; longer text goes into an immutable UTF-8 course file. This is a placement threshold, not an input limit ([Q59](../../../docs/business-logic/owner-questions.md#вопрос-59)).
- **Queue of a course.** Changes of one course run one after another, different courses do not wait for each other. Waiting for an answer of the learner does not hold the queue.
- **Change of a course.** One write of files and several records with a deciding record at the end.
- **Recovery at the start.** The six steps in their order, for the tables of Task 54; a place where a later Task adds its line.
- **Cleaning.** Leftovers are removed only after the store of Task 54 has answered that cleaning is allowed. Every removal asks, also one during work.
- **Sample course.** A small plugin of the disposable stand, never delivered, uses `ctx.dshLearn` inside the same DSH process: it writes the sample course of Tasks 05–08 at the start and changes it on a command of the stand script while the panel is open. The script itself is another process and could not write past the lock. The course holds text steps only, one module without content, two prepared ones, and texts on both sides of the 2,000 characters. The delivered package has no operation for it. Later Tasks extend the plugin of the stand: [Task 05](05-course-library.md) adds the set of courses for sections and pages and the one that waits for the diagnostic, [Task 08](08-text-step.md) images and sources, [Task 12](12-continue-where-left.md) an exercise with one line of input, [Task 21](21-choice-exercises.md) the choice exercises. The README, "Test stand", says how the owner starts a stand with the sample course and opens it, from another computer through an SSH tunnel for its port, as README, "Lasting stand", does it.
- Published content versions and their files stay until explicit course deletion ([Q58](../../../docs/business-logic/owner-questions.md#вопрос-58)). Hidden version records from an interrupted change keep their numbers; only proven leftovers may be cleaned.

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
| Written | The deciding write is known not to have taken effect | Not in force: the former state applies; unreferenced parts are candidates for recovery |
| Written | The process stops during the deciding write, or its durable outcome is unknown | Resolve from the authoritative record after reopen: former or new state, never a mixture; no blind retry or cleanup |

**Start with unreadable records** ([table](../../../docs/contracts/entities/persistence.md#старт-с-нечитаемой-записью)). With known generation, layout and ownership, step 2 can run in a course with a damaged record because it finds the affected records by number, not by reference. It does not run when the course record cannot be read or the course holds a newer record. The other steps treat an unreadable record as unknown and neither apply nor discard anything by it. A failed step 2 blocks the next change of the course, not its reading. A damaged change record above the number of the course never came into force: where step 2 is allowed, it moves the value to `set_aside_records` and removes it by key, because the next change needs that key.

**An older plugin on newer data.** Follow the [generation fence](../../../docs/contracts/entities/persistence.md#storestaterecord) supplied by Task 54. Unknown generation (higher, unreadable, or missing in an existing store), unknown layout or unknown ownership blocks mutation and cleanup of affected data, including startup step 2 and resuming a deletion. Only the current process's own temporary file can be removed before any record refers to it.

- For a request to delete a course by [Task 13](13-agent-course-tools.md), a package, source version content, unfinished preparation or replacement, or interrupted installation, apply the [deletion contract](../../../docs/contracts/entities/persistence.md#удаление-по-просьбе-в-более-новой-базе) before showing a confirmation. Unknown inventory or ownership means `dsh-learn/content-unavailable`, no confirmation, no partial deletion, and no promise of future cleanup. COURSE-104 remains limited to a separately confirmed damaged course with complete, known inventory and ownership.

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
| Start | The [order](../../../docs/contracts/entities/persistence.md#порядок-при-старте): applicable steps 1–5 before the first answer, leftovers in the background when the generation fence permits it. For the tables here that is step 2 and step 6; step 1 comes with Task 13, steps 3–5 with the Tasks of their tables |
| Leftovers | [What counts as one](../../../docs/contracts/entities/persistence.md#что-считается-остатком) and what is done with it. A file is named when its `fileId` stands [anywhere in a readable record](../../../docs/contracts/entities/persistence.md#где-ищется-fileid) of any table, `set_aside_records` included, other than its own `course_files` record and records that are leftovers themselves. The search goes through all tables of the domain and needs no list. A Task that adds a table adds only its own reasons to keep or remove a record, and raises the generation of Task 54 |
| Announcement | A change in force is announced inside the server; [Task 05](05-course-library.md) connects it with the stream. `domain/changed` of DSH is not a journal |

**Errors for the callers,** with the codes of Task 45:

- `dsh-learn/write-failed`: `disk-full` or `backend-error` for a known failure. Before the deciding record takes effect, the former state is in force; the caller first reads the state.
- `dsh-learn/content-unavailable` with `entity` and `id`: `missing`, `altered` or `unreadable` for a file; `record-newer` when a change meets a course with a newer record, `record-damaged` when it needs a damaged one.
- `dsh-learn/storage-unavailable`: as in Task 54; a change is not queued while the store is unavailable. An unknown durable outcome is `read-failed`, not `write-failed`; no success, automatic retry or cleanup until the store is reopened and authoritative state is read.

## Dependencies

- Blocking: [Store courses safely](54-safe-storage.md) supplies the open store with its lock and generation number, the strict check of a record, the tables for reading a course and the treatment of unreadable records.
- Inherited: [Decide how course content and learning state are stored](02-course-storage-design.md) supplies the border between files and records, the deciding record and the order of recovery; [Build the package and the typed RPC foundation](45-package-rpc-storage.md) the service and the error codes.
- Consumed first by [See the course library in the panel](05-course-library.md), which shows the sample course. A Task that adds a table adds its line of the recovery here.

## Acceptance Criteria

- [ ] A process stopped before, at and after the deciding record leaves the former or the new state of the course with its files, never a mixture. After the next start the change record above the number of the course and the files that nobody names are gone; records of a plan version, a composition or a content stay unseen and keep their numbers (COURSE-44, COURSE-82, COURSE-89–COURSE-92).
- [ ] Two simultaneous changes of one course run one after another, the second one, when it names a basis, meets the new one and is refused, without a basis it is applied after the first, and a change of another course does not wait for them (COURSE-93).
- [ ] A text and a file are read back whole and by a range after a restart; a lost and a changed file are errors, and a link, a foreign course and a second profile do not lead to a file (COURSE-38, COURSE-45, COURSE-46, COURSE-87).
- [ ] After a newer version stored a file that only a table unknown to the older one names, the older version keeps the file and its record through a start, a refused change and a second start; the same holds with an unreadable generation. With a known generation, leftovers of a sound course are removed only when ownership and the affected inventory are known.
- [ ] The stand writes the sample course at its start and changes it on a command while DSH runs, and the npm archive `dsh-learn` contains neither the plugin of the stand nor the course.

## Testing

- Recovery tests stop a separate process at each step of a write, not by a thrown exception alone: after a file, after each record, after the deciding record, during the cleaning. A power failure is not tested; say so.
- Recovery with unreadable records: an interrupted change is cleaned in a course with a damaged step and left alone in one with a newer record or a damaged course record; a failed step 2 blocks the change and not the reading; a damaged change record above the number of the course is set aside, and the next change succeeds.
- The test of the older plugin builds two versions, the newer with one more table that names a file, on one database; it is the second half of the proof that Task 54 begins with the generation number.
- A table that only the test adds names a file, directly and inside a long text: the file stays without a change of the search. A deletion request in a newer database is refused before confirmation when complete inventory or ownership is unknown, even when the visible records are readable.
- File tests: missing, changed and longer than the record says; a link that leads out; paths with spaces, Cyrillic and Windows separators; text of 2,000 and 2,001 characters; a full disk; a broken stream.
- On the disposable stand: the sample course after a restart, a change by the command, a stop of DSH during a change. No model is needed. Run on Linux, macOS and Windows what CI can run without the stand.

## Out of Scope

The store, its lock, the envelope and the tables belong to [Store courses safely](54-safe-storage.md), the stream and the library to [See the course library in the panel](05-course-library.md), the HTTP route for files to [Read a text step](08-text-step.md), the deletion of a course to [Give the agent tools to read and change courses](13-agent-course-tools.md). The publication of a module is [Prepare a module when the learner starts it](17-prepare-module.md); it uses the change of this Task. A trash can and an undo of a change are not product requirements.

## Preparation

### Facts from the project

- **Baseline `062eaabd0694d6f103e7a891ae6a64bc7aec12b6`.** [Agent guide](../../../AGENTS.md#storage-and-operation-mechanisms), lines 110–117, and [Architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24 and [native write scopes](../../../docs/ARCHITECTURE.md#native-write-scopes), lines 64–68, assign rules to narrow feature services, table-specific behavior to feature storage, coordination and the fence to common Host storage, and wiring to Host composition. The [adaptation register](../../dsh-learn-roadmap-54/map.md#adaptation-register), lines 65–71, assigns ordered publication and recovery to Task 60 ([21](../../dsh-learn-roadmap-54/issues/21-track-ordered-recovery.md#dsh-learn-adaptation), lines 13–19), and operation context to the actual queue and recovery here, with module preparation still in Task 17 ([22](../../dsh-learn-roadmap-54/issues/22-track-worker-operation-context.md#dsh-learn-adaptation), lines 13–19). The pinned transaction and worker references explain ownership patterns, not native capabilities to copy.
- **Acknowledgement is per write.** [Task 54 native proof](../../dsh-learn-roadmap-54/spec.md#native-evidence-and-decision), lines 95–106, reopened SQLite and found the first acknowledged row after a later write failed. The merged guarded writer (`packages/learn/src/host/storage/record-writer.ts`, lines 44–62) validates the intent, owner and scope, separately preserves an allowed replacement and awaits `putConfirmed`. Its error adapter (`store-write-errors.ts`, lines 11–20 and 38–48 in the same directory) distinguishes unknown durability (`storage-unavailable` / `read-failed`) from `write-failed`. The [earlier storage trial](../../../docs/research/storage-and-lock.md#two-writers), lines 29–45, showed that a second connection can write from stale state; that Linux probe is not Task 60 crash evidence.
- **Sources of truth and access.** [PRD §8.3.1](../../dsh-learn/prd.md#831-локальное-хранение-курса-и-состояния), lines 281–289, and [technical design §8.1](../../dsh-learn/technical-design.md#81-принято-sqlite-для-состояния-файлы-курса-на-диске) and [§8.2](../../dsh-learn/technical-design.md#82-источники-истины-и-восстановление), lines 379–408, separate native records from course-owned files under the profile. [`CourseFileRecord`](../../../docs/contracts/entities/course.md#coursefilerecord), lines 572–602, distinguishes the immutable owned relative path from the display name. [`StoredText`](../../../docs/contracts/entities/common.md#storedtext), lines 1021–1035, makes whole text authoritative, not the excerpt. [`CourseRecord`](../../../docs/contracts/entities/course.md#courserecord), lines 169–210, decides the active view; [`CourseChangeRecord`](../../../docs/contracts/entities/changes.md#coursechangerecord), lines 190–224, is effective only up to the course's number. [Simultaneous changes](../../../docs/contracts/conventions.md#одновременные-изменения), lines 443–460, separate the basis check in the queue from waiting for the learner. [Integration rules](../../../docs/INTEGRATIONS.md#credentials-files-and-diagnostics), lines 31–36, exclude unrestricted paths, content and sensitive diagnostics.
- **Startup is ordered.** Contract [steps 1–6](../../../docs/contracts/entities/persistence.md#порядок-при-старте), lines 278–300: (1) resume deletions; (2) remove numbered changes, regrades and accepted-version entries above the course's number; (3) finish technical writes after confirmed deciding records; (4) mark interrupted operations `host-restarted`, clear queues and recalculate processing counters; (5) list submissions without results for background checks; (6) remove other proven leftovers. Execute applicable steps 1–5 and capture the leftover list before the first response; remove the listed leftovers in the background. Task 60 handles its parts of 2 and 6; the existing owners of the other records add their own rules. A failed step 2 blocks another change of that course, not compatible reads.
- **The fence is not a blanket cleanup permit.** [Generation and deletion](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 42–68, and [leftovers and file references](../../../docs/contracts/entities/persistence.md#что-считается-остатком), lines 244–262, require known generation, layout and ownership. `packages/learn/src/host/storage/generation-fence.ts`, lines 18–42, separates known-scope mutation from broad cleanup. Step 2 may work by key in a course with known ownership and a different damaged record, but not with an unreadable course record or a newer record; preserve a damaged out-of-force change in `set_aside_records` before removing its key. Step 6 skips the course with an unreadable record; unknown ownership or generation stops it for the profile. Version records retain their allocation, including hidden ones ([version numbers](../../../docs/contracts/entities/persistence.md#номера-версий), lines 320–340).
- **Design: not applicable.** The [design package](../../design-remaining-2084/coding-agent-current/README.md#что-читать), lines 7–13, and the [screen and component ownership map](../screens.md#screen-groups), lines 14–62, assign no states, snapshots or components to Task 60. The stand fixture is not the [new-course onboarding flow](../../dsh-learn/onboarding.md#ход-онбординга) or a production operation. The existing CI matrix (`.github/workflows/check.yml`, lines 15–33) runs offline checks on Linux, macOS and Windows; the disposable stand runs only on Linux ([workflow](../../../WORKFLOW.md#product-check), point 9).

### Decided by Dot

- **Publication and cancellation (COURSE-44, 89–94).** Use acknowledged files and dependent records, then the change record, then the one deciding course record. Validate current basis and conditions within the same course queue that protects the deciding write, not while waiting for an answer. One course cannot interleave changes; different courses do not wait on each other's operation scope. Do not rewrite independent learning records. Cancel before the next dispatch; if the deciding write is already dispatched, await its outcome. Release operation-local resources at exit. Announce only confirmed publication, after scope release; a failed observer cannot undo success. On uncertainty, leave the store's quarantine in force and reread after reopen; no blind retry, rollback, event or cleanup of possibly referenced files. A truncated change never auto-applies. This preserves the Task 54 acknowledgement contract without a second connection, worker framework or fake transaction.
- **Files and recovery (COURSE-45, 46, 87, 91, 101, 103, 104).** Complete and verify an owned temporary stream before giving it the final name and writing its references; reject traversal, links out of the course and files belonging to other courses or profiles. Verify checksum for the whole text and file size for range serving; a size check does not detect same-length changes. Clean only proven owned leftovers, rechecking permission at removal, not merely because a file lacks a current pointer. Search references in every readable table, including `StoredText` and `set_aside_records`, excluding the file's own row and proven leftover rows. On unknown ownership, inventory or generation, neither ask for deletion confirmation nor partially delete; only an unreferenced temporary file proven to belong to the current write may be removed. This preserves historically complete content and user work rather than treating a failed read as abandonment.
- **Evidence boundaries.** Use existing typed fakes and temporary native stores; terminate a separate writer at publication and cleanup boundaries, reopen and assert both the visible view and retained records. Run portable offline cases on the three CI systems, and reserve installed DSH restart/stop and sample-course checks for the Linux disposable stand; no power-loss claim. The sample is synthetic text-only data, one unprepared and two prepared modules, with both text placements. Its test-only plugin writes and updates through the internal service in the same process, and the production archive contains neither fixture nor test plugin. A separate stand command may trigger the fixture, not open a second writer or add a production endpoint.

### Owner answers

- **2026-12-25 UTC —** Carry forward the [repository/DI decision](../../dsh-learn-roadmap-54/spec.md#owner-decision-repository-and-service) and [native write-scope decision](../../dsh-learn-roadmap-54/spec.md#owner-decision-transaction-manager-and-adoption). Task 60 owns queue, file/record ordering and recovery; it does not change the native storage model.
- **2026-12-26 UTC —** The owner directed Task 60 to carry forward the existing [Q58](../../../docs/business-logic/owner-questions.md#вопрос-58) and [Q59](../../../docs/business-logic/owner-questions.md#вопрос-59) project decisions, as recorded in [Task 54 preparation](54-safe-storage.md#decided-by-dot): keep published versions and their files until course deletion, and use the inclusive 2,000 Unicode code point placement threshold. The earlier provisional wording does not reopen either decision. No new owner-only decision is needed.

## Comments

- 2026-12-26 — Claimed in `dsh-learn-roadmap-60` on `task-dsh-learn-roadmap-60`.

## Product check — step 6

- 2026-12-26 (UTC) — The first fresh, no-model Linux disposable launch on free port `43180` at `109570e1411cd355cca2b7b6c68c3e8e810598ca` failed (exit 1): the stand put the launcher `--patch` flag after a Web flag, so the app rejected it. The exact correction `029d5e665c820c9d5f9f863e364ac17ac5f863bf` keeps the opt-in overlay in the launcher prefix and distinguishes exact initial and changed fixture readback. Its full check passed 623 node/client + 42 offline, 923/923 branches. The failed trace remains separate.
- Opt-in start, orderly stop, same-profile reopen and final stop passed (exit 0). Expected readiness `HTTP 401` was observed on both starts. The installed package matched the built archive (`dsh-learn-94fc3d4553e6.tgz`, SHA-256 `94fc3d4553e67a9a5bbf212ab5ca5cc612ffaec326adb31d98229cde02baf831`); the archive was identical after reopening. Reused the 11/11 existing archive tests for fixture exclusion. The stand is stopped; no stand process remains. No lasting or working installation was touched.
- The fixture's verified readback was `initial` on start: one unprepared module, two prepared modules, exact complete inline and file-backed text. The opt-in Playwright step sent one `change-sample` while the panel was open and checked an allowed exact changed-state confirmation plus continued panel visibility. The specific response branch was not retained separately; no retry was sent. After ordinary reopen the exact fixture readback was `changed`, with the changed short text and the full long text preserved.
- The repository Playwright check passed in light and dark with separate browser state, no axe violations or incomplete checks, and no uncaught page errors. The panel is a placeholder, not a way to inspect the sample. No new UI/design states or focusable course control apply. No live stop during change or power-loss test was run: reuse ticket 13's existing application evidence before the deciding record and after its ACK. No three-OS CI or milestone acceptance is claimed here.
- Evidence: `.local/task-runs/dsh-learn-roadmap-60/step6-product/` (`start`, `corrected-start`, `reopen`, `final-stop`, their exit and safe logs); `.local/task-runs/dsh-learn-roadmap-60/step6-browser/` (`stdout-live.txt`, `stderr-live.txt`, `exit-code-live.txt`); panel-only Playwright evidence under `.local/stand/evidence/playwright-kCa8nZ/`. No credentials or login addresses recorded here. The coordinator verified this evidence before the pull request.

### What the owner can try

- On the disposable stand, start with `--with-sample-course`, open the Learn panel, then run `pnpm run stand change-sample` once; check exact `initial`/`changed` fixture readback on startup/reopen, not the placeholder panel.
- Course library UI comes in Task 05. The fixture is excluded from the delivered package; the lasting library remains empty until milestone 3.

## Resolution — step 7

- 2026-12-26 (UTC) — [PR #112](https://github.com/swimmwatch/dsh-learn/pull/112) closes [issue #15](https://github.com/swimmwatch/dsh-learn/issues/15). All 25 implementation tickets and the final review are closed. Merged base `01c43bc09755812cf8264af2a64b097d2b593e66`: both sides' exclusive paths were retained exactly; the two shared documents retained both contributions. Task 63 runner changes and the module-question documentation remain intact. The tested sample stand path did not change; reused Step 6 without another stand run.
- Local aggregate on the updated final code: 1,157 passed, 2 skipped, 42 offline passed, 1,982/1,982 branches; package, whitespace and commit messages passed. The first [CI run](https://github.com/swimmwatch/dsh-learn/actions/runs/51952332299) found fixture portability failures on macOS and Windows. `53f0b42ceaeda59204edb6ce03c577386e50b638` fixes the canonical checkpoint path and substitutes the observation of directory replacement on Windows without changing product code or adding stop cases. All five jobs passed on the [corrected CI run](https://github.com/swimmwatch/dsh-learn/actions/runs/51954120826); the resolution commit is subject to the same five-job exact-head merge gate.
- [Final review outcome](../../dsh-learn-roadmap-60/map.md#whole-task-review-outcome): no open critical or major findings. The Step 6 limits above remain: application crash evidence is separate from the live orderly reopen, and this Task does not claim milestone acceptance.
