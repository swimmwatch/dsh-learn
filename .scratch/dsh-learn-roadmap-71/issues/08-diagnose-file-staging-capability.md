# 08: Identify an unavailable managed-file publication capability safely

**What to build:** Make the file-backed publication prerequisite diagnosable without weakening ownership, replacement rules or cleanup.

**Blocked by:** [01](01-measure-pinned-baseline.md)

**Status:** resolved

**Finding IDs:** AU-4, SH-6.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot. Task 64 step 4, file-backed material under `TEXT-STEP`; no new screen. Listed states are regression evidence only.

## Inputs

- Approved specification: [D5](../spec.md#L64-L67) (`spec.md:64–67`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [same-directory publication and proof](../../../packages/learn/src/host/storage/owned-course-path.ts#L20-L54) (`owned-course-path.ts:20–54`).
- [staging lifetime and failure mapping](../../../packages/learn/src/host/storage/stage-course-file.ts#L33-L67) (`stage-course-file.ts:33–67`).
- [separate read/close behavior](../../../packages/learn/src/host/storage/read-course-file.ts#L1-L18) (`read-course-file.ts:1–18,43–73`).
- [file-backed boundary](../../../packages/learn/src/host/reading/storage/stored-text.ts#L34-L63) (`stored-text.ts:34–63`).
- [deciding commit follows successful staging](../../../packages/learn/src/host/authoring/service/publish-course-content.ts#L39-L77) (`publish-course-content.ts:39–77`).
- [owned staging preservation fixtures](../../../tests/integration/host-service.test.ts#L1209-L1248) (`host-service.test.ts:1209–1248,1420–1462`).
- [descriptor behavior](../../../tests/integration/course-file-stream.test.ts#L35-L91) (`course-file-stream.test.ts:35–91`).
- [shared file owner](../../../docs/ARCHITECTURE.md#L66-L90) (`ARCHITECTURE.md:66–90`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/host/storage/owned-course-path.ts`
- `packages/learn/src/host/storage/stage-course-file.ts`
- `packages/learn/src/host/storage/read-course-file.ts`
- `docs/contracts/entities/persistence.md (managed-file prerequisite)`
- `tests/integration/host-service.test.ts`

## Acceptance criteria

- [ ] At the existing managed-file owner keep one direct native close binding, no new wrapper family; preserve distinct read/stage cleanup and close-error policy.
- [ ] For a proven unsupported hard-link capability classify only a safe diagnostic and document the prerequisite. Ambiguous failures stay generic. No path disclosure, replacement fallback, relaxation of identity proof or public wire change.
- [ ] At the owned staging/workflow seam independently prove refused publication reaches no deciding commit, preserves the prior and foreign placements, and keeps paired/descriptor cleanup behavior. Use a typed substitute, not an actual unsupported volume.

## Comments

- 2026-12-27 — Group 2 checked candidate `f51dfac4e45b8189524d9ba75f918e99553cb4cc`. Unproved hard-link availability now yields a private typed reason, no public error change. Synthetic effect check covers unchanged owned and foreign files, no deciding write or event on refusal and cleanup before close.
- 2026-12-27 — Standards and Spec verified at the group review and same-reviewer targeted recheck of `c7c07e394589affddf47e9fb642928281d63183d`. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,242 passed, 3 existing skips, 90 offline stand-helper tests passed. `check:package`, whitespace and commit-message checks passed. No live stand.
