# 04: Restore the chosen course and outline

**What to build:** After a reload, Learn opens the last selected course through the ordinary Continue route, or «Моё обучение» if none is available. The beside-step outline has one durable profile preference, without letting a transient overlay or another window change the learner's current route.

**Blocked by:** [02 — Continue to the confirmed target](02-continue-to-confirmed-target.md) (reuse the existing completed intent and program fallback).

**Status:** ready-for-agent

## Inputs and states

- [Spec D3/D4](../spec.md#L69-L80), [preference contract](../../../docs/contracts/reading.md#L1076-L1156), [window/copy rules](../../../docs/contracts/conventions.md#L553-L576) and [NAV-25–28/43–46](../../../docs/business-logic/library-and-navigation.md#L285-L297). Reuse [profile ordering](../../../packages/learn/src/host/storage/course-write-queue.ts#L50-L65), [clear-last-selection effect](../../../packages/learn/src/host/index.ts#L246-L251), [mounted tab](../../../packages/learn/src/client/index.ts#L48-L69) and existing [outline width and focus](../../../packages/learn/src/client/reading/lesson-frame.tsx#L132-L167).
- **`OUTLINE`, `READING` (1440 shown/hidden), `LIB-PRIMARY` (`LIST-MY-1`) and C-11**: exact [IDs and original paths](../map.md#existing-state-ids-and-original-paths). Beside pin and menu agree; the narrow pin is not a persisted control. No focused interaction in another copy is taken over and no dedicated restored place board is added.

## Expected file writes

- Profile preference owner under existing Host storage (e.g. `packages/learn/src/host/storage/panel-preferences.ts`), `packages/learn/src/host/storage/native-domain.ts`, `packages/learn/src/host/storage/record-formats.ts`, `packages/learn/src/host/storage/profile-record-shapes.ts`, `packages/learn/src/host/storage/generation-history.ts` and targeted `profile-record-write.ts` / `set-aside-record.ts` wiring only where the existing preservation owner needs the new shape. No speculative next ordinal. Reuse existing `clearLastSelectionIf` with actual matching course proof; no new course deletion flow.
- `packages/learn/src/host/index.ts`, `packages/learn/src/host/rpc.ts`, `packages/learn/src/host/types.ts`, `packages/learn/src/host/library/events/index.ts` (only preference invalidation if its existing generic adapter needs it); `packages/learn/src/client/library/window.ts`, `packages/learn/src/client/watch-changes.ts`, `packages/learn/src/client/host-types.ts`, existing `packages/learn/src/client/reading/api.ts` and narrow locale/panel binding only if needed. No editing `host/library/model.ts`, `host/library/storage/course-list.ts`, Reading program snapshot or card/slot selectors.
- Owned evidence: `tests/integration/storage-generation.test.ts`, `tests/tooling/storage-generation.test.ts`, `tests/integration/library/native-rpc.test.ts`, `tests/client/lesson-frame.test.tsx` and `tests/client/library/window.test.tsx`. Target ≈290–350 changed lines with the existing guards; registration and schema entry changes are thin.

## Acceptance criteria

- [ ] One typed initial preference read per loaded window, shared across copies. It opens the last available selected course through the 02 route, including an applicable program fallback. No available course opens «Моё обучение»; unreadable storage uses defaults without writing them back. Chat switch, native stream reconnect or a second visible copy does not bootstrap again or auto-open Learn.
- [ ] Saving a valid course or the beside preference changes only the supplied fields, including independent concurrent edits. Reject a request with neither field supplied or with an invalid course before any partial write. Same values are no-ops; publish just `preferences` after confirmation, no values. Clear only a matching selection through existing course cleanup; damaged/newer/unknown states follow existing safeguards and failed write leaves shown choice with local feedback.
- [ ] Beside menu and pin share the durable preference and restore it between courses/restart. Narrow overlay/menu, choosing a lesson, and resizing do not write it; course, input and eligible focus survive resizing. A different window takes the updated visibility only, not the saved last course or step.
- [ ] A supported prior profile opens and can reopen with its course state unchanged, newly introduced preference state absent until written, and no new store/lock/lifecycle.

| Rule / owner if it fails | Smallest focused evidence |
| --- | --- |
| D3/D4 / T2–T3; profile preference owner, ready binding and existing deletion hook | Temporary-store partial/same/concurrent updates, invalid course, exact matching deletion and damaged/newer/unknown outcomes. One ordinary native write/readback and event with the existing reopen/generation witness; no tests of SQLite itself. |
| D1/D3 / T4; `client/library/window.ts` and existing outline owner | Mounted window records ordered initial calls, one read per window, no write on narrow/resize/defaults/reconnect, matching late invalidation and cross-window visibility without route changes. Reuse existing focus/select cases rather than replaying them. |

## Comments

- Planned only. May run with 03 in G3; this ticket owns shared Host/window/profile glue in that group.
