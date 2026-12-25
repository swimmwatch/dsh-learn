# 08: Read healthy records beside unreadable records

**What to build:** Reopening course data through native SQLite returns exact valid records and separates absent values, damaged values and newer record versions without rewriting them.

**Blocked by:** 01 (actual native SQLite dependency and configuration), 05 and 06 (all seven feature record contracts, including 03, 04 and 12 transitively).

**Group:** 6

**Status:** ready-for-agent

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 6 files, about 285 edited lines; at most 9 full code reads. Inspect other already tested table contracts by declaration or relevant range only.

## Inputs

- [Spec, D3–D4 and Acceptance 3](../spec.md#implementation-decisions), lines 36–37 and 70; [persistence envelope/reader](../../../docs/contracts/entities/persistence.md#оболочка-и-проверка-записей), lines 16–36, 70–87 and 134–143; [typed error details](../../../docs/contracts/conventions.md#подробности-ошибок), lines 267–278 and 300; [Task 02 raw-record evidence](../../dsh-learn-roadmap/issues/02-course-storage-design.md#record-validation-and-downgrade), lines 207–215.
- [Architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24; [verified native read API](../../dsh-learn-roadmap/issues/54-safe-storage.md#facts-from-the-project), lines 162–167. Consume already verified feature schema contracts supplied by composition, never import features from common storage.

## Expected changes

`packages/learn/src/host/storage/native-domain.ts`, `packages/learn/src/host/storage/record-envelope.ts`, `packages/learn/src/host/storage/record-reader.ts`, `packages/learn/src/host/storage/record-read-errors.ts`, `tests/integration/storage-record-reads.test.ts`, `tests/integration/storage-medium-errors.test.ts`. Keep the actual product assembly for 11 and use temporary SQLite with test data at the same native boundary here.

## Acceptance criteria

- [ ] Domain version 1 accepts any JSON value at the native schema; application validation and ownership separate readable, missing and unreadable outcomes on key and course-level reads. A healthy sibling remains visible, and raw unreadable rows and occupied keys are unchanged.
- [ ] A supported older kind translates in memory; failed translation or invalid shape is damaged; higher `v` is newer. A malformed envelope uses a trustworthy course-bearing key or reports unknown ownership. A test version suffices to exercise translation without inventing legacy product schemas.
- [ ] Verify `record-damaged` and `record-newer` details for dependent items, the latter with the known required plugin version or update guidance if unknown. Diagnostics identify table/key and condition without stored values. Non-JSON rows, unreadable media and incompatible domain version fail as `not-open`, not as absence.
