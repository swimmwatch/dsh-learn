# 16: Change how a material participates without changing history

**What to build:** A learner edits permitted metadata, excludes a source from future work or returns it as a candidate. A source in the plan in force can only be removed through the plan-change path.

**Blocked by:** [10](10-publish-material.md).

**Status:** ready-for-agent

**States/boards:** `candidate`/`recorded` → `excluded` → `candidate`, `approved` refusal `material-in-plan`; unchanged/no-op. No screen/state ID or board.

**Inputs:** [Spec D3](../spec.md#L55), [update contract](../../../docs/contracts/creation-materials.md#L796-L838), [MAT-07/09/14 and stored states](../../../docs/business-logic/materials.md#L127-L158), [Task acceptance](../../dsh-learn-roadmap/issues/48-add-materials.md#L163-L167). Transcript extension requirements are [the separate subtitle rules](../../../docs/contracts/creation-materials.md#L2989-L2994).

**Expected changes:** New `packages/learn/src/host/materials/service/update-material.ts`, new `packages/learn/src/host/materials/storage/material-update.ts`, new `tests/host/materials/update-material.test.ts`. Plan: about 12 KB, 6 code inputs, 210–275 changed lines / 3–4 files. Use the existing course scope; do not edit the list or inventory in this ticket.

## Acceptance criteria

- [ ] Require at least one valid contracted field, preserve omissions, treat identical values as no-op and serialize confirmed changes by course; last confirmed write wins per field. Reuse the public view and reject a foreign material with the normal not-found outcome.
- [ ] Excluding and returning a candidate changes future use without erasing content, prepared steps or their references. A material of the in-force plan gets `material-in-plan`; a last learner source excluded from a draft makes the next draft snapshot need a replacement.
- [ ] `packageTransfer` changes only the permitted package intent, not consent or output access. Keep the extension point for `transcriptOf`, but do not claim linkage or silently treat it as an ordinary metadata write; 18 binds it before public composition.

**Verification:** Existing typed write/readback seam with literal field/state outcomes and a competing-field case. 18 owns subtitle effects; DSL-16 owns closing a shown proposal.
