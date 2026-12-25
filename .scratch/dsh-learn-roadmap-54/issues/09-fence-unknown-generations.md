# 09: Fence writes when the store generation is unknown

**What to build:** A store that has a newer schema, or cannot establish its generation or ownership, remains readable where compatible but is not restamped, written unsafely or treated as cleanable.

**Blocked by:** 07 (locked pre-open freshness evidence) and 08 (native domain/record classification).

**Group:** 7

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 6 files, about 285 edited lines; at most 8 full code reads.

## Inputs

- [Spec, D5 and Acceptance 4](../spec.md#implementation-decisions), lines 38 and 71; [generation contract](../../../docs/contracts/entities/persistence.md#storestaterecord), lines 42–68; [record issues and cleanup eligibility](../../../docs/contracts/entities/persistence.md#что-делает-сервер), lines 80–87 and 291–301; [record catalogue](../../../docs/contracts/entities.md#записи-хранилища), lines 84–92.
- [Task generation and data](../../dsh-learn-roadmap/issues/54-safe-storage.md#data), lines 95–109 and 166; [Task 02 downgrade evidence](../../dsh-learn-roadmap/issues/02-course-storage-design.md#record-validation-and-downgrade), lines 207–215. Use only 07/08 outputs for freshness and classified records; do not inspect private SQL tables to infer a fresh store.

## Expected changes

`packages/learn/src/host/storage/store-state.ts`, `packages/learn/src/host/storage/generation-fence.ts`, `packages/learn/src/host/storage/generation-history.ts`, `packages/learn/src/host/storage/native-domain.ts`, `tests/integration/storage-generation.test.ts`, `tests/tooling/storage-generation.test.ts`.

## Acceptance criteria

- [x] Initialize the strict `store_state/profile` stamp before any other product write only on confirmed creation or a valid lower stamp; retain a valid matching generation. Creating native declared tables cannot establish freshness.
- [x] Higher (with an extra native table), unreadable and missing-on-existing-store stamps leave raw existing data unchanged and allow compatible reads. Unsafe mutation is barred when generation, affected layout or ownership is unknown. Cleanup eligibility reports the documented profile/course prohibitions; there is no cleanup action.
- [x] The existing `pnpm run check` path fails when a table, record kind, file placement or retention reason changes without a higher generation. Previous generation inventory entries stay unchanged. Run the tooling regression on the production inventory, not a second hand-maintained current registry.

## Comments

- 2026-12-25 UTC — Implemented in `d7fce7706bd40e8e4d4e00afc60e972343cd5fab` (299 changed lines, six files). Existing-store fixtures confirm compatible reads without stamp replacement. The original reviewers' blocking findings were resolved in [34](34-fix-generation-inventory-and-write-fence.md); file placement remains with Task 60, and runtime reporting of absent/damaged stamp status remains with the storage assembly owner. No cleanup or production assembly was added.
