# 10: Distinguish loading, empty and failed lists

**What to build:** The learner can distinguish an initial read, a requested-page read, an empty library or view, no search results, and read failure. Retry does not lose the learner's place or take away the view navigation.

**Blocked by:** [08 — one live window](08-keep-one-window-live.md).

**Group:** 5

**Status:** ready-for-agent

## Inputs

- [Spec D2/D4/D7–D8 and T3](../spec.md#implementation-decisions) (50, 54, 60–62, 82); [LIB state and rule table](../../../docs/business-logic/library-and-navigation.md#13-состояния-и-переходы) (54–56, 79–99); [list empty/errors](../../../docs/contracts/reading.md#listcourses) (175–198); [accepted design baseline](../../dsh-learn-roadmap/issues/05-course-library.md#decided-by-dot) (181–183). LIB-22–28/29/60, NAV-46.
- [DESIGN components and responsive behavior](../../../DESIGN.md#components) (296–307, 335–338, 375–377); [screen inventory](../map.md#light-state-inventory) (`LIB-LOAD`, `LIB-ERROR`); [Client composition seam](../../../tests/integration/client-module.test.ts) (42–76, 103–129) and 08's typed controller/view handoff. Consume outcomes and action callbacks, not raw RPC messages.

**Design:** `LIB-LOAD` and `LIB-ERROR` at indexed 300/480/640/1440 widths. `Loading / library / 480 / page1`: `V480-06/f66d7d1d-7e5f-802a-8008-f30a2e9ecafc.png`; `Loading / all / 640 / page2`: `V640-14/f66d7d1d-7e5f-802a-8008-f30b6ade5e0b.png`; first error `02 Errors / Error / all / load / 640 / Full content`: `V640-03/6355b972-e08b-8059-8008-f1051e8ca7e7.png`; `Error / library / requested page2 / 480`: `V480-05/f66d7d1d-7e5f-802a-8008-f30aa501678a.png` (2295 reference only if superseded). C-05 `C-05/e24280e9-9035-8039-8008-eaad05365601.png` for the empty/loading/error patterns, plus C-02 `C-02/e24280e9-9035-8039-8008-ea7c612156f9.png` for focus/disabled. No separate board exists for the three library empty states.

**Expected changes:** Client library list-state renderer and its co-located style/locales under `packages/learn/src/client/library/`, and `tests/client/library/list-states.test.tsx`. Consume 08's render boundary and common primitives; no edits to 09's rows/cards/copy or to 08's controller. Parent integrates shared mounting/dictionary glue once if needed. Forecast: about 18 KB docs, 4–6 code inputs, 220–280 changed lines in about 4–5 files.

**Test seam:** Existing composed Client with independent typed pending/error/empty fixtures, real primitives, and a captured retry/clear intent through the normal state interface. No dependency, unknown-outcome overlay or alternate browser.

## Acceptance criteria

- [ ] First load and page load keep view navigation usable and replace only the list area, with exactly one load indicator. Page load identifies the requested page. A late prior result cannot change the active view's state; reuse 08's controller.
- [ ] First and page errors hide the count, never claim courses disappeared, and offer «Повторить загрузку» of the same view/query/page. The page error names the requested page and preserves parameters; do not introduce a modal, recovery transaction or new confirmation.
- [ ] Distinguish «Курсов пока нет» with chat explanation, «Здесь пока нет курсов» with the menu, and no search results with the query and «Очистить поиск». No launch or chat button. An unreadable-only library is not the wholly empty state.
- [ ] Render English/Russian via the existing locale service, appropriate focus/disabled/error semantics and host theme roles; do not claim exact visual match for known unavailable or stale exports. Normal later browser validation is owned by 11.
