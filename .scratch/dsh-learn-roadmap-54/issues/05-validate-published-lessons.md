# 05: Validate versioned text lessons and compositions

**What to build:** A valid composition and text-step revision can retain lesson order, exact version references and text/image metadata without changing existing published content.

**Blocked by:** 04 (canonical source-reference schema and transitive shared formats from 03).

**Group:** 5

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 6 files, about 285 edited lines; at most 7 full code reads.

## Inputs

- [Spec, D3 and Acceptance 3](../spec.md#implementation-decisions), lines 36 and 70; [catalogue](../../../docs/contracts/entities.md#записи-хранилища), lines 60–64; [compositions and content](../../../docs/contracts/entities/course.md#modulecompositionrecord), lines 482–570; [text and image blocks](../../../docs/contracts/entities/course.md#storedcontentblock), lines 18–59, and [origin](../../../docs/contracts/entities/course.md#contentoriginnote), lines 140–163.
- [StoredText](../../../docs/contracts/entities/common.md#storedtext), lines 1021–1035; [invariants](../../../docs/contracts/entities/persistence.md#инварианты), lines 376–389 and 404–411; 04's source-reference schema contract only.

## Expected changes

`packages/learn/src/host/reading/storage/composition-record.ts`, `packages/learn/src/host/reading/storage/step-content-record.ts`, `packages/learn/src/host/reading/storage/text-blocks.ts`, `packages/learn/src/host/reading/storage/stored-text.ts`, `tests/host/reading/composition-record.test.ts`, `tests/host/reading/step-content-record.test.ts`.

## Acceptance criteria

- [x] A full composition and a text step with text/image blocks validate; empty or duplicate members, mismatched key parts and missing, foreign or extra fields fail as specified.
- [x] Reject unsupported step and block kinds and non-null `video` or `exercise`. The exact step version and presentation revision stay distinct, with provenance and no rewrite of prior revisions.
- [x] Test 2,000 and 2,001 Unicode code points, including supplementary characters; enforce documented metadata shapes and excerpt length. No file reads, writes or checksum verification against file bytes.

## Comments

- 2026-12-25 UTC — Implemented in `8dedf229797b8daf370810d1bb52e51e215f2c24`: 299 changed lines in six files. Co-located StoredText with its sole block consumer and used the freed path for the public `sourceRef` export. The executor reported 40,937 bytes of documented inputs and eight full code reads: one above the ticket estimate, within the project hard cap. Review findings were corrected separately in [31](31-fix-published-lesson-invariants.md). No course-file I/O or publication.
