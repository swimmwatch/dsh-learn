# 07: Compose the private store and expose readiness

**What to build:** DSH Learn stays available as a service if SQLite is pending or unavailable, and a contender cannot mount the SQLite row. Foreign storage does not depend on the private group.

**Blocked by:** 02 (portable lock and transitively the native package from 01).

**Group:** 3 (parallel with 04 and 06).

**Status:** ready-for-agent

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 6 files, about 285 edited lines; at most 8 full code reads.

## Inputs

- [Spec, D1–D2 and Acceptance 1/5](../spec.md#implementation-decisions), lines 34–35, 68 and 72; [storage conventions](../../../docs/contracts/conventions.md#хранилище), lines 55–79; [Task states and native API evidence](../../dsh-learn-roadmap/issues/54-safe-storage.md#business-logic), lines 66–79 and 160–163.
- [Architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24 and 34–36; [Host entry](../../../packages/learn/src/host/index.ts), lines 8–23, [Host integration seam](../../../tests/integration/host-service.test.ts), lines 9–27, and [patch regression](../../../tests/tooling/package.test.ts), lines 154–167; 02's lock contract, and only the installed native injection/profile and storage exports identified in preparation.

## Expected changes

`packages/learn/cordis.patch.yml`, `packages/learn/src/host/index.ts`, `packages/learn/src/host/storage/profile-store-lock.ts`, `packages/learn/src/host/storage/store-readiness.ts`, `tests/tooling/package.test.ts`, `tests/integration/store-readiness.test.ts`. Keep the group behind the native lock injection, and make freshness evidence available from before backend activation while the lock is held. Exercise composition through the existing test seam; do not activate the product's persistent store before the final wiring in 11.

## Acceptance criteria

- [ ] Observe the private native `storage`, `storageDomain` and `storage.backend.sqlite` beside a foreign store, without configuring a shared route. Use only a reliable launcher profile under `DSH_HOME`; an unknown profile opens nothing and reports `not-open`. Validate path separation, including a path with spaces and Cyrillic.
- [ ] A contender reports `not-open`, and the SQLite row is not mounted without the lock. On orderly unload, finish pending writes and close the domain and backend before releasing the lock. Preserve native WAL and owner-only database mode where specified.
- [ ] The existing service mounts and disposes with no store; the nested injection does not suppress it. No available SQLite route yields `route-missing`, never JSON fallback or an empty result.
- [ ] The 4-second wait ends an unresolved call without cancelling late activation; return any known failure reason. Test late activation and the separate minimum 5-second call-triggered lock retry, including no early attempt and no polling.
