# 33: Classify native storage opening failures

**What to build:** On the portable native boundary from 32, report unreadable media, incompatible domain version and non-JSON rows as `not-open`, never as missing records.

**Blocked by:** Approved 32 and direct approval of this split. Verify and integrate the bounded reader candidate from 08 before building on that reader. Neither ticket requires closing 08 before the group review.

**Group:** 6, proposed split of the remaining 08 acceptance.

**Status:** needs-triage

**Budget:** The combined prototype measured 347 changed lines in five files. Preserve its evidence, not its unchecked patch. Measure this slice independently against the verified reader base; hard limits are 300 changed lines, six files, 10 full code reads and 40 KiB of documented inputs.

## Inputs and paths

- [08](08-read-and-classify-records.md#acceptance-criteria), lines 24–28; [spec D4](../spec.md#implementation-decisions), line 37; [native API evidence](../../dsh-learn-roadmap/issues/54-safe-storage.md#facts-from-the-project), lines 164–167; [32](32-prove-portable-native-record-reopen.md) and the existing owned temporary SQLite fixture. Verify exact installed API excerpts and fixture status before reuse.
- Keep `tests/integration/storage-medium-errors.test.ts` and changes at the native open/error boundary only. Reuse an existing lint-compliant test seam or a narrow owned fixture for invalid bytes; the experimental `node:sqlite` import failed lint and must not be copied as-is. No lint suppression, new dependency or production assembly.

## Acceptance criteria

- [ ] Real temporary SQLite cases prove all three `not-open` outcomes without treating a failed open as an absent row or logging stored values. Fixture setup only; no real data, course-domain assembly or product writes.
- [ ] Frozen install, full `check`, package, diff and message lint pass at unchanged thresholds. Keep the failed full prototype, focused regression evidence and final logs. One full group review after 32, 08 and 33; no stand or Group 7.

## Comments

- 2026-12-25 UTC — The reader candidate passed 440 regular and 31 offline tests, package, diff and full message lint locally, with 176 of 176 branches. The executor reported at least 44,678 bytes of substantive inputs and navigation, outside the hard cap. Require independent bounded verification rather than a waiver or implementation restart.
