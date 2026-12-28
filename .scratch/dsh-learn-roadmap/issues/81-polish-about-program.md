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

## Comments

- 2026-12-28 — Claim DSL-81 on `task-dsh-learn-roadmap-81` from `origin/main` at `779709de9d49b71c31171606154ed9b720e22c66`. Task 79 is resolved on that base and issue #137 is closed; issue #139 has no other blocker or start condition. This step publishes the claim only. Preparation, specification and implementation have not started.
  - Ordinary: `openai-codex/gpt-6.2-sol`, `high` (confirmed).
  - Complex: `openai-codex/gpt-6.2-sol`, `xhigh` configured; actual effort not reported (step not run).
  - Implementer: `openai-codex/gpt-6.2-sol`, `high`; researcher: `openai-codex/gpt-6.1-terra`, `medium`.
  - Reviewer: `openai-codex/gpt-6.2-sol`, `xhigh`; simple: `openai-codex/gpt-6-luna`, `low`.
  - No subagents launched at claim. Every future child call must explicitly request the listed provider, model and effort.
  - No disposable stand started or port reserved. Dot must coordinate a free port before the first start. The lasting stand is deferred until the next acceptance.
  - GitHub `check` is active at claim. Apply the restored CI rules in force at actual merge; this Task makes no CI changes.
