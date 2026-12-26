# 10: Capture and clean proven startup leftovers

**What to build:** After the ordered recovery stages, capture candidates from the known managed placement before readiness, then run step 6 after readiness using 08. Ownership evidence must survive step 2: a reusable change number alone and an absent current pointer are not proof. Retain anything whose provenance, eligibility or readability is unclear.

**Blocked by:** [08](08-protect-referenced-files.md), [09](09-publish-course-content.md) (needs the authoritative publication path and its live records for capture/race proof).

**Status:** ready-for-agent

**Kind:** Implementation, D5/D6/T4 (COURSE-82, 91, 101, 103; adaptations 21/22).

**Inputs:** [Spec D5/D6/T4](../spec.md#implementation-decisions), lines 38–39, 51; [leftovers](../../../docs/contracts/entities/persistence.md#что-считается-остатком), lines 244–262; [startup](../../../docs/contracts/entities/persistence.md#порядок-при-старте), lines 278–300; [fence](../../../packages/learn/src/host/storage/generation-fence.ts), lines 18–42. Read the capture/use and removal contracts in 06/08 and only the managed placement declarations in 01.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/storage/startup-recovery.ts`, `H/reading/storage/course-leftover-inventory.ts`, `H/reading/index.ts`, `H/index.ts`, `I/startup-course-leftovers.test.ts`, this record. Estimate: 6 files, 240–290 changed lines, up to 8 full code reads. Compose only along the 06 handoff; use its existing lifetime and do not duplicate open/close control.

- [ ] Capture only proven owned leftovers before first response, including incomplete temporary files and finalized orphans without metadata where ownership is provable. Keep hidden version rows, saved work, unmanaged files and unknown/unreadable evidence; do not treat absent metadata alone as proof.
- [ ] Remove in the background through 08 with current eligibility rechecked at deletion. A file newly staged after capture, or a candidate now needed by a concurrent course write, is not removed. Verify before/after queries against the same temporary store, not a duplicated mock scanner.
- [ ] Stop or drain background removals at disposal using the same store lifetime. Step 2 and compatible reads retain their behavior. The two-build policy proof and actual process kill matrix remain in 12/13.
