# 22: Keep the stream cursor tied to its named wire floor

**What to build:** Maintain initial, live and resumed change delivery and invalid-cursor recovery with one named cursor floor and the existing shared Learn error identity.

**Blocked by:** [16](16-name-learn-validation-identity.md)

**Status:** resolved

**Finding IDs:** SH-8, SH-9.

**Screens, state IDs and snapshots to build:** None; no new or changed design snapshot. `LIB-LOAD` / `LIB-ERROR` and `NAV-RESTORE` preserve existing recovery; no snapshot change. Listed states are regression evidence only.

## Inputs

- Approved specification: [D3](../spec.md#L51-L56) (`spec.md:51–56`).
- [Implementation and preserved behavior](../map.md#implementation-and-verification); [What to test](../../../AGENTS.md#L68-L76).
- [named wire floor and validation](../../../packages/learn/src/shared/change-cursor.ts#L1-L19) (`change-cursor.ts:1–19`).
- [initial/live/resumed cursor](../../../packages/learn/src/host/library/events/index.ts#L28-L68) (`index.ts:28–68,99–119`).
- [wire recognition and reattach](../../../packages/learn/src/client/watch-changes.ts#L44-L68) (`watch-changes.ts:44–68,151–175`).
- [independent cursor expectations](../../../tests/host/library/library-changes.test.ts#L17-L39) (`library-changes.test.ts:17–39,105–110,175–184`).
- [owned recovery cases](../../../tests/client/library/watch-changes.test.tsx#L208-L280) (`watch-changes.test.tsx:208–280`).

## Expected write set

Paths are relative to the repository, except `checklist.md` which means the Task's [Survey record](../checklist.md). Input paths outside this set are read-only for this ticket. If a necessary edit overlaps another ticket, bring that change to the coordinator before editing.

- `packages/learn/src/host/library/events/index.ts`
- `packages/learn/src/client/watch-changes.ts`
- `tests/host/library/library-changes.test.ts`
- `tests/client/library/watch-changes.test.tsx (if an owned assertion is missing)`

## Acceptance criteria

- [ ] Use the named floor to initialize the accepted cursor and the owner from ticket 16 when recognizing the relevant Learn refusal. Keep first-event advancement distinct from the initial cursor, with no change to Gateway errors.
- [ ] Independent literal assertions prove initial zero, first live event, current/old epoch, resumed position and rejected negative cursor are unchanged. Retain bounded replay and existing own watch recovery behavior.

## Comments

- 2026-12-27 — Group 3 checked candidate `8c37aaf1fafab853ae444d3cd64754bead5dc793`. Host initializes from the cursor owner and Client recognizes only the named Learn refusal. Independent literal witness for zero, first advancement, current/old epoch, resumed/negative cursor, replay and distinct Gateway outcome. No UI, transport or reattachment-policy expansion.
- 2026-12-27 — Independent Standards and Spec verified the scope and resolved confirmed findings at the final checked revision `f8bf4d6c3b3ec53031d325b204dc7ef721ade378`. Integrated `VITEST_MAX_WORKERS=2 pnpm run check` exit 0: 2,244 passed, 3 existing skips, 118 offline stand-helper tests passed. `check:package`, whitespace and commit-message checks passed. No live stand.
