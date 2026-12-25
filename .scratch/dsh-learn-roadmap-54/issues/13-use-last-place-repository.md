# 13: Use a narrow repository for the internal last-place service

**What to build:** Last-place reads and explicitly supplied whole replacements use the same narrow interface in the internal feature service and its tests. The service distinguishes outcomes without knowing how records are stored.

**Blocked by:** 10 (native classified reads, guarded writes and preserved-value ordering, including the last-place schema from 12).

**Group:** 9

**Status:** ready-for-agent

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 4 files, about 220 edited lines; at most 7 full code reads.

## Inputs

- [Spec acceptance and owner decision](../spec.md#owner-decision-repository-and-service), lines 70 and 83–87; [Task acceptance and owner answer](../../dsh-learn-roadmap/issues/54-safe-storage.md#owner-answers), lines 143 and 179–182; [architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24 and 54–56.
- [Last-place fields](../../../docs/contracts/entities/course.md#lastplacerecord), lines 297–313; [read outcomes and whole-value replacement](../../../docs/contracts/entities/persistence.md#что-делает-сервер), lines 80–87 and 103–108. Consume only the binding interfaces of 08–10 and the validated fields from 12; 11 owns final Host wiring.

## Expected changes

`packages/learn/src/host/reading/service/last-place.ts`, `packages/learn/src/host/reading/storage/last-place-repository.ts`, `tests/host/reading/last-place-service.test.ts`, `tests/integration/storage-last-place.test.ts`. Define the interface and feature outcomes in the service, implement it with a type-only dependency on its contract, and reuse the guarded writer from 10. Do not duplicate its persistence sequencing or expose a general-purpose record API.

## Acceptance criteria

- [ ] The constructor accepts a narrow TypeScript repository interface for the actual last-place reads and whole-value replacements. The service imports no concrete storage, schema envelope, SQLite or Cordis; the native adapter maps records and typed outcomes without hiding missing, damaged, newer or unavailable states.
- [ ] A small typed fake runs the same service without database or DSH: assert the outcomes remain distinct and the service delegates only the permitted whole-value replacement, preserving refusal or failure rather than treating it as success.
- [ ] At the existing temporary SQLite seam, verify the concrete adapter reads a reopened value and reports missing and unreadable distinctly. The replacement path preserves the prior raw value before overwrite and does not circumvent generation or ownership refusal. No new operation, file I/O, cleanup, transaction framework or public repository exports.
