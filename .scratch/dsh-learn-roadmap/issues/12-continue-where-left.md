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

The learner presses «Продолжить» or opens the panel again and stands at the last opened step, with the saved unfinished answer, the progress and the visibility of the program as they were, whatever happened to the workspace, the chat or DSH in between.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform). Uses `visible`: the panel immediately attempts to save when the tab or the page is hidden.
- **One window, one panel.** Course, step, view and, for each step and version, the input, its `revision` and the queue of its saving live in the memory of [one window](../../../docs/contracts/conventions.md#панель-копии-вкладки-и-окно); all copies of the tab show them (LIB-57). The stored place and preferences are read only after the page was loaded. DSH Learn does not open its tab itself (LIB-58).
- «Продолжить» in the corrected rows and cards of the library, under the condition from Task 05. On «О курсе» it goes in the existing «В курс входят» action group immediately before «Содержание курса» when `canContinue` is true. Keep [Task 81's corrected composition](81-polish-about-program.md) and its existing program actions. The stored place and Continue action are built here; no new board or rearrangement (Q3 below).
- Opening the panel in a new window or after a reload: read the preferences, then the target of the last course, then the step. The place is stored after the step is shown.
- The cards of «Моё обучение» with the current lesson, and their order by the last study. Use the reserved area from [Task 80](80-polish-course-library.md): reading the activity cards does not push the list or pager down.
- One preference of the visible program for all courses. [Task 07](07-course-program.md) built the button, the pin and the outline; this Task makes their state last.
- Saving of drafts for every answer editor: the server operation and one shared part of the panel that saves while the learner types, sends one save per step at a time, shows a failure and settles a conflict. The editors come with Tasks [21](21-choice-exercises.md), [22](22-numeric-matching.md), [23](23-other-task-types.md), [27](27-agent-graded-text.md), [28](28-file-answers.md), [29](29-revisions-best.md), [32](32-run-submit-code.md), [36](36-web-data-exercises.md), [51](51-sql-exercises.md), [52](52-html-css-exercises.md) and [58](58-formulas-random-values.md); here a test exercise of the kind `text`, one line of input, proves it. This Task adds the strict form of an exercise step of this one kind to `step_contents`, of its answer to the new table `drafts` and of its key to the new table `exercise_checks`, raises `v` of `step_contents` with a translation that changes nothing and `generation` of the store, and lets `getStep` return it. Only tests and the plugin of the stand write such a step; the panel shows it as one input line without «Отправить», and Task 23 opens the kind for the agent and replaces this line. The check of an answer is chosen by its `kind` in one place, which knows only `text` here; each exercise Task adds the check of its own kind.
- No board shows a restored place: the learner sees the ordinary step. The `NAV-RESTORE` boards belong to Task 07. The explanation of a removed step, the unread draft and the conflict of two drafts have no board either; they use the common message parts of the panel. The failed save has its text on sheet C-12: «Не удалось сохранить черновик».
- Loading and errors of the step are those of its kind (Tasks 07 and 08). «Продолжить» shows one loading indicator from the press to the step, although it makes two reads (NAV-46).
- Layout follows the width of the panel. Resizing keeps the course, the step, the input, the focus and the preference (NAV-28).
- Apply the [question 38 recommendation](../../../docs/business-logic/owner-questions.md#вопрос-38) in this Task: the new version starts empty. Keep the saved earlier answer separate with «Скопировать», without deleting, moving or automatically filling it into the new version. Keep unsaved old-version input separately in memory while the step is open (Q2 below).

## Business logic

**Actors.** The learner opens, types and returns. The panel stores the place, the preferences and the draft by itself. The agent can read the place and has no tool that changes a draft (AGENT-17). Nothing here needs a confirmation.

| Rules | What this Task does |
| --- | --- |
| POS-01, POS-05, POS-09 | Stores the last opened step per personal course in the DSH profile. It survives another workspace, a deleted conversation and a restart |
| POS-02, LIB-21 | «Продолжить» opens that step, also when it is completed |
| POS-03 | If no step was opened yet, opens the first step of the first prepared module |
| POS-04 | If no module is prepared, opens the program with an explanation. Nothing is prepared by this |
| POS-06, POS-19 | Returning restores the unfinished answer or code of the step, also after a correction of the presentation |
| POS-07, EX-14, EX-46 | Attempts to autosave 1 second after the last change, at least every 5 seconds during normal continuous input, and immediately on leaving the step, hiding the tab or closing the page without delaying the action. Saving submits nothing and spends no attempt |
| EX-47 | Unconfirmed input stays in memory and is shown on returning to the step while the window is open; it is never called saved. After closing or a crash, restore only the last actually saved draft |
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

Proposal status remains in the source rules: LIB-57, LIB-58, COURSE-101, AGENT-17, EX-46, EX-47, EX-27, EX-40, EX-41, TEACH-50, LIB-56, LIB-34, LIB-41, ABOUT-05, NAV-43, NAV-36, POS-03, POS-04, POS-25, POS-13, POS-15, POS-16, POS-17, POS-18, POS-19, POS-20 (question 38), POS-21, POS-22, POS-24, POS-23. The owner clarified the autosave boundary for this Task in [Q1](#owner-answers); the other rules are approved or come from the design.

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
| Saved | The learner changes the answer | Changed; attempt a save 1 second after the last change, at least every 5 seconds during normal continuous input |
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
- The learner leaves a step with unsaved input, hides the tab or closes the page: attempt to send at once without blocking the transition or close. While the window remains open, keep unconfirmed input and show it on return to the step. On reopening after a close or crash, restore only the last actually saved draft. Sending does not confirm saving; five seconds is an attempt cadence, not a bound on data loss. No additional recovery system ([Q1](#owner-answers)).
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

- [ ] After another workspace, a deleted course chat and a restart of DSH the panel opens the last course at its last step with the last actually saved draft and the same marks, progress and points. The chat is not switched and no conversation is created (scenario 10; POS-01–POS-13, POS-25).
- [ ] «Продолжить» leads by the table to the last step, the first step, the nearest step after a removal or the program, and says why when it is not the last step. A failed transition does not change the place (POS-02–POS-04, POS-18, POS-24).
- [ ] Autosave needs no action, submits nothing and spends no attempt. While the window is open, a failed save or conflict retains unsaved input; an unreadable draft is never silently overwritten. Changing the chat during typing shows the same step and text in the other copy and causes no conflict (POS-06, POS-07, POS-22, EX-14, EX-46, LIB-57).
- [ ] A draft never appears in another step or in a new version of its exercise; the earlier answer is shown apart and can be copied. After a correction of the presentation the draft is there as before (POS-16–POS-20, EX-41).
- [ ] The visible or hidden program is the same in every course and after a restart, and neither a narrow panel nor its menu button changes it. The cards show the current or the next lesson. All of this is usable in base Light and Dark and in `dsh-claude-style` Light and Dark, with one loading indicator and visible focus. Meaningful states, scales, inputs and focus reach at least 3:1 contrast by tone. Buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill (NAV-26, NAV-44, POS-14, NAV-46; [design acceptance](../../../docs/agents/design-acceptance.md#what-has-to-match)).

## Testing

- Table tests of the target: every line of the table, a moved step, several removals in a row, a course without prepared modules.
- Service tests on a temporary store: each refusal; a repeated draft with an old number; a conflict; a draft of an old version; the limits of length; unknown elements; one and both preferences; a deleted last course; an unreadable draft, place and preference; reopening the store; a profile written before this Task opens with the new tables empty and its courses unchanged.
- Component tests through `apply(ctx)`: input during a running save, the pauses of the saving with a controlled clock, a save on leaving the step, leaving a step with a failed save, typing in another, returning, a draft that could not be read, a fast walk through steps, two copies in one window (same input, one `revision`, one `saveLastPlace`), a save on `visible: false` and on a hidden page, two panels with a conflict, focus after the return.
- On the disposable stand, add genuine activity and draft cases to the shared Russian fixture. Switch the workspace and, while typing, the chat; restart DSH, delete the course conversation, return. Check the active chat, step, draft and number of attempts, and that late activity cards and the restore reads do not shift the list, lose focus or move the learner on a failed transition. Run `pnpm run check`.

## Out of Scope

«Начать сначала» and the submission of an answer belong to [Answer single and multiple choice exercises](21-choice-exercises.md), code by languages to [Run and submit code in the panel](32-run-submit-code.md), the attached file to [Answer open work with files](28-file-answers.md). The deletion of a course belongs to [Give the agent tools to read and change courses](13-agent-course-tools.md).

## Preparation

### Facts from the project

- **What is restored.** [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа), [§8.3](../../dsh-learn/prd.md#83-продолжение) and [§8.4](../../dsh-learn/prd.md#84-удаление), [§11 scenario 10](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части), [POS-01–12](../../../docs/business-logic/library-and-navigation.md#L385-L401), and [TEACH-40/50/52](../../../docs/business-logic/teacher-help.md#L120-L140) separate the profile's last opened step, saved answer and confirmed results from DSH conversation history. The last step may be completed. Continuing does not submit, mark, switch or create a chat. Existing history stays in its own DSH conversation; an explicitly deleted conversation is not restored or recreated here. Course deletion is a separate confirmed action owned by [DSL-13](13-agent-course-tools.md). The [Glossary](../../../GLOSSARY.md#language) distinguishes the two product terms from a course draft, a submission and a next lesson.
- **Targets and library projection.** [Target table and retry](../../../docs/contracts/reading.md#L930-L970) keep a moved step by ID and find the old lesson/module in the last published composition that held a removed step. Missing course returns to the library; waiting for diagnostics is a program target on read, not a clickable Continue or a chat action. [List projection and eligibility](../../../docs/contracts/reading.md#L158-L173) show Continue for eligible courses even with no prepared module; hide it for a waiting course, or a formally passed course at 100% material, not merely for a completed step. [LIB-18–21, 49, 53](../../../docs/business-logic/library-and-navigation.md#L48-L67) already name the shared row action for passed courses with material left despite no dedicated board. [LIB-34/41](../../../docs/business-logic/library-and-navigation.md#L129-L136) and [DSL-05](05-course-library.md#L103-L106) distinguish the list order from the up-to-two recent in-progress cards; use confirmed lesson counts and show the next title as a caption, not as the action target. The current [row projection](../../../packages/learn/src/host/library/model.ts#L198-L208) still returns `currentLesson: null`, and the [storage projection](../../../packages/learn/src/host/library/storage/course-list.ts#L222-L233) supplies no activity. The existing [card](../../../packages/learn/src/client/library/course-items.tsx#L167-L196) already renders the lesson fields, with About rather than Continue as the current action.
- **Place, preference and frame.** [Place write](../../../docs/contracts/reading.md#L1006-L1037) follows the displayed current version, not a failed transition, history or About. The stored time is the server's; the last confirmed write wins without switching the other window. [Preference reads and writes](../../../docs/contracts/reading.md#L1076-L1156), [NAV-25–28/43–46](../../../docs/business-logic/library-and-navigation.md#L285-L297), and [window/copy rules](../../../docs/contracts/conventions.md#L553-L576) distinguish in-window state, a profile-wide preference and temporary overlay visibility. Copies share the route, stream, draft input/revision and save ordering in the same window; focus and scroll belong to the copy. The side-by-side pin/menu persist one preference; a narrow overlay opens on demand and a lesson closes it without changing the saved value. The [existing frame](../../../packages/learn/src/client/reading/lesson-frame.tsx#L132-L167) measures its own width; the [read skeleton and live status](../../../packages/learn/src/client/library/read-skeleton.tsx#L38-L95) provide the existing regional wait. Continue has one visible wait across target and step reads, not two. A failure to read an outline leaves the material visible; a failure to load another step does not show the old one under its heading ([PRD §8.1 clarification](../../dsh-learn/prd.md#81-библиотека-и-беседа)).
- **Draft scope and preservation.** [EX-14/27/40/41 and 46–47](../../../docs/business-logic/exercises.md#L43-L77), [saveDraft](../../../docs/contracts/exercises.md#L20-L54), [getStep](../../../docs/contracts/reading.md#L548-L595), and the [draft record](../../../docs/contracts/entities/practice.md#L857-L883) distinguish the step/version, condition variant, draft revision, and submitted answer. A presentation-only edit keeps the semantic version. The current exercise can expose its draft, including `failed`; a historical read has no draft editing. Identical replay does not advance `revision`; a differing stale write returns the stored answer and the window keeps the learner's input for an explicit choice, without an extra confirmation dialog. Damaged is not missing: do not autosave the displayed empty form over an unreadable draft. On actual new input preserve the unreadable value before writing; newer records stay read-only ([persistence rules](../../../docs/contracts/entities/persistence.md#L80-L108)). Do not log answer contents ([integration rules](../../../docs/INTEGRATIONS.md#L31-L36)). The recovery guarantee is recorded in Q1 under Owner answers; the handling of an earlier answer is recorded in Q2 under Decided by Dot.
- **One durable source.** [Technical Design §8](../../dsh-learn/technical-design.md#8-связь-с-курсами-и-хранением), [adaptation register](../../dsh-learn-roadmap-54/map.md#L62-L70), the [panel platform](../map.md#L48-L61), and [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#L3-L23) put typed panel calls and the three records in the existing profile store, with the established queues, generation fence and post-write invalidation. Do not select a generation ordinal in preparation or add a new lifecycle, store, confirmation or stream. This task adds the single-line `text` exercise only for its owned fixtures; a theory step with `kind: 'text'` is not that exercise. [DSL-11](11-mark-studied-progress.md#L29-L39) and DSL-89 supply confirmed results, not a second progress calculation here.
- **Visual readback.** Opened 40 archived product PNGs and six component sheets read-only: the eight [approved rev. 2350 library first pages](../../dsh-learn-roadmap-80/issues/01-approve-eight-pager-boards.md#L41-L58); the exact 640 `LIST-IP-1` and `LIST-DONE-1`, all `ABOUT-READY` and `PROGRAM-READY` widths, six `OUTLINE-21/22`, and the 16 indexed `TEXT-STEP` ready/loading/error, wide hidden and outline-only states by the [archived board addresses](../../dsh-learn-roadmap-84/map.md#L31-L83). The pager stays above the list; recent cards stay in their own region, with the count and next-lesson line distinct. 300/480/640 About stacks summary with description while 1440 has the summary at the side. The selected lesson and strip belong to the ordinary step; pending and refusal occupy the material region, with a retained frame. The wide outline-only refusal leaves material and Next visible. `NAV-RESTORE` is DSL-07's retry, not this feature ([resolved discrepancy](../../../docs/business-logic/library-and-navigation.md#L460-L473)). There is no separate restored-place board. About's four ready originals do not show a Continue control, despite the textual handoff from [DSL-06](06-course-about.md#L31-L37) and [DSL-81](81-polish-about-program.md#L29-L34); neither assigns its placement. See Q3.
- **Component sheets and scope.** Viewed C-02/C-05 by the [archived sheet IDs](../../dsh-learn-roadmap-84/map.md#L74-L83) and original Light-2295 sheets C-06 (`e24280e9-9035-8039-8008-eaad03397ad1`), C-11 (`e24280e9-9035-8039-8008-eaad0591e88d`), C-12 (`e24280e9-9035-8039-8008-eaad061a8f29`) and C-13 (`e24280e9-9035-8039-8008-eaad05c12691`). C-12 visibly separates draft failure from checking; use «Не удалось сохранить черновик» and the Task's retry, not the sample's categorical claim about transmission. C-13 keeps solid tracks, material progress and points distinct. Use [DESIGN's components and responsive roles](../../../DESIGN.md#L296-L383), the [colour delta](../../design-remaining-2084/coding-agent-checkpoint-2246/DESIGN.md#L20-L32), and [acceptance precedence](../../../docs/agents/design-acceptance.md#L7-L19), not hardcoded Light colours, prototype strips or C-11 step rows/breadcrumbs. These are preparation references, not live theme, focus or contrast verification. All selected originals were available; no export or editor was needed.
- **What is native and what stays with Learn.** The installed, [pinned SDK](../../../package.json#L34-L36) `0.3.0-rc.4`, `@deepseek-ai/dsh-client-ui-primitives/lib/types/client/index.d.ts:7–42,50–54,67–80,106–119`, exports `Button`, `Input`, `DisclosureRow`, `StateDot`, clipboard helpers and `MarkdownText`. It does not expose a course/activity card, this meter/tree, regional skeleton, or a ready-made draft conflict/earlier-answer view. Keep the existing [course items](../../../packages/learn/src/client/library/course-items.tsx#L146-L196), [outline](../../../packages/learn/src/client/reading/outline.tsx#L79-L137) and [read skeleton](../../../packages/learn/src/client/library/read-skeleton.tsx#L38-L95), using shared semantic roles and native controls; compose the local draft messages in Learn, not a second UI system or standalone confirmation.
- **Other owners of visible parts.** [Screen groups/sheets](../screens.md#L20-L68) and the [existing boundary](85-panel-transitions.md#L84-L89): 79 owns the frame and fixture, 80 the list and pager geometry, 81 About/program composition, 82 the existing step/outline, 84/85 general motion, 86 milestone theme acceptance, 07 outline Retry, 10 video and 09 diagrams, 11 the mark/confirmed progress. C-12 editors and execution belong to 23, 32, 36, 51, 52 and 57; answer editors and results belong to 21–23, 27–29 and 58, and real attachment cleanup to 28. C-13 module readiness/retry belongs to 18, attempt history and cap to 24, formal threshold to 25, and best/last result to 26. Diagnostics/its import gate are 15/43, quote-to-chat is 41 and the teacher tools are 20; no chat UI or panel limit-edit form. See [DSL-11's component split](11-mark-studied-progress.md#L297-L314).

### Decided by Dot

- Apply the reversible POS/LIB and NAV proposals in the [Task target table](#business-logic) and [contracts](../../../docs/contracts/reading.md#L930-L968): restore the last selected course, otherwise «Моё обучение»; fall back by retained lesson/module without writing place until a step is shown. Do not auto-open the Learn tab, persist scroll/video time, change another window's current course, or recreate a deleted chat. Continue on the same display path as opening a step; reuse existing message regions for fallback, an unreadable draft and conflict. These choices preserve the accepted behavior and proposal status.
- **Q2 — Decided by Dot, open to owner:** adopt the [recommendation of question 38](../../../docs/business-logic/owner-questions.md#L215-L221). Show the saved earlier answer separately with «Скопировать» and start the new version empty. Do not delete, move or autofill the earlier answer on version change. Keep unsaved old-version input separately and copyable in memory while the step is open ([saveDraft](../../../docs/contracts/exercises.md#L40-L43)). This preserves the learner's work without applying it to a different condition. No owner approval is attributed; the source question and proposal status stay as written.
- **Q3 — Decided by Dot, open to owner:** put the primary «Продолжить» in the existing «В курс входят» action group immediately before secondary «Содержание курса», only when `canContinue`. [DSL-06](06-course-about.md#L31-L37) requires the action, but the [ready originals](../../dsh-learn-roadmap-84/map.md#L49-L56) and [summary owner](../../../packages/learn/src/client/library/about-content.tsx#L124-L161) do not place it. Reuse the corrected composition and all three existing program actions rather than changing the header or drawing a new board. No owner approval is attributed.
- Use one shared save path with the scheduling in Q1 and preserve unconfirmed input during a conflict rather than silently replacing it. Carry only the agreed behavior through the existing window/client and hosted storage/service seams. No extra lifecycle or confirmation, and no specification, tickets, product code, product tests, stand, port or design edits during preparation.

### Owner answers

- 2026-12-30 UTC — Step 2 authorized with `complex` `openai-codex/gpt-6.2-sol` (`xhigh`) confirmed. Temporary Codex Connect routing remains. Use existing applicable archived originals before any export; no new browser environment, design for restored place, separate consent, extra lifecycle or tests. Two `researcher` calls used the requested `openai-codex/gpt-6.1-terra` (`medium`); the effort was requested. No other roles were called.
- 2026-12-30 09:14:27 UTC — **Q1, closing the page or a crash.** The owner answered: «Ну так ведь мы при аварийном ничего не можем сделать. Это логично. Поэтому нам и не нужно здесь ничего усложнять. Если аварийное произошло, то тут ничего не сохранишь в любом случае». During ordinary input attempt a save one second after the last change and at least every five seconds of continuous input, subject to one in-flight request. On close attempt to send without delaying exit. On reopening after a failure or crash, restore only the last actually saved draft. No additional recovery system or hard loss bound: transmission does not prove a write. Reconciled the [autosave contract](../../../docs/contracts/conventions.md#L468-L484) and [EX-46/47](../../../docs/business-logic/exercises.md#L46-L48) with this Task.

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
- 2026-12-30 — Waiting for the owner: [Q1–Q3](#preparation), the close guarantee, the old-version
  draft and the location of Continue in About. Independent preparation facts are recorded; no next
  step started. The claim and its active slot remain.
- 2026-12-30 — Resumed. Q1 was answered by the owner; Q2 and Q3 have reversible decisions by Dot, open to the owner. Preparation has a shared understanding and no blocking question. The specification remains unstarted for the next step.
- 2026-12-30 — [Specification](../../dsh-learn-roadmap-12/spec.md) on `55880c12a42036160bdad87f7ad6b9d0d46a456f`, blob `7f7f3e8031800a843e455ea4099fdfedbc801e46`. It uses the approved preparation at `cfbcfef45ce877b8e5ad68995bc8420a3e716312` (Task blob `48140725d429781e21eca0a3bd0019fe5a06a8ce`) and checks the relevant changes on fresh `origin/main` `8ef4b89a0f9c5913de93cf4c0615e3b862d2cc7d`. The [facts and baseline](../../dsh-learn-roadmap-12/spec.md#facts-and-baseline), [owner answer Q1](../../dsh-learn-roadmap-12/spec.md#owner-answers), and [reversible Dot decisions Q2/Q3](../../dsh-learn-roadmap-12/spec.md#decided-by-dot-open-to-owner) are separate. The [trace](../../dsh-learn-roadmap-12/spec.md#scenario-and-design-trace) covers scenario 10 and inherited states; the [verification plan](../../dsh-learn-roadmap-12/spec.md#testing-decisions) reuses the established seams without additional recovery or consent. Complex `openai-codex/gpt-6.2-sol` (`xhigh`) selected; no subagents, tickets, product changes or stand. Next: read and verify the spec before the separate ticket step.
- 2026-12-30 UTC — Dot read all 29 stories and automatically approved the [exact spec](../../dsh-learn-roadmap-12/spec.md) at `55880c12a42036160bdad87f7ad6b9d0d46a456f` (blob `7f7f3e8031800a843e455ea4099fdfedbc801e46`), D1–D7 and T1–T5. Owner Q1 and reversible Dot decisions Q2/Q3 remain distinct. The [delivery map](../../dsh-learn-roadmap-12/map.md) records seven vertical tickets in six groups, **0/7 resolved**, with only 03/04 parallel. Initial `origin/main` `8ef4b89a0f9c5913de93cf4c0615e3b862d2cc7d`, pre-push ownership recheck `5cfbfdace7f059390b94c40eb14f8c448693a7e2` (preserve DSL-15 Host and stand guards), selected complex `openai-codex/gpt-6.2-sol` (`xhigh`). One locked full gate per corrected group; real T5 on the ordinary owned disposable stand after implementation. No implementation, stand or port reservation in this step. Next: Dot reads the published split before starting any group.
- 2026-12-30 UTC — Dot read and accepted the seven-ticket cut at `cf10906cbbb9d66524a0404ae364aa3b562d121c` and started G1/01 only. Integrated `origin/main` `5cfbfdace7f059390b94c40eb14f8c448693a7e2` without conflict; pre-group review base `654cc35b8f3131b8c5f7ba7d6050c3dc7c918734`. Candidate `9e073da6ff41a5851dff4e86791d2c83a688707b` adds a generated native method wired by the Host entry. As for the analogous native registration in DSL-11, run the pre-review activation once without a model; this does not replace T5 or the group gate.
- 2026-12-30 UTC — **Disposable stand reservation: `43180` for DSL-12.** At reservation the owned canonical root did not exist, the pool had no listeners, DSL-47 held `43184` and no other active Task reserved `43180`. The reservation is retained after stopping; no reset, model or browser needed for the activation.
