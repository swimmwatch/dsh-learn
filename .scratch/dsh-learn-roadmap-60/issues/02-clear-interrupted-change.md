# 02: Free a readable interrupted change number

**What to build:** Run numbered recovery for a known course, removing only confirmed, out-of-force change rows that are readable. Leave ambiguous rows and block that course's next change, rather than discarding evidence. This slice is exercised against the native store, not registered at startup yet.

**Blocked by:** None (merged Task 54).

**Status:** resolved

**Kind:** Implementation, D5/T4 (COURSE-82, 89–93, 101, 103; adaptation 21).

**Inputs:** [Spec D5](../spec.md#implementation-decisions), line 38; [startup and damage](../../../docs/contracts/entities/persistence.md#порядок-при-старте), lines 278–300; [version numbers](../../../docs/contracts/entities/persistence.md#номера-версий), lines 320–340. Code: [change inventory](../../../packages/learn/src/host/authoring/storage/course-inventory.ts), lines 10–11 and 32–49; [existing fence](../../../packages/learn/src/host/storage/generation-fence.ts), lines 18–42; [native acknowledgement wrapper](../../../packages/learn/src/host/storage/store-write-errors.ts), lines 22–49.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/authoring/storage/recover-course-changes.ts`, `H/storage/record-writer.ts`, `I/recover-course-changes.test.ts`, this record. Estimate: 4 files, 210–255 changed lines, up to 7 full code reads. Fit any acknowledged guarded delete extension in the existing owner/file limits; do not broaden mutation to arbitrary rows.

- [x] With a readable authoritative course at N, remove only its readable interrupted `course_changes` above N through the same native store, with confirmed deletion; retain rows through N and all plan/composition/content version keys.
- [x] A damaged unrelated step with known ownership does not block numbered recovery; a damaged target is left untouched for 04. Unreadable course, newer record, unknown scope or failed deletion cannot yield a writable course; a compatible read still returns the prior view.
- [x] Repeating the successful pass changes nothing. No unrelated data, physical files or later Task's numbered rows are mutated.

## Comments

- 2026-12-26 — Original `1030cb0607a78c1322da0e2c89c1d7f323d3ddce`: 5 code/test files, 287 changed lines (+282/−5), versus the ticket estimate of 4 files including this record and 210–255 lines. The native acknowledgement helper was reused instead of adding a generic delete in the record writer; the Reading binder includes last-place rows in the fence. Write set: `packages/learn/src/host/{authoring/storage/recover-course-changes,reading/index,reading/storage/course-inventory,storage/store-write-errors}.ts`, `tests/integration/recover-course-changes.test.ts`.
  - The initial native regressions failed as expected; 5 focused cases passed after implementation. `02-check-1` exited 1 at 99.71% branches; `02-check-2` exited 0 with 506 tests plus 31 offline stand tests and 100% branches. No coverage threshold changed.
- 2026-12-26 — Preservation fence correction `3f89dbdd31d35f9ad772941268212b32c8169255`: 5 files, 112 changed lines (+93/−19), within the bounded correction allowance of 6 code/test files and 300 lines. Write set: `packages/learn/src/host/{authoring/storage/recover-course-changes,reading/storage/course-writer,storage/record-reader,storage/set-aside-record}.ts`, `tests/integration/recover-course-changes.test.ts`. Four of six new native cases failed before correction; all 11 focused cases passed after it. Reopen confirmed that blocked rows and preservation evidence stayed unchanged and a newer row for a known different course did not block recovery. The aggregate for the first two corrections passed with 525 tests plus 31 offline stand tests, 397/397 branches, exit 0, after the intermediate review-fix coverage failure was addressed without changing the threshold.
- 2026-12-26 — The targeted Spec and Standards rechecks at `3f89dbdd31d35f9ad772941268212b32c8169255` closed the preservation fence finding; Standards also accepted reuse of the last-place binder. The integrator inspected the final diff with no blocker; no new full review. Damaged-target preservation and startup wiring remain outside this slice. Final integration on `8c338102ad0617866709853446cced7090a1fef1`: `pnpm run check` passed 526 tests plus 31 offline stand tests, 389/389 branches; `pnpm run check:package` and `git diff --check` passed. All exited 0; separate stdout, stderr and exit evidence is in `.local/task-runs/dsh-learn-roadmap-60/group-1-final/`.
