# 11: Prove native refusal and unknown write outcomes

**What to build:** Add offline integration evidence at the composed publication boundary for native rejection, ambiguity and late acknowledgement. Reuse the established SQLite fault seam; this is not a new error adapter or a substitute for the process-kill tests.

**Blocked by:** [09](09-publish-course-content.md).

**Status:** resolved

**Kind:** Offline evidence only, D4/T1–T2 (adaptations 21/22).

**Inputs:** [Spec D4/T2](../spec.md#implementation-decisions), lines 37, 49; [native write proof](../../dsh-learn-roadmap-54/spec.md#native-evidence-and-decision), lines 95–106; [native write fault seam](../../../tests/integration/storage-record-writes.test.ts), lines 109–169; [late abort prior art](../../../tests/integration/storage-last-place.test.ts), lines 188–245. Use only 09's composed entry point and the smallest fixture helpers.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `I/course-publication-outcomes.test.ts`, this record. Estimate: 2 files, 160–235 changed lines, up to 6 full code reads. Any missing production behavior requires correction of the owning slice, not a test workaround.

- [x] Real SQLite full and normal rejection at the deciding write report `write-failed` with the exact respective reason, keep the old active view, and leave earlier acknowledged rows as permitted leftovers rather than rolling them back.
- [x] Inject native `unknown-state` through the existing fault seam. Observe `storage-unavailable` / `read-failed`, no event, cleanup or second dispatch, and require a native reopen and fresh authoritative read. Do not claim a real rollback fault was induced.
- [x] A late cancellation after dispatch does not relabel an acknowledged deciding write; assert the persisted view after reopen. Do not duplicate the typed queue matrix from 07.

## Comments

- 2026-12-26 (UTC) — The five native cases cover actual SQLite full and ordinary backend refusal at the deciding write, injected uncertainty both before and after the write persists, and cancellation after the deciding acknowledgement. Known failures retain the prior active view and earlier acknowledged dependents. Both unknown outcomes refuse retry without redispatch, emit no confirmation event, preserve dependents and require native reopen; the authoritative view then matches the side of persistence. No real rollback fault was induced. Reopen also proves the acknowledged write wins over late cancellation.
- The outcome and history checks exposed reuse of a stale writer snapshot. The owning production binding now opens a fresh inventory at writer inspection, allocating new dependent versions without overwriting acknowledged history. Exact unchanged `bc530f5e173ca48351cbcd36c0ef98c905a5bf90`: 295 changed lines in two code/test files, one production path. The precise focused red run exited 1; the final five focused cases passed. Intermediate full checks exited 2 and 1; the final run passed (579 node/client + 31 offline, 713/713 branches, exit 0). The final integration retains the exact two-file tree. See the [Group 6 outcome](../map.md#group-6-outcome) for the read ledger and fresh integration checks.
