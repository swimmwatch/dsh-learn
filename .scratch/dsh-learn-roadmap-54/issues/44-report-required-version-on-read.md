# 44: Report the required version when reading a newer record

**Group:** Final Task review correction, slice 3 of 4.

**Status:** resolved

**Blocked by:** Verified [43](43-type-dependent-storage-errors.md) and Dot's approval of the split.

**Inputs:** [Task 54](../../dsh-learn-roadmap/issues/54-safe-storage.md), lines 128 and 143; [spec](../spec.md), D4.

**Measured draft:** 36 changed lines (+26/−10), six paths: `packages/learn/src/host/reading/{index,service/last-place,storage/course-writer,storage/last-place-repository}.ts`, `tests/host/reading/last-place-service.test.ts` and `tests/integration/storage-last-place.test.ts`.

## Acceptance criteria

- [x] The actual last-place read port includes the known required plugin version in `record-newer`, with generic advice only if that version is unknown. Preserve typed outcomes and compatible reads. The combined built-Host read/write version regression belongs to [45](45-type-native-write-outcomes.md).
- [x] Independently pass frozen install, full `check`, package, diff and full message lint. No stand, endpoint or PR.

## Comments

- Passed separately at `ab77c52e423b5ebbde4ca203d682fc387cec57bb`: 36 lines in six files, 500 regular and 31 offline tests, 351/351 branches, frozen install, package, diff and message lint. The original Spec reviewer confirmed known version advice and the unknown-version fallback on the final chain.
