# 02: Resolve the exact source

**What to build:** Give the learner the saved evidence for the source actually used in a published step, or a truthful original-only or unavailable result.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec D3 and service checks](../spec.md#L54) ([tests](../spec.md#L60-L63)), [`getSource`](../../../docs/contracts/reading.md#L712-L755), [SourceRef](../../../docs/contracts/entities/common.md#L1134-L1145), MAT-86–92/126/127 in [materials rules](../../../docs/business-logic/materials.md#L561-L573), STEP-14–17/30 in [step rules](../../../docs/business-logic/lesson-steps.md#L37-L46).
- [Effective material version](../../../docs/contracts/entities/materials.md#L54-L79), [copy state and erasure](../../../docs/contracts/entities/materials.md#L81-L141), [pinned result and fragments](../../../docs/contracts/entities/materials.md#L156-L239), [persisted SourceRef validation precedent](../../../packages/learn/src/host/authoring/storage/source-reference.ts#L9-L29).
- Compare the supplied ref against previously proved published step candidates, not a lookup by supplied bare material ID. Consume strict classified facts and the verified file-link capability through the agreed ports; substitute those facts here, with 05 supplying durable readers and 06 wiring real publication proof. Use the same source facts for the chip and opened detail, not independent authority. No parsed native table shape, generation, RPC or cross-slice imports in this group.

## Screens and snapshot paths

None built; output supports the C-07 views in [09](09-source-and-image.md#screens-and-snapshot-paths).

## Expected changes

New `packages/learn/src/host/materials/service/source.ts`, `packages/learn/src/host/materials/model/source-availability.ts`, and `tests/host/materials/source.test.ts`. Add `packages/learn/src/host/materials/model/source-fragment.ts` only if fragment selection needs its own pure owner. No native table parsers or shared declaration entry here. Estimate: ~22–30 KB input, 6 code references, ~300 changed lines across 3–4 files.

## Acceptance criteria

- [ ] Gate the course before source lookup; compare every `SourceRef` field against this step's published candidates, including removed history, and reject refs from another step, unpublished content or another course.
- [ ] Keep title, used version and exact place; compute `olderVersion` against the effective accepted/plan version, not the highest stored record; use only the pinned result's matching fragment and distinguish derived text from verbatim, omitting an absent excerpt.
- [ ] Prefer the verified copy, in order, without guessing which file contains the place. Explain partial/lost copies; if none survives, allow only an explicit HTTP(S) original with read time, reason and a change warning, or return unavailable. Erasure never exposes retained content and no fallback changes the pinned version.
- [ ] No server probe, write, private path/checksum or neighboring text is exposed. Verify availability, invalid proof and pinned-fragment cases through the typed fact substitutes.
