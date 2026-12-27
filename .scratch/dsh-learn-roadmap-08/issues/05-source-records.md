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
