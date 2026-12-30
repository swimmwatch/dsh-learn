# 11: Mark theory as studied and see progress

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 08, 64, 71, 80, 81, 82, 89

**Issue:** #19

**Status:** resolved

**Sources:** [PRD](../../dsh-learn/prd.md) §9.2, §9.5; PRD §11 scenarios 5, 14; [the mark](../../../docs/business-logic/attempts-scores-progress.md#отметка-изучено): STUDY; [progress](../../../docs/business-logic/attempts-scores-progress.md#прогресс): PROG, with [worked examples](../../../docs/business-logic/attempts-scores-progress.md#расчёты); [course structure](../../../docs/business-logic/course-structure.md): COURSE-28, COURSE-79, COURSE-83, COURSE-99; [lesson steps](../../../docs/business-logic/lesson-steps.md): STEP-06, STEP-22, STEP-31; contracts [`markStudied`](../../../docs/contracts/reading.md#markstudied), [repeat and unknown outcome](../../../docs/contracts/conventions.md#повтор-и-неизвестный-исход); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** STUDIED, REQ-STATUS, C-13

**Owns:** PRD §9.2, §9.5; scenarios 5, 14; screens STUDIED, REQ-STATUS, C-13; rules STUDY, PROG; operations `markStudied`

**Shares:** rules COURSE, STEP

**Tickets:** about 4.

## Context

[Task 08](08-text-step.md) shows a text step, [Task 07](07-course-program.md) the program and the lesson header, [Task 05](05-course-library.md) the library. All of them already have places for completion and progress, but nothing completes a step yet, so every course stands at 0%. PRD §9.2 and §9.5 separate progress from points: theory is completed by an explicit action of the learner, never by opening a step or by playing a video.

## Goal

The learner marks a theory step as studied, the mark survives a restart, and the step, lesson, module and course show their exact progress while the points stay the same.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform). A running save, its unknown outcome and the result live in the memory of [one window](../../../docs/contracts/conventions.md#панель-копии-вкладки-и-окно), not in a copy of the tab: a change of the chat interrupts nothing.
- The action «Отметить изученным» under the material of a theory step, on one line with «Следующий шаг» (STEP-06); where both do not fit, as at 300 px, the mark takes the full width and stands above it. It has the states saving, saved and failed (`STUDIED`). Anchors at 640 px: saving `f0c9a63a-0f71-80d0-8008-f3375d41d033`, saved `f0c9a63a-0f71-80d0-8008-f33852957f42`, failed `6355b972-e08b-8059-8008-f1051e895b72`.
- Texts of the states. Saved: «Отметка сохранена» under the buttons until the learner leaves the step; a studied step that is opened later has only the disabled «Изучено». The boards at 300 and 480 px add «Текущий материал изучен» and «Баллы и лучший результат сохранены»; these two lines are not built. Failed: «Не удалось сохранить отметку» and «Шаг пока не отмечен изученным. Материал остаётся доступен; подтверждённые результаты курса не изменились. Можно вернуться к чтению и повторить отметку.» «К материалу» closes this message, moves the focus to the heading of the material and sends nothing (when the message ends and what the button does are proposals).
- The mark is made for the step kinds `text` and `video` alike. This Task delivers it on the text step and builds the control so that [Task 10](10-media-step.md) places it on the video step. No board shows it there: it follows the text step, and the missing drawing blocks nothing.
- Reuse [Task 89's server calculation](89-confirmed-progress-core.md) for all operations here. This Task supplies confirmed marks and connects the current reads to it. The panel, the agent and the library never calculate progress on their own.
- The shared overlay «Не удалось получить ответ» of `REQ-STATUS` for an action whose outcome is unknown: keep the title, layout, «Проверить статус», Escape and focus. For an unverified mark the localized body is «Пока не удалось подтвердить, сохранена ли отметка. Проверьте статус этой же операции без повторной отправки.» ([Decided by Dot](#decided-by-dot)). The boards are 268 and 440 px wide; anchor at 640 px `bb65c48f-7d07-8089-8008-f32f9f2711b8`. Its user passes the check to run; [Task 21](21-choice-exercises.md) and [Task 32](32-run-submit-code.md) reuse it. A failed read never opens it: it shows its own error with a retry.
- From sheet C-13 the scale of progress and the lines of progress and points, integrated into the corrected library, About/program and lesson/outline surfaces. Reuse their track, action placement and reserved loading geometry; a progress refresh does not move the learner or change the separately shown points. The percentage always comes from the server: the card «изучено 8 из 20 шагов · 40%» divides steps by steps, which is right for a module only, because the progress of a course is weighted (PROG-05). The cards of attempts, results, the threshold and preparation belong to Tasks 18 and 21–29. The card «Диагностика завершена · 0 баллов» and the form that changes the limit are built by nobody: both belong to the chat ([PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа), [scenario 13](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части)).
- Numbers on the boards are samples. The saved board still says «Шаги: 2/6»; the product shows 3/6 after the mark ([contradictions](../../../docs/business-logic/attempts-scores-progress.md#противоречия-источников)).
- Composition, hierarchy, details, states and density follow the indexed board at the panel width. Use the DSH theme's font family, colours, radii, borders and shadows; localized wording, real data and parts expressly left for a later Task may differ as set out in [design acceptance](../../../docs/agents/design-acceptance.md#what-has-to-match). Resizing keeps the step, the focus and a running save.
- No open question blocks this Task.

## Business logic

**Actors.** The learner alone marks a step, in the panel. The server stores the mark and calculates progress. The agent reads both and has no tool that sets a mark (AGENT-17). The press is the decision: nothing is confirmed.

| Rules | What this Task does |
| --- | --- |
| STUDY-01, STUDY-02, PROG-03 | Only the explicit action completes a text or a video step. Opening, scrolling, watching to the end and «Следующий шаг» complete nothing |
| STUDY-03, PROG-11 | The mark changes progress and never points; theory and video are worth 0 points. Progress and points are shown apart |
| STUDY-04 | The step looks studied only after the server confirmed the write. There is no optimistic mark |
| STUDY-05, NAV-46 | While saving, the button says «Сохраняем…» and holds the only indicator; «Следующий шаг» is disabled |
| STUDY-06 | After an error the step stays unmarked, no other result changes, and the button can be pressed again |
| STUDY-07 | Marking a studied step again changes nothing and returns the first mark with its version and time |
| STUDY-08, STUDY-11 | After saving, the button says «Изучено» and is disabled. A mark cannot be removed, in the panel or by the agent |
| STUDY-09 | An exercise cannot be marked; its success condition completes it |
| STUDY-10, COURSE-28, COURSE-99 | When the agent changes the meaning of the theory and the learner confirms it, the mark is kept (owner, 2026-12-24): the step stays completed, progress and the completion of the lesson, module and course do not fall, no second mark is asked for |
| STUDY-13, COURSE-79 | A correction of the presentation keeps the mark |
| STUDY-12, COURSE-83, STEP-31 | The mark stores the version the learner saw and keeps it. A new mark is accepted only for the version in force; otherwise nothing is stored and the panel shows the new content. A newer correction of the presentation does not matter |
| STEP-22 | A mark made in one panel appears in another after it reads the stored data |
| PROG-01, PROG-02 | Progress of a module is its completed steps divided by all its steps. Every step weighs the same; lesson averages and points play no part |
| PROG-04 | A step with an exercise is completed by meeting its shown condition, also with a maximum of 0. Partial points alone complete nothing. The input is "successful or not"; here a fixture sets it, [Task 21](21-choice-exercises.md) supplies it |
| PROG-05, PROG-07 | Progress of the course is the sum of weight times progress over all modules of the plan. A module that is not prepared gives 0 and keeps its weight |
| PROG-08 | A lesson and a module are completed when all their steps are |
| PROG-12, PROG-16 | The lesson header counts completed and all steps of the lesson. This share enters neither the module nor the course |
| PROG-13, PROG-17 | Calculates exactly in integers and rounds down once, at the end. 100% appears only when every step is completed |
| PROG-14 | Derives progress from marks, attempts and rules at every read. A stored summary, if there is one, can always be rebuilt and is never the source |
| LIB-29 | Builds the overlay of an unknown outcome and uses it for the mark. The panel first checks once by itself; the overlay opens only if that fails too |

Proposals in this section, not confirmed by the owner: COURSE-101, COURSE-103, COURSE-99, COURSE-31, COURSE-79, COURSE-83, AGENT-17, STUDY-07, STUDY-13, STUDY-12, PROG-06, PROG-13, PROG-14, PROG-16, PROG-17, STEP-31, STEP-22, LIB-29, NAV-34. The other rules are approved or come from the design.

Rules of the groups in other Tasks: PROG-06 (weights are whole percents from 1 and make 100) is checked by [Task 16](16-plan-from-sources.md), here a fixture obeys it; PROG-09 and PROG-10 (a failed attempt removes completion under the last result and not under the best) by [Task 26](26-best-or-last.md); PROG-15 (a change of steps or weights is shown and confirmed first) by [Task 19](19-plan-changes.md).

**States of the mark in the panel.**

| State | Event | New state |
| --- | --- | --- |
| Not studied | «Отметить изученным» | Saving |
| Saving | The answer has the mark | Studied; the header, the marker and the course progress take the values of the answer |
| Saving | `dsh-learn/write-failed` | Not studied, with the error of the board; the button works again |
| Saving | `dsh-learn/step-version-outdated` | Not studied; the panel reads the step and shows the new version |
| Saving | Outcome unknown: lost connection, restart of DSH, a cancelled call, `dsh-learn/storage-unavailable` | Unconfirmed: the panel reads the step once by itself, and the button keeps its indicator |
| Unconfirmed | The read shows a mark | Studied; the overlay closes, if it is open |
| Unconfirmed | The read shows no mark | Not studied, can be repeated; the overlay closes, if it is open |
| Unconfirmed | The read fails too | Unconfirmed; the overlay opens, and «Проверить статус» reads again |
| Unconfirmed | Escape | The overlay closes, the focus returns to «Отметить изученным». A new press sends the mark again: the repeat is safe |
| Studied | A new version, a correction, a second press in another panel | Studied, the mark unchanged |

In "Unconfirmed" the step is never shown as studied, and the panel does not say that saving failed. Closing the overlay clears nothing: any later read of the step tells the truth.

**Edge cases.**

- The learner changes the chat during a save: the other copy of the tab shows «Сохраняем…» for the same step, no second request is sent, and the answer or the overlay appears in the copy that is visible.
- A hidden panel gets `progress`: it marks its data as outdated and reads them once when it is shown.
- Two panels, that is two windows, mark one step: one mark is stored, the second gets the first with its time.
- The version changed after the mark was stored but before its answer arrived: the repeat returns the stored mark instead of the refusal, because the repeat is checked before the version.
- The step was removed from the course: `dsh-learn/entity-not-found`. An earlier mark stays stored but counts nowhere (COURSE-31); the panel reads the program again and says so (NAV-34).
- The stored mark cannot be read: the step looks not studied and can be marked again; the server first moves the old value to `set_aside_records` (COURSE-101). In a course changed by a newer plugin the mark is refused with `dsh-learn/content-unavailable`, reason `record-newer` (COURSE-103).
- The answer arrives after the learner moved to another step: it updates the header and the markers, and does not reopen the old step.
- Weights 84, 8 and 8 with every step completed show 100%. In binary fractions the sum is 0.9999999999999999 and would show 99%.
- Two of six steps are 33%, not 34%. One step left of 400 is 99%, never 100%.

**Different from Stepik.** Stepik turns a viewed step green, its exact condition is not published; here only the explicit mark counts (PRD line 360). Stepik does not publish the formula of its percentage; here it is fixed (PRD §9.5). As in Stepik, completed work cannot be reset (STUDY-11).

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [StudiedMarkRecord](../../../docs/contracts/entities/course.md#studiedmarkrecord), table `studied_marks`, key `courseId/stepId` | `stepVersion`, `studiedAt` | Stored and never changed. One record per step, written once |
| [StudiedView](../../../docs/contracts/entities/course.md#studiedview) | `stepVersion`, `studiedAt` | The stored mark for display; `null` without one and always `null` at an exercise |
| [StepView](../../../docs/contracts/entities/course.md#stepview) | `studied`, `completed` | `completed` is derived: for theory and video there is a mark for any version of the step |
| [StepMarker](../../../docs/contracts/entities/course.md#stepmarker) | `completed` | Derived |
| [LessonView](../../../docs/contracts/entities/course.md#lessonview) | `completedSteps`, `totalSteps`, `completed` | Derived. `score` and `maxPoints` come from the exercises and do not change here |
| [ModuleView](../../../docs/contracts/entities/course.md#moduleview) | `progressPercent`, `completed` | Derived |
| [CourseMetrics](../../../docs/contracts/entities/common.md#coursemetrics) | `progressPercent` | Derived. The other fields stay as they were |
| [StudiedResult](../../../docs/contracts/entities/course.md#studiedresult) | `studied`, `lesson`, `metrics` | The answer of the operation |

The single write of `studied_marks` makes the mark take effect ([order of writing](../../../docs/contracts/entities/persistence.md#обучение)); after a failure the state before it holds. The mark survives a restart, a deleted conversation, a new version of the step and its move to another lesson, and goes only with the course. The change number of the course does not grow; an open proposal is not closed by a mark, but its consequences are calculated again before it is applied (COURSE-50).

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `markStudied` | Panel of the owner, RPC. No agent tool | All required. `courseId`: an active course. `stepId`: a step of kind `text` or `video` in the composition in force. `stepVersion`: integer from 1, the version shown | [StudiedResult](../../../docs/contracts/entities/course.md#studiedresult). On a repeat `studied` holds the first version and time, `lesson` and `metrics` those of today | `dsh-learn/course-not-found`, `dsh-learn/course-deleting`: back to the library. `dsh-learn/diagnostic-required`: explanation LIB-56. `dsh-learn/entity-not-found`: the step is not in force; read the program again. `dsh-learn/module-not-prepared`: explanation NAV-10. `dsh-learn/step-version-outdated` with `currentVersion`: read the step and show it. `dsh-learn/wrong-step-kind`: an exercise, a defect of the client. `dsh-learn/write-failed`: not marked, may be repeated | One record of `studied_marks`, then the event `progress`. The step is the key of the repeat: a repeat returns the first mark, writes nothing and sends no event |

Full description, the source of truth: [`markStudied`](../../../docs/contracts/reading.md#markstudied).

**Order of checks.** Access, form, course, then the step, then the repeat, then the waiting diagnostic, then the version ([input checks](../../../docs/contracts/conventions.md#проверка-входа)). The step stands before the repeat only in this operation, because the answer needs its lesson. Marks go through the queue of the course.

**Events.** After the confirmed write the server sends `progress` with `courseId` and `stepId`. Every panel then reads what it shows: `getProgram` with the lesson header, `getCourse`, `listCourses`, and `getStep` if this step is open. The panel that marked takes its values from the answer.

**Used and extended operations.**

- `getStep` (Task 08): this Task fills `studied` and `completed` of theory. It is also the read that settles an unknown outcome.
- `getProgram` (Task 07): this Task fills the completion of markers, lessons and modules, and the progress.
- `listCourses` (Task 05), and `getCourse` if Task 06 is there: both take `metrics.progressPercent` from the one function that this Task extends. Tasks [21](21-choice-exercises.md), [25](25-pass-threshold.md) and [26](26-best-or-last.md) add points, passing and the counted result to the same function.
- `watchChanges` (Task 05): this Task is the first to send `progress`.

## Dependencies

- Blocking: [Accept milestone 1: open and read a course](64-accept-reading.md). The owner tries the milestone before; his remarks may change this Task.
- Blocking: [Refactor the project after milestone 1](71-refactor-milestone-1.md). Start milestone 2 on the refactored reading build, as the owner confirmed.
- Blocking: [Read a text step](08-text-step.md) supplies the step with its version, the place under the material and the reading that settles an unknown outcome.
- Blocking: the corrected [library](80-polish-course-library.md), [About and program](81-polish-about-program.md) and [lesson and outline](82-polish-text-lesson-outline.md) each supply places where this Task shows progress or the mark. Their common frame and fixture come from [Task 79](79-stabilize-panel-loading.md).
- Blocking: [Reuse confirmed progress calculations in the reading model](89-confirmed-progress-core.md) supplies the callable, already used by `getProgram`. The mark write, generation, other read wiring, window state and UI remain here.
- Inherited: [Navigate a course's program in any order](07-course-program.md) supplies the program, the markers and the lesson header; [See the course library in the panel](05-course-library.md) the metrics function and the stream; [Write a course and recover after a failure](60-write-and-recover.md) the queue of a course, [Store courses safely](54-safe-storage.md) the way a table is added. This Task adds the table `studied_marks`.
- Related, not blocking: [Watch a video step and read formulas](10-media-step.md) shows the mark on the video step and proves it there. [Continue where the learner left off](12-continue-where-left.md) builds on the stored completion.

## Acceptance Criteria

- [ ] A mark on a text step survives a reload and a restart of DSH, raises the progress of the lesson, module and course and changes no point. Opening, scrolling and «Следующий шаг» complete nothing, and a mark cannot be removed (scenario 5; STUDY-01–STUDY-04, STUDY-07–STUDY-11).
- [ ] Three of six completed steps give 50% whatever the lengths of the lessons and the points; modules with weights 20, 50 and 30 at 5 of 5, 3 of 6 and not prepared give 45%; weights 84, 8 and 8 with everything completed give 100% (scenario 14; PROG-01–PROG-08, PROG-13, PROG-16, PROG-17).
- [ ] After a confirmed change of the meaning of a studied step, and after a correction of its presentation, the step stays studied and no percentage falls. A press on an outdated version stores nothing and shows the new content (STUDY-10, STUDY-12, STUDY-13).
- [ ] A lost answer ends in one mark and one truth: the panel reads the step by itself; if that fails, the overlay «Не удалось получить ответ» opens and «Проверить статус» reads again. Until a read confirms the mark, the step is not shown as studied. A failed write shows the error state and can be repeated (STUDY-06, LIB-29).
- [ ] Saving and saved match the boards at 300, 480 and 640 px, the failed state its board at 640 px, the overlay its boards of 268 and 440 px; at other widths the failed state follows the layout of the saved one. All have one loading indicator, keyboard use and visible focus. In base Light and Dark and in `dsh-claude-style` Light and Dark, meaningful states, scales, inputs and focus reach at least 3:1 contrast by tone. Buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill (STUDY-05, NAV-46; [design acceptance](../../../docs/agents/design-acceptance.md#what-has-to-match)).

## Testing

- Use [Task 89's calculation evidence](89-confirmed-progress-core.md#testing) for the numerical cases. Here verify that the confirmed write and all consuming reads use that calculation with the right facts; do not duplicate the calculation table tests.
- Service tests on a temporary store: every refusal and the order of checks; a repeat after a new version; a removed step with an old mark; two marks at once; a failed write; reopening the store; a profile written before this Task opens with the new table empty and its courses unchanged. The service accepts a step of kind `video` that a test passes to it behind the store, and refuses an exercise the same way; the stored video step is proved by Task 10.
- Component tests through `apply(ctx)` with fake Client services: each transition of the table, a late answer, a first read that succeeds and never opens the overlay, focus into and out of it, Escape, a second panel after `progress`; a second copy of the tab in one window during a save, with exactly one request; `progress` while hidden, with one reading when shown.
- On the disposable stand, extend the shared Russian fixture only with the new mark states. Mark a step, restart DSH, cut the connection during a save; compare `STUDIED` and `REQ-STATUS` with the live boards. Observe the corrected library, About/program and lesson/outline rereads without jumps, showing progress apart from points. Run `pnpm run check`.

## Out of Scope

Attempts belong to [Limit and count attempts](24-attempts-limits.md), passing to [Pass a course by its score threshold](25-pass-threshold.md), the best and the last result to [Count the best or the last result and continue](26-best-or-last.md). The change of a step and the display of its consequences belong to [Change the plan and adapt the course](19-plan-changes.md). Playing a video belongs to [Task 10](10-media-step.md).

## Preparation

### Facts from the project

- [PRD §9.2](../../dsh-learn/prd.md#92-теория-и-практика-по-ориентиру-stepik), [§9.5](../../dsh-learn/prd.md#95-формула-прогресса) and
  [scenarios 5/14](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части):
  a learner explicitly completes text or video, without points; a successful exercise can count even
  at zero points, but partial points alone cannot. A lesson displays counts; all module steps weigh
  equally, a course sums the exact weighted module shares, and an unprepared module contributes zero
  without redistributing weight. Formal course passing is a separate points threshold. The
  [worked examples](../../../docs/business-logic/attempts-scores-progress.md#L241-L306) give 3/6
  in the module as 50%, the course as 45% for weights 20/50/30 in the example, and 100% for complete
  modules weighing 84/8/8. At confirmation the sample lesson moves from 2/6 to 3/6 steps, while points
  remain 4/6.
- [STUDY](../../../docs/business-logic/attempts-scores-progress.md#L33-L65),
  [COURSE](../../../docs/business-logic/course-structure.md#L359-L387),
  [STEP-06](../../../docs/business-logic/lesson-steps.md#L22-L29),
  [STEP-31](../../../docs/business-logic/lesson-steps.md#L53-L65),
  [STEP-22](../../../docs/business-logic/lesson-steps.md#L89-L98): no auto-mark on viewing, scrolling,
  watching or Next; no optimistic or removable mark. The first mark keeps the seen version and time.
  A presentation correction does not change it. A new mark for an outdated content version is
  refused and the current step is read. An existing mark survives confirmed meaning changes; a
  removed step does not count, but its mark remains in history.
- [RPC contract](../../../docs/contracts/reading.md#L815-L851),
  [input order](../../../docs/contracts/conventions.md#L99-L117) and
  [entity](../../../docs/contracts/entities/course.md#L315-L333): panel-only `markStudied`, no separate
  confirmation or agent tool. After access, form and course, find the current step before checking a
  repeat; check the repeat before diagnostic/version. The first writer in the course queue wins.
  The reply has the first mark and current lesson/metrics. An acknowledged new `studied_marks` record
  decides the outcome without changing the course change number or the points. Publish `progress`
  with `courseId` and `stepId` after confirmation and the queue; don't publish on repeats.
  [Persistence](../../../docs/contracts/entities/persistence.md#L81-L108) explicitly allows a damaged
  mark to be set again: the raw record stays until the learner acts, is preserved in `set_aside_records`
  before replacement, and the agent can see the unreadable entry. A record from a newer plugin
  version makes the course read-only, not repairable through this path. See the
  [storage design §8.1](../../dsh-learn/technical-design.md#81-принято-sqlite-для-состояния-файлы-курса-на-диске) and [§8.2](../../dsh-learn/technical-design.md#82-источники-истины-и-восстановление)
  and [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#L7-L19).
- [Window contract](../../../docs/contracts/conventions.md#L553-L588),
  [operation repeats](../../../docs/contracts/conventions.md#L378-L393) and
  [LIB-29](../../../docs/business-logic/library-and-navigation.md#L95-L101): a known write failure is
  not an unknown outcome. Re-read `getStep` once automatically, without submitting again; show the
  status dialog only if that check fails too. Its action reads again; Escape only closes the dialog
  and restores focus. A fresh explicit mark attempt is idempotent. One window owns the in-flight
  action across tab copies; a hidden window invalidates and reads once on show. Another panel reads
  `getProgram`, `getCourse`, `listCourses`, and `getStep` as applicable. A late reply cannot navigate
  back or replace a newer read. The [existing client](../../../packages/learn/src/client/watch-changes.ts#L105-L143)
  already decodes scoped `progress`; the [window owner](../../../packages/learn/src/client/library/window.ts#L213-L301)
  owns the visible state, not the individual React tab copies.
- [DSL-89](89-confirmed-progress-core.md#L101-L124) provides
  [`calculateModuleProgress` and `calculateProgramProgress`](../../../packages/learn/src/host/reading/model/program-progress.ts#L31-L78),
  already called by [`getProgram`'s projection](../../../packages/learn/src/host/reading/service/program.ts#L119-L148).
  The [snapshot](../../../packages/learn/src/host/reading/storage/program-snapshot.ts#L22-L26)
  still emits incomplete marks and the [library projection](../../../packages/learn/src/host/library/storage/course-list.ts#L215-L225)
  still supplies zero progress. The test obligation here is the write and its inputs to each
  existing consumer, not a second calculator or duplicated arithmetic/vendor tests.
- The [design index](../screens.md#L20-L35) identifies 11 `STUDIED` and four `REQ-STATUS` boards;
  [C-13](../screens.md#L49-L68) is a component sheet. The ten available 2295 captures plus the
  C-13 sheet were opened by exact ID. `STUDIED`: at 300 the mark spans the row above Next; at
  480/640 the buttons share the row. Pending shows one in-button indicator and disabled Next;
  saved shows disabled «Изучено» and inline «Отметка сохранена»; the 640 write-failure board keeps
  the two actions and follows them with an error title, detail and «К материалу». `REQ-STATUS`
  at 268/440 is a single panel with an error icon, title, body and «Проверить статус».
  [Acceptance](../../../docs/agents/design-acceptance.md#L7-L19) keeps composition, focus, density,
  and theme roles; meaningful 3:1 contrast wins over a sample colour. Use a solid muted track
  and accent fill, not a text-coloured outline. The prototype strip and two extra narrow saved
  captions are not product elements for this Task.
- **Earlier export attempt.** The shared editor first connected; live C-13 export
  timed out, `REQ-STATUS` export reported a suspended tab, and reconnect exited 1: the browser
  profile is not signed in. The single export retry then reported no connected instance. The
  browser was stopped. The Viewer was assigned as a fallback after that route failed; the
  existing Worker batch method had not been checked in that pass. This was not evidence that
  the Worker could not export the boards.
- **2026-12-29 UTC, approved original receipts.** Verified DSL-79 `png-artifacts.tsv` SHA-256
  `4ebe3673dfd5a57157a23831a121033f3d68b93644bb896ec5b5487519ba6811`. Compared the SHA-256,
  bytes and PNG dimensions for the three exact 640 px source boards (`png-artifacts.tsv:23,25,29`)
  and all eight DSL-80 `after` Library originals (`exports.tsv:3–17`, every `after` row;
  `geometry.tsv:2–9` matches each width/view/page ID and reports zero invariant errors). All eleven
  were opened: Courses has separate labels over a solid track and My Learning has textual metrics
  in the existing rows/cards; in both views the pager precedes its list. About distinguishes course
  structure/preparation and the threshold. Program separates course progress, module plan weight and
  lesson counts/points. The ready text step has the mark and Next below the material, with separate
  step and point counts in the header. These are inherited surface references, not substitutions
  for saving/saved/failed or `REQ-STATUS`. No archive was copied or reprocessed.
- **Retained reference set.** The shared DSL-79/80/81/82 manifests have no exact matches for the
  five desktop IDs. Reused the [2295 captures](../screens.md#L5-L13) for the other seven STUDIED
  and three REQ-STATUS states without re-export; their observed widths and digests were already
  matched. The retained original of C-13 also exists at rev 2351 (`verified.jsonl:24` in the
  earlier DSL-80 evidence). It was opened at 1200×2887; SHA-256
  `9e302796a402b5764d6aadbfd69d4e976b5259566335e7eacb9ea48ad16fe05b`. Its empty, partial and
  full tracks and separate point rows are visible. It was not exported again.
- **Desktop original receipt, 2026-12-29 19:09 UTC.** After the Viewer handoff confirmed zero
  requests and zero files, used the existing DSL-80 `run.py`/`browser.js` over the authenticated
  Penpot editor. The normal same-origin `export-shapes` POSTs (HTTP 200) took two sequential batches
  of 4 and 1, with separate 2-second status polling. Both reached `ended`; revision 2351 and its
  modification metadata stayed unchanged. Runner exit 0. Verified all five IDs, ZIP membership,
  PNG structure/CRC, dimensions and SHA-256, with byte-for-byte readback from the original archives.
  Both original ZIPs, the export log and full manifest were retained outside the worktree. Only
  the five byte-identical PNGs and a safe manifest were copied to
  `.local/task-runs/dsh-learn-roadmap-11/design/`. The `desktop-originals.tsv` SHA-256 is
  `34bb978612782ff23674e9b91cf2c3e55d5b7c7e68cd1372dd2e0a5d2ed91e76`.
  No new profile, auth readout, design edit, or duplicate export; the owned editor was stopped
  and confirmed inactive.
- **Desktop visual readback.** Opened all five. Both 1440 saving boards show the same action row
  below the material, with one spinner and disabled Next; the left outline is present only on
  the shown variants. Both saved boards retain the row and show «Изучено», enabled Next and
  «Отметка сохранена». Their sample header still says 2/6 and 4/6 points: the documented 3/6
  correction applies, not a change to the original. The desktop-context overlay PNG has the
  icon, body and «Проверить статус», but its title is not visible in that raster; the cause
  is unverified. Keep «Не удалось получить ответ» as required by the Task and shown on the
  268/440 reference images for narrower contexts. Do not copy the missing title or the old
  outcome claim, and do not re-export to change this evidence. All 16 references have now
  been opened across the retained and new sets; no design is missing or owner question pending.

| State / width | Exact board ID | Opened visual evidence |
| --- | --- | --- |
| STUDIED [saving 1440, outline shown](../../design-preparation-2026-11-17/handoff-state-index.json#L45957-L45963) | `78092807-2bb1-80e8-8008-f348a4d9b147` | Rev 2351, 1440×2081 |
| STUDIED [saving 1440, outline hidden](../../design-preparation-2026-11-17/handoff-state-index.json#L50537-L50543) | `78092807-2bb1-80e8-8008-f348adec9ccc` | Rev 2351, 1440×2081 |
| STUDIED [saved 1440, outline shown](../../design-preparation-2026-11-17/handoff-state-index.json#L88288-L88294) | `78092807-2bb1-80e8-8008-f3491be22561` | Rev 2351, 1440×1965 |
| STUDIED [saved 1440, outline hidden](../../design-preparation-2026-11-17/handoff-state-index.json#L88579-L88585) | `78092807-2bb1-80e8-8008-f34926394805` | Rev 2351, 1440×1966 |
| REQ-STATUS [440 at 1440](../../design-preparation-2026-11-17/handoff-state-index.json#L88257-L88263) | `bb65c48f-7d07-8089-8008-f31816d8b112` | Rev 2351, 440×219; title not visible |
| STUDIED [saving 300](../../design-preparation-2026-11-17/handoff-state-index.json#L898-L904) | `bb65c48f-7d07-8089-8008-f3231163418b` | 2295 opened |
| STUDIED [saved 300](../../design-preparation-2026-11-17/handoff-state-index.json#L15805-L15811) | `bb65c48f-7d07-8089-8008-f324890d216d` | 2295 opened |
| STUDIED [saving 480](../../design-preparation-2026-11-17/handoff-state-index.json#L16787-L16793) | `bb65c48f-7d07-8089-8008-f32c51229812` | 2295 opened |
| STUDIED [saved 480](../../design-preparation-2026-11-17/handoff-state-index.json#L23958-L23964) | `bb65c48f-7d07-8089-8008-f32c6f9309db` | 2295 opened |
| STUDIED [saving 640](../../design-preparation-2026-11-17/handoff-state-index.json#L24940-L24946) | `f0c9a63a-0f71-80d0-8008-f3375d41d033` | 2295 opened |
| STUDIED [saved 640](../../design-preparation-2026-11-17/handoff-state-index.json#L43885-L43891) | `f0c9a63a-0f71-80d0-8008-f33852957f42` | 2295 opened |
| STUDIED [failed 640](../../design-preparation-2026-11-17/handoff-state-index.json#L27780-L27786) | `6355b972-e08b-8059-8008-f1051e895b72` | 2295 opened |
| REQ-STATUS [268 at 300](../../design-preparation-2026-11-17/handoff-state-index.json#L15774-L15780) | `bb65c48f-7d07-8089-8008-f31d98d4454f` | 2295 opened |
| REQ-STATUS [440 at 480](../../design-preparation-2026-11-17/handoff-state-index.json#L23927-L23933) | `bb65c48f-7d07-8089-8008-f32c355de100` | 2295 opened |
| REQ-STATUS [440 at 640](../../design-preparation-2026-11-17/handoff-state-index.json#L43854-L43860) | `bb65c48f-7d07-8089-8008-f32f9f2711b8` | 2295 opened |
| [C-13, 1200 px sheet](../screens.md#L63-L66) | `e24280e9-9035-8039-8008-eaad05c12691` | Retained rev 2351, 1200×2887 |

- [DESIGN](../../../DESIGN.md#L296-L302) provides Button states; the
  [Overlay, Navigation and Progress entries](../../../DESIGN.md#L335-L350) and the
  [colour delta](../../design-remaining-2084/coding-agent-checkpoint-2246/DESIGN.md#L20-L32)
  supply semantic roles, not ready-made public components. In the installed `dsh-client-ui-primitives`
  0.3.0-rc.4 public `lib/types/client/index.d.ts:7–55` and `README.md:34–69`, `Button`,
  `StateDot`, `Modal`, `DisclosureRow`, `Tag` and `Pill` exist. There is no exported C-13
  `MaterialProgress`/solid track, mark action row plus success/error feedback, or exact `REQ-STATUS`
  error body and recheck workflow. Compose those once in Learn on the existing UI owners, using
  native button, focus and modal primitives where suitable. Do not add a confirmation dialog,
  second spinner, parallel theme or new library. This is installed-package evidence, not live UI.
- Later board parts: video mark placement DSL-10; C-13 module readiness/preparation/retry DSL-18;
  exercise criterion, answer/results and zero-point feedback DSL-21–23, DSL-27–29 and DSL-58;
  attempt history/cap DSL-24; threshold/formal pass DSL-25; best/last result and retained history
  DSL-26. DSL-21/32 reuse the status overlay. The diagnostic card and the change-limit controls
  and form are **not** panel work, per [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа) and [scenario 13](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части),
  and [recorded precedence](../../../docs/business-logic/attempts-scores-progress.md#L447-L458).
  [DSL-15](15-start-diagnostic.md#L11-L34) is chat-only with `Designs: none`; no Penpot work, points,
  extra consent for the configured provider, or duplication of DSL-47's correction here.
- Ownership for Dot coordination: DSL-11 owns reading/Host persistence and mark calls, the
  existing read projections, window-owned mark/recheck state, and semantic marks and progress
  values on the 80–82 surfaces. [DSL-84](84-native-panel-motion.md#L29-L35) owns native row/tab/menu
  and disclosure effects; [DSL-85](85-panel-transitions.md#L29-L35) owns shared transitions and
  visual progress motion only. This is not a request to change either branch. No shared refactor:
  reserve precise file regions at tickets and coordinate any collision with Dot, then integrate
  fresh main and keep merges serialized. The [parallel plan](../../../docs/agents/milestone-2-parallel-plan.md#L30-L44)
  also reserves generation ordinal selection until preceding writes merge.

### Decided by Dot

- Adopt the reversible recommendations for first-write idempotency, version/revision distinction,
  cross-panel refresh, exact rounding and separate lesson counts, and the LIB-29/NAV-34 recovery
  in this Task. They preserve confirmed facts and the contract; the rule sources retain their
  proposal status. Use COURSE-99's semantics for a confirmed agent proposal, like any confirmed
  meaning change. Keep scope boundaries for weight validation (DSL-16), changed-plan consequences
  (DSL-19), and attempt policy/scoring (DSL-21 onward).
- Preserve the mark-specific damaged-record exception without silent deletion or treating a newer
  record as replaceable. Keep the known failure feedback after the actions; «К материалу» dismisses
  it and moves focus to the material heading without a request. Retain the single-action indicator,
  existing geometry and keyboard context rather than adding new panel infrastructure.
- Decided by Dot, open to the owner: keep the REQ-STATUS title, layout and action; use neutral text for
  an unverified mark: «Пока не удалось подтвердить, сохранена ли отметка. Проверьте статус этой же
  операции без повторной отправки.» The board's «Данные и подтверждённый результат сохранены» may
  be read as confirming this write before the readback; see [STUDY-04 and recovery](../../../docs/business-logic/attempts-scores-progress.md#L42-L62).
  The recommendation was accepted on 2026-12-29 UTC for this Task. No original board change, new
  approval gate or change to the check action. Known differences (2/6, chat-only examples, video placement) follow
  the existing project decisions rather than reopening them.
- Add the product term to the glossary and extend the existing storage ADR, not a second ADR.
  Use the existing service, storage lifecycle and `apply(ctx)` seams; target the ticket behavior
  and run the full check once per corrected group, as the workflow requires. No product code,
  spec, or tickets added during this step.

### Owner answers

- 2026-12-24 UTC date — Changing the meaning of theory at the learner's request preserves the
  existing mark and completion; [COURSE-28](../../../docs/business-logic/course-structure.md#L369-L373).
- 2026-12-29 16:28:30 UTC — Approved the four independent starts; only DSL-11 is claimed here.
  Temporary role override recorded below. No owner decision is pending. The 2026-12-29 continuation
  accepts the neutral REQ-STATUS wording as the reversible decision above and directs read-only use
  of retained originals.
- 2026-12-29 19:03:58 UTC — Use the existing Worker batch export rather than a new environment.
  The Viewer was confirmed stopped at 19:06:33 UTC with no export started. Only five unseen
  originals were authorized for the Worker run. No further owner answer is needed for preparation.

## Comments

- 2026-12-29 — Claim on `task-dsh-learn-roadmap-11` from `origin/main` at
  `2c30c40121aba3d483f36b43e3cb2fb568db666f`. Owner decision at 19:28:30 MSK
  (16:28:30 UTC): «Да, запускай все четыре». All seven blockers resolved;
  `pnpm install --frozen-lockfile` exited 0 in the Task worktree.
- 2026-12-29 — **Disposable stand reservation: `43180` for DSL-11.** No TCP
  listener or reservation by another active Task at preflight. Stand not started.
- 2026-12-29 — Owner's temporary provider override until GAT1765 is usable.
  The configured pairs remain `dt-gateway` / `openai-codex` for the same model
  and effort. The effective route is `openai-codex` for every role in this Task:
  ordinary and implementer `gpt-6.2-sol` (`high`), complex and reviewer
  `gpt-6.2-sol` (`xhigh`), researcher `gpt-6.1-terra` (`medium`), and simple
  `gpt-6-luna` (`low`). Ordinary effort readback confirmed; no other role
  launched at Claim. Workflow defaults unchanged.
- 2026-12-29 — Preparation: ordinary `openai-codex/gpt-6.2-sol` (`high`) readback confirmed at Claim;
  complex `openai-codex/gpt-6.2-sol` (`xhigh`) requested for this step, separate effort readback not
  reported at the first preparation pass. Two researcher calls on `openai-codex/gpt-6.1-terra`
  (`medium`), effort requested, both returned evidence. No reviewer, simple or implementer call.
- 2026-12-29 — Continuation reports `openai-codex/gpt-6.2-sol` (`xhigh`) selected for complex work,
  same other role routes. Read-only inspection verified 11 inherited originals. Five desktop
  references were outstanding at this point; no new model calls, code, spec or tickets.
- 2026-12-29 — Preparation complete: five of five exact new desktop originals at rev 2351 verified
  and opened; the remaining references were reused. The known desktop title omission in the PNG
  does not override the agreed title and neutral body. No spec, tickets or implementation started.
- 2026-12-29 — [Specification](../../dsh-learn-roadmap-11/spec.md) from verified preparation
  `c4abadea0ec1c1864376f8453024c269b70a0972`: scenarios 5/14, STUDIED, REQ-STATUS and C-13
  mapped to product behavior and existing test seams. Kept the neutral check copy, first-mark
  semantics, DSL-89 calculation, and the adjacent Task boundaries. Complex
  `openai-codex/gpt-6.2-sol` (`xhigh`) selection confirmed; researcher calls requested: 0.
  No new approval, tickets, implementation, export or stand run at this step.
  Documentation checks: Markdown lint and whitespace passed; the link/trace readback checked
  39 local links, 26 ordered stories, two scenarios, three design groups and five test groups.
  Product and aggregate checks were not run for this documentation change.
- 2026-12-29 — The [specification](../../dsh-learn-roadmap-11/spec.md) at
  `ccc92435257876842b0e08481e4f7810d69c1d60` was read in full and automatically approved.
  [Ticket cut](../../dsh-learn-roadmap-11/map.md): six tickets, three parallel groups of two;
  fresh planning main `7699b12a209544f784355051b5116100418f1542`, no code changes on the shared
  inspected surfaces. Complex `openai-codex/gpt-6.2-sol` (`xhigh`) selection confirmed; two
  read-only researcher calls requested on `openai-codex/gpt-6.1-terra` (`medium`), both returned.
  The plan is for Dot's exact readback; no approval of the cut or permission to implement is
  inferred. No code, design export, screenshots, stand or aggregate was run during ticketing.
  Documentation readback: moved integration-only references out of `Blocked by`; the corrected
  check found three disjoint two-ticket groups, 16 exact board IDs, 102 local links and at most
  five criteria per ticket. Markdown lint and whitespace passed.
- 2026-12-29 — Freshness guard stopped the first pre-commit attempt at main
  `ef766324556b6718b5d2270994fd380f1a80a8a4` (PR #186, DSL-84 merged). Rechecked production
  owners, generation and workflow unchanged; pinned the new reading-harness stand binding and
  native-control witness as read-only for DSL-11. No blocker or group change, no sibling edits.
- 2026-12-29 UTC — Group 1 aggregate attempt on `65544b0d7c12cc9fa171fe565179a607c8f36a96`
  exited 1: 19 Host cases shared a stale table-list expectation, and one roadmap check rejected
  line-only citations to the PRD/technical design. Type/coverage, lint, formatting and build
  passed; offline stand tests did not start. Updated only the independent Host fixture, this
  Task's links and records. The targeted two-file rerun passed (23 tests, exit 0). The first
  full receipt remains intact in `.local/task-runs/dsh-learn-roadmap-11/group-1/`.
- 2026-12-29 UTC — [Group 1 receipt](../../dsh-learn-roadmap-11/map.md#group-1-receipt): 01 and 02
  resolved, 2/6 overall. Generation 11 was appended after fresh main confirmed generation 10;
  the mark stays immutable, and a damaged original is preserved before any replacement.
  Existing progress consumers passed with unchanged points and course version; no Client
  production edit. Both review axes closed all findings. After fixing the inventory/citation
  failures and the three missed coverage branches, the corrected locked aggregate on
  `130661f7d60e5fc71ac637350ef4f046ec2b8de6` passed, exit 0 (3158 application and 146 offline
  stand tests, 100% branch coverage). No disposable stand start or model call. Group 2 waits
  for a separate instruction.
- 2026-12-29 UTC — [Group 2 receipt](../../dsh-learn-roadmap-11/map.md#group-2-receipt):
  03 and 04 resolved, 4/6 overall. Current-step and confirmed program/library/agent projection
  only, public declarations without a write route, generation 11 unchanged. Standards and
  Spec closed all blocking findings. Host activation passed on `1aa96f0312e7a9be54cc7f93c85967c86be7b9a7`;
  stop exited 1 with home ownership unverified and port 43180 free. Leave the disposable state
  unchanged until ownership is verified before reuse. The corrected locked check on
  `0cb13215cb2906cfbee5aac870ba6141f3c1a9d6` passed, exit 0 (3165 app tests, 3 skipped,
  100% branches, 146 offline stand tests); the earlier coverage failure is retained.
  No Group 3, model, UI or board action.
- 2026-12-29 UTC — [Group 3 integration checkpoint](../../dsh-learn-roadmap-11/map.md#group-3-integration-checkpoint):
  05 and 06 implemented and integrated native-first; ticket checks do not prove the group gate.
  The Host entry changes, so pre-review activation is required. The existing disposable state
  is preserved after the Group 2 ownership refusal; no permissible stand start was attempted.
  Dot coordinates verification before activation. 05/06 are not resolved (4/6), and no group
  aggregate, final review or product check has started.
- 2026-12-29 UTC — [Group 3 receipt](../../dsh-learn-roadmap-11/map.md#group-3-receipt):
  05 and 06 resolved, 6/6 implementation tickets. Activation passed on the exact combined
  code at the already reserved port 43180 in the owned vacant 06 slot. Normal stop left
  ownership unverified and the port free; both disposable states remain untouched. Group
  Standards and Spec accepted the corrections. The locked full check on `74385395` after
  merging current main `a0bac0ad` passed: 3239 app tests, 3 skipped, 150 offline stand tests,
  100% branch coverage. No installed product check or pull request. Whole-Task review follows.
- 2026-12-30 UTC — [Whole-Task review and verification](../../dsh-learn-roadmap-11/map.md#whole-task-review-and-verification):
  final Standards A–C and Spec rechecks accepted; no open blocker, 6/6 tickets. Corrected
  candidate `6fa115dca204f5a07a6183952d7f6f1414b953da` on main `a8ad88a2` passed the locked
  full check (3255 app tests, 3 skipped, 100% branches, 150 offline stand tests). Both held
  stand roots remain untouched with cleanup unverified, port 43180 free. T5, PR, and merge
  are not run; Dot routes the next step separately.
- 2026-12-30 UTC — [T5 product and design check](../../dsh-learn-roadmap-11/map.md#t5-product-and-design-check--not-accepted):
  actual packed no-model build made one confirmed mark; lost-ACK native readback, repeat
  reads, delayed-step isolation and unchanged points were observed. Base library axe passed
  after native skin selection. The step's scoped `heading-order`, the stopped Next-focus
  audit and missing visual/theme cells prevent product/design acceptance. Guarded stop
  did not verify home ownership; 43180 was free, all states and exact evidence kept, no
  restart/replay or reset. No PR or merge; implementation remains 6/6, Task remains claimed.
- 2026-12-30 UTC — [T5 offline correction](../../dsh-learn-roadmap-11/map.md#t5-offline-correction--live-gate-still-open):
  the studied-refusal heading skipped a level after the native fixture's material heading.
  Mounted red reproduced `heading-order`; the scoped `h2` fix `634d9dcc` passed both targeted
  cases and fresh focused review. The live Next focus cause is not proved and neither the
  product nor its guard was changed for it. Three narrow status cards and C-13 full are the
  missing visual comparisons. No live rerun, retained home operation, PR or merge. T5 stays
  open pending verified ownership and the targeted live recheck.
- 2026-12-30 UTC — [Post-fix offline and archive receipt](../../dsh-learn-roadmap-11/map.md#t5-post-fix-offline-and-archive-receipt):
  one locked exact `check` and the retained-file package check passed on `a728b1cf` against
  `a8ad88a2` (3255 application tests, 3 skipped, 100% branches, 150 offline stand tests).
  The checked archive SHA-256 is `85f586413ebbae800c1dbdf98759fd12d8231e8513309420bf2399bba6bcaf1c`.
  No eligible disposable port, so no targeted live recheck, stand operation, PR or merge.
  All retained homes and earlier evidence remain in place; T5 and the Task stay open.
- 2026-12-30 UTC — [T5 targeted live follow-up](../../dsh-learn-roadmap-11/map.md#t5-targeted-live-follow-up):
  all four missing Base Light visual comparisons accepted independently; Next reaches keyboard
  focus at 300/480/640/1440, with a successful 1440-only recheck of the false witness. The same
  checked package used one fresh owned 43180 slot with the approved DSL-15 lifecycle; normal
  stop and status verified positive retirement. Old homes untouched, no reset, native replay,
  product delta, PR, or merge. Lifecycle and runner stayed local for this check.
- 2026-12-30 UTC — Opened [PR #193](https://github.com/swimmwatch/dsh-learn/pull/193) against
  `a8ad88a2e70790e7d2902bc9e8fa632fbe321597`. Dot confirmed the owner-required T5 scope is
  complete after reading the published evidence at `18717c8d`; six tickets are resolved.
  The checked build `a728b1cf` is unchanged. The locked check and retained package both passed;
  the two-axis reviews and the scoped heading correction recheck are accepted. See the
  [PR evidence record](../../dsh-learn-roadmap-11/map.md#pull-request-gate) for exact evidence
  and limitations. No merge or lasting-stand update: required hosted CI and owner approval remain
  merge gates.
