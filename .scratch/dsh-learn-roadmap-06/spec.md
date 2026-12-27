# Task 06: Open a course's About page

**Status:** ready-for-agent

**Source of scope:** [Task 06](../dsh-learn-roadmap/issues/06-course-about.md) and its [accepted preparation](../dsh-learn-roadmap/issues/06-course-about.md#preparation) at `8e1823372a0a063f809bbe97246b94e0b887c2f8`. The Task remains `claimed`. This is a specification, not a ticket plan.

## Problem Statement

The learner can find a personal course in the library but cannot see what it teaches, who it is for, what is already prepared, or how the agreed threshold relates to their points and progress. They should be able to read this information and return to the same part of the library without interrupting their conversation or changing their last open step.

## Solution

In the existing DSH Learn tab, open «О курсе» from a course title or its «О курсе» action. Show the course header, the summary «В курс входят», sections of the description, and the topics of the current plan. Present course points, the formal pass result and material progress separately. Keep the page read-only and current with confirmed changes. Distinguish loading, unavailable content and a course that simply has no description. Return to the same library selection and focus. Show program and continuation controls only when their actual destinations exist.

## User Stories

1. As a learner, I want to open About from the course title or «О курсе» on a library row or card, so that either entry shows the same personal course instance.
2. As a learner, I want «К курсам» to restore my library view, query, page and source row or card focus, so that I can pick up where I was browsing.
3. As a learner, I want panel navigation and switching chats or workspaces to leave one another alone, so that reading About does not change my chat, course data or last open step.
4. As a learner, I want «Содержание», «Содержание курса» and «Подробная программа» to open the same program for this course when it exists, so that no control leads to a placeholder.
5. As a learner, I want «Продолжить» only when this course is eligible and the action exists, so that the page never promises a step it cannot open.
6. As a learner, I want the title, optional short description and course icon or common icon, so that I can recognize the course as soon as the page opens.
7. As a learner, I want to read the description, outcomes, intended audience, prerequisites and learning flow, so that I know what to expect from the course.
8. As a learner, I want empty sections omitted and «Описание пока не добавлено» only when the course has no description, so that I can distinguish missing prose from a failed read and still see the summary, topics and available program controls.
9. As a learner, I want headings, lists, emphasis and safe links in the description, with raw HTML and scripts visible as inert text, so that the introduction is readable without executing or hiding the raw source.
10. As a learner, I want the total plan modules and the prepared module, lesson and step counts, so that I can tell what is available without counting unused or unpublished material.
11. As a learner, I want all topics in plan order and a plain caption for unstarted, queued, running, stopped or failed preparation, so that I can tell what is ready without starting work from the page.
12. As a learner, I want to see the agreed threshold against the full plan maximum and my earned points without editing them, so that I know what the course expects and where I stand.
13. As a learner at or above the threshold, I want «Формально пройден» beside my actual material progress, so that passing does not hide unfinished work or imply mastery.
14. As a learner below the threshold, I want to know whether it remains reachable in the prepared modules, so that «Порог пока не достигнут» is distinguishable from a threshold I cannot reach yet.
15. As a recipient of an installed course, I want to open About while awaiting diagnosis, so that I can read the course and see how to continue in my chosen chat without an automatic chat action.
16. As a learner, I want one loading indication and the known header and available tabs, so that a slow read does not look like missing content. If there was no library row, I want the course header used instead of unrelated data.
17. As a learner, I want a retryable first failure to preserve the available library summary and retry this same course, so that I do not lose context when storage or the connection is unavailable.
18. As a learner, I want a refresh to leave the last successful view in place, including when a retryable refresh fails, so that I can keep reading and retry without a flash of empty content.
19. As a learner, I want a damaged or newer required record distinguished from a failed connection, with update guidance for newer data, so that I am not asked to retry blindly or shown a false empty description.
20. As a learner, I want the displayed course to refresh after a matching confirmed change or a reconnect that needs a fresh read, so that I do not need to reload the panel manually.
21. As a learner who switched courses or returned to the library, I want late replies ignored, so that a closed course cannot reclaim the screen.
22. As a learner whose course was removed or is being deleted, I want the refreshed library and the relevant explanation, so that I do not remain on a vanished page or focus an absent control.
23. As a learner using multiple tab copies or windows, I want one read shared by copies of the same window and independent course choices in other windows, so that changing chat does not start over or change another window.
24. As a learner, I want the same About page to fit the available panel width and preserve my scroll and focus on resize, so that long titles, topics and descriptions remain reachable.
25. As a keyboard or theme user, I want usable navigation, distinct states and visible focus in base and `dsh-claude-style` Light and Dark, so that I can read and navigate without depending on color alone.

## Implementation Decisions

**D1 — Read-only native contract.** Add only [`getCourse`](../../docs/contracts/reading.md#getcourse) to the existing owner-accessible panel RPC. Use native access and shape handling, validate the required course UUID before repository access, and keep the wire view separate from stored records. Address only an `active` course in the current profile, including a recipient awaiting diagnosis. Return a [`CourseView`](../../docs/contracts/entities/course.md#courseview) with the header, nullable description, icon reference, section, counts, metrics, read-only rules, topics, diagnostic/continuation flags and `changeNumber`. No sources, plan history, learner summary, conversations or package provenance. Do not write to the course, last place or chat. Opening, refreshing, retrying and returning need no confirmation. See [PRD §8.1](../dsh-learn/prd.md#81-библиотека-и-беседа) (242–267), [TD §4.1](../dsh-learn/technical-design.md#41-принято-resthttp-и-rpc-по-назначению) (127–140), ABOUT-04/05/10/11 and Q37.

**D2 — One confirmed state, shared facts.** Follow [Shared mechanisms](../../docs/ARCHITECTURE.md#shared-mechanisms), [Task 54's adaptation register](../dsh-learn-roadmap-54/map.md#adaptation-register) and [ADR 0001](../../docs/adr/0001-course-storage-and-recovery.md#публикация-и-восстановление). Reuse the ready profile store and its classification of stored records. Read the deciding CourseRecord and its current plan/composition pointers as one confirmed snapshot; the existence of a writer queue does not itself make a multi-record read consistent. Reuse 05's count, metrics and recipient diagnostic facts. Keep course rules in their existing owner, not a second store, query framework, projection of the same rules in Client, or new write path. Count all plan modules; count prepared modules, lessons and steps only from compositions in force. With no prepared module, the three prepared counts are zero and all plan topics remain. Task 13 can share authoritative facts but owns agent operations and its separate view, not the panel. Its confirmed course update/removal invalidates About through the same stream; 06 does not own its writers or the `ModuleView` shared by 07 and 13.

**D3 — Summary, topics and description.** Use [ABOUT-06–15](../../docs/business-logic/library-and-navigation.md#22-правила), [COURSE-35/36](../../docs/business-logic/course-structure.md#L379-L380), [module captions](../../docs/business-logic/plan-and-modules.md#готовность-и-подпись-модуля) and the [formal-pass rules](../../docs/business-logic/attempts-scores-progress.md#порог-и-формальное-прохождение). Keep five description sections in order: «О курсе», «Чему вы научитесь», «Для кого этот курс», «Начальные требования», «Как устроено обучение». Skip each empty section and its heading. `description: null` shows «Описание пока не добавлено»; «Темы курса» always comes from the current plan, without filtering or paging. Show «Подготовлено … из … модулей» and label the lesson and step counts as prepared, using actual counts rather than the board's illustrative numbers or invented readiness text in the description. At a topic, display `not-prepared` as «Не подготовлен» (including queued), `preparing` as «Подготовка», `preparation-stopped` as «Подготовка остановлена», `preparation-failed` as «Ошибка подготовки», `none` as no caption. Q39 adds no topic actions. Show «Порог зачёта» as threshold/full plan maximum, points, formal result, and a separate progress measure from the canonical response. Equality passes; incomplete progress does not undo a pass, and 100% studied does not give one. For a course below threshold show «Порог пока не достигнут» unless `thresholdReachable` is false. Then show «Прохождение пока недостижимо: в подготовленных модулях … баллов, порог …» using `preparedMaxScore` and `passThreshold`; when it becomes reachable, remove that explanation. No edit control.

**D4 — Navigation and window memory.** Extend the existing Task 05 window owner and keep the approved [window/copy contract](../../docs/contracts/conventions.md#панель-копии-вкладки-и-окно). Share selected screen, course, library selection and in-flight read across copies; keep scroll and focus with the initiating copy. Preserve the existing library view, query and requested page on entry. Return via «К курсам» to the source row or card control if it still exists; if removal made the page invalid, use 05's last-valid-page behavior. Course title always belongs to About once 06 lands; if 07 shipped first, replace its temporary title-to-program entry. If 06 ships first, 07 connects the three gated controls later without taking over the title. All three target the same course program, including from the error state where applicable; hide the controls and omit instructions to use them while that program is unavailable. Use «Продолжить» only when 12 supplies the action and the existing eligibility result permits it. Use the common icon until the file route from 08 is available. Apply [LIB-55/56](../../docs/business-logic/library-and-navigation.md#12-правила) and [DIAG-34](../../docs/business-logic/onboarding-and-diagnostic.md#диагностика-вне-нового-курса): `awaitingDiagnostic` leaves About available and sets `canContinue` false; show the chat instruction naming the course («Не знаю» is a valid answer). No launch button or message sent to chat.

**D5 — One request lifecycle and typed outcomes.** Follow the existing `watchChanges` cursor and accepted opening; consume post-acknowledgement invalidations emitted after the writer's queue scope releases. Refresh the displayed course for its `course`, `preparation`, `progress` and `lessons-opened` events, and reread it on `opened` with `resumed: false`; preserve ordered replay on `resumed: true`. No polling, second stream, event journal or new writer. Coalesce reads of the same course within the window; keep one loading indicator for the initial request. Ignore replies superseded by navigation, removal or a newer accepted read; do not regress `changeNumber`. A current response with the same `changeNumber` can still update metrics and captions. Do not change the route or restart the read merely on a chat switch or resize. Use the [operation's states](../../docs/contracts/reading.md#состояния-страницы-о-курсе), [shared errors](../../docs/contracts/conventions.md#общие-коды) and COURSE-101, LIB-43 and NAV-46:

| State or condition | Observable outcome |
| --- | --- |
| First read pending | Known title and short description from the row, plus available tabs; one skeleton for the still-loading summary/description. Without a row, use the known course header; do not invent summary values. |
| First read succeeds | Show the course described in D3, including the distinct successful no-description state when appropriate. |
| First read fails transiently | `storage-unavailable` or a lost connection: «Описание не загрузилось» and «Повторить загрузку»; retain header, available tabs and the summary from the matching row if present. Retry uses the same course ID. |
| A confirmed change causes a read | Keep the prior page until a current successful response replaces it. On a retryable failure, keep the prior page and show the error and retry. |
| Required record unusable | `content-unavailable`: state that the course cannot be read, use update guidance for `record-newer`, and do not offer Retry for either `record-damaged` or `record-newer`. Do not show the no-description state or affect other courses. |
| Course deleted, missing, a draft, or deleting | `course-removed`, `course-not-found` or `course-deleting`: leave About, show «Курс не найден или уже удалён» or «Курс удаляется», and refresh the library. Late responses cannot reopen About. |

**D6 — One safe Markdown path.** Prefer the native text component and the smallest needed product adaptation. The first of Tasks 06 and 08 supplies the shared safe path and the second reuses it; About must show raw HTML and script source as visible inert text, even if the native path would drop it. Headings, lists and emphasis render as Markdown; only HTTP(S) links are actionable and other schemes remain text. Do not interpret raw HTML as DOM, execute scripts, add lesson media or provide an alternative arbitrary rendering surface. Use the [Task 08 rendering scope](../dsh-learn-roadmap/issues/08-text-step.md#scope) (39, 52–56, 92) for the shared safety boundary without adopting its lesson features.

**D7 — Existing page composition.** Follow [LIB-ABOUT](../dsh-learn-roadmap/screens.md#screen-groups), the [design package](../design-remaining-2084/coding-agent-current/README.md#что-читать) and [DESIGN](../../DESIGN.md#components). Preserve layout, density and geometry at the available panel width: stacked content at the narrow references, left navigation and separate description/error and summary columns at the wide reference. Board width is not a breakpoint; board height is not a viewport. Keep wrapping, scroll and keyboard focus; use semantic host theme roles, the host font, existing native components and scoped localization. C-02/C-05/C-08/C-10/C-13/C-14 are component references, not extra product screens. No prototype strip. Use the existing summary and text/status components for unpictured threshold, missing-description and diagnostic states. See the [screen trace](#lib-about-screen-trace) for the textless 480 ready export, index-only 1440 loading and missing Dark exports.

## Acceptance Criteria

| ID | Observable requirement | Stories; decisions |
| --- | --- | --- |
| AC1 | Opening from a row or card by title or «О курсе» shows the correct course, title, optional short description and common icon when the course icon is unavailable. «К курсам» returns to the previous view, query, page and triggering focus. | 1–2, 6; D4, D7 |
| AC2 | Opening, reading, refreshing and returning write nothing to course data, the chat or the last place; there is no confirmation, authoring, draft or diagnostic form. Chat/workspace changes do not replace the current course. | 3, 15, 23; D1, D4, D5 |
| AC3 | Without 07, hide the three program controls; with it, all three open the same course program and the title still goes to About. «Продолжить» never appears before 12 supplies it or when the course cannot continue. Available controls work with the keyboard. | 4–5, 25; D4, D7 |
| AC4 | A normal read shows only nonempty stored sections and ordered topics. The null-description variant keeps the summary, topics and available program controls and says «Описание пока не добавлено». Headings, lists, emphasis and HTTP(S) links work; other link schemes, raw HTML and script source are visible text, not actionable links or executable content. | 7–9, 11; D1, D3, D6 |
| AC5 | Check no, some and all modules prepared, including zero prepared lessons/steps and plan topics still visible. Counts and caption states come from the confirmed state, not the sample prose or unconfirmed work. There are no topic actions. | 10–11; D2, D3 |
| AC6 | The actual threshold/full plan maximum, points and material progress are distinct. At and above threshold show «Формально пройден» even with unfinished material; below a reachable threshold show «Порог пока не достигнут» even at 100% progress; use the PASS-13 explanation and real numbers below an unreachable threshold. | 12–14; D2, D3 |
| AC7 | An installed course awaiting diagnosis still opens About, shows LIB-56 naming the course and never offers «Продолжить» or starts a chat action, even when the ordinary continuation action is available. | 5, 15; D1, D4 |
| AC8 | First load uses one skeleton and keeps the known header/tabs. A first retryable failure keeps the available row summary; a retryable refresh failure keeps the last successful page. Retry reads the same course. Without a row the header path works. A damaged/newer required record is not a transient failure or missing description; it has no Retry, and a newer record has update guidance. | 16–19; D1, D5 |
| AC9 | Matching events and fresh openings reread once per equivalent pending request; unrelated events and stale replies do not replace the current page. A current equal-number read can change displayed facts. After removal/deletion, show the library and the correct notice, with the old view/query and last valid page. Copies share window reads; separate windows remain independent. | 20–23; D2, D4, D5 |
| AC10 | Layout and state treatments follow the available references at 300, 480, 640 and 1440 px, with the stated capture limits. Long titles/topics wrap; full text is reachable by scrolling. Resizing preserves course, scroll and focus. Base and `dsh-claude-style` Light/Dark are usable with keyboard, no axe-core violation and at least 3:1 contrast for essential borders and focus. | 24–25; D7 |
| AC11 | On the normal disposable configuration, the sample course opens through the real panel route. A confirmed Task 60 fixture change while About is open leads to a fresh `getCourse` reply with the new `changeNumber`; the learner can still return to the library. Do not expect a changed About label from a change only to lesson text. No real model or owner data is used. | 1–3, 10, 20; D1, D2, D4, D5 |

## Testing Decisions

Test externally observable DSH Learn behavior through the highest existing useful seam. Use independent expected values for our fields, codes, captions and user-facing result. One real normal integration per adapter shows that our call reaches the native owner and our code reads its success; other cases use controlled substitutes instead of proving library, Gateway, DSH, SQLite or browser behavior. The [Task's tests](../dsh-learn-roadmap/issues/06-course-about.md#testing), [Task 05 prior art](../../docs/ARCHITECTURE.md#worked-example-listcourses) and [What to test](../../AGENTS.md#what-to-test) already provide these seams. The paths below name the production owners to inspect and fix on failure; if implementation separates an owner into feature files, name the exact affected production file before running its test. Do not change a vendor, fixture or assertion to hide a product failure.

| Seam | Coverage and prior art | Own production file affected by a failure |
| --- | --- | --- |
| Typed service substitutes and temporary native store | Use the Task 05 service/projection and native snapshot patterns for exact counts/topics, full/partial/null description, readiness and thresholds, waiting, draft/missing/deleting and required damaged/newer records. Verify the one confirmed projection, no early read on invalid input and no course or last-place write; reuse 54/60 publication evidence instead of another process-crash test. AC2, AC4–AC9. | `packages/learn/src/host/library/model.ts` for common projection; `packages/learn/src/host/library/service.ts` for read acceptance; `packages/learn/src/host/index.ts` for ready store and snapshot wiring. |
| Existing composed Host/native RPC integration | One normal generated `getCourse` call through the existing native composition verifies our request and successful result. Observe typed mappings with substitutes; no native decoder trial or second transport. AC1, AC2, AC8. | `packages/learn/src/host/rpc.ts` for dispatch and failure conversion; `packages/learn/src/host/types.ts` for wire shape. |
| Client component seam through `apply(ctx)` | Use the existing composed-panel pattern, with controlled responses, events and target availability. Assert both entries, return and keyboard focus, reactive refresh/stale/removal behavior, initial/second read failures, no-row state, non-retryable content, diagnostic and threshold cases, visible inert Markdown and blocked link activation. Show one loading indicator and ensure no chat, course or last-place write. AC1–AC10. | `packages/learn/src/client/library/course-items.tsx` for row/card entry; `packages/learn/src/client/library/window.ts` and `packages/learn/src/client/watch-changes.ts` for read identity and invalidation; `packages/learn/src/client/panel.tsx` for composition of the About view and text, controls and state presentation. |
| Normal Playwright product check on the disposable stand, after implementation | Use the existing opt-in [Task 60 specimen](../dsh-learn-roadmap/issues/60-write-and-recover.md#scope) (line 37), its normal confirmed change while About is open, and the [documented browser run](../../README.md#test-stand), `pnpm run stand:browser <chrome>`. Observe the fresh reply on the existing panel read rather than adding an endpoint or expecting a change to the prose. Verify AC10/AC11 with the 11 Light references and Dark roles, not pixel parity where evidence is absent. Run `pnpm run check` when due in the implementation route; no added fixture channel, installed dependency trial, lasting stand, real model or owner data. | `packages/learn/src/client/panel.tsx` for layout, keyboard focus and content; `packages/learn/src/client/watch-changes.ts` and `packages/learn/src/client/library/window.ts` if the confirmed update does not reach the open view. |

## Out of Scope

- Program and lessons (07), lesson content and file serving (08), actual continuation and saving or restoring the last step or answer draft (12). This Task consumes available actions and hands off the shared Markdown path only.
- Creating, installing, editing, preparing or deleting courses; starting diagnosis; rendering, switching or writing to chat; changing rules, progress, points or attempts. Agent tools (13) use a separate view and do not supply a panel endpoint.
- A catalog, public course page, prices, enrolment, authors and reviews; new profile storage, transport, event journal, window controller or parallel Markdown renderer. No new design export, ticket, code, stand run, pull request or merge in this step.

## Further Notes

Vocabulary follows the [glossary](../../GLOSSARY.md#language), especially personal course instance, prepared module, course points, course progress, formal passing and library (59–65, 107–117, 139–145). [ADR 0001](../../docs/adr/0001-course-storage-and-recovery.md#публикация-и-восстановление) remains in force. Q37 and Q39 in [preparation](../dsh-learn-roadmap/issues/06-course-about.md#decided-by-dot) remain reversible recommendations, not new owner approvals.

### PRD §11 trace

Numbers are from [PRD §11 — acceptance scenarios](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (429–458). **In scope** means Task 06 delivers the stated About portion only; **boundary** means Task 06 displays, preserves, or deliberately does not perform what belongs to another task.

| Scenario | Task 06 coverage and trace |
| --- | --- |
| 1 — Personal plan from sources | Boundary: display confirmed topics, not authoring or source selection (stories 7, 11; D2–D3; AC4–AC5). |
| 2 — Initial diagnosis and plan | Boundary: draft courses stay out; no About forms or diagnostic launch ([course onboarding](../dsh-learn/onboarding.md#ход-онбординга); stories 3, 15; D1, D4; AC2, AC7). |
| 3 — Explicit module preparation | Boundary: show actual readiness, never start preparation from About (stories 10–11; D2–D3; AC5). |
| 4 — Opening prepared lessons | Boundary: route to the available program, not to lessons or prior-module gates (stories 4–5; D4; AC3). |
| 5 — Marking theory studied | Boundary: display current progress separate from points and reread on matching progress; no marking (stories 12–14, 20; D3, D5; AC6, AC9). |
| 6 — Explicit solution request | Out of scope: no solution request, teacher action or grading. |
| 7 — Deterministic or agent assessment | Out of scope: no submissions or marking; About only reads the results. |
| 8 — Attempt limits and technical failure | Out of scope: retry here is a read, never an attempt or limit change (D5; AC8). |
| 9 — Confirmed scoring-rule changes | Boundary: show the agreed threshold and resulting metrics, never change rules or ask approval for a read (stories 3, 12; D1, D3; AC2, AC6). |
| 10 — Workspace/chat independence and saved place | In scope for About navigation and no change of the saved place; restoring a step or answer draft is not here (stories 2–3, 20–23; D1, D4–D5; AC1–AC2, AC9). |
| 11 — Incomplete source reading | Out of scope: source reading and agent decisions are separate from unreadable course records. |
| 12 — New source versions and retained history | Out of scope: no source processing, rewrites or attempt history changes. |
| 13 — Chosen chat and read-only study panel | In scope for About in Better Sidebar, available navigation, current results and no write/chat action (stories 1–9, 12, 15–25; D1–D7; AC1–AC11; all `LIB-ABOUT` states). |
| 14 — Progress after completing steps | Boundary: present the supplied percentage separately from score; do not change completion or implement progress writers (stories 12–14; D2–D3; AC6). |
| 15 — Onboarding an installed course | In scope for viewing an installed course awaiting diagnosis and pointing to the chosen chat, not conducting onboarding (stories 5, 15; D1, D4; AC7; diagnostic variant below). |
| 16 — Export only ready courses | Boundary: list unprepared topics and prepared counts; no export or preparation action (stories 10–11; D2–D3; AC5). |
| 17 — Formal pass with incomplete material | In scope for About result, threshold, reachability and independent material progress (stories 12–14; D2–D3; AC6; ready states plus result variants below). No scoring or threshold writes. |
| 18 — Best/last attempt and retained history | Boundary: display the confirmed projection after a change, not the attempt history, evaluation or rule mutation (stories 12–14, 20; D2, D3, D5; AC6, AC9). |
| 19 — Recipient preferences and package sources | Out of scope: no shared packages, editing defaults, or source provenance in the panel response. |
| 20 — Quote from course into chosen chat | Out of scope: About does not quote or write a draft. |
| 21 — Formatting, regrading and new versions | Out of scope: no edits, version migration or regrading. |
| 22 — Provided link access and external search | Out of scope: rendered HTTP(S) links do not perform agent search, fetch course sources or transmit stored material (story 9; D6; AC4). |
| 23 — Opt-in execution environment | Out of scope: no environment choice, setup or real code runs. |
| 24 — Add an execution language | Out of scope: no installation, verification or management UI. |
| 25 — Confirm removal of a language | Out of scope: no environment mutation or confirmation. |
| 26 — Execution unavailable without spending attempts | Out of scope: About errors are read errors, not practice outcomes. |
| 27 — Declining the execution environment | Out of scope: no course generation or installation. |
| 28 — Compatible tests and checked reference solutions | Out of scope: no code assessment or runner tests. |
| 29 — Later environment changes or import | Out of scope: no import, environment changes or rewriting stored data. |
| 30 — Multi-platform setup and execution acceptance | Out of scope: no setup or execution acceptance; ordinary repository checks are separate. |

### LIB-ABOUT screen trace

These are the twelve states from the [indexed group](../dsh-learn-roadmap/screens.md#screen-groups) and the [preparation evidence](../dsh-learn-roadmap/issues/06-course-about.md#facts-from-the-project). Folder names refer to the Light 2295 capture batches documented in [Where the designs are](../dsh-learn-roadmap/screens.md#where-the-designs-are). Names and IDs identify the design state, not wire values or breakpoint numbers.

| Indexed state name | Board ID | Reference | Stories; decisions; acceptance |
| --- | --- | --- | --- |
| `01 Normal / Course 300 / About / Full content` | `cce83b1c-a731-8066-8008-f1042ed81b2c` | `V300-01` | 1–15, 24–25; D1–D4, D6–D7; AC1–AC7, AC10 |
| `Loading / about / 300 / page1` | `f66d7d1d-7e5f-802a-8008-f3095a3fd23a` | `V300-11` | 16, 23–25; D4–D5, D7; AC8–AC10 |
| `02 Errors / Error / about / description / 300 / Full content` | `cce83b1c-a731-8066-8008-f1042ed81b6e` | `V300-03` | 4, 17–18, 24–25; D4–D5, D7; AC3, AC8, AC10 |
| `01 Normal / Course 480 / About / Full content` | `6355b972-e08b-8059-8008-f104ef885052` | `V480-01` geometry only; use the 640 ready board for text | 1–15, 24–25; D1–D4, D6–D7; AC1–AC7, AC10 |
| `Loading / about / 480 / page1` | `f66d7d1d-7e5f-802a-8008-f30a5755283b` | `V480-05` | 16, 23–25; D4–D5, D7; AC8–AC10 |
| `02 Errors / Error / about / description / 480 / Full content` | `6355b972-e08b-8059-8008-f104ef885094` | `V480-03` | 4, 17–18, 24–25; D4–D5, D7; AC3, AC8, AC10 |
| `01 Normal / Course 640 / About / Full content` | `6355b972-e08b-8059-8008-f1051e8c6755` | `V640-01`; source of text for the 480 ready board | 1–15, 24–25; D1–D4, D6–D7; AC1–AC7, AC10 |
| `Loading / about / 640 / page1` | `f66d7d1d-7e5f-802a-8008-f30b265b4dc2` | `V640-14` | 16, 23–25; D4–D5, D7; AC8–AC10 |
| `02 Errors / Error / about / description / 640 / Full content` | `6355b972-e08b-8059-8008-f1051e8c6797` | `V640-03` | 4, 17–18, 24–25; D4–D5, D7; AC3, AC8, AC10 |
| `01 Normal / Course 1440 / About / Full content` | `f8154918-27cf-80ee-8008-f1980f3efcbe` | `V1440-01` | 1–15, 24–25; D1–D4, D6–D7; AC1–AC7, AC10 |
| `Loading / about / 1440 / page1` | `bb65c48f-7d07-8089-8008-f30e7f45a928` | Index only: wide header and nearest captured skeleton, no pixel comparison | 16, 23–25; D4–D5, D7; AC8–AC10 |
| `02 Errors / Error / about / description / 1440 / Full content` | `f8154918-27cf-80ee-8008-f1980f3efd14` | `V1440-03` | 4, 17–18, 24–25; D4–D5, D7; AC3, AC8, AC10 |

Unpictured conditions reuse those screen areas: no or partial description (stories 7–8; D3; AC4); threshold reached/not reached or not reachable (12–14; D3; AC6); awaiting diagnosis (15; D4; AC7); no row, refresh failure or unreadable course (16–19; D5; AC8); removal and return to the existing `LIB-LIST` (2, 21–22; D4–D5; AC1, AC9). `NAV-PROGRAM` remains Task 07's destination, not a Task 06 screen. Verify Dark and `dsh-claude-style` against semantic roles and the rendered app, not nonexistent full-screen Dark exports. The product fixture is scoped by AC11 and uses the same normal About route.
