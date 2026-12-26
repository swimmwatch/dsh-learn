# 10: Confirm guarded writes and preserve unreadable last place

**What to build:** A single valid record becomes visible only after a confirmed write; a failed write preserves the previous confirmed result and replacement of an unreadable last place preserves the original.

**Blocked by:** 09 (generation and ownership fence, including 08's read classification).

**Group:** 8

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 6 files, about 285 edited lines; at most 8 full code reads.

## Inputs

- [Spec, D4–D5 and Acceptance 3–4](../spec.md#implementation-decisions), lines 37–38 and 70–71; [replacement and preserved-value record](../../../docs/contracts/entities/persistence.md#запись-поверх-нечитаемой), lines 103–132, and [check/translation](../../../docs/contracts/entities/persistence.md#новый-вид-записи), lines 134–141.
- [Task states and error contract](../../dsh-learn-roadmap/issues/54-safe-storage.md#business-logic), lines 68–83, 115–130 and 165–167; [typed error details](../../../docs/contracts/conventions.md#подробности-ошибок), lines 267–278. Use existing native `put` acknowledgement, the existing service fault seam, and 08/09 contracts.

## Expected changes

`packages/learn/src/host/storage/record-writer.ts`, `packages/learn/src/host/storage/store-write-errors.ts`, `packages/learn/src/host/storage/native-domain.ts`, `packages/learn/src/host/reading/storage/last-place-write.ts`, `tests/integration/storage-record-writes.test.ts`, `tests/integration/storage-last-place.test.ts`. Keep the guarded last-place write in feature storage for 14's real write-scope adapter. No native handle in the later service interface; 14 builds on the same writer instead of duplicating sequencing or exposing a generic transaction.

## Acceptance criteria

- [x] A strict, course-owned record is durable after reopen and is visible only after backend acknowledgement. Invalid or unsafe writes reach no mutator; a course with any newer record is read-only while a compatible unrelated course remains writable.
- [x] Actual full SQLite and ordinary backend failure return the documented `write-failed` reason with prior confirmed state intact. Exercise backend `unknown-state` at the service boundary: transition to `read-failed` until reload, with no blind retry or added transaction.
- [x] An explicitly supplied whole replacement of an unreadable last place first persists the entire prior raw value in strict `set_aside_records`; failure of that write prevents overwrite. If the second write fails, the old last place remains. Never overwrite an unreadable course record this way or delete a preserved value.

## Pinned references

- [Persistence failure handling](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/infra/db/utils/transactions.py)
- [Known and unknown native outcomes](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/db/transaction/manager_test.go)

## Comments

- 2026-12-25 UTC — The combined prototype measured 401 changed lines across six files. The locally verified first slice `ccf6c874f30170b11d665677de06b4d6321957a4` contains guarded writes and native error handling (300 changed lines in three files; 458 regular and 31 offline tests passed). The prototype and its logs remain local. [Proposed slice 35](35-preserve-unreadable-last-place.md) keeps the remaining preservation acceptance; do not close 10 before both slices and the group review pass.
- The first slice was integrated at `131dca9931f503db431d0ee0fc906099a5b3e9fe`. Native temporary SQLite tests confirmed acknowledgement, `SQLITE_FULL` and ordinary failure with prior state intact after reopening, and `unknown-state` mapping to `read-failed` without retry. [35](35-preserve-unreadable-last-place.md) and [36](36-fix-last-place-write-boundary.md) complete the preservation criteria. The original reviewers cleared the blocking findings; no production assembly or new transaction was introduced.
