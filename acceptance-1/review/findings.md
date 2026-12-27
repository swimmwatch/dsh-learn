# Design acceptance, first trial: library, About, program, text step

2026-12-27, base Light, ready states, 300 / 480 / 640 / 1440 px. Rule: `docs/agents/design-acceptance.md` at `10b03fdf`, with the paragraph «Contrast comes from tone, not from hard lines» that was added to the working copy during this review; L9, L10, A5 and S10 follow from it. Boards: live Penpot, file revision 2346. Code paths are relative to `packages/learn/src/client/`.

**Material.** `boards/` (not published) holds 27 boards (`<screen>-<width>_<board ID>.png`), [pairs/](pairs/) 20 pairs: board first, then the panel; at 640 px the newer 647 px picture stands in the middle where there is one.

**How to read the tables.** "Now" means: no later Task owns it. Sizes on the board are read from the file; sizes of the panel come from the style code or are measured in the picture. The panel is in English with another course, so text lengths are not compared.

**Counts**

| Screen | Critical | Major | Minor |
| --- | --- | --- | --- |
| Library | 0 | 5 | 5 |
| About | 0 | 2 | 3 |
| Program | 0 | 2 | 2 |
| Text step and outline | 0 | 7 | 3 |
| Transitions, from code | 0 | 7 | 5 |
| Total | 0 | 23 | 18 |

**One cause behind seven findings** (L1, A1, A2, P2, S1, S2, T5). Every part with its own surface uses `--dsw-alias-bg-layer-1` or `-2`. In base Light both have the value of `--dsw-alias-bg-base`, `#FFFFFF` (DSH theme, `design-platform.css:177-183`). The surfaces exist in the code and are invisible; the pictures measure `#ffffff` in the rails, the summary, the lesson bar and the outline. `--dsw-alias-bg-module-platform` (`#F5F6F7`) is a visible role that the panel already uses.

## Library

| ID | What differs | Width | Board | Severity | Evidence | Owner |
| --- | --- | --- | --- | --- | --- | --- |
| L1 | The navigation rail has no surface of its own and ends with its text; the home icon of «Моё обучение» is missing. On the board it is a tinted column over the full height | 1440 | `f8154918-27cf-80ee-8008-f1980f3efdee` | Major | [pair](pairs/library-all-1440.png); `library/view-styles.ts:30-34,110`, `library/views.tsx:39-45` | Now |
| L2 | «О курсе» is an outlined button of 42 px with 16 px text; here it is a 12 px line without a border, smaller than the captions, and not recognisable as a button | all | 300 `cce83b1c-a731-8066-8008-f1042ed81bf4`, 480 `6355b972-e08b-8059-8008-f104ef88ada5`, 640 `6355b972-e08b-8059-8008-f1051e8ca6d6`, 1440 as L1 | Major | [480](pairs/library-all-480.png), [1440](pairs/library-all-1440.png); `library/course-items.tsx:78-93` (`ghost`, `sm`) | Now |
| L3 | A row has three columns: cover 64×80, facts with the bar, actions at the right. Here everything is stacked, the cover stays 40×48 and the bar runs through the whole row | 1440 | as L1 | Major | [pair](pairs/library-all-1440.png); `library/course-items-style.ts:24-36`, no rule for a wide row | Now |
| L4 | The third fact of a row, «Прохожу» or «Завершён», is missing. In «Все курсы» only the tag «Формально пройден» tells the sections apart; a course in progress says nothing | all | as L2; «Завершён»: `f8154918-27cf-80ee-8008-f1980f3efd4f` | Major | [640](pairs/library-all-640.png); `library/course-items.tsx:44-73`. The answer has `section` (Task 05 line 103) | Now |
| L5 | «Материалы» is primary text and the other facts secondary; here all are secondary. The title is 32 px at 1440, here 24 px as in the narrow panel | all; title 1440 | as L2 | Minor | `library/course-items-style.ts:102-111`, `library/view-styles.ts:63-67` | Now |
| L6 | The three views stand on one line; here the third drops to a line of its own. Calculated for Russian too: 202 px of text, 60 px of padding and 16 px of gaps do not fit into 268 px | 300 | `cce83b1c-a731-8066-8008-f1042ed81bf4` | Minor | [pair](pairs/library-all-300.png); `library/view-styles.ts:38-43` | Now |
| L7 | «Моё обучение» is an accent link, here grey like an inactive view. The views begin 10 px to the right of the edge that the icon, the title and the list share | 300, 480, 640 | as L2 | Minor | [640](pairs/library-all-640.png); `library/view-styles.ts:50-53` | Now |
| L8 | The search field and its button have one height (42 px); here the button is 36 px and shorter than the field | 480, 640, 1440 | as L2 | Minor | [480](pairs/library-all-480.png); `library/view-styles.ts:73-86` | Now |
| L9 | The empty part of a progress bar is a muted solid fill; here it is a pale bar in a frame of text colour and looks like an empty input | all | as L2 | Major | [480](pairs/library-all-480.png); `library/course-items-style.ts:131-135` | Now |
| L10 | «Искать» has a soft border; here a hard one in the colour of the captions. The frame of the search field itself may stay (input) | all | as L2 | Minor | [480](pairs/library-all-480.png); `library/view-styles.ts:78`, the pager likewise `:93` | Now |

No finding: «Продолжить» and the lesson line of the cards belong to Task 12 (`issues/12-continue-where-left.md:33,62`); «Помощь» is omitted (question 50). «Моё обучение» has no panel picture, see the end.

## About

| ID | What differs | Width | Board | Severity | Evidence | Owner |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | The summary «В курс входят» is a tinted block; here it has no surface and looks like indented text between the tabs and the description | all | 300 `cce83b1c-a731-8066-8008-f1042ed81b2c`, 480 `6355b972-e08b-8059-8008-f104ef885052`, 640 `6355b972-e08b-8059-8008-f1051e8c6755`, 1440 `f8154918-27cf-80ee-8008-f1980f3efcbe` | Major | [640](pairs/about-640.png), [1440](pairs/about-1440.png); `library/about-content.tsx:17` | Now |
| A2 | The rail is a tinted column with the icon tile and title of the course, then «К курсам» with an arrow. Here: no surface, no icon and title in the rail, no arrow; the icon stands beside the page title instead | 1440 | as A1 | Major | [1440](pairs/about-1440.png); `library/about-page.tsx:95-108`, `library/about-styles.ts:67-75` | Now |
| A3 | A book icon stands before the title and takes 52 px of its line; the narrow boards have none | 300, 480, 640 | as A1 | Minor | [300](pairs/about-300.png); `library/about-page.tsx:105-108` | Now |
| A4 | The whole line of an unprepared topic is secondary; here only its caption | all | as A1, section «Темы курса» | Minor | [640](pairs/about-640.png); `library/about-content.tsx:80-87` | Now |
| A5 | «Содержание курса» and «Подробная программа» have a soft border; here a hard one in the colour of the captions | all | as A1 | Minor | [640](pairs/about-640.png); `library/about-styles.ts:15` | Now |

No finding: points, threshold result and progress in the summary are required (ABOUT-15); «Не подготовлен» replaces «готовится» (ABOUT-12). The grey selected tab keeps place, kind and emphasis.

## Program

| ID | What differs | Width | Board | Severity | Evidence | Owner |
| --- | --- | --- | --- | --- | --- | --- |
| P1 | The number of a lesson is a solid accent tile with bold white 20 px digits, the strongest mark of the page. Here it is a pale grey tile (`#F5F6F7`) with 16 px dark digits; the accent is gone | all | 300 `cce83b1c-a731-8066-8008-f1042ed63cac`, 480 `6355b972-e08b-8059-8008-f104ef8795ed`, 640 `6355b972-e08b-8059-8008-f1051e895c2c`, 1440 `56dfeee2-bda7-806c-8008-f105dc774f0a` | Major | [640](pairs/program-640.png), [1440](pairs/program-1440.png); `reading/program-style.ts:60-70` | Now |
| P2 | The rail has no surface, and the book has no tile | 1440 | as P1 | Major | [1440](pairs/program-1440.png); `reading/program-style.ts:5,74-79` | Now |
| P3 | The head of the page is tighter: about 44 px from the metrics to «Программа курса» instead of 55, and 64 to the first module instead of 77 | 300, 480, 640 | as P1 | Minor | [480](pairs/program-480.png); `reading/program-style.ts:2-8` | Now |
| P4 | The first module begins right under the line of the title (about 61 px between the two titles); here 32 px more air separate them (81 px) | 1440 | as P1 | Minor | [1440](pairs/program-1440.png); `reading/program-style.ts:8,82` | Now |

No finding: the hint about the chat (NAV-10); «Моё обучение» instead of «К курсам» in the wide rail; the metrics in the wide rail, which the narrow boards show.

## Text step and outline

| ID | What differs | Width | Board | Severity | Evidence | Owner |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | The bar of the lesson is a full-width strip, the first thing the eye meets. Here it has no visible surface; the menu and the other steps are half-transparent grey buttons on white and look disabled | all | 300 `cce83b1c-a731-8066-8008-f1042ed5eb60`, 480 `6355b972-e08b-8059-8008-f104ef87953d`, 640 `6355b972-e08b-8059-8008-f1051e88fbad`, 1440 `56dfeee2-bda7-806c-8008-f105dc7728ee` | Major | [640](pairs/step-640.png), [1440](pairs/step-1440.png); `reading/lesson-styles.ts:4,10-17`, `reading/lesson-frame.tsx:86,200` (`toolbar`) | Now |
| S2 | The outline is a surface that continues the bar and separates itself from the material. Here it is white on white; beside the step nothing divides the two | all | 300 `cce83b1c-a731-8066-8008-f1042ed7969b`, 480 `6355b972-e08b-8059-8008-f104ef883fe0`, 640 `6355b972-e08b-8059-8008-f1051e8c06a6`, 1440 `56dfeee2-bda7-806c-8008-f105dc76d4eb` | Major | [640](pairs/outline-640.png), [1440](pairs/outline-1440.png); `reading/lesson-styles.ts:4,127` | Now |
| S3 | The markers have a line of their own under the menu and «Моё обучение»; here they share it. At 300 px about 109 px remain for them, so the six markers of the board would stand in three lines (calculated; the sample has two) | 300, 480, 640 | as S1 | Major | [300](pairs/step-300.png); `reading/lesson-styles.ts:10-17,23-27` | Now |
| S4 | The step title leads: centred, 24/700 (32 at 1440), its subtitle centred, the name of the lesson plain 16/400. Here headings stand at the left, an `h1` would be 21 px, text is 14 instead of 16 px, code 11 instead of 14.4 px, and the lesson name is 600, so two titles compete | all | as S1 | Major | [640](pairs/step-640.png); `reading/lesson-styles.ts:57`, no heading rule for the step; DSH `gradient-shadow-text.css:65-93` | Now |
| S5 | Text and code share one centred column (202–1223 px). Here everything starts at 72 px, prose ends near 590 px and code at 1368 px: the right half is empty beside text. The limit of the line is right (STEP-33), the missing common column is the finding | 1440 | as S1 and S2 | Major | [1440](pairs/step-1440.png); `reading/lesson-styles.ts:52,60,73-75` | Now |
| S6 | Lessons are indented under their module (28 against 14 px). Here the chevron moves the module title to 36 px while lessons stay at 28 px, so a module looks subordinate to its lessons | all | as S2 | Major | [480](pairs/outline-480.png); `reading/lesson-styles.ts:155-177`, `reading/outline.tsx:72-86` | Now |
| S7 | Title on the first line, steps and points together on the second. Here all on one line at 640, points alone on a second line at 480, three lines at 300 | 300, 480, 640 | as S1 | Minor | [480](pairs/step-480.png); `reading/lesson-styles.ts:46-56` | Now |
| S8 | A triangle joins the current marker with the lesson below; here a short line inside the marker | all | as S1 | Minor | [640](pairs/step-640.png); `reading/lesson-styles.ts:31-37` | Now |
| S9 | «Моё обучение» has an arrow; here a chevron, while the program page has the arrow for the same way back | all | as S1 | Minor | [640](pairs/step-640.png); `reading/lesson-frame.tsx:211-217` | Now |
| S10 | The bars of the course and of each module are solid muted tracks; here thin frames of text colour, most visible at the left edge of every module | all | as S2 | Major | [640](pairs/outline-640.png); `reading/lesson-styles.ts:133-138,154` | Now |

No finding: «Отметить изученным» is Task 11 (`issues/11-mark-studied-progress.md:32`); the two icons at the foot of the outline are left out (NAV-51); titles wrap (NAV-50); the dark current lesson keeps its emphasis. The video marker (Task 10) and exercise markers (Task 21) do not occur in the sample.

## Transitions: from code, not seen running

| ID | Way or control | What happens and why | Severity | Code | Owner |
| --- | --- | --- | --- | --- | --- |
| T1 | «Следующий шаг», retry of a step, any change event of the open course | «Следующий шаг» first rereads the program. While it is pending, a line «Загрузка уроков…» is inserted between the bar and the lesson and pushes everything down by about 36 px (calculated), then disappears; then the text becomes a skeleton and returns. The program page gets the same line above its modules on every reread | Major | `library/window.ts:528-542,896-915`; `panel.tsx:180-190`; `reading/lesson-frame.tsx:219-220`; `reading/step-material.tsx:264-267` | Now |
| T2 | Views, search and paging of the library | The old rows and the pager are removed at once, without a delay for a fast answer. The count also disappears, so the search field moves up by about 30 px and back. After a click in the pager the short skeleton pulls the scroll position up, and the pressed button is gone | Major | `library/window.ts:798-811`; `library/views.tsx:109`; `library/list-state.tsx:146-151`; `panel.tsx:351-371` | Now |
| T3 | About → program, program → lesson and back | One scroll container serves all pages, and only About resets it and only the library restores it after About. The program opens at the scroll position of About; then `h2.focus()` without `preventScroll` moves the page, so the head can stay cut off. The way back from a lesson does not return to its row | Major | `panel.tsx:142-163`; `library/window.ts:592-603` | Now |
| T4 | Opening About | While loading, the skeleton stands under the tabs. With the answer the summary is inserted above it and the text appears lower. The counts and results of the row are known but used only after an error | Major | `panel.tsx:54-59`; `library/about-page.tsx:120-130` | Now |
| T5 | Every loading state | The skeleton bars use `bg-layer-2`, white on white in base Light: content is followed by an empty area with one line of text, which reads as a flash | Major | `library/list-state-styles.ts:15-17` | Now |
| T6 | Library → About → program at 1440 px | The boards keep the rail (317 px) and the content edge (407 px) on all three pages. Here the content begins at 374, 353 and 422 px, the title at 22, 41 and 17 px, and the rail text at 42, 30 and 32 px (measured): the shared frame moves with every page | Major | `library/view-styles.ts:109-110`; `library/about-styles.ts:62-65`; `reading/program-style.ts:73-81`; `panel.tsx:45-47` | Now |
| T7 | First opening of «Моё обучение» | The cards are read only after the list is ready and are inserted above it, so the list is pushed down. Visible as soon as Task 12 stores activity | Major | `library/window.ts:1018-1043`; `library/course-items.tsx:168-174` | Now, before Task 12 |
| T8 | Content grows beyond the panel | `overflow: auto` without a reserved scrollbar place: the layout can shift sideways between skeleton and content if the scrollbar takes width; not checked | Minor | `panel.tsx:19-26` | Now |
| T9 | Selecting a view | The selected label becomes 600 and wider and moves its neighbours | Minor | `library/view-styles.ts:54-59` | Now |
| T10 | Pressed look of markers, menu, pager, «Искать», «Содержание курса», «Следующий шаг» | Only `ghost` has an `:active` style in the DSH button; `primary`, `outline` and `toolbar` answer the pointer, not the press | Minor | DSH `Button.module.css:36-76`; `reading/lesson-frame.tsx:84-94` | Now, or accept DSH as it is |
| T11 | Module rows of the outline; pin over the step | A module row overrides the DSH colour that changes under the pointer and has no other response. Over the step the pin is only a picture, but looks like the button beside the step | Minor | `reading/lesson-styles.ts:155-160`; `reading/outline.tsx:77-78,150-156` | Now |
| T12 | Images in a step | The image is hidden until loaded and no place is reserved: the text below moves down | Minor | `reading/step-image.tsx:36-50` | Now |

**Focus frame after a mouse click: no finding from code.** DSH makes the frame transparent after pointer input (`focus.css:18-21`), and that selector is stronger than the panel's (`library/view-styles.ts:20-26`). The frames in the older pictures follow Enter, which the capture script presses (`tests/e2e/text-step-appearance.ts:7-9`). How the `acceptance-*-647.png` pictures with a frame around the lesson title, «К курсам» and the search field were taken is not recorded; a real click has to confirm it.

**Animations.** The client defines none and has no `prefers-reduced-motion` rule; only DSH rows and dialogs animate. Whether DSH animates a comparable change of pages or side panels was not checked.

## Not compared

- «Моё обучение» with cards and compact rows, «Прохожу», «Завершены»: boards exported, no panel picture.
- Filled progress bars, passed and completed marks, video and exercise markers: the sample has 0%.
- A real description on About, the pager, the lower part of a step with «Следующий шаг», wide code with its scrollbar: outside the pictures or the sample.
- Russian labels and their wrapping; hover, pressed and disabled looks; every running transition.
