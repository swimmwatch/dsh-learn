# 31: Fix published lesson review findings

**What to build:** Reject a first-preparation composition without an operation ID and a created text step that supplies an external source.

**Blocked by:** Integrated 05 at `3613f0114fe32ab9df95640312a5efd231f06d39` and Dot's direct approval of this split.

**Group:** 5, approved residual review correction; no new full review.

**Status:** resolved

**Budget:** Correction `f68b609b693535bce32784402c996585868bd4b3` changes 29 lines in five files; the original used 299 lines in six files, and the combined diff measures 314 lines in six files. Preserve the tests and hard limits of 300 lines, six files, 10 full code reads and 40 KiB of documented inputs.

## Inputs and paths

- [Original ticket 05](05-validate-published-lessons.md#acceptance-criteria), lines 24–28; [spec D3](../spec.md#implementation-decisions), line 36; [composition](../../../docs/contracts/entities/course.md#modulecompositionrecord), line 507; [provenance](../../../docs/contracts/entities/persistence.md#инварианты), line 409; [StoredText](../../../docs/contracts/entities/common.md#storedtext), lines 1021–1035.
- Expected changes: `packages/learn/src/host/reading/storage/composition-record.ts`, `step-content-record.ts` and `text-blocks.ts` in the same folder; `tests/host/reading/composition-record.test.ts` and `step-content-record.test.ts`.

## Acceptance criteria

- [x] First preparation with a missing operation ID fails, while an edit without preparation retains its permitted null. No cross-record lookup.
- [x] Created text with a populated source fails, while created text with null source stays valid. No change to the separately owned dataset exception.
- [x] StoredText length uses the documented integer threshold rather than a record-version schema; the text/image union name reflects both kinds. Preserve Unicode boundary regressions.
- [x] Preserve focused red/green evidence and pass full check, package, diff and message lint. The same reviewers verify only the findings and correction. No file I/O, publication, stand or Group 6.

## Comments

- 2026-12-25 UTC — The local correction passed 438 regular and 31 offline tests, package, diff and full message lint. The executor reported 38,703 bytes of source and navigation, or 42,332 including the TDD instructions. Record both; require bounded independent verification before merging, without reimplementing the correction or waiving the hard cap.
- **Decided by Dot, 2026-12-25 UTC:** Dot directly read the map and tickets 05 and 31 at `23095e6d555f01c1c86356e1d027a01ba9b843d0` and approved the separate 29-line, five-file correction. Tests and hard limits are unchanged.
- 2026-12-25 UTC — Both original reviewers cleared the findings on `f68b609b693535bce32784402c996585868bd4b3`. Independent verification used 27,991 bytes of substantive excerpts and navigation, 10,706 bytes of code fragments with no full code files read, and separately 7,068 bytes of procedural instructions and 344 bytes of package script excerpts. The merged patch at `c58eed7881996b212e0476a2fa34e71d8660350d` passed 38 focused, 438 regular and 31 offline tests, frozen install, package, diff and full message lint. No new full review or coverage waiver.
