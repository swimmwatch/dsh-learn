# DSL-81: Restore About and program composition

**Status:** ready-for-agent

This status applies to the local specification. [Task DSL-81](../dsh-learn-roadmap/issues/81-polish-about-program.md) remains `claimed`; GitHub issue [#139](https://github.com/swimmwatch/dsh-learn/issues/139) and its card are unchanged. The authority is [accepted preparation](../dsh-learn-roadmap/issues/81-polish-about-program.md#preparation) at `f973f1df025c8eaf851b5e299a20e4dbce46ee` on base `779709de9d49b71c31171606154ed9b720e22c66`, which includes [DSL-79 / PR #169](https://github.com/swimmwatch/dsh-learn/pull/169).

## Problem Statement

It is harder than it should be for a learner to distinguish the course summary from its description, spot a lesson in the program, or tell which part is waiting for data. The earlier review showed weak surfaces and lesson numbers, cramped spacing on narrow panes and misplaced course identity on wide panes. Its frames did not establish a mouse-focus defect. The layout needs to be clearer without moving the learner's place, hiding known information or changing what opens.

## Solution

Make «О курсе» and the course program visually distinct within the existing Better Sidebar tab. Keep the approved course summary, prose, topics, program order and results; restore their hierarchy, surfaces, controls and responsive layout. Keep the existing navigation and read regions stable when a learner moves, waits, retries or returns. Use the same Russian course as DSL-79 for comparison, with native and synthetic results recorded separately.

## User Stories

1. As a learner, I want «В курс входят» on its own quiet surface, so that I can find the facts about the course before reading its description.
2. As a learner, I want the complete description with clear section headings, so that I can judge what I will learn and what I need to know first.
3. As a learner, I want missing prose to be distinguished from an unreadable description, so that I know whether retrying can help.
4. As a learner, I want the plan's topics in order with readable, quieter unprepared rows, so that I can distinguish available material from planned material.
5. As a learner, I want prepared counts and the read-only threshold alongside separate points, formal result and material progress, so that I do not confuse passing with finishing the material.
6. As a learner, I want «Описание» clearly marked as current and «Содержание», «Содержание курса» and «Подробная программа» to open the same program, so that I can reach it from where I am reading.
7. As a learner, I want «К курсам» to return to my previous library view, query, page and usable row without switching chat, so that inspecting a course does not interrupt my work.
8. As a learner, I want the wide About and program rails to identify the course and make their return controls obvious, so that I can keep my bearings while reading beside them.
9. As a learner, I want the narrow About heading without a leading book tile and the program to give its metrics and first module enough space, so that the content fits the pane without crowding.
10. As a learner, I want strong lesson numbers, readable wrapping names and clear module-to-lesson hierarchy, so that I can scan a long program at any width.
11. As a learner, I want to open the first step of any available prepared lesson without completing earlier modules, so that I can follow the program in the order I need.
12. As a learner, I want each unprepared module to retain its weight, maximum and caption without artificial lesson rows, so that I can see what is planned and know that preparation starts in chat.
13. As a learner, I want the course identity and available metrics to stay visible while the description or program is read, so that a short wait does not flash and a long wait does not make me lose context.
14. As a learner, I want a local error and a repeat of the same retryable read, so that a failed response does not look like missing prose or an empty program.
15. As a learner, I want the last confirmed content to remain during a refresh and common regions to stay put across navigation and resizing, so that I do not lose my place to a pending or late response.
16. As a learner, I want visible keyboard focus and clear pointer hover and press without an intrusive mouse focus ring or moved neighbors, so that controls are predictable in either input mode.
17. As a learner, I want meaningful states, focus and surfaces to stay distinguishable in the supported themes, so that the same page remains usable after a theme change.
18. As a reviewer, I want matching Russian reference and candidate views with separately identified native reads and synthetic visual metrics, so that a visual comparison does not imply support for stored progress or prove an interaction.

## Implementation Decisions

### D1 — About content and navigation

- At 300/480/640 px arrange the heading and short description, page navigation, «В курс входят», prose and topics in the narrow composition. Omit a leading book tile in the narrow title. Give the summary a distinct tonal surface, not a hard outline, and make the current «Описание» more prominent. Keep «Содержание» as navigation to a different page, not a fabricated local tabpanel. Use soft borders for the two named program buttons; all three actions choose the same course program.
- Render the existing nonempty stored sections «О курсе», «Чему вы научитесь», «Для кого этот курс», «Начальные требования» and «Как устроено обучение», then the ordered «Темы курса» from the plan. Omit empty prose sections; on successful absence show the existing «Описание пока не добавлено» without hiding the summary, topics or program actions. Tone down the whole unprepared topic row, including its title, while keeping the existing caption legible. An unstarted module says «Не подготовлен», not «готовится».
- Keep prepared lesson and step counts limited to prepared modules, retain the plan and threshold as read-only, and display earned points, formal result and material completion separately. Do not copy illustrative numbers into product data or infer that a passed course has 100% material progress.

### D2 — Course identity, return and responsive frame

- Use the available pane width, not viewport width; 300/480/640/1440 px are comparison samples, not new breakpoints. At 1440 give About and Program their own toned course rail using DSL-79's shared alignment. About has a title and icon tile in the rail, «К курсам» with a clear arrow, page navigation, and a distinct prose column and summary on the right. Program keeps its course title, existing book presentation, known wide-rail metrics and «Моё обучение» route; the older wide board's «К курсам» label and omitted metrics do not change that contract.
- Preserve About Back's actual library origin and the program's existing return target. Keep the existing selection, usable focus and scroll anchors through Back, retries and resize. Do not create a second frame or change shared routing, focus handling, scroll ownership, palette or icon source; apply the composition and any necessary focus styling in the owned About and Program views. No change to chat, last place or study state from opening these read surfaces.

### D3 — Program hierarchy and access

- Show stable program title and metrics, then at narrow widths restore the spacing from metrics to «Программа курса» to the first module. At 1440 keep the first module close to the title separator. Make each lesson number one solid high-emphasis tile with legible digits; do not duplicate its number in the title. Titles wrap instead of truncating. Keep the established modules, lesson order, module weights/maxima and lesson step/point figures.
- Open a prepared lesson on its first step regardless of earlier completion. Keep the existing installed-course diagnostic restriction and explanation; do not bypass it or implement diagnostics. Show unprepared modules with their weight, maximum and existing caption and chat hint. They have no lesson rows or action that starts preparation. Preserve the existing all-unprepared presentation and do not conflate it with a read failure. The course program is not the lesson outline.

### D4 — Pending, error and refresh

- Keep one existing About read (`getCourse`) and one existing program read (`getProgram`), both with the current view shapes and the same change stream. About first read keeps the matching row title, short description, page navigation and available summary. Program first read keeps the matching course title, known metrics and return control. Reserve the affected region for missing facts; short reads show no skeleton, long reads use one contextual DSL-79 skeleton in that region, never a second indicator or a screen-wide overlay. Existing reduced-motion behavior remains.
- On an initial retryable failure, place the error and Retry in the description or program-structure region respectively; confirmed facts and independent actions remain available. On a matching reread, retain confirmed content during the read and a local refresh error. Retry the same course and operation for a transient failure; keep the existing behavior for removed, damaged or newer records, without a new recovery action. A cancelled or superseded read cannot replace the later target. Pending and error examples do not override the shared frame or retained facts.

### D5 — Native controls and meaningful states

- Use existing public DSH controls and icons where their semantics fit, and existing Learn compositions and semantic theme roles for the rail, summary, lesson number and read regions. No new UI system or hardcoded Penpot palette. Preserve discernible surfaces and solid number tiles; require at least 3:1 for meaning-bearing states, scales, inputs and focus, while keeping labelled button and card borders soft.
- Keep hover and press visible for enabled program rows and About navigation/actions without changing neighboring geometry. Preserve visible keyboard focus and existing disabled semantics. Establish input modality with real keyboard and pointer actions; only correct a pointer focus ring if it reproduces in the owned view. The C sheets are references for hierarchy and state, not requirements for prototype-only controls or literal browser outlines.

## Acceptance Mapping

### PRD scenarios

Numbers refer to [PRD §11](../dsh-learn/prd.md#L429-L462). Preservation rows cover only the named About/Program surface, not reimplementation or end-to-end testing of the wider scenario.

| PRD scenarios | DSL-81 coverage and states | Stories and decisions |
| --- | --- | --- |
| 4 | From About ready or description error, open the program; in Program ready, open any available prepared lesson at its first step. Preserve access while waiting, after transient failure and on retry. | 6, 10–15; D1, D3–D4 |
| 13 | About and Program ready, pending and error in the existing Better Sidebar tab are read-only and independent of the current chat. No onboarding, diagnostic, creation, installation or editing UI. | 1–8, 11–14; D1–D4 |
| 17 | About ready shows formal result independently of material progress and points, including a passed course with unfinished material; Program ready and known pending/error summaries retain the separate metrics without recalculation. | 5, 8, 12–14; D1–D4 |
| 5, 9, 14 | Preserve display of separate figures and a read-only threshold in About/Program ready, and known figures while reading. No studied action, progress formula, threshold change, attempt-limit change or scoring policy is delivered. | 5, 11, 13–15; D1, D3–D4 |
| 10 | Preserve the panel route and the usable library origin on About Back; keep shared anchors during Program navigation and reread. No durable place or draft restoration, workspace handling or chat deletion is delivered. | 7, 8, 15; D2, D4 |
| 2, 3, 15, 16 | Preserve the existing diagnostic explanation and access restriction in About/Program, and the unprepared module's caption with no action to prepare it. No diagnostics, authoring, preparation or export workflow is delivered. | 4, 7, 11–12; D1–D3 |
| 12, 21 | A change notification still refreshes the relevant read and retains its last confirmed view. No source, content, grading or version write is delivered. | 13–15; D4 |
| 20 | About/Program do not switch chat, send messages or write its draft. Quoting itself is outside this Task. | 7, 11; D2–D3 |
| 1, 6–8, 11, 18–19, 22–30 | Outside scope: course construction and material processing, explanations, practice/grading/attempts, transfer/defaults, link access and execution-environment workflows. The hosted platform check is a merge gate, not delivery of scenario 30. | No implementation or added tests for these workflows |

### Screen groups and states

Names follow the [screen registry](../dsh-learn-roadmap/screens.md#L20-L36) and [component sheets](../dsh-learn-roadmap/screens.md#L49-L65). The [preparation inventory](../dsh-learn-roadmap/issues/81-polish-about-program.md#L96-L110) fixes the board IDs. `{w}` is the actual indexed width, and `Full content` is a board suffix, not a fixed panel height.

| Group | Mapped states | Stories and decisions |
| --- | --- | --- |
| `LIB-ABOUT` | `01 Normal / Course {w} / About / Full content`; `Loading / about / {w} / page1`; `02 Errors / Error / about / description / {w} / Full content`, all at 300, 480, 640, 1440. Absent and partial prose reuse the ready composition and are contract variants, not additional boards. | 1–9, 13–18; D1–D2, D4–D5 |
| `NAV-PROGRAM` | `01 Normal / Sidebar {w} / 02 syllabus / Full content` at 300, 480, 640; `01 Normal / S2 — Программа курса / Full content` at 1440. The group's `Program 2.1` and `Program 2.2` states are lesson outline, owned by DSL-82 and excluded here. | 6, 8–12, 15–18; D1–D3, D5 |
| `NAV-LOAD` | `Loading / syllabus / {w} / page1` at 300, 480, 640, 1440. Reuse shared regions, not the older prototype's wide insets or missing known facts. | 8, 13, 15, 17–18; D2, D4–D5 |
| `NAV-ERROR` | `02 Errors / Error / syllabus / load / {w} / Full content` at 300, 480, 640, 1440. The `program21 / navigation` and `program22 / navigation` errors are outline-only (DSL-82), not program load errors. | 8, 13–18; D2, D4–D5 |
| `C-01` | Button — Base, `Ghost / Md / Default`: quiet transparent resting control without substituting a border for emphasis. Soft outline for the two labelled program actions. | 6–8, 16–17; D1–D2, D5 |
| `C-02` | Button — State matrix: Default, Hover, PressedPointer, FocusKeyboard, Disabled. Keep the distinction without copying literal outlines or inventing a press style where the native control uses its hover state. | 6–8, 14, 16–17; D1–D2, D4–D5 |
| `C-10` | Tabs and section switches: selected, hover, keyboard focus and unavailable examples; reference for appearance only. Theory/Practice and its draft example are not controls on About. | 6, 16–17; D1, D5 |
| `C-11` | Course navigation, Tree and breadcrumbs: module/lesson hierarchy, long labels, hover, focus, press and unavailable examples. No step rows, breadcrumbs or outline disclosure changes here. | 10–12, 16–17; D3, D5 |

## Testing Decisions

- **Owned About behavior:** extend the existing [mounted About content](../../tests/client/library/about-content.test.tsx#L90-L172), [actions](../../tests/client/library/about-actions.test.tsx#L39-L84), [read states](../../tests/client/library/about-read-states.test.tsx) or [navigation](../../tests/client/library/about-navigation.test.tsx#L263-L317) case that observes the changed page or content. Through the existing component seam, distinguish full/partial/absent prose and a real read failure, keep independent expected counts and results, observe prepared and unprepared text, and verify that the three actions, Back and retry keep their targets. Keep existing coverage where it already proves the obligation, rather than duplicating it.
- **Owned Program behavior:** use the existing [mounted program](../../tests/client/program-page.test.tsx#L140-L243) and applicable refresh seam to observe order, title/number, metrics, access, return and same-course retry without asserting private state or CSS structure. Preserve the independently expected first-step target and the unprepared module without lessons. Use the existing `apply(ctx)` and typed reply/refusal boundaries, not a new test harness, provider or content fixture. If a changed UI cannot be observed by a component test, use the existing browser seam rather than a vendor-only test.
- **Live comparison:** reuse the [DSL-79 opt-in Russian fixture and proof](../dsh-learn-roadmap/issues/81-polish-about-program.md#L88-L94) unchanged. The native sample has six modules/four prepared, 18 prepared lessons, 108 steps, 60/100 threshold and 0%/0 points. Use the existing synthetic overlay only for board values (16% material and 18/100 points); keep evidence of those separate from native reads and Penpot. The [About/Program capture owner](../../tests/e2e/russian-design-about-program.ts#L22-L92) already addresses 20 states. Cover the four Program load-error pairs through the [existing typed read refusal](../../tests/e2e/russian-reading-route.ts#L169-L202); no change to the shared read control or fixture. Do not repeat DSL-79's other states, or claim a runtime pass from its older candidate.
- **Visual and interaction pass:** use [design acceptance](../../docs/agents/design-acceptance.md#L7-L50) on the actual candidate, with same-state, full-height, neutral base Light pairs for the 24 owned states at 300/480/640/1440 px. Also check base Dark and `dsh-claude-style` Light/Dark, actual theme loading, meaningful contrast and axe-core. Observe actual hover, press, keyboard focus and pointer separately. Use the existing scoped held/refused reads to verify quick and long waits, Retry and Back. Measure header/rail/content edges and scroll before, during and after affected transitions rather than inferring stability from stills. Record first failures and rechecks separately. A fresh reviewer compares this Task's states and rechecks any corrections before merge; no new experiments that test DSH, SDK, browser or Playwright for their own sake.
- **Required gates, not new tests:** follow [the existing check and receipt rules](../../WORKFLOW.md#required-checks). Focused checks belong to the changed views and real paths above. The coordinator queues the corrected group aggregate once after review and any targeted rechecks through [the existing shared lock](../../docs/agents/task-runs.md#L69-L78); review handoffs do not run the aggregate. Keep the whole-Task review and package gate where required. For final merge use the [current hosted-CI route](../../WORKFLOW.md#L197-L202): recheck the fresh base and exact resolved/pushed candidate, and require Linux, macOS, Windows, `package` and `commits` green for that head. Record exact head/base and applicable PR policy and receipts; do not use a local run as a hosted pass or change CI in this Task.

## Out of Scope

- DSL-80 owns library, live search, pager and card composition. DSL-82 owns lesson strip, marker, outline and reading material, including outline errors. No branch dependency on either Task. DSL-79's shared frame, palette, route/read state, fixture and source readings are unchanged.
- No changes to public RPC, storage, course or chat data, locale behavior, lesson access policy, program order, or progress and point accounting. No additional content, quote/mark action, continuation (DSL-12), preparation flow, or unrelated vendor tests.
- No Penpot edits, new shared motion (DSL-84/85), Better Sidebar tab glyph (DSL-83), all-screen theme acceptance (DSL-86), CI changes, or lasting-stand update before the next acceptance.

## Further Notes

- **Product file boundary:** [About page](../../packages/learn/src/client/library/about-page.tsx), [About content](../../packages/learn/src/client/library/about-content.tsx), [About styles](../../packages/learn/src/client/library/about-styles.ts), [Program page](../../packages/learn/src/client/reading/program-page.tsx) and [Program style](../../packages/learn/src/client/reading/program-style.ts) are the owned surfaces. Reuse their existing focused checks and scoped capture owner. No change to the shared panel/router, window state, theme roles, shared icon, outline/material, seed or fixture overlay. Exact slices and blockers are for the ticket plan, not this publication.
- **Unresolved raster evidence, not an unresolved design:** all 24 board images and four sheets were inspected in accepted preparation. The 640 and 1440 Program load errors still require **fresh PNGs** for final comparison. Only the pinned revision 2295 raster and matching live board ID, size, structure and copy were verified there. The two exact states are `02 Errors / Error / syllabus / load / 640 / Full content` (`6355b972-e08b-8059-8008-f1051e895cde`) and `02 Errors / Error / syllabus / load / 1440 / Full content` (`56dfeee2-bda7-806c-8008-f105dc775049`). Neither is a fresh export or a final visual pass. Obtain each exact live PNG and pair it with the matching candidate state during final design comparison; keep the debt open until the fresh PNG is verified and do not substitute a historical or neighboring raster. No export was run for this spec.
- **Publication only:** no tickets, implementation, stand or port reservation in this step. Dot coordinates a free unreserved port before the first authorized disposable start, using the [existing allocation route](../../docs/agents/task-runs.md#L55-L57). Continue with `/to-tickets` separately.
