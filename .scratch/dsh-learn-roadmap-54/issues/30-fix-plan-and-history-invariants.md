# 30: Fix plan and course history review findings

**What to build:** Reject later plan versions that request the first-plan behavior, and don't count equal course rules as a change by themselves.

**Blocked by:** Integrated 04 and 06 at `23a5d29e3f6980406e1c7025e794222383fdc8f9` and direct review of this split.

**Group:** 4, approved residual review correction; no new review round.

**Status:** resolved

**Design:** N/A.

**Budget:** Four files and 20 changed lines on candidate `7f6c195986b647a8682d238ff9bbf694a6ea3194`. The original 04 used 300 lines in five files and 06 used 299 lines in six files. Counting the corrections with the respective originals gives 306 and 309 lines. Keep the tests; separate the correction without changing either acceptance or hard limits.

## Inputs and paths

- [Plan contract](../../../docs/contracts/entities/course.md#planversionrecord), line 386; [invariants](../../../docs/contracts/entities/persistence.md#инварианты), lines 401–403 and 421–422; [04](04-validate-plan-versions.md#acceptance-criteria) and [06](06-validate-course-history-and-metadata.md#acceptance-criteria), lines 24–27 each.
- Expected changes: `packages/learn/src/host/authoring/storage/plan-version-record.ts`, `packages/learn/src/host/authoring/storage/course-change-record.ts`, `tests/host/authoring/plan-version-record.test.ts`, `tests/host/authoring/course-change-record.test.ts`.

## Acceptance criteria

- [x] `withoutFullBase: true` remains valid for version 1 only. Reject the same flag with a matching later-version key. Do not query another record to determine draft history.
- [x] Equal before/after rules do not make an otherwise empty change valid. Keep valid initialization, unequal rules and changes with other actual differences.
- [x] Record focused red/green, full `check`, package, diff and message lint evidence; the original reviewers recheck their findings only. No filesystem access, publication, stand or later group.

The portability note on file names is not part of this correction: the stored contract requires an in-course relative path but does not define a portable filename format. The file owner must verify platform behavior before creating or resolving files; this ticket adds no filesystem operation.

## Comments

- **Decided by Dot, 2026-12-25 UTC:** Dot directly read the map and tickets 04, 06 and 30 at `fdbab83defee1e1f77b4b2197698cbd1932f2199` and approved the separate 20-line, four-file correction. Limits, acceptance and useful regression tests are unchanged.
- 2026-12-25 UTC — Both expected regressions failed before the fix and passed afterward. The original Standards and Spec reviewers checked `7f6c195986b647a8682d238ff9bbf694a6ea3194` without a new full review; no critical or major findings remain. Integrated at `0aa13d3a7d334c678e1b46d7d5384e23b26a7b56`: 89 focused, 400 regular and 31 offline tests passed; package, diff and full message lint passed.
