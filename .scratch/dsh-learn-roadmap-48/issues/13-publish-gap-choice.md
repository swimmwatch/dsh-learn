# 13: Publish only an acknowledged gap choice

**What to build:** The choice about shown unread places becomes durable only after its deciding record. A restart cannot treat a captured answer alone, or a stale result, as a choice.

**Blocked by:** [07](07-ask-about-gaps.md), [10](10-publish-material.md).

**Status:** ready-for-agent

**States/boards:** `applied`, unchanged identical choice, changed/new choice, not published and unknown outcome; no screen/state ID or board.

**Inputs:** [Spec D5–D6](../spec.md#L59-L61), [write contract](../../../docs/contracts/creation-materials.md#L1684-L1710), [gap coverage](../../../docs/contracts/entities/materials.md#L397-L433), [deciding order](../../../docs/contracts/entities/persistence.md#L198-L207), [record version and cancellation](../../../docs/ARCHITECTURE.md#L178-L182) and [storage ownership in 02](02-gap-record-generation.md). Use the confirmation shape prepared in 02 and the writing scope prepared in 10.

**Expected changes:** New `packages/learn/src/host/materials/storage/material-gap-publication.ts`, new `packages/learn/src/host/materials/storage/material-gap-snapshot.ts`, new `tests/integration/material-gap-publication.test.ts`. Plan: about 15 KB, 7 code inputs, 245–295 changed lines / 3–4 files. No schema/lock or alternate confirmation channel.

## Acceptance criteria

- [ ] Inside the existing course write scope, bind and confirm the native answer before writing the deciding `gap_decisions` entry. No decision or new record is visible before durable acknowledgement.
- [ ] Identical choice preserves its earlier decision record; a different applicable choice appends a record and reads as latest for the same or contained location. A genuinely new place remains undecided. Choice neither rewrites `materials` nor advances the plan or emits an event.
- [ ] Interruption before deciding publication, unknown outcome and authoritative reopen stay distinct; do not guess a committed choice from `confirmations` or retry/clean an unsettled slot. Guard cross-course rows and keep the original receipt.

**Verification:** Existing temporary native store reopens between writes; assert literal persisted choice, order and absence before the deciding record. Ticket 07, not this test, owns native-question UI semantics.
