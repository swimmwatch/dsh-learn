# 09: See Mermaid diagrams in lessons

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 08, 17

**Issue:** #36

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8 (lines 233–238), §14 (line 536); [diagrams](../../../docs/business-logic/lesson-steps.md#2-схемы): MERM; [text step](../../../docs/business-logic/lesson-steps.md#1-текстовый-шаг-и-общие-правила): STEP-12, STEP-20, STEP-21, STEP-33; contracts [`getStep`](../../../docs/contracts/reading.md#getstep), [`learn_module_write:step`](../../../docs/contracts/creation-course.md#learn_module_writestep) with [diagrams](../../../docs/contracts/creation-course.md#схема), [`learn_module_write:check`](../../../docs/contracts/creation-course.md#learn_module_writecheck), types [DiagramBlock](../../../docs/contracts/entities/course.md#diagramblock) and [DiagramBlockView](../../../docs/contracts/entities/course.md#diagramblockview); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** MERMAID

**Owns:** screens MERMAID; rules MERM

**Tickets:** about 3.

## Context

[Task 08](08-text-step.md) shows the text of a step; a diagram in it is still nothing but a stored block. The PRD names diagrams and visualisations among the explanations (lines 235 and 536), and the owner asked for Mermaid diagrams of several types (2026-11-11), so their place in the product is settled. [Task 17](17-prepare-module.md) writes the steps of a module and refuses a diagram until this Task opens it.

## Goal

The learner understands a diagram inside a lesson step: sees it, enlarges it, or reads the same in words, also when the drawing fails. The agent can put such a diagram into a module it prepares, and a diagram that cannot be drawn never reaches the learner as ready.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- Diagrams of five types inside the material of a step: `flowchart`, `sequence`, `class`, `state` and `mindmap`. The same block works under a video and in the condition of an exercise.
- Four views of one diagram: in the text, enlarged, in words, and its error. Of the 19 `MERMAID` boards 3 are 300 px wide, 9 are 640 px and the 7 enlarged ones 1440 px. Anchors at 640 px: diagram `6355b972-e08b-8059-8008-f1051e895adb`, in words `6355b972-e08b-8059-8008-f1051e88fc15`, error `6355b972-e08b-8059-8008-f1051e88fc6c`; enlarged at 1440 px `f8154918-27cf-80ee-8008-f1980f3f1f62`. On the boards at 300 and 640 px «Развернуть» opens a page of Penpot: that is a makeshift of the prototype.
- One drawing function with the open library `mermaid` (MIT licence), at least version 13.0.0, used by the server when a step is written and by the panel when it is shown, with the same exact version and the same settings. Version 13.0.0 draws in Node without a browser; this was run on Node 24 for all five types, earlier versions need a browser. `MarkdownText` of the installed DSH 0.3.0-rc.4 draws no Mermaid, so this is a new dependency. The panel loads it only when a step has a diagram, and nothing is taken from the network.
- The source of a diagram is untrusted, also in the learner's own course. The library runs with the security level `strict` and without its module of interactions. Labels are text and not HTML, and neither a directive nor YAML front matter inside the source can change the security, the limits, the look, the theme or the layout.
- The look follows the `classic` boards. In version 13 there is no setting `look` any more, `classic` is a theme. The mindmap is radial as on its board: set its layout explicitly, because the default is a tree.
- The kind `diagram` opens for writing: check on the server, instruction for the bundled skill of Task 17, samples ("Writing a diagram" below).
- Colours come from the semantic roles of the active theme, and a change of the theme draws the diagram again. Meaning never rests on colour alone.
- Layout follows the width of the panel; on a wide panel a diagram may be wider than the line of prose (STEP-33).
- Open questions, with the recommendation that applies until the answer: the look of the diagrams and whether five types are enough ([question 47](../../../docs/business-logic/owner-questions.md#вопрос-47); look `classic`, the five types); the place of the enlarged view on a narrow panel and a change of scale ([question 46](../../../docs/business-logic/owner-questions.md#вопрос-46); the full width of the panel instead of the material, fixed scale).

## Business logic

**Actors.** The learner reads, enlarges and returns. The panel draws. The agent writes diagrams when it prepares a module. Nothing here needs a confirmation.

| Rules | What this Task does |
| --- | --- |
| MERM-02 | The skill tells the agent to add a diagram where it helps to understand links or order, not in every lesson |
| MERM-01 | Shows a diagram as a block of the material. It is no step of its own and has no mark, points or place in the program |
| MERM-03 | Takes Mermaid as the source and never shows it to the learner |
| MERM-04 | Draws the five types of the boards (several types: owner, 2026-11-11) |
| MERM-05 | Delivers one look, `classic`. The boards `neo` and `handDrawn` are samples |
| MERM-06 | Gives each diagram a frame with its title and «Развернуть» |
| MERM-24 | Shows up to 6 explanations with headings beside the diagram, on a narrow panel under it. `note` is a paragraph under the diagram, also in the enlarged view |
| MERM-07, MERM-08 | Gives every diagram «Текстовый вид», not only the flowchart as on the boards. It says in words what the steps, conditions and links are, and takes the place of the frame under the heading «Текстовое представление схемы» |
| MERM-09 | «Назад» from the text returns to the view it was opened from, the diagram or its error, on the same step |
| MERM-10, MERM-22 | The enlarged view shows only the title, «Назад к материалу», «Просмотр схемы · 150%», the diagram and the note. The lesson header, the step strip and the buttons of the step are hidden until the return |
| MERM-11 | Returning leads to the same step with the focus on the button that was pressed. The draft and the chat stay as they were |
| MERM-18 | Returning keeps the scroll position of the step |
| MERM-20 | At 300–640 px the enlarged view takes the full width of the panel instead of the material; the scale is fixed and the diagram scrolls inside |
| MERM-12, MERM-21 | A diagram wider than its block is shrunk to the width, but not below 90% of its size. If that is not enough, it is shown at 100% and scrolls inside its block, with «Схема шире экрана. Прокрутите по горизонтали или откройте крупный вид.» under it. The rest of the text does not move. On a narrow panel the scale stands beside «Развернуть», «90%» or «100%» |
| MERM-13, STEP-21 | A failure shows «Схема не отобразилась», under it «Ошибка относится только к схеме. Текст шага остаётся доступен; прогресс и баллы не меняются.», and «Повторить» and «Читать описание». The other blocks stay readable |
| MERM-23 | The view in words and the error name the diagram by its title: a step may have several |
| MERM-15 | The server draws each diagram when the step is written and again when the module is checked. A module with a diagram that cannot be drawn is not ready. A failure in the panel after that is the state of MERM-13 and takes no readiness away |
| MERM-17 | A diagram without its text is refused when it is written and named as a gap by the check |
| MERM-14 | A failure changes neither progress nor points; the step can be marked |
| MERM-16, STEP-12 | The source cannot run a script, open a link by itself, bring in HTML or change limits, look and layout. A drawing that contains a link is refused |
| MERM-19 | A diagram that is a finished image is an ordinary image with caption, source and retry; [Task 08](08-text-step.md) shows it, and none of the rules on the source apply |

Proposals in this section, not confirmed by the owner: STEP-12, STEP-20, MERM-05 (question 47), MERM-24, MERM-07, MERM-22, MERM-18, MERM-20 (question 46), MERM-21, MERM-23, MERM-15, MERM-17, MERM-16. The other rules are approved or come from the design.

Every rule of the group is built here. [Task 17](17-prepare-module.md) supplies the drafts, reports and corrections that the writing and the check use.

**States of one diagram.**

| State | Event | New state |
| --- | --- | --- |
| Drawing: the title and the place of the diagram, the text around it readable | The image is ready | Shown, with «Развернуть» and «Текстовый вид» |
| Drawing | The source is wrong or the library fails | Error |
| Shown | «Развернуть» | Enlarged |
| Enlarged | «Назад к материалу» | Shown, focus on «Развернуть» |
| Shown, Error | «Текстовый вид», «Читать описание» | In words |
| In words | «Назад» | The state before it, focus on the button that was pressed |
| Error | «Повторить» | Drawing of this diagram only |

**Edge cases.**

- One broken diagram among several: the others are drawn, and each retries on its own.
- Two diagrams of one step must not share element identifiers, or arrows and styles of one appear in the other.
- The learner leaves the step while a diagram is being drawn: the late result is dropped.
- The step gets a new version while a diagram is enlarged: the view stays, and the panel offers the new version after the return (STEP-20).
- A new width of the panel keeps the view, the focus and the scroll position of the diagram.
- Two panels enlarge independently. After a restart the step opens in its ordinary view.
- A diagram too large for the limits of the library is refused when it is written; in a course from a package it is an error with a description, never an empty area.
- The library was updated after a step was written: the panel draws with the new version, and the check draws an unchanged step again before a new publication.
- Leaving the step from the enlarged view is possible only through «Назад к материалу»; closing the panel opens the ordinary view next time.

**Different from Stepik.** The lessons of Stepik that were seen use finished images; built-in diagrams were not observed. They are kept here because the PRD asks for them.

## Data

This Task adds no table, and a drawing is never stored. It adds the strict form of the block `diagram` to a step draft and to the stored step, raises `v` of `step_contents` and `step_drafts` and gives a translation that changes nothing; this version of the plugin raises `generation` of the store ([Task 54](54-safe-storage.md), [new kind of record](../../../docs/contracts/entities/persistence.md#новый-вид-записи)).

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [DiagramBlock](../../../docs/contracts/entities/course.md#diagramblock) in [StepContentRecord](../../../docs/contracts/entities/course.md#stepcontentrecord) | `title`, `diagramType`, `mermaid`, `textAlternative`, `note`, `explanations`, `modelSupplement`, `sources` | Stored with the version of the step; written by module preparation |
| [DiagramBlockView](../../../docs/contracts/entities/course.md#diagramblockview) | the same without `diagramType` | Built from the block. The panel does not need the type: the source names it |
| The drawn image | — | Derived in the browser, never stored or sent to the server |
| Open view, scroll position, focus | — | In the memory of the open step |

`textAlternative` is formatted text and goes through the renderer of untrusted text of Task 08; `title`, `note` and the explanations are plain text. The marks «Из знаний модели» and the source chips stand at a diagram as at any other block.

## Contract

This Task owns no operation: a diagram is written and checked by the operations of Task 17 and read with its step by Task 08. It opens the kind `diagram` in them.

**Writing a diagram,** a block of [`learn_module_write:step`](../../../docs/contracts/creation-course.md#learn_module_writestep) ([how the server draws](../../../docs/contracts/creation-course.md#схема)):

- Required: `markdown` with the Mermaid source, `title`, `textAlternative` of 1–10 000 characters, and a source or `modelSupplement: true`. Optional: `caption`, the note under the diagram, 1–10 000 characters, stored as `note`; `explanations`, up to 6, each with a title of 1–200 and a text of 1–2 000 characters. The type is not named by the agent: the server takes it from the library.
- Refused with `dsh-learn/invalid-input`, path `markdown` of the block, reason `format`: a source that cannot be read or drawn, a limit of the library, a type outside the five, a link in the finished drawing. A missing `title` or `textAlternative` has the reason `required`. The agent gets the message of the library with line and column and corrects the source. Nothing is stored.
- The server does not judge whether the drawing is legible or fits a narrow panel. The skill tells the agent to keep diagrams small, to write the words of `textAlternative` as steps, conditions and links and not as a copy of the source, and to put a long explanation into the text.
- Samples with this Task: one good source of each type, one of them with a note and one with explanations; a broken one of each type; a script, HTML, a link, a click action, a directive, front matter, a type outside the five, a source over the limit.

**Used and extended operations.**

- `learn_module_write:check` (Task 17): this Task adds the check `diagrams`: each diagram is drawn and has its text (MERM-15, MERM-17). It also covers steps that were taken unchanged. A failed check is a result of the report, not an error of the call.
- `getStep` (Task 08): this Task shows the blocks of kind `diagram` in `blocks`. The contract does not change. A failure to draw is not an error of the operation and is not reported to the server.
- `watchChanges` (Task 05): `course` offers the new version of the open step.

**Internal contract.** One function takes a source and the colours of a theme and returns a drawing with the type, or a failure with line and column; it never returns the library's own picture of an error. The server calls it when a step is written and checked, the panel when it is shown. One component takes a DiagramBlockView and shows the four views.

## Dependencies

- Blocking: [Read a text step](08-text-step.md) supplies the step, the list of blocks with their own errors, the renderer of untrusted text and the source chips.
- Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) supplies the writing of a step and its checks; it refuses diagrams until this Task opens them.
- Related, not blocking: [Watch a video step and read formulas](10-media-step.md) and [Answer single and multiple choice exercises](21-choice-exercises.md) show the same blocks.

## Acceptance Criteria

- [ ] Each of the five types is drawn in a step. Frame, title, buttons, explanations, note, shapes and lines match its `classic` board; several diagrams stand in one step without disturbing each other (MERM-01, MERM-04–MERM-06, MERM-24).
- [ ] Every diagram opens in words and enlarged, and both lead back to the same step with the focus, the scroll position and the draft as before; from an error the text leads back to the error (MERM-07–MERM-11, MERM-18, MERM-20).
- [ ] The agent prepares a module with a diagram of each type. A source that cannot be drawn and a diagram without text are refused with a reason the agent can act on, and a module that holds one is not published (MERM-02, MERM-15, MERM-17). A failure in the panel shows the error of the board, never an empty area or the source; the other blocks stay readable, the step can be marked, and the retry draws only this diagram (MERM-13, MERM-14).
- [ ] A source with a script, HTML, a link, a click action, a directive or front matter that changes the settings runs nothing, opens nothing, loads nothing from the network and changes neither look nor limits (MERM-16, STEP-12).
- [ ] At 300, 480 and 640 px a wide diagram shrinks to no less than 90% of its size or scrolls in its block, and the page does not scroll sideways (MERM-21). In base Light and Dark and in `dsh-claude-style` Light and Dark lines, borders, labels and focus are readable, with at least 3:1 for lines and borders; everything works by keyboard, and the drawing has the title as its accessible name (MERM-12).

## Testing

- Tests of the drawing function in Node and in a real browser with the same samples: both accept and refuse the same sources. Also two diagrams with equal names of nodes, a theme change, the widths around 90%.
- Service tests on a temporary store: every sample at the writing, its refusal with path and reason, nothing stored; the check `diagrams` with a good, a broken and an unchanged step; a publication that it stops; a step written before this Task is read unchanged, and a plugin without this Task sees a step with a diagram as `newer-version`.
- Component tests through `apply(ctx)` with a stubbed drawing function: every transition of the table, a late result, focus, two panels, an error of one block among several.
- Check that the plugin loads the library only for a step with a diagram and that its size is reported in the pull request.
- On the disposable stand: the five types at three widths in the four themes, the enlarged view and the keyboard. Compare with the `MERMAID` snapshots; the enlarged boards have none, only their texts and transitions are known. With a real model: a prepared module with a diagram. Run `pnpm run check`.

## Out of Scope

Images, finished drawings included, belong to [Task 08](08-text-step.md); video and formulas to [Watch a video step and read formulas](10-media-step.md); slides and interactive illustrations to [See slides and interactive illustrations](50-slides-illustrations.md). The looks `neo` and `handDrawn`, a change of scale and the editing of a diagram in the panel are not delivered.
