# 06: Open a course's About page

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 05

**Issue:** #34

**Status:** claimed

**Sources:** [PRD](../../dsh-learn/prd.md) §8.1; [rules of the page](../../../docs/business-logic/library-and-navigation.md#2-страница-о-курсе): ABOUT; [library rules](../../../docs/business-logic/library-and-navigation.md#12-правила): LIB-20, LIB-43, LIB-48, LIB-54–LIB-56; [course structure](../../../docs/business-logic/course-structure.md): COURSE-35, COURSE-36; [captions of a module](../../../docs/business-logic/plan-and-modules.md#готовность-и-подпись-модуля); contract [`getCourse`](../../../docs/contracts/reading.md#getcourse); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** LIB-ABOUT

**Owns:** screens LIB-ABOUT; rules ABOUT; operations `getCourse`

**Shares:** PRD §8.1; rules COURSE

**Tickets:** about 3.

## Context

[Task 05](05-course-library.md) shows the courses, their results and an empty place for «О курсе» and for the click on the title. Nothing tells the learner yet what a course teaches, whom it is for, how much of it is ready and which threshold he agreed to. The design has the page with its loading and its error at all four widths; it has no screen for a course without a description.

## Goal

The learner opens «О курсе» from the library, reads what the course contains, sees how much is prepared and how he stands, and returns to the same list.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- Open the page by the title of a course (LIB-20) or by «О курсе», which this Task adds to every row and card of the library. Show the title, the short description, the tabs «Описание» and «Содержание», the summary «В курс входят», the description and the topics.
- Boards of `LIB-ABOUT` at 480 px: page `6355b972-e08b-8059-8008-f104ef885052`, loading `f66d7d1d-7e5f-802a-8008-f30a5755283b`, error `6355b972-e08b-8059-8008-f104ef885094`; the states at 300, 640 and 1440 px are in the [screen map](../screens.md#screen-groups). The snapshot of the 480 px page was captured without its text; take the texts from the 640 px page `6355b972-e08b-8059-8008-f1051e8c6755`. The strip «Прототип: …» at the foot of a board is [not built](../screens.md#where-the-designs-are). Titles, numbers and texts on the boards are examples: «сейчас подготовлены 4 из 6 модулей…» inside the text «Как устроено обучение» must not be copied (COURSE-36).
- Layout, density and shapes follow the board (PRD §8.1, line 264), only the palette differs. They depend on the width of the panel; resizing keeps the course, the scroll position and the focus. DSH SDK components and semantic theme roles as in Task 05.
- «Содержание», «Содержание курса» and «Подробная программа» open the program of [Task 07](07-course-program.md). They are shown only when that Task is there; a control without a target is not shown. If Task 07 came first and led the title of a course to the program, this Task takes the title over (LIB-20). This Task also shows «Продолжить», as soon as [Task 12](12-continue-where-left.md) has built its action; until then the page has no such button.
- The description is Markdown. Headings, lists, emphasis and links are shown as text of a page; raw HTML and scripts are never executed. [Task 08](08-text-step.md) builds the full display of a text step; whichever Task comes first builds the safe Markdown display and the other uses it.
- No screen exists for a course without a description, for a result beside the threshold, for passing that is out of reach so far and for a course that waits for the diagnostic. Build them from the components of the page.
- Open questions, with the recommendation that applies until the answer: caption of an unprepared module ([question 39](../../../docs/business-logic/owner-questions.md#вопрос-39), a caption beside the module, no buttons); drafts in the panel ([question 37](../../../docs/business-logic/owner-questions.md#вопрос-37), no, so ABOUT-10 does not come into effect).

## Business logic

**Actors.** The learner reads. The agent writes the description with the plan and changes it at the request of the learner in the chat. The page changes nothing and asks for no confirmation.

| Rules | What this Task does |
| --- | --- |
| ABOUT-01 | Shows title, short description, the two tabs, the summary and the description |
| ABOUT-02 | Leads all three controls to one program |
| ABOUT-03 | «К курсам» returns to the same view, query and page of the library, and to the row it came from |
| ABOUT-04, ABOUT-05 | Leaves the chat and the last open step alone |
| ABOUT-06, ABOUT-07 | Counts lessons and steps of prepared modules only and says so: «18 подготовленных уроков»; shows «Подготовлено 4 из 6 модулей» |
| ABOUT-08, ABOUT-09 | Shows the threshold as points of the maximum of the plan: «Порог зачёта: 60 / 100 баллов»; the line describes the plan, it does not check passing |
| ABOUT-10 | Would hide the line of a draft without a threshold. Drafts are not in the panel, so every shown course has one |
| ABOUT-11 | Offers no editing of the threshold; it changes through the agent |
| ABOUT-12 | Says «Не подготовлен» for a module whose preparation nobody started, never «готовится» |
| ABOUT-13 | Shows the sections «О курсе», «Чему вы научитесь», «Для кого этот курс», «Начальные требования», «Как устроено обучение» and «Темы курса»; the last comes from the plan. An empty section has no heading |
| ABOUT-14, COURSE-35 | Says «Описание пока не добавлено» for a course without a description and keeps the summary, the topics and the program |
| ABOUT-15, LIB-48, LIB-54 | Shows the points and «Формально пройден» or «Порог пока не достигнут» beside the threshold, and the progress separately; passing never turns it into 100% |
| PASS-13 | While `thresholdReachable` is `false`, shows «Прохождение пока недостижимо: в подготовленных модулях 40 баллов, порог 60» instead of «Порог пока не достигнут», with the numbers of the course |
| COURSE-101 | Says that the course cannot be read when its record is damaged or newer; for a newer one it asks to update the plugin |
| COURSE-36 | Takes every number from the calculated summary, never from the text |
| LIB-43 | A course that disappeared leads back to the library with «Курс не найден или уже удалён» or «Курс удаляется» |
| LIB-55, LIB-56 | Opens also for an installed course that waits for the diagnostic, with the explanation of LIB-56 and without «Продолжить» |
| NAV-46 | One loading indicator for one request |

Proposals in this section, not confirmed by the owner: ABOUT-05, ABOUT-10 (question 37), ABOUT-13, ABOUT-14, ABOUT-15, COURSE-35, COURSE-36, COURSE-101, LIB-43, LIB-48, LIB-54, LIB-55, LIB-56, PASS-13.

**States of the page.**

| State | Event | New state |
| --- | --- | --- |
| Library | Title or «О курсе» | Loading: title and short description of the row and the tabs stay, summary and description are a skeleton |
| Loading | Answer | Page, with sections or with «Описание пока не добавлено» |
| Loading | Error, also a lost connection | «Описание не загрузилось» with «Повторить загрузку» in place of the description; title, short description, tabs and the summary stay, with `counts` and `metrics` of the row |
| Page | Change event of this course | The same page until the new answer replaces it |
| Page | The new reading fails | The page with its former content and the error with a retry |
| Page | The course is removed | Library, with the message of LIB-43 |
| Any | «К курсам» | Library in its former view, query and page |

**Captions of the topics** by `caption`: `not-prepared` «Не подготовлен», `preparing` «Подготовка», `preparation-stopped` «Подготовка остановлена», `preparation-failed` «Ошибка подготовки», `none` no caption. A module that waits in the queue is `not-prepared`.

**Edge cases.** A late answer for a course that is no longer open is dropped. A failed load never looks like a course without a description. The page was not opened from the library, so there is no row: title and tabs come from the header of the course. A plan with no prepared module shows 0 modules, lessons and steps, and all topics. A very long title or topic wraps. Two panels may show two courses. A change of the workspace or the chat changes nothing; after a restart the page is read again.

**Different from Stepik.** No price, enrolment, reviews and authors: the course already belongs to the learner. The number of prepared modules is added, because content is prepared module by module.

## Data

Nothing is written. The records exist after [Task 54](54-safe-storage.md).

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [CourseRecord](../../../docs/contracts/entities/course.md#courserecord) | `title`, `shortDescription`, `description`, `iconFileId`, `rules` | Stored; written by the agent from stage 2 on, by the fixture before |
| [CourseDescription](../../../docs/contracts/entities/common.md#coursedescription) | `about`, `outcomes`, `audience`, `prerequisites`, `learningFlow` | Stored, Markdown; an empty string is a section that is not shown |
| [CourseView](../../../docs/contracts/entities/course.md#courseview) | the answer of the operation, with `changeNumber` | Derived from one state of the memory |
| [CourseCounts](../../../docs/contracts/entities/course.md#coursecounts) | `modules` of the plan; `preparedModules`, `preparedLessons`, `preparedSteps` of the compositions in force | Derived |
| [CourseTopic](../../../docs/contracts/entities/course.md#coursetopic) | `title`, `readiness`, `caption`, in the order of the plan | Derived. Without operations of preparation only `not-prepared` and `none` occur; in the order of work Tasks 17 and 18 come first, so all five values are shown and tested here |
| [CourseMetrics](../../../docs/contracts/entities/common.md#coursemetrics) | `score`, `maxScore`, `preparedMaxScore`, `passThreshold`, `passed`, `thresholdReachable`, `progressPercent` | Derived by the function of Task 05; only the threshold is stored |
| Row of the library | `title`, `shortDescription`, `counts`, `metrics` of [CourseListItem](../../../docs/contracts/entities/course.md#courselistitem) | Given by the library for loading and error |
| Open page and tab | — | Memory of one panel |

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `getCourse` | Panel of the owner, RPC | `courseId`: required UUID of a course in the state `active`. No other field | [CourseView](../../../docs/contracts/entities/course.md#courseview). `description: null` means no description. `awaitingDiagnostic: true` comes with `canContinue: false` | `dsh-learn/course-not-found` (missing, deleted or a draft) and `dsh-learn/course-deleting`: back to the library and read the list again. `dsh-learn/storage-unavailable`: «Описание не загрузилось» with a retry. `dsh-learn/content-unavailable` with `record-damaged` or `record-newer`: the course cannot be read, no retry helps | None: no last place, no chat. A read, safe to repeat; two panels read independently |

Full description, the source of truth: [`getCourse`](../../../docs/contracts/reading.md#getcourse).

**Not in the answer:** sources, versions of the plan, the summary of the learner, conversations and the origin of an installed package. The agent reads them with `learn_course_read:course`.

**Lists.** Topics are not paged, filtered or sorted by the learner: all modules of the plan come in its order.

**Events.** The page reads the course again on `course`, `preparation`, `progress` and `lessons-opened` of this `courseId` and on `opened` with `resumed: false`; `course-removed` closes it. Requests for the same course are joined and the last answer counts.

**Used operations.**

- `listCourses` of Task 05: the row gives the title, the short description, the icon, the counts and the metrics for loading and error; the library is read again after LIB-43.
- `watchChanges` of Task 05: the events above.
- `getCourseFile` of Task 08 will serve the icon of the course; until then the common icon is shown.

Later Tasks change values, not fields: [Task 11](11-mark-studied-progress.md) the progress, [Task 25](25-pass-threshold.md) and [Task 26](26-best-or-last.md) the counted results, [Task 17](17-prepare-module.md) and [Task 18](18-long-preparation.md) the captions, [Task 43](43-import-course.md) the waiting course.

## Dependencies

- Blocking: [See the course library in the panel](05-course-library.md) supplies the rows with the place of «О курсе», the metrics, the change stream and the memory of the list.
- Related, not blocking: [Navigate a course's program in any order](07-course-program.md) is the target of the program controls. [Build a personal plan from the learner's sources](16-plan-from-sources.md) writes real descriptions.

## Acceptance Criteria

- [ ] The title and «О курсе» of any course open its page with the sections, summary, topics and threshold of the stored course; empty sections are absent, and a course without a description shows «Описание пока не добавлено» with everything else (ABOUT-01, ABOUT-06–ABOUT-14).
- [ ] With a given `CourseView` the page shows points, result and progress apart: a passed course with unfinished material shows «Формально пройден» and its true progress, a course below the threshold «Порог пока не достигнут», and one whose prepared modules cannot reach it the line of PASS-13 (ABOUT-15, LIB-48, LIB-54). The stored values come with Tasks 11, 21, 25 and 26.
- [ ] Loading, error and missing description are distinct, the summary stays in an error, and they match the indexed boards at 300, 480 and 640 px where a board exists; each request shows one loading indicator, and a retry reads the same course (NAV-46).
- [ ] «К курсам» restores the view, query, page and focus; opening the page changes neither the chat nor the last place, and a course deleted meanwhile leads back to the library (ABOUT-03–ABOUT-05, LIB-43).
- [ ] The page is usable in base Light and Dark and in `dsh-claude-style` Light and Dark, essential borders and focus have at least 3:1 contrast, axe-core reports no violation, and a long description is reachable by scrolling.

## Testing

- Service tests on a temporary store: counts with no, some and all modules prepared; description missing, partly empty and full; draft, course being deleted, unknown course; a damaged and a newer record; a waiting course.
- Component tests through `apply(ctx)`: opening from a row and a card, given views at, above and below the threshold and out of reach, late and failed answers, a failed second reading, a page without a row, return with focus, the tabs by keyboard, Markdown with raw HTML and a script that must stay text.
- On the disposable stand with the sample course: compare `LIB-ABOUT` with the Light snapshots and the Dark tokens, change the course by the stand plugin of Task 60 while the page is open, then `pnpm run stand:browser <chrome>` and `pnpm run check`.

## Out of Scope

The program with its lessons belongs to [Navigate a course's program in any order](07-course-program.md), the change of the threshold to [Pass a course by its score threshold](25-pass-threshold.md), the change of the title and the description to [Give the agent tools to read and change courses](13-agent-course-tools.md). A price, reviews and a public page of a course are not product requirements.

## Comments

- 2026-12-26 — Claimed dsh-learn-roadmap-06: Open a course's About page, on `task-dsh-learn-roadmap-06`.
