# 81: Restore About and program composition

**Stage:** Milestone 2: reading panel corrections

**Blocked by:** 79

**Issue:** #139

**Status:** claimed

**Sources:** [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа); [About](../../../docs/business-logic/library-and-navigation.md#2-страница-о-курсе), [program and navigation](../../../docs/business-logic/library-and-navigation.md#3-программа-курса-и-переходы); [`getCourse`](../../../docs/contracts/reading.md#getcourse), [`getProgram`](../../../docs/contracts/reading.md#getprogram); [DESIGN.md](../../../DESIGN.md), [screen map](../screens.md), [design acceptance](../../../docs/agents/design-acceptance.md)

**Designs:** LIB-ABOUT, NAV-PROGRAM, NAV-LOAD, NAV-ERROR, C-01, C-02, C-10, C-11

**Owns:**

**Shares:** PRD §8.1; screens LIB-ABOUT, NAV-PROGRAM, NAV-LOAD, NAV-ERROR, C-01, C-02, C-10, C-11; rules ABOUT, LIB, NAV

**Tickets:** about 3.

## Context

The acceptance notes say «Блок „В курс входят“ в макете стоит на своей подложке», «Нужен курс с полным описанием», and «Порядок и состав программы совпадают с макетом» ([#100, C10](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123121486)). The [full review C13](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123683581) adds the narrow/wide placement of the course icon. The archived [About at 300](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/about-300.png), [About at 640](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/about-640.png), [About at 1440](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/about-1440.png), [program at 480](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/program-480.png) and [program at 1440](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/program-1440.png) show the previous build. They did not compare the complete description or prove mouse focus. Use actual pointer input, not a screenshot, to determine whether a pointer focus defect remains.

## Goal

The learner can tell the course summary, description and program apart at a glance and open the intended lesson or return to the library without the established reading context moving unexpectedly.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Ticket 1 — About summary and actions (A1, A4, A5).** Give «В курс входят» its own calm themed surface. Match description hierarchy and selected tab emphasis, with recognisable «Содержание курса» and «Подробная программа» buttons with soft borders. Tone down the whole unprepared topic row, including its title; preserve its existing caption and keep it readable. Compare the full Russian description in Task 79's fixture, not only the short description; keep counts, threshold and separate learning metrics as they are.
- **Ticket 2 — About/program course rail (A2, A3, P2).** At 1440 px the rail has a distinguishable tonal surface and course title and icon tile; About uses the existing «К курсам» action with a clear arrow. At 300/480/640 px About's title has no leading book tile. Preserve program's existing «Моё обучение» return route and wide-rail metrics. Use Task 79's shared alignment rather than another frame.
- **Ticket 3 — program hierarchy and spacing (P1, P3, P4).** Give lesson numbers solid, strong accent tiles with readable digits. Restore spacing from metrics through «Программа курса» to the first module on narrow views; at 1440 px keep the first module close to the title separator. Keep the existing order, weights, maximum points and chat hint. Use Task 79's loading/error regions when a course or program read is pending or fails.

## Business logic

**Actors:** The learner opens About from a course row, chooses a program action, opens an available lesson or returns to the library.

| Rules | What this Task does |
| --- | --- |
| ABOUT-01–ABOUT-04 | Show the existing tabs, summary and description; all three program actions reach the same program; Back retains library context and does not change chat. |
| ABOUT-06–ABOUT-09, ABOUT-11–ABOUT-12 | Keep only prepared lessons/steps in prepared counts, show the plan and threshold without making the threshold editable, and retain the correct unprepared caption. |
| NAV-01–NAV-04, NAV-07–NAV-08 | Keep ordered modules and existing lesson access; unprepared modules retain weight and maximum without added lesson rows. |
| NAV-11–NAV-13, NAV-50 | Keep program lesson/module metrics and existing targets; long labels still wrap. |
| NAV-27–NAV-28, NAV-46 | Adapt to panel width and use one indicator per pending read without moving common parts. |

Keep the existing proposal-status treatment of absent/partial descriptions and read-only outcomes (ABOUT-13–ABOUT-15) and the existing chat hint (NAV-10); do not change the open decisions. Error is not missing description or an empty program; already known values stay where they were. No new difference from [the agreed About treatment](../../../docs/business-logic/library-and-navigation.md#26-отличия-от-stepik).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [CourseView](../../../docs/contracts/entities/course.md#courseview) | `title`, `icon`, `shortDescription`, `description`, `topics`, `counts`, `metrics`, `rules` | Existing course data and derived view; fixture populates full description. |
| [ProgramView](../../../docs/contracts/entities/course.md#programview) | Ordered modules, readiness/caption, weights, maximums, lesson number/title and existing metrics | Existing projection; placement and emphasis are derived UI only. |

## Contract

No owned operation, new stream, write or payload change.

- [`getCourse`](../../../docs/contracts/reading.md#getcourse) uses the row summary or last confirmed view during a read or a description error per [About states](../../../docs/contracts/reading.md#состояния-страницы-о-курсе); the program action stays available. A null description is not the same as a failed read.
- [`getProgram`](../../../docs/contracts/reading.md#getprogram) retains the existing order and module accessibility; a failed read retries the same course. No new sort, paging or route. Existing change events still refresh the shown view.

## Dependencies

- [79: Stabilize the panel frame and loading](79-stabilize-panel-loading.md) provides the frame, shared states and Russian fixture. [06: Open a course's About page](06-course-about.md) and [07: Navigate a course's program in any order](07-course-program.md) remain the sources of behavior; no new dependency on the library or lesson correction.

## Acceptance Criteria

- [ ] About keeps its visually separate «В курс входят» surface, clear selected tab and soft program actions at every board width. The Russian fixture shows the full description and visually secondary unprepared topics with the correct caption, without changing counts, threshold or results (A1, A4, A5).
- [ ] At 1440 px About and program have a toned rail and course tile in the intended place; About has a clear «К курсам» arrow and removes the leading book at 300/480/640 px. Program return and its wide-rail metrics still work (A2, A3, P2).
- [ ] At all board widths program lesson numbers read as primary accent tiles; the narrow metrics-to-program-to-module spacing and wide first-module position follow the boards. Order, lesson availability and wrapping are unchanged (P1, P3, P4).
- [ ] Opening either view, waiting, retrying or returning keeps common parts and known facts in place; keyboard focus is visible and a real pointer interaction has no intrusive keyboard ring (NAV-46, ABOUT-03).
- [ ] Program lesson rows and About tabs respond visibly to hover without moving neighbouring rows or tabs ([C11](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123121874)).

## Testing

Use the [Task 79 fixture](79-stabilize-panel-loading.md) unchanged for Russian comparison; exercise full and absent descriptions, a prepared/unprepared topic, real program actions and delayed/failed reads with component tests and on the [disposable stand](../../../docs/TEST-STAND.md). Compare base Light at 300/480/640/1440 px to the indexed boards; also check base Dark and `dsh-claude-style` Light/Dark. Layout follows the panel width; composition, hierarchy, details and states follow the boards in DSH roles. Measure shared positions to check that transitions do not jump. Measure at least 3:1 contrast for what carries meaning: states, scales, inputs and focus. Contrast comes from tone, not hard lines: buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill. Follow [design acceptance](../../../docs/agents/design-acceptance.md) and axe-core checks.

## Out of Scope

No Penpot edits, new course descriptions for learners, changes to program order or content access, new routing or preparation rules, or implementation of «Продолжить» (Task 12). Task 79 handles shared transition mechanisms; Task 82 handles the lesson and its outline.

## Preparation

### Facts from the project

- **Agreed behavior.** [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа) and [§11, scenarios 4, 13 and 17](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (preparation-base lines 242–271 and 435–449) keep the selected panel route independent of chat, let a learner open any available prepared lesson, and keep the formal result, material progress and points separate. [ABOUT-01–15](../../../docs/business-logic/library-and-navigation.md#L168-L236) keeps the three program actions equivalent and Back anchored at the previous library view, query, page and usable row. [NAV-01–13, 27–28, 46 and 50](../../../docs/business-logic/library-and-navigation.md#L249-L303) preserves plan order, opens the first step of a prepared lesson subject to the existing diagnostic gate, shows unprepared modules without lesson rows, and wraps long names at any pane width. Reopening or reordering is not progress, a score change or a new chat action.
- **Read states.** [`getCourse`](../../../docs/contracts/reading.md#L272-L321) reads one course, not a second description endpoint; initial pending and failure keep known row facts, and a reread keeps the previously confirmed view. Successful `description: null` is distinct from a refusal. [`getProgram`](../../../docs/contracts/reading.md#L388-L428) keeps known title and metrics and any confirmed structure during rereads; a failure is not an empty program, and the same course is the retry target for a transient failure. The [view shapes](../../../docs/contracts/entities/course.md#L667-L765), [technical design §4.1](../../dsh-learn/technical-design.md#41-принято-resthttp-и-rpc-по-назначению) (preparation-base lines 127–146) and [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#L11-L15) keep the existing projections and one invalidation stream; no extra fetch for the icon, new endpoint, write, stored projection or route. [The glossary](../../../GLOSSARY.md#language) (preparation-base lines 15–25) already distinguishes plan, program page and outline. No glossary or ADR change is warranted.
- **Pinned fixture.** [PR #169](https://github.com/swimmwatch/dsh-learn/pull/169) merged as `779709de9d49b71c31171606154ed9b720e22c66`; the fixture and capture inputs match that tree. Use the existing [disposable opt-in](../../../scripts/stand/sample-course.ts#L14-L45) and [fixture](../../../tests/fixtures/sample-course/reading-fixture.ts), unchanged. [The merged readback cases](../../../tests/integration/reading/sample-course.test.ts#L307-L368) check «Python: от основ к практике», all five stored description sections, ordered topics, 6 modules (4 prepared), 18 lessons / 108 steps, 60/100 threshold and native 0%/0 points. [The shared visual map](../../../tests/fixtures/sample-course/russian-reading-visual.ts#L29-L47) supplies 16%/18 only through the browser's test-only overlay. Maintain separate receipts for native data, synthetic rendering and Penpot; do not make test values product defaults.
- **About boards.** At 300/480/640 the header has no leading book tile; the selected «Описание» sits above a separately toned summary, then the full description and topics. At 1440 the toned left rail has a book tile, course title, arrow and page navigation; the content heading/body and right summary are distinct. The populated boards show five prose sections, a sixth section derived from the plan, subdued unprepared rows and softly bordered program actions. The initial error keeps the summary and places Retry in the description region. Older pending boards omit a known summary; the contract and merged DSL-79 retention rule win.
- **Program boards.** Narrow ready boards keep the course metrics above «Программа курса», then space before the first module, with a solid accent number and readable digits at the start of each lesson. At 1440 the first module follows the heading separator closely and the tinted rail keeps the course identity separate. Module weights/maxima and lesson step/point figures remain distinct. Pending and error replace only the missing structure, not the known course. At 1440 the reference switches to «К курсам» and omits the metrics; keep this Task's explicit «Моё обучение» route and existing wide metrics. Use the same course title on both routes, never the older sample alias.
- **Originals and scope.** Read the [design package](../../design-remaining-2084/coding-agent-current/README.md#L5-L13), [colour delta](../../design-remaining-2084/coding-agent-checkpoint-2246/DESIGN.md#L20-L32), [component references](../../../DESIGN.md#L296-L350) and [layout and theme rules](../../../DESIGN.md#L375-L390). The [state map](../screens.md#L20-L36) includes `Program 2.1/2.2` and `program21/22 / navigation`; those 12 boards are outline-only (DSL-82), not the Program page or its initial load error. Visually inspected all 24 in-scope board images below and all four named sheets. Reused the 20 product PNGs and two sheets matched by ID, dimensions, size and digest to [DSL-79's retained export inventory](../../dsh-learn-roadmap-79/issues/06-browser-transition-regression.md#L115-L119). For the six additional IDs, checked their presence by exact ID in live Penpot. The text-complete 300/480 Program error exports and C-10/C-11 match their 2295 raster digests byte for byte. The 640/1440 Program error images are pinned 2295 rasters with matching live board identity, sizes, regions and copy, not fresh PNG exports: 640 disconnected twice (including the documented reconnect); its section and 1440's full export timed out. Proof of fresh raster parity for those two remains open. Editor released after the read-only work. The task-local receipts are `design/dsl-79-originals.tsv` and `design/native-and-pinned.tsv` under `.local/task-runs/dsh-learn-roadmap-81/`.
- **Historical pairs are not a runtime retest.** Opened the five linked old pairs at `0f966262a84b59b0da8252b3704068dd726227f2`; their Git blobs match the pinned tree. The old panel shows the narrow leading book, weak About summary surface, pale number tiles and compressed narrow program spacing or excessive wide heading-to-first-module spacing. The course and language differ and the frames are cropped; visible rings do not establish pointer modality. Use [the accepted C10/C11/C13 mapping](../../dsh-learn-roadmap-64/acceptance-sort.md#L39-L45) and real pointer/keyboard checks later.

| Pane width | About ready | About pending | About description error |
| --- | --- | --- | --- |
| 300 | `cce83b1c-a731-8066-8008-f1042ed81b2c` | `f66d7d1d-7e5f-802a-8008-f3095a3fd23a` | `cce83b1c-a731-8066-8008-f1042ed81b6e` |
| 480 | `6355b972-e08b-8059-8008-f104ef885052` | `f66d7d1d-7e5f-802a-8008-f30a5755283b` | `6355b972-e08b-8059-8008-f104ef885094` |
| 640 | `6355b972-e08b-8059-8008-f1051e8c6755` | `f66d7d1d-7e5f-802a-8008-f30b265b4dc2` | `6355b972-e08b-8059-8008-f1051e8c6797` |
| 1440 | `f8154918-27cf-80ee-8008-f1980f3efcbe` | `bb65c48f-7d07-8089-8008-f30e7f45a928` | `f8154918-27cf-80ee-8008-f1980f3efd14` |

| Pane width | Program ready | Program pending | Program load error |
| --- | --- | --- | --- |
| 300 | `cce83b1c-a731-8066-8008-f1042ed63cac` | `f66d7d1d-7e5f-802a-8008-f3092c1dc11d` | `cce83b1c-a731-8066-8008-f1042ed63d5e` |
| 480 | `6355b972-e08b-8059-8008-f104ef8795ed` | `f66d7d1d-7e5f-802a-8008-f30a345d7c73` | `6355b972-e08b-8059-8008-f104ef87969f` |
| 640 | `6355b972-e08b-8059-8008-f1051e895c2c` | `f66d7d1d-7e5f-802a-8008-f30af4742a3a` | `6355b972-e08b-8059-8008-f1051e895cde` (2295) |
| 1440 | `56dfeee2-bda7-806c-8008-f105dc774f0a` | `bb65c48f-7d07-8089-8008-f30e2987e6ec` | `56dfeee2-bda7-806c-8008-f105dc775049` (2295) |

- **Sheets and SDK.** C-01 `585ce1b5-f426-8075-8008-ea6578962a9c` shows a transparent ghost; C-02 `e24280e9-9035-8039-8008-ea7c612156f9` separates hover, pointer press, keyboard focus and disabled; C-10 `e24280e9-9035-8039-8008-eaad03e5b2df` distinguishes tabs from segmented controls; C-11 `e24280e9-9035-8039-8008-eaad0591e88d` shows hierarchy, wrapping and row states, not a requirement for breadcrumbs or step rows. The installed public `@deepseek-ai/dsh-client-ui-primitives/client` 0.3.0-rc.4 exports `Button`, `SegmentedTabs`, `DisclosureRow`, `StateDot`, `Tag`, `MarkdownText` and standard icons (`lib/types/client/index.d.ts:7–42,106–122`). It has no exact course rail, summary card, numbered lesson tile, Learn program tree, progress track or context skeleton. Reuse scoped Learn compositions and semantic roles; do not introduce a second design system. About is [page navigation](../../../packages/learn/src/client/library/about-page.tsx#L128-L159), not a local tab panel; keep the current-page marker and real controls rather than imposing `SegmentedTabs` semantics.
- **Exact source boundaries.** About owns [page](../../../packages/learn/src/client/library/about-page.tsx#L115-L161), [content](../../../packages/learn/src/client/library/about-content.tsx#L55-L158) and [styles](../../../packages/learn/src/client/library/about-styles.ts#L15-L89); Program owns [page](../../../packages/learn/src/client/reading/program-page.tsx#L78-L138) and [styles](../../../packages/learn/src/client/reading/program-style.ts#L34-L88), including the [existing Program rail and return](../../../packages/learn/src/client/reading/program-page.tsx#L210-L257). The merged About already uses a summary role, but only the topic caption is muted and the book is in the title markup; Program already has a wide rail, but its numbered tile uses a platform surface. Reuse [shared frame tracks](../../../packages/learn/src/client/library/view-styles.ts#L120-L135), [palette](../../../packages/learn/src/client/library/panel-palette-styles.ts#L2-L16), [skeleton and announcement](../../../packages/learn/src/client/library/read-skeleton.tsx#L39-L94) and [delay](../../../packages/learn/src/client/library/read-delay.ts) without shared edits. Do not edit the shared [panel router and anchors](../../../packages/learn/src/client/panel.tsx), [window state](../../../packages/learn/src/client/library/window.ts), [course icon](../../../packages/learn/src/client/library/course-items.tsx#L20-L40), fixture or Host contracts. DSL-80 owns library/pager/search/card presentation; DSL-82 owns [lesson frame](../../../packages/learn/src/client/reading/lesson-frame.tsx), [outline](../../../packages/learn/src/client/reading/outline.tsx) and [material](../../../packages/learn/src/client/reading/step-material.tsx). No dependency on either Task's branch.
- **Parts not built here.** DSL-82 owns C-11's outline selection/disclosure and lesson strip, marker and reading compositions. In C-10 the Theory/Practice content is a specimen, not an About control: DSL-82 owns the reading layout and DSL-21–23 own the relevant practice, including the pictured fill-in-the-gaps form (23). DSL-83 owns the Better Sidebar tab glyph, not the course book; 84/85 own native motion and shared transitions; 86 owns all-screen theme acceptance. Marks/progress (11), continuation (12), live preparation states (17/18) and exercise points (21/25) are not advanced. Prototype footers, C-11 breadcrumbs, inert controls and an unprepared step inside a module are not product requirements.

### Decided by Dot

- Preserve [DSL-06's ABOUT-13–15 and Q37/Q39 decisions](06-course-about.md#L164-L172) and [DSL-07's NAV-10 and diagnostic decisions](07-course-program.md#L158-L168). A genuine missing description uses the existing copy and layout; a partial one omits empty prose sections; an error remains an error. Keep `Не подготовлен` rather than `готовится`, and wraps rather than truncation, per [resolved source differences](../../../docs/business-logic/library-and-navigation.md#L460-L478). Keep the existing labelled wide Program return, retained metrics, outline and chat behavior; no new course icon in the Program payload, no duplicate visual lesson number, and no new actions suggested by sheets or example boards. These are resolved source differences within the approved scope, not new product choices.
- Reuse existing [About component](../../../tests/client/library/about-actions.test.tsx#L39-L84), [Program component](../../../tests/client/program-page.test.tsx#L140-L243) and [native browser capture](../../../tests/e2e/russian-design-about-program.ts#L22-L92) seams. The latter already addresses the 20 reused boards, but not the four Program load-error pairs. Later capture those via the existing typed read/refusal seam, not a new fixture or provider. Compare the full base Light boards at all four widths; check base Dark and Claude Style Light/Dark, meaningful 3:1 contrast, keyboard focus vs real pointer, and no reflow on hover/press or when a read becomes pending, fails or retries. Use retained inputs for preparation, and obtain the two missing fresh Program error PNGs for final comparison; no design-acceptance credit for older rasters, and no need to redo DSL-79's 98-board capture.
- No stand or port in preparation. Dot coordinates a free port only before the first authorized disposable start. No change to [the coordinator lock](../../../docs/agents/task-runs.md#L69-L78) or CI. Hosted `check` is active; use the rules in force at actual merge and require the exact candidate's Linux/macOS/Windows, package and commits gates. The lasting stand stays deferred to the next acceptance.

### Owner answers

- No new decision required. Reused the [owner's accepted correction split and shared fixture](64-accept-reading.md#L89-L99), and the 2026-12-28 instruction to keep this step to preparation and use the exact DSL-79 evidence. The two fresh PNG exports are an evidence follow-up, not missing designs or new product decisions.

## Comments

- 2026-12-28 — Claim DSL-81 on `task-dsh-learn-roadmap-81` from `origin/main` at `779709de9d49b71c31171606154ed9b720e22c66`. Task 79 is resolved on that base and issue #137 is closed; issue #139 has no other blocker or start condition. This step publishes the claim only. Preparation, specification and implementation have not started.
  - Ordinary: `openai-codex/gpt-6.2-sol`, `high` (confirmed).
  - Complex: `openai-codex/gpt-6.2-sol`, `xhigh` configured; actual effort not reported (step not run).
  - Implementer: `openai-codex/gpt-6.2-sol`, `high`; researcher: `openai-codex/gpt-6.1-terra`, `medium`.
  - Reviewer: `openai-codex/gpt-6.2-sol`, `xhigh`; simple: `openai-codex/gpt-6-luna`, `low`.
  - No subagents launched at claim. Every future child call must explicitly request the listed provider, model and effort.
  - No disposable stand started or port reserved. Dot must coordinate a free port before the first start. The lasting stand is deferred until the next acceptance.
  - GitHub `check` is active at claim. Apply the restored CI rules in force at actual merge; this Task makes no CI changes.
- 2026-12-28 — Recorded preparation and the two remaining fresh export receipts. Complex `openai-codex/gpt-6.2-sol`, `xhigh` (confirmed); one researcher `openai-codex/gpt-6.1-terra`, `medium` (requested); no reviewer or simple child was launched in this step. No specification, tickets, product code or stand work started.
- 2026-12-28 — First corrected G1 aggregate on `9364a3a7baeb42caa3579f8474742854875c2775`, base `779709de9d49b71c31171606154ed9b720e22c66`, failed (exit 1). Type coverage, lint, formatting and build passed; unit/integration stage had 2,580 passes, 3 skipped and 1 failure, the [roadmap citation gate](../../../tests/tooling/roadmap.test.ts#L320-L328), on this Task record's line links to moving documents. Offline stand regressions were not reached. Original receipt: `.local/task-runs/dsh-learn-roadmap-81/g1/aggregate-9364a3a/`. Replaced only those anchors with section links, retaining the pinned preparation line references in prose; no change to the test, accepted scope or runtime.
- 2026-12-28 — [G1 confirmed](../../dsh-learn-roadmap-81/map.md#group-1-receipt): 01/02 resolved, 2/3. No blocking review findings after the four corrections; one inherited capture minor is recorded in 02. Integrated official CI-01 baseline `42d3c50653cdda8dabb4706650019987d09f81bd`; the reviewed DSL-81 diff was unchanged. Locked aggregate on `23364143ceda925b00c2289ca195bebd571bf4f9` exited 0 (2,585 Node/client passed, 3 skipped; 141 offline stand regressions passed). Earlier failure and successful old-base rerun stay in separate receipts. No stand, port, PR or live evidence in G1. The 640/1440 fresh Program error PNGs and scoped running-panel design checks remain open. Next: Dot authorizes 03 in G2 separately.
- 2026-12-29 — [G2 confirmed](../../dsh-learn-roadmap-81/map.md#group-2-receipt): 03 resolved, 3/3 implementation tickets. G2 Standards and Spec findings closed by the same reviewers. Locked check on `dadac46d2d46edfbea9788aca2a485300235fa4c`, base `42d3c50653cdda8dabb4706650019987d09f81bd`, exited 0 (2,585 Node/client passed, 3 skipped; 141 offline stand regressions passed). No mount change, stand, browser run, export, port reservation or PR. Whole-Task review follows; Dot separately coordinates the product check and the exact batch route. Live geometry, modalities, themes, contrast, axe and both fresh Program error PNGs are still required.
- 2026-12-29 — [Final whole-Task code review](../../dsh-learn-roadmap-81/map.md#final-whole-task-code-review) complete: Standards A–C and Spec found no critical or major issues on `e783a15a7532e327b7e3e134ad402f8cf8a74caa` from official `main` `42d3c50653cdda8dabb4706650019987d09f81bd`. Nonblocking source/evidence findings are recorded separately. About and Program implementation is ready for Dot's authorized product check, not for PR/merge. Dot coordinates the safe batch route and free proposed 43180 before any start, preserving stand ownership/isolation and prior homes. Fresh Program load-error PNGs at 640/1440, live Program Retry geometry and the wide About contrast on its actual backdrop remain required.
