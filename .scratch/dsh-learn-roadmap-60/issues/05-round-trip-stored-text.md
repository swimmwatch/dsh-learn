# 05: Round-trip inline and file-backed StoredText

**What to build:** Read the exact full text through the internal text port after native reopen regardless of placement. For long text, finalize the file and acknowledge its immutable metadata using the existing typed write boundary before returning any reference.

**Blocked by:** [03](03-read-remove-owned-files.md).

**Status:** resolved

**Kind:** Implementation, D1/D2/T3 (Q59; COURSE-44–46, 86).

**Inputs:** [Spec D2/T3](../spec.md#implementation-decisions), lines 34–35, 50; [StoredText](../../../docs/contracts/entities/common.md#storedtext), lines 1021–1035; [Q59](../../../docs/business-logic/owner-questions.md#вопрос-59), lines 298–304. Code: [metadata parser](../../../packages/learn/src/host/reading/storage/course-file-record.ts), lines 27–53; [guarded writer](../../../packages/learn/src/host/storage/record-writer.ts), lines 38–64; bounded owned-file interfaces from 01/03.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/reading/storage/stored-text.ts`, `H/reading/storage/course-file-repository.ts`, `I/stored-text.test.ts`, this record. Estimate: 4 files, 230–275 changed lines, up to 7 full code reads.

- [x] Exactly 2,000 Unicode code points are inline and 2,001 file-backed, including astral characters. At reopen both round-trip byte-for-byte as text. Use canonical `length`, UTF-8 checksum and bounded excerpt; no input limit or preview substitution.
- [x] The guarded native metadata acknowledgement follows finalization and precedes exposure of the file-backed value. Failure does not expose a dangling value; the later cleanup path owns any leftovers.
- [x] A file missing or changed with the same length gives the typed whole-text error, not an excerpt. Do not repeat 03's range and path matrix.

## Comments

- 2026-12-26 — Original `196a12556c7127e274d4362821f3b5aef0ab1b79`: 284 changed lines in 3 code/test files, 38,493 unique document bytes. Passed 7/7 focused cases and 546 node/client + 31 offline tests, with 489/489 branches.
- 2026-12-26 — Correction `af7fbfea9d85694b4893c5449c1204d5195d430b`: 226 changed lines in 6 code/test files, at most 69 physical lines per changed production file; 39/39 focused cases. The native writer checks generation, layout and ownership before permanent staging; the existing guarded metadata acknowledgement still follows finalization and precedes returning the reference. The native SQLite reopen test reads persisted text of both kinds through the production parser. The shared schema owns the placement and excerpt limits. Missing or altered bytes still give a typed error, never a preview.
- 2026-12-26 — The original Standards and Spec reviewers closed their findings on the targeted recheck; making identical key construction a helper was left as an optional judgement. See the [Group 3 outcome](../map.md#group-3-outcome) for aggregate evidence and the correction document-input overage.

Whole-Task correction A — self-check:

| Rule | Code | Test |
| --- | --- | --- |
| D2/D4/D6, Task 60:78: verify final bytes first; expose the file-backed value only after metadata acknowledgement; retain evidence at both sides of that acknowledgement | `stored-text.ts`: return the value and separate retirement callback after `confirm`; rejected metadata never returns a value or retires the stage | `stored-text.test.ts`: `finalizes bytes before the native write and gates exposure on acknowledgement` (substituted native write) |
| D2/T3: the temporary/final pair is readable through the same bound placement; other hard-link aliases and damaged/missing data are still refused | `verified-course-file.ts`: accept a second link only when it is the matching managed temporary name; `read-course-file.ts` still verifies exact bytes and checksum | `host-service.test.ts`: `retires only the paired staging name and keeps a failed retirement readable` and existing `rejects escaped or mismatched placements and leaves external bytes untouched`; `stored-text.test.ts`: `returns a typed whole-text error for … bytes instead of the excerpt` |
