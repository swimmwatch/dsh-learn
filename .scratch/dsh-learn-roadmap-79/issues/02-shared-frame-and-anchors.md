# 02: Keep the shared frame and navigation anchor stable

**Status:** ready-for-agent

**Blocked by:** 01. Group 2.

## Inputs and ownership

- [Spec D2](../spec.md#L31-L35), [Task T3/T6/T8 and criteria](../../dsh-learn-roadmap/issues/79-stabilize-panel-loading.md#L33-L48), [existing panel/window ownership](../../../docs/ARCHITECTURE.md#L131-L157).
- [ABOUT-03](../../../docs/business-logic/library-and-navigation.md#L177-L189), [NAV-27–28, NAV-42 and NAV-46](../../../docs/business-logic/library-and-navigation.md#L275-L303), [window copies and one stream](../../../docs/contracts/reading.md#L19-L45).
- [Panel routes and actions](../../../packages/learn/src/client/panel.tsx#L19-L47), [current focus and scroll owner](../../../packages/learn/src/client/panel.tsx#L117-L176), [window visibility and selection](../../../packages/learn/src/client/library/window.ts#L254-L318).

| Rule | Work |
| --- | --- |
| NAV-27/28/42 | Shared frame for actual pane width; stable rail/content edges and lesson shared regions, including resize. |
| ABOUT-03, LIB-04/05, NAV-37 | Record origin and restore the row/view/query/page with meaningful focus per copy. Do not persist scroll or change chat. |
| T3/T6/T8 | Route entry starts at its intended position; return, resize and focus do not shift unrelated content. |

## States and board files

In [the evidence directory](../map.md#evidence-paths-and-board-ownership), check ready `LIB-LIST`, `LIB-ABOUT` and `NAV-PROGRAM` at 300, 480, 640 and 1440, plus the lesson header/outline transitions from `TEXT-STEP`. Wide representatives: `f8154918-27cf-80ee-8008-f1980f3efdee` (library), `f8154918-27cf-80ee-8008-f1980f3efcbe` (About), `56dfeee2-bda7-806c-8008-f105dc774f0a` (program), `56dfeee2-bda7-806c-8008-f105dc76d4eb` (lesson open). Inspect the relative rail/menu, header and primary content edges, not card, program tile, hidden outline or pager composition. The corresponding [deferred IDs](../spec.md#deferred-design-evidence) are compared at final acceptance.

## Expected files and checks

Own `packages/learn/src/client/panel.tsx` frame/navigation layer plus narrowly related `library/view-styles.ts`, `library/about-styles.ts`, `reading/program-style.ts` or one shared frame stylesheet/hook if needed. Extend [mounted About return](../../../tests/client/library/about-navigation.test.tsx) or [lesson frame](../../../tests/client/lesson-frame.test.tsx) for owned focus/route behavior. Leave request lifetime and state to 03/04, and theme roles to 05; do not patch `client/index.ts`. Component assertions prove ownership of focus and return target, not pixel or scroll behavior. Use 06 for measured movement and both scrollbar types on the isolated panel; no OS/SDK tests.

## Acceptance criteria

- [ ] The three routes have one frame owner and consistent wide rail and content edges; narrow pane resizing keeps reachable controls and the selected course/step, library input and outline preference.
- [ ] Entering a new destination starts at its intended position; returning restores the originating list view/query/page and row, or originating program/lesson row, if present. A vanished row uses the current valid fallback.
- [ ] Focus stays meaningful without scrolling by itself. A second visible copy, late response or unrelated invalidation cannot grab focus or restore another copy's scroll; pointer focus ring is corrected only if reproduced within Learn.
- [ ] Do not persist position or change chat, pager placement/search, screen composition, glyph or read contracts. Leave evidence of which geometry and browser cases 06 must measure.
