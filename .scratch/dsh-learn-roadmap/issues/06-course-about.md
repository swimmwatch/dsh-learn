# 06: Open a course's About page

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 05

**Issue:** #34

**Status:** resolved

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

## Preparation

### Facts from the project

- **Product boundary.** [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа) (lines 242–267) and [§11, scenarios 10, 13, 15 and 17](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (lines 437–445) keep the personal library profile-local, the course selection independent of the chat and workspace, and results and rules read-only. Opening About neither changes the course or the chat nor writes the last open step; it needs no confirmation. The diagnostic happens in the learner's chosen chat. Opening About without a library row uses the course header, not another course's list data.
- **Navigation and ownership.** [ABOUT-01–05](../../../docs/business-logic/library-and-navigation.md#L168-L185), [Task 07](07-course-program.md#L31-L41) and [Task 12](12-continue-where-left.md#L31-L36) establish the handoff: the title eventually opens About regardless of merge order; before 06, 07 can take it to the program. The three program controls all use one destination once 07 provides it. «Продолжить» requires both eligibility and the actual action from 12. «К курсам» restores the library view, query, page and source row/card focus while that control still exists. On deletion use the refreshed library, not the vanished control. [Window contract](../../../docs/contracts/conventions.md#L550-L574): screen, course, library selection and in-flight reads belong to one browser window; focus and scroll belong to the tab copy. Resizing keeps the course, scroll and focus; copies in one window share the read, other windows do not.
- **Merged client baseline.** [Client composition](../../../packages/learn/src/client/index.ts#L21-L40) already owns one `LibraryWindow` and one `watchChanges` subscription; [window selection](../../../packages/learn/src/client/library/window.ts#L139-L190) keeps the library inputs and currently sets only the `courseId`, with no About route yet. [Watch adapter](../../../packages/learn/src/client/watch-changes.ts#L10-L21) currently omits `preparation` from list topics and [keeps the affected course only for removal](../../../packages/learn/src/client/watch-changes.ts#L82-L86). Retain the identity needed by About without a second stream. [Stream contract](../../../docs/contracts/reading.md#L19-L57) uses ordered replay, and a fresh `opened` (`resumed: false`) means reread what is shown, not trust old data or poll. For About, `course`, `preparation`, `progress` and `lessons-opened` refresh only the matching course; `course-removed` closes it. Join same-course reads; ignore stale intent and late replies after navigation or removal. Keep the last good view during background refresh; a same-number newer read can contain new metrics or captions, as in [07](07-course-program.md#L87-L89).
- **Server and data boundary.** [TD §4.1](../../dsh-learn/technical-design.md#41-принято-resthttp-и-rpc-по-назначению) (lines 127–140) and [architecture](../../../docs/ARCHITECTURE.md#L85-L101) put `getCourse` on the existing typed panel RPC, with one required active-course UUID, separate wire and stored shapes, and no new service, HTTP path or store. The existing [course record](../../../packages/learn/src/host/library/storage/course-record.ts#L10-L39) and [course fields](../../../packages/learn/src/host/library/storage/course-fields.ts#L5-L17) already hold the nullable five-part description, short description and rules. [CourseView, counts and topics](../../../docs/contracts/entities/course.md#L667-L713) and [metrics](../../../docs/contracts/entities/common.md#L1150-L1163) define the response from one confirmed state and its `changeNumber`. Use the 05 projection's [shared facts and calculations](../../../packages/learn/src/host/library/model.ts#L74-L126): count all plan modules and count lessons and steps only in published compositions. Use the existing diagnostic facts. Do not copy the full record, sources, plan history, learner summary, conversations or package provenance into the panel response.
- **Shared read and publication.** [Task 54's register](../../dsh-learn-roadmap-54/map.md#L60-L72) and [ADR 0001](../../../docs/adr/0001-course-storage-and-recovery.md#L3-L11) supply the ready profile store, strict record classification, the deciding record and post-confirmation invalidation from 60/05. A writer queue alone is not proof of an atomic read: project from the currently confirmed plan/composition pointers and the same snapshot. [Task 13](13-agent-course-tools.md#L105-L140) owns agent updates/deletion and its separate read view (including drafts); share only identical facts and rules, not agent fields or actions. The `course` and `course-removed` events that 13 specifies for confirmed changes match the panel contract. Task 07/13 share `ModuleView`; About needs only `CourseTopic`. This handoff is based on the published Task files, not parallel branch contents.
- **Loading and errors.** [Reading contract](../../../docs/contracts/reading.md#L270-L319) and [Task 06 states](#business-logic): initial load keeps known header and available tabs, using one skeleton for the summary/description. A retryable failure, including a lost connection, shows «Описание не загрузилось» and «Повторить загрузку». The first failure keeps the row summary if available; a refresh failure keeps the last successful response. Retry reads the same course. `description: null` is successful absence, not failure; empty individual sections have no heading. For `course-not-found` or `course-deleting`, return to the library, show the matching LIB-43 message and reread the list. [Common errors](../../../docs/contracts/conventions.md#L207-L220), [persistence](../../../docs/contracts/entities/persistence.md#L80-L99) and [architecture](../../../docs/ARCHITECTURE.md#L116-L123) distinguish retryable `storage-unavailable` from `content-unavailable` for a required damaged/newer record: name the affected course, no retry for that condition, prompt a plugin update for `record-newer`. The wording «Запись не читается» in the operation's storage-error row does not override the shared distinction.
- **Visual evidence.** Opened all 11 available Light 2295 exports for the 12 [LIB-ABOUT states](../screens.md#L5-L22). At 300/480/640 the header, tabs, summary and description/error stack vertically; at 1440 the course navigation is on the left, description/error in the middle and summary on the right. The board heights describe content, not the scroll viewport; 300/480/640/1440 are samples of container width, not breakpoints. The 480 ready export has no text: take its geometry from 480 and the text reference from the 640 ready board. Wide loading is indexed but not exported. The loading prototype strip is not UI. Opened C-02, C-05, C-08, C-10, C-13 and C-14 as button/focus, feedback, status, tab, result and Markdown references; the About boards determine this page's layout. [DESIGN](../../../DESIGN.md#L225-L243), its [components](../../../DESIGN.md#L296-L350), [responsive rules](../../../DESIGN.md#L375-L377) and [the theme notes](../../design-remaining-2084/design-verification-current.md#L5-L12) require semantic roles and the host/theme font, not fixed Light values. No full-screen Dark references exist; later check the actual page in base and `dsh-claude-style`, Light and Dark, including keyboard focus, essential borders, wrapping and scroll.

| Width | Ready board | Loading board | Description-error board |
| --- | --- | --- | --- |
| 300 | `cce83b1c-a731-8066-8008-f1042ed81b2c` | `f66d7d1d-7e5f-802a-8008-f3095a3fd23a` | `cce83b1c-a731-8066-8008-f1042ed81b6e` |
| 480 | `6355b972-e08b-8059-8008-f104ef885052` (geometry) | `f66d7d1d-7e5f-802a-8008-f30a5755283b` | `6355b972-e08b-8059-8008-f104ef885094` |
| 640 | `6355b972-e08b-8059-8008-f1051e8c6755` (text reference) | `f66d7d1d-7e5f-802a-8008-f30b265b4dc2` | `6355b972-e08b-8059-8008-f1051e8c6797` |
| 1440 | `f8154918-27cf-80ee-8008-f1980f3efcbe` | [`bb65c48f-7d07-8089-8008-f30e7f45a928`](../../design-preparation-2026-11-17/handoff-state-index.json#L86101-L86108) (index only) | `f8154918-27cf-80ee-8008-f1980f3efd14` |

### Decided by Dot

- **Read-only and active only (ABOUT-05/10, Q37).** Keep the learner's last place untouched: opening About is not opening a step. Keep drafts in the chat and out of the panel until the plan is agreed, so ABOUT-10 does not create a second UI state. This follows the [Q37 recommendation](../../../docs/business-logic/owner-questions.md#L207-L213) already applied in [Task 05](05-course-library.md#L179-L189), not a new owner approval.
- **Module captions (Q39, ABOUT-12).** Use text beside each topic without controls. Show «Не подготовлен» for work not started or still queued, «Подготовка» while running, «Подготовка остановлена» and «Ошибка подготовки» for those outcomes, and no caption for prepared content. Visibility of the status is approved; the placement is the reversible [Q39 recommendation](../../../docs/business-logic/owner-questions.md#L223-L229). The task and the [module rule](../../../docs/business-logic/plan-and-modules.md#L296-L312) settle the board's misleading «готовится» for unstarted modules.
- **Description and figures (ABOUT-13/14, COURSE-35/36).** Keep the section headings only for nonempty stored Markdown; topics always come from the plan in its order. Use the existing description area for «Описание пока не добавлено», with summary, topics and real program controls retained. A package may lack a description, and changing readiness would stale any numbers in sample prose, so only the summary uses current derived counts. Do not rewrite stored prose or copy the example readiness numbers. See [ABOUT rules](../../../docs/business-logic/library-and-navigation.md#L193-L205) and [COURSE rules](../../../docs/business-logic/course-structure.md#L375-L380).
- **Threshold and diagnostics (ABOUT-15, LIB-48/54–56, PASS-13).** Use the existing summary and C-13 roles, not a new screen. Show the plan threshold against its maximum, earned points and the formal result; show material progress separately. Equality counts as passed even with unfinished material, and 100% material alone does not pass. When the current prepared maximum cannot reach the threshold, the PASS-13 line replaces the ordinary unmet result using the course's numbers. A course awaiting diagnosis can still open About; show the LIB-56 how-to text without opening or writing to chat and with no «Продолжить». This preserves [PRD §11, scenario 17](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (line 445), [passing rules](../../../docs/business-logic/attempts-scores-progress.md#L184-L195) and [RCPT-20](../../../docs/business-logic/course-sharing.md#L281) without making new actions or interpreting illustrative numbers as defaults.
- **Localize read failures (COURSE-101, LIB-43).** Preserve other courses and the user's data; do not map bad records to an empty description or offer a pointless retry. Reuse 05's typed error boundary. Return to the preserved library state on removal, with 05's last-valid-page behavior if the old page ceased to exist. Do not add a cleanup call or a confirmation to About.
- **Markdown and visual gaps.** The first of 06/08 provides the shared safe Markdown path; prefer the native text component and only the adaptation the product needs. For 06, raw HTML and script source stay inert, visible text as required by its test, not silently discarded. [Task 08](08-text-step.md#L37-L39) describes the native renderer's planned default, not permission to change the About outcome; hand off the common rendering path, not a second renderer. Use the [safe link boundary](08-text-step.md#L92): HTTP(S) links only, other schemes as text. For wide loading follow the indexed state, wide header and the closest captured skeleton, and do not claim pixel parity. The missing-description, diagnostic and threshold variants use existing page components as the Task directs. This follows the already [accepted Task 05 visual baseline](05-course-library.md#L181-L189), without a new layout, a new capability or a request for new exports.
- **Evidence boundaries.** Use owned fixtures, typed service substitutes, temporary storage and the existing composed Client/Host seams. The [Task 60 fixture](60-write-and-recover.md#L34-L37) is synthetic and unpublished; use it for the later product check, not a model or learner data. Verify our projections, focus, request/invalidation behavior and rendered output; [AGENTS.md](../../../AGENTS.md#L68-L76) excludes new trials of dependency behavior. The [glossary](../../../GLOSSARY.md#language) already distinguishes course points, progress and formal passing (lines 107–117) and defines the library (lines 143–145). ADR 0001 covers the durable boundary; no glossary or ADR change is needed.
- 2026-12-27 — **Product-check method after repeated failures.** Keep the ordinary sandboxed browser and existing sample publication. Diagnose using the saved output from the previous attempts; use an isolated transform cache, short disposable temp root and the same pinned Claude theme as Task 07. Separate the native theme actions in the report rather than extending the overall timeout or adding a runner. After interruption, compare the exact tested source and finish only the offline gate; do not repeat the successful browser scenario.

### Owner answers

- 2026-12-26 — Keep preparation separate from specification and implementation. About is read-only and uses native project seams and owned fixtures. Follow the documented reversible Q37/Q39 recommendations without reopening them; keep later actions hidden until available. No further owner decision was needed for this step.

## Comments

- 2026-12-26 — Claimed dsh-learn-roadmap-06: Open a course's About page, on `task-dsh-learn-roadmap-06`.
- 2026-12-26 — Recorded the preparation, source reconciliation and navigation handoff. No new glossary entry or ADR.
- 2026-12-26 — Recorded the [specification](../../dsh-learn-roadmap-06/spec.md) with the agreed test seams and scenario and screen trace. No ticket plan yet.
- 2026-12-27 — Reserved disposable stand port `43184` for this Task. The first ordinary activation, for [Group 2](../../dsh-learn-roadmap-06/issues/02-read-confirmed-summary.md#comments), passed and the stand was stopped. Keep this reservation for later authorized disposable checks.
- 2026-12-27 — [Group 4 and final code review](../../dsh-learn-roadmap-06/issues/05-fit-and-verify-about.md#comments) complete; all five implementation tickets resolved, no critical or major findings. The Task stays claimed for step 6, the ordinary product check; installed visual and accessibility evidence is not yet available.
- 2026-12-27 — [Product check](../../dsh-learn-roadmap-06/map.md#product-check-outcome) passed: ordinary Playwright on the exact source now recorded as `2dae9d3de6c6e4c1d37d9ec6f6c628240d384eff`, four widths in both themes/skins, one confirmed fixture change observed in two windows, no page/axe errors, and the full local check completed after recovery. Long prose and non-ready visual states were not exercised on the installed panel. Stand stopped and reset; Task remains `claimed`. No pull request or merge.
- 2026-12-27 — Resolve through [PR #129](https://github.com/swimmwatch/dsh-learn/pull/129), closing #34. Base `16149e7ebfb8b67651523cc5ce13a5b59fb2264b` already contains Task 07 and was integrated before the successful product run; no new main change or conflict at step 7. All five tickets are resolved. [Final review and targeted recheck](../../dsh-learn-roadmap-06/issues/05-fit-and-verify-about.md#comments) left no critical or major findings. The [accepted product result](../../dsh-learn-roadmap-06/map.md#product-check-outcome) and its live visual limits stand; no browser rerun on unchanged behavior. Task 08 retains the Markdown literal-copy limitation.
- Before opening the PR, frozen install, `pnpm run check`, `pnpm run check:package` and `git diff --check` all exited 0 at `c24d3513e6855792571fcecf078a431f555535e4`: 1,514 passed, three skipped, 3,075/3,075 branches, and 47/47 offline. The first `/tmp` run failed with a quota error; the unchanged tree passed with a short, isolated temporary directory. The exact final PR head must pass the same local gates plus commit/title and changelog checks before merge. CI is off; macOS and Windows: not run. Lasting-stand update is a separate step.
