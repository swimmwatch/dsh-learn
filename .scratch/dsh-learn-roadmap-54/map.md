# Task 54: Storage implementation groups

Source: [approved specification](spec.md), commit `1a36d0487a891af456ef770a5b442ae7933638b6`, and [Task 54](../dsh-learn-roadmap/issues/54-safe-storage.md). On 2026-12-25 UTC, Dot confirmed direct review and automatic approval of the whole specification and the initial plan at `d66ae3335644deb67b7e4812daaa8d726e3acea2`. Before implementation resumes, Dot must read the revised plan and tickets directly; no owner decision is pending.

## Decided by Dot

- 2026-12-25 UTC — The original dependency-only ticket passed frozen install and archive checks but failed `pnpm run check`: Knip 5.88.1 attributes dependencies to the importing workspace and its ancestors (`dist/DependencyDeputy.js:131–152`), not to Learn from root archive tests. No implementation was committed or pushed. Keep the failed attempt and full logs local; do not retry that patch, suppress Knip, add a fake import or weaken checks. Verify the portable lock first; prepare its native gate/readiness without SQLite; then ship the exact native package, licence, archive test and first real lock-gated backend row together. Add schema dependencies only where a real schema first consumes them. At that first schema, extend the existing node project's discovery to cover `tests/host` if still missing, without changing coverage floors or CI framework. This corrects sequencing only; no specification, safety rule or acceptance criterion is relaxed.

## Execution order

The [owner's repository/service decision](spec.md#owner-decision-repository-and-service) of 2026-12-25 08:26:57 UTC applies to this revision. It uses the existing feature/storage architecture and changes no product operations. Groups 1–8 remain in the same order; 13 separates the service and adapter tests from the near-cap native writer and final composition tickets.

| Group | Tickets in parallel | Result at the end of the group |
| --- | --- | --- |
| 1 | [02](issues/02-lock-profile-database.md) | Real portable lock before any native SQLite dependency or row. |
| 2 | [07](issues/07-compose-private-store.md), [12](issues/12-validate-last-place.md) | Native lock gate, profile and readiness behavior; first consuming schema. |
| 3 | [01](issues/01-package-native-sqlite.md), [03](issues/03-validate-course-record.md) | Packed native backend with its first gated use; strict authoritative course record. |
| 4 | [04](issues/04-validate-plan-versions.md), [06](issues/06-validate-course-history-and-metadata.md) | Plan, history and metadata validation. |
| 5 | [05](issues/05-validate-published-lessons.md) | Strict published lesson records, reusing the plan's source/reference schema. |
| 6 | [08](issues/08-read-and-classify-records.md) | Typed durable reads and record-level failure isolation. |
| 7 | [09](issues/09-fence-unknown-generations.md) | Generation initialization, refusal and regression contract. |
| 8 | [10](issues/10-write-confirmed-records.md) | Guarded single-record writes and preservation of an unreadable last place. |
| 9 | [13](issues/13-use-last-place-repository.md) | Internal last-place service uses a narrow repository; typed fake and native adapter verify the same outcomes. |
| 10 | [11](issues/11-wire-and-verify-packed-store.md) | Native composition injects the concrete feature repository; packed-product acceptance scenarios. |

Throughout the groups use only the existing native composition, temporary SQLite, Vitest, tooling and disposable-stand seams. No product test endpoint, model, UI, new framework or transport. Run applicable offline checks in step 5; execute the packed-product scenarios on the Task's isolated stand in step 6, not while implementing tickets. Earlier slices are verified independently and are not releases. Task 54 owns no screens, state IDs, components or snapshots. The [ticket limits](../../docs/agents/task-size.md#size) include tests: 40 KB document excerpts, 10 full code reads, 300 edited lines and 6 changed files; split before work if an estimate does not fit. Later tickets consume only the relevant contracts of their blockers, not their complete context.

## Acceptance trace

| Spec / Task acceptance | Tickets and evidence |
| --- | --- |
| 1 — Preserve foreign stores and distinguish unavailable routing | 01 (archive and real private row), 07 (Host lifecycle, reliable profile and 4-second wait), 11 (packed install/update/disable/re-enable/removal; compare both profiles and shared patch, effective routes and data; repeat with a shared override). |
| 2 — Durability and profile isolation | 03–06, 08–10 and 12 (record reads/writes), 11 (native package update, restart, workspace switch, distinct profiles and measured opens with final schemas). |
| 3 — Record isolation, write failures and repository seam | 03–06 and 12 (strict schema variants and `StoredText`), 08 (missing/damaged/newer, translations, diagnostics and non-JSON medium), 09–10 (unsafe writes denied, healthy writes, full disk, rollback failure, last-place preservation), 13 (typed fake and native adapter), 11 (constructor wiring). |
| 4 — Generation fence | 09 (fresh/lower/higher/unreadable/missing cases, raw state unchanged where unsafe, inventory regression in `check`), 10 (fence enforced before writing). |
| 5 — Exclusive access | 02 (real process contention/crash release on three CI systems), 07 (lock gate/readiness, unload order and 5-second call-triggered retry), 01 (native SQLite row depends on that gate), 11 (two actual disposable DSH processes and uninterrupted foreign stores). |

Task 60 owns physical course files, multi-record publication, recovery and cleanup. This plan validates metadata, reports the fence and deletes nothing.
