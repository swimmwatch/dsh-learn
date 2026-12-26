# 02: Free a readable interrupted change number

**What to build:** Run numbered recovery for a known course, removing only confirmed, out-of-force change rows that are readable. Leave ambiguous rows and block that course's next change, rather than discarding evidence. This slice is exercised against the native store, not registered at startup yet.

**Blocked by:** None (merged Task 54).

**Status:** ready-for-agent

**Kind:** Implementation, D5/T4 (COURSE-82, 89–93, 101, 103; adaptation 21).

**Inputs:** [Spec D5](../spec.md#implementation-decisions), line 38; [startup and damage](../../../docs/contracts/entities/persistence.md#порядок-при-старте), lines 278–300; [version numbers](../../../docs/contracts/entities/persistence.md#номера-версий), lines 320–340. Code: [change inventory](../../../packages/learn/src/host/authoring/storage/course-inventory.ts), lines 10–11 and 32–49; [existing fence](../../../packages/learn/src/host/storage/generation-fence.ts), lines 18–42; [native acknowledgement wrapper](../../../packages/learn/src/host/storage/store-write-errors.ts), lines 22–49.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/authoring/storage/recover-course-changes.ts`, `H/storage/record-writer.ts`, `I/recover-course-changes.test.ts`, this record. Estimate: 4 files, 210–255 changed lines, up to 7 full code reads. Fit any acknowledged guarded delete extension in the existing owner/file limits; do not broaden mutation to arbitrary rows.

- [ ] With a readable authoritative course at N, remove only its readable interrupted `course_changes` above N through the same native store, with confirmed deletion; retain rows through N and all plan/composition/content version keys.
- [ ] A damaged unrelated step with known ownership does not block numbered recovery; a damaged target is left untouched for 04. Unreadable course, newer record, unknown scope or failed deletion cannot yield a writable course; a compatible read still returns the prior view.
- [ ] Repeating the successful pass changes nothing. No unrelated data, physical files or later Task's numbered rows are mutated.
