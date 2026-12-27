# 28: Keep all deletion proofs while removing duplicate enactment

**What to build:** Keep all consent, ownership and recovery decisions visible without re-enacting the same pre-dispatch failure and archive proofs.

**Blocked by:** [18](18-own-pending-deletion-policy.md), [24](24-name-startup-recovery-phases.md).

**Status:** resolved

**Scope:** D11, checklist item 43; test-value candidates DEL-1–5. Original Survey findings remain assigned as in the map.

**Screens, state IDs and snapshots to build:** None. All existing states and the meaningful installed paths retain their existing owners.

## Inputs

- [D11](../spec.md#d11--prune-tests-without-losing-owned-behavior), [pinned candidate/independent evidence](../checklist.md#independently-reviewed-test-candidates), [verification and reporting](../map.md#test-pruning-plan). Read the exact candidate rows, not the whole Survey.
- [course-deletion-decision.test.ts](../../../tests/integration/course-deletion-decision.test.ts#L168) (`168–221,223–336,512–573` at Survey pin).
- [course-deletion-inventory.test.ts](../../../tests/integration/course-deletion-inventory.test.ts#L730) (`730–819` at Survey pin).
- [finish-course-deletion.test.ts](../../../tests/host/authoring/finish-course-deletion.test.ts#L322) (`322–374` at Survey pin).
- [preview-course-deletion.test.ts](../../../tests/host/authoring/preview-course-deletion.test.ts#L44) (`44–126` at Survey pin).
- [decide-course-deletion.test.ts](../../../tests/host/authoring/decide-course-deletion.test.ts#L272) (`272–334` at Survey pin).
- [course-agent-host.test.ts](../../../tests/integration/course-agent-host.test.ts#L45) (`45–65,196–209,430–431` at Survey pin).
- [course-deletion-recovery.test.ts](../../../tests/integration/course-deletion-recovery.test.ts#L426) (`426–506` at Survey pin).

## Expected write set

- `tests/integration/course-deletion-decision.test.ts`
- `tests/integration/course-deletion-inventory.test.ts`
- `tests/host/authoring/finish-course-deletion.test.ts`
- `tests/host/authoring/preview-course-deletion.test.ts`

## Acceptance criteria

- [ ] Merge only the duplicated TypeError tail; keep both guard-false confirmation counts and typed native-shaped acknowledgement paths. Substitute pre-dispatch fixtures only with exact raw seeds and both attempted-mutation and ordinary-writer observations.
- [ ] Replace the inventory spy-only assertion with before/after names, bytes and linked identity for the same outcomes; preserve error and read-only ownership evidence.
- [ ] Remove only identical ordinary archive and newer refusal duplicates if the named mounted archive/single argument/no replay and deciding-service no-disclosure witnesses still prove them. Preserve normal native, damaged and ordinary reopen, cancellation, reply gate and privacy/foreign-data distinctions.
- [ ] Record the exact old and surviving cases and why no independent owned behavior was lost; report scope and comparable case changes. Do not start a stand or weaken checks/gates/timeouts.

## Comments

- 2026-12-27 — Individual implementation verified and integrated at `24735141debfa1f85e002d8bec68a291efc73f19` (checked ticket `4123df5bb8eb0f6275795a91cc1038477c9a08c1` against exact Task parent `76cb2b779a9b1c77350f59c5d0c5b51326f39436`). `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2250 passed + 3 existing skips; 121 offline. DEL-1–5: focused 138 to 136; retained distinct guard-false confirmation counts 0/1, independent TypeError, native ACK and ordinary/damaged reopen, no-disclosure, archive selection/decline and replay refusal, Hook/direct/PTC and unknown outcomes. Read-only inspection observes unchanged names/bytes/link identity; pre-dispatch cases still prove table entry attempt and the ordinary writer. No stand.
- 2026-12-27 — Combined Standards/Spec review completed at `fdaaa365e6bf899722b5649334c681c9af0784d5` for tickets 24–37; every confirmed finding was addressed. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,250 passed, 3 existing skips, 121 offline stand-helper tests. `check:package`, whitespace and commit-message checks passed. No live stand.
