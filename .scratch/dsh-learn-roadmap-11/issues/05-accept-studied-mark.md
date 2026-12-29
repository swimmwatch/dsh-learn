# 05: Accept an explicit mark once and notify other readers

**What to build:** The owner can mark an eligible current theory step through the native RPC.
An acknowledged first mark returns the newly confirmed lesson and course values and signals
other readers exactly once. Repeating the operation keeps the first version and time even after
an edit, and returns today's lesson and metrics. Refusals and unknown outcomes never pretend to
be a confirmed mark.

**Blocked by:** 03 (actual current step/read contract and DTOs), 04 (confirmed result projection).

**Status:** ready-for-agent

## Inputs and scope

- [Spec D1/D2](../spec.md#L60-L109), [D4](../spec.md#L136-L154), [T1/T3](../spec.md#L243-L247),
  [RPC contract](../../../docs/contracts/reading.md#L815-L851),
  [order](../../../docs/contracts/conventions.md#L99-L117),
  [outcome](../../../docs/contracts/conventions.md#L199-L204), [ADR decision](../../../docs/adr/0001-course-storage-and-recovery.md#L7-L19).
- [Existing RPC delegate](../../../packages/learn/src/host/rpc.ts#L126-L168), the
  [ready assembly](../../../packages/learn/src/host/index.ts#L510-L550), and
  [existing event publish](../../../packages/learn/src/host/library/events/index.ts#L54-L69).
  Use the existing Course queue/acknowledgement point and register only the approved method.
  Do not reacquire the same queue to build the reply or let post-confirmation errors undo the mark.
- No visual changes; this implements the native operation behind the 06 `STUDIED` states.
  Plan ≈280–330 lines with table-driven site-specific cases and narrow RPC/ready wiring.
  Use the authorizing owner panel only. A fixture may supply `video` through the narrow port;
  no video storage/renderer or practice engine required here.

## Expected file writes

```text
packages/learn/src/host/reading/service/mark-studied.ts (new: order, stable repeat and reply)
packages/learn/src/host/reading/storage/studied-mark-write.ts (new: bind the existing fenced writer and addressed current facts)
packages/learn/src/host/reading/index.ts (public service/port binding only, after 04)
packages/learn/src/host/index.ts (ready mark service, native wiring and scoped post-ack event only)
packages/learn/src/host/rpc.ts (delegation and declared DTO/error mapping only)
tests/host/reading/mark-studied.test.ts (new: exact policy and refusal/ack witnesses)
tests/integration/library/native-rpc.test.ts (one real generated Client round trip, across owned reads/event)
```

Do not hand-edit generated files. Use the existing build for the generated contribution when
the group or the real adapter test needs it. DTO declarations are 03; program/score/agent
projections are 04. No new transport, manual token, provider setting, publishing topic or writer
exposed in agent tools. If composing a shared Host section touched since the base, coordinate
with Dot on fresh main before editing, not by opening another Task's branch.

## Acceptance criteria

- [ ] Native owner RPC accepts exactly the eligible current text/video action; normal authorized Client write persists the shown version/time, reads the correct `StudiedResult` and emits one scoped `progress` after acknowledgement and queue release. No change number, points or new confirmation.
- [ ] With competing refusals the current subject precedes repeat, and repeat precedes diagnostic/version. First write rejects invalid type or numeric version, missing/foreign/removed/unprepared step, invalid course, diagnostic wait, old version, exercise and incompatible record with the contracted codes/details. No write or event on a refusal.
- [ ] Repeating or racing the explicit request leaves one deciding mark; a later version, presentation correction or move never replaces the readable first mark/time. Return current lesson/metrics on a repeat and no second event; ordinary `getStep`, `getProgram`, `getCourse`, `listCourses` agree with the confirmed reply.
- [ ] Known rejection returns `write-failed` and keeps the previous state. Unknown acknowledgement is not proof of either result; no extra write/event without confirmed readback. A lost response or observer failure after durable acknowledgement does not undo the record.

| Rule / owner if it fails | Smallest evidence |
| --- | --- |
| STUDY-01/03/04/07/09/10/12/13; COURSE-28/31/83/99: mark-studied service and scope binding | Focused `tests/host/reading/mark-studied.test.ts` with the existing service/native store seam and a typed failure port. Assert literal versions, timestamps, error details and event/put call counts; 01 already proves the physical reopen/fence. |
| D1/D3/D4: Host registration, `rpc.ts` and post-ack publication | Extend the [native generated-Client round trip](../../../tests/integration/library/native-rpc.test.ts#L223-L307) once: one write, four real consumers and the event with course/step; repeat without a second event. Keep broad failure cases out of the expensive integration. |
