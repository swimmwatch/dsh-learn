# 03: Present one delayed read region for library and About

**Status:** resolved

**Blocked by:** 02. Group 3; 04 consumes the same presenter.

## Inputs and ownership

- [Spec D3 and verification](../spec.md#L37-L50), [Task T1/T4/T5](../../dsh-learn-roadmap/issues/79-stabilize-panel-loading.md#L33-L50), [component reply seam](../../../tests/client/mounted-panel.ts#L24-L144).
- [LIB-24–28](../../../docs/business-logic/library-and-navigation.md#L79-L98), [ABOUT rules/states](../../../docs/business-logic/library-and-navigation.md#L177-L205), [getCourse state contract](../../../docs/contracts/reading.md#L299-L319), [NAV-46](../../../docs/business-logic/library-and-navigation.md#L288-L300).
- [Copy ownership](../../../packages/learn/src/client/library/use-course-list.ts#L6-L31), [About presentation](../../../packages/learn/src/client/panel.tsx#L153-L174), [list skeleton owner](../../../packages/learn/src/client/library/list-state.tsx#L126-L164) and [shared window architecture](../../../docs/ARCHITECTURE.md#L131-L138).

| Rule | Work |
| --- | --- |
| NAV-46, T4/T5 | One reusable delayed skeleton with list, About, program and step shapes. Only list/About integration here; 04 wires the reading shapes. |
| LIB-24–28 | Settle only the current read; keep confirmed list on reread and reserve the existing list/status region. Error is not empty. |
| About state contract | Expose opening row facts immediately; reserve missing region and keep confirmed content on refresh. Keep unavailable/damaged fallback and exact retry. |

## States and board files

Use [map paths](../map.md#evidence-paths-and-board-ownership). `LIB-LOAD`: `Loading / library`, `all`, `inProgress`, `completed` initial and indexed page-2 states; the older page-2 placeholders do not erase confirmed rows. `LIB-ABOUT`: ready, `Loading / about`, `Error / about / description`. Inspect `f66d7d1d-7e5f-802a-8008-f307f7cc23e8` (list first read), `f66d7d1d-7e5f-802a-8008-f30a865a59f0` (list page 2), `bb65c48f-7d07-8089-8008-f30e7f45a928` (wide About pending), `f8154918-27cf-80ee-8008-f1980f3efd14` (About error) and `e24280e9-9035-8039-8008-eaad05365601` (C-05). Compare list/description shape, retained title, tabs and summary; prefer the approved contract when a board omits the known summary. [Missing 1440 px states](../spec.md#deferred-design-evidence) remain for final design acceptance.

## Expected files and checks

Expected: `panel.tsx`, `library/list-state.tsx`, `library/about-page.tsx`, the current request/presentation owner (`library/use-course-list.ts` or `library/window.ts` only where its lifetime needs it), and a cohesive shared presentation owner if the existing skeleton cannot serve all four shapes in place. Extend [About read states](../../../tests/client/library/about-read-states.test.tsx#L47-L129) and existing [list states](../../../tests/client/library/list-states.test.tsx) only for new observable behavior; fold relevant existing cases rather than duplicate them. These checks fail in the presenter/region/owned read-state code. No API additions or native timing verification at the component boundary.

## Acceptance criteria

- [x] A quick response shows no skeleton; a long request shows a single localized waiting region with the shared skeleton and native `--dsw-alias-bg-skeleton`. CSS disables the soft shimmer with reduced motion.
- [x] The same long read does not restart on copy handoff; one read can populate a live channel once. Settle, Back, target change and disposal cancel its presentation; stale callbacks cannot reopen a route.
- [x] A confirmed list remains during reread and its controlled DOM stays mounted. First-load failure is not empty state and retries its original read. No pager move or live-search behavior.
- [x] About shows matching opening row title, short description, counts and metrics before its response. Pending/error occupy the missing region and preserve safe confirmed content and same target retry, without inventing fields or adding reads.
- [x] Deliver the reusable program/material shapes for 04 with no separate loader implementation, progress line, theme-specific branch or added dependency.

## Comments

### G3 completion receipt

- 2026-12-28 — Dot confirmed G2 at `f2e4e0c`; G3 started from freshly fetched `main c7bb32d6`. The primary implementer owned the presenter and integrated the shared panel/read owners; an independent worktree wrote focused mounted tests. Only group 3 ran. Initial integrated candidate `ff1db7c`, review correction `86cad896ea64bc317ddcf383d8156d2669afbc59`. New `main a847c705` (DSL-14 Host/storage work) appeared after G3 verification: fetch/integrate it before the first G4 implementation edit. No G3 gate result is claimed for a merge with that newer base.

| Rule | Implemented behavior | Evidence |
| --- | --- | --- |
| NAV-46, T4/T5 | A window-owned [180 ms delay](../../../packages/learn/src/client/library/read-delay.ts), independent of copy mount and dispatch. One visual status in the waiting region; the pre-existing live channel receives text once per attempt, not again on handoff. No alert stacked over the long About retry. | [About read states](../../../tests/client/library/about-read-states.test.tsx) and [panel](../../../tests/client/panel.test.tsx) cover quick versus 179/180 ms, handoff and a new retry's separate claim. DOM evidence only: actual screen-reader announcement not checked. |
| LIB-24–28 | Keep the confirmed list with its original count, query and pager during reread, and show first-load/terminal error rather than empty. Retry exact current address. If an actionable retained row starts About, restore its displayed source intent, and ignore the superseded pending list reply without a second read for the return. Unrelated watch invalidation can still refresh the originating address. | [List states](../../../tests/client/library/list-states.test.tsx), [view behavior](../../../tests/client/library/views.test.tsx) and [About navigation](../../../tests/client/library/about-navigation.test.tsx) cover retained rows/controls, paging/search labels, error/retry, and the original opener, focus and separate scroll after late reply. |
| About state contract | Expose real title/short description/counts/metrics from the matching opening row at once. Reserve the unknown region, retain safe confirmed content and preserve the original retry control when the wait replaces the error. Keep current damaged/newer/withdrawn dispositions and request guards. | [About read states](../../../tests/client/library/about-read-states.test.tsx) covers fast/long wait, matching source, retry focus and stale close/target/dispose; no extra Host read. |
| Shared shapes, T5 | [Shared skeleton](../../../packages/learn/src/client/library/read-skeleton.tsx) has list, About, program and material shapes and the native role; CSS removes the shimmer on reduced motion. Current program and material rendering stays on its existing behavior until 04 wires those shapes. | Five exact ticket PNGs plus two reuse shape references inspected from the 91 saved artifacts. No live stand/browser or candidate pairs were generated in 03; 06 owns actual timing, animation, geometry and accessibility observation. No new Penpot operation. |

- **Review and checks:** Standards found two major issues (retained origin and once-only live announcement); Spec confirmed the retained-origin major. Both axes rechecked only their findings and fixed hunks; no critical/major open. The first ticket check reported a source-folder regression; moving the presenters to their owner kept the gate and passed the rerun. On corrected `86cad89`, integrated `pnpm run check` and `check:package` both exited 0: 2,293 passed, 3 skipped, 135 offline stand tests, 100% measured branches (6,119/6,119). `git diff --check` and commit message checks passed. Task evidence `g3-integrated-check.{stdout,stderr,exit}` and `g3-integrated-package.{stdout,stderr,exit}`. Model: `openai-codex/gpt-6.2-sol` high ×3 implementers, xhigh ×2 reviewers, including their targeted rechecks. No live stand, dependency/Host registration, G1 fixture, pager, glyph or design changes. Next group: 04 only.
