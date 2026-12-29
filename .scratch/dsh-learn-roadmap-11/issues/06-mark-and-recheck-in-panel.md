# 06: Mark a text step and check an uncertain save

**What to build:** From the current text material the learner can mark, see one stable saving
state, keep reading after a known failure and check an uncertain save without automatic
resubmission. Tab copies and windows keep the right step, focus and progress when the response is
late, the chat changes or another window marks the same step. Use the exact native action and
status dialog geometry and copy.

**Blocked by:** 03 (confirmed `getStep` and approved public DTOs).

**Status:** ready-for-agent

Develop at the existing mounted fake seam independently of 05; land with 05, not as a
standalone runtime release.

## Inputs and states

- [Spec D4–D6](../spec.md#L136-L203), [T4/T5](../spec.md#L248-L254), and
  [Task transitions and edge cases](../../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L73-L100).
  Apply [window/visibility](../../../docs/contracts/conventions.md#L553-L588),
  [repeats](../../../docs/contracts/conventions.md#L378-L393),
  [LIB-29](../../../docs/business-logic/library-and-navigation.md#L95-L101) and
  [design acceptance](../../../docs/agents/design-acceptance.md#L7-L31).
- All 11 `STUDIED` and four `REQ-STATUS` states use the **exact** state IDs and PNG paths
  in the [delivery map](../map.md#exact-board-evidence-to-read-not-export), with indexed names
  in the [spec trace](../spec.md#L227-L233). Pending/saved at 300, 480, 640 and both 1440 outline
  variants; failed 640 as the authority for responsive failure; 268 at panel 300 and 440 at
  panel 480/640/1440 for the dialog. For desktop overlay ID
  `bb65c48f-7d07-8089-8008-f31816d8b112`, the missing raster title is **not** to be reproduced;
  the agreed title/body/action and other references supply it. Do not export the boards again.
- See [one mounted stream](../../../packages/learn/src/client/index.ts#L44-L64),
  [current progress decoder](../../../packages/learn/src/client/watch-changes.ts#L105-L143),
  [window navigation and read owner](../../../packages/learn/src/client/library/window.ts#L633-L740), and
  [material action row](../../../packages/learn/src/client/reading/step-material.tsx#L207-L265).
  The window owns operation state and authoritative read ordering. Reuse its stream, focus and
  invalidation mechanisms; components forward intent. A small mark-specific async owner can
  live under Reading if needed, not another window, router, stream or generic job framework.
  Plan ≈300–350 lines with localized markup/style, thin adapters and parameterized mounted cases.

## Expected file writes

```text
packages/learn/src/client/host-types.ts (bound native study call only)
packages/learn/src/client/reading/api.ts (study reply discrimination only)
packages/learn/src/client/library/window.ts (mark/recheck operation and accepted scoped readbacks only)
packages/learn/src/client/panel.tsx (StepMaterial binding and visible copy/focus owner only)
packages/learn/src/client/reading/step-material.tsx (current action/Next and inline feedback)
packages/learn/src/client/reading/studied-status.tsx (new if needed: the shared native dialog composition)
packages/learn/src/client/reading/lesson-copy.ts (EN/RU labels for owned states)
packages/learn/src/client/reading/lesson-styles.ts (mark/feedback layout only; existing tracks are 02)
tests/client/mounted-panel.ts (approved study remote fixture hook)
tests/client/mark-studied.test.tsx (new: apply(ctx) end-to-end UI/operation cases)
```

Only if the existing fixture cannot represent the new states for the later T5 check, reserve the
new mark-only inputs in `tests/fixtures/sample-course/russian-reading-data.ts` and mark-specific
assertions under `tests/e2e/russian-design-reading.ts` on this ticket; the existing shared driver,
runner and routes remain read-only. Fresh main `ef766324` includes DSL-84's `imageOrigin` and
`fixtureFile` ownership checks in that reading harness and a separate native-control witness;
do not alter those functions, their port/stand guards or their `stand.spec.ts` orchestration.
Plan the source change before crossing the reserved size or
ownership boundary. Runtime event decode and tab registration are existing consumption points,
not invitation to rewrite native motion, selection or chat integration. The future video
placement and other status-dialog callers are not implemented here.

## Acceptance criteria

- [ ] Only the explicit current text action sends the typed mark request. Viewing/scrolling, Next, former content and exercise cannot mark. At 300 the full-width mark precedes Next; at 480/640/1440 keep the approved row and both 1440 outline contexts. Saving is in-button only and disables Next; no optimistic mark, second indicator or confirmation.
- [ ] Confirmation supplies only its relevant current values and disabled «Изучено», with «Отметка сохранена» until leaving. A later open has only «Изучено». Counters/markers use confirmed facts (3/6 steps, same 4/6 points in the specimen). Known write failure presents the exact inline text, permits retry, and «К материалу» dismisses and focuses the heading without a request. Version/removed refusal uses the current read or program recovery, without automatic resubmission.
- [ ] Unknown save makes one automatic `getStep` at the original course/step with no old version and no write. Found/absent readback resolves it without an overlay when the check succeeds; only a failed check opens the native dialog with «Не удалось получить ответ», «Пока не удалось подтвердить, сохранена ли отметка. Проверьте статус этой же операции без повторной отправки.» and «Проверить статус». The action rechecks single-flight, Escape restores invoking focus without a write or clearing the unknown state, and an ordinary read error uses the ordinary retry.
- [ ] One window operation survives chat switch, right/bottom copies and remounts; a late response never navigates or overrides newer state. A scoped `progress` invalidation refreshes the applicable reads in another visible panel, catches up once on show if hidden, and doesn't reload unrelated material or move anchors.
- [ ] The 15 reference states retain their action/feedback order and narrow/wide geometry, semantic focus and tone; no prototype links, stale sample totals or extra narrow captions. The installed T5 comparison accounts for the title-free desktop raster, and verifies keyboard, resize, disabled/retry states and 3:1 meaningful contrast in the approved modes without copying that omission.

| Rule / owner if it fails | Smallest evidence |
| --- | --- |
| STUDY-02/04/05/06/08/11/12, LIB-29, NAV-34/46: reading API, mark state, material and dialog | Focused mounted `tests/client/mark-studied.test.tsx` through `apply(ctx)` and the existing [fake/native service seam](../../../tests/client/mounted-panel.ts#L204-L257); drive named controls, check literal Russian copy, tested focus target, request counts and no inferred successful mark. |
| STEP-22 and D4: window lifecycle and scoped refresh | Same mounted file, using the existing [two copies and hidden-read prior art](../../../tests/client/step-window.test.tsx#L823-L874); independent counted read/write assertions for the current/late target, one recheck and an unrelated event. Do not test DSH's stream implementation. |
| D6 and T5: action/overlay geometry, actual visible contrast and readback after restart | Installed confirmation later through [the existing Russian reading seam](../../../tests/e2e/russian-design-reading.ts#L2194) under product check. Use approved retained references and program values; test actual geometry and state distinctions, not new design export, vendor components or another broad snapshot campaign. |
