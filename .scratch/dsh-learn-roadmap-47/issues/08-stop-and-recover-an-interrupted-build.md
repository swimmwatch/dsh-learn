# 08: Stop and recover an interrupted build

**What to build:** Stop an addressed build from another authorized chat without discarding confirmed work, or recover an interrupted build without claiming it is still running or starting it again.

**Blocked by:** 07.

**Status:** ready-for-agent

**Scope:** D5/D6, US-19/20, T2; KB-10, OP-08–13/22/31; `learn_stop:operation`. 09 must use this same current-executor/admission fence before portion publication, not a second stop latch.

**Screen/state IDs and boards:** None. Tool/chat `running → stopped`, `failed` unchanged on repeat stop, `done` conflict, interrupted recovery. No panel.

## Inputs

- [Spec stop/recovery](../spec.md#d5-operation-interface-and-stopresume) 173–194, 203–206; [stop contract](../../../docs/contracts/creation-course.md#learn_stopoperation) 2949–2976; [recovery order](../../../docs/contracts/entities/persistence.md#порядок-при-старте) 279–300; [existing native turn boundary](../../../docs/ARCHITECTURE.md#course-deletion-recovery) 190–202.
- [Existing startup slot](../../../packages/learn/src/host/storage/startup-recovery.ts#L16-L23) 16–23, 46–61, 70–86; [native observed turn pattern](../../../packages/learn/src/host/authoring/tools/course-opening-message.ts#L89-L113) 89–113, 125–175; [native stop/dispatch and scoped store forwarding established by 06/07](07-read-course-build-operations.md). Reuse the slot and native lifecycle facts; no new service startup or polling.
- [Existing startup test](../../../tests/integration/startup-recovery.test.ts#L8-L61) 8–61; [scope/order contract](../../../docs/ARCHITECTURE.md#native-write-scopes) 184–188. Check the acknowledged result at 07's read route and 06's explicit resume.

## Expected files

- Planned new: `packages/learn/src/host/materials/service/stop-knowledge-base.ts` (including recovery decision and reusable publication fence). Extend 05's planned knowledge-base request owner for the `learn_stop` variant, 06's planned record owner for the guarded transition, [Host wiring](../../../packages/learn/src/host/index.ts) and [tool registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts). Extend 07's planned `tests/integration/knowledge-base-operations.test.ts` for stop/readback/reopen. Use the existing `stopInterruptedOperations` slot without rewriting its scheduler. Estimate: 6 files, about 250–320 lines.

## Acceptance criteria

- [ ] Native `learn_stop:operation` works from another authorized chat, publishes `stopped` with reason `learner`, returns `queue: null`, and neither requests confirmation nor erases confirmed portions. Repeats and `failed` keep their result; `done` or closed gives `dsh-learn/operation-state-conflict`.
- [ ] An acknowledged stop or loss of the live executor blocks stale completion; scope and deciding-write acknowledgement are rechecked under the course queue. If publication decides first, stop observes the completed state. Do not stop a whole chat or remove tool data as a shortcut.
- [ ] Existing startup recovery marks interrupted owned operations as stopped before displaying them as active. No vendor startup, detached worker, automatic resume or new start on a material arrival. Unknown generation and owner remain non-destructive; explicit authorized resume uses 06 and keeps confirmed progress.

**Smallest check:** existing native tool/temporary store fixture with two chats, an interrupted or unknown deciding acknowledgement, restored ready store, and a late continuation attempt. Use the common recovery test only when wiring changes its observed flow; no vendor restart matrix.
