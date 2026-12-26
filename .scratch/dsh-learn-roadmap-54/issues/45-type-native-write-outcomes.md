# 45: Separate native write outcomes from transport errors

**Group:** Final Task review correction, slice 4 of 4.

**Status:** resolved

**Blocked by:** Verified [44](44-report-required-version-on-read.md) and Dot's approval of the split.

**Inputs:** [Task 54](../../dsh-learn-roadmap/issues/54-safe-storage.md), lines 124–143; [spec](../spec.md), D4 and lines 101–105, 114; [architecture](../../../docs/ARCHITECTURE.md), line 60.

**Measured draft:** 104 changed lines (+56/−48), five paths: `packages/learn/src/host/storage/{record-writer,store-write-errors}.ts` and `tests/integration/{host-service,storage-last-place,storage-record-writes}.test.ts`. A temporary test assertion from slice 42 is replaced here, so the sum of slice changes exceeds the final prototype diff by two lines.

## Acceptance criteria

- [x] Native write failures and fence refusals use neutral typed errors. An unknown write is distinct from an ordinary read failure even when they share the documented reason. Preserve quarantine, correlation, acknowledgement and no-retry behavior.
- [x] Built-Host proof covers a known required version in both a `record-newer` read and a refused write, and preserves compatible reads and writes for an unrelated healthy course. No new public transport, endpoint, data migration or recovery.
- [x] Independently pass frozen install, full `check`, package, diff and full message lint. Compare the final tree with the preserved prototype and have the original final reviewers verify only their findings. Stand, product check and PR remain outside this correction.

## Comments

- Passed separately and on the Task branch at exact code commit `81c475a5302a0384223888e83a7d669d257d73fb`: 104 lines in five files for this slice, 500 regular and 31 offline tests, 345/345 branches, frozen install, package, diff and all 87 full non-merge commit messages. Production matches the prototype byte for byte; the only other changes are the published plan and additional tests from 42 and 43.
- Both original final reviewers cleared all three blockers by targeted recheck. Two nonblocking Standards findings remain documented: the last-place preservation guard spans feature and common storage, and the generation tooling does not fingerprint strict stamp and preservation payload shapes. Keep the existing guard; revisit these points when changing the affected ownership or schemas. No new full review, stand, product check or PR.
