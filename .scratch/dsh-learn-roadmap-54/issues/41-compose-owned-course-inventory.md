# 41: Compose the owned course inventory at the Host boundary

**What to build:** Assemble the feature-owned course inventory in Host composition and pass the existing fence inputs to Reading. Reading owns its own tables and last-place workflow; it does not assemble foreign storage rules. Keep the native repository and guarded write scope in use.

**Blocked by:** Verified [40](40-own-course-table-contracts.md) and Dot's direct approval of this split.

**Group:** 12, proposed final ownership slice; only the original reviewers recheck their findings.

**Status:** needs-triage

**Budget:** The formatted draft measures 123 changed lines in five files from the draft for 40. The combined ownership correction measures 189 lines in nine files. Remeasure the actual candidates and apply the existing hard limits unchanged.

## Inputs and paths

- [40](40-own-course-table-contracts.md), [38](38-wire-last-place-ports.md#acceptance-criteria), and [Architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 13–14, 24, 29 and 66.
- Expected changes: `packages/learn/src/host/assemble-reading.ts`, `packages/learn/src/host/index.ts`, `packages/learn/src/host/reading/index.ts`, `packages/learn/src/host/reading/storage/course-inventory.ts` and `tests/integration/host-service.test.ts`.

## Acceptance criteria

- [ ] Host composes inventory through the owning features' interfaces. Preserve the exact nine native tables, real ports, generation and ownership fences, healthy-course behavior and separate preservation storage. No new endpoint, dependency, generic storage framework or data migration.
- [ ] Preserve the native Host and safe-diagnostics regressions. Run frozen install, full `check`, package, diff and message lint. Only the original reviewers recheck their findings before group closure. No stand, product check, PR or final Task review before group closure.
