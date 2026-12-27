# 11: Finish only confirmed course cleanup

**What to build:** Remove what the learner confirmed, report failed optional archives and resume a safe partial cleanup after interruption without reviving the course or touching unrelated data.

**Blocked by:** 10 — Decide a course deletion once (durable authority, and proven scope from 09).

**Status:** ready-for-agent

**Screens, state IDs, snapshots:** None. `deleting`, interrupted and absent are authority states; archive results are native action outcomes. [Task](../../dsh-learn-roadmap/issues/13-agent-course-tools.md) line 13.

## Inputs

- [Spec D6 and T4–T6](../spec.md#d6-durable-deletion-damaged-course-basis-and-recovery), lines 75–80, 95–97; [Task Data, testing and acceptance](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#data), lines 94–103, 121, 145–156, 183–186.
- [Deletion order/recovery](../../../docs/contracts/entities/persistence.md#удаление-курса), lines 229–240, 278–300; [deletion operation](../../../docs/contracts/creation-course.md#learn_discardcourse), lines 3983–4025; [outcome and failed conversation](../../../docs/contracts/entities/changes.md#confirmationoutcome), lines 656–687; [preservation and archive](../../../docs/business-logic/course-structure.md#удаление-курса), lines 499–530; [Task 60 recovery handoff](../../dsh-learn-roadmap/issues/60-write-and-recover.md#contract), lines 72–76, 96–108.
- Code inputs: `host/storage/startup-recovery.ts:4–10,34–67`, `host/storage/remove-course-file.ts:15–28`, `host/storage/verified-course-file.ts`, `host/reading/storage/bind-course-leftovers.ts`, 09's verified inventory and 10's typed decision. Native archive evidence is `dsh-workspace/lib/types/index.d.ts:243–266` as recorded in Preparation, line 174.

## Expected changes and tests

- `host/authoring/service/finish-course-deletion.ts`, `host/authoring/storage/cleanup-course-deletion.ts`, `host/authoring/tools/archive-course-conversation.ts` own the ordered effects, resumable step-1 callback and native archive adapter. Reuse existing managed file checks and startup step slot; 13 binds the callback and lifecycle in composition. Do not edit the unrelated leftovers worker or all stored conversations.
- `tests/host/authoring/finish-course-deletion.test.ts`: interruption/failure after each stage via typed substitutes; preservation/order failures change `finish-course-deletion.ts`. `tests/integration/course-deletion-recovery.test.ts`: ordinary real temporary-store cleanup with controlled restart boundaries (no new native failure probes), including real ownership classification and re-open; authority errors change `cleanup-course-deletion.ts`. A failure of the one normal native archive in the later product run changes `archive-course-conversation.ts`; the rest use substitutes.
- Estimate: 28–37 KB of documents, 6–8 code inputs; 285–350 lines across about 5 files. Keep the existing Task 60 primitives; no new OS/filesystem test mechanism.

## Acceptance criteria

- [ ] Clean up only from an acknowledged `courses` deletion or distinct approved damaged authority. On startup and under the existing store lifetime/queue, re-prove remaining scope and generation; absent verified entries are idempotent. No cleanup on a lone ordinary answer, refusal, unknown generation, unexpected owner or uncertain outcome.
- [ ] Block new course work at the decision, stop only that course's affected operations and ignore its late results. Clear the last panel selection only when it names this course. Remove only verified owned files/records; originals, other courses, shared facts/environments, exported packages and unchosen conversations remain. The deciding record goes last; no tombstone, resurrection or second confirmation application.
- [ ] Archive only explicitly selected, still eligible noncurrent conversations through the normal native call, before reporting their result when answering the tool. No `stopActivity`, history removal, hidden escalation or selection by default. Label it archive; return failed selections without cancelling the committed cleanup.
- [ ] Restart effects resume from the correct deciding record, including damaged authority, never a forged or undecided record. While cleanup is pending report `course-deleting` with the known safe failure reason; afterwards report `course-not-found`.

## Comments

- 2026-12-27 — Implemented the Authoring cleanup and startup step 1 adapter, with Reading-owned file removal. The normal decision now retains exact rows and bytes in `courses.deletion.proof`; the damaged decision retains its proved scope in the distinct confirmation. Generation 7 was appended without changing earlier history or digests. A legacy normal marker stays pending but grants no cleanup. No Host wiring, stand, live question, archive or model ran. The same-profile native archive signature and installed error classes were read locally after Context7 reported its quota limit.
- 2026-12-27 — Ticket self-check (D6 and T4–T6; Task Data, Testing, Acceptance; contract IDs below). The real recovery fixture uses only authored temporary storage; failure and archive cases use typed substitutes. Task 13's composition and the separate disposable product gate remain deferred; no live archive success is claimed.
- 2026-12-27 — Verification evidence is retained under `.local/task-runs/dsh-learn-roadmap-13/11/`, including first failures and exact HEAD, stdout, stderr and status for `final-check*`. The first aggregate caught a wrong return type in the synthetic native deletion substitute; it now returns the native boolean acknowledgement. The second caught an inherited diagnostic-fence fixture with the old current generation; its independent older/current/newer inputs now cover generation 7. Status stays `ready-for-agent` for independent review.

| Rule and source | Code | Check |
| --- | --- | --- |
| D6; Task Data; COURSE-59/67/73/95/96; persistence step 1 — only acknowledged `courses` or separate approved damaged authority; not an answer alone, no second application or tombstone | `course-deletion-decision.ts`, `cleanup-course-deletion.ts` | `recovery does not grant effects`, `damaged authority survives interruptions`, `startup finishes a native acknowledged deletion` |
| T5; Task 60 contract; COURSE-101/103/104 — re-prove known generation, exact remaining rows and bytes; absent known slots complete; mismatch or unknown is fail-closed | `deletion-scope-evidence.ts`, `course-deletion-inventory.ts`, `cleanup-course-deletion.ts`, `course-deletion-files.ts` | `unsafe new ownership and an ordinary answer`, `an unreadable authority at admission`, `interrupted row cleanup`, `a lost generation`, `requires a new generation` |
| COURSE-61/62/64–66/68/69; persistence steps 2, 4–6 — stop only course work and fence late results, compare and clear its selection, preserve other records, originals, packages and shared data; remove authority last | `finish-course-deletion.ts`, `cleanup-course-deletion.ts`, `course-deletion-files.ts`; scoped stop and selection effects are injected | `stops only the decided course`, `startup finishes a native acknowledged deletion`, `leaves the deciding record pending` |
| T4/T6; COURSE-63/70–72/97; ConfirmationOutcome/FailedSession — use one ordinary archive for a still-linked, explicitly chosen noncurrent conversation; preserve history, report refusal or unknown without escalation, never replay on restart | `finish-course-deletion.ts`, `archive-course-conversation.ts`, `cleanup-course-deletion.ts` | `ordinary archive calls the native registry`, `maps native archive refusal or uncertainty`, `a missing previously proved link`, `a current or interrupted choice`, native startup fixture (no archive attempted) |
| T5; persistence step 240 and creation-course outcomes; COURSE-98 — safe pending reason after interrupted or uncertain writes; reread after reopen; final result is course-not-found | `cleanup-course-deletion.ts`, `course-tool-error.ts` | `known failure persists in either deciding record`, `unknown row write is not retried until reopening`, `reports sanitized, distinct reasons`, native startup fixture |
