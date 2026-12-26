# 07: Queue and publish a course metadata change

**What to build:** Publish one actual, supported metadata-only course change as a first consumer of the per-course operation scope. Under that queue check the fresh basis and numbered recovery eligibility, write the change row, then the deciding course row through typed ports. No general CRUD/worker port and no transport.

**Blocked by:** [06](06-order-startup-recovery.md).

**Status:** resolved

**Kind:** Implementation, D1/D3/D4/T1 (COURSE-49, 89–94; adaptations 21/22).

**Inputs:** [Spec D1/D3/D4/T1](../spec.md#implementation-decisions), lines 34, 36–37, 48; [native write scope](../../../docs/ARCHITECTURE.md#native-write-scopes), lines 64–68; [concurrent changes](../../../docs/contracts/conventions.md#одновременные-изменения), lines 443–460; [operation context](../../dsh-learn-roadmap-54/issues/22-track-worker-operation-context.md#dsh-learn-adaptation), lines 13–19. Code: [guarded writer](../../../packages/learn/src/host/storage/record-writer.ts), lines 38–64; [native scope example](../../../packages/learn/src/host/reading/storage/last-place-write.ts), lines 37–68; 06's startup eligibility boundary.

**Design:** N/A — no screen, state ID or snapshot.

**Original slice:** `H/storage/course-write-queue.ts` (38 lines), `H/authoring/service/change-course.ts` (57), `H/authoring/service/course-publication-port.ts` (28), `tests/host/authoring/change-course.test.ts` (177): four files, 300 added lines. The exact candidate `f19beba134b446b36d07e16528a65abdb939cec6` at base `452897852e5621694f0cca1266d801174007c2bc` was retained and later integrated. Native completion and temporary SQLite evidence are in [18](18-adapt-native-course-publication.md); composition remains in 09.

- [x] Two operations on the same course cannot interleave. A stale basis refuses before writes; a permitted unbased operation sees the prior applied result. A different course progresses while one waits in an operation; learner waiting is outside the queue.
- [x] Reject unavailable or unsafe state before dispatching a publication. In the queue clear a known interrupted number before reuse or refuse; never overwrite a still-occupied higher key. Acknowledged change plus deciding row results in the new visible number; unrelated records and previous visible history remain unchanged.
- [x] Queued or between-write cancellation stops the next dispatch; late abort awaits the deciding acknowledgement. Scope releases on refusal, cancellation, error and disposal. A confirmed-only internal announcement is after scope release; a failing observer does not reverse success. Verify dispatch/order through typed fakes; leave SQLite fault classification to 11.

## Comments

- 2026-12-26 — Preserved exact passing local slice: `pnpm run check` 556 node/client + 31 offline, branches 555/555, exit 0; frozen install, diff check and full commit message lint also passed. Earlier full runs failed at TS1294, lint and 99.45% branch coverage, then passed without changing gates. Historical inputs were 39,348 targeted document bytes plus 6,676 neighboring bytes (46,024 if all counted, over 40 KB; no waiver), 51,456 procedural bytes separately, 2,301 installed API bytes and seven full plus three near-full code reads. The uncommitted native draft is not gated evidence. See [split and remaining approval](../map.md#group-4-bounded-split).
- 2026-12-26 (UTC) — Resolved with 08 and 18. The rename snapshots the request at admission, refuses a known unavailable store before entering the queue, and rechecks availability after waiting. The typed-fake regressions show mutation of a queued caller's input cannot change the admitted operation and that neither unavailability path dispatches a write. Native publication and refusal are proved separately by 18. See [Group 4 outcome](../map.md#group-4-outcome) for review and fresh verification.
