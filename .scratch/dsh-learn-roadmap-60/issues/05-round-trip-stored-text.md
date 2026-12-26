# 05: Round-trip inline and file-backed StoredText

**What to build:** Read the exact full text through the internal text port after native reopen regardless of placement. For long text, finalize the file and acknowledge its immutable metadata using the existing typed write boundary before returning any reference.

**Blocked by:** [03](03-read-remove-owned-files.md).

**Status:** ready-for-agent

**Kind:** Implementation, D1/D2/T3 (Q59; COURSE-44–46, 86).

**Inputs:** [Spec D2/T3](../spec.md#implementation-decisions), lines 34–35, 50; [StoredText](../../../docs/contracts/entities/common.md#storedtext), lines 1021–1035; [Q59](../../../docs/business-logic/owner-questions.md#вопрос-59), lines 298–304. Code: [metadata parser](../../../packages/learn/src/host/reading/storage/course-file-record.ts), lines 27–53; [guarded writer](../../../packages/learn/src/host/storage/record-writer.ts), lines 38–64; bounded owned-file interfaces from 01/03.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/reading/storage/stored-text.ts`, `H/reading/storage/course-file-repository.ts`, `I/stored-text.test.ts`, this record. Estimate: 4 files, 230–275 changed lines, up to 7 full code reads.

- [ ] Exactly 2,000 Unicode code points are inline and 2,001 file-backed, including astral characters. At reopen both round-trip byte-for-byte as text. Use canonical `length`, UTF-8 checksum and bounded excerpt; no input limit or preview substitution.
- [ ] The guarded native metadata acknowledgement follows finalization and precedes exposure of the file-backed value. Failure does not expose a dangling value; the later cleanup path owns any leftovers.
- [ ] A file missing or changed with the same length gives the typed whole-text error, not an excerpt. Do not repeat 03's range and path matrix.
