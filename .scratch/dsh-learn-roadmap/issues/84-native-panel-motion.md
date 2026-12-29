# 84: Use native DSH motion in lists, tabs and menus

**Stage:** Milestone 2: panel motion

**Blocked by:** 80, 81, 82

**Issue:** #142

**Status:** claimed

**Sources:** [Task 64: owner answers](64-accept-reading.md#owner-answers), [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа), [DESIGN.md](../../../DESIGN.md#responsive-behavior), [screen map](../screens.md), [design acceptance: transitions and response](../../../docs/agents/design-acceptance.md#transitions-and-response), [library and navigation](../../../docs/business-logic/library-and-navigation.md)

**Designs:** LIB-LIST, LIB-ABOUT, NAV-PROGRAM, TEXT-STEP, C-02, C-05, C-10, C-11

**Owns:**

**Shares:** PRD §8.1; screens LIB-LIST, LIB-ABOUT, NAV-PROGRAM, TEXT-STEP, C-02, C-05, C-10, C-11; rules LIB, ABOUT, NAV

**Tickets:** about 4.

## Context

At 19:44 MSK on 27 December 2026 the owner asked: «Попроси также ещё сделать отдельные задачи на добавление анимаций и переходов, которые поддерживаются в dsh sdk» ([Task 64: owner answers](64-accept-reading.md#owner-answers)). This Task covers native controls and rows, not motion between Learn views. Tasks 79–82 provide stable shared regions and restore the screens. Native effects should make a suitable row, tab or disclosure easier to follow without bringing back a jump or masking which result has arrived. A prior design sample or a component name alone does not establish a public export or behavior in the target SDK.

## Goal

The learner gets the same immediate, recognisable response from suitable list actions, tabs and menus as in the surrounding DSH interface, with or without animation.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Ticket 1 — installed public contract.** Before code, inspect the installed SDK target `0.3.0-rc.4`, its README, public exports/declarations and the actual Client context. Record which Learn control/action can reuse what, and where the supported native behavior does not fit. Treat each name below as a candidate until verified for this use. No deep imports or software updates to obtain an effect.
- **Ticket 2 — suitable row changes.** Use `AnimatedRows` only if verified and suitable for identifiable rows that change after an existing action. Do not animate initial loading or the wholesale replacement of a list. A search or page change uses it only if the real operation qualifies without faking row identity or changing search/paging behavior; otherwise keep the existing presentation. Keep the confirmed list, controls and saved scroll where the library rules require them.
- **Ticket 3 — tabs, menus and disclosures.** Use the confirmed native motion of `SegmentedTabs` or `SegmentedControl` where that already fits the tab purpose; use the existing `DisclosureRow` in the course outline. Preserve tab selection, menu/outline keyboard and focus behavior and dependency contracts. Consider `Modal`, `HoverCard`, `StateDot` or `MarqueeText` only for an existing need served by that public component; no new dialog, status, disclosure or scrolling text solely to show motion.
- **Ticket 4 — test the Learn integration.** Verify that an action takes effect without waiting for motion, rapid actions end in the current state without replaying stale animation, and `prefers-reduced-motion` keeps the resulting state visible without motion. Do not layer a second effect on a native one. Preserve the frame, focus feedback and geometry when using the controls.

## Business logic

**Actors:** The learner switches tabs, uses a library control, or opens a module disclosure by mouse or keyboard. Motion reflects the existing action; it is not an extra state the user must wait for.

| Rules | What this Task does |
| --- | --- |
| LIB-24, LIB-28, LIB-30, LIB-36–LIB-38 | Preserve confirmed courses through an in-flight read, ignore obsolete replies and honor the approved search and pager rules. The optional row effect does not change the read or replace the list. |
| ABOUT-02–ABOUT-03 | Tab and button actions still lead to the same program; returning preserves the library context. Tab effect is local to the control, not a route transition. |
| NAV-25, NAV-27–NAV-28, NAV-40, NAV-46 | Local disclosure only changes visibility; the panel fits its available width, maintains context and has no loading indication for a local control. Each actual request has at most one indicator. |

Keep the existing navigation and Stepik differences. During rapid input or with reduced motion, show the current result immediately rather than requiring an animation-completion callback to settle state.

## Data

No stored data. Existing row identities, current tab and module disclosure state drive presentation. Effects use current view state, not synthetic identities or persistent animation flags.

## Contract

This Task owns no operation and changes no RPC, stream, endpoint, payload or write. The integration uses only confirmed public DSH controls in their installed Client context. It may attach native feedback to an existing Learn event; it does not add a remote request, debounce rule or polling.

## Dependencies

- [80: Stabilize library search, pages and cards](80-polish-course-library.md) provides the stable list and library controls.
- [81: Restore About and program composition](81-polish-about-program.md) provides the About tabs and program actions.
- [82: Restore the text lesson and outline composition](82-polish-text-lesson-outline.md) provides the lesson header and course outline controls.
- [Task 85](85-panel-transitions.md) owns motion between views and reading states, not the native response of their controls. Neither 84 nor 85 blocks Task 11.

## Acceptance Criteria

- [ ] Before changes, record the installed target, public exports and applicable Learn call sites, including why a candidate without a suitable current use is left out.
- [ ] Where suitable, after-action rows use the verified native response; a bare first load, full replacement, or unsuitable search/page change has no row animation. Existing query timing, visible rows and page behavior stay correct.
- [ ] Changed tabs, menus and outline disclosures respond through the selected public controls; two quick actions never leave a stale visual state, delay navigation or move shared regions/neighbours, and reduced motion still leaves a readable current state.
- [ ] Actual mouse and keyboard interaction shows visible, usable states and focus at board widths in base Light/Dark and `dsh-claude-style` Light/Dark, without degrading meaningful contrast or loading behavior.

## Testing

Use the [Task 79 fixture](79-stabilize-panel-loading.md), component tests for Learn's props, state and action timing, and a [disposable stand](../../../docs/TEST-STAND.md) for native integration. Measure neighbours, shared positions and scroll before, during and after; use real mouse, keyboard, rapid actions and reduced motion, and record short video or frames. Compare the indexed board composition, hierarchy, details and states in the DSH look at 300/480/640/1440 px. Measure at least 3:1 contrast for what carries meaning: states, scales, inputs and focus. Contrast comes from tone, not hard lines: buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill. Complete [design acceptance](../../../docs/agents/design-acceptance.md#transitions-and-response) on affected states and keep axe-core clean. Test what Learn supplies and does, not the vendor's implementation in isolation.

## Out of Scope

No SDK patch, vendor workaround, new animation library, surface redesign, new menu or state, or early implementation of other stage-2 Tasks. Task 85 adds route/content effects; Task 86 checks and refactors shared theme roles. No Penpot change.

## Comments

- 2026-12-29 — Claim on `task-dsh-learn-roadmap-84` from `2c30c40121aba3d483f36b43e3cb2fb568db666f`.
  The owner explicitly approved the four concurrent starts at 16:28:30 UTC (19:28:30 MSK):
  «Да, запускай все четыре». Disposable stand port: `43186`, reserved for DSL-84 only;
  no stand started. Dependencies 80, 81 and 82 are resolved. `pnpm install --frozen-lockfile` passed.
- 2026-12-29 — Owner's temporary provider override until GAT-1765 is usable; workflow defaults unchanged.
  Ordinary: `openai-codex/gpt-6.2-sol`, `high` (readback confirmed).
  Implementer: `openai-codex/gpt-6.2-sol`, `high`.
  Complex and reviewer: `openai-codex/gpt-6.2-sol`, `xhigh`.
  Researcher: `openai-codex/gpt-6.1-terra`, `medium`.
  Simple: `openai-codex/gpt-6-luna`, `low`.
