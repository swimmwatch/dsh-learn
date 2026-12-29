# 85: Smooth transitions between panel pages and content

**Stage:** Milestone 2: panel motion

**Blocked by:** 80, 81, 82

**Issue:** #143

**Status:** claimed

**Sources:** [Task 64: owner answers](64-accept-reading.md#owner-answers), [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа), [DESIGN.md](../../../DESIGN.md#responsive-behavior), [screen map](../screens.md), [design acceptance: transitions and response](../../../docs/agents/design-acceptance.md#transitions-and-response), [navigation and read states](../../../docs/business-logic/library-and-navigation.md#34-состояния-и-переходы)

**Designs:** LIB-LIST, LIB-LOAD, LIB-ABOUT, NAV-PROGRAM, NAV-LOAD, NAV-ERROR, TEXT-STEP, NAV-RESTORE, C-05, C-11, C-13

**Owns:**

**Shares:** PRD §8.1; screens LIB-LIST, LIB-LOAD, LIB-ABOUT, NAV-PROGRAM, NAV-LOAD, NAV-ERROR, TEXT-STEP, NAV-RESTORE, C-05, C-11, C-13; rules LIB, ABOUT, NAV, STEP

**Tickets:** about 4.

## Context

At 19:44 MSK on 27 December 2026 the owner asked: «Попроси также ещё сделать отдельные задачи на добавление анимаций и переходов, которые поддерживаются в dsh sdk» ([Task 64: owner answers](64-accept-reading.md#owner-answers)). This Task covers motion between pages and content states, not the native response of controls. The corrected frame, scroll and pending regions from Tasks 79–82 must remain stable. The visual transition can acknowledge a new destination or confirmed result, but must not defer navigation, create a second loader, or hide old content that the rules say should stay visible.

## Goal

The learner can follow the change from one panel view or reading state to the next without losing focus, position or responsiveness.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Ticket 1 — motion roles and ownership.** Before code, inspect the native theme CSS of the installed target SDK `0.3.0-rc.4` and confirm which roles are available to the Learn panel. Check these candidate names and values, not assumed exports: `--ds-transition-duration` (0.2s), `--ds-transition-duration-fast` (0.1s), `--ds-transition-duration-slow` (0.3s), and `--ds-ease-in-out` (verify the curve). Record actual names and values and use confirmed public theme roles; do not make a parallel set of timings or add a motion library.
- **Ticket 2 — shared navigation effect.** Put one small Learn-owned presentation layer at the existing frame boundary. Cover library ↔ About ↔ program ↔ lesson, including Back, Next and opening/closing the course outline in narrow/adjacent views. Keep route changes, focus and input responsive at once, use the existing scroll anchors, and leave common edges, header and rails in place. Do not create a second state router or animate controls already covered by Task 84.
- **Ticket 3 — content and progress.** Cover long loading skeleton → content, relevant error → retry → content, and visible updates of progress in the existing tracks without moving labels or changing how progress is calculated. Keep the fast-response no-flash rule, the single loading indicator and confirmed content during rereads. Do not manufacture a skeleton or delay an update to show an effect.
- **Ticket 4 — interruptibility.** Rapid Next, Back while pending, competing clicks, resize, and a toggle while a previous transition is active must leave only the current route/state visible. Turn visual motion off under `prefers-reduced-motion`; the learner gets the same destination, progress and accessible interaction immediately.

## Business logic

**Actors:** The learner navigates and uses Next, opens/closes the outline or retries. Existing reads and progress changes may update the currently open panel.

| Rules | What this Task does |
| --- | --- |
| LIB-24, LIB-28, ABOUT-03 | Keep confirmed content and preserve return context; obsolete reads do not replay a visual transition. |
| NAV-06, NAV-21–NAV-22, NAV-25, NAV-27–NAV-28 | Keep existing target/outline behavior. Motion does not start a new operation, mark a step studied, or change the current context on resize. |
| NAV-30–NAV-31, NAV-46, STEP-21 | Errors and retries stay in their regions; one request has one indicator, and an outline or block failure does not hide readable material. |

The existing route or result changes first, and a presentation effect can acknowledge it. Completion or cancellation of that effect must not determine when focus, state, reading, progress or the next action becomes available. No change to existing Stepik differences or pending decisions.

## Data

No new stored data. Existing route and pending/result state, outline visibility and progress values drive transient presentation. The display never calculates a new score or saves an animation state during navigation or shutdown.

## Contract

This Task owns no operation. Existing library, About, program and step reads, retry targets and event-driven refresh retain their inputs, outputs, errors and semantics. The shared layer uses only verified public theme roles with no dependence on animation-completion callbacks for operations or on internal host DOM.

## Dependencies

- [80: Stabilize library search, pages and cards](80-polish-course-library.md) supplies stable views and their pending/result behavior.
- [81: Restore About and program composition](81-polish-about-program.md) supplies the course view and program in the shared frame.
- [82: Restore the text lesson and outline composition](82-polish-text-lesson-outline.md) supplies the lesson and outline in the shared frame.
- [Task 84](84-native-panel-motion.md) covers native control effects independently; they must not be duplicated by this Task. Task 11 does not wait on this Task.

## Acceptance Criteria

- [ ] The actual public roles of the installed target SDK are recorded and the shared presentation layer uses those roles without another library or a separate router/loading state.
- [ ] Library, About, program, lesson, Next and outline transitions give brief coherent feedback without changing shared positions, scroll, or focus outside the existing route rules. The action and next eligible input do not wait for motion.
- [ ] A short read does not flash, a long skeleton yields to the confirmed content once, error and retry keep their regions, and changed progress keeps surrounding geometry. Each request shows at most one indicator (NAV-46).
- [ ] Fast competing actions, Back/retry, and resize never continue an obsolete visual transition. With reduced motion all destination states and controls remain available with no animation or action delay.

## Testing

Use component tests of Learn state/effect ownership and controlled delayed, failed and reordered replies in the [disposable stand](../../../docs/TEST-STAND.md) with the [Task 79 fixture](79-stabilize-panel-loading.md). Capture Playwright positions and scroll before, during and after; use actual keyboard and pointer and video/frames to demonstrate response, fast actions and reduced motion. Follow [design acceptance](../../../docs/agents/design-acceptance.md#transitions-and-response) at 300/480/640/1440 px, base and `dsh-claude-style`, Light and Dark. Keep the indexed composition, hierarchy, details and states in the DSH look and keep axe-core clean. Measure at least 3:1 contrast for what carries meaning: states, scales, inputs and focus. Contrast comes from tone, not hard lines: buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill. Test Learn behavior, not the vendor's theme implementation in isolation.

## Out of Scope

No changes to native controls owned by Task 84, score or progress rules, learning content, route/access semantics, Penpot, or vendor theme code. Task 86 handles the theme-role refactor and end-of-milestone design acceptance.

## Preparation

### Facts from the project

- **Source of behavior.** [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа) (lines 242–271 on the claim base) separates the selected chat from the reading panel and requires stable shared regions, retention for the same open step, and an error for the requested new target. [PRD §11](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (lines 435–449, scenarios 4, 5, 10, 13, 14 and 17) distinguishes opening, studying, returning, independent chat, progress and formal passing. Only the existing views of those outcomes are in DSL-85. [Technical design §4.1–4.2](../../dsh-learn/technical-design.md#41-принято-resthttp-и-rpc-по-назначению) (lines 127–155), [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#L11-L15) and [integration ownership](../../../docs/INTEGRATIONS.md#L3-L10) give no new transport, write or model work to this change. The [glossary](../../../GLOSSARY.md#language) (lines 19–25 and 143–153) already separates the program page, the outline and markers, and progress, points and passing. No term, durable design decision or ADR changes.
- **Read and navigation invariants.** [LIB-24/LIB-28](../../../docs/business-logic/library-and-navigation.md#L79-L98) keep confirmed same-view rows through rereads and discard superseded replies; [ABOUT-03](../../../docs/business-logic/library-and-navigation.md#L177-L184) restores the actual origin. [NAV-06](../../../docs/business-logic/library-and-navigation.md#L249-L258), [NAV-21–28 and NAV-44–46](../../../docs/business-logic/library-and-navigation.md#L271-L299), [NAV-30–31](../../../docs/business-logic/library-and-navigation.md#L305-L326) and [STEP-19–21](../../../docs/business-logic/lesson-steps.md#L48-L65) keep actions immediate and local. Another target may reserve the missing material region and show one existing delayed skeleton; older text must not appear below its heading. The same open step stays readable through an outline failure, a same-target reread or an isolated block failure. Retry addresses the failed region and same target. `NAV-RESTORE` restores the outline after Retry, not the saved last place. Narrow opening is an overlay; beside mode keeps material visible. Resize follows the pane, not the viewport; it does not change the course, step or stored visibility preference.
- **Current owners.** [Panel](../../../packages/learn/src/client/panel.tsx#L45-L125) already restores scroll/row and focuses without scrolling; [its course boundary](../../../packages/learn/src/client/panel.tsx#L357-L465) renders `ProgramPage` or `LessonFrame` and passes current read state to `StepMaterial`. [LibraryWindow](../../../packages/learn/src/client/library/window.ts#L213-L219) owns four read delays; [ReadDelay](../../../packages/learn/src/client/library/read-delay.ts#L1-L26) owns 180 ms and retires a cancelled announcement. [LessonFrame](../../../packages/learn/src/client/reading/lesson-frame.tsx#L130-L192) already owns width, overlay/adjacent behavior and focus; its [material and outline regions](../../../packages/learn/src/client/reading/lesson-frame.tsx#L243-L275) are independent. The [library fill](../../../packages/learn/src/client/library/course-items.tsx#L146-L163) and [horizontal and vertical outline fills](../../../packages/learn/src/client/reading/lesson-styles.ts#L235-L257) display supplied values; the [outline's meter and visible text](../../../packages/learn/src/client/reading/outline.tsx#L147-L204) are not animation state.
- **Installed theme.** DSH and the installed `@deepseek-ai/dsh-client-ui-theme` are `0.3.0-rc.4` (`package.json:2–4,16–28`). Theme `src/client/styles.ts:3` imports `src/styles/base.css`; its `:root` (lines 6–17) provides `--ds-transition-duration: 0.2s`, `--ds-transition-duration-fast: 0.1s`, `--ds-transition-duration-slow: 0.3s`, and `--ds-ease-in-out: cubic-bezier(0.4, 0, 0.2, 1)`. These are inherited CSS roles, not a component API or proof of the computed values in a running Learn tab. No global reduced-motion override was found in that theme source; the existing [Learn shimmer](../../../packages/learn/src/client/library/read-skeleton.tsx#L13-L35) has its own override. [Panel platform](../map.md#panel-platform) (lines 39–58) pins Better Sidebar 0.36.0 and requires using the registered tab without reaching into its host DOM.
- **Component boundaries.** Read [DESIGN.md](../../../DESIGN.md#components) (lines 296–350), [layout and motion](../../../DESIGN.md#responsive-behavior) (375–391), the [design package](../../design-remaining-2084/coding-agent-current/README.md#что-читать), its [color delta](../../design-remaining-2084/coding-agent-checkpoint-2246/DESIGN.md#цвет-и-темы) and [handoff](../../design-workflow-2026-11-12/final-handoff.md#handoff-note-2) (151–199). In the installed `@deepseek-ai/dsh-client-ui-primitives/client` 0.3.0-rc.4 `lib/types/client/index.d.ts:7–71,92–93,106–129`, C-05 can use native `Modal`, `RiskConfirmation`, `Tooltip`, `HoverCard`, `Toast`, `StateDot` and menus; there is no generic popover or exact Learn regional loading/empty/error/retry composition. C-11 has `DisclosureRow`, buttons and icons, not a course tree, lesson-marker strip or breadcrumbs (`JsonTree` is not that tree). C-13 has `Tag`/`Pill`/`StateDot`, not Learn's progress track or course/attempt feedback. No ready shared page/reading transition, shaped skeleton, card or rail was found in this public barrel. `AnimatedRows` is a row effect, not a page transition, and `MenuSurface` timing is menu-specific. Use the existing Learn compositions; no new use just because a specimen exists.
- **Parts owned elsewhere.** [Screen groups and sheets](../screens.md#L20-L65), [the approved correction split](64-accept-reading.md#owner-answers) and [the roadmap](../map.md#order-of-work) leave the frame and read regions to DSL-79, library/pager to 80, About/program to 81 and reading/outline layout to 82 (shipped). Native responses of row, tab, menu and module disclosure are [DSL-84](84-native-panel-motion.md#scope); a transition of the whole open/closed outline region is DSL-85. Study action, pending/saved/refused/unknown-outcome states and real progress refresh are [DSL-11](11-mark-studied-progress.md#scope) using DSL-89's calculation. The `Continue` card, last/next step and saved place are DSL-12; video and exercise markers on the text board do not add their destinations here (DSL-10 and DSL-21 onward). C-05/C-13 practice confirmation, checking and results are DSL-21–29 and DSL-58; history and limit are DSL-24, threshold DSL-25, best/last DSL-26, module preparation DSL-18. Diagnostic specimen/actions belong to chat, not a panel extension (DSL-15/43). Task 86 owns the all-screen theme-role refactor/acceptance, not this Task's scoped theme verification. Prototype footers, C-11 breadcrumb/step rows, and inert outline expand/settings icons are not product requirements.

#### Visual evidence and open material gate

- The [state table](../screens.md#screen-groups) and its `handoff-state-index.json` (pages at lines 14–47; board `rootId` matched by the table's name rules) give 114 unique product states: LIB-LIST 28, LIB-LOAD 28, LIB-ABOUT 12, NAV-PROGRAM 10, NAV-LOAD 4, NAV-ERROR 10, TEXT-STEP 16, NAV-RESTORE 6. C-05 `e24280e9-9035-8039-8008-eaad05365601`, C-11 `e24280e9-9035-8039-8008-eaad0591e88d` and C-13 `e24280e9-9035-8039-8008-eaad05c12691` are separate component sheets, not extra product states. The three historical sheet images were opened: local recovery and loading samples on C-05, hierarchy and row states on C-11, solid empty/filled tracks and separate metrics on C-13.
- Opened examples from every product group in the Light-2295 archive, across all four widths. The archived library ready screen has a search and separately displayed track, and pending replaces only list content. About separates rail, description and summary; the 480 pending archive omits the known summary but the error keeps it. Program ready separates course metrics from structure, pending replaces structure, and initial failure keeps the course identity and puts Retry in the structure region. The [two Program load-error exports](../../dsh-learn-roadmap-81/map.md#final-two-program-error-pairs) at 640 and 1440 were opened and matched the live export SHA-256 receipts byte-for-byte (`b1030a9f…` and `ae700358…`). The 640 outline failure and restored 2.1 board keep the course identity and progress; only the outline changes from local refusal back to the selected lesson. The 640/1440 text examples keep the strip and the material; the 1440 example shows the beside outline. These stills do not establish animation, input, contrast or geometry over time.
- No fresh visual coverage was counted: `penpot-connect` connected to **DSH Learn**, and the read-only discovery returned the Components and four product pages. One exact export of `cce83b1c-a731-8066-8008-f1042ed81bf4` and one exact-page metadata request for the wide loading boards each returned `REQUEST_TIMEOUT`. The editor was released (`penpot-connect stop`: `stopped`); no edits, repeat bulk export or access changes. The archive has 103/114 product PNGs. The eight changed ready boards require the [owner-approved revision 2350 originals](../../dsh-learn-roadmap-80/issues/01-approve-eight-pager-boards.md#answer), not the old pager. All 11 archive omissions are at 1440: the [seven LIB-LOAD IDs](../../dsh-learn-roadmap-80/map.md#lib-load-board-addresses), About `bb65c48f-7d07-8089-8008-f30e7f45a928`, Program `bb65c48f-7d07-8089-8008-f30e2987e6ec`, and text open/hidden `bb65c48f-7d07-8089-8008-f30e14cb564a` / `bb65c48f-7d07-8089-8008-f30e1f6038e7`. These are unavailable PNG bytes in the authorized archive, **not missing designs**.
- **Preparation is not complete.** The [library originals and receipts](80-polish-course-library.md#preparation), [About/Program receipts](81-polish-about-program.md#preparation) and [reading/outline handoff](82-polish-text-lesson-outline.md#read-only-design-handoff) identify previously retained exact originals, including [12 verified narrow refusals/recoveries](82-polish-text-lesson-outline.md#twelve-exact-narrow-outline-comparisons--revision-2346). The working inputs do not expose a shared copy of that complete original set; no other worktree or private stand was opened. Dot should supply the existing originals with their ID/digest register through an authorized common handoff. Inspect each supplied picture before closing the preparation gate; use live export only for actual gaps. Do not count historical equivalents without an exact matching receipt, waive the gate or assume a missing design.

### Decided by Dot

- Keep the settled product rules over older images: use the approved top pager, retain same-view confirmed rows instead of replaying the old page-2 skeleton, retain the known About summary, keep wide outline names wrapped, and do not build breadcrumbs, unprepared step rows or inert decorations. [Resolved source differences](../../../docs/business-logic/library-and-navigation.md#противоречия-источников) and the [merged DSL-80/81/82 scope](../map.md#order-of-work) settle these cases. No new in-scope contradiction requiring an owner decision was found in the material inspected so far.
- Prefer one shallow, interruptible paint effect on the existing changed region or confirmed destination, not on common rails, headings or controls. Close/show state, focus, scroll restoration, accessible result and action eligibility commit immediately; no exit copy, wait-for-animation callback, geometry tween, route key that remounts interactive controls, or new read/loader. Only an existing fill can visually interpolate after an accepted progress value; the range, weights, track geometry, values and labels stay owned by the established projection. Disable all Learn-owned motion under reduced motion. For competing clicks, resize, Back with a pending read and rapid outline toggles, settle to the current projection only. These are reversible presentation choices within [DESIGN.md](../../../DESIGN.md#responsive-behavior) and this Task's scope, not new product decisions.
- Keep motion styling and wiring distinct from DSL-84's control/row effects and DSL-11's progress actions/values. If the eventual file plans overlap, agree separate sections or sequence their edits before code; keep merges serialized. Reuse mounted tests for [About return](../../../tests/client/library/about-navigation.test.tsx#L340-L535), [Program](../../../tests/client/program-page.test.tsx#L290-L372), [material](../../../tests/client/step-material.test.tsx#L520-L572) and [outline/resize](../../../tests/client/lesson-frame.test.tsx#L275-L319), then the [DSL-79 fixture](79-stabilize-panel-loading.md#scope) and [existing scoped Playwright seam](../../../tests/e2e/russian-reading-route.ts) for held/refused/reordered reads. The browser check later needs real pointer and keyboard, positions/scroll plus frames, reduced motion, Base and Claude Style in both schemes, scoped contrast and axe. Do not run a vendor-only CSS test or repeat an aggregate during preparation.

### Owner answers

- 2026-12-27 16:44 UTC — [Owner requested separate Tasks](64-accept-reading.md#owner-answers) for native control motion (84) and shared page/content motion (85). At 16:46 UTC the owner assigned the cross-theme refactor and acceptance to 86.
- 2026-12-29 16:28:30 UTC — «Да, запускай все четыре». For DSL-85 the follow-up authorizes preparation only: reuse approved originals, no Penpot edits or new design, no extra library or routing, progress fill only, and keep DSL-11/84 boundaries. No new answer was requested for routine reversible choices or for missing artifact access.

## Comments

- 2026-12-29 UTC — Claimed DSL-85 on `task-dsh-learn-roadmap-85` from
  `2c30c40121aba3d483f36b43e3cb2fb568db666f`. The owner approved all four starts at
  16:28:30 UTC (19:28:30 MSK): «Да, запускай все четыре». Blockers DSL-80, DSL-81
  and DSL-82 were resolved. Reserved disposable stand port `43188` for DSL-85 only;
  no stand was started.
  - Temporary owner override until GAT1765 is usable; `WORKFLOW.md` and defaults stay unchanged.
  - Ordinary: `openai-codex/gpt-6.2-sol`, `high` (confirmed).
  - Complex and reviewer: `openai-codex/gpt-6.2-sol`, `xhigh`.
  - Implementer: `openai-codex/gpt-6.2-sol`, `high`.
  - Researcher: `openai-codex/gpt-6.1-terra`, `medium`.
  - Simple: `openai-codex/gpt-6-luna`, `low`.
    Only the ordinary route was used for this claim; no subagents were requested.
- 2026-12-29 UTC — Preparation facts recorded; original-image handoff remains open. Ordinary
  `openai-codex/gpt-6.2-sol` / `high` and complex `openai-codex/gpt-6.2-sol` / `xhigh`
  confirmed. Two researchers requested on `openai-codex/gpt-6.1-terra` / `medium`; no reviewer,
  simple or implementer call and no route switch. No spec, tickets, product code or stand work.
