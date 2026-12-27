# 07: Navigate a course's program in any order

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 05

**Issue:** #17

**Status:** resolved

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

## Preparation

### Facts from the project

- **Product and vocabulary.** [PRD §3](../../dsh-learn/prd.md#3-основные-сущности-и-пользовательские-состояния), [§7.2](../../dsh-learn/prd.md#72-навигация) and [§11, scenario 4](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) distinguish the plan, prepared content, progress and points. A lesson in a later prepared module opens on its first step even if nothing earlier is complete; selecting or skipping marks nothing. The [navigation rules](../../../docs/business-logic/library-and-navigation.md#L238-L269) and [glossary](../../../GLOSSARY.md#language) distinguish the program page (structure and results) from the outline (modules and lessons, current location). [COURSE-01 and COURSE-15](../../../docs/business-logic/course-structure.md#L328-L349) distinguish structure and ordinal labels from identity.
- **Access and entry.** [LIB-20, LIB-56](../../../docs/business-logic/library-and-navigation.md#L50-L62) describe the eventual About entry and a chat-only explanation for diagnostic waiting; this Task's interim title entry is scoped above. [DIAG-34 and DIAG-46](../../../docs/business-logic/onboarding-and-diagnostic.md#диагностика-вне-нового-курса) settle the apparent conflict with [PRD §4.3](../../dsh-learn/prd.md#43-обязательная-стартовая-диагностика): completion, not the result, opens all prepared lessons of an installed course; the program remains visible. [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа) excludes panel chat, automatic chat changes and diagnostic actions. Only program metadata is returned here; step-content access controls belong to the content and write operations named above.
- **Read model.** [`getProgram`](../../../docs/contracts/reading.md#L386-L425) has only `courseId`, is owner-panel RPC, read-only and unpaged. Use [the ordered plan](../../../docs/contracts/entities/course.md#L355-L385), [published compositions](../../../docs/contracts/entities/course.md#L482-L535) and the canonical [view shapes](../../../docs/contracts/entities/course.md#L715-L779). Weight and maximum are properties of the plan; readiness comes from a published composition, not a job caption or partially prepared lesson ([readiness rules](../../../docs/business-logic/plan-and-modules.md#L296-L312)). [PROG-01/08/13](../../../docs/business-logic/attempts-scores-progress.md#L241-L263) distinguish completed steps from scores; [CourseMetrics](../../../docs/contracts/entities/common.md#L1150-L1163) keeps points, maxima, threshold and progress separate. A lesson without exercises has zero maximum. Do not copy illustrative numbers from a board.
- **Existing owners.** [Host composition](../../../packages/learn/src/host/index.ts#L42-L107) supplies plan and composition readers, native readiness and the post-publication change owner. [The list snapshot](../../../packages/learn/src/host/library/storage/course-list.ts#L54-L84) resolves only published pointers and classifies unreadable records. Contrary to the older Task 05 preparation note, the [current domain](../../../packages/learn/src/host/storage/native-domain.ts#L22-L37) already has `diagnostics` and the [library model](../../../packages/learn/src/host/library/model.ts#L47-L68) already interprets completion. Reuse those authorities without new tables, file reads for lesson bodies, writes or a second diagnostic rule. The [current content record](../../../packages/learn/src/host/reading/storage/step-content-record.ts#L24-L35) supports text with no exercise; distinguish the native sample from typed views for richer markers, score and partial progress. [Task 13](13-agent-course-tools.md#dependencies) shares `ModuleView`: the second merge uses the first one's projection, without sharing the panel transport with agent tools.
- **One stream per window.** [The Client entry](../../../packages/learn/src/client/index.ts#L21-L45) mounts one contribution, one `LibraryWindow` and one `watchChanges`. [The existing stream adapter](../../../packages/learn/src/client/watch-changes.ts#L10-L21) currently maps only library topics and [drops topic/course detail](../../../packages/learn/src/client/watch-changes.ts#L82-L86) except removal. Extend the existing path for selected-course `course`, `preparation`, `progress`, `lessons-opened` and removal; do not start a parallel stream or poll. [The stream contract](../../../docs/contracts/reading.md#L19-L45) rereads visible data on `opened/resumed: false`; preserve the selected step on refresh, reject smaller `changeNumber` and use the latest request for equal numbers. `changeNumber` is not the stream cursor. [Technical Design §4.1](../../dsh-learn/technical-design.md#41-принято-resthttp-и-rpc-по-назначению), [§8.2](../../dsh-learn/technical-design.md#82-источники-истины-и-восстановление) and [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#публикация-и-восстановление) explain why the RPC reads authoritative state instead of persisting an extra view.
- **Visual evidence.** Opened all 29 available snapshots across NAV-PROGRAM (10), NAV-LOAD (3/4), NAV-ERROR (10) and NAV-RESTORE (6), and sheets C-11 (`e24280e9-9035-8039-8008-eaad0591e88d`), C-05 and C-13. [Index and capture paths](../screens.md#L5-L30), [sheet mapping](../screens.md#L43-L60), [current package](../../design-remaining-2084/coding-agent-current/README.md#что-читать), [DESIGN navigation/progress](../../../DESIGN.md#L335-L350), [theme roles](../../../DESIGN.md#L198-L237) and the [color delta](../../design-remaining-2084/coding-agent-checkpoint-2246/DESIGN.md#цвет-и-темы) are the references. The 300/480/640 views show the overlay outline; the additional 1440 outline-error reference `56dfeee2-bda7-806c-8008-f105dc772764` shows the error beside an unaffected step and gives the header and marker geometry. `NAV-RESTORE` restores the tree after retry, not a last place. C-11 illustrates more than this Task delivers: no breadcrumbs or step rows in the outline. The Light reference set includes dark-colored outline surfaces; it is not a full Dark-runtime reference. Use host primitives, semantic roles, primary module text and SVG markers; check actual keyboard, contrast and focus later, not from PNGs.
- **Evidence boundaries.** [Existing tests and seam owners](../../../docs/ARCHITECTURE.md#L109-L123) use typed outcomes, native Host composition, the built Client via `apply(ctx)` and window behavior. [Ordinary Playwright](../../../tests/e2e/stand.spec.ts#L278-L353) already covers chat switches and a published fixture change; [Task 60](60-write-and-recover.md#comments) records one unprepared and two prepared modules. Use our read/projection, UI and native adapter paths later, not vendor-proof experiments. Reserve the first free unreserved port only at first disposable start per [Task run commands](../../../docs/agents/task-runs.md#disposable-stand). No model, stand or CI run in Preparation.

### Decided by Dot

- **Read-only scope wins over the cross-task operation map.** The operation index and end-state navigation table mention writing last place and preferences; those belong to 12, and step-content loading and Next belong to 08. This Task's first-step and marker selection is in-memory navigation only; no `getStep`, saved position, preferences, marks, preparation or other mutation. Use the title until 06 owns About, then let its «Содержание» lead here. [Operation index](../../../docs/contracts/operations.md#L539-L550); [navigation table](../../../docs/business-logic/library-and-navigation.md#L345-L353).
- **Errors and identity.** Accept LIB-43/NAV-34/35 and COURSE-15: missing/deleting course returns to refreshed library, while a vanished lesson reports and refreshes the tree without discarding the current step. Reorder by stable IDs and recompute labels. The original [`getProgram` error table](../../../docs/contracts/reading.md#getprogram) conflated backend unavailability with unreadable plan or composition. Follow the [common error rule](../../../docs/contracts/reading.md#L7-L15), [record preservation](../../../docs/contracts/entities/persistence.md#L80-L99) and this Task's explicit contract: reserve `storage-unavailable` for unavailable storage (retry); an authoritative damaged/newer plan or composition fails the program as `content-unavailable` with its typed reason, never partial or empty and never repaired by reading. An outline refresh failure leaves the open step available. The specification step aligns that table with this distinction.
- **Navigation proposals.** Accept NAV-29/36/38/41/43 and PROG-13: initially expand modules, keep state per browser window, do not warn about skipped lessons, show the completion check while retaining the step kind in its accessible name, and round progress down at display. Menu and pin share the beside-step visibility preference; the narrow overlay opens only on request, closes on lesson choice and does not change that preference. Resize does not change the selected IDs, existing input, focus or preference. These choices preserve the accepted behavior and avoid new persisted state.
- **Decided by Dot, open to the owner — missing states and prototype differences.** Use the existing page and C-05 «Пока нет уроков» reference when none are prepared, retain every module with its weight and maximum and explain chat-only preparation (NAV-10). Reuse the normal layout and LIB-56 explanation for diagnostic waiting: clicking a lesson explains the wait without navigating or posting, and `lessons-opened` makes prepared lessons available without restart. Take [question 39](../../../docs/business-logic/owner-questions.md#вопрос-39)'s caption-only recommendation (ready/ordinary unprepared now; later preparation states from 17/18, no controls). Take [question 50](../../../docs/business-logic/owner-questions.md#вопрос-50)'s recommendation to omit the inert gear and expand icons; long titles wrap per the later NAV-50 decision. Keeping the placeholders as controls, adding an alternate diagnostic flow or treating C-13 example actions as product controls would contradict the interaction scope.
- **Decided by Dot, open to the owner — missing wide export.** `Loading / syllabus / 1440` (`bb65c48f-7d07-8089-8008-f30e2987e6ec`) is indexed but not captured. Use wide S2 geometry and the 640 loading board's single structural skeleton, keeping the known course summary. Use the wide navigation-only error as the side-by-side reference, with the indexed 640 successful outline for the tree after retry. No separate 1440 recovery board is indexed; verify behavior at 1440 without claiming pixel parity for a missing capture. Do not add a layout mode or a second loader to compensate.

### Owner answers

- No new owner answer required. The existing owner decisions on diagnostic completion, the container-based layout, the lesson bar and title wrapping are cited above. The visual recommendations are reversible and remain open to the owner before merge.

## Comments

- 2026-12-26 — Claimed in `dsh-learn-roadmap-07` on `task-dsh-learn-roadmap-07`, from `f01a1e4c5de6e2c054e90de53cb630ff1571d2a5` (`origin/main`).
- 2026-12-26 — Preparation recorded. Await the next workflow step; no specification, tickets, implementation or stand work started.
- 2026-12-26 — [Specification](../../dsh-learn-roadmap-07/spec.md) recorded with the approved test seams and the corrected `getProgram` error table. Await approval before planning tickets.
- 2026-12-26 — [Ticket map](../../dsh-learn-roadmap-07/map.md#groups-and-blocking-edges) published after specification approval: four tickets in three groups. Await approval of the plan before starting implementation.
- 2026-12-26 — Reserved disposable port `43180` at the first Group 1 Host activation. It was free and not reserved by another active Task; retain it for this run. No model or sample fixture.
- 2026-12-26 — [Group 1](../../dsh-learn-roadmap-07/map.md#group-1-outcome) complete: ticket 01 resolved, native read and local gates passed, and both reviewers closed their findings on the targeted recheck. Disposable Host activation and stop passed. The Task stays claimed; Group 2 awaits instruction.
- 2026-12-26 — [Group 2](../../dsh-learn-roadmap-07/map.md#group-2-outcome) complete: ticket 02 resolved, mounted program route and first-step selection passed local gates, and both reviews closed their major findings. Mounting did not change; no additional stand activation. The Task stays claimed; Group 3 awaits instruction.
- 2026-12-27 (UTC) — [Group 3](../../dsh-learn-roadmap-07/map.md#group-3-outcome) complete: 03 and 04 resolved, integrated local checks passed, and no major or critical finding remains in the group. The Task stays claimed; the full review still precedes product verification.
- 2026-12-27 (UTC) — [Whole-Task review](../../dsh-learn-roadmap-07/map.md#whole-task-review-outcome) complete; both reviewers closed all new findings in their targeted recheck. All four tickets are resolved. Local gates passed after the final corrections; the Task stays claimed and awaits the separate product check.
- 2026-12-27 (UTC) — [Product check](../../dsh-learn-roadmap-07/map.md#product-check-outcome): ordinary scenario and ready-state appearance passed on `488cf5c5a6f303672f75189998d954197c92b643` after fixing selected-lesson contrast and wide summary alignment. The outcome records earlier attempts, actual widths/themes and the loading/error/recovery visual limitation. Local checks, stop and reset passed. The Task stays claimed; no PR, main merge or lasting-stand update.
- 2026-12-27 (UTC) — Resolve through [PR #128](https://github.com/swimmwatch/dsh-learn/pull/128), closing #17. Base `6365b061cf2405fe5e12eff8f23e17cc078c0082` was already integrated; no new main code affected the product-tested tree. The [whole-Task review](../../dsh-learn-roadmap-07/map.md#whole-task-review-outcome) closed all new findings, with no critical or major findings remaining. [Product and local evidence](../../dsh-learn-roadmap-07/map.md#product-check-outcome): ordinary Playwright passed on `488cf5c5a6f303672f75189998d954197c92b643` with zero axe/page errors; 1,456 tests passed, three unrelated skips, 2,841/2,841 branches and 47 offline stand checks passed. Loading/error/recovery geometry was not deterministically exercised in the browser; the earlier capture fault is retained in the outcome. The owned stand was stopped and reset. Exact local merge gates are required on the resolved head; GitHub CI remains off. macOS and Windows: not run. Lasting-stand update is a separate step.
