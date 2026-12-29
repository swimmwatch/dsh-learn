# 01: Preserve the first studied mark in durable storage

**What to build:** On the ready profile opening, the Reading repository stores the first
explicit mark at its stable address and can read it after a reopen. An unreadable original is
not counted and is kept intact unless the learner's explicit replacement can preserve it first.
Prove this at the owned native store boundary before exposing the action to the panel.

**Blocked by:** None (can start immediately after Dot starts group 1).

**Status:** ready-for-agent

## Inputs and scope

- [Spec D2](../spec.md#L84-L109), [T2](../spec.md#L245-L246);
  [record identity](../../../docs/contracts/entities/course.md#L315-L333) and
  [persistence fence and damage](../../../docs/contracts/entities/persistence.md#L45-L108),
  [order](../../../docs/contracts/entities/persistence.md#L186-L195),
  [native write scope](../../../docs/ARCHITECTURE.md#L184-L188).
- [Registered tables](../../../packages/learn/src/host/storage/native-domain.ts#L22-L47),
  [slot keys](../../../packages/learn/src/host/storage/record-formats.ts#L58-L105),
  [pending/unknown and writer](../../../packages/learn/src/host/storage/record-writer.ts#L148-L181),
  [preservation](../../../packages/learn/src/host/storage/set-aside-record.ts#L23-L83), and
  [Reading/classified inventory](../../../packages/learn/src/host/reading/storage/course-inventory.ts#L10-L75).
  The existing [publication inventory consumer](../../../packages/learn/src/host/authoring/storage/publication-inventory.ts#L17-L55)
  already uses Reading's registry. Prove inventory coverage there without changing authoring behavior.
- No screen ID in this storage slice (`STUDIED` belongs to 06). This is the real persisted
  contract and reopen/guard witness, not a registered mark RPC, projection or provisional UI.
  Plan ≈300–340 lines including tests; native tables/key/registry/history edits are small
  declarative sites. Keep storage rules in their owner, not Host composition.

## Expected file writes

```text
packages/learn/src/host/reading/storage/studied-mark-record.ts (new: strict contract, classified read and narrow put entry)
packages/learn/src/host/reading/storage/course-inventory.ts (registered Reading record only)
packages/learn/src/host/storage/native-domain.ts (new table and applicable preservation record version)
packages/learn/src/host/storage/record-formats.ts (stable composite slot and owner derivation)
packages/learn/src/host/storage/set-aside-record.ts (mark preservation, version compatibility and exact owner)
packages/learn/src/host/storage/record-writer.ts (exact mark slot observation and preservation handoff only)
packages/learn/src/host/storage/generation-history.ts (append only)
tests/integration/storage-generation.test.ts (mark-specific native boundary cases)
tests/tooling/storage-generation.test.ts (append actual generation evidence only)
```

Existing table/key/observation fences are reused; verify the ordinary deletion inventory covers
the marked slot and its preserved originals by registration. Do not change prior proof, layouts,
shared recovery ordering or cleanup policy. Agree the next ordinal with Dot after refreshing
main and any preceding generation merge. No copy of schema/history from an active branch.

## Acceptance criteria

- [ ] A supported prior profile opens with courses unchanged and no marks. One strict record at `courseId/stepId` preserves the first shown version and timestamp on real close/reopen; malformed or foreign rows are not counted as readable.
- [ ] An explicitly replaceable damaged mark stays put until its opaque source has been durably preserved in `set_aside_records`; if preservation fails or is uncertain, no replacement follows. Existing preservation versions and ownership checks retain their behavior.
- [ ] Unknown acknowledgement is neither a mark success nor absence; the same opening does not use or replace a provisional slot. Known failure leaves the prior state. Unknown/newer generation is not stamped or cleaned; newer records cannot be overwritten.
- [ ] Mark and preservation slots are covered by the existing course ownership/deletion inventory, without taking another course's data; the checked generation inventory is append-only.

| Rule / owner if it fails | Smallest evidence |
| --- | --- |
| STUDY-07/12; COURSE-101/103: studied-mark-record, record-writer, set-aside-record | [Locked native SQLite tests](../../../tests/integration/storage-generation.test.ts#L154-L269), using the existing disposable store fixture; assert stable key, exact raw bytes retained as a stored value, failure before replace and later confirmed reopen. |
| Native table and ownership generation: native-domain, record-formats, course-inventory, generation-history | Existing [generation inventory gate](../../../tests/tooling/storage-generation.test.ts#L211-L225) for the actual schema and immutable history; use the same reopen test for real recognized ownership. No vendor SQLite test or repetition of the mark service's public validation tests. |
