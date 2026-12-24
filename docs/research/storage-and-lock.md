# Storage in DSH: damaged records, two writers and the lock

Date: **2026-12-24**. Runs of `@deepseek-ai/dsh-storage-domain` and `@deepseek-ai/dsh-storage-sqlite` `0.3.0-rc.4`. They are evidence, not a requirement: the rules follow from them in [persistence](../contracts/entities/persistence.md) and in the [conventions](../contracts/conventions.md#хранилище). [Task 02](../../.scratch/dsh-learn-roadmap/issues/02-course-storage-design.md) has to repeat the decisive ones on a running DSH. Scripts: [experiments, storage](../../.scratch/experiments/README.md#storage).

## What was run

| Run | How | In the repository |
| --- | --- | --- |
| Damaged and newer records | The two packages without DSH, a temporary database, Node 24.22.3, Linux x86_64 | [envelope-probe.mjs](../../.scratch/experiments/storage/envelope-probe.mjs), [output](../../.scratch/experiments/storage/recorded/envelope-probe.txt) |
| Two backends on one file | The same | [two-writers-probe.mjs](../../.scratch/experiments/storage/two-writers-probe.mjs), [output](../../.scratch/experiments/storage/recorded/two-writers-probe.txt) |
| Isolated pair with a lock | The real loader of DSH (`boot` of `dsh-app-boot`) in a temporary home | **No.** The script was a throwaway and was removed; only the result below was kept |

The first two were run again on the same day from the copy in this repository, with the packages of the [RPC experiment](typed-rpc-and-streams.md#how-to-repeat): the results are the ones below.

## Records

| Case | Result |
| --- | --- |
| Strict schema, one record that does not fit | The **whole domain** is refused: `invalid-record` with table and key |
| Schema that takes any JSON value, the same record | Opens; both records are readable |
| A new table, the same version of the domain | Opens, the table is empty |
| The older plugin without that table | Opens and **does not see** the table |
| Domain of version 2 that is compatible with 1 writes one record | Works |
| The older plugin after that | Refused: `version-mismatch` |
| A row that is no JSON | The whole domain is refused also with the schema for any value: `malformed-medium` |

Consequences in the contract: every record lies in an [envelope](../contracts/entities/persistence.md#оболочка-и-проверка-записей) and the plugin checks its form; the version of the domain stays 1; a [generation number](../contracts/entities/persistence.md#storestaterecord) tells an older plugin that there are tables it does not know, so that it does not remove their files as leftovers.

## Two writers

- The constructor of the SQLite backend alone creates the file. A lock taken inside the service of the plugin therefore comes too late.
- The second backend does not see a record that the first one wrote after it had opened.
- The second write of the same key wins on the disk without an error, while the first process still shows its own value.

Both backends ran in one process with two connections. Two real DSH processes were not tried.

## Isolated pair with a lock

The composition had the shared `storage`, the shared `storage-domain` with `sqlite` as default and a route to `json`, a foreign SQLite row, and an isolated group: a row with the lock, `storage`, the own SQLite row with `inject: [dshLearnStoreLock]`, `storage-domain` and a service.

- **Without the lock** the own database file is never created and the own pair does not appear. The foreign pair works, and DSH starts with a warning about a row that waits for the service `dshLearnStoreLock`.
- **With the lock** the service gets its own pair, both databases exist, and services from outside the group can be reached. `isolate` holds for `storage`, `storageDomain` and `storage.backend.sqlite` beside a foreign SQLite backend.
- **At the end of the process** the domain is closed first and the lock is released last; no `-wal` file is left.

From the code, not run: `dsh-storage-domain` waits for every backend named in `backend` and `routes`. A route to our backend in the shared row would close all domains of a process that did not get the lock, and all domains of DSH once the plugin is off. That is why this way was rejected ([contract](../contracts/conventions.md#как-направить-домен-на-sqlite)).

## Limits

Not tried: a form of the lock, a lock left by a killed process, two DSH processes on one profile, two profiles in one `DSH_HOME`, installation, update and removal by the plugin manager, `ctx.profileContext` on a running DSH, crash or loss of power, macOS and Windows, the time and memory for a large library.
