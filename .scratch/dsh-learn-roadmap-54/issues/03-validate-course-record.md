# 03: Validate the authoritative course record

**What to build:** A personal course has one valid, authoritative record for its active plan, compositions and rules; malformed or foreign values cannot masquerade as an active course.

**Blocked by:** 12 (first consuming schema, pinned schema dependency and shared scalar formats).

**Group:** 3 (parallel with 01; disjoint files).

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 6 files, about 275 edited lines; at most 5 full code reads.

## Inputs

- [Spec, D3 and Acceptance 3](../spec.md#implementation-decisions), lines 36 and 70; [catalogue](../../../docs/contracts/entities.md#записи-хранилища), lines 57–62; [course record and nested shapes](../../../docs/contracts/entities/course.md#courserecord), lines 169–275; [description/rules/limits](../../../docs/contracts/entities/common.md#coursedescription), lines 1064–1099.
- [Rules and formats](../../../docs/contracts/conventions.md#форматы-значений), lines 81–95; [invariants](../../../docs/contracts/entities/persistence.md#инварианты), lines 376–400 (only checks knowable within this record); [Task identity/authority](../../dsh-learn-roadmap/issues/54-safe-storage.md#decided-by-dot), lines 174–176; [shared material-version reference](../../../docs/contracts/entities/common.md#materialversionref), lines 1123–1132.

## Expected changes

`packages/learn/src/host/storage/record-formats.ts` (shared scalar storage formats and the material-version reference used in 04 and 06), `packages/learn/src/host/library/storage/course-record.ts`, `packages/learn/src/host/library/storage/course-fields.ts`, `packages/learn/src/host/library/storage/course-origin.ts`, `packages/learn/src/host/library/index.ts`, `tests/host/library/course-record.test.ts`. Define reusable nested shapes with their owning record and share them through the feature boundary; no domain activation or public operation.

## Acceptance criteria

- [x] Complete draft, active and existing deleting-record shapes validate as contracted; required null states, origin, composition pointers and duplicate-module checks are strict. Checking deletion fields does not start deletion.
- [x] Missing, foreign, extra and coercible-but-invalid values fail, including key/course disagreement and persisted derived values. Passing values retain their original meaning. Keep cross-record lookup and recovery out of the schema.

## Comments

- 2026-12-25 UTC — `13532bfcc8daac557c410803097c7493fc68d27b` changed 300 lines in six files. Bounded merger verification used 39,043 document bytes after the author exceeded the input budget. All 31 added schema tests ran in integrated `check`. No blocking review findings; UUID validation and the repeated private-use pattern were nonblocking notes left outside the correction.
