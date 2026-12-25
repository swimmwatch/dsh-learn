# 04: Validate an immutable plan version

**What to build:** An independently verifiable plan version retains its complete course-owned plan and source references without inventing fields or consulting live sources.

**Blocked by:** 03 (reuse scalar and course-field contracts).

**Group:** 4 (parallel with 06).

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 5 files, about 250 edited lines; at most 6 full code reads.

## Inputs

- [Spec, D3 and Acceptance 3](../spec.md#implementation-decisions), lines 36 and 70; [catalogue](../../../docs/contracts/entities.md#записи-хранилища), lines 57–62; [plan record/nested types](../../../docs/contracts/entities/course.md#planversionrecord), lines 355–389 and 400–479.
- [Source locator and references](../../../docs/contracts/entities/common.md#sourcelocator), lines 1101–1146; [invariants](../../../docs/contracts/entities/persistence.md#инварианты), lines 376–388 and 401–403; 03's reusable schemas and tests as needed.

## Expected changes

`packages/learn/src/host/authoring/storage/plan-version-record.ts`, `packages/learn/src/host/authoring/storage/planned-module.ts`, `packages/learn/src/host/authoring/storage/source-reference.ts`, `packages/learn/src/host/authoring/index.ts` (public feature boundary for 05), `tests/host/authoring/plan-version-record.test.ts`.

## Acceptance criteria

- [x] The full plan, nested modules, course defaults and source versions validate against their contracted keys and fields. Check same-record uniqueness, weights, point totals, workload, execution needs and source locator variants without coercion.
- [x] Reject missing, foreign and extra fields and mismatched course or version keys. Keeping plan snapshots does not publish a plan or assign any new authority to its proposed values.

## Comments

- 2026-12-25 UTC — Implemented in `5b4961565860bc0347edf60770ecaf0a67154a6c`. The 42 original tests brought the diff to 300 lines in five files. Spec's later-version flag finding was fixed and verified in [30](30-fix-plan-and-history-invariants.md). No cross-record draft check or publication.
