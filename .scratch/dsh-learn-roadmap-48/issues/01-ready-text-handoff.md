# 01: Hand off pasted text as located ready material

**What to build:** Feed the first, paste-only case through the same typed acquisition/extraction, material and question boundaries that the independent tickets use. Show located fragments through the existing typed service seam; do not register an unfinished tool.

**Blocked by:** None (can start after Dot's map review).

**Status:** ready-for-agent

**States/boards:** Chat input `chat-text`; `verbatim`, `recognised: false`, `unknown` before headings. Screen/state IDs and boards: none (MAT-68).

**Inputs:** [Spec D2, D7](../spec.md#L51-L71), stories 2, 4 and 18 (18–20, 34); [fragment rules](../../../docs/contracts/creation-materials.md#L2956-L2965); [request contracts](../../../docs/contracts/tools.md#L320-L337), [add/update](../../../docs/contracts/tools.md#L547-L576) and [gaps](../../../docs/contracts/tools.md#L1015-L1023); [feature/type ownership](../../../docs/ARCHITECTURE.md#L9-L20). Read the existing `SourceLocator` and source models, not unrelated route contracts.

**Expected changes:** `packages/learn/src/host/types.ts`, new `packages/learn/src/host/types/material-contracts.ts`, new `packages/learn/src/host/materials/service/material-ports.ts`, new `packages/learn/src/host/materials/model/ready-fragments.ts`, new `tests/host/materials/ready-fragments.test.ts`. Plan: about 18 KB of input, 5 code inputs, 250–300 changed lines / 5 files.

## Acceptance criteria

- [ ] Pasted text obeys the contracted input shape and limits and yields read-only prepared ready text, not file or link authorization.
- [ ] Fragments keep order, heading boundaries and honest places. Tests use literal expected results for equal paragraphs, 701/2,001 characters, standalone blocks and no heading.
- [ ] The shared handoff names only the values consumed by 02–19 (authorized input/extraction, snapshots/write outcomes, recipient/consent, and shown question facts). Existing types are reused rather than copied. No caller-supplied authorization or a test-only production path is introduced.

**Verification:** Existing typed service/model seam, synthetic strings. Typecheck the shared ports; no standalone runtime or panel.
