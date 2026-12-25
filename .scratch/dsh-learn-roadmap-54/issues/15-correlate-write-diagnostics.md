# 15: Correlate actual write outcomes in native diagnostics

**What to build:** The maintainer can match one internal last-place write invocation to its outcome without exposing learner data, paths or native error payloads.

**Blocked by:** 14 (native write scope and typed outcomes).

**Group:** 11

**Status:** ready-for-agent

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 3 files, about 135 edited lines; at most 5 full code reads.

## Inputs

- [Task acceptance](../../dsh-learn-roadmap/issues/54-safe-storage.md#acceptance-criteria), line 143; [spec diagnostics](../spec.md#native-evidence-and-decision), lines 99–104; [architecture](../../../docs/ARCHITECTURE.md#code-rules-and-enforcement), lines 58–68. Use ticket 14's typed completion seam and existing DSH logging conventions.

## Expected changes

`packages/learn/src/host/reading/storage/last-place-transaction.ts`, `packages/learn/src/host/storage/write-operation.ts`, `tests/integration/storage-last-place.test.ts`. Keep the diagnostic at the real native adapter, not in the service or a new logging package.

## Acceptance criteria

- [ ] Capture safe invocation/outcome metadata from the actual adapter, with matching opaque correlation per invocation and distinct values for independent invocations. No record payload, caught error body, filesystem path, credential or persisted correlation value.
- [ ] Test confirmed success, refusal or cancellation, and unknown outcome at the existing adapter seam. Diagnostics do not change the result, add a retry, or turn a committed success into a failure.

## Pinned references

- [Structured logging implementation](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/logging/logging.go)
- [Safe structured diagnostic rules](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/docs/engineering/logging.md)
- [Correlation at a real boundary](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/httpserver/middleware.go)
