# 03: Explain the private storage lifecycle

**What to build:** Make confirmed common-storage decisions readable without altering lock ownership, generation gating, readiness or recovery order.

**Blocked by:** [01: Baseline the documentation policy](01-baseline-documentation-policy.md).

**Status:** ready-for-agent

**Screens, state IDs, boards:** None; see [spec traceability](../spec.md#prd-and-screen-traceability), lines 63–68.

## Inputs and edit boundary

- [Spec](../spec.md), D3–D4 and interface tests, lines 35–36 and 51–52; [shared mechanisms](../../../docs/ARCHITECTURE.md#shared-mechanisms), lines 74–86; [What to test](../../../AGENTS.md#what-to-test), lines 68–76; 01's `host/storage` path/range assignment.
- Starting source candidates and expected edits only for confirmed findings: [profile store lock](../../../packages/learn/src/host/storage/profile-store-lock.ts), lines 20–69, [private store](../../../packages/learn/src/host/storage/private-store.ts), lines 31–83, and [startup recovery](../../../packages/learn/src/host/storage/startup-recovery.ts), lines 30–87. Existing comments/JSDoc are evidence, not findings just because a function is long.
- Use the existing owned seam nearest a changed responsibility: [profile-lock regression](../../../tests/integration/profile-lock.test.ts), lines 31–51 and 87–90, or [startup recovery regression](../../../tests/integration/startup-recovery.test.ts), lines 8–66. Expected test edits only if a real preservation risk is uncovered, plus this ticket's outcome. Planning budget: under 12 KB of documents, about 5 code inputs, 120–240 lines across at most 6 files.

## Acceptance criteria

- [ ] Assigned common-storage findings are resolved or individually justified, without extra abstractions, placeholder JSDoc or blanket disables.
- [ ] A touched flow preserves the lock lifetime, cancellation and generation/readiness ordering, including cleanup and failure outcomes; do not move responsibilities to a feature owner.
- [ ] Use a focused first-party regression if a change touches observable behaviour; do not test runtime locking, SQLite or a library for its own sake.
- [ ] Record the disposition per path; do not change storage schemas, DSL-87's generation-check design or its evidence.
