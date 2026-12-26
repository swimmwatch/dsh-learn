# 24: Publish grouped prepared compositions under one deciding acknowledgement

**What to build:** Extend the existing typed authored input to its plan modules and an explicit set of prepared text modules. For the real sample shape, two distinct modules have text and one is unprepared. Use one scope and the existing ordered native protocol; no second queue, successive replacement publications presented as atomic, or new record kind. Keep row ownership with Authoring and Reading as it is now.

**Blocked by:** Verified passing [23](23-establish-internal-course-draft.md) on the Task branch ancestry and Dot's direct read of this plan. No dependency on independent 12 or 13.

**Status:** resolved

**Inputs:** [Spec D2/D3/D4/D7](../spec.md#implementation-decisions), lines 35–37, 40; [publication order](../../../docs/contracts/entities/persistence.md#порядок-записи), lines 166–177; [course authority](../../../docs/contracts/entities/course.md#courserecord), lines 195–215. Code: [typed authored input](../../../packages/learn/src/host/authoring/storage/authored-course-records.ts), lines 4–14, 21–32; [current preparations](../../../packages/learn/src/host/authoring/storage/authored-course-publication.ts), lines 28–67; [verified prerequisites](../../../packages/learn/src/host/authoring/storage/check-authored-course.ts), lines 39–50; [Reading composition](../../../packages/learn/src/host/reading/storage/authored-composition.ts), lines 29–67; [Reading step](../../../packages/learn/src/host/reading/storage/authored-step-content.ts), lines 31–58; [deciding authority](../../../packages/learn/src/host/authoring/storage/authored-course-authority.ts), lines 7–15, 21–45, 54–65. Inspect only the passing 23 handoff and relevant native fixture ranges.

**Design:** N/A — no screens, states or snapshots.

**Expected files (guide):** Existing authored input, preparation, prerequisite and deciding-record owners with focused tests. Reuse the Reading ports; extract a group helper only if the behavior needs one. Keep required repository lint and coverage checks.

- [x] Validate distinct prepared module identities belonging to the plan before any content writes. Stage and verify complete owned files and native metadata first, then acknowledge dependent rows, change and a single deciding course record. Unprepared plan modules have no current composition. Preserve reservations, prior published history, cancellation and unknown-ACK behavior.
- [x] Verify the exact three-module plan, two current compositions, both placements and refusal to commit on a later dependency failure with typed substitutes at the existing boundary. A failure points to the Authoring preparation, verification or authority owner. Reuse 09/19/21/22 evidence; 25 proves grouped application readback through the new in-process wiring.
- [x] Continue to support the existing one-module use without a parallel workflow. No sample content in production, no learning/agent operation, model, public API or actual stand.

**Decided by Dot:** 2026-12-26 12:42 MSK — test our group mapping and one deciding dispatch, not SQLite durability again. Apply the [standing test rule](../map.md#decided-by-dot-test-scope); no split solely for counts.

## Comments

- 2026-12-26 (UTC) — Resolved with exact `047018762e45646729d11f0143e65579160c0219`. The existing workflow publishes a three-module plan with two prepared compositions and both placements under one deciding ACK; invalid identity, late dependency refusal and cancellation leave no new authority. Focused 22/22; full 590 node/client + 31 offline, 774/774 branches, exit 0. The initial missing-pointer red and intermediate type, JSDoc and coverage failures are distinct from the final pass. See the [Group 7 outcome](../map.md#group-7-outcome).
