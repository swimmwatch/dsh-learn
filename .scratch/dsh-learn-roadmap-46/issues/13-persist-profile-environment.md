# 13: Persist the profile environment at a fresh native generation

**What to build:** Make a profile-scoped `processing_environment` deciding record and processing confirmation readable and writable through the existing native store, without weakening how course-owned and unknown data are classified.

**Blocked by:** 07 (deciding and confirmation port/ordering), and **DSL-48 merged on fresh `main`**.

**Status:** ready-for-agent

**Integration gate:** Fetch, verify its exact merge and inventory/recovery generation, integrate that baseline without rewriting, and only then choose the next generation. This does not block tickets 08–12.

**Inputs:** [Spec D6](../spec.md#L89-L92); [profile data](../../../docs/contracts/entities/materials.md#L960-L1056); [confirmation shape](../../../docs/contracts/entities/changes.md#L123-L178); [generation fence](../../../docs/contracts/entities/persistence.md#L43-L67) and [write order](../../../docs/contracts/entities/persistence.md#L198-L209); [current native domain](../../../packages/learn/src/host/storage/native-domain.ts#L22-L46), [profile table ownership](../../../packages/learn/src/host/storage/record-formats.ts#L18-L45), [confirmation classifier](../../../packages/learn/src/host/authoring/storage/course-agent-records.ts#L158-L195), [binding](../../../packages/learn/src/host/authoring/storage/course-agent-records.ts#L211-L267), [generation checks](../../../tests/tooling/storage-generation.test.ts#L211-L225). Re-read those code owners on the merged baseline before selecting exact hunks.

**Screen and states:** No screen or board. Stored `choice`, distinct part/environment state and `pendingChange`; unknown generations/owners do not produce a ready writable profile or permission to clean.

**Expected files:** `packages/learn/src/host/storage/native-domain.ts`, `packages/learn/src/host/storage/generation-history.ts`, `packages/learn/src/host/storage/record-formats.ts`, `packages/learn/src/host/storage/profile-record-write.ts`, `packages/learn/src/host/authoring/storage/course-agent-records.ts`, `packages/learn/src/host/materials/storage/processing-environment-record.ts`, `tests/tooling/storage-generation.test.ts`. Existing inventory imports these classifiers; verify its behavior on the fresh baseline rather than introducing a second registry. Host/recovery wiring and native reopening evidence are 14.

| Rules | Owned obligation and seam |
| --- | --- |
| MENV-01/02/06/07/11/12; COURSE-103; native persistence contract | Exact scope, strict schema, durable outcome and append-only evidence in the native storage and tooling seams. |

## Acceptance criteria

- [ ] After DSL-48 only, register a strict singleton for `processing_environment` and the precise profile confirmation variant (`courseId: null`, `processing-environment-change`), without changing existing course/gap answers, inventing placeholder course ownership, or classifying profile rows as deletable course rows.
- [ ] The repository uses the existing profile lock, native write acknowledgement/reopen and generation/ownership fence. Malformed, unreadable or newer records are not coerced/defaulted/overwritten, or treated as permission to dispatch effects or cleanup.
- [ ] Add one fresh generation matching the live inventory, persisted shapes and applicable preservation reasons after inspecting the merged baseline. Retain all earlier history entries, archived digests and evidence unchanged, and do not weaken the existing generation assertions.
- [ ] Verify independent accepted/refused schemas, preservation of profile confirmations in course deletion inventory, and unchanged unknown-generation refusal. Only 14 may add the shared startup/reopen integration.
