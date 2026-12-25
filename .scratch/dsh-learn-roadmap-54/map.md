# Task 54: Storage implementation groups

Source: [approved specification](spec.md), commit `1a36d0487a891af456ef770a5b442ae7933638b6`, and [Task 54](../dsh-learn-roadmap/issues/54-safe-storage.md). On 2026-12-25 UTC, Dot confirmed direct review and automatic approval of the whole specification, including the 14 stories, five decisions, five acceptance criteria, PRD mapping, no screens and existing test seams. This ticket plan still requires Dot's direct review and approval before any implementation.

## Execution order

| Group | Tickets in parallel | Result at the end of the group |
| --- | --- | --- |
| 1 | [01](issues/01-package-native-sqlite.md) | Installable pinned backend and matching storage test dependencies. |
| 2 | [02](issues/02-lock-profile-database.md), [03](issues/03-validate-course-record.md) | Real portable lock and strict validation of the authoritative course record. |
| 3 | [04](issues/04-validate-plan-versions.md), [06](issues/06-validate-course-history-and-metadata.md), [07](issues/07-compose-private-store.md) | Plan, history and metadata validation; private native composition and readiness behavior. |
| 4 | [05](issues/05-validate-published-lessons.md) | Strict published lesson records, reusing the plan's source/reference schema. |
| 5 | [08](issues/08-read-and-classify-records.md) | Typed durable reads and record-level failure isolation. |
| 6 | [09](issues/09-fence-unknown-generations.md) | Generation initialization, refusal and regression contract. |
| 7 | [10](issues/10-write-confirmed-records.md) | Guarded single-record writes and preservation of an unreadable last place. |
| 8 | [11](issues/11-wire-and-verify-packed-store.md) | Complete Host composition and packed-product acceptance scenarios. |

Throughout the groups use only the existing native composition, temporary SQLite, Vitest, tooling and disposable-stand seams. No product test endpoint, model, UI, new framework or transport. Run applicable offline checks in step 5; execute the packed-product scenarios on the Task's isolated stand in step 6, not while implementing tickets. Earlier slices are verified independently and are not releases. Task 54 owns no screens, state IDs, components or snapshots. The [ticket limits](../../docs/agents/task-size.md#size) include tests: 40 KB document excerpts, 10 full code reads, 300 edited lines and 6 changed files; split before work if an estimate does not fit. Later tickets consume only the relevant contracts of their blockers, not their complete context.

## Acceptance trace

| Spec / Task acceptance | Tickets and evidence |
| --- | --- |
| 1 — Preserve foreign stores and distinguish unavailable routing | 01 (archive), 07 (Host lifecycle, reliable profile and 4-second wait), 11 (packed install/update/disable/re-enable/removal; compare both profiles and shared patch, effective routes and data; repeat with a shared override). |
| 2 — Durability and profile isolation | 03–06 and 08–10 (record reads/writes), 11 (native package update, restart, workspace switch, distinct profiles and measured opens with final schemas). |
| 3 — Record isolation and write failures | 03–06 (strict schema variants and `StoredText`), 08 (missing/damaged/newer, translations, diagnostics and non-JSON medium), 09–10 (unsafe writes denied, healthy writes, full disk, rollback failure, last-place preservation). |
| 4 — Generation fence | 09 (fresh/lower/higher/unreadable/missing cases, raw state unchanged where unsafe, inventory regression in `check`), 10 (fence enforced before writing). |
| 5 — Exclusive access | 02 (real process contention/crash release on three CI systems), 07 (backend injection gate, unload order and 5-second call-triggered retry), 11 (two actual disposable DSH processes and uninterrupted foreign stores). |

Task 60 owns physical course files, multi-record publication, recovery and cleanup. This plan validates metadata, reports the fence and deletes nothing.
