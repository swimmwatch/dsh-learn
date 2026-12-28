# 03: Restore the About and Program course rails

**What to build:** A learner can identify the course and the distinct return controls on both wide views, with the narrower About title free of the leading book. The two compositions use the same established frame edges and preserve the reader's place when moving, waiting, returning or resizing.

**Blocked by:** [01 — Restore About summary and actions](01-about-summary-and-actions.md#L1-L7) and [02 — Restore program hierarchy and read states](02-program-hierarchy-and-read-states.md#L1-L7). Their local page markup and styles (and 02's scoped capture owner if extended) must be integrated first. No additional product dependency.

**Status:** ready-for-agent

## Input sections

- [Spec stories 7–9](../spec.md#L23-L25), [stories 13–17](../spec.md#L29-L33), [D2](../spec.md#L44-L47) and [frame/state portions of D4–D5](../spec.md#L54-L62). [Task A2/A3/P2 and no-jump criteria](../../dsh-learn-roadmap/issues/81-polish-about-program.md#L71-L74), [preparation: exact source boundary](../../dsh-learn-roadmap/issues/81-polish-about-program.md#L111).
- [ABOUT-02–04](../../../docs/business-logic/library-and-navigation.md#L182-L184), [NAV-27/28](../../../docs/business-logic/library-and-navigation.md#L288-L289), [NAV-46/50](../../../docs/business-logic/library-and-navigation.md#L296-L297) and [Program return and read states](../../../docs/business-logic/library-and-navigation.md#L307-L313). [DESIGN responsive behavior](../../../DESIGN.md#L375-L379) and [design acceptance: comparison and interactions](../../../docs/agents/design-acceptance.md#L7-L31).
- Reuse without editing [frame tracks](../../../packages/learn/src/client/library/view-styles.ts#L117-L135) and [theme roles](../../../packages/learn/src/client/library/panel-palette-styles.ts#L1-L21). The existing icon source and router stay unchanged. Read [What to test](../../../AGENTS.md#L68-L76).

## Screen states and boards

Use the [exact About state IDs and paths](01-about-summary-and-actions.md#L17-L24) for `LIB-ABOUT` ready, pending and description error at 300/480/640/1440, and the 1440 row of [the exact Program states](02-program-hierarchy-and-read-states.md#L17-L26) for `NAV-PROGRAM`, `NAV-LOAD` and `NAV-ERROR`. These are slices of the same boards, not a second capture set. Files are in `.local/task-runs/dsh-learn-roadmap-81/design/` relative to the owning Task worktree.

| Course rail comparison | Ready PNG | Pending PNG | Error PNG |
| --- | --- | --- | --- |
| About, 1440 | `f8154918-27cf-80ee-8008-f1980f3efcbe.png` | `bb65c48f-7d07-8089-8008-f30e7f45a928.png` | `f8154918-27cf-80ee-8008-f1980f3efd14.png` |
| Program, 1440 | `56dfeee2-bda7-806c-8008-f105dc774f0a.png` | `bb65c48f-7d07-8089-8008-f30e2987e6ec.png` | `56dfeee2-bda7-806c-8008-f105dc775049.rev2295.png` (not a fresh PNG) |

- About wide: tonal rail, course title and icon tile, labelled «К курсам» arrow and course navigation; keep the central content heading/description and right summary distinct. About narrow: remove the leading book at 300/480/640 in ready, waiting and failure without sacrificing the course heading or focus. The narrow Program's existing identity and return are not a new layout mode.
- Program wide: tonal rail with the existing book presentation, course title, «Моё обучение» and current metrics, which remain even where an older board omits them. Keep the Program main edge rather than moving to the pending board's prototype inset. `C-01` `585ce1b5-f426-8075-8008-ea6578962a9c` and `C-02` `e24280e9-9035-8039-8008-ea7c612156f9` in the same directory guide native quiet return actions and input states, not a new button type.

## Expected changes

- About [page](../../../packages/learn/src/client/library/about-page.tsx#L115-L161) and [styles](../../../packages/learn/src/client/library/about-styles.ts#L15-L89), Program [page](../../../packages/learn/src/client/reading/program-page.tsx#L210-L257), [base styles](../../../packages/learn/src/client/reading/program-style.ts#L1-L16) and [wide styles](../../../packages/learn/src/client/reading/program-style.ts#L74-L82): rail/header/return and their scoped responsive styles only. No router, frame, palette, global focus, scroll owner or course icon source edits.
- Reuse [About icon/return component coverage](../../../tests/client/library/about-navigation.test.tsx#L628-L695), adjusting the existing case only if needed for the moved presentation. Extend [the scoped About/Program browser owner](../../../tests/e2e/russian-design-about-program.ts#L446-L506) only for missing owned rail/return geometry; reuse [the existing pane/transition measurement](../../../tests/e2e/library-appearance.ts#L661-L737) unchanged. Up to six changed files, about 180–260 lines.

## Acceptance criteria

- [ ] At 1440 px the About rail has a distinguishable tonal surface, course title, icon tile, clear labelled back arrow and page navigation. The description/main heading and right summary retain their positions. The About title at 300/480/640 px has no leading book tile in ready, waiting or error.
- [ ] At 1440 px Program has a distinguishable rail, course title and existing book tile. «Моё обучение» still opens the established target and known metrics stay visible. Rail and main content edges reuse DSL-79's alignment in ready, pending and error; the old samples do not move the common frame.
- [ ] About Back returns to the previous library view, query, page and usable row. Measure headers, rail/content edges and scroll before, during and after navigation, waiting and error/retry at a fixed width; common regions do not jump. On resize, measure the expected reflow and preserve effective focus, selection and reader context. No new chat, stored place or navigation rule.
- [ ] Both return actions stay readable, visibly responsive and keyboard-focusable without movement or an intrusive ring after actual pointer input. Run the existing scoped comparison and accessibility checks on the real candidate; visual fixtures/historical photos alone are not proof of modality or geometry stability.

## Verification plan

| Obligation | Smallest owned witness |
| --- | --- |
| Current course and addressed return (criteria 1–3) | The [About origin/focus case](../../../tests/client/library/about-navigation.test.tsx#L417-L491), [icon case](../../../tests/client/library/about-navigation.test.tsx#L628-L695) and [Program return case](../../../tests/client/program-page.test.tsx#L141-L179) already prove control targets and continuity through the mounted views. Check `about-page.tsx` and `program-page.tsx` if their render changes those outcomes; do not copy cases from 01/02 or change shared routing to fix presentation. |
| Actual rail, focus and geometry (criteria 1–4) | `about-styles.ts` and `program-style.ts` own rail appearance. Check the same 01/02 pairs, with one scoped cross-view anchor/resize/Back measurement and input-modality evidence from the existing browser seam. Reuse 01's About and 02's Program Retry evidence; do not replay error scenarios just to measure the same unaffected frame. Both fresh Program error PNGs remain open per [the map](../map.md#board-files-and-comparison-scope). |
