# 01: Read the published program of an active course

**What to build:** Make one native `getProgram` read return the ordered program, outline and results for the selected active course, or a typed refusal explaining why the program is unavailable. This slice is verifiable through the real generated RPC before the panel consumes it.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

## Inputs

- [Specification D2–D3, D6, Host testing](../spec.md#L44-L48) (44–45, 48, 82–83); [Task data and contract](../../dsh-learn-roadmap/issues/07-course-program.md#L93-L121); [Task 13 shared projection](../../dsh-learn-roadmap/issues/13-agent-course-tools.md#L135-L140).
- [RPC read and failure contract](../../../docs/contracts/reading.md#L386-L426), [course refusals](../../../docs/contracts/reading.md#L7-L15), [common error details](../../../docs/contracts/conventions.md#L214-L221) (214–221, 270–278), [request](../../../docs/contracts/operations.md#L76-L82) and [record preservation](../../../docs/contracts/entities/persistence.md#L80-L99).
- [Ordered plan](../../../docs/contracts/entities/course.md#L355-L385), [composition and metadata](../../../docs/contracts/entities/course.md#L482-L568), [view shapes](../../../docs/contracts/entities/course.md#L715-L779), [course metrics](../../../docs/contracts/entities/common.md#L1150-L1163), [readiness](../../../docs/business-logic/plan-and-modules.md#L296-L312), [progress](../../../docs/business-logic/attempts-scores-progress.md#L241-L263), [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#публикация-и-восстановление) (5–13).
- Existing owners: [Host composition](../../../packages/learn/src/host/index.ts#L36-L107), [RPC adapter](../../../packages/learn/src/host/rpc.ts#L24-L81), [wire types](../../../packages/learn/src/host/types.ts#L1-L40), [library snapshot](../../../packages/learn/src/host/library/storage/course-list.ts#L54-L150), [diagnostic and metrics rules](../../../packages/learn/src/host/library/model.ts#L47-L127), [plan reader](../../../packages/learn/src/host/authoring/storage/course-inventory.ts#L29-L47), [reading inventory](../../../packages/learn/src/host/reading/storage/course-inventory.ts#L39-L84), [native step metadata](../../../packages/learn/src/host/reading/storage/step-content-record.ts#L24-L50) and [native RPC precedent](../../../tests/integration/library/native-rpc.test.ts#L96-L115). Use the existing native store and recovery; no writer or separate store needs to be introduced.

## Screens and change surface

No screen or snapshot is built by this ticket. It supplies the common read for `NAV-PROGRAM`, `NAV-LOAD`, `NAV-ERROR`, `NAV-RESTORE` and C-11; tickets 02 and 03 own presentation.

Expected files: `packages/learn/src/host/reading/storage/program-snapshot.ts`, `packages/learn/src/host/reading/service/program.ts`, `packages/learn/src/host/reading/index.ts`, `packages/learn/src/host/types.ts`, `packages/learn/src/host/rpc.ts`, `packages/learn/src/host/index.ts`, `tests/host/reading/program.test.ts` and `tests/integration/library/native-rpc.test.ts`. Existing owners can absorb a responsibility instead of adding a file. Plan: about 25–32 KB of document inputs, nine existing code inputs and about 320–360 changed lines across eight files, including tests and the small wiring/export edits.

## Acceptance criteria

- [ ] One ordinary generated RPC request reaches the existing owner-panel service and returns canonical `ProgramView` for an active `courseId`, with stable IDs, derived ordinals, order from the published plan/compositions and `changeNumber` from the same read. No content bodies, extra transports or writes occur. Draft/missing/deleting courses follow the exact course-refusal contract.
- [ ] An unprepared module retains planned weight/maximum, no lessons and ordinary `not-prepared` caption; unpublished/unfinished work cannot present partial lessons. Prepared modules use the published composition, and the same `ModuleView` projection serves Task 13 when both exist: the second merge adopts the first, without sharing their transports.
- [ ] Course/module/lesson progress, completions, score, maxima and markers use authoritative inputs and the approved calculation; a lesson without exercises has zero maximum. Use current native text-only data and supplied typed facts where needed; no future score/completion writers, additional tables or file-body reads. The existing diagnostic interpretation keeps names on waiting courses without exposing lesson content.
- [ ] Backend failure returns `storage-unavailable` with its exact reason; an unreadable authoritative plan or composition returns `content-unavailable` with course identity and `record-damaged` or `record-newer`. No partial or empty success, repair, or fallback record substitutions.
- [ ] Use known current records via the one normal native RPC integration (failure points to `host/index.ts`, `host/rpc.ts` or `reading/storage/program-snapshot.ts`). Use typed substituted reader/outcome cases for moved step, publish authority, diagnostic wait, unavailable/damaged/newer, refusals and abort; projection/contract failures change `reading/service/program.ts`, read/classification failures `reading/storage/program-snapshot.ts`, and typed translation failures `host/rpc.ts`. Assert independent expected values, including the absence of writes; do not measure storage or Gateway internals.
