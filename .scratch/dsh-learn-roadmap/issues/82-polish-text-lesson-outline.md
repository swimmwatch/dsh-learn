# 82: Restore the text lesson and outline composition

**Stage:** Milestone 2: reading panel corrections

**Blocked by:** 79

**Issue:** #140

**Status:** claimed

**Sources:** [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа); [lesson and outline navigation](../../../docs/business-logic/library-and-navigation.md#33-правила-урока-шага-и-оглавления), [text-step rules](../../../docs/business-logic/lesson-steps.md#1-текстовый-шаг-и-общие-правила); [`getProgram`](../../../docs/contracts/reading.md#getprogram), [`getStep`](../../../docs/contracts/reading.md#getstep), [`getCourseFile`](../../../docs/contracts/reading.md#getcoursefile); [DESIGN.md](../../../DESIGN.md#responsive-behavior), [screen map](../screens.md), [design acceptance](../../../docs/agents/design-acceptance.md)

**Designs:** TEXT-STEP, NAV-PROGRAM, NAV-ERROR, NAV-RESTORE, C-04, C-07, C-11, C-13, C-14

**Owns:**

**Shares:** PRD §8.1; screens TEXT-STEP, NAV-PROGRAM, NAV-ERROR, NAV-RESTORE, C-04, C-07, C-11, C-13, C-14; rules NAV, STEP

**Tickets:** about 4.

## Context

The acceptance notes say «шапка должна остаться отдельной полосой, а текущий шаг и урок должны сразу бросаться в глаза» ([#100, C07](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123120600)). The owner said «Вот эти линии, они должны были быть более плавными» ([C04](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8122875445)); [C06](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123120186) clarifies the muted filled tracks, [C11](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123121874) actual focus and response, and [C13](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123683581) the remaining composition findings. Archived evidence: [step 300](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/step-300.png), [step 640](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/step-640.png), [step 1440](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/step-1440.png), [outline 480](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/outline-480.png) and [outline 1440](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/outline-1440.png). The six-marker crowding estimate, missing hover and image shift are static/source hypotheses, not observed transitions from those captures.

## Goal

The learner can see where they are in a text lesson, move to another step, or open the outline without losing their place, and can read both prose and code on narrow or wide panels.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Ticket 1 — lesson bar (S1, S3, S7–S9).** Restore a distinct, full-width strip and an accented current marker with the board's triangle. Other available marks read as active controls, not disabled. At 300/480/640 px markers get a row below menu and return; the lesson name has its own line, then «Шаги» and «Баллы» on the same line. Use the same «Моё обучение» arrow as the program; do not add step arrows.
- **Ticket 2 — outline (S2, S6, S10, T11).** Continue the strip's tonal surface into the outline, separate it from the material, accent the current lesson and indent lesson text farther than module text even with a chevron. Keep muted solid progress tracks for course and modules, the latter vertical. Check that the module row responds to pointer and keyboard; distinguish the static overlay pin from the working adjacent pin so the former is not presented as a control. Preserve the existing narrow overlay and wide outline behavior.
- **Ticket 3 — reading composition (S4, S5).** Give the material's title and subtitle the leading centred hierarchy; make the lesson name subordinate. Restore readable body and code sizes and remove unintended blank space. At 1440 px use one centred reading column for text and code; within it keep the prose line-length limit and allow appropriate wider content. Long code scrolls locally. Keep native, safe rendering for text, code, sources and media and preserve the lower «Следующий шаг» area.
- **Ticket 4 — image loading (T12).** With a slow or failed image, keep caption, alternative text and other material available. Reserve the known image area to avoid pushing later text. When dimensions are unknown, provide a bounded fallback and measure the actual behavior; do not promise exact final geometry without size information. Use Task 79's frame and read regions.

## Business logic

**Actors:** The learner reads theory, selects a step marker, opens or closes the outline, or follows the existing next/back action.

| Rules | What this Task does |
| --- | --- |
| NAV-14–NAV-20 | Keep the strip limited to step markers; retain their accessible names and existing navigation/metrics, the outline progress and visible current lesson. |
| NAV-25–NAV-28, NAV-39–NAV-40, NAV-44–NAV-45, NAV-50 | Retain outline navigation, labels, pin semantics, narrow overlay, width-independent selection and wrapping. The outline shows modules and lessons, not steps. |
| NAV-06, NAV-30–NAV-31, NAV-46 | Moving to a step does not mark it studied; failed reads keep their target; an outline error does not hide the material; a read has one indicator. |
| STEP-21, STEP-32–STEP-34 | Keep the rest of the text on a block failure, preserve code display and reasonable line lengths, and keep the existing Next treatment. |

NAV-51 remains the [existing decision boundary](../../../docs/business-logic/owner-questions.md#вопрос-50): do not add the two bottom outline icons or «Помощь». No new differences from Stepik; text steps retain the existing narrow outline entry. Changing width or an outline read does not change the open step; when a step does fail, retry requests that step, not a different one.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [ProgramView](../../../docs/contracts/entities/course.md#programview) | Ordered modules, lesson labels/progress, step markers and course metrics | Existing projection, shown without changing progress. |
| [StepView](../../../docs/contracts/entities/course.md#stepview) | `lesson`, `position`, `blocks`, sources and `next`; image availability and existing metadata where known | Existing projection and protected file access; sizing and selected styles are transient UI. |

## Contract

No owned operation and no change to file access, server data or preference storage.

- [`getProgram`](../../../docs/contracts/reading.md#getprogram) is the existing outline/marker read. Its errors and retry stay local, and successful rereads keep the open step.
- [`getStep`](../../../docs/contracts/reading.md#getstep) supplies the text blocks, sources and next target; existing [`getSource`](../../../docs/contracts/reading.md#getsource) and [`getCourseFile`](../../../docs/contracts/reading.md#getcoursefile) access restrictions stay in place. Rendering a delayed/missing image does not make the entire step unavailable.

## Dependencies

- [79: Stabilize the panel frame and loading](79-stabilize-panel-loading.md) provides the shared frame, stable reads, theme roles and Russian fixture. Tasks [07](07-course-program.md) and [08](08-text-step.md) keep ownership of navigation and text rendering contracts.

## Acceptance Criteria

- [ ] At all board widths the lesson strip stands apart and keeps an unmistakable current marker with a triangle, active peer markers and an agreed return arrow. At 300/480/640 px, a board-sized set of markers and the title/metrics occupy the intended separate rows (S1, S3, S7–S9).
- [ ] The outline continues the strip surface in both narrow overlay and wide adjacent views. Current lesson, module/lesson nesting, soft zero and nonzero tracks, module interaction and static versus working pin can be distinguished without losing the open step (S2, S6, S10, T11).
- [ ] Russian headings, body and code follow reading hierarchy; prose and code share a centred column on the wide board without stretching prose, and long code scrolls locally without shifting the panel. The bottom of the lesson, including «Следующий шаг», remains reachable (S4, S5).
- [ ] With delayed or failed images the rest of the material, sources and text alternatives remain readable; a known-size image does not shift later text when loaded, and the unknown-size fallback is tested as such (STEP-21; T12).
- [ ] Step markers in the lesson strip and lesson rows in the outline respond visibly to hover without moving neighbouring controls or rows ([C11](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123121874)).

## Testing

Use the [Task 79 fixture](79-stabilize-panel-loading.md) for all comparisons, including enough steps, long labels, full lesson, zero/filled progress, long code and slow/failed visible images. Use component checks and the [disposable stand](../../../docs/TEST-STAND.md) for outline open/closed, component responses, load/error/retry and fast navigation, with Playwright measurements of shared parts and content below the image. Compare base Light at 300/480/640/1440 px and exercise base Dark and `dsh-claude-style` Light/Dark. Layout follows panel width; composition, hierarchy, details and states follow the boards in DSH roles, without jumps and with one indicator per request. Measure at least 3:1 contrast for what carries meaning: states, scales, inputs and focus. Contrast comes from tone, not hard lines: buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill. Follow [design acceptance](../../../docs/agents/design-acceptance.md) and axe-core checks.

## Out of Scope

No early video (Task 10), study marks or progress writes (Task 11), saved place/outline changes (Task 12), exercises or their points (Task 21), or new quotation or file APIs. Do not remove safe blocks or add sidebar controls that have no action. No Penpot edits.

## Comments

- 2026-12-28 — DSL-82 claim on `task-dsh-learn-roadmap-82` from `779709de9d49b71c31171606154ed9b720e22c66`.
  Issue #140 was in the queue. DSL-79 was resolved on `main` and its issue #137 was closed; no other
  blocker or `Starts when` condition applied. `pnpm install --frozen-lockfile` passed.
  - Ordinary: `openai-codex/gpt-6.2-sol`, `high` (confirmed for the claim).
  - Complex: `openai-codex/gpt-6.2-sol`, `xhigh` (not run).
  - Implementer: `openai-codex/gpt-6.2-sol`, `high` (not requested).
  - Researcher: `openai-codex/gpt-6.1-terra`, `medium` (not requested).
  - Reviewer: `openai-codex/gpt-6.2-sol`, `xhigh` (not requested).
  - Simple: `openai-codex/gpt-6-luna`, `low` (not requested).

  Pinned roles are from the approved workflow. Every child call must explicitly set `provider`, `model`,
  and `reasoning_effort`. No children were launched.

  Claim only: preparation, specification and implementation were not started. Next is workflow step 2
  when directed by Dot. Before the first disposable stand start, coordinate and record a free port; none
  was reserved and no stand was started. The lasting stand is deferred until the next acceptance.
  CI restoration is owner-approved and separate; apply its updated merge rules once it lands on `main`.
