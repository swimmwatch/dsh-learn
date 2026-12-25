# 40: Keep course table contracts with their owning features

**What to build:** Move table-specific reads and ownership rules for `courses` to Library and for `plan_versions` and `course_changes` to Authoring. Expose only the bindings needed by the existing inventory at the feature indexes. This first slice preserves behavior; [41](41-compose-owned-course-inventory.md) finishes the Host composition boundary.

**Blocked by:** Integrated [39](39-bound-storage-startup-diagnostics.md) at `7e0b8f20472691af383ff38f74393ea27a71a6c7` and Dot's direct approval of this split.

**Group:** 12, proposed ownership correction; no new full group review.

**Status:** needs-triage

**Budget:** The formatted ownership draft measured 189 changed lines in nine files as a whole. This first slice measures 82 lines in five files. Both measurements are from unapplied drafts, not tested candidates. The existing document, code-read, edited-line, file-count and production-file limits apply unchanged.

## Inputs and paths

- [Architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 13–14, 24, 29 and 66; [38](38-wire-last-place-ports.md#acceptance-criteria), lines 18–22. Start with the measured draft and exact feature boundaries, not a broader refactor.
- Expected changes under `packages/learn/src/host/`: `authoring/index.ts`, `authoring/storage/course-inventory.ts`, `library/index.ts`, `library/storage/course-record.ts` and `reading/storage/course-inventory.ts`.

## Acceptance criteria

- [ ] The actual owning features provide their existing table-specific classification and ownership rules through their feature indexes. Reading does not define the foreign formats or reach into foreign storage internals. No new framework, public endpoint or dependency.
- [ ] Preserve the native write fence, compatible reads and diagnostics. Verify this exact slice independently with frozen install, full `check`, package, diff and message lint before moving on. Keep the group open through [41](41-compose-owned-course-inventory.md).
