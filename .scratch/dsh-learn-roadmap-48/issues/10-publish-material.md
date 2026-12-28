# 10: Publish a course-owned copy and reuse repeats safely

**What to build:** A received source appears as one durable material with its first version and ready result (or explicit gaps). Repeats reuse it without changing title/purpose or inheriting access from another course.

**Blocked by:** [02](02-gap-record-generation.md).

**Status:** ready-for-agent

**States/boards:** `candidate`, `recorded`, `excluded` → `candidate`; version `received`/`current`, copy `full`/`partial`/`none`, `write-failed`/`disk-full`. No screen/state ID or board.

**Inputs:** [Spec D3/D6](../spec.md#L55-L61), [add](../../../docs/contracts/creation-materials.md#L663-L713), [material states and ownership](../../../docs/contracts/entities/materials.md#L37-L66), [write order](../../../docs/contracts/entities/persistence.md#L198-L215), [cleanup](../../../docs/contracts/entities/persistence.md#L279-L301), [native acknowledgement scope](../../../docs/ARCHITECTURE.md#L178-L182) and [source records](../../../packages/learn/src/host/materials/storage/source-records.ts#L120-L195). Use the existing stable-file staging and queue, not a fresh filesystem transaction.

**Expected changes:** New `packages/learn/src/host/materials/service/add-material.ts`, new `packages/learn/src/host/materials/model/material-view.ts`, new `packages/learn/src/host/materials/storage/material-publication.ts`, `packages/learn/src/host/storage/record-writer.ts`, new `tests/integration/material-publication.test.ts`. Plan: about 24 KB, 9 code inputs, 290–330 changed lines / 5–6 files.

## Acceptance criteria

- [ ] Validate typed prepared input and add fields before writing. Publish `course_files`/owned bytes, version, result and deciding `materials` in order. A wholly unread received source remains with its reason and no `currentVersion`; disk failure before publication is `disk-full`, not success.
- [ ] Same-course content/address reuse preserves title/purpose, promotes provenance only on actual learner supply, and returns excluded material as a candidate. Keep the draft/active distinction for an agent fact-check source. Cross-course reuse makes a separate copy/result only from an independently authorized, confirmed source, not a cross-course pointer.
- [ ] Observe unsettled deciding writes under the shared native scope (including the prepared gap family for 13). Before confirmation, no new material is visible; after ambiguity, do not republish, reuse occupied slots or clean until authoritative reopen. Resume by listing, not guessing write absence.
- [ ] Existing course files and the original stay unchanged; `MaterialView` contains no text, source path or checksum. No additional event, change number, plan closure or content erasure.

**Verification:** Existing temporary-store and native write-failure fixture patterns (`storage-record-writes`, read-only source fixture). Use prepared synthetic outcomes; only the HTML/file/PDF tickets test their readers. Prove copy immutability and one interrupted first publication on reopen.
