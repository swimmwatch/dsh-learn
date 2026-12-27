# 06: Switch the generation gate to live contracts

**What to build:** The routine generation check detects changed persisted shapes, incomplete live discovery, inventory drift and tampered history without constructing a full TypeScript program or changing persisted behavior.

**Blocked by:** [02 — Expose canonical Reading record shapes](02-expose-reading-record-shapes.md) and [03 — Expose canonical Authoring, Library and Materials record shapes](03-expose-feature-record-shapes.md).

**Status:** ready-for-agent

**Designs:** No screen group, state IDs, board paths or board details ([spec](../spec.md#prd-and-screen-traceability), lines 65–70).

## Inputs

- [Spec](../spec.md#implementation-decisions), lines 17–22, 34–35, 44–50 and 72–76. Read the bounded schema handoffs from 02 and 03, not the whole feature trees.
- [Generation tooling test](../../../tests/tooling/storage-generation.test.ts), lines 1–110; [history](../../../packages/learn/src/host/storage/generation-history.ts), lines 1–44 and 71–100; [native inventory](../../../packages/learn/src/host/storage/native-domain.ts), lines 7–10 and 22–44; [fence](../../../packages/learn/src/host/storage/generation-fence.ts), lines 5–9 and 20–49; [preservation](../../../packages/learn/src/host/storage/set-aside-record.ts), lines 10–31.
- [Persistence contract](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 55–67; [storage behavior witnesses](../../../tests/integration/storage-generation.test.ts), lines 27–63, 75–131 and 134–158; [Task 71 tooling inventory](../../dsh-learn-roadmap-71/checklist.md#tooling-offline-stand-and-authored-archival-tests), line 3063.

## Expected changes and verification seam

- `tests/tooling/storage-generation.test.ts` and, only if needed, a narrow test helper alongside it (planned `tests/tooling/storage-generation-shapes.ts`). Keep the one-time equivalence summary here in this ticket and raw evidence local. Existing published history, digests and runtime rules are inputs, not editable compatibility baselines. Coordinate concurrent guard or evidence edits with DSL-14 through Dot before acting.
- Use the existing Node tooling seam: exercise the same live discovery/projection and history validation as the routine gate, using controlled variations of its actual inputs and independent expected outcomes. Keep existing storage behavior witnesses rather than duplicating them at this seam.

## Acceptance criteria

- [ ] One routine deterministic check derives shape evidence from the schemas or contracts the actual parsers consume, including preservation, with no full TypeScript program and no second hand-maintained inventory. A missing or added schema/contract cannot be hidden by selecting only a known subset.
- [ ] At the same generation, a representative canonical shape change, missing contract, added contract and changed live inventory each fail for the intended reason; the real unmodified definitions pass. Exercise history drift independently: changing or removing published evidence cannot pass just because the live definitions agree.
- [ ] At the same pinned source, compare the previous collector and replacement coverage once, accounting for all prior parser shapes, preservation input, optionality and nested variants, and feature guards outside the projection. If the bytes differ, label the new baseline distinctly; keep every published row and digest in original meaning and order.
- [ ] Preserve the three independent guards and runtime fence, including generation/ownership/layout refusal, raw preservation and deletion-before-promotion. DSL-87 neither claims nor bumps a generation. If DSL-14 has landed, include its actual canonical contracts, entry and digests on the reconciled pin; otherwise hand off the new format for DSL-14's own append.
- [ ] Record focused normal and negative gate evidence, keeping current timeouts and floors. Do not keep a heavy secondary or transitional check in the default suite.
