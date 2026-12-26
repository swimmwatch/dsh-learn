# 05: See the course library in the panel

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 01, 02, 45, 60

**Issue:** #16

**Status:** claimed

**Sources:** [PRD](../../dsh-learn/prd.md) §3, §8, §8.1, §8.3.1; PRD §11 scenarios 13; [technical design](../../dsh-learn/technical-design.md) §4, §8; [library rules](../../../docs/business-logic/library-and-navigation.md#1-библиотека-курсов): LIB; [passing](../../../docs/business-logic/attempts-scores-progress.md#порог-и-формальное-прохождение): PASS-04–PASS-06, PASS-12; contracts [`listCourses`](../../../docs/contracts/reading.md#listcourses) and [`watchChanges`](../../../docs/contracts/reading.md#watchchanges), [lists](../../../docs/contracts/conventions.md#списки), [streams](../../../docs/contracts/conventions.md#потоки); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** LIB-LIST, LIB-LOAD, LIB-ERROR, C-01, C-02, C-05, C-08, C-10

**Owns:** PRD §3, §8, §8.1, §8.3.1; scenarios 13; screens LIB-LIST, LIB-LOAD, LIB-ERROR, C-01, C-02, C-05, C-08, C-10; rules LIB; operations `watchChanges`, `listCourses`

**Shares:** TD §4, §8; rules PASS, COURSE

**Tickets:** about 5–6.

## Context

The Better Sidebar tab of the plugin is a placeholder. [Task 45](45-package-rpc-storage.md) proved typed RPC and [Task 54](54-safe-storage.md) with [Task 60](60-write-and-recover.md) stores a course; no operation reads one yet. PRD §8.1 puts learning in the right panel and the management of courses in the DSH chat that the learner chooses, so the library shows courses and starts nothing. Course creation comes later (stage 2): this Task works on courses that a fixture writes through the storage service.

## Goal

The learner opens the DSH Learn tab and finds any course of the active DSH profile in «Моё обучение», «Прохожу», «Завершены» or «Все курсы», by name and page by page, whatever the workspace and the open chat.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform). This Task builds the [state of the window](../../../docs/contracts/conventions.md#панель-копии-вкладки-и-окно) outside the component: view, query, page, chosen course, read data, one request and one stream for all copies of the tab. While no copy is visible, events only mark the data as outdated; they are read once when a copy is shown.
- **DSH components.** The build and the lint rules open one import, `@deepseek-ai/dsh-client-ui-primitives/client`, and keep refusing every other `@deepseek-ai/*`. The package is a development dependency in version `0.3.0-rc.4`, for types and tests only; the build leaves the import to the shell. The tests load the published bundle through a small loader like the one in `tests/integration/client-module.test.ts`, with the real React, so that keyboard and axe-core check the real components. README, "Layout", follows.
- **Sign of Better Sidebar.** Find out how the Host half knows whether Better Sidebar is there and in which version. Candidate, read in the declarations: `ctx.pluginManager.listBundles({ names: ['dsh-better-sidebar'] })` with `version`, `enabled` and `error`: Better Sidebar is missing when the list is empty, `enabled` is `false` or there is an `error` ([contract](../../../docs/contracts/tools.md#когда-нет-панели)). Try it on the stand without the plugin, with it switched off, with `0.36.0`, with another version, and right after an installation without a restart, because the answer describes the profile and not what runs. Give one server function that answers whether it is present and in which version. [Task 14](14-onboarding-profile.md) uses it; nothing is shown here. A tab that the learner switched off is not seen by this sign.
- Four views with a menu, a heading with the count, search, pages, course rows and the cards of «Моё обучение» (LIB-LIST), their loading (LIB-LOAD) and their errors (LIB-ERROR). Anchor: S1 `56dfeee2-bda7-806c-8008-f105dc76d30c`; error of the requested page 2 at 480 px `f66d7d1d-7e5f-802a-8008-f30aa501678a`. The names on the boards are examples, not data.
- The first two operations of the product: the list and the change stream that every later panel Task listens to. With them the delivered package gets its first `./typert` and `./remote`: the generator produces nothing for a package without a `@Remote` method, so [Task 45](45-package-rpc-storage.md) proved the way on a test package only.
- Build on the DSH components and the sheets C-01, C-02, C-05, C-08 and C-10 as references, not as a second UI kit. Use semantic theme roles, never fixed HEX values (DES-001), and no font of our own (LIB-59). Icons are SVG with their own proportions, never text glyphs. The main action is Primary, a secondary one is Outline; green is only the role of success.
- Layout, density and shapes follow the indexed board (PRD §8.1, line 264); only the palette differs. They depend on the width of the panel; the 1440 px boards apply when the panel is that wide. Resizing keeps the view, the query, the page and the focus. A board shows the full height of its content; the panel scrolls.
- A row shows an action only when its target exists. This Task builds the places of the title link, «О курсе» and «Продолжить» and the conditions that show them. In the order of work [Task 07](07-course-program.md) comes before [Task 06](06-course-about.md): with 07 the title of a course leads to its program; 06 adds «О курсе» and takes the title over (LIB-20). [Task 12](12-continue-where-left.md) adds «Продолжить».
- The stand writes a sample course set through the storage service, so that the owner can open the library. It is a fixture and is not shipped.
- Open questions, with the recommendation that applies until the answer: does the panel show drafts ([question 37](../../../docs/business-logic/owner-questions.md#вопрос-37), no); is «Помощь» of the boards needed ([question 50](../../../docs/business-logic/owner-questions.md#вопрос-50), not shown).

## Business logic

**Actors.** The learner looks and chooses. The server of the plugin reads and calculates. The agent changes courses in the chat; the panel only notices the change. Nothing here needs a confirmation.

| Rules | What this Task does |
| --- | --- |
| LIB-01–LIB-03 | Shows every personal course of the active DSH profile, whatever the workspace; never a course of another profile |
| LIB-04, LIB-05 | Choosing a course keeps the chat; switching the chat keeps the course |
| LIB-06–LIB-08 | Has no button or form to create, install, set up or diagnose, no «Спросить по шагу» and «Изменить курс», sends nothing to the chat and draws no chat |
| LIB-09 | Shows the indicators of learning read-only |
| LIB-10–LIB-13 | Has the four views. «Моё обучение» has cards and the list «Прохожу сейчас» without search; the others have a name, a count and search. «Все курсы» holds both sections |
| LIB-14, LIB-15, LIB-51 | Calculates the section: «Завершены» when the points reached the threshold (PASS-04, PASS-12), otherwise «Прохожу», also with 0% and 0 points. The learner cannot set it. |
| LIB-16, LIB-17, LIB-47, LIB-48 | Shows material progress, points and «Формально пройден» separately; passing never reads as 100%. |
| LIB-18, LIB-19, LIB-49, LIB-53 | Offers «Продолжить» and «О курсе» in «Прохожу», also at 100% below the threshold, and in «Завершены» while material is left. A passed course at 100% offers «О курсе» only |
| LIB-54 | At 100% below the threshold shows «Порог пока не достигнут» and the threshold in points |
| LIB-22, LIB-23 | An empty library says «Курсов пока нет» and that a course is created or installed in the chat. An empty search shows the query and «Очистить поиск» |
| LIB-24–LIB-28 | While a view loads, only the list area is replaced and the menu works. An error never looks like an empty library, hides the count, and its retry keeps the view, query and page. A late answer to an old request is dropped |
| LIB-30–LIB-32 | Searches a part of the title inside the open view by «Искать» or Enter, without regard to case. A new search or view opens page 1; the query survives a change of view |
| LIB-33, LIB-50 | Rereads stored data after a reconnection and after any change by the agent, without an action of the learner |
| LIB-34, LIB-35 | Sorts new courses first by the later of creation and last study; «Все курсы» puts «Прохожу» before «Завершены». There is no choice of sorting |
| LIB-36–LIB-40 | Pages a long list with range, total, page numbers, «назад» and «вперёд» (owner, 2026-11-14); no pager for one page; the current page and disabled arrows load nothing; the count is that of all found courses. |
| LIB-41 | Shows up to two cards: the courses of «Прохожу» studied last. They stay in the list below |
| LIB-42–LIB-46 | Every panel has its own view, query and page. A course deleted in between refreshes the list. If the last page vanished, the new last page opens. Deleting a conversation changes nothing, and a restart restores the library |
| LIB-57–LIB-59 | The panel needs any open conversation; the plugin does not open its tab itself. The font family comes from DSH and the theme, sizes and hierarchy follow Stepik. That the agent says where the tab is belongs to [Task 14](14-onboarding-profile.md) |
| LIB-55, LIB-56 | An installed course that waits for the diagnostic stands in «Прохожу» and «Все курсы» with «Ждёт диагностики», without «Продолжить», and says how to go on in the chat. [Task 43](43-import-course.md) creates this state; here a fixture sets it |
| COURSE-101 | A course whose record cannot be read closes only itself: it is named below the list, outside the count, the filter and the search, with its title if that is known and «Курс не читается», for a record of a newer plugin «Обновите DSH Learn». It cannot be opened and has no «Продолжить» |
| NAV-46 | Each request shows exactly one loading indicator |

Proposals in this section, not confirmed by the owner: LIB-51, LIB-22, LIB-23, LIB-48, LIB-54, LIB-55, LIB-56, LIB-29, LIB-30, LIB-31, LIB-32, LIB-50, LIB-34, LIB-39, LIB-41, LIB-42, LIB-43, LIB-44, LIB-57, LIB-58, LIB-60, COURSE-101. The other rules are approved or come from the design.

Rules of the group in other Tasks: LIB-20 (the title opens «О курсе») in [Task 06](06-course-about.md), until then the title opens the program of [Task 07](07-course-program.md); LIB-21 («Продолжить» returns to the last step) in [Task 12](12-continue-where-left.md); LIB-29 (the overlay of an unknown outcome) in [Task 11](11-mark-studied-progress.md); LIB-52 (a lost pass returns the course to «Прохожу») is calculated here and caused by Tasks [25](25-pass-threshold.md) and [26](26-best-or-last.md).

**States of a view.**

| State | Event | New state |
| --- | --- | --- |
| First load | Answer with courses | List |
| First load | Answer without courses | Empty library, empty view or empty search, by the request. An empty view says «Здесь пока нет курсов» and keeps the menu (LIB-60). With unreadable courses the library is not called empty |
| First load, page load | Error | Error of this view; for a page also «Запрошена страница 2. Параметры поиска и фильтр сохранены.» with the number of that page |
| Error | «Повторить загрузку» | Load of the same view, query and page |
| List | Another page | Page load that names the requested page |
| List | Another view or a new search | First load of page 1 |
| List | A change event | The same list until the new answer replaces it |

The section of a course and its passages between «Прохожу» and «Завершены» are in the [table of LIB-15](../../../docs/business-logic/library-and-navigation.md#12-правила).

**Edge cases.** An empty section is not an empty library: the panel asks for the total of the whole library before it says so. The store cannot be opened: an error, never an empty list. A single unreadable course neither fails the list nor disappears from it. A course being deleted leaves every list at once.

**Different from Stepik.** No catalogue, «Избранные», «Хочу пройти», «Рекомендованные» and «Архив»: the library is personal (PRD line 51). No header of the site (PRD line 264). A course is created and installed only in the chat (PRD line 254).

## Data

Nothing is written. The tables come from [Task 54](54-safe-storage.md); this Task adds the reading of `diagnostics`, from which it follows whether an installed course waits. Courses come from a fixture until stage 2.

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [CourseRecord](../../../docs/contracts/entities/course.md#courserecord) | `courseId`, `title`, `shortDescription`, `iconFileId`, `origin`, `state`, `rules`, `createdAt`, `currentPlanVersion` | Stored. Only `state: 'active'` enters the library; drafts and courses being deleted do not (COURSE-58, COURSE-67) |
| [PlanVersionRecord](../../../docs/contracts/entities/course.md#planversionrecord) | weights and maximum points of the modules | Stored |
| [LastPlaceRecord](../../../docs/contracts/entities/course.md#lastplacerecord) | `openedAt` | Stored; written by Task 12 |
| [DiagnosticRecord](../../../docs/contracts/entities/learner.md#diagnosticrecord) | the end of the recipient's diagnostic | Stored; written by Tasks 15 and 43 |
| [CourseListPage](../../../docs/contracts/entities/course.md#courselistpage) | `items`, `total`, `offset`, `limit`, `hasMore`, `unreadable` | Derived, one snapshot of the memory. `unreadable` ([UnreadableCourse](../../../docs/contracts/entities/course.md#unreadablecourse): `courseId`, `title` or `null`, `problem`) comes with every page and is not in `total` |
| [CourseListItem](../../../docs/contracts/entities/course.md#courselistitem) | `title`, `shortDescription`, `icon` (`null` is the common icon), `section`, `metrics`, `counts`, `canContinue`, `awaitingDiagnostic`, `currentLesson`, `lastActivityAt`, `createdAt` | `courseId`, `title`, `shortDescription`, `createdAt` stored, the rest derived. The row does not show the last two, which are for the order, nor `shortDescription` and `counts`: with them «О курсе» opens at once |
| [CourseCounts](../../../docs/contracts/entities/course.md#coursecounts) | `modules`, `preparedModules`, `preparedLessons`, `preparedSteps` | Derived from the plan and the prepared modules (COURSE-36) |
| [CourseMetrics](../../../docs/contracts/entities/common.md#coursemetrics) | `progressPercent`, `score`, `maxScore`, `preparedMaxScore`, `passThreshold`, `passed`, `thresholdReachable` | Only `passThreshold` is stored. One server function calculates the metrics for every operation; this Task covers a course without marks and attempts (0% and 0 points) and passing by PASS-04. Task 11 adds progress, Task 21 the points, Tasks 25 and 26 the change of the threshold and the counting rule |
| [CurrentLesson](../../../docs/contracts/entities/course.md#currentlesson) | `lesson`, `completedSteps`, `totalSteps`, `nextLessonTitle` | Derived from the last place (POS-14); if that step was removed, the lesson where «Продолжить» leads (POS-18). `null` without an opened step or when «Продолжить» leads to the program: the card then has no lesson line. When the lesson is done, the card keeps it and shows «Следующий урок: …» instead of the number of steps. `null` until Task 12 stores a place |
| [ChangeEvent](../../../docs/contracts/conventions.md#потоки) | `cursor` (`epoch`, `sequence`), `topic`, identifiers | In memory, the last 1 000 events; gone after a restart |
| View, query, page, chosen course | — | In the memory of the window, one for all copies of the tab. Task 12 stores the last course |

## Contract

| Operation | Called by | Input: limits and defaults | Output | Errors | Side effects and repeat |
| --- | --- | --- | --- | --- | --- |
| `listCourses` | Panel of the owner, RPC | All optional. `section`: `in-progress` or `completed`, default both. `hasActivity`: boolean, default no filter. `search`: up to 200 characters after trimming, default none. `sort`: `library` or `-lastActivityAt`, default `library`. `offset`: integer from 0, default 0. `limit`: integer 1–50, default 5 | [CourseListPage](../../../docs/contracts/entities/course.md#courselistpage) | `dsh-learn/invalid-input`: a limit is broken; the value is not adjusted. `gateway/input-invalid`: unknown `section` or `sort`. `dsh-learn/storage-unavailable`: the store is not open; no partial list, the panel shows the error of the view | None. A read, safe to repeat |
| `watchChanges` | Panel of the owner, one RPC stream per window | `after`: required, the last handled `cursor` or `null` for the first connection; `epoch` not empty, `sequence` an integer from 0 | A sequence of [ChangeEvent](../../../docs/contracts/conventions.md#потоки), first `opened` with `resumed` | `dsh-learn/invalid-input`: a malformed cursor; connect again with `null`. An outdated cursor is not an error: `opened` with `resumed: false` | None. Opens also when the store cannot be read. Two panels hold two streams |

Full descriptions, the source of truth: [`listCourses`](../../../docs/contracts/reading.md#listcourses), [`watchChanges`](../../../docs/contracts/reading.md#watchchanges).

**List of courses.**

- **Requests of the views:** cards: `section: 'in-progress'`, `hasActivity: true`, `sort: '-lastActivityAt'`, `limit: 2`. «Прохожу сейчас» and «Прохожу»: `section: 'in-progress'`. «Завершены»: `section: 'completed'`. «Все курсы»: no `section`. All but «Моё обучение» also send `search`.
- **Filters,** joined by "and": `section` equals the calculated section; `hasActivity: true` means that `lastActivityAt` is set, `false` that it is not. There is no other filter.
- **Search:** contains, in `title` only, without regard to case, `ё` equal to `е`, both strings in the form NFC, edges trimmed, `%`, `*` and `.` taken literally. An empty string means no search.
- **Order `library`** (default): without `section` first `in-progress`, then `completed`; then the later of `createdAt` and `lastActivityAt`, newest first; then `courseId` ascending. **Order `-lastActivityAt`:** newest first, `null` last, then `courseId` ascending, sections not grouped.
- **Pages:** `total` counts after filter and search. `hasMore` is `offset + items.length < total`. An `offset` at or behind the end returns the last page with its own `offset`, `floor((total − 1) / limit) × limit`; with `total: 0` it returns `offset: 0` and no items. The pager appears only when `total` is greater than `limit`.
- **Empty answer:** with `search` nothing was found; without `search` and `section` the library is empty; without `search` but with `section` only this view is empty, and a second request with `limit: 1` says whether the library is.
- **Unreadable courses** come in `unreadable`, on every page and whatever the filter and the search. The other courses, `total` and the pages are not affected.
- **For «О курсе»:** the panel keeps the row from which the page is opened. While `getCourse` loads, the page shows the title, `shortDescription` and the tabs; when the first load fails, also `counts` and `metrics`, with an error in place of the description. [Task 06](06-course-about.md) builds the page and [its states](../../../docs/contracts/reading.md#состояния-страницы-о-курсе).
- Filter and search run before full items are built; texts and files are not read for a list.

**Stream.** The panel opens the stream, waits for `opened` and calls `accept()` on it, then reads. On `resumed: true` missed events follow; on `resumed: false` everything shown is read again. The library rereads its open page on `library`, `course`, `course-removed`, `lessons-opened`, `progress` and `opened` with `resumed: false`; requests for the same view are joined. An unknown `topic` is skipped and moves the cursor. Events carry identifiers and enumerations only: no titles, answers or points. This Task connects the announcement of [Task 60](60-write-and-recover.md) with the stream: a change of a course in force gives `course`, a new or removed course `library`. The events of other subjects are added by the Tasks that write them, through the same function.

**Used and extended operations.** None yet. Later Tasks fill fields of the answer without changing their names: 11, 21, 25 and 26 the metrics, 12 `currentLesson` and `lastActivityAt`, 43 `awaitingDiagnostic`.

## Dependencies

- Blocking: [Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on](01-dsh-interfaces.md) supplies the verified tab registration and the independence of panel and chat.
- Blocking: [Decide how course content and learning state are stored](02-course-storage-design.md) supplies the course record and its place in the profile.
- Blocking: [Build the package and the typed RPC foundation](45-package-rpc-storage.md) supplies the proven way of typed RPC, streams and errors.
- Blocking: [Write a course and recover after a failure](60-write-and-recover.md) supplies the reading of a course with its files, the announcement of a confirmed write and the sample course of the stand.
- Inherited: [Store courses safely](54-safe-storage.md) supplies the `dsh_learn` domain with the tables for reading a course and names the records that cannot be read.
- Related, not blocking: [Get help from the AI teacher in the chat](20-teacher-help.md) owns the main conversation of a course.

## Acceptance Criteria

- [ ] On the stand each view shows exactly the courses of its section and of this DSH profile, with the count, order, search and pages of the contract. With given answers of the server a passed course with unfinished material stands in «Завершены» with its true progress, and the place of «Продолжить» follows `canContinue`; no action without a target is shown. The stored results come with Tasks 11, 21, 25 and 26, the action with Task 12 (LIB-01–LIB-19, LIB-30–LIB-41, LIB-53).
- [ ] First load, page load, empty library, empty view, empty search, first error and page error are distinct and match the indexed boards at 300, 480, 640 and 1440 px where a board exists. Each request shows one loading indicator, a page load names the requested page, and a failed page keeps view, query and page number (LIB-22–LIB-28, NAV-46).
- [ ] Switching chats keeps view, query, page and the loaded list without a new request, choosing in the panel keeps the chat, and the panel has none of the excluded controls and sends nothing to the chat (scenario 13, LIB-04–LIB-08, LIB-57).
- [ ] A course that is added, changed or removed by another writer appears without an action of the learner, also after a lost connection and a restart of DSH. One unreadable course is named and leaves the others usable (LIB-33, LIB-46, LIB-50, COURSE-101).
- [ ] In base Light and Dark and in `dsh-claude-style` Light and Dark the panel is usable, essential borders, scales, state and focus indicators have at least 3:1 contrast, axe-core reports no violation, and the end of a long list is reachable by scrolling.

## Testing

- Service tests on a temporary store: sections at, above and below the threshold; order with equal times; search with `%`, with spaces and with `ё` for `е`; the page behind the end (11 courses, `offset: 10`, one deleted, answer `offset: 5`); limits; a damaged record and one of a newer plugin among readable courses; two profiles.
- Stream tests: first connection, resume with missed events, evicted cursor, new `epoch`, two breaks in a row with `accept()`. The last one and the real reconnection are unverified on a live DSH ([list of checks](../../../docs/contracts/README.md#что-проверить-на-работающем-dsh)): prove them on the stand.
- Two copies in one window: one stream, one request, the same view; hidden copies read nothing after an event and read once when shown; a copy that is mounted again shows the same state.
- Component tests through `apply(ctx)` with fake Client services and the real DSH components: views, paging, late answers, errors, keyboard and focus, excluded controls, an installed course that waits for the diagnostic.
- Package test: the archive holds the generated `./typert` and `./remote` with both operations, and the installed panel calls them.
- On the disposable stand: two courses and two chats in both directions; `scope` and `visible` as the tab receives them; DSH without Better Sidebar starts and shows no tab, and the sign is right in the five cases of Scope; then `pnpm run stand:browser <chrome>`. Compare with the Light snapshots and the Dark tokens of DESIGN.md; no full Dark captures exist. Run `pnpm run check`.

## Out of Scope

The course description belongs to [Open a course's About page](06-course-about.md), the way back to the last step to [Continue where the learner left off](12-continue-where-left.md). Creating, changing and deleting courses starts with [Give the agent tools to read and change courses](13-agent-course-tools.md). The agent has its own list with drafts, `learn_course_read:list`. Sharing, a catalogue and an archive of courses are not product requirements.

## Comments

- 2026-12-26 — Claimed in `dsh-learn-roadmap-05` on `task-dsh-learn-roadmap-05`, from `9ba40665e77537d2d0c252779aabb1fd8637b1fa` (`origin/main`).
