# 01: Finish prior deletions only under their original inventory

**What to build:** On opening an older compatible profile, continue only deletions already decided and still proved under their original generation, never treating a newer layout or an uncertain result as permission.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Screens, design state IDs and boards:** None. Contract states: compatible prior generation, current, unknown/newer, `deleting`, cleanup pending. No UI change.

## Inputs

- [Spec D4 and testing](../spec.md#d4-existing-storage-and-recovery-boundaries), 70–75, 93–98; [Task preparation](../../dsh-learn-roadmap/issues/14-onboarding-profile.md#facts-from-the-project), 185–186.
- [Persistence: generation and more recent storage](../../../docs/contracts/entities/persistence.md#storestaterecord), 43–69, 279–302; [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#решение-об-удалении-курса), 5–11, 17–27; [native write scopes](../../../docs/ARCHITECTURE.md#native-write-scopes), 168–182.
- Code inputs: `host/storage/store-state.ts:25–89`, `host/storage/private-store.ts:37–81`, `host/authoring/storage/pre-material-deletions.ts:12–58`, `host/authoring/storage/course-deletion-inventory.ts:255–307,386–459`, `host/authoring/storage/cleanup-course-deletion.ts:242–302`, `host/index.ts:295–328,441–465`; prior art `tests/integration/course-deletion-recovery.test.ts:392–425,553–588,678–717` (locked upgrade cases).

## Expected changes and tests

- `host/storage/store-state.ts`, `host/storage/private-store.ts`, `host/authoring/storage/pre-material-deletions.ts`, `host/authoring/storage/course-deletion-inventory.ts`, `host/authoring/storage/cleanup-course-deletion.ts`, `host/index.ts` (prior-deletion composition only). Adapt the existing locked promotion once; no runtime generation append, no new receipt or additional cleaner. Expose the proved earlier-inventory transition for 04 to use; existing 7→8 behavior remains observable on the checked base.
- `tests/integration/course-deletion-recovery.test.ts`: reuse the mounted prior-generation normal case, including a retained course; use substitutes for interrupted acknowledgement, unexpected rows and unproven regular/damaged authority. Fix `store-state.ts` for readiness/stamp failures and `course-deletion-inventory.ts` or `cleanup-course-deletion.ts` for scope failures. 04 exercises the actual new inventory. Estimate: 15–24 KB of documents, 7 code inputs; 230–320 lines across 6–7 files.

## Acceptance criteria

- [ ] Known pending ordinary and confirmed damaged deletions can continue only with an exact proof under the generation that authorized them, using the existing lock and native recovery; no prompt, archive repeat or new approval is manufactured.
- [ ] The guard does not skip older transitions that need exact proof on the way to the new generation, nor reinterpret an old receipt under the current inventory. Normal compatible course data that is unrelated to deletion remains readable.
- [ ] Unknown/newer generation, unproved ownership/scope, uncertain acknowledgement or an unresolved deciding record blocks a higher stamp or cleanup of the affected operation. No partial deletion or ready signal based on an unproved promotion.
