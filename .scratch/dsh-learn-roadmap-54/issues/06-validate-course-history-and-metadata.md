# 06: Validate course history, file metadata and last place

**What to build:** An existing record of a course change or file reference keeps its strict shape and course identity so later readers cannot confuse it with another course's data. Ticket 12 owns the last-place schema.

**Blocked by:** 03 (shared scalar, pointer and course-field contracts).

**Group:** 4 (parallel with 04; no edits to its owners).

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 5 files, about 240 edited lines; at most 7 full code reads.

## Inputs

- [Spec, D3 and Acceptance 3](../spec.md#implementation-decisions), lines 36 and 70; [catalogue](../../../docs/contracts/entities.md#записи-хранилища), lines 64 and 72; [file metadata](../../../docs/contracts/entities/course.md#coursefilerecord), lines 572–602; [change record](../../../docs/contracts/entities/changes.md#coursechangerecord), lines 190–251.
- [File role/audience and material reference](../../../docs/contracts/entities/common.md#coursefilerole), lines 308–334 and 1123–1132; [invariants](../../../docs/contracts/entities/persistence.md#инварианты), lines 376–389 and 421–422; 03's shared schemas, including the material-version reference used by 04.

## Expected changes

`packages/learn/src/host/authoring/storage/course-change-record.ts`, `packages/learn/src/host/authoring/storage/course-change-fields.ts`, `packages/learn/src/host/reading/storage/course-file-record.ts`, `tests/host/authoring/course-change-record.test.ts`, `tests/host/reading/course-metadata.test.ts`.

## Acceptance criteria

- [x] Full values validate; missing/foreign/extra fields and ownership or key mismatch fail, including invalid shape in change variants and an invalid file role/audience or relative path.
- [x] Check the same-record change invariants; leave cross-record consistency, file access and publication to their owners. No filesystem operation derives from a file metadata record.

## Comments

- 2026-12-25 UTC — Implemented in `4325a2cd3b2b8e5288e3be7df61ca14917a70d95`, 299 lines across six files. Reused the existing validators through named exports at their owner rather than creating duplicate validators. The effective-change finding was fixed in [30](30-fix-plan-and-history-invariants.md). The nonblocking Windows filename note remains with the file-owning work; the metadata parser performs no filesystem operation.
