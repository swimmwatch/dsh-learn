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
