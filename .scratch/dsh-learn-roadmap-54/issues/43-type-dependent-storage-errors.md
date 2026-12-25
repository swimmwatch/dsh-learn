# 43: Type dependent storage errors without transport

**Group:** Final Task review correction, slice 2 of 4.

**Status:** resolved

**Blocked by:** Verified [42](42-diagnose-existing-generation.md) and Dot's approval of the split.

**Inputs:** [spec](../spec.md), D4–D5 and line 114; [architecture](../../../docs/ARCHITECTURE.md), line 60. Use the existing prototype hunks, not a new error framework.

**Measured draft:** 60 changed lines (+35/−25), six paths: `packages/learn/src/host/storage/{generation-fence,record-read-errors}.ts` and `tests/integration/{host-service,storage-last-place,storage-record-reads,storage-record-writes}.test.ts`.

## Acceptance criteria

- [x] Dependent storage errors are internally typed and preserve their documented reasons and safe advice. Forward known generation release metadata without introducing transport conversion or changing the fence.
- [x] Preserve the focused regressions and independently pass frozen install, full `check`, package, diff and full message lint. No stand, endpoint or PR.

## Comments

- Passed separately at `2f58acb36358b05a327cbd87080b90a82b5cfe31`: 70 lines in six files, 500 regular and 31 offline tests, 351/351 branches, frozen install, package, diff and message lint. Extra test assertions verify known and unknown version advice. Production matches the prototype and neither the fence nor transport ownership changed. The original Standards reviewer cleared the typed-error finding on the final chain.
