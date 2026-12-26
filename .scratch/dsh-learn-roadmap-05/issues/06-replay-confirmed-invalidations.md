# 06: Replay only confirmed course invalidations

**What to build:** A subscriber to the library's Host change stream learns about a course becoming visible or changing only after the authoritative write succeeds. A subscriber that cannot resume the current epoch gets a current cursor and knows to reread the durable library.

**Blocked by:** [02 — Better Sidebar availability](02-read-sidebar-availability.md) (integrate with the completed Host composition edit; the sign is not part of the stream contract).

**Group:** 2

**Status:** ready-for-agent

## Inputs

- [Spec D6–D7/D10 and T2](../spec.md#implementation-decisions) (58–60, 66–74, 81); [watch contract](../../../docs/contracts/reading.md#watchchanges) (19–57, 98) and [stream semantics](../../../docs/contracts/conventions.md#потоки) (585–647). LIB-33/46/50, COURSE-52, Task 54 [16](../../dsh-learn-roadmap-54/issues/16-track-post-commit-events.md#dsh-learn-adaptation) (13–19).
- [Task 60 roadmap handoff](../../dsh-learn-roadmap-60/map.md#acceptance-trace) (157–167), [22](../../dsh-learn-roadmap-60/issues/22-commit-authored-course-authority.md#comments) (17–23) and [13](../../dsh-learn-roadmap-60/issues/13-prove-crash-recovery.md#decided-by-dot) (15–24); [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#публикация-и-восстановление) (5–11).
- [Authored publication](../../../packages/learn/src/host/authoring/service/publish-course-content.ts) (20–65), [authority](../../../packages/learn/src/host/authoring/storage/authored-course-authority.ts) (21–29, 54–65), [deciding commit](../../../packages/learn/src/host/authoring/storage/commit-authored-course.ts) (33–53), [Host composition](../../../packages/learn/src/host/index.ts) (18–44, 49–68 plus 02's handoff) and [store barrier](../../../packages/learn/src/host/storage/private-store.ts) (45–56).

**Design:** No screen; supplies the invalidation and readiness inputs of `LIB-LIST`/`LIB-LOAD` in 08. No later writer or UI effect is added here.

**Expected changes:** `packages/learn/src/host/authoring/service/publish-course-content.ts`, `packages/learn/src/host/index.ts`, feature-owned stream and event types in `packages/learn/src/host/library/events/` and focused tests under `tests/host/{authoring,library}/`. The single owner handles invalidation order and the bounded buffer; do not extend the queue or add disk persistence. 07 exposes the stream through the existing root RPC adapter. Forecast: about 27 KB docs, 7–8 code inputs, 285–330 changed lines in about 6 files.

**Test seam:** Existing authored service callback seam with a typed acknowledgement/queue substitute and application Host stream subscribed in process. Verify incremental delivery without simulating the native carrier. Reuse Task 60 deciding-ACK and reopen evidence.

## Acceptance criteria

- [ ] First visible publication emits `library`; updating an active course emits `course` with its identifiers. Derive the distinction from admitted prior membership. No notification appears before the deciding ACK and scope release or for a refusal or unknown result; observer failure does not alter a confirmed write or trigger another write.
- [ ] The stream is independent of store readiness. `opened` is first and does not use a sequence; replayable cursors repeat the accepted baseline and replay missed events in order. With `null`, mismatched epoch, evicted history or future cursor return `resumed: false` and the current cursor. Only the last 1,000 invalidations are retained in memory.
- [ ] Opening or closing a subscription does not write course data, leak learner content, or leave a subscriber active after disposal. The epoch is fresh for a new plugin lifetime; recovery reads Task 60's durable state rather than a new event journal. Later writer-owned topics keep their wire contract but are not emitted by dummy producers.
