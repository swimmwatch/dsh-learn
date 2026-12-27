# 03: Show the lesson frame, markers and outline

**What to build:** On selecting a prepared lesson, show its header and step markers and let the learner navigate the course via a responsive outline. The reading frame stays present when navigation fails; only the outline contains its error and retry.

**Blocked by:** [02 — program page and reading selection](02-open-course-program.md), for the real selected lesson, window intents and panel route.

**Status:** resolved

## Inputs

- [Specification D4/D6 and stories 10–16, 19, 23](../spec.md#L46-L48) (26–32, 35, 39, 46, 48); [Task UI scope and criteria](../../dsh-learn-roadmap/issues/07-course-program.md#L29-L39) (29–39, 54–68, 128–140); [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа) (251–267).
- [NAV lesson, outline and responsive rules](../../../docs/business-logic/library-and-navigation.md#L271-L299), [outline error/retry and current step](../../../docs/business-logic/library-and-navigation.md#L305-L326), [marker completion](../../../docs/business-logic/library-and-navigation.md#L355-L363), [lesson/marker DTO](../../../docs/contracts/entities/course.md#L750-L779).
- [Design package](../../design-remaining-2084/coding-agent-current/README.md#что-читать) (5–13); [DESIGN navigation and progress](../../../DESIGN.md#navigation) (198–237, 335–350, 375–377); [handoff on input, contrast and focus](../../design-workflow-2026-11-12/final-handoff.md#L259-L272); [approved snapshot decisions](../spec.md#L54-L78).
- Existing [panel](../../../packages/learn/src/client/panel.tsx#L29-L109), [locale](../../../packages/learn/src/client/locale.ts#L1-L26), [window snapshot/subscription](../../../packages/learn/src/client/library/window.ts#L85-L164), [mounted-panel test seam](../../../tests/client/mounted-panel.ts#L121-L155), [axe helper](../../../tests/client/axe.ts#L8-L12); consume 02's real route and intents. Use the existing components and layout tokens, not a second UI kit.

## Screens and snapshot paths

Paths are relative to the read-only [Light 2295 root](../../dsh-learn-roadmap/screens.md#where-the-designs-are) (7–12). Use the [canonical state names](../spec.md#scenario-and-design-coverage) (54–60).

| State | 300 px | 480 px | 640 px | 1440 px |
| --- | --- | --- | --- | --- |
| `NAV-PROGRAM`: `Program 2.1` | `V300-03/cce83b1c-a731-8066-8008-f1042ed7969b.png` | `V480-03/6355b972-e08b-8059-8008-f104ef883fe0.png` | `V640-03/6355b972-e08b-8059-8008-f1051e8c06a6.png` | Use wide frame geometry below and tree shape from 640 |
| `NAV-PROGRAM`: `Program 2.2` | `V300-03/cce83b1c-a731-8066-8008-f1042ed7ffdf.png` | `V480-03/6355b972-e08b-8059-8008-f104ef884da9.png` | `V640-03/6355b972-e08b-8059-8008-f1051e8c0846.png` | Same wide layout with 2.2 current |
| `NAV-ERROR`: `program21 / navigation` | `V300-04/cce83b1c-a731-8066-8008-f1042ed7ffa1.png` | `V480-04/6355b972-e08b-8059-8008-f104ef884d6b.png` | `V640-05/6355b972-e08b-8059-8008-f1051e8c0808.png` | `V1440-06/56dfeee2-bda7-806c-8008-f105dc772764.png`: `text / navigation-only / 1440`, outline/error and lesson chrome only |
| `NAV-ERROR`: `program22 / navigation` | `V300-05/cce83b1c-a731-8066-8008-f1042ed7c141.png` | `V480-04/6355b972-e08b-8059-8008-f104ef884f0b.png` | `V640-06/6355b972-e08b-8059-8008-f1051e8c660e.png` | Same wide layout with 2.2 current |
| `NAV-RESTORE`: `program21 / navigation-restored` | `V300-05/cce83b1c-a731-8066-8008-f1042ed7fef0.png` | `V480-05/6355b972-e08b-8059-8008-f104ef880091.png` | `V640-07/6355b972-e08b-8059-8008-f1051e8c0757.png` | No board: wide frame plus recovered 640 tree |
| `NAV-RESTORE`: `program22 / navigation-restored` | `V300-06/cce83b1c-a731-8066-8008-f1042ed7c090.png` | `V480-05/6355b972-e08b-8059-8008-f104ef884e5a.png` | `V640-07/6355b972-e08b-8059-8008-f1051e8c655d.png` | No board: wide frame plus recovered 640 tree |

`C-11` states `Module · expanded`, `Module · collapsed`, selection and narrow keyboard focus use `C-11/e24280e9-9035-8039-8008-eaad0591e88d.png` (no breadcrumbs or step rows). C-13 `C-13/e24280e9-9035-8039-8008-eaad05c12691.png` informs progress, not new actions. Treat Dark as a semantic role comparison, not a complete captured state set.

## Expected files

Under `packages/learn/src/client/`: `reading/lesson-frame.tsx`, `reading/outline.tsx`, `reading/lesson-copy.ts`, with small changes to `panel.tsx` and `locale.ts`; test in `tests/client/lesson-frame.test.tsx`. Keep layout and DOM focus in the reading view; retain the window inputs/commands from 02 and do not edit the activity stream or window read controller. Plan about 25–32 KB of document inputs, six code inputs and about 300–340 changed lines across six files.

## Acceptance criteria

- [ ] Render real lesson title, completion count and earned points, and only SVG step markers in the bar; the current marker is apparent, completed markers show a check but retain kind in the accessible name, and every marker selects its own stable step ID by keyboard or pointer without a write.
- [ ] The outline shows the course title, pin, segmented progress and module side indicators. Show modules and lessons, highlight the current lesson and identify its collapsed module, expand modules initially, and show unprepared captions without lessons; no step rows, breadcrumbs, inert footer icons or prototype controls. Long titles wrap.
- [ ] Use panel width, not monitor width. The beside-step menu and pin reflect and change the same in-memory preference; the overlay never opens on its own, opens from the named menu, closes on lesson choice and leaves that preference unchanged. Resize preserves IDs, input and focus; return from the overlay lands at the relevant control. «Моё обучение» remains reachable at the right of the lesson bar.
- [ ] Render a local outline error with retry when the window reports it; preserve the lesson header/markers/current frame. Recovery renders the same current lesson, not a last place. Keep keyboard focus, accessible names and semantic colors; no duplicate spinner for a local control. The mocked stream scenario triggering these states is exercised in 04 after group integration.
- [ ] Through `apply(ctx)` with supplied `ProgramView` values, check the header, completion/partial progress, marker intent, outline structure and keyboard behavior. Markup, sizing or marker failures change `reading/lesson-frame.tsx`; outline/pin/focus failures change `reading/outline.tsx` or `panel.tsx`; label failures change `reading/lesson-copy.ts`. Later use actual browser widths and theme roles; do not infer runtime parity from PNGs.

## Comments

### Implementer self-check

The named cases are in `tests/client/lesson-frame.test.tsx`; the program entry regression also runs from `tests/client/program-page.test.tsx`. Tests mount through `apply(ctx)`. Projected failure and refusal snapshots exercise only the rendering and retry intent; stream ordering, freshness, refusals and actual rereads belong to 04.

| Rule | Code | Evidence |
| --- | --- | --- |
| D4; stories 10–11; NAV-14–18/38; lesson/marker DTO; PRD §8.1; Task criteria 130/132 | `LessonMarkers` and `LessonFrame` render the authoritative title/count/score, SVG-only buttons and completed check, with kind and completion in the accessible name. The bar forwards exact IDs to the existing `selectStep`; no reads or writes on a marker. | `lesson results and SVG markers show kind, completion and the current step without a read or write`; earlier-to-later entry in `ordered modules and metrics give access to a later prepared lesson even with unfinished work`. |
| D4; stories 12–13; NAV-19/20/29/40/50/51; DESIGN Navigation/Progress; C-11/C-13 | `Outline`, `OutlineModule` and `lesson-styles.ts` show the weighted segments, module side progress and current lesson; initially expanded disclosures annotate the current module when collapsed. Unprepared entries have a static caption, with no lessons or launch action. Titles wrap; no step rows, breadcrumbs, prototype or footer controls. | `the beside-step outline shows real progress, preserves the current module when collapsed, and reopens expanded`; rendered wrap, color contrast and visual density are deferred to the actual browser samples. |
| D4; stories 14–16; NAV-25/27/28/39/42–45; Task criteria 132–133; design handoff Note 9 | `LessonFrame` measures its panel, uses `setOutlineOpen` and keeps the lesson DOM through layout changes. Beside-step menu and pin set the same preference; narrow menu and Escape address only the transient overlay. Pin is offered only where it can change beside-step visibility. The menu takes focus if a focused control becomes hidden; picking another lesson focuses its heading. | `opening the overlay, resizing and selecting another lesson preserve the reading context and pin preference`; copy ownership regression in `keyboard navigation focuses the initiating copy, not the loading copy`. Independent windows/chat lifetimes stay with the pre-existing window owner. |
| NAV-21–24/26/30/51; spec Out of Scope | No lesson body, Next, completion write, persistent preferences, diagnostic, preparation or chat workflow is added; `Panel` uses the existing lesson/step and return intents. | The marker case scans only marker controls and unchanged call sequence; overlay outline structure case excludes step buttons and unprepared actions. |
| D6; story 19; NAV-31/46; Task criteria 133; DESIGN semantic roles | `FailedOutline` distinguishes transient retry, non-retryable unreadability and generic failure; `Panel` sends only one primary-copy loading presentation and never replaces the ready lesson because the outline read failed. `Outline` keeps its own focus target; recovery uses the same selected lesson and marker. | `outline retry and recovery keep the selected marker and render only one pending indicator`; `outline failure keeps focus on a surviving marker and reopening the failed tree focuses its region`. |
| D6 and Task criteria 139; NAV-32–37, readiness and missing/deleting/stale refusals | `Panel` and `programNoticeCopy` render safe localized notices in the active pane. Rows are keyed by IDs and readiness is projected, not recomputed. The window owns the request, invalidation and refusal decisions. | `window notices remain localized and report absent courses or a stale navigation choice without backend detail`; setup for actual refresh, deletion and stale replies is in 04, not a second local proof. |
| Story 23; NAV-50; handoff Note 9; DESIGN Colors and Dark definitions; Task criteria 134 | Native Button/DisclosureRow and localized names; scoped focus, wrap, hit sizing and progress via semantic theme roles. No extra locale or control system. | The beside-step case runs axe-core (DOM rules only); panel layout/tone, rendered contrast in each of the four themes and actual browser tab order remain for integrated acceptance. |
| AGENTS Expression readability; Architecture Shared mechanisms | `Panel` selects the ready data, notice and loading owner before render; components name the label, current and failure decisions and keep focus and native subscriptions with the mounted view. Existing route, locale, read result, loading and intents are reused; no controller, transport, write or vendor proof is added. | Focused `apply(ctx)` cases cover unchanged downstream reads/writes, route availability and local layout/failure decisions. |

Read-only design inputs checked: all cited 300/480/640 2.1 and 2.2 normal, error and restored snapshots, the existing wide navigation-only error, and C-11/C-13. For missing wide boards, use the wide error frame and the corresponding 640 tree; omit displayed lesson body and prototype controls. Treat both themes as semantic roles, not an exact pixel acceptance claim.

Verification: frozen install, focused client rerun (23 passed), full `pnpm run check` (82 suites: 1,434 passed, 3 skipped; 100% branch coverage; offline stand regressions: 7 suites, 47 passed), whitespace and Conventional Commit message checks passed. The tracer failures were observed for the missing frame, missing outline, focus on resize and missing local outcomes. The first focused attempt needed generated RPC artifacts; earlier aggregate attempts caught type coverage, lint and branch coverage findings. Each outcome is retained as separate stdout, stderr and actual exit files under `.local/task-runs/dsh-learn-roadmap-07/03/`. No packaging configuration changed. Live layout, theme contrast and the stream-fed scenario remain integration evidence, not claimed by this ticket.

### Group 3 correction self-check

| Rule | Code | Evidence |
| --- | --- | --- |
| D4; NAV-19/39/43/44; criterion 3: show the pin without changing the beside preference from an overlay | `Outline` renders the reference pin as a decorative icon in an overlay. In beside mode it remains an actionable button. | `opening the overlay, resizing and selecting another lesson preserve the reading context and pin preference` checks that the overlay pin is decorative, not a control, and that resize and selection retain the preference. |
| D5/D6; NAV-31/46; criterion 4: keep accepted structure and present one indicator for actual work, not local toggles | `Panel` uses the existing primary-copy choice; only an initial read uses a skeleton. `ProgramPage` renders a status above the program tree; `LessonFrame` keeps the status outside the togglable outline. Pending Retry leaves the local failure visible and disables that same action. | `real refreshes retain the program and announce once even with the primary outline closed` checks preserved rows, a closed narrow primary, handoff to the beside copy, no extra skeleton and no status for local changes. `a streamed outline failure retries the same course and recovers the current lesson and marker` and `outline retry and recovery keep the selected marker and render only one pending indicator` check the local outcome and stable frame. |
| D1/D4, LIB-56: deferred navigation keeps focus with the initiating copy and does not invent a diagnostic action | `Panel.chooseLesson` receives the window outcome only after validation; `ProgramPage` still explains a diagnostic refusal at the chosen row. | The real-refresh mounted case clicks a row in the non-primary copy before the answer and checks focus on that copy's resulting heading. Existing mounted tests exercise the diagnostic explanation and unlock. |

The narrow pin uses the visual reference but is not a focus stop. Actual browser layout, contrast and Tab traversal remain product-check evidence; no stand or browser was run in the correction.

- 2026-12-27 (UTC) — The correction's focused Client check passed (96 tests, including the six lesson-frame cases). The integrated pipeline passed with 1,449 tests, 3 skipped, 100% branch coverage and 47 offline stand regressions; package verification passed. See 04's correction entry for the separate check artifacts.
- 2026-12-27 (UTC) — Resolved after integration of `f124b54623dac79b6c5d1d80c8966c88654266b8` and one targeted review recheck. The reading frame, responsive outline and local recovery passed the agreed offline seam; browser rendering remains for step 6. See the [Group 3 outcome](../map.md#group-3-outcome).

### Final review correction self-check

| Rule | Code | Evidence |
| --- | --- | --- |
| D1/D4, stories 15–16, NAV-36/37: different windows can keep different open steps; copies within a window share a step; chat and workspace changes preserve it | The existing `client/index.ts` mount and `LibraryWindow` still own reading state rather than a chat or pane. | `open steps are shared by copies of one window but independent between windows` mounts two windows and a second copy, checks the rendered current markers and one addressed read per window. `Keep the open step while switching the native workspace and chat` adds the direct scenario to the existing Playwright flow; no browser execution here. |
