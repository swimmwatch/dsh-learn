# 02: Keep the shared frame and navigation anchor stable

**Status:** resolved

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

- [x] The three routes have one frame owner and consistent wide rail and content edges in the CSS layout; existing narrow-pane state and resize behavior is preserved. Actual box measurements remain for 06.
- [x] Entering a new destination starts at its intended position; returning restores the originating list view/query/page and row, or originating program/lesson row, if present. A vanished row uses the current valid fallback.
- [x] Focus stays meaningful without scrolling by itself. A second visible copy, late response or unrelated invalidation cannot grab focus or restore another copy's scroll. No pointer focus-ring workaround without browser evidence.
- [x] Do not persist position or change chat, pager placement/search, screen composition, glyph or read contracts. Leave evidence of which geometry and browser cases 06 must measure.

## Comments

### G2 completion receipt

- 2026-12-28 — Dot read and accepted G1 `e0a0cf0`; G2 started from a fresh `main d7f0ba45`. Two independent worktrees owned the stylesheet geometry and mounted tests respectively. The coordinator alone integrated the shared pane and route logic. The later upstream [parallel rollout](../../../docs/agents/milestone-2-parallel-plan.md) at `c7bb32d6ee868fa0a8e5c42c1cdc98ad8627af8b` was merged as planning-only; product sources, fixture, tests and workflow did not change from the checked candidate. No implementation of 03, 89 or 90 in this group.

| Rule | Implemented behavior | Evidence |
| --- | --- | --- |
| NAV-27/28/42, T3 | One scroll section and shared wide rail/gutter/content tracks for library, About and program. Narrow route boxes keep the same inset and existing controls. The lesson keeps its strip, metrics and current outline structure. | Compared saved ready boards at 300, 480, 640 and 1440 to the stylesheet model. The wide model gives a rail of about 317 px and content X about 407 px before any scrollbar; this is a calculation, not measured browser output. Compare the actual 06 candidate as below. |
| ABOUT-03, LIB-04/05, NAV-37 | Same list view, effective query and page return to its own scrollport position and stable opener (course, recent/ordinary, title/About). Save actual scroll before opening; a remounted opener still resolves. The explicit My Learning shortcut keeps its destination. No persistent place or chat changes. | [About navigation tests](../../../tests/client/library/about-navigation.test.tsx) cover filtered page 2, equivalent query without another scroll event, disappearance and same-course remount, and separate scroll and focus in peer copies. |
| T3/T6/T8, D2 | New destination starts at its intended position. Program return tracks the lesson identity and the row's relative offset before focusing it with `preventScroll`. A missing row falls back to the program heading. The scroll identity is course + step, not the current lesson grouping. | [Program](../../../tests/client/program-page.test.tsx) and [material navigation](../../../tests/client/step-material.test.tsx) verify entry, Back, final Next, relative offset after reflow and missing origin. [Program refresh tests](../../../tests/client/program-refresh.test.tsx) distinguish a new target from retaining the current one. |
| D2, NAV-28 | Only the copy handling About Back may request focus; a peer cannot commandeer another copy or Chat. If its normal heading is outside the restored view, focus the scroll region without moving scroll. Async diagnosis still explains the refusal but does not steal focus after the user leaves. | [About navigation](../../../tests/client/library/about-navigation.test.tsx) covers pointer and keyboard Back, visible heading and offscreen heading fallback. [Program refresh](../../../tests/client/program-refresh.test.tsx) covers late diagnosis with focus in Chat. No new read requests or native API. |

- **Review and checks:** two fresh axes reviewed `e0a0cf0...8e9f91e`; corrected copy ownership, late diagnostic focus, and stable/relative anchors at `39bf91d`. The same reviewers rechecked their findings; the remaining offscreen-heading fallback was fixed at `a09cdc6` and rechecked alone. No open critical/major. `pnpm run check` and `pnpm run check:package` exited 0 on `a09cdc6`: 2,284 passed, 3 skipped, 135 offline stand tests, 100% measured branches. Two pre-review attempts had green tests but failed the branch floor; evidence was added without lowering the threshold. See Task evidence `g2-final-check.{stdout,stderr,exit}` and `g2-final-package.{stdout,stderr,exit}`. Model: `openai-codex/gpt-6.2-sol`, high ×3 subagents (geometry, tests, corrections), xhigh ×2 reviewers; high coordinator owned panel integration.
- **Live evidence remains for 06:** measure rail, header, primary edges and scroll through Library → About → Program → Lesson and Back, including short/long content under classic and overlay scrollbars; late read/Next/retry and repeated actions; and narrow/wide resize, outline, actual pointer and focus. No live stand/browser or Penpot edits/exports in G2. No live visual match is claimed; the ten deferred wide boards are still mandatory for final design acceptance.
- **Incidental tool use:** during stylesheet commit linting, pnpm synchronized cached dependencies in the main checkout (`+39`, no downloads). Its tracked worktree remained clean; no service, runtime profile or lockfile changed and no rollback was attempted.
