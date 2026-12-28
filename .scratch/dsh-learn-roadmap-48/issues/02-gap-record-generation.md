# 02: Recognize durable gap decisions in the native inventory

**What to build:** A valid decided gap belonging to a course is readable and protected by its native generation; an old or unproved deletion scope cannot remove it. Reserve the shared generation before the feature writes new records.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** ready-for-agent

**States/boards:** Known generation upgrade, current/unknown generation, readable/unreadable records. No screen/state ID or board.

**Inputs:** [Spec D6](../spec.md#L61-L63) and [preparation, inventory](../../dsh-learn-roadmap/issues/48-add-materials.md#L191-L194); [generation fence](../../../docs/contracts/entities/persistence.md#L43-L67), [GapDecisionRecord](../../../docs/contracts/entities/materials.md#L397-L433), [confirmation envelope and gap choice](../../../docs/contracts/entities/changes.md#L123-L187); [native table](../../../packages/learn/src/host/storage/native-domain.ts#L22-L46), [current history](../../../packages/learn/src/host/storage/generation-history.ts#L86-L114) and [publication inventory](../../../packages/learn/src/host/authoring/storage/publication-inventory.ts#L12-L29).

**Expected changes:** `packages/learn/src/host/storage/{native-domain,generation-history,record-formats}.ts`, new `packages/learn/src/host/materials/storage/gap-decision-record.ts`, `packages/learn/src/host/materials/index.ts`, `packages/learn/src/host/authoring/storage/{course-agent-records,publication-inventory}.ts`, `tests/integration/storage-generation.test.ts`. Plan: about 21 KB, 9 code inputs, 280–320 lines across 6 substantive files plus mechanical table/import wiring; reuse dynamic inventory instead of adding a second traversal.

## Acceptance criteria

- [ ] Re-read the current inventory; take its next number for DSL-48, leaving all published generations unchanged. Record the actual number and block DSL-46's shared edits until this inventory is merged into `main`.
- [ ] Native key, envelope and ownership checks recognize `gap_decisions` and the `gap-choice` confirmation variant without relaxing deletion confirmation validation, overwriting an unreadable row or adding a consent store.
- [ ] Current inventory includes the new owned rows in deletion and protection. Prior-exact deletion proof is not broadened; unknown generation or ownership refuses cleanup. Existing material schemas remain readable.

**Verification:** Extend the existing native generation/reopen fixture with a controlled gap row and an unproved inventory case. Ticket 13 tests publication, not this migration again.
