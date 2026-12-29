# 04: Restore library navigation and search-control layout

**What to build:** Make it easy to tell which library view is open and switch views without moving neighboring controls. Keep the search and navigation shapes clear at the panel's four reference widths.

**Blocked by:** [01](01-approve-eight-pager-boards.md) resolved **and** explicit owner approval of all eight actual post-edit exports; [03](03-stabilize-pager-and-activity.md) resolved. The preceding 02 owns `views.tsx` first, and 03 owns the page/count layout in `view-styles.ts` first.

**Status:** resolved

## Inputs

- [Spec S02 and S12](../spec.md#L17-L28), [D6](../spec.md#L58-L60), [checks and current evidence](../spec.md#L112-L123); [Task nav and search controls](../../dsh-learn-roadmap/issues/80-polish-course-library.md#L33-L36) ([criteria](../../dsh-learn-roadmap/issues/80-polish-course-library.md#L73-L80)); [L1/L6–L8/L10](../../dsh-learn-roadmap-64/acceptance-sort.md#L99-L110) and [T9](../../dsh-learn-roadmap-64/acceptance-sort.md#L134-L141).
- [LIB-10–13 and font](../../../docs/business-logic/library-and-navigation.md#L33-L43), [NAV-27–28](../../../docs/business-logic/library-and-navigation.md#L285-L289), [DESIGN DSH roles and panel widths](../../../DESIGN.md#L296-L316) ([responsive rules](../../../DESIGN.md#L375-L391)) and [design acceptance, states and measurement](../../../docs/agents/design-acceptance.md#L7-L31).
- [Navigation and search controls](../../../packages/learn/src/client/library/views.tsx#L21-L47) ([search header](../../../packages/learn/src/client/library/views.tsx#L68-L123)), [scoped styles](../../../packages/learn/src/client/library/view-styles.ts#L39-L79) ([search/rail rules](../../../packages/learn/src/client/library/view-styles.ts#L84-L138)).

## Screen and state addresses

- `LIB-LIST`: all [ready view names and IDs](../map.md#lib-list-board-addresses); `LIST-MY-1/2` exercise the home accent and no search, All/InProgress/Completed exercise distinct selection and the search control. `LIB-LOAD` and `LIB-ERROR`: the [exact pending](../map.md#lib-load-board-addresses) and [failure](../map.md#lib-error-board-addresses) states use those same visible controls, including p2 and Retry; only navigation and search appearance is this slice's work.
- [C-01/C-02, C-06 and C-10](../map.md#component-board-addresses) for the quiet labelled buttons, search Default/Focus/Filled, selected/hover/focus and unavailable Control options. Do not copy disabled tabs or turn a specimen into a new behavior. At 300 the three course views share one line and search stacks; at 480/640/1440 search is inline. At 1440 the library's rail has a full-height distinguishable surface and home icon. Use the register's exact Penpot page/board paths and `<board ID>.png` evidence convention; no historical image stands in for current evidence.

## Expected files and focused checks

Write set: [views.tsx](../../../packages/learn/src/client/library/views.tsx) (library navigation glyph/semantics and owned controls only), [view-styles.ts](../../../packages/learn/src/client/library/view-styles.ts) (selectors scoped to this library's menu and search; no change to shared frame tracks/insets or About/Program), and [views.test.tsx](../../../tests/client/library/views.test.tsx) only if a changed observable control needs a focused regression. Do not edit any of 05's course-row files, the paging region or the search intent logic. Plan: about 18–27 KB document excerpts, at most 5 code inputs, about 100–180 changed lines in at most 3 files.

| Rule | Owner if it fails | Smallest sufficient witness |
| --- | --- | --- |
| LIB-10–13, D6 selection and scoped control semantics | `views.tsx`. | Mounted `views.test.tsx:352–406` proves selected section, field/label presence in course views and absence in My Learning, unchanged search intent and native buttons. Extend only for changed DOM/semantic output, not pixel appearance in jsdom or a duplicate vendor focus test. |
| D6 layout and NAV-27/28, L1/L6–L8/L10/T9 | Library rules in `view-styles.ts` and glyph/control markup in `views.tsx`. | Use the [library appearance route](../../../tests/e2e/stand.spec.ts#L1994-L2031) and [03's planned library-only measurements](../map.md#integration-and-verification) in the authorized combined run. Measure narrow left edge, single-line view positions before/after selection, equal height field/button from 480, rail extent and home icon at 1440. Existing frame capture lacks these measurements and the complete theme/width matrix. Inspect hover, press, keyboard focus, selection, soft borders and actual theme contrast without changing shared tracks. |

Planned focused command: `pnpm exec vitest run --project client tests/client/library/views.test.tsx`. Real positions and contrast are [separate later evidence](../map.md#integration-and-verification), not claimed from the component suite. No new browser seam or browser test owner in this slice.

## Acceptance criteria

- [ ] At 300 px «Прохожу», «Завершены» and «Все курсы» fit on one line; selection is visibly distinct without resizing neighbors. At 300/480/640 px the library shares its existing left edge and «Моё обучение» has a clear accent.
- [ ] At 480/640/1440 px the field and «Искать» are inline and equally high; at 300 px they stack. Search and library navigation stay working and mounted across load/Retry and resize; meaningful input/focus contrast does not require a hard border on the labelled button.
- [ ] At 1440 px the library rail is full-height with its own toned surface and a house for «Моё обучение». Do not change the Better Sidebar glyph, other rails or the shared frame. Hover, keyboard focus, press and selection are distinguishable without a jump.
- [ ] Focused mounted evidence keeps the existing view/field behavior; the authorized panel check measures the changed controls at the exact widths and verifies the current-board pairs, actual themes and no displacement rather than inferring it from CSS.

## Answer

Library navigation and search now use the scoped responsive layout, with stable selection paint, a decorative home icon and a wide rail bounded to the visible pane. The existing native submit and search intent are unchanged. The original Standards and Spec reviewers closed the G4 findings. The locked full check on `dc5eb507bcca356ef7aeb18e54273e344cf2a885` passed with no gate changes. Real geometry, interaction, themes and contrast remain part of the separate product check; the 300 px `LIST-ALL-2` original cannot attest to text.

## Comments

- 2026-12-29 — Implementation `4e318c61`: native labelled library views and search, separate selection paint, wide home icon and responsive control layout. Build and 17 focused tests passed. The existing search intent, pager and shared frame were not changed. Exact focused and original evidence: `.local/task-runs/dsh-learn-roadmap-80/g4-04/self-check.md`.
- 2026-12-29 — On integration `0ec3aa7f`, Standards found the browser witness read the wrong underline element and omitted the rail background (major), and the search outline did not use the inherited native color override (minor). Spec found the rail extended to the bottom of long content rather than the visible pane (major). `e3da2dcb` bounds the actual nav background to the scrolling pane, samples the selected label without lowering contrast floors, and restores the native outline cascade. Both original reviewers closed their respective findings on `8a47657a`. Three selected mounted tests, both TypeScript projects and file-scoped lint and formatting passed. The library appearance helper adjustment is confined to the painted label selector. Short/long rail edges, actual contrast, interactions and exact-width pairs are still for the authorized product check. `LIST-ALL-2/300` remains geometry-only.
- 2026-12-29 — The first locked G4 aggregate on `c6707e1c` acquired the lock immediately, passed type checking and failed ESLint after 129 s on missing JSDoc for the expanded navigation helper. Formatting, build and test stages did not run. Added a documentation-only comment on that helper; scoped ESLint and Prettier both passed. The failure and correction have separate receipts under `.local/task-runs/dsh-learn-roadmap-80/g4-aggregate-c6707e1c-workers-2/` and `g4-04/jsdoc-fix/`.
- 2026-12-29 — The corrected aggregate on `dc5eb507bcca356ef7aeb18e54273e344cf2a885`, applicable main `f780607470eee09be8a9b3cec28adc4ddb4202a6`, used `VITEST_MAX_WORKERS=2 flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check` after creating the state directory. The lock was granted at 11:48:56 UTC without a recorded wait. After 477 s, exit was `0`: 3138 Node/client tests passed, 3 skipped, 146 offline stand tests passed. Coverage floors passed unchanged (99.72% statements, 100% branches, 99.11% functions, 99.79% lines). See `.local/task-runs/dsh-learn-roadmap-80/g4-aggregate-dc5eb507-workers-2/` for the receipts and logs. No live stand or browser was run.
