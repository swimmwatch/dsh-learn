# 07: Prepare the native lock gate and expose readiness

**What to build:** DSH Learn stays available if its private domain is pending or unavailable; a verified, profile-specific lock provider gates backend activation. This slice does not yet ship or activate an SQLite row.

**Blocked by:** 02 (portable lock and real-process contention/crash tests).

**Group:** 2 (parallel with 12; disjoint files).

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 5 files; the integrated original measured 300 edited lines, above the 255-line estimate but within the hard cap. At most 8 full code reads. The separate [review correction](27-fix-private-store-review-regressions.md) must pass before resolving 07.

## Inputs

- [Spec, D1–D2 and Acceptance 1/5](../spec.md#implementation-decisions), lines 34–35, 68 and 72; [storage conventions](../../../docs/contracts/conventions.md#хранилище), lines 55–79; [Task states and native API evidence](../../dsh-learn-roadmap/issues/54-safe-storage.md#business-logic), lines 66–79 and 160–163.
- [Architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24 and 34–36; [Host entry](../../../packages/learn/src/host/index.ts), lines 8–23, [Host integration seam](../../../tests/integration/host-service.test.ts), lines 9–27, and [patch regression](../../../tests/tooling/package.test.ts), lines 154–167; 02's lock contract, and only the installed native injection/profile and storage exports identified in preparation.

## Expected changes

`packages/learn/src/host/index.ts`, `packages/learn/src/host/storage/profile-store-lock.ts`, `packages/learn/src/host/storage/store-readiness.ts`, `tests/integration/host-service.test.ts`, `tests/integration/store-readiness.test.ts`. Exercise the gate and nested observer through the existing Cordis seam with a controlled consumer. Make pre-open freshness evidence available only under the lock. Do not add a production SQLite row, activate persistence or declare its package until 01; 11 supplies the finished course-domain consumer.

## Acceptance criteria

- [x] Use only a reliable launcher profile under `DSH_HOME`; an unknown profile publishes no backend gate and reports `not-open`. Verify path separation, including spaces and Cyrillic; leave foreign services untouched.
- [x] A contender reports `not-open` and the controlled native consumer does not activate. After partial startup failure or orderly unload, release only acquired resources in reverse order; verify the consumer drains/closes before lock release. 01 repeats the gate assertion with the real SQLite row; 11 verifies the complete native lifecycle, WAL and required POSIX modes.
- [x] The existing service mounts and disposes with no store; the nested injection does not suppress it. No available SQLite route yields `route-missing`, never JSON fallback or an empty result.
- [x] The 4-second wait ends an unresolved call without cancelling late activation; return any known failure reason. Test late activation and the separate minimum 5-second call-triggered lock retry, including no early attempt and no polling.

## Pinned references

- [Startup gate](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/startup/checks.go)
- [Subsystem check results](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/shared/systemchecks/checks.go)
- [Startup and shutdown ordering](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/shared/lifecycle/lifecycle.go)

## Comments

- 2026-12-25 UTC — Integrated `1008a972a4dba4b7738fb6da1c06bb424e316892`; the bounded review correction is recorded in [27](27-fix-private-store-review-regressions.md). Built-Host and native Cordis tests verify profile isolation, contention, readiness, route changes and drain before unlock. No SQLite activation. Final integrated `check` and `check:package` passed.
