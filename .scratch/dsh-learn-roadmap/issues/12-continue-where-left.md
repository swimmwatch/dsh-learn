# 12: Continue where the learner left off

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 07, 11

**Issue:** #20

**Status:** claimed

**Sources:** [PRD](../../dsh-learn/prd.md) §8.3, §8.4, §8.1; PRD §11 scenarios 10; [continuing](../../../docs/business-logic/library-and-navigation.md#4-продолжение-с-последнего-места): POS, with LIB-21, NAV-25, NAV-26, NAV-43, NAV-44; [exercises](../../../docs/business-logic/exercises.md): EX-14, EX-27, EX-40, EX-41; [conversations of a course](../../../docs/business-logic/teacher-help.md#беседы-курса): TEACH-40, TEACH-50, TEACH-52; contracts [place and preferences](../../../docs/contracts/reading.md#панель-место-и-настройки), [`saveDraft`](../../../docs/contracts/exercises.md#savedraft), [simultaneous changes](../../../docs/contracts/conventions.md#одновременные-изменения); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** none of its own: no board shows a restored place ([library and navigation, contradictions](../../../docs/business-logic/library-and-navigation.md#6-противоречия-источников)).

**Owns:** PRD §8.3; scenarios 10; rules POS; operations `getResumeTarget`, `saveLastPlace`, `getPanelPreferences`, `savePanelPreferences`, `saveDraft`

**Shares:** PRD §8.1, §8.4; rules EX, TEACH

**Tickets:** about 4.

## Context

The panel shows courses, steps and progress, but forgets where the learner was when the page closes. PRD §8.1 and §8.3 keep the place, the draft and the progress in the DSH profile, apart from the workspace, the chat and the open page. The teacher's history is a DSH conversation: DSH keeps it, the plugin only links it.

## Goal

The learner presses «Продолжить» or opens the panel again and stands at the last opened step, with the unfinished answer, the progress and the visibility of the program as they were, whatever happened to the workspace, the chat or DSH in between.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform). Uses `visible`: the draft is saved at once when the tab or the page is hidden.
- **One window, one panel.** Course, step, view and, for each step and version, the input, its `revision` and the queue of its saving live in the memory of [one window](../../../docs/contracts/conventions.md#панель-копии-вкладки-и-окно); all copies of the tab show them (LIB-57). The stored place and preferences are read only after the page was loaded. DSH Learn does not open its tab itself (LIB-58).
- «Продолжить» in the corrected rows and cards of the library, under the condition from Task 05. The same action serves «О курсе»: Task 06 supplies the action place and [Task 81](81-polish-about-program.md) its corrected composition. The stored place and the action are built here, not in the correction Tasks.
- Opening the panel in a new window or after a reload: read the preferences, then the target of the last course, then the step. The place is stored after the step is shown.
- The cards of «Моё обучение» with the current lesson, and their order by the last study. Use the reserved area from [Task 80](80-polish-course-library.md): reading the activity cards does not push the list or pager down.
- One preference of the visible program for all courses. [Task 07](07-course-program.md) built the button, the pin and the outline; this Task makes their state last.
- Saving of drafts for every answer editor: the server operation and one shared part of the panel that saves while the learner types, sends one save per step at a time, shows a failure and settles a conflict. The editors come with Tasks [21](21-choice-exercises.md), [22](22-numeric-matching.md), [23](23-other-task-types.md), [27](27-agent-graded-text.md), [28](28-file-answers.md), [29](29-revisions-best.md), [32](32-run-submit-code.md), [36](36-web-data-exercises.md), [51](51-sql-exercises.md), [52](52-html-css-exercises.md) and [58](58-formulas-random-values.md); here a test exercise of the kind `text`, one line of input, proves it. This Task adds the strict form of an exercise step of this one kind to `step_contents`, of its answer to the new table `drafts` and of its key to the new table `exercise_checks`, raises `v` of `step_contents` with a translation that changes nothing and `generation` of the store, and lets `getStep` return it. Only tests and the plugin of the stand write such a step; the panel shows it as one input line without «Отправить», and Task 23 opens the kind for the agent and replaces this line. The check of an answer is chosen by its `kind` in one place, which knows only `text` here; each exercise Task adds the check of its own kind.
- No board shows a restored place: the learner sees the ordinary step. The `NAV-RESTORE` boards belong to Task 07. The explanation of a removed step, the unread draft and the conflict of two drafts have no board either; they use the common message parts of the panel. The failed save has its text on sheet C-12: «Не удалось сохранить черновик».
- Loading and errors of the step are those of its kind (Tasks 07 and 08). «Продолжить» shows one loading indicator from the press to the step, although it makes two reads (NAV-46).
- Layout follows the width of the panel. Resizing keeps the course, the step, the input, the focus and the preference (NAV-28).
- Open questions, with the recommendation that applies until the answer: what happens to the draft of an exercise that got a new version ([question 38](../../../docs/business-logic/owner-questions.md#вопрос-38); it is shown apart with «Скопировать» and never filled in).

## Business logic

**Actors.** The learner opens, types and returns. The panel stores the place, the preferences and the draft by itself. The agent can read the place and has no tool that changes a draft (AGENT-17). Nothing here needs a confirmation.

| Rules | What this Task does |
| --- | --- |
| POS-01, POS-05, POS-09 | Stores the last opened step per personal course in the DSH profile. It survives another workspace, a deleted conversation and a restart |
| POS-02, LIB-21 | «Продолжить» opens that step, also when it is completed |
| POS-03 | If no step was opened yet, opens the first step of the first prepared module |
| POS-04 | If no module is prepared, opens the program with an explanation. Nothing is prepared by this |
| POS-06, POS-19 | Returning restores the unfinished answer or code of the step, also after a correction of the presentation |
| POS-07, EX-14, EX-46 | Saves the draft by itself: 1 second after the last change, at least every 5 seconds while the input goes on, at once when the learner leaves the step or the tab is hidden. Saving submits nothing and spends no attempt |
| EX-47 | Input that could not be saved stays in the memory of the panel and is there on the return; it is never called saved |
| POS-08 | Returning sends nothing to a check and changes no mark |
| LIB-05, LIB-57, NAV-37 | Another chat or workspace changes neither course nor step nor input |
| POS-10, LIB-04 | «Продолжить» neither switches the chat nor opens the main conversation |
| POS-11, TEACH-40, TEACH-52 | The history of the teacher stays in the one main conversation of the course in DSH. The panel does not copy, show or open it |
| POS-12, POS-25, TEACH-50 | A missing or deleted conversation does not stop the course and is not created again |
| POS-13 | After a reload the panel shows the last chosen course at its step. Without one, or when it was deleted, it shows «Моё обучение» |
| POS-14 | A card shows the current lesson and «Пройдено 2 из 6 шагов урока»; when that lesson is completed, the lesson stays and the line becomes «Следующий урок: …». «Продолжить» still follows POS-02 |
| POS-15 | Does not store the scroll position or the time of a video |
| POS-16, POS-17 | A draft belongs to one version of one exercise and is never put into another step |
| POS-18 | A removed step leads to the first step of its lesson, a removed lesson to the first lesson of its module, a removed module to the program. The panel says why |
| POS-20, EX-27, EX-41 | A new version of the exercise starts with an empty form. The earlier answer is shown apart and can be copied |
| EX-40 | The form shows the last submission of this version, or the draft if the learner changed the answer after it. This Task supplies the draft and its time, [Task 21](21-choice-exercises.md) the submission |
| POS-21, NAV-36 | With one course in two panels, that is two windows, the step opened later is the last one. The panels do not switch each other. A window stores the place once per shown step, not once per copy |
| POS-22 | A later save does not silently erase the text of another panel: the learner sees both and chooses. Copies of one window never conflict: they share one queue and one `revision` |
| POS-23 | A failed write of the place closes nothing and is not shown over the step |
| POS-24, NAV-30 | The place changes only after the step was loaded. A failed transition keeps it, although the requested step is on the screen. A version from the history and «О курсе» do not change it (ABOUT-05) |
| NAV-25, NAV-26, NAV-43, NAV-44 | Where the outline stands beside the step, the menu button and the pin change one stored preference for all courses. Where it covers the step, it does not open by itself, the menu button opens it, the choice of a lesson closes it, and nothing is stored |
| LIB-34, LIB-41 | The stored time orders the library and chooses the two cards |

Proposals in this section, not confirmed by the owner: LIB-57, LIB-58, COURSE-101, AGENT-17, EX-46, EX-47, EX-27, EX-40, EX-41, TEACH-50, LIB-56, LIB-34, LIB-41, ABOUT-05, NAV-43, NAV-36, POS-03, POS-04, POS-25, POS-13, POS-15, POS-16, POS-17, POS-18, POS-19, POS-20 (question 38), POS-21, POS-22, POS-24, POS-23. The other rules are approved or come from the design.

**Where «Продолжить» leads.** The first line that fits applies.

| Condition | Target | Reason in the answer |
| --- | --- | --- |
| The course waits for the diagnostic of its recipient | Program, with the explanation LIB-56 | `awaiting-diagnostic` |
| No place, no prepared module | Program, with an explanation | `nothing-prepared` |
| No place | First step of the first lesson of the first prepared module | `first-step` |
| The step is in force, also if it was moved | That step | `last-place` |
| The step is gone, its lesson is not | First step of the lesson | `step-removed` |
| The lesson is gone, its module is not | First step of the first lesson of the module | `lesson-removed` |
| The module is gone | Program | `module-removed` |

The stored place holds only the step. The server finds the lesson and module of a removed step in the last composition in force that contained it.

**States of a draft in the panel.**

| State | Event | New state |
| --- | --- | --- |
| Saved | The learner changes the answer | Changed; a save follows 1 second after the last change, at least every 5 seconds during continuous input |
| Changed | A save is sent | Saving. Further input waits on the screen: one save per step runs |
| Saving | Success | Saved with the new `revision`, or Changed if there was more input |
| Saving | An error or a lost connection | Not saved: «Не удалось сохранить черновик» and a button for a repeat. The panel also repeats by itself after 5 seconds and at the next change. The input stays |
| Saving | `dsh-learn/draft-conflict` | Conflict: both answers are shown. The own one is saved with the number of the stored draft and its own variant, so the form keeps the condition it was written for; the other one is loaded as it is stored |
| Saving | `dsh-learn/step-version-outdated` | The step is read again. The stored draft comes as the earlier answer; input that was not stored yet stays beside the new form while the step is open and can be copied |
| Opening | The draft cannot be read (`failed`) | The step is open with an empty form and «Сохранённый ответ не читается». Nothing is saved until the learner enters something; that first save is accepted with any `revision`, and the server first moves the unreadable value to `set_aside_records` |

**Edge cases.**

- The course was deleted while it was open or stored as the last one: the preference reads as empty and the panel shows «Моё обучение».
- The composition changes between the target and the reading of the step: the step is not found, and the panel asks for the target again.
- The learner moves through several steps while a place is being stored: the next save waits and carries only the step opened last, so a late repeat cannot bring back an older one.
- The preferences cannot be read: the panel uses "no course, program visible" and does not store these values.
- The learner leaves a step with unsaved input, hides the tab or closes the page: the save goes at once and delays nothing. Until it is confirmed, the window keeps the input and shows it when the step is opened again. Only if the page closes before the request is sent, that input is lost, at most 5 seconds of work.
- The record of the place or of the preferences cannot be read: the course opens at its beginning, the preferences take their defaults, and the next choice of the learner is stored (COURSE-101).
- Saving is possible while an answer is checked, with no attempts left and with an unavailable environment.

**Different from Stepik.** What «Продолжить» opens in Stepik is not established; here PRD §8.3 fixes the last opened step. The behaviour of drafts in Stepik is not verified.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [LastPlaceRecord](../../../docs/contracts/entities/course.md#lastplacerecord), table `last_places`, one per course | `stepId`, `openedAt` | Stored; the server sets the time, and it never goes back |
| [PanelPreferencesRecord](../../../docs/contracts/entities/course.md#panelpreferencesrecord), table `panel_preferences`, one per profile | `lastCourseId`, `outlineVisible`, `updatedAt` | Stored. Without a record: `null` and `true` |
| [DraftRecord](../../../docs/contracts/entities/practice.md#draftrecord), table `drafts`, one per version of an exercise | `stepVersion`, `variantId`, `answer`, `revision`, `resetFromRevision`, `updatedAt` | Stored. `revision` grows by 1 with each write; without a draft it counts as 0 |
| [ResumeTarget](../../../docs/contracts/entities/course.md#resumetarget) | `kind`, `stepId`, `reason` | Derived |
| [LastPlaceView](../../../docs/contracts/entities/course.md#lastplaceview), [PanelPreferencesView](../../../docs/contracts/entities/course.md#panelpreferencesview), [DraftView](../../../docs/contracts/entities/practice.md#draftview) | the stored fields for the panel | Stored values |
| [DraftSlot](../../../docs/contracts/entities/practice.md#draftslot), [PreviousAnswer](../../../docs/contracts/entities/practice.md#previousanswer) | `none`, `loaded` or `failed`; the answer to an earlier version | Derived from `drafts` when the step is read |
| [CurrentLesson](../../../docs/contracts/entities/course.md#currentlesson), `lastActivityAt` of [CourseListItem](../../../docs/contracts/entities/course.md#courselistitem) | lesson, completed and all steps, next lesson; time | Derived from the place and the completion |

Each change is one record and takes effect with it; after a failure the value before it holds ([order of writing](../../../docs/contracts/entities/persistence.md#обучение)). None of them raises the change number of the course. The deletion of a course removes its place and drafts and clears `lastCourseId`; the deletion of a conversation touches none of them. A long answer is a string in the record, one per version of an exercise.

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `getResumeTarget` | Panel of the owner, RPC: «Продолжить» and the opening of the panel | `courseId`: required, an active course | [ResumeTarget](../../../docs/contracts/entities/course.md#resumetarget) by the table above | `dsh-learn/course-not-found`, `dsh-learn/course-deleting`: back to the library, on opening «Моё обучение». Waiting for the diagnostic is a value, not an error | None. Safe to repeat |
| `saveLastPlace` | Panel, when the version in force of a step is shown | Both required. `courseId`: an active course. `stepId`: a step of the composition in force | [LastPlaceView](../../../docs/contracts/entities/course.md#lastplaceview) | Refusals of the course as above. `dsh-learn/diagnostic-required`: explanation LIB-56. `dsh-learn/entity-not-found`: read the program again, the stored place stays. `dsh-learn/module-not-prepared`: explanation NAV-10. `dsh-learn/write-failed`: keep reading, repeat once if the step is still open. `dsh-learn/content-unavailable` with `record-newer`: keep reading, do not repeat; the place is not stored until the plugin is updated | One record of `last_places`, no event. Every call is a new opening with a new time; the last write counts |
| `getPanelPreferences` | Panel, on opening and on the event `preferences` | None | [PanelPreferencesView](../../../docs/contracts/entities/course.md#panelpreferencesview). A deleted or unavailable course reads as `null` | None of its own. `dsh-learn/storage-unavailable`: use the defaults and do not store them | None. Safe to repeat |
| `savePanelPreferences` | Panel: a course was opened, or the menu button or the pin was pressed while the outline stands beside the step. Never on a change of width and never while the outline covers the step | At least one of two. `lastCourseId`: an active course, also one that waits for the diagnostic; there is no `null`, returning to the library keeps the choice and only the deletion of the course clears it. `outlineVisible`: boolean. A field left out is not changed | [PanelPreferencesView](../../../docs/contracts/entities/course.md#panelpreferencesview), both fields | `dsh-learn/invalid-input`: neither field was sent. Refusals of the course: nothing changes, `outlineVisible` neither. `dsh-learn/write-failed`: keep what is shown until the panel closes and say that the choice was not stored | One record of `panel_preferences`, then the event `preferences`. The same value writes nothing and sends no event |
| `saveDraft` | Panel. No agent tool | All required. `courseId`, `stepId`: a step with an exercise. `stepVersion`: integer from 1, the version in force. `variantId`: any variant of this version, `null` only without variants; after the write it is the one in force. `answer`: [DraftAnswer](../../../docs/contracts/entities/practice.md#draftanswer), the whole input, its `kind` equal to that of the form, within the [limits of length](../../../docs/contracts/conventions.md#технические-пределы). `revision`: integer from 0, the number that was read, `0` without a draft | [DraftView](../../../docs/contracts/entities/practice.md#draftview) with the new `revision` | Refusals of the course, `dsh-learn/diagnostic-required` and `dsh-learn/module-not-prepared` as above. `dsh-learn/entity-not-found`: the step was removed; the input stays on the screen and can be copied, the program is read again. `dsh-learn/content-unavailable` with `record-newer`: the course is read-only until the plugin is updated; the input stays. `dsh-learn/draft-conflict` with `current`: show both; to keep the own answer, save it with `current.revision` and its own `variantId`. `dsh-learn/step-version-outdated`: read the step. `dsh-learn/invalid-input`: a limit, a foreign element or another `kind`; the input stays on the screen. `dsh-learn/wrong-step-kind`: theory, a defect of the panel. `dsh-learn/write-failed`: not saved, repeat | One record of `drafts`, `resetFromRevision` becomes `null`, then the event `draft`. The same content succeeds with any `revision` and does not raise it |

Full descriptions, the source of truth: [`getResumeTarget`](../../../docs/contracts/reading.md#getresumetarget), [`saveLastPlace`](../../../docs/contracts/reading.md#savelastplace), [`getPanelPreferences`](../../../docs/contracts/reading.md#getpanelpreferences), [`savePanelPreferences`](../../../docs/contracts/reading.md#savepanelpreferences), [`saveDraft`](../../../docs/contracts/exercises.md#savedraft).

- **What a draft accepts.** An empty or badly written answer is saved too: only the length, the kind and the belonging of the elements are checked. For code each language of the form appears once. A file that the server does not know yet is allowed; the removal of a copy that no draft and no submission names comes with [Task 28](28-file-answers.md).
- **Queues.** Place and draft go through the queue of their course, preferences one after another. So two panels that change different preferences do not erase each other.
- **Events.** On `preferences` another panel takes only the visibility of the program and keeps its course. On `draft` it reads the step again if its own input is unchanged. The place has no event: the library of another panel shows the new order at its next reading.

**Used and extended operations.**

- `listCourses` (Task 05): this Task fills `currentLesson` and `lastActivityAt`, and with them the cards, `hasActivity` and both orders.
- `getStep` (Task 08): this Task chooses the draft of the version in force and the answer to an earlier one. Task 21 and the later exercise Tasks supply the forms in which both are shown.
- `getProgram` (Task 07): the target of an explanation, unchanged.
- `watchChanges` (Task 05): this Task sends `preferences` and `draft`.

## Dependencies

- Blocking: [Navigate a course's program in any order](07-course-program.md) supplies the program, the opening of a step, the outline with its button and pin, and the failed transition.
- Blocking: [Mark theory as studied and see progress](11-mark-studied-progress.md) supplies the completion that the cards show and that must survive the return.
- Inherited through Task 11: the corrected library, About/program and lesson/outline of Tasks 80–82 and the stable frame, loading and shared Russian fixture of [Task 79](79-stabilize-panel-loading.md). Reuse those boundaries for a single waiting indicator, focus and scroll on a return to the course.
- Inherited: [Decide how course content and learning state are stored](02-course-storage-design.md) and [Store courses safely](54-safe-storage.md) supply `last_places`, the handling of unreadable records and the way a table is added, [Write a course and recover after a failure](60-write-and-recover.md) the queue. This Task adds the tables `panel_preferences`, `drafts` and `exercise_checks`; [Read a text step](08-text-step.md) the reading of a step.
- Related, not blocking: [Get help from the AI teacher in the chat](20-teacher-help.md) owns the main conversation of a course and its link.

## Acceptance Criteria

- [ ] After another workspace, a deleted course chat and a restart of DSH the panel opens the last course at its last step with the same draft, marks, progress and points. The chat is not switched and no conversation is created (scenario 10; POS-01–POS-13, POS-25).
- [ ] «Продолжить» leads by the table to the last step, the first step, the nearest step after a removal or the program, and says why when it is not the last step. A failed transition does not change the place (POS-02–POS-04, POS-18, POS-24).
- [ ] An answer is saved without an action, submits nothing and spends no attempt. A failed save, a draft that could not be read and a conflict of two windows lose no text and overwrite nothing silently. Changing the chat during typing shows the same step and text in the other copy and causes no conflict (POS-06, POS-07, POS-22, EX-14, EX-46, LIB-57).
- [ ] A draft never appears in another step or in a new version of its exercise; the earlier answer is shown apart and can be copied. After a correction of the presentation the draft is there as before (POS-16–POS-20, EX-41).
- [ ] The visible or hidden program is the same in every course and after a restart, and neither a narrow panel nor its menu button changes it. The cards show the current or the next lesson. All of this is usable in base Light and Dark and in `dsh-claude-style` Light and Dark, with one loading indicator and visible focus. Meaningful states, scales, inputs and focus reach at least 3:1 contrast by tone. Buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill (NAV-26, NAV-44, POS-14, NAV-46; [design acceptance](../../../docs/agents/design-acceptance.md#what-has-to-match)).

## Testing

- Table tests of the target: every line of the table, a moved step, several removals in a row, a course without prepared modules.
- Service tests on a temporary store: each refusal; a repeated draft with an old number; a conflict; a draft of an old version; the limits of length; unknown elements; one and both preferences; a deleted last course; an unreadable draft, place and preference; reopening the store; a profile written before this Task opens with the new tables empty and its courses unchanged.
- Component tests through `apply(ctx)`: input during a running save, the pauses of the saving with a controlled clock, a save on leaving the step, leaving a step with a failed save, typing in another, returning, a draft that could not be read, a fast walk through steps, two copies in one window (same input, one `revision`, one `saveLastPlace`), a save on `visible: false` and on a hidden page, two panels with a conflict, focus after the return.
- On the disposable stand, add genuine activity and draft cases to the shared Russian fixture. Switch the workspace and, while typing, the chat; restart DSH, delete the course conversation, return. Check the active chat, step, draft and number of attempts, and that late activity cards and the restore reads do not shift the list, lose focus or move the learner on a failed transition. Run `pnpm run check`.

## Out of Scope

«Начать сначала» and the submission of an answer belong to [Answer single and multiple choice exercises](21-choice-exercises.md), code by languages to [Run and submit code in the panel](32-run-submit-code.md), the attached file to [Answer open work with files](28-file-answers.md). The deletion of a course belongs to [Give the agent tools to read and change courses](13-agent-course-tools.md).

## Comments

- 2026-12-30 — Claim DSL-12 on `task-dsh-learn-roadmap-12` from `origin/main` at
  `4ad684e882beb761fc29ab686df2264819b047e7`. Tasks 07 and 11 were resolved; no separate
  `Starts when:` condition was present. GitHub issue #20 was open in `Очередь`, with no
  duplicate claim found. Active runs before the claim: 3 of 5.
- 2026-12-30 — `pnpm install --frozen-lockfile` and the worktree's own CodeGraph index
  succeeded. No stand started or port reserved; reserve the run's own port before the first start.
- 2026-12-30 — Owner instruction at 08:42:54 UTC: use Codex Connect temporarily until the
  DT Gateway usage windows are verified. No change to the approved workflow.
  - `ordinary` / `implementer`: `openai-codex/gpt-6.2-sol`, `high`; Dot confirmed `ordinary`.
  - `complex` / `reviewer`: `openai-codex/gpt-6.2-sol`, `xhigh`.
  - `researcher`: `openai-codex/gpt-6.1-terra`, `medium`.
  - `simple`: `openai-codex/gpt-6-luna`, `low`.
