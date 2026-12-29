# 13: Persist the profile environment at a fresh native generation

**What to build:** Make a profile-scoped `processing_environment` deciding record and processing confirmation readable and writable through the existing native store, without weakening how course-owned and unknown data are classified.

**Blocked by:** 07 (deciding and confirmation port/ordering), and **DSL-48 merged on fresh `main`**.

**Status:** superseded

**Integration gate:** Fetch, verify its exact merge and inventory/recovery generation, integrate that baseline without rewriting, and only then choose the next generation. This does not block tickets 08–12.

**Inputs:** [Spec D6](https://github.com/swimmwatch/dsh-learn/blob/fbd8560bcce3d3606d624384a4e02f2f92060267/.scratch/dsh-learn-roadmap-46/spec.md#L89-L92); [profile data](../../../docs/contracts/entities/materials.md#L960-L1056); [confirmation shape](../../../docs/contracts/entities/changes.md#L123-L178); [generation fence](../../../docs/contracts/entities/persistence.md#L43-L67) and [write order](../../../docs/contracts/entities/persistence.md#L198-L209); [current native domain](../../../packages/learn/src/host/storage/native-domain.ts#L22-L46), [profile table ownership](../../../packages/learn/src/host/storage/record-formats.ts#L18-L45), [confirmation classifier](../../../packages/learn/src/host/authoring/storage/course-agent-records.ts#L158-L195), [binding](../../../packages/learn/src/host/authoring/storage/course-agent-records.ts#L211-L267), [generation checks](../../../tests/tooling/storage-generation.test.ts#L211-L225). Re-read those code owners on the merged baseline before selecting exact hunks.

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

## Comments

- 2026-12-29 — The gate opened at the verified DSL-48 merge `f780607470eee09be8a9b3cec28adc4ddb4202a6`
  (PR #176, all five hosted checks passed, issue #25 closed). Integration base `4cfdfd9d11b4fb4edbb73bcaeb084ea4c1012474`
  includes both the earlier DSL-46 groups and that merge. Added generation 11 without rewriting
  generations 1–10 or changing DSL-48's behavior.
- 2026-12-29 — Both original reviewers closed their findings on the targeted rechecks. Standards:
  STD-13-01/02/03. Spec: S1/S2/S3. The final correction `1d0eb3ffd09663cde90926d3059a3b66d2e29972`
  preserves install authorization on an exact update rollback and clears it on a verified switch.
  The initial focused check passed 269 cases; after the last correction, the profile and generation
  checks passed 39 cases, and the final scoped profile check passed 24 cases. Initial red and rerun
  streams, actual exit codes, and rule-to-test mappings are retained under the ignored
  `.local/task-runs/dsh-learn-roadmap-46/ticket-13/` directory.
- For 14: bind durable placement references and terminal evidence only under the existing native
  opening. The existing install service can request `partially-ready` when zero delivered parts
  passed; the integration must reconcile that result with the strict invariant without loosening
  persisted ownership or losing valid install authorization. No Host or startup wiring in 13.
- 2026-12-29 — The corrected integration `4412669e25e46206e66a276bf8988159af13c349` passed the
  shared-lock `VITEST_MAX_WORKERS=1 pnpm run check` (exit 0: 3,685 passed, 3 skipped,
  11,763/11,763 branches, 146 offline tests) and `pnpm run check:package` (exit 0). Applicable
  main: `f780607470eee09be8a9b3cec28adc4ddb4202a6`. Independent focused checks and same-reviewer
  rechecks passed for the corrections. Earlier full runs failed at lint, unused export detection,
  the native table-list oracle plus archive timeout, and the unchanged branch coverage floor;
  their receipts are retained separately. The one-worker rerun addressed the archive contention
  without changing its timeout. Full logs: `.local/task-runs/dsh-learn-roadmap-46/ticket-13/`,
  `aggregate-4412669e25e46206e66a276bf8988159af13c349/` (`check.*`, `package.*`).
