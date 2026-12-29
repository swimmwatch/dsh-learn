# 02: Recognize durable gap decisions in the native inventory

**What to build:** A valid decided gap belonging to a course is readable and protected by its native generation; an old or unproved deletion scope cannot remove it. Reserve the shared generation before the feature writes new records.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** resolved

**States/boards:** Known generation upgrade, current/unknown generation, readable/unreadable records. No screen/state ID or board.

**Inputs:** [Spec D6](../spec.md#L61-L63) and [preparation, inventory](../../dsh-learn-roadmap/issues/48-add-materials.md#L191-L194); [generation fence](../../../docs/contracts/entities/persistence.md#L43-L67), [GapDecisionRecord](../../../docs/contracts/entities/materials.md#L397-L433), [confirmation envelope and gap choice](../../../docs/contracts/entities/changes.md#L123-L187); [native table](../../../packages/learn/src/host/storage/native-domain.ts#L22-L46), [current history](../../../packages/learn/src/host/storage/generation-history.ts#L86-L114) and [publication inventory](../../../packages/learn/src/host/authoring/storage/publication-inventory.ts#L12-L29).

**Expected changes:** `packages/learn/src/host/storage/{native-domain,generation-history,record-formats}.ts`, new `packages/learn/src/host/materials/storage/gap-decision-record.ts`, `packages/learn/src/host/materials/index.ts`, `packages/learn/src/host/authoring/storage/{course-agent-records,publication-inventory}.ts`, `tests/integration/storage-generation.test.ts`. Plan: about 21 KB, 9 code inputs, 280–320 lines across 6 substantive files plus mechanical table/import wiring; reuse dynamic inventory instead of adding a second traversal.

## Acceptance criteria

- [ ] Re-read the current inventory; take its next number for DSL-48, leaving all published generations unchanged. Record the actual number and block DSL-46's shared edits until this inventory is merged into `main`.
- [ ] Native key, envelope and ownership checks recognize `gap_decisions` and the `gap-choice` confirmation variant without relaxing deletion confirmation validation, overwriting an unreadable row or adding a consent store.
- [ ] Current inventory includes the new owned rows in deletion and protection. Prior-exact deletion proof is not broadened; unknown generation or ownership refuses cleanup. Existing material schemas remain readable.

**Verification:** Extend the existing native generation/reopen fixture with a controlled gap row and an unproved inventory case. Ticket 13 tests publication, not this migration again.

## Comments

- 2026-12-28 — Resolved in G2: `9d1831c8`, then `fecdb0a4`. The same Spec reviewer
  closed disputed confirmation ownership; Standards closed the canonical gap values.
  Generation 10 and original generations 1–9 passed. The DSL-46 gate remains in force.

Verified the fetched `origin/main` at `5a5547d23215209146aa221188025f54175ede5f`: its generation history blob `018be3f34f31f25a4be3fd4db71769ea55f16cb4` ends at generation **9**, without `gap_decisions`. DSL-48 reserves generation **10**. DSL-46 must not make shared inventory, generation, recovery or deletion-proof changes until the DSL-48 shared changes have merged into `main`; re-read `main` before allocating a subsequent generation.

| Rule | Code | Test |
| --- | --- | --- |
| D6, preparation and generation fence: append the next generation for the new row family; do not edit prior inventories, digests, placements or retention reasons. | `generation-history.ts` appends 10 to the frozen prefix; `native-domain.ts` adds only `gap_decisions`; tooling appends only the two new digests. | `requires a new generation for a change to the live storage inventory`; `requires a new generation when a strict persisted record shape changes`; `keeps published generation entries append-only`. |
| Generation fence: preserve known prior rows, stamp only after prior exact recovery, and never stamp or clean when generation is unknown, damaged or newer. | `store-state.ts` and `generation-fence.ts` retain their existing rules; prior and current deletion capture still demand an exact stamp. | `admits a generation 8 profile and reads its preserved original without rewriting it`; `promotion to generation 10 retires the exact generation 9 proof (damaged: %s)`; `preserves compatible reads and raw state with a $kind stamp`. |
| `GapDecisionRecord` and `GapRef`: a lowercase opaque native ID must address the same record; strict envelope, scope, timestamp, choice and nonempty distinct result references are required. | `record-formats.ts` and `gap-decision-record.ts` corroborate row ID and course ownership and share the G1 reference and choice types. | `recognizes the gap decision in the common course inventory after reopen`; `rejects a gap decision at a different address or with a noncanonical reference`; `protects an occupied gap slot with $reason`. |
| `ConfirmationRecord`: the gap subject names the owning course and shown gaps; exactly one gap choice is accepted, never for a deletion subject. Existing deletion approval and session selection are unchanged. | `course-agent-records.ts`: strict confirmation schema and the separate gap and deletion checks. | `reads exactly one gap choice only for the owning course and gap subject`; existing `course-deletion-decision.test.ts` cases for exact damaged confirmation and selected conversations. |
| D6 and inventory: both validated rows are in the single live course scope, existing material records stay readable, and unproved owners or unreadable slots refuse cleanup or overwrite. No consent table. | `inspectSourceInventory` adds the gap reader to the existing publication inventory; `gapDecisionContract`, `record-writer.ts` and `course-deletion-inventory.ts` continue to refuse unproved scope or replacement. | `recognizes the gap decision in the common course inventory after reopen`; `protects an occupied gap slot with $reason`; `promotion uses the generation 8 decision and retains another course’s material`; live-inventory tooling check. |
| Prior-exact deletion proof must not include a gap decision or its new confirmation variant under the old stamp, even though confirmations remain at v1. | `hasRowsOutsideDeletionInventory` checks both the exact historic native table list and the newly recognized confirmation discriminator. | `refuses generation 9 deletion authority with a new row in %s`; `promotion to generation 10 retires the exact generation 9 proof (damaged: %s)`. |

This ticket does not publish decisions, infer applicability from a stored record, or extend interrupted-operation cleanup. The confirmation-before-decision write and its recovery belong to ticket 13.

| Review correction | Code | Test |
| --- | --- | --- |
| D6, `ConfirmationSubject`, generation fence: when the gap subject names a different canonical course, neither claimant can exclude the row from its cleanup scope. The historical digests and prior-exact proof stay unchanged. | `confirmationContract.verifyOwner` classifies the conflicting claimant as unknown ownership before inventory filtering. | Extended `recognizes the gap decision in the common course inventory after reopen`: course B changes from an empty deletion proof to `record-damaged`, A also refuses and the native row is untouched. The generation 9, promotion and digest tests retain their existing expectations. |
