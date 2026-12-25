# 06: Validate course history, file metadata and last place

**What to build:** An existing record of a course change, file reference or last place keeps its own strict shape and course identity so later readers cannot confuse it with another course's data.

**Blocked by:** 03 (shared scalar, pointer and course-field contracts).

**Group:** 3 (parallel with 04 and 07; no edits to their owners).

**Status:** ready-for-agent

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 6 files, about 275 edited lines; at most 7 full code reads.

## Inputs

- [Spec, D3 and Acceptance 3](../spec.md#implementation-decisions), lines 36 and 70; [catalogue](../../../docs/contracts/entities.md#записи-хранилища), lines 64, 72 and 84; [last place and file metadata](../../../docs/contracts/entities/course.md#lastplacerecord), lines 297–313 and 572–602; [change record](../../../docs/contracts/entities/changes.md#coursechangerecord), lines 190–251.
- [File role/audience and material reference](../../../docs/contracts/entities/common.md#coursefilerole), lines 308–334 and 1123–1132; [invariants](../../../docs/contracts/entities/persistence.md#инварианты), lines 376–389 and 421–422; 03's shared schemas, including the material-version reference used by 04. Do not edit their owners in group 3.

## Expected changes

`packages/learn/src/host/authoring/storage/course-change-record.ts`, `packages/learn/src/host/authoring/storage/course-change-fields.ts`, `packages/learn/src/host/reading/storage/course-file-record.ts`, `packages/learn/src/host/reading/storage/last-place-record.ts`, `tests/host/authoring/course-change-record.test.ts`, `tests/host/reading/course-metadata.test.ts`.

## Acceptance criteria

- [ ] Full values validate; missing/foreign/extra fields and ownership or key mismatch fail, including invalid shape in change variants and an invalid file role/audience or relative path.
- [ ] Check the same-record change invariants and required last-place fields; leave cross-record consistency, file access and publication to their owners. No filesystem operation derives from a file metadata record.
