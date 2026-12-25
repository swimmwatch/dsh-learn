# 35: Preserve the original before replacing unreadable last place

**What to build:** Reuse the guarded writer from 10 to acknowledge preservation of the entire prior unreadable last-place value before acknowledging the explicit whole replacement. These are separate native writes, not a transaction.

**Blocked by:** Direct approval of this split and verified integration of the first 10 slice, `ccf6c874f30170b11d665677de06b4d6321957a4`. Ticket 10 remains open until the Group 8 review.

**Group:** 8, proposed remaining slice of 10; not a new group or review round.

**Status:** needs-triage

**Budget:** The combined prototype measured 401 changed lines in six files; the first slice is 300 lines in three files. Measure the actual remaining patch against the integrated writer, not by subtracting prototype sizes. Hard limits remain 300 changed lines, six files, 10 full code reads, 40 KiB of documented inputs and 69 physical lines per production file.

## Inputs and paths

- [10](10-write-confirmed-records.md), lines 15–28; [spec D4–D5](../spec.md#implementation-decisions), lines 37–38; [native write scope](../spec.md#native-evidence-and-decision), lines 95–106; [preservation contract](../../../docs/contracts/entities/persistence.md#запись-поверх-нечитаемой), lines 103–141.
- Expected changes: `packages/learn/src/host/reading/storage/last-place-write.ts`, `packages/learn/src/host/storage/native-domain.ts` only as needed for the preservation schema, and `tests/integration/storage-last-place.test.ts`. Read only the required declarations of the existing writer and native temporary fixture. The saved `full-ticket-reference.patch` is prototype evidence, not a patch to apply as-is over the writer.

## Acceptance criteria

- [ ] An explicitly supplied valid and course-owned whole replacement of unreadable last place uses the existing fence and writer. The strict `set_aside_records` write preserves the entire prior raw value and is acknowledged before replacement. Never overwrite an unreadable course this way or delete a preserved value.
- [ ] Temporary SQLite reopen shows the new last place and its preserved original after success; preservation failure causes no overwrite; replacement failure leaves the old last place and the acknowledged preserved value intact. Keep native outcome and unknown-state semantics; no simulated rollback, generic transaction, product service or duplicate sequence for 14.
- [ ] Run frozen install, full `check`, package, diff and message lint at unchanged thresholds. Keep red/green and prototype evidence. One full group review after integration of both 10 and 35. No real data, standalone stand, production assembly or Group 9.
