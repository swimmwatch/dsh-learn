# 41: Compose the owned course inventory at the Host boundary

**What to build:** Assemble the feature-owned course inventory in Host composition and pass the existing fence inputs to Reading. Reading owns its own tables and last-place workflow; it does not assemble foreign storage rules. Keep the native repository and guarded write scope in use.

**Blocked by:** Verified [40](40-own-course-table-contracts.md) and Dot's direct approval of this split.

**Group:** 12, approved final ownership slice; only the original reviewers rechecked their findings.

**Status:** resolved

**Budget:** The formatted draft measures 123 changed lines in five files from the draft for 40. The combined ownership correction measures 189 lines in nine files. Remeasure the actual candidates and apply the existing hard limits unchanged.

## Inputs and paths

- [40](40-own-course-table-contracts.md), [38](38-wire-last-place-ports.md#acceptance-criteria), and [Architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 13–14, 24, 29 and 66.
- Actual changes under `packages/learn/src/host/`: `index.ts`, `reading/index.ts`, `reading/storage/course-inventory.ts`, `reading/storage/course-writer.ts`, `storage/profile-store-startup.ts`, plus `tests/integration/host-service.test.ts`. Host composition stays in `index.ts`; there is no separate Host composition layer.

## Acceptance criteria

- [x] Host composes inventory through the owning features' interfaces. Preserve the exact nine native tables, real ports, generation and ownership fences, healthy-course behavior and separate preservation storage. No new endpoint, dependency, generic storage framework or data migration.
- [x] Preserve the native Host and safe-diagnostics regressions. Run frozen install, full `check`, package, diff and message lint. Only the original reviewers recheck their findings before group closure. No stand, product check, PR or final Task review before group closure.

## Comments

- Implemented in `59cf42182e05f90b6df7f6069d4b06af308859bb`: 291 changed lines in six files. The first placement failed the source-folder gate; the final patch uses the existing Host entry and moves only the existing profile startup function to its storage owner. The first aggregate rerun hit a tooling timeout; the focused and unchanged full repeats passed. Both original reviewers cleared their targeted findings without a second full group review.
- Integrated both ownership slices at `14e75b3279d5b77bfbea9208a2d1c0698356d1f9`. The combined ownership diff is 387 lines in ten files; each approved slice fits the limits. Frozen install, full `check` (494 regular and 31 offline, 343/343 branches), package, diff and all 81 non-merge commit messages passed. Logs and earlier failures were retained. No stand, product check or PR was run.
