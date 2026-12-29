# 11: Mark theory as studied and see progress

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 08, 64, 71, 80, 81, 82, 89

**Issue:** #19

**Status:** claimed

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
- The shared overlay «Не удалось получить ответ» of `REQ-STATUS` for an action whose outcome is unknown: the title, the text «Данные и подтверждённый результат сохранены. Продолжите проверку этой же операции — без повторной отправки.», the button «Проверить статус», closing by Escape, focus. The boards are 268 and 440 px wide; anchor at 640 px `bb65c48f-7d07-8089-8008-f32f9f2711b8`. Its user passes the check to run; [Task 21](21-choice-exercises.md) and [Task 32](32-run-submit-code.md) reuse it. A failed read never opens it: it shows its own error with a retry.
- From sheet C-13 the scale of progress and the lines of progress and points, integrated into the corrected library, About/program and lesson/outline surfaces. Reuse their track, action placement and reserved loading geometry; a progress refresh does not move the learner or change the separately shown points. The percentage always comes from the server: the card «изучено 8 из 20 шагов · 40%» divides steps by steps, which is right for a module only, because the progress of a course is weighted (PROG-05). The cards of attempts, results, the threshold and preparation belong to Tasks 18 and 21–29. The card «Диагностика завершена · 0 баллов» and the form that changes the limit are built by nobody: both belong to the chat (PRD lines 89 and 248).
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
