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

### G3 implementation handoff — 2026-12-30

Implementation started at `0313603cdf9559bc216c4a5d33bbca106eb8a02d`. The 03 integration head is `36f376b11a9d16bfc8aa178fdcedeb3b2d26cd3e`. No change to Status, no generation reservation or stamp, no product activation. Do not mount or ship this intermediate candidate; apply the still-pending generation work after DSL-47 lands on main.

| Rule | Owner and witness |
| --- | --- |
| D1/D3, POS-13, LIB-05, NAV-26/37; once per loaded visible window, native opening first; no rebootstrap on reconnect or copies; defaults are not saved | `client/library/window.ts`; `window.test.tsx` verifies preference → target → Program, a second copy, replay and fresh baseline, late or refused bootstrap, and no new route from another window's course value. Ordinary addressed-step selection/retry is still owned and tested by G2. |
| D3/D4 and T2; exact profile slot, course proof before merge, supplied fields only, same-value replay, profile ordering and exact deletion | `storage/panel-preferences.ts` with the existing profile writer and delivery scope, and `host/index.ts` with the existing deletion effect. `storage-generation.test.ts` exercises independent edits, default/valid/unavailable readback, missing/draft/removing/unreadable refusals, replay counts, matching/nonmatching clear and disposal. |
| D4 and T2/T3; no write on foreign/newer/unknown, preserve confirmed owned damage before explicit replacement, no event on failure, no values in event | The same temporary SQLite suite injects native refusal, acknowledgement loss, and cancellation before and after preservation; it observes the unchanged original and event count. `native-rpc.test.ts` adds normal generated read/write/readback, native-vs-operation decoding, blank request and unproved course, stream cursor/event shape, and reopen of the one slot. The generated RPC and reopen path is pending the reconciled inventory. |
| D3/D7, NAV-25–28/43–46 and T4; only beside menu/pin persist; remote visibility only; selection, material and existing focus survive reflow; local write failure feedback | `client/panel.tsx`, `watch-changes.ts`, window; `lesson-frame.test.tsx` checks menu and pin against the same field, decorative narrow pin, transient overlay, resize/focus, inactive copy refusal, native topic through the mounted Client, refusal feedback and retained choice. `window.test.tsx` checks hidden invalidation, superseded reads and unloaded writes. |
| D4/T2; supported old profile and new empty table | Existing prior-profile fixture asserts `panel_preferences` is empty while course and preserved data are unchanged. Must rerun the real promotion/reopen after the ordinal is assigned. |
| D7 visual references | Opened existing 1440 shown and hidden text boards, 640 Program 2.1, 1440 My Learning and C-11; all mapped exact originals were present. Existing frame, menu, module disclosure, lesson indicators and layout remain, no new board. Mounted DOM behavior is not a screenshot comparison or theme/product acceptance; T5 and real installed layout/focus/contrast checks were not run. |

`tests/client/mounted-panel.ts` adds optional preference doubles and the generated descriptor assertion, preserving the previous seam without such doubles. `tests/tooling/package.test.ts` adds the two methods to the archive's explicit contract. These are consuming boundary changes only; 03 files are not changed by 04.

Receipts: `.local/task-runs/dsh-learn-roadmap-12/g3-04/` contains separate `.command`, `.stdout`, `.stderr`, `.exit` for each checked scope. At `f8b8c1217a17b68ea2b8dd546c57dde8c311694d` all of `post-merge-storage` (7 temporary SQLite cases and 100% coverage on the preference owner), `post-merge-client` (375 Client tests, 100% branches on the four included modules), `post-merge-types` (99.82% Node, 100% Client), `post-merge-lint` and `post-merge-format` (04 paths only) exit 0. `build-first` compiled Host, types and Web Client before the final test and integration edits; it is not activation evidence. Earlier missing behavior and lint/coverage failures have separate receipts; the later scoped runs above passed without changing floors.

The ledger run `ledger-blocked` exits 1 on live inventory and strict shape evidence; its published history check still passes. No generation history row/digest was changed. The coordinator must reconcile the final native inventory (`panel_preferences` v1, `set_aside_records` v5) and append the strict runtime and history digests after the new main, then finish the native RPC, promotion/reopen, archive and integrated checks.
