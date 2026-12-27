# 05: Open source records in the existing generation inventory

**What to build:** Make the material, version and processing-result facts needed by the pinned-source read available in the existing profile store, without treating unreadable or newer records as missing or disposable.

**Blocked by:** 02.

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec D3 and temporary-store checks](../spec.md#L54), [tests](../spec.md#L60-L63); material records and version rules [14–79](../../../docs/contracts/entities/materials.md#L14-L79), [81–141](../../../docs/contracts/entities/materials.md#L81-L141), [156–239](../../../docs/contracts/entities/materials.md#L156-L239); [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#L3-L15).
- [Native table registry](../../../packages/learn/src/host/storage/native-domain.ts#L22-L37), [record reader](../../../packages/learn/src/host/storage/record-reader.ts#L16-L64), [generation append rule](../../../packages/learn/src/host/storage/generation-history.ts#L24-L65) and [live shape digest](../../../tests/tooling/storage-generation.test.ts#L33-L104). Apply the material facts boundary from [02](02-source-proof.md#inputs-and-boundaries), not a second service/DTO. Check [existing owned inventory binding](../../../packages/learn/src/host/authoring/storage/publication-inventory.ts#L13-L37). Supply feature record ownership facts for the existing safety inventory used by 06; no new cleanup algorithm, material writer or domain.

## Screens and snapshot paths

None built; persistent read support for [09](09-source-and-image.md#screens-and-snapshot-paths).

## Expected changes

New `packages/learn/src/host/materials/storage/source-records.ts`, `packages/learn/src/host/materials/storage/source-snapshot.ts`, `packages/learn/src/host/materials/index.ts`, `tests/integration/reading/source-records.test.ts`; edit `packages/learn/src/host/storage/native-domain.ts`, `packages/learn/src/host/storage/generation-history.ts`, `tests/tooling/storage-generation.test.ts`. Keep composition of the reading/inventory callbacks in 06. Seven expected files include three existing atomic inventory/check entries; estimate ~22–30 KB input, 8 code references, ~300–350 changed lines.

## Acceptance criteria

- [ ] Strictly validate each source table's identity/key, ownership, counters, state and nested fields using the existing envelope and reader pattern, without coercion. Expose read facts to 02 rather than raw storage or browser DTOs.
- [ ] Register the three kinds in the same profile domain and append one coordinated generation/inventory/digest entry; leave published entries intact. Existing ownership and generation fences can account for the new records; do not broaden cleanup for unknown data.
- [ ] Temporary-store checks cover ordinary typed facts and damaged/newer/foreign records without repair or accidental removal, and the unchanged tooling gates pass as a unit with the registration.

## Comments

### Implementer rule self-check

The named source cases are in [source-records.test.ts](../../../tests/integration/reading/source-records.test.ts). The two extra integration points are the existing shared key-format map and internal Reading facade: they reuse the canonical key grammar, `StoredText`, course-file metadata and `CourseFileUse` instead of restating them. No source writer, cleanup action, native composition or public DTO is added.

| Rule | Code | Test |
| --- | --- | --- |
| D3 and `MaterialRecord` 14–79: strict stored material, nested reference and ordered accepted changes; publish only title and version basis, not private source location or other raw fields | `parseMaterialRecord`, `bindSourceSnapshot.readMaterial` | `projects only title and version basis from the exact course and acting plan`; `classifies damaged, newer, missing and foreign records without changing them` |
| Effective version: current deciding plan first, otherwise last effective change (not a future change or highest stored version), then first read; no substitute for erasure or unconfirmed basis | `plannedVersion` and unchanged `selectedMaterialVersion`/`isOlder` from 02 | `never substitutes an inferred material or plan when the exact authority is absent or unreadable`; `reads the immutable pinned excerpt and keeps the erasure marker after restoration`; [02 service checks](02-source-proof.md#implementer-rule-self-check) cover fallback variants |
| `MaterialVersionRecord` 81–154: strict origin/time, counters, checksum, volume and state; copy IDs, none/full and reason must agree; preserve initial erasure with retained copy metadata | `parseMaterialVersionRecord`, `readVersion`, `isErased` | `rejects invalid stored states, counters and nested result facts without coercion`; `requires a current same-course version and explicit file association, including retained erasure` |
| `ProcessingResultRecord` 156–239 and nested contracts: strict immutable key, count, `StoredText`, manifest, gaps and locators; use owned verified JSON bytes and project only the exact pinned result's fragment facts | `parseProcessingResultRecord`, `processedContent`, `readFragments`, `verifiedContent`; unchanged `exactExcerpt` from 02 selects the proved place and kind | `reads the immutable pinned excerpt and keeps the erasure marker after restoration`; `rejects invalid stored states, counters and nested result facts without coercion`; `retained, foreign, malformed and lost result bytes cannot furnish an excerpt` |
| Erasure: the first erased record hides retained bytes; restored original does not restore result numbers at or below `erasedResultNumber`; an erasure during verification must not disclose a fragment | `resultErased`, `pinnedVersion` on both sides of the byte read; unchanged source service blocks copy/original for an erased version | `reads the immutable pinned excerpt and keeps the erasure marker after restoration`; `retained, foreign, malformed and lost result bytes cannot furnish an excerpt` |
| Map handoff and 02 port: material-use facts identify the exact course/file and role, including retained erasure. No MIME shortcut, no admission from file metadata alone, and no server-only JSON or Markdown opened as a result image | `readMaterialFileUse`, `owningOriginal`, `owningResult`; existing Reading `CourseFileUse` remains the admission/link contract | `requires a current same-course version and explicit file association, including retained erasure` |
| Record-reader and key/owner rules, ADR 0001: validate exact key, envelope owner and payload; preserve missing vs occupied damaged/newer and unrelated courses; diagnostics carry no payload | `courseContract`, source parsers, `classifyRecord`, `createRecordReader`; `isNativeRowKey` knows all three key grammars | `classifies damaged, newer, missing and foreign records without changing them`; `rejects invalid stored states, counters and nested result facts without coercion` |
| Existing owned inventory/fence: supply affected course scopes and unknown owners, never strip occupied unreadable rows or broaden cleanup. Native wiring remains 06 | `inspectSourceInventory` returns fresh classified fence input without raw payload; unchanged `createGenerationFence` enforces refusals | `classifies damaged, newer, missing and foreign records without changing them`; existing `denies cleanup by classified ownership and mutations by affected layout` |
| Native registry, generation append and live-shape gate: same domain, generation 6 adds `materials@1`, `material_versions@1`, `processing_results@1`, no new placement/reason, generations 1–5 and their digests unchanged | `nativeDomain`, `generationHistory`, both appended tooling digests | [Storage generation tooling](../../../tests/tooling/storage-generation.test.ts): live inventory, live shape, published history append-only. The independent [Host table inventory](../../../tests/integration/host-service.test.ts#L795) and [diagnostic stamp](../../../tests/integration/library/diagnostic-projection.test.ts#L380) expectations advance with the registry. |
