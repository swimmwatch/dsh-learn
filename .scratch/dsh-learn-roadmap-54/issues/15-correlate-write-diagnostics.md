# 15: Correlate actual write outcomes in native diagnostics

**What to build:** The maintainer can match one internal last-place write invocation to its outcome without exposing learner data, paths or native error payloads.

**Blocked by:** 14 (native write scope and typed outcomes).

**Group:** 11

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 3 files, about 135 edited lines; at most 5 full code reads.

## Inputs

- [Task acceptance](../../dsh-learn-roadmap/issues/54-safe-storage.md#acceptance-criteria), line 143; [spec diagnostics](../spec.md#native-evidence-and-decision), lines 99–104; [architecture](../../../docs/ARCHITECTURE.md#code-rules-and-enforcement), lines 58–68. Use ticket 14's typed completion seam and existing DSH logging conventions.

## Expected changes

`packages/learn/src/host/reading/storage/last-place-transaction.ts`, `packages/learn/src/host/storage/write-operation.ts`, `tests/integration/storage-last-place.test.ts`. Keep the diagnostic at the real native adapter, not in the service or a new logging package.

## Acceptance criteria

- [x] Capture safe invocation/outcome metadata from the actual adapter, with matching opaque correlation per invocation and distinct values for independent invocations. No record payload, caught error body, filesystem path, credential or persisted correlation value.
- [x] Test confirmed success, refusal or cancellation, and unknown outcome at the existing adapter seam. Diagnostics do not change the result, add a retry, or turn a committed success into a failure.

## Pinned references

- [Structured logging implementation](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/logging/logging.go)
- [Safe structured diagnostic rules](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/docs/engineering/logging.md)
- [Correlation at a real boundary](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/httpserver/middleware.go)

## Comments

- **Decided by Dot:** Used the existing feature adapter and shared write-error boundary instead of creating unused modules. The exact initial patch was independently verified; recorded evidence gives a conservative upper bound of 35,866 bytes of unique substantive documentation. The original measurements, first failures and reruns remain in the logs.
- Implemented in `ba62ff4b3c1036810a953754d6aa67490bb06e59`; `f3ab22d07c506a441e0ea34550ace1956a8bdf5a` isolates correlation ID generation failures. The Spec review found no issues. Standards confirmed that `a5a28ab71f3044cc3577d2755cb584771184d6c9` closes the test gap: a refused read and an unknown write share `read-failed` on the wire but remain distinct in diagnostics. Fixture duplication is nonblocking; no fixture API expansion or second full review.
- The final integrated code at `a5a28ab71f3044cc3577d2755cb584771184d6c9` changes 192 lines in three files. Frozen install, full `check` (480 regular and 31 offline), package, diff and all 72 full non-merge commit messages passed. No runtime wiring, stand or Group 12 work.
