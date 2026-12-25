# 32: Prove a portable native SQLite record reopen

**What to build:** Make the Group 6 native domain test portable after a frozen install and prove that its version-1 schema accepts raw JSON without rewriting occupied keys or values.

**Blocked by:** 01, 05 and 06, verified on `d67732e298bad5c852128f5964ad2a658fc33a21`, and direct approval of this split.

**Group:** 6, approved prerequisite to 08; not a new group or a dependency-only slice.

**Status:** resolved

**Design:** N/A.

**Budget:** Four files and an estimated 100–125 changed lines, including 17 measured manifest and lockfile additions. Measure the actual diff; hard limits are unchanged: 300 changed lines, six files, 10 full code reads and 40 KiB of documented inputs.

## Inputs and paths

- [08](08-read-and-classify-records.md), lines 15–28; [spec D3–D4](../spec.md#implementation-decisions), lines 36–37; [native API evidence](../../dsh-learn-roadmap/issues/54-safe-storage.md#facts-from-the-project), lines 162–167. Verify the pinned installed declarations and behavior in the bounded fixture.
- Expected changes: root `package.json`, `pnpm-lock.yaml`, `packages/learn/src/host/storage/native-domain.ts` and `tests/integration/storage-record-reads.test.ts`. Make the test the first real consumer of the exact `@deepseek-ai/dsh-storage-domain` `0.3.0-rc.4` dev dependency. No absolute host paths, emulation, extra install step or production assembly.

## Acceptance criteria

- [x] After a frozen install, mount the real Cordis storage, SQLite backend and domain facility using an owned temporary database. Reopen version 1 of `dsh_learn`; the native schema accepts any JSON value without coercion or stripping keys. Exercise `null`, an occupied `__proto__` key and an own nested field with that name as inert data. No product writes: use only isolated fixture setup.
- [x] Run full `check`, package, diff and message lint without changing coverage floors or CI. Preserve prototype and final logs. No stand, real data, application operation or Group 7.
- [x] The remaining 08 slice uses the same native seam: strict envelope and injected feature contracts, ownership and raw row preservation, classification and in-memory translation, typed dependent-item errors and `not-open` failures. Record evidence together and close Group 6 only after both slices and the one group review.

## Comments

- **Decided by Dot:** Directly approved the four-path prerequisite at `79fe9a7cf63416add367f42bf0f6a49cf9b1cd3c` without changing original acceptance or limits.
- Implemented in `517990887fe54a6cbcdd0267d538c7f70aee7059`: 128 changed lines across four paths. The pinned MIT domain dependency is test-only and the production archive was byte-identical to baseline. Temporary native SQLite preserved raw JSON across reopening. Integrated checks passed 439 regular and 31 offline tests; see [08](08-read-and-classify-records.md) and [33](33-classify-native-storage-open-failures.md) for the final evidence.
