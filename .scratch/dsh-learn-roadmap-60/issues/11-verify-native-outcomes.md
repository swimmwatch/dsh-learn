# 11: Prove native refusal and unknown write outcomes

**What to build:** Add offline integration evidence at the composed publication boundary for native rejection, ambiguity and late acknowledgement. Reuse the established SQLite fault seam; this is not a new error adapter or a substitute for the process-kill tests.

**Blocked by:** [09](09-publish-course-content.md).

**Status:** ready-for-agent

**Kind:** Offline evidence only, D4/T1–T2 (adaptations 21/22).

**Inputs:** [Spec D4/T2](../spec.md#implementation-decisions), lines 37, 49; [native write proof](../../dsh-learn-roadmap-54/spec.md#native-evidence-and-decision), lines 95–106; [native write fault seam](../../../tests/integration/storage-record-writes.test.ts), lines 109–169; [late abort prior art](../../../tests/integration/storage-last-place.test.ts), lines 188–245. Use only 09's composed entry point and the smallest fixture helpers.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `I/course-publication-outcomes.test.ts`, this record. Estimate: 2 files, 160–235 changed lines, up to 6 full code reads. Any missing production behavior requires correction of the owning slice, not a test workaround.

- [ ] Real SQLite full and normal rejection at the deciding write report `write-failed` with the exact respective reason, keep the old active view, and leave earlier acknowledged rows as permitted leftovers rather than rolling them back.
- [ ] Inject native `unknown-state` through the existing fault seam. Observe `storage-unavailable` / `read-failed`, no event, cleanup or second dispatch, and require a native reopen and fresh authoritative read. Do not claim a real rollback fault was induced.
- [ ] A late cancellation after dispatch does not relabel an acknowledged deciding write; assert the persisted view after reopen. Do not duplicate the typed queue matrix from 07.
