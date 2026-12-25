# 34: Fix the generation inventory and course write fence

**What to build:** Make the generation gate detect kind changes in the actual persisted-record parsers, and refuse ordinary writes for a course with a damaged authoritative record.

**Blocked by:** Integrated 09 at `d7fce7706bd40e8e4d4e00afc60e972343cd5fab` and Dot's direct approval of this split.

**Group:** 7, approved review correction. The original reviewers performed targeted checks only.

**Status:** resolved

**Budget:** The original changed 299 lines across six files. Candidate `b3b0da9e289f9a23d75bd8fcb1dcf40c27fed71c` changes 89 lines across five files; the combined diff changes 382 lines across seven files. Keep the regressions and existing hard limits: 300 changed lines in six files, 10 full code reads, 40 KiB of documented inputs and 69 physical lines per production file.

## Inputs and paths

- [09](09-fence-unknown-generations.md), lines 24–28; [spec D5 and acceptance](../spec.md#implementation-decisions), lines 38 and 71; [inventory and course write rules](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 61 and 291–301; [ownership](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 24, 29 and 60.
- Expected changes: `packages/learn/src/host/storage/generation-fence.ts`, `generation-history.ts` and `record-reader.ts` in the same folder; `tests/integration/storage-generation.test.ts` and `tests/tooling/storage-generation.test.ts`.

## Acceptance criteria

- [x] Changing a supported kind or adding an optional field in an actual persisted-record parser with unchanged version and generation fails the existing `check`. Preserve mutation evidence that the actual parser accepts the changes while the old gate misses them. Keep native raw JSON and append-only history; no duplicate current register or common-to-feature production import. Physical placement inventory remains with the owning Task 60; do not invent placements.
- [x] A damaged authoritative `courses` record blocks ordinary writes even when generation, layout and ownership are known. Valid records remain readable, and damage confined to `last_places` does not itself block its permitted preservation flow. Verify against temporary native SQLite, including reopening without changes to the stamp or records.
- [x] Preserve red/green evidence and pass frozen install, full check, package, diff and message lint without changing gates. Original reviewers verify only their findings. No runtime assembly, deletion, stand or Group 8.

## Comments

- The candidate passed 456 regular and 31 offline tests. The negative existing-store fixture still passes freshness explicitly and uses a fixture parser; the absent/damaged stamp returns a status at this layer. The runtime diagnostic event remains with the storage assembly owner, not added by this correction.
- **Decided by Dot:** Directly approved the bounded split at `67369c194a42d5c199b12a8b3425df5a7f62243e` and confirmed that optional persisted shape changes are covered by D3 and D5. Existing limits, history and tests were retained; no generation bump was introduced.
- The original reviewers cleared the inventory and write-fence findings. `abd3a2512abf0ca36d3b29e2e480357ce1dbb680` closed the remaining optional-field gap, and `949f74753af2b778bb91aaf125cd329d992ad133` proved the exact fence case on temporary SQLite. Both live parser mutations fail the gate; the native test fails against the old fence and preserves the fixture after reopening with the correction. No new full review.
- Integrated at `0463931acf3ed91e3ce32f3f15ae53153693bde8`: final correction 130 changed lines across five paths (423 across seven paths with original 09). Frozen install, full check (456 regular and 31 offline), package, diff and all 54 full non-merge commit messages passed. The merger verified the patch and preserved the original test evidence.
