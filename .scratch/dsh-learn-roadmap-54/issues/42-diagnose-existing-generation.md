# 42: Diagnose missing or damaged existing generation stamps

**Group:** Final Task review correction, slice 1 of 4.

**Status:** resolved

**Blocked by:** Dot's direct approval of this measured split.

**Inputs:** [Task 54](../../dsh-learn-roadmap/issues/54-safe-storage.md), lines 99 and 124–130; [spec](../spec.md), D4–D5 and line 114; [architecture](../../../docs/ARCHITECTURE.md), line 60. The reviewed baseline is `536377a9cf9226dc978cd7b4c4eb412335fc9857` against `origin/main` `88fe0db79fbf04bb8c7aef9af4c92f9a84783407`.

**Measured draft:** 139 changed lines (+102/−37), six paths: `packages/learn/src/host/storage/{native-domain,private-store,store-error}.ts` and `tests/integration/{host-service,storage-last-place,storage-medium-errors}.test.ts`.

## Acceptance criteria

- [x] Native Host reports missing or damaged generation stamps in existing stores using safe metadata. It does not repair or stamp an unknown store or warn for legitimate fresh creation. Compatible reads and the write fence remain intact.
- [x] Return a neutral typed error at the native open boundary, without a new public transport or endpoint. Preserve existing startup and SQLite regressions.
- [x] Independently pass frozen install, full `check`, package, diff and full message lint under unchanged limits. Retain the prototype and all earlier check logs.

## Comments

- The complete local prototype `a7ca2879807cf3f7a732bcb74d50cf2de87a6610` passed 499 regular and 31 offline tests (345/345 branches), but its net diff is 337 lines in 17 files. The four slices are measured against source hunks; none has passed independent full checks yet. Together they are intended to reproduce the exact prototype tree. Original final reviewers recheck their findings only after all slices pass. The original Spec review exceeded the input budget; use narrow targeted evidence instead of repeating it. No step 6, stand or PR.
- **Decided by Dot:** Approved the four-slice plan at `74cec5274ce424c8d5768da8ba39f0c86834ce41`. This slice passed separately at `760d10014fc9de00606589c4d54760bbd851eb5c`: 141 lines in six files, 499 regular and 31 offline tests, 347/347 branches, frozen install, package, diff and message lint. Two extra test lines verify the neutral error class on native open failure. The original Spec reviewer confirmed safe diagnostics, intact stamps and fences, and no warning for fresh creation on the final chain.
