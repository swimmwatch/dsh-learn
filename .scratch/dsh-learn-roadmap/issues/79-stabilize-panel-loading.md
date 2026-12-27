# 79: Stabilize the panel frame and loading

**Stage:** Milestone 2: reading panel corrections

**Blocked by:** 64, 71

**Issue:** #137

**Status:** claimed

**Sources:** [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа); [library loading](../../../docs/business-logic/library-and-navigation.md#13-состояния-и-переходы), [About loading](../../../docs/business-logic/library-and-navigation.md#23-состояния-и-переходы), [navigation and loading](../../../docs/business-logic/library-and-navigation.md#34-состояния-и-переходы); [reading contracts](../../../docs/contracts/reading.md#панель-библиотека-и-курс); [DESIGN.md](../../../DESIGN.md#responsive-behavior), [screen map](../screens.md), [design acceptance](../../../docs/agents/design-acceptance.md)

**Designs:** LIB-LIST, LIB-LOAD, LIB-ABOUT, NAV-PROGRAM, NAV-LOAD, TEXT-STEP, C-01, C-02, C-05

**Owns:**

**Shares:** PRD §8.1; screens LIB-LIST, LIB-LOAD, LIB-ABOUT, NAV-PROGRAM, NAV-LOAD, TEXT-STEP, C-01, C-02, C-05; rules LIB, ABOUT, NAV, STEP

**Tickets:** about 4.

## Context

The owner reported: «При любом переключении и переходе по ссылкам у нас дергаются экраны, дергается верстка» ([#100, C03](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8122540964)); «Вот эти линии, они должны были быть более плавными» ([C04](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8122875445)); «Нужно, чтобы весь UI загружался с помощью скелетон-лоудера и эффекта шиммера» ([C09](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123121100)). The [transition notes C06](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123120186), [response and Russian content C11](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123121874), [loader details C12](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123167004) and [full review C13](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123683581) separate source hypotheses from interaction evidence. The archived [library](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/library-all-1440.png), [About](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/about-1440.png) and [program](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/program-1440.png) pairs show different static layouts, not jumps, scrollbar effects, pressed behavior or the input that produced a focus ring.

## Goal

The learner can move between reading screens and retry reads without losing orientation or seeing shared parts of the panel jump or flash.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Ticket 1 — shared fixture, before panel code.** Create one reproducible Russian fixture for the disposable stand, using the current live Penpot boards. Match course, module, lesson and step titles and full descriptions, counts and displayed states; include enough courses for page 2 and a short last page, synthetic activity, zero and populated progress and prepared/unprepared material. Include a text lesson with enough steps to exercise the board layout, short and long code, a harmless image, and content through «Следующий шаг». Make the same fixture available to Tasks 80–82; compare with the boards, not a different course in English. Use existing fixture seams, not product defaults or the acceptance stand's saved data.
- **Ticket 2 — shared frame and navigation (T3, T6, T8).** Use one shared geometry for menu and content edges, including at 1440 px, for library, About and program. Manage scroll by destination: entering a new page starts at its intended position; returning restores the originating list or lesson row where it still exists. Keep focus meaningful without dragging scroll; only correct a pointer-induced focus ring if reproduced. Check scrollbars that reserve space and those that overlay; fix sideways movement if reproduced.
- **Ticket 3 — reading regions and pending states (T1, T4, T5).** Keep common regions in place and reserve space for status rather than inserting a notice above the lesson. Keep displayed material for a reread of the same open step or an error confined to its outline (STEP-20, NAV-31). A request for a new step or course, including Next or retry of that target, puts a skeleton in the material region while pending and shows the requested step's error on failure (NAV-30). Never put the old material under the new header or act against the old step; marking and quoting are unavailable in step pending/error states (STEP-19). About reserves its summary and uses row data immediately where available. There is no exported universal skeleton in the target SDK: use its `--dsw-alias-bg-skeleton` role in Light and Dark with one Learn component and distinct library, About, program and text-step shapes. `DetailDocument` pulse and `TextShimmer` are native reference patterns, not components to install for this screen; the owner prefers shimmer. Fast responses do not flash; a long request has one softly animated placeholder in the area that is actually waiting, without motion under `prefers-reduced-motion` or an added framework.
- **Ticket 4 — theme roles and control response (T5, T10).** Reuse DSH semantic roles for distinct surfaces, muted solid progress tracks with fill over them, and soft button/card borders. Check the common assignments early in base and the available Claude Style on the isolated standard stand in Light and Dark; do not install a theme if the needed approval is absent. Verify actual control states, including press versus hover; address gaps in Learn only, without overriding the SDK globally. Keep any motion short, consistent and interruptible. The screen Tasks apply these shared parts without a second frame or loader; the all-screen theme acceptance belongs to Task 86.

## Business logic

**Actors:** The learner switches routes or retries a read with the mouse or keyboard. The chat and profile's courses stay independent.

| Rules | What this Task does |
| --- | --- |
| NAV-27–NAV-28, NAV-42 | Fit the available panel width and keep selection, input, focus and outline preference on resize. |
| NAV-46 | Leave local toggles immediate and show at most one waiting indicator per request; do not stack a loading line and skeleton for the same read. |
| LIB-24, ABOUT-03 | Keep known parts in place and restore the previous library view, query, page and usable row position on return. |
| NAV-30–NAV-31 | A failed transition shows the requested step's error; retry reads the same target. An outline read error alone does not hide the already loaded material of the open step. |
| STEP-19–STEP-20 | A new target uses the material skeleton while pending and cannot mark or quote while pending or in error. A reread of the same shown step keeps its material and offers a newer version rather than replacing it during reading. |
| LIB-04–LIB-05, NAV-37 | A route transition does not switch chat; changing chat does not replace the open course or step. |

Short pending → success without placeholder; long pending → screen-shaped placeholder in the reserved region; error → the same region with retry. An older response after Back or a subsequent navigation must not reopen an obsolete target. Use [the existing states](../../../docs/business-logic/library-and-navigation.md#34-состояния-и-переходы); no new Stepik differences.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [CourseListPage](../../../docs/contracts/entities/course.md#courselistpage), [CourseView](../../../docs/contracts/entities/course.md#courseview) | The opening row's `title`, `shortDescription`, `counts`, `metrics` and the confirmed description | Existing reads; keep known values until the current response. |
| [ProgramView](../../../docs/contracts/entities/course.md#programview), [StepView](../../../docs/contracts/entities/course.md#stepview) | Course, selected lesson/step and already shown material | Existing reads; no new stored record. |
| Frame state | Origin, scroll anchor, visible pending region and focus target | Derived client state; no persisted route or focus schema. |
| Representative fixture | Board-matching Russian text, progress, activity and page-2 rows | Synthetic test data only. |

## Contract

No owned operation, payload, stream or durable write is added.

- [`listCourses`](../../../docs/contracts/reading.md#listcourses) and [`getCourse`](../../../docs/contracts/reading.md#getcourse): use already returned row facts when About opens from the library, then show the current description when available. The [About states](../../../docs/contracts/reading.md#состояния-страницы-о-курсе) do not imply a separate description request.
- [`getProgram`](../../../docs/contracts/reading.md#getprogram), [`getStep`](../../../docs/contracts/reading.md#getstep) and [`watchChanges`](../../../docs/contracts/reading.md#watchchanges): keep displayed material on an outline reread/error or a reread of the same open step; if the same step has new content, follow [the existing version rule](../../../docs/contracts/reading.md#открытый-шаг-после-изменения-курса). Loading a different target is a separate material state, not a reread of the displayed one. Error and retry stay in the target's region. This changes neither events nor when navigation counts as study.

## Dependencies

- [64: Accept milestone 1: open and read a course](64-accept-reading.md) must close before this Task starts; its confirmed corrections and review evidence are the input.
- [71: Refactor the project after milestone 1](71-refactor-milestone-1.md) provides the accepted refactored starting point for the second milestone.
- Tasks [80](80-polish-course-library.md), [81](81-polish-about-program.md) and [82](82-polish-text-lesson-outline.md) consume the frame, fixture and shared roles. [83](83-better-sidebar-tab-icon.md) does not depend on them.

## Acceptance Criteria

- [ ] Before panel changes, the disposable fixture reproduces the Russian titles, full descriptions, populated and zero progress, prepared and unprepared content and a real second page from the board scenarios. Tasks 80–82 can use it without editing learner data.
- [ ] Through library → About → program → lesson, back to a scrolled origin, Next, retry, a change event and a course switch, position measurements show no unintended movement of common parts; at 1440 px the library, About and program use the same wide edge (T1, T3, T6, T8).
- [ ] Opening About under delay keeps its known summary and the place for missing content; in the four screen shapes a quick reply does not flash, a long reply has one distinguishable skeleton using the native role in Light and Dark with soft shimmer, and error/retry does not reflow the frame (LIB-24, NAV-46; T1, T4, T5).
- [ ] A same-step reread or outline-only failure keeps the shown material. Delayed navigation to a new step or course shows a skeleton in the material region, and a failed transition shows the requested target's error and retries that target. Neither state shows old material, enables a mark or quote, or moves common regions (STEP-19–STEP-20, NAV-30–NAV-31).
- [ ] DSH-themed surfaces and solid progress tracks remain discernible. Pointer, keyboard, selected, disabled and pressed states keep geometry; meaningful keyboard focus is visible without a mouse-only focus ring; reduced motion is static (T5, T10).

## Testing

Use component tests and delayed, reordered and failed reads on the [disposable stand](../../../docs/TEST-STAND.md). Playwright records header, rail, content edge and scroll before, during and after; use fast double actions, Back while pending, resize and actual keyboard/pointer interactions. Record short video or frames for perceptual cases; do not treat predicted pixel shifts or screenshots alone as runtime proof. Pair base Light at 300, 480, 640 and 1440 px; exercise base Dark and `dsh-claude-style` Light/Dark. Keep the indexed composition, hierarchy, details and states in the DSH look. Measure at least 3:1 contrast for what carries meaning: states, scales, inputs and focus. Contrast comes from tone, not hard lines: buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill. Complete [design acceptance](../../../docs/agents/design-acceptance.md), with focus and hover captured separately and no axe-core violations.

## Out of Scope

No screen-specific library search, paging or card changes (80), About/program or lesson/outline composition changes (81/82), glyph (83), new content types, learner data changes, or Penpot edits. This Task does not implement marks, continuation or exercise behavior.

## Comments

- 2026-12-27 — Claimed on `task-dsh-learn-roadmap-79` from `bb0b42191fd10191d8ac6c5db49563fc12194e18`.
  Reserved disposable stand port `43182`. Ordinary: `openai-codex/gpt-6.2-sol`, `high`
  (confirmed in the supplied readback). No subagents started.
