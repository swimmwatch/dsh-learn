# 07: Read course build operations

**What to build:** In any authorized chat, see an addressed course's build operations with honest status, counts, reason, unfinished parts and available actions.

**Blocked by:** 06.

**Status:** ready-for-agent

**Scope:** D5, US-18/21, T2; `learn_course_read:operations`. Use admitted operation data; no outside-course enumeration or unrelated operation kinds.

**Screen/state IDs and boards:** None. Chat `running`, `done`, `stopped`, `failed`, empty page and wrong operation. No boards.

## Inputs

- [Spec operation view](../spec.md#d5-operation-interface-and-stopresume) 152–161; [read contract](../../../docs/contracts/creation-course.md#learn_course_readoperations) 2790–2835; [summary/details](../../../docs/contracts/entities/changes.md#operationpage) 703–769, 787–805; [06's acknowledged records](06-admit-a-durable-local-build.md).
- [Course request branches](../../../packages/learn/src/host/library/tools/course-requests.ts#L87-L127) 87–127, 329–343; [native read dispatch](../../../packages/learn/src/host/library/tools/register-course-tools.ts#L250-L276) 250–276; [course liveness/profile admission](../../../packages/learn/src/host/library/tools/course-tool-operations.ts#L88-L125) 88–125; [Host forwarding](../../../packages/learn/src/host/index.ts#L668-L678) 668–678. [Native scoped course read fixture](../../../tests/integration/agent-course-snapshot.test.ts#L730-L829) 730–829.

## Expected files

- Planned new: `packages/learn/src/host/materials/service/read-build-operations.ts`, `tests/integration/knowledge-base-operations.test.ts` (existing store/tool seam). Edit [course request branches](../../../packages/learn/src/host/library/tools/course-requests.ts), [registration](../../../packages/learn/src/host/library/tools/register-course-tools.ts), [typed course binding](../../../packages/learn/src/host/library/tools/course-tool-operations.ts) and [Host wiring](../../../packages/learn/src/host/index.ts). Reuse existing bounded answer owner. Estimate: 6 files, about 220–290 lines.

## Acceptance criteria

- [ ] Authorized chats receive the same addressed, acknowledged state, reason, known counts and permitted actions. No invented percentages or active state for an unacknowledged operation.
- [ ] Parse exact filters; omitted course does not list other courses' builds, `moduleId` requires course and matches no build here, foreign/missing operation reports `dsh-learn/entity-not-found`. Total, offset/limit, unfinished-first order, latest-first time and stable ID tie-break are literal and deterministic.
- [ ] Keep parts only in addressed `details`. `allowedActions` is `stop`, `resume`, or empty under the contract; if response framing needs `more`, use only the ordinary bounded same-chat course snapshot, not material search or arbitrary addresses. No write or vendor call when reading.

**Smallest check:** native course tool over admitted fixture rows for two courses/chats, explicit statuses/actions, order, empty/out-of-range page and invalid filtration. Reuse 06's write and restart evidence; this case asserts the consumer projection only.
