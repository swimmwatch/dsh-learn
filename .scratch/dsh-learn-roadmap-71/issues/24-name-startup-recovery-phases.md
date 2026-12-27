# 24: Name startup phase participants without reordering recovery

**What to build:** Explain each startup role and Reading collaborator by name at its existing seam, instead of making a maintainer derive ownership from positions or phase ordinals.

**Blocked by:** [08](08-diagnose-file-staging-capability.md), [18](18-own-pending-deletion-policy.md)

**Status:** resolved

**Finding IDs:** RD-1, SH-7.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot.

## Inputs

- Approved specification: [D1](../spec.md#L39-L44) (`spec.md:39–44`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [startup phase order](../../../packages/learn/src/host/storage/startup-recovery.ts#L1-L69) (`startup-recovery.ts:1–69`).
- [composition contract](../../../packages/learn/src/host/storage/private-store.ts#L14-L27) (`private-store.ts:14–27,49–75`).
- [post-ticket-18 wiring](../../../packages/learn/src/host/index.ts#L292-L393) (`index.ts:292–393`).
- [numbered publication port owner](../../../packages/learn/src/host/authoring/storage/bind-authored-publication.ts#L19-L66) (`bind-authored-publication.ts:19–66`).
- [Reading collaborators](../../../packages/learn/src/host/reading/index.ts#L39-L84) (`index.ts:39–84`).
- [capture and leftover binding](../../../packages/learn/src/host/reading/storage/bind-course-leftovers.ts#L14-L68) (`bind-course-leftovers.ts:14–68`).
- [ordered phase fixture](../../../tests/integration/startup-recovery.test.ts#L8-L66) (`startup-recovery.test.ts:8–66`).
- [pending exclusion](../../../tests/host/library/course-agent-wiring.test.ts#L1004-L1058) (`course-agent-wiring.test.ts:1004–1058`).
- [leftover phase fixture](../../../tests/integration/host-service.test.ts#L1127-L1179) (`host-service.test.ts:1127–1179,1231–1260`).
- [unchanged safety contract](../../../docs/adr/0001-course-storage-and-recovery.md#L5-L23) (`0001-course-storage-and-recovery.md:5–23`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/host/storage/startup-recovery.ts`
- `packages/learn/src/host/storage/private-store.ts (named assembly input where needed)`
- `packages/learn/src/host/index.ts (wiring only)`
- `packages/learn/src/host/authoring/storage/bind-authored-publication.ts`
- `packages/learn/src/host/reading/index.ts`
- `packages/learn/src/host/reading/service/read-agent-course.ts (export existing internal ReadPorts type only)`
- `packages/learn/src/host/reading/storage/bind-course-leftovers.ts`
- `packages/learn/src/host/reading/storage/course-writer.ts (export existing internal CourseInventory type only)`
- `packages/learn/src/host/reading/storage/reading-opening.ts (internal generation/logger field types only)`
- `tests/integration/startup-recovery.test.ts (mechanical fixture keys)`
- `tests/integration/host-service.test.ts (mechanical fixture keys)`
- `tests/integration/course-metadata-publication.test.ts (mechanical fixture keys)`
- `tests/integration/course-deletion-recovery.test.ts (mechanical fixture keys)`
- `tests/integration/course-files-downgrade.test.ts (one existing recovery fixture call: named key and Reading arguments only)`
- `tests/host/library/course-agent-wiring.test.ts (mechanical fixture keys)`

## Acceptance criteria

- [ ] Replace ordinal/indexed dependencies with named startup roles and named Reading collaborators at existing owners. No public/persisted schema changes, new execution phases, or blanket type cleanup.
- [ ] Keep deletion before numbered publication recovery, all pre-ready work, capture and post-ready leftover removal in the same order under the same lock/generation; preserve pending skips and cancellation/refusal behavior from ticket 18.
- [ ] Keep existing order, typed outcomes and untouched literal assertions at startup/readback and leftover seams. Only fixture keys/imports change mechanically where needed; no extended runtime checks.

## Comments

- 2026-12-27 — Dot verified the existing downgrade fixture at `8ef3685086840384b0cc1033ab3d11b0b2c58cbb`, lines 162–163, and approved mechanically adapting that one `prepareStartupRecovery({ 6: bindCourseLeftovers(...) })` call to the named role and the same Reading arguments. Keep its values, order and independent assertions; no compatibility alias or behavior change.
- 2026-12-27 — Dot verified the two existing RD-1 type owners at `8ef3685086840384b0cc1033ab3d11b0b2c58cbb` and approved adding only `export` to `ReadPorts` (`read-agent-course.ts:60`) and `CourseInventory` (`course-writer.ts:9`). Use direct type imports instead of positional `Parameters` in the already planned callers. No public package re-export, signature, field or runtime change.
- 2026-12-27 — Dot verified the RD-1 Standards finding at `162b3795d9aa434ca12d1c98bddfe64dc9995258`: `ReadingOpening` belongs beside `createReading`, not in the cleanup binder that never uses its generation/logger fields. Approved one internal type-only file `reading/storage/reading-opening.ts` to reference the same fields through the permitted storage layer. No lint exception, duplicate fields, public re-export, signature or runtime change; same-reviewer targeted check only.

- 2026-12-27 — Individual implementation verified and integrated at `e33b6e5c089cd23372c26a79a40564840650e9d0` (checked ticket `06782947e6ca40f6686f3b09ec55ccdf1e856747` against exact Task parent `3886357097a30a1113434484bbea9b4c639d4543`). `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2253 passed + 3 existing skips; 121 offline. Named startup phases and Reading collaborator types preserve lock, pending policy, 7 to 8, projection and cleanup order. The existing four-argument assembly callable stays unchanged at the RPC seam; 138 focused passed. The first aggregate failed on that existing indirect caller (exit 2), then passed after preserving the callable, without editing the RPC test. Approved downgrade call and two internal type exports only; public package and mount unchanged. No stand.
- 2026-12-27 — Combined Standards/Spec review completed at `fdaaa365e6bf899722b5649334c681c9af0784d5` for tickets 24–37; every confirmed finding was addressed. Correction `07cccbcb3413b48eaf6b1accd509c058c247121a`: RD-1 opening composition is private beside createReading; generation/logger fields are in the one explicitly approved internal type-only file, permitted dependency direction with exact existing fields and shared ReadingStorage. All eight runtime/public artifacts compared equal. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests. `check:package`, whitespace and commit-message checks passed. No live stand.
