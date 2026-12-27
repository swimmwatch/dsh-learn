# 02: Resolve the exact source

**What to build:** Give the learner the saved evidence for the source actually used in a published step, or a truthful original-only or unavailable result.

**Blocked by:** None (can start immediately).

**Status:** resolved

## Inputs and boundaries

- [Spec D3 and service checks](../spec.md#L54) ([tests](../spec.md#L60-L63)), [`getSource`](../../../docs/contracts/reading.md#L712-L755), [SourceRef](../../../docs/contracts/entities/common.md#L1134-L1145), MAT-86–92/126/127 in [materials rules](../../../docs/business-logic/materials.md#L561-L573), STEP-14–17/30 in [step rules](../../../docs/business-logic/lesson-steps.md#L37-L46).
- [Effective material version](../../../docs/contracts/entities/materials.md#L54-L79), [copy state and erasure](../../../docs/contracts/entities/materials.md#L81-L141), [pinned result and fragments](../../../docs/contracts/entities/materials.md#L156-L239), [persisted SourceRef validation precedent](../../../packages/learn/src/host/authoring/storage/source-reference.ts#L9-L29).
- Compare the supplied ref against previously proved published step candidates, not a lookup by supplied bare material ID. Consume strict classified facts and the verified file-link capability through the agreed ports; substitute those facts here, with 05 supplying durable readers and 06 wiring real publication proof. Use the same source facts for the chip and opened detail, not independent authority. No parsed native table shape, generation, RPC or cross-slice imports in this group.

## Screens and snapshot paths

None built; output supports the C-07 views in [09](09-source-and-image.md#screens-and-snapshot-paths).

## Expected changes

New `packages/learn/src/host/materials/service/source.ts`, `packages/learn/src/host/materials/model/source-availability.ts`, and `tests/host/materials/source.test.ts`. Add `packages/learn/src/host/materials/model/source-fragment.ts` only if fragment selection needs its own pure owner. No native table parsers or shared declaration entry here. Estimate: ~22–30 KB input, 6 code references, ~300 changed lines across 3–4 files.

## Acceptance criteria

- [x] Gate the course before source lookup; compare every `SourceRef` field against this step's published candidates, including removed history, and reject refs from another step, unpublished content or another course.
- [x] Keep title, used version and exact place; compute `olderVersion` against the effective accepted/plan version, not the highest stored record; use only the pinned result's matching fragment and distinguish derived text from verbatim, omitting an absent excerpt.
- [x] Prefer the verified copy, in order, without guessing which file contains the place. Explain partial/lost copies; if none survives, allow only an explicit HTTP(S) original with read time, reason and a change warning, or return unavailable. Erasure never exposes retained content and no fallback changes the pinned version.
- [x] No server probe, write, private path/checksum or neighboring text is exposed. Verify availability, invalid proof and pinned-fragment cases through the typed fact substitutes.

## Comments

### Implementer rule self-check

Tests below use the typed Host service and classified fact substitutes in [source.test.ts](../../../tests/host/materials/source.test.ts). No UI, native table reader, generation inventory, registration or transport DTO is introduced here; tickets 05 and 06 supply the durable proof and wire composition, and 09 supplies the view/actions.

| Rule | Code | Test |
| --- | --- | --- |
| Spec D3, `getSource` admission/errors: active same-course gate before any material lookup; typed missing/draft, deleting, diagnostic, unavailable and unreadable refusals; missing step is distinct | `getSource` supplies the exact matcher to Reading's `findPublishedSource` and propagates gated proof failures | `returns $kind before looking up material evidence` |
| `getSource` reference membership and SourceRef schema: prove this step's ever-published versions, including removed history, and compare material ID, version, result number, kind and every locator field | `getSource`, `sameSource`, `samePlace`; SourceRef is inferred from the existing authoring parser, not restated | `opens the exact reference of a removed step without substituting a newer read`; `rejects a published reference with a different %s`; `rejects candidates reported for a different course`; `does not use a reference from another step or a never-published revision` |
| MAT-86–89, STEP-14/15: preserve title, used version and place; do not resolve bare IDs for unproved/extrapolated content or replace a missing/unreadable version | `readProvenSource` reads the exact material/version after proof; `exactExcerpt` does not fabricate content | `keeps the typed refusal for a %o material`; `does not fall back from a %o pinned version`; exact locator test |
| STEP-30, effective material version rules 54–79: plan first; otherwise last accepted change at or below authority, otherwise first read; no substitute for an erased selected version | `selectedMaterialVersion`, `isOlder` | `checks olderVersion using plan …` |
| MAT-87/90, STEP-17, pinned result rules 156–239 and [persistence 82–84, 98](../../../docs/contracts/entities/persistence.md#L80-L98): only the exact result, locator and fragment kind; absent or erased result and absent text are not unreadable records. Preserve `record-damaged` and `record-newer` and do not supply opening actions with those errors. | `readExcerpt`, `exactExcerpt`, `unavailableVersion`; `ref.fragmentKind` stays in the source facts | `uses only the exact locator and fragment kind from the pinned result`; `keeps a full copy for a reference with no processing result`; the removed step fixture has a missing result; lost copy cases include a nonmatching place; `returns %s for the unreadable pinned result without an opening action` |
| Copy state 81–141, MAT-91/126 and `getSource`: verified files first, stored order, preserve incomplete reason and name missing/altered known files; no guessed location or private metadata | `readCopies`, `sourceAvailability`, `projectFile` select only the capability's public metadata and actions | `lists verified copy files in stored order and names a lost file without leaking private evidence`; `keeps a full copy for a reference with no processing result` |
| MAT-92/126/127, STEP-15/16, `getSource`: with no surviving copy, only an explicit HTTP(S) original with read time and reason; otherwise unavailable. UI distinguishes the original action and shows its change warning in 09 | `originalAddress`, `sourceAvailability`, `readProvenSource`; no probing or implicit opening in the workflow | `reports lost copies without guessing another URL: %s`; `opens the exact reference of a removed step without substituting a newer read` |
| Copy-state erasure 81–141: first erased record hides retained bytes, text and original; restored copy cannot expose an erased result | `readProvenSource`, `readExcerpt` check the erasure marker before file or fragment reads | `does not open retained content of an erased version`; `omits an erased pinned result when the same version becomes readable again` |
| Spec D3 and service checks, map 21–27, `getSource` repeatability: one authority for chips and detail; no write, no publication invention, no network/transport dependency; late cancellation does not return an action even without a file or fragment read | `getSource` uses `readProvenSource` after proof and the latter checks the signal before projecting any action. Facts expose read-only ports | copy test compares both entry points and repeated detail; `does not publish an openable copy after cancellation during verification`; `does not publish an original after cancellation on a read with no fragments or files` |

- 2026-12-27 — Group 1 standards/spec recheck closed all findings for 02. Unreadable pinned results retain their classified refusal, and cancellation before projection returns no opening action. The full corrected [group check](../map.md#group-1-outcome) passed; strict durable readers and generation remain in 05, runtime composition in 06.
