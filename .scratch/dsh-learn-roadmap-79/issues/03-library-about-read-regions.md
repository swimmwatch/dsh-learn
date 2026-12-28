# 03: Present one delayed read region for library and About

**Status:** ready-for-agent

**Blocked by:** 02. Group 3; 04 consumes the same presenter.

## Inputs and ownership

- [Spec D3 and verification](../spec.md#L37-L50), [Task T1/T4/T5](../../dsh-learn-roadmap/issues/79-stabilize-panel-loading.md#L33-L50), [component reply seam](../../../tests/client/mounted-panel.ts#L24-L144).
- [LIB-24–28](../../../docs/business-logic/library-and-navigation.md#L79-L98), [ABOUT rules/states](../../../docs/business-logic/library-and-navigation.md#L177-L205), [getCourse state contract](../../../docs/contracts/reading.md#L299-L319), [NAV-46](../../../docs/business-logic/library-and-navigation.md#L288-L300).
- [Copy ownership](../../../packages/learn/src/client/library/use-course-list.ts#L6-L31), [About presentation](../../../packages/learn/src/client/panel.tsx#L49-L67), [list skeleton owner](../../../packages/learn/src/client/library/list-state.tsx#L121-L174) and [shared window architecture](../../../docs/ARCHITECTURE.md#L131-L138).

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

- [ ] A quick response shows no skeleton; a long request shows a single localized waiting region with the shared skeleton and native `--dsw-alias-bg-skeleton`. Soft shimmer becomes static with reduced motion.
- [ ] The same long read is not restarted or announced twice if the visible copy changes. Settle, Back, target change and disposal cancel its presentation; stale callbacks cannot reopen a route.
- [ ] A confirmed list remains during reread and its controls stay placed. First-load failure is not empty state and retries its original read. No pager move or live-search behavior.
- [ ] About shows matching opening row title, short description, counts and metrics before its response. Pending/error occupy the missing region and preserve safe confirmed content and same target retry, without inventing fields or adding reads.
- [ ] Deliver the reusable program/material shapes for 04 with no separate loader implementation, progress line, theme-specific branch or added dependency.
