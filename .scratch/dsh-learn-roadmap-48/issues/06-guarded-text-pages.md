# 06: Authorize each first and offset page of stored text

**What to build:** A known-local or demonstrably consented chat can read a version in fragments. An unproved recipient or consent cannot receive even the first fragment, including on an offset page after a model switch.

**Blocked by:** [01](01-ready-text-handoff.md).

**Status:** ready-for-agent

**States/boards:** Eligible known-local/matching external, `consent-required`, `entity-not-found`, `content-unavailable`; `nextOffset`/`resultNumber`. No screen/state ID or board.

**Inputs:** [Spec D4](../spec.md#L57), [Task disclosure cases](../../dsh-learn-roadmap/issues/48-add-materials.md#L163-L176), [area boundary](../../../docs/contracts/creation-materials.md#L13-L16), [read text](../../../docs/contracts/creation-materials.md#L319-L353), [consent record](../../../docs/contracts/entities/materials.md#L456-L490) and [provider notice lookup](../../../packages/learn/src/host/reading/index.ts#L46-L60).

**Expected changes:** New `packages/learn/src/host/materials/service/{read-material-page,authorize-material-output}.ts`, new `packages/learn/src/host/materials/tools/material-recipient.ts`, new `tests/host/materials/read-material-page.test.ts`. Plan: about 15 KB, 6 code inputs, 265–315 changed lines / 4–5 files.

## Acceptance criteria

- [ ] Gate initial and every offset release on native current-recipient evidence: known-local or matching current consent for exact external recipient, purpose and bytes/content scope. No guessed locality, consent lifetime, new grant action or provider-label shortcut.
- [ ] Unknown, absent, expired, revoked or mismatched evidence returns literal `dsh-learn/consent-required` with `purpose: 'material-processing'`, label or `null` and no protected data in either response form. Receipt of learner input or provider notice does not grant consent.
- [ ] Default version/offset/limit follow the contract; use real placements, version gaps, framed limit and `nextOffset`. Preserve typed missing/unavailable outcomes and `resultNumber` changes without reconstructing from memory.

**Verification:** Existing typed read/tool seam with synthetic authorized and refused cases, including recipient/consent changes between offsets. If installed trust evidence is absent, keep native refusal and report it; a fake is not proof of native eligibility. Cached `more` is ticket 11.
