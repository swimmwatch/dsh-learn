# 27: Preserve publication guarantees with fewer fault fixtures

**What to build:** Keep independent publication and cancellation witnesses while removing repeated physical fault setup, a duplicate icon row and a duplicate readback arm.

**Blocked by:** [07](07-name-admission-format-bounds.md), [19](19-own-storage-failure-evidence.md), [24](24-name-startup-recovery-phases.md).

**Status:** resolved

**Scope:** D11, checklist item 43; test-value candidates AUTHORING-1–5. Original Survey findings remain assigned as in the map.

**Screens, state IDs and snapshots to build:** None. All existing states and the meaningful installed paths retain their existing owners.

## Inputs

- [D11](../spec.md#d11--prune-tests-without-losing-owned-behavior), [pinned candidate/independent evidence](../checklist.md#independently-reviewed-test-candidates), [verification and reporting](../map.md#test-pruning-plan). Read the exact candidate rows, not the whole Survey.
- [read-course-icon.test.ts](../../../tests/host/authoring/read-course-icon.test.ts#L219) (`219–255` at Survey pin).
- [course-publication-outcomes.test.ts](../../../tests/integration/course-publication-outcomes.test.ts#L263) (`263–294,334–410` at Survey pin).
- [recover-course-changes.test.ts](../../../tests/integration/recover-course-changes.test.ts#L399) (`399–433` at Survey pin).
- [course-metadata-publication.test.ts](../../../tests/integration/course-metadata-publication.test.ts#L880) (`880–915` at Survey pin).
- [grouped-authored-publication.test.ts](../../../tests/host/authoring/grouped-authored-publication.test.ts#L118) (`118–143,244–278` at Survey pin).
- [storage-record-writes.test.ts](../../../tests/integration/storage-record-writes.test.ts#L34) (`34–170` at Survey pin).

## Expected write set

- `tests/host/authoring/read-course-icon.test.ts`
- `tests/integration/course-publication-outcomes.test.ts`
- `tests/integration/recover-course-changes.test.ts`
- `tests/integration/course-metadata-publication.test.ts`
- `tests/host/authoring/grouped-authored-publication.test.ts`

## Acceptance criteria

- [ ] Remove only the reviewed JPEG row and missing-composition arm after confirming the named native byte-cap/format and grouped typed-refusal witnesses are still present. Retain all other formats, changed composition and ordered publish/reopen cases.
- [ ] After ticket 19 has retained the real owned mapper, substitute only repeated SQLite fault enactment at the exact deciding put and exact numbered delete seam. Preserve one dispatched call, prior authority, acknowledged dependents, real reopen, ordinary/native delete true/false, unknown durability and late acknowledgement.
- [ ] Replace the cancellation test’s early-return fake oracle with an observable real owned writer at a typed table. Await the first acknowledged step; confirm no later table writes or publication, retaining the already staged effect and old authority.
- [ ] Record the exact old and surviving cases and why no independent owned behavior was lost; report scope and comparable case changes. Do not start a stand or weaken checks/gates/timeouts.

## Comments

- 2026-12-27 — Individual implementation verified and integrated at `f4bf5eba73d4471899aafc326da49eececd153e5` (checked ticket `f4bf5eba73d4471899aafc326da49eececd153e5` against exact Task parent `76cb2b779a9b1c77350f59c5d0c5b51326f39436`). `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2251 passed + 3 existing skips; 121 offline. AUTHORING-1–5: JPEG row 100 to 99; duplicate missing-composition variant removed without changing eight grouped cases. Raw native-shaped put/delete faults reach the actual owned mapper; exact keys, real true/false ACK and reopen/history, both unknown durable outcomes and all eight process-loss checkpoints stay. Held first ACK establishes staged text without later writes or notification; 135 focused passed. No stand.
- 2026-12-27 — Combined Standards/Spec review completed at `fdaaa365e6bf899722b5649334c681c9af0784d5` for tickets 24–37; every confirmed finding was addressed. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests. `check:package`, whitespace and commit-message checks passed. No live stand.
