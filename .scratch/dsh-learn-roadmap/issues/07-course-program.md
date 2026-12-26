# 07: Navigate a course's program in any order

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 05

**Issue:** #17

**Status:** claimed

**Sources:** [PRD](../../dsh-learn/prd.md) §7.2, §3; PRD §11 scenarios 4; [rules of the program](../../../docs/business-logic/library-and-navigation.md#3-программа-курса-и-переходы): NAV; [library rules](../../../docs/business-logic/library-and-navigation.md#12-правила): LIB-20, LIB-28, LIB-43, LIB-56; [readiness and caption of a module](../../../docs/business-logic/plan-and-modules.md#готовность-и-подпись-модуля); [course structure](../../../docs/business-logic/course-structure.md): COURSE-01, COURSE-15; [progress](../../../docs/business-logic/attempts-scores-progress.md): PROG-01, PROG-08, PROG-13; contract [`getProgram`](../../../docs/contracts/reading.md#getprogram); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** NAV-PROGRAM, NAV-LOAD, NAV-ERROR, NAV-RESTORE, C-11

**Owns:** PRD §7.2; scenarios 4; screens NAV-PROGRAM, NAV-LOAD, NAV-ERROR, NAV-RESTORE, C-11; rules NAV; operations `getProgram`

**Shares:** PRD §3; rules COURSE

**Tickets:** about 4.

## Context

[Task 05](05-course-library.md) lets the learner find a course, but no course opens yet. The plan of a course names all modules; only those that were prepared have lessons. PRD §7.2 makes the order advisory: what was skipped neither blocks the next lesson nor counts as done. The product has two views of the same structure: the **program page** with weights, maximum points and results, and the **outline** beside or over a step.

## Goal

The learner sees the whole program of a course and opens any lesson of any prepared module, in any order, without finishing or marking anything on the way.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- Program page (`02 syllabus`, S2), outline (Program 2.1 and 2.2), the bar of a lesson with its step markers and the header of a lesson; their loading, their errors and the outline after a successful retry. `NAV-RESTORE` shows that retry, not a restored place.
- Boards at 480 px: program `6355b972-e08b-8059-8008-f104ef8795ed`, loading `f66d7d1d-7e5f-802a-8008-f30a345d7c73`, load error `6355b972-e08b-8059-8008-f104ef87969f`, outline `6355b972-e08b-8059-8008-f104ef883fe0`, its error `6355b972-e08b-8059-8008-f104ef884d6b` and its recovery `6355b972-e08b-8059-8008-f104ef880091`; S2 at 1440 px `56dfeee2-bda7-806c-8008-f105dc774f0a`. Other widths: [screen map](../screens.md#screen-groups). The course and lesson names on them are examples. The 1440 px boards cut long titles; NAV-50 wins, titles wrap. The strip «Прототип: …» at the foot of a board is [not built](../screens.md#where-the-designs-are).
- The boards show two icons at the foot of the outline, "expand" and a gear. Nothing is behind them, so they are not built (NAV-51).
- C-11 is the reference for the tree. Build on the DSH SDK components and semantic theme roles. The label of a module uses the primary text role, because the default label of `DisclosureRow` reaches only 3.71:1. Markers and the menu are SVG icons as on the board, never text glyphs.
- Layout, density and shapes follow the board, only the palette differs. The width of the panel decides, not that of the monitor; 300, 480, 640 and 1440 px are samples, not thresholds.
- Opening a lesson shows its header, its markers and the frame of the step. The content of a text step, the button «Следующий шаг» and the choice of the next step come with [Task 08](08-text-step.md).
- **Entry.** The program opens from the library. Until [Task 06](06-course-about.md) adds «О курсе», the title of a course leads here; Task 06 then takes the title over (LIB-20) and leads here by «Содержание».
- The visibility of the outline lives in the memory of the panel here, visible by default. [Task 12](12-continue-where-left.md) stores it for the DSH profile and also the last place.
- Three states have no screen: a course without a prepared module, a stopped or failed preparation, and a course that waits for the diagnostic. Build them from the components of the page; the empty text follows the sample «Пока нет уроков» of C-05.
- Open questions, with the recommendation that applies until the answer: where the state of a preparation is shown ([question 39](../../../docs/business-logic/owner-questions.md#вопрос-39), as a caption of the module, without buttons); the two icons of the outline ([question 50](../../../docs/business-logic/owner-questions.md#вопрос-50), not shown).

## Business logic

**Actors.** The learner looks and opens. The agent prepares and changes modules in the chat; the panel only notices it. Nothing here needs a confirmation.

| Rules | What this Task does |
| --- | --- |
| NAV-01, COURSE-01, COURSE-15 | Shows course → module → lesson → step; «2» and «2.1» are places and change with the order |
| NAV-02–NAV-04, NAV-41 | Opens every lesson of every prepared module, without a condition and without a warning about what was skipped |
| NAV-05, NAV-06 | Counts nothing for skipping, opening or going on |
| NAV-07–NAV-10 | Shows an unprepared module with weight, maximum and «Не подготовлен», in the outline «Модуль не подготовлен», without lessons. A click starts nothing and leads nowhere; a note says that preparation starts in the chat |
| NAV-11, NAV-12 | Shows weight and maximum of a module; completed and all steps, points and maximum of a lesson |
| NAV-13 | Opens a lesson from the program at its first step |
| NAV-14–NAV-17, NAV-38 | Fills the upper bar with markers only, without side arrows. A marker shows the kind and the current step, a completed one a check mark; its name says «Шаг 2 из 6, видео, пройден». Any marker opens its step |
| NAV-18, NAV-19 | Shows title, completed steps and earned points in the header of the lesson; title, pin, line and scale of progress in the block of the course; side progress bars at the modules |
| NAV-20, NAV-40 | The outline lists modules and lessons, not steps, and marks the current lesson |
| NAV-25, NAV-39, NAV-43 | Shows, hides and pins the outline, and changes nothing else. Beside the step the pin and the menu change one and the same visibility; over the step NAV-44 applies |
| NAV-27, NAV-28, NAV-42 | Follows the width of the panel with the drawn layouts; resizing keeps course, step, input, focus and visibility |
| NAV-29 | Opens all modules of the outline at first; a collapsed one is not remembered |
| NAV-44 | Where the outline covers the step, it does not open by itself; the menu opens it and the choice of a lesson closes it. The preference stays |
| NAV-45 | Opens the outline by a menu icon at the left edge, without the word «Программа» but with an accessible name; «Моё обучение» stands at the right edge |
| NAV-31 | An error of the outline never hides a loaded step |
| NAV-32, NAV-33 | A newly prepared module appears without a restart; an unfinished preparation never reads as prepared |
| NAV-34, NAV-35 | A lesson that vanished before the click is reported, the program is read again and the current step stays; a new order keeps the chosen step |
| NAV-36, NAV-37 | Panels are independent; a change of the workspace or the chat keeps the step |
| NAV-46 | One loading indicator per request; collapsing and pinning have none |
| NAV-50, NAV-51 | Wraps a long title of a module or lesson; leaves the two icons at the foot of the outline out |
| NAV-47, NAV-49, LIB-56 | A course that waits for the diagnostic shows its structure; a click on a lesson shows the explanation. The end of the diagnostic opens all prepared lessons at once |
| PROG-01, PROG-08, PROG-13 | Shows calculated progress in whole percent, rounded down |

Proposals in this section, not confirmed by the owner: COURSE-15, PROG-13, LIB-56, NAV-10, NAV-23, NAV-24, NAV-29, NAV-34, NAV-35, NAV-36, NAV-38, NAV-41, NAV-43, NAV-48, NAV-51 (question 50). The other rules are approved or come from the design.

Rules of the group in other Tasks: NAV-21–NAV-24 («Следующий шаг») and NAV-30 (error of a requested step) in [Task 08](08-text-step.md); NAV-26 (stored visibility) in [Task 12](12-continue-where-left.md); NAV-48 (the server refuses closed content) in Task 08, [Task 11](11-mark-studied-progress.md) and [Task 21](21-choice-exercises.md), each for its operations. [Task 43](43-import-course.md) creates the waiting course; here a fixture sets it.

**States.**

| State | Event | New state |
| --- | --- | --- |
| Library | Course opened | Program loading: title, progress and points stay, the structure is a skeleton |
| Program loading | Answer | Program; without a prepared module all captions and the note about the chat |
| Program loading | Error | «Не удалось загрузить программу. Это не означает, что программа пуста» with a retry of the same load |
| Program | Lesson chosen | Lesson at its first step |
| Lesson | Menu or pin | Outline beside or over the step |
| Outline | The reading fails | «Не удалось загрузить уроки»; the step and its results stay. Retry reads only the outline |
| Outline with an error | Successful retry | The tree with the same current lesson; closing it returns to the same step |
| Any | Change event | The former structure until the new answer replaces it |

**Edge cases.** An answer with a smaller `changeNumber` than the shown one is late and dropped; with an equal number the last request counts, because marks, results and captions do not raise it. A lesson has no exercises: its maximum is 0 and no points are shown as missing. A module leaves the plan while its lesson is open: the panel says so and reads the program again, and the open step stays until the learner leaves it (NAV-34, STEP-23). A record of the plan or a composition that cannot be read closes the course with `dsh-learn/content-unavailable`, not a part of the program in silence. A collapsed module that holds the current lesson keeps it recognisable.

**Different from Stepik.** No dates, no gates by points of another module; unprepared modules and weights are visible; the narrow panel has a way into the outline, which Stepik lacks at 375 px. Reasons: [differences](../../../docs/business-logic/library-and-navigation.md#38-отличия-от-stepik).

## Data

Nothing is written. Courses come from a fixture until stage 2; it holds a module without content, two prepared ones and a course that waits for the diagnostic.

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [PlanVersionRecord](../../../docs/contracts/entities/course.md#planversionrecord) | modules in order, title, weight, maximum points | Stored; the version named by the course record is in force |
| [ModuleCompositionRecord](../../../docs/contracts/entities/course.md#modulecompositionrecord) | lessons and steps in order | Stored; a module with a composition in force is prepared |
| [ProgramView](../../../docs/contracts/entities/course.md#programview) | `metrics`, `modules`, `awaitingDiagnostic`, `changeNumber` | Derived from one `changeNumber` |
| [ModuleView](../../../docs/contracts/entities/course.md#moduleview) | `number`, `readiness`, `caption`, `weightPercent`, `maxPoints`, `progressPercent`, `score`, `completed`, `lessons` | Weight and maximum stored, the rest derived. Until stage 2 `caption` is `not-prepared` or `none` |
| [LessonView](../../../docs/contracts/entities/course.md#lessonview) | `number`, `completedSteps`, `totalSteps`, `score`, `maxPoints`, `steps` | Derived; `maxPoints` is the sum of its exercises |
| [StepMarker](../../../docs/contracts/entities/course.md#stepmarker) | `position`, `kind`, `exerciseType`, `completed` | `completed` derived: `false` until Tasks 11 and 21 store marks and results |
| Current step, visibility, collapsed modules | — | Memory of one panel |

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `getProgram` | Panel of the owner, RPC; one answer for the page, the outline, the markers and the header | `courseId`: required UUID of a course in the state `active`. No other field | [ProgramView](../../../docs/contracts/entities/course.md#programview). `lessons` is empty for an unprepared module; `awaitingDiagnostic: true` keeps the names | `dsh-learn/course-not-found`, `dsh-learn/course-deleting`: back to the library and read the list again (LIB-43). `dsh-learn/storage-unavailable`: error with a retry, never an empty program; an open step stays. `dsh-learn/content-unavailable` with `record-damaged` or `record-newer`: the course cannot be read | None. A read, safe to repeat |

Full description, the source of truth: [`getProgram`](../../../docs/contracts/reading.md#getprogram).

**Lists.** No filter, search, sort or pages: modules come in the order of the plan, lessons and steps in the order of the composition in force. An empty `lessons` means "not prepared", never an error.

**Not in the answer:** kinds of practice, sources, hidden tests and the reason why a preparation stopped; the agent names the reason in the chat.

**Events.** The program is read again on `course`, `preparation`, `progress` and `lessons-opened` of this course and on `opened` with `resumed: false`; `course-removed` closes the course. The open step does not change by it.

**Used operations.** `watchChanges` and `listCourses` of Task 05. Later Tasks fill values, not fields: Task 11 the completed steps and the progress, [Task 21](21-choice-exercises.md) the results of exercises, [Task 17](17-prepare-module.md) and [Task 18](18-long-preparation.md) the captions.

## Dependencies

- Blocking: [See the course library in the panel](05-course-library.md) supplies the chosen course, the metrics, the change stream and the panel frame.
- Related, not blocking: [Open a course's About page](06-course-about.md) is the usual way here once it exists. [Read a text step](08-text-step.md) fills the frame of the step.

## Acceptance Criteria

- [ ] Scenario 4: with nothing done in the first module, any lesson of a later prepared module opens at its first step; the skipped lessons stay incomplete, and no operation but reading was called (NAV-02–NAV-06, NAV-13).
- [ ] An unprepared module shows its weight, maximum and caption, has no lessons and starts nothing when it is chosen; a module that becomes prepared appears without a restart (NAV-07–NAV-10, NAV-32, NAV-33).
- [ ] Bar, header, outline and program follow NAV-11–NAV-20, NAV-39, NAV-40 and NAV-45: markers without side arrows, side progress bars, completed steps and points, the menu icon at the left without «Программа», «Моё обучение» at the right; a long title wraps (NAV-50). Completed markers, partly filled bars and points are proved with a given `ProgramView`.
- [ ] Loading, program error, outline error and recovery match the indexed boards at 300, 480, 640 and 1440 px; an outline error leaves the step in place, each request has one loading indicator, and on a narrow panel the outline does not open by itself (NAV-27, NAV-28, NAV-31, NAV-44, NAV-46).
- [ ] In base Light and Dark and in `dsh-claude-style` Light and Dark the tree works by keyboard, markers and menu have their accessible names, text and essential borders, scales and focus have the required contrast (at least 4.5:1 and 3:1), and axe-core reports no violation.

## Testing

- Service tests: a plan with and without compositions, an unfinished preparation, a lesson without exercises, a moved step, a waiting course, a draft, a course being deleted, a damaged and a newer record.
- Component tests through `apply(ctx)`: late answers with a smaller and an equal `changeNumber`, a failed outline over a loaded step, a removed lesson, resizing with an open outline, pin and menu together, names of the markers.
- On the disposable stand: the sample course with one unprepared and two prepared modules, opened out of order; change it by the stand plugin of Task 60 while the outline is open. Compare with the Light snapshots and the Dark tokens, then `pnpm run stand:browser <chrome>` and `pnpm run check`.

## Out of Scope

The content of steps belongs to [Read a text step](08-text-step.md) and [Watch a video step and read formulas](10-media-step.md), the last place and the stored visibility to [Continue where the learner left off](12-continue-where-left.md), the start of a preparation to [Prepare a module when the learner starts it](17-prepare-module.md). Search inside a course and an editor of its structure are not product requirements.

## Comments

- 2026-12-26 — Claimed in `dsh-learn-roadmap-07` on `task-dsh-learn-roadmap-07`, from `f01a1e4c5de6e2c054e90de53cb630ff1571d2a5` (`origin/main`).
