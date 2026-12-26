# 11: Browse and verify the four views

**What to build:** The learner can switch among all four library views, search where available and browse numbered pages of the actual profile library. The ordinary disposable product scenario verifies the resulting panel, not the native dependencies in isolation.

**Blocked by:** [03 — opt-in sample set](03-seed-opt-in-sample-set.md), [09 — course rows and cards](09-show-course-status.md), [10 — load, empty and error states](10-show-load-empty-error.md).

**Group:** 6

**Status:** ready-for-agent

## Inputs

- [Spec D4/D7–D8, T3–T4 and scenario 13](../spec.md#implementation-decisions) (54, 60–62, 82–83, 111, 130–145); [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа) (244–267); [LIB views and controls](../../../docs/business-logic/library-and-navigation.md#12-правила) (28–43, 120–136, 149–157); [per-view requests and page response](../../../docs/contracts/reading.md#listcourses) (119–127, 146–159, 175–198). LIB-01–13/30–44/57–59.
- [DESIGN](../../../DESIGN.md#components) (296–318, 364–377); [state inventory](../map.md#light-state-inventory) and [accepted look](../../dsh-learn-roadmap/issues/05-course-library.md#decided-by-dot) (181–183). Consume exact outputs of 03, 08, 09, 10. [Existing normal Playwright product case](../../../tests/e2e/stand.spec.ts) (153–257, not the separate Task 45 carrier fixture starting at 318); [browser guide](../../../docs/TEST-STAND.md#deterministic-browser-acceptance) (54–61) and [workflow product check](../../../WORKFLOW.md#product-check) (checked-out baseline 143–156; reread after merge).

**Design:** `LIB-LIST` view navigation and paging, 300/480/640/1440. Anchors: All 300 `V300-01/cce83b1c-a731-8066-8008-f1042ed81bf4.png`; InProgress 480 `V480-01/6355b972-e08b-8059-8008-f104ef884f49.png`; All 640 page 2 `V640-01/6694e711-09ae-8097-8008-f1a994c094d2.png` (revision caveat); S1 1440 `V1440-01/56dfeee2-bda7-806c-8008-f105dc76d30c.png`. C-10 `C-10/e24280e9-9035-8039-8008-eaad03e5b2df.png`; apply C-01/02 for button and pager treatment. Use the load/error variants from 10 in the completed panel, without inventing boards or dead actions.

**Expected changes:** Client library view/navigation and locale ownership under `packages/learn/src/client/library/`, final presentation wiring in `packages/learn/src/client/panel.tsx`, focused `tests/client/library/views.test.tsx`, and the existing normal Playwright panel scenario in `tests/e2e/stand.spec.ts` (or its existing shared support where necessary). Do not rewrite the native fixture test, driver, auth handling or signer. Forecast: about 26 KB docs, 7–9 code inputs, 290–335 changed lines in about 6 files, including the ordinary browser assertion changes.

**Test seam:** Component tests through the composed `apply(ctx)` seam for paging/search/keyboard cases including variants requiring fake responses. Extend one ordinary Playwright product path with the opt-in fixture for actual library, current chat/visibility, refreshed data, focus and visual accessibility. Run it at the authorized product-check step, not during planning; no repeat of Task 45/60 dependency evidence.

## Acceptance criteria

- [ ] All four views request the specified list from the window owner; «Моё обучение» has recent cards plus «Прохожу сейчас» and no search. The other views have heading, count and search; «Искать» and Enter submit a title query, view/search transitions reset to page 1 and a view change preserves the query.
- [ ] Paging displays range/total/current page and available directions, is absent for one page, never reloads on current page/disabled arrows, and navigates to the returned corrected page. Resize preserves view and focus and the long list is scrollable at the sampled widths.
- [ ] One ordinary product scenario exercises the installed panel with two courses and two chats in both directions, the real visible state and confirmed refresh via the fixture, and does not show Help, drafts, controls with no target, onboarding/diagnostic/teacher buttons or any chat UI. Use 08's controlled tests and Task 45/60 evidence for carrier/failure/restart branches, not repeated fault injection in Playwright.
- [ ] The normal product scenario checks baseline and `dsh-claude-style` Light/Dark, focus and keyboard/disabled behavior, no axe violations or page errors, and essential 3:1 contrast and scroll reachability. Compare against valid Light boards and Dark roles, documenting fallback cases with no pixel-fidelity claim. Use existing required full and package gates; no model, new transport or alternative driver.
