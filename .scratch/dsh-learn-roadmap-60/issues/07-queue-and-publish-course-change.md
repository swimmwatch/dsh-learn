# 07: Queue and publish a course metadata change

**What to build:** Publish one actual, supported metadata-only course change as a first consumer of the per-course operation scope. Under that queue check the fresh basis and numbered recovery eligibility, write the change row, then the deciding course row through typed ports. No general CRUD/worker port and no transport.

**Blocked by:** [06](06-order-startup-recovery.md).

**Status:** ready-for-agent

**Kind:** Implementation, D1/D3/D4/T1 (COURSE-49, 89–94; adaptations 21/22).

**Inputs:** [Spec D1/D3/D4/T1](../spec.md#implementation-decisions), lines 34, 36–37, 48; [native write scope](../../../docs/ARCHITECTURE.md#native-write-scopes), lines 64–68; [concurrent changes](../../../docs/contracts/conventions.md#одновременные-изменения), lines 443–460; [operation context](../../dsh-learn-roadmap-54/issues/22-track-worker-operation-context.md#dsh-learn-adaptation), lines 13–19. Code: [guarded writer](../../../packages/learn/src/host/storage/record-writer.ts), lines 38–64; [native scope example](../../../packages/learn/src/host/reading/storage/last-place-write.ts), lines 37–68; 06's startup eligibility boundary.

**Design:** N/A — no screen, state ID or snapshot.

**Expected files:** `H/storage/course-write-queue.ts`, `H/authoring/service/change-course.ts`, `H/authoring/storage/course-publication.ts`, `I/course-metadata-publication.test.ts`, `tests/host/authoring/change-course.test.ts`, this record. Estimate: 6 files, 255–295 changed lines, up to 9 full code reads. Native composition of the complete operation lands in 09; this slice exercises real injected adapters in a temporary native store.

- [ ] Two operations on the same course cannot interleave. A stale basis refuses before writes; a permitted unbased operation sees the prior applied result. A different course progresses while one waits in an operation; learner waiting is outside the queue.
- [ ] Reject unavailable or unsafe state before dispatching a publication. In the queue clear a known interrupted number before reuse or refuse; never overwrite a still-occupied higher key. Acknowledged change plus deciding row results in the new visible number; unrelated records and previous visible history remain unchanged.
- [ ] Queued or between-write cancellation stops the next dispatch; late abort awaits the deciding acknowledgement. Scope releases on refusal, cancellation, error and disposal. A confirmed-only internal announcement is after scope release; a failing observer does not reverse success. Verify dispatch/order through typed fakes; leave SQLite fault classification to 11.
