# 80: Stabilize library search, pages and cards

**Stage:** Milestone 2: reading panel corrections

**Blocked by:** 79

**Issue:** #138

**Status:** claimed

**Sources:** [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа); [library states](../../../docs/business-logic/library-and-navigation.md#13-состояния-и-переходы), [list rules](../../../docs/business-logic/library-and-navigation.md#15-списки-отбор-поиск-порядок-страницы) and [list contract](../../../docs/contracts/reading.md#listcourses); [DESIGN.md](../../../DESIGN.md#responsive-behavior), [screen map and correction boundary](../screens.md#first-milestone-corrections), [design acceptance](../../../docs/agents/design-acceptance.md)

**Designs:** LIB-LIST, LIB-LOAD, LIB-ERROR, C-01, C-02, C-05, C-06, C-10, C-13

**Owns:**

**Shares:** PRD §8.1; screens LIB-LIST, LIB-LOAD, LIB-ERROR, C-01, C-02, C-05, C-06, C-10, C-13; rules LIB, ABOUT, NAV

**Tickets:** about 5.

## Context

The owner asked: «Давай сделаем так, чтобы пагинация не прыгала при переключении страниц» ([#100, C02](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8122296227)); «карточки с подходящими курсами сразу выводились» ([C05](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8122953995)). The review adds «„Материалы“ должны быть заметнее, чем „Баллы“» ([C08](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123121097)). See also [pager and soft tracks C06](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123120186), [immediate search actions C12](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123167004) and [full review C13](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123683581). Archived library pairs: [300](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/library-all-300.png), [480](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/library-all-480.png), [640](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/library-all-640.png), [1440](https://github.com/swimmwatch/dsh-learn/blob/0f966262a84b59b0da8252b3704068dd726227f2/acceptance-1/review/pairs/library-all-1440.png). They show composition with different data; code-based causes in T2, T7 and T9 still need runtime checks.

## Goal

The learner can find courses by title, turn pages and return to the same results without the controls or list jumping, while each card is easy to scan and open.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- **Ticket 1 — pager boards and owner gate, before implementation.** This is a closed set of exactly eight current boards: Courses 300, Courses 480, Courses 640, Courses 1440, «Моё обучение» 300, «Моё обучение» 480, «Моё обучение» 640 and «Моё обучение» 1440. Verify the mapping against live Penpot, using the [screen index](../screens.md#where-the-designs-are) only to locate candidates; record all eight exact live board IDs before editing any board. If any slot is missing or ambiguous, stop and ask; do not substitute or edit lookalike variants. Move only the pager immediately above the course list on the eight verified boards. Export and inspect the actual images of those boards, send them to the owner and wait for explicit approval before product code. An approval of the plan is not approval of the images. No other design edits.
- **Ticket 2 — live search and result state (T2).** Search on input after a short pause. Enter and «Искать» submit at once and cancel an equivalent pending timer. Retain the last confirmed rows until the current response, ignore obsolete responses, and keep field focus and geometry. Reset the offset for a new query; restore the correct view, query and page after About, including if a request was outstanding when leaving.
- **Ticket 3 — fixed paging and activity area (L10, T2, T7).** Apply only the owner-approved pager position, keep its area stable through full/short pages, pending, empty and error states, and use soft labelled control borders. Reserve the activity area before separate activity data updates so those cards do not push the «Прохожу сейчас» list. Prove geometry with synthetic activity from the shared fixture; do not implement continuation or the last-lesson row.
- **Ticket 4 — library navigation and search controls (L1, L6–L8, L10, T9).** Restore the full-height tinted wide rail and house icon, noticeable selection, accented «Моё обучение», and aligned narrow left edge. Keep the three course views on one line at 300 px and keep selection from resizing its neighbours. From 480 px the search button and field have the same height; the input can retain a meaningful border.
- **Ticket 5 — course rows (L2–L5, L9).** At 1440 px use cover, facts/scale and actions in three columns, with space for Task 12. Show «О курсе» as a soft button; titles remain links without permanent underline but respond to interaction. Use a tinted cover tile, give «Материалы» stronger hierarchy than «Баллы» and use a solid muted track with accent fill. Render «Прохожу»/«Завершён» from `section`, separately from the formal pass mark. Match the wide title hierarchy and use the shared frame and visual roles from Task 79.

## Business logic

**Actors:** The learner switches library view, types or submits a title query, pages and returns from About. The owner approves the actual pager board exports before implementation.

| Rules | What this Task does |
| --- | --- |
| LIB-10–LIB-13, LIB-15–LIB-17, LIB-20, LIB-47 | Keep the four views and title action. Display section, material progress, points and formal passing without treating them as one state. |
| LIB-24–LIB-28, LIB-30 | Retain confirmed rows, retry the same request on failure, hide the count on error without moving the field, and ignore late reads. Search uses the input pause or immediate submit. |
| LIB-35–LIB-38, LIB-40 | Keep existing ordering; use the approved above-list pager wherever it is needed. The current page and disabled arrows do not request, and the count is for the whole matching set. |
| ABOUT-03, NAV-27–NAV-28, NAV-46 | Back restores the library context; resizing preserves it; each pending request uses at most one indicator, without remounting controls. |

Existing proposal-status list behavior is not promoted or expanded here: follow the shipped contract for LIB-23, LIB-31–LIB-32, LIB-34, LIB-39, LIB-41 and LIB-44. Distinguish no matches, an empty view, an empty library and a failed read as the [list contract](../../../docs/contracts/reading.md#listcourses) specifies. «Моё обучение» has no search. If deletion removes the last page, follow the returned last-page offset. The [existing Stepik differences](../../../docs/business-logic/library-and-navigation.md#18-отличия-от-stepik) stay unchanged.

## Data

| Name | Fields that matter here | Stored or derived |
| --- | --- | --- |
| [CourseListPage](../../../docs/contracts/entities/course.md#courselistpage) | `items`, `total`, `offset`, `limit`, `hasMore`, `unreadable`; row `courseId`, `title`, `icon`, `section` and `metrics` | Existing read; rows, status labels and pager derived from the confirmed response. |
| Library view state | Search field value, submitted query, view and page, pending request identity and previous result | Per-window client state; no change to storage or reload behavior. |
| Activity region | Space above «Прохожу сейчас» for the existing activity results | Derived layout; synthetic activity demonstrates it; no learner-data additions. |

## Contract

No owned operation, new endpoint, or server payload change.

- [`listCourses`](../../../docs/contracts/reading.md#listcourses) keeps its existing inputs and limits. Filters use AND, `section` and `hasActivity` use equality, and `search` uses title substring (case-insensitive, `ё` equals `е`, trimmed, up to 200 characters; empty means no search). `library` orders in-progress before completed when unfiltered, then newest of creation/activity descending and `courseId` ascending. `-lastActivityAt` orders newest activity first with null last and `courseId` ascending; it is not grouped by section. The default is `library`, `offset: 0`, `limit: 5` (1–50); a request beyond the end uses the returned last-page offset, and an empty result has zero offset and items. Apply the timer, pending presentation and latest-response rule in the client, not the server. Keep the existing two-card activity query and separate «Прохожу сейчас» read.
- [`watchChanges`](../../../docs/contracts/reading.md#watchchanges) continues to trigger rereads under the existing rules; rereads and explicit search share the same latest-response protection. Opening the existing About route still uses its existing read and does not change chat.

## Dependencies

- [79: Stabilize the panel frame and loading](79-stabilize-panel-loading.md) provides stable shared regions and the Russian fixture. [05: See the course library in the panel](05-course-library.md) already owns the screens, rule group and list operations.

## Acceptance Criteria

- [ ] Exactly eight live Courses and «Моё обучение» board IDs were recorded before any board edit, only their pager position changed, and the owner explicitly approved the eight actual exports before product code.
- [ ] Typing, Enter and «Искать» exhibit the required pause/immediate behavior; while reads wait the confirmed rows and input focus remain, a late reply cannot win, new searches restart at page 1, and About → Back restores the prior context (LIB-24–LIB-30, ABOUT-03; T2).
- [ ] A full page, short last page, pending and error/retry do not displace navigation/pager geometry; a single or empty page needs no pager and does not move the common controls. With delayed synthetic activity the list below keeps its position (LIB-36–LIB-40; L10, T2, T7).
- [ ] At 300 px the three views fit one line with stable widths and distinct selection; at 300/480/640 the shared edge and «Моё обучение» accent are visible; at 480/640/1440 search controls align, and at 1440 the wide rail has its own surface and house icon (L1, L6–L8, L10, T9). Course rows, section controls and links respond visibly to hover without moving their neighbours ([C11](https://github.com/swimmwatch/dsh-learn/issues/100#issuecomment-8123121874)).
- [ ] Course rows show clear buttons, tinted covers, correct section, stronger material progress with solid tracks, and distinct points/passing; 1440 px rows are three-column and have room for later actions (L2–L5, L9).

## Testing

Use the [Task 79 fixture](79-stabilize-panel-loading.md) with component checks for request timing, ordering and results and a [disposable stand](../../../docs/TEST-STAND.md) for all four library views, page/error/empty states, real focus and pager/list position measurements. Pair 300/480/640/1440 px base Light with the approved live boards and test base Dark and `dsh-claude-style` Light/Dark. Layout follows panel width; composition, hierarchy, details and states follow the board with the DSH look and transitions do not jump. Measure at least 3:1 contrast for what carries meaning: states, scales, inputs and focus. Contrast comes from tone, not hard lines: buttons with readable labels and cards keep soft DSH borders, and progress uses a muted solid track with an accent fill. Complete [design acceptance](../../../docs/agents/design-acceptance.md) and check axe-core on the changed views.

## Out of Scope

No new search service, course record fields, ordering options, changes to course metrics, or deployment to saved learner data. «Продолжить», the previous lesson and resume storage belong to [12: Continue where the learner left off](12-continue-where-left.md); studied/progress writes belong to Task 11. No Penpot change beyond the approved pager position.

## Comments

- 2026-12-28 — Claimed DSL-80 (#138) on `task-dsh-learn-roadmap-80` from `42d3c50653cdda8dabb4706650019987d09f81bd`. The clean main copy matched both this Task and `WORKFLOW.md`; DSL-79 was resolved, #137 was closed, and #138 was first in the queue with no `Starts when:`. No claim branch existed. Active before the claim: DSL-46, DSL-48, DSL-81 and DSL-82 (4/5).
- 2026-12-28 — Role routes: ordinary and implementer `openai-codex/gpt-6.2-sol` / `high` (confirmed); complex and reviewer `openai-codex/gpt-6.2-sol` / `xhigh`, researcher `openai-codex/gpt-6.1-terra` / `medium`, simple `openai-codex/gpt-6-luna` / `low` (configured, not invoked). No work delegated for the claim.
- 2026-12-28 — Claim only. Proceed only after separate authorization. Ticket 1 is limited to moving the pager immediately above the list on the eight exact Courses and My Learning boards at 300, 480, 640 and 1440 px. No other design change. The owner must explicitly approve the actual exports in a separate step before any product code. No Penpot access change, specification, implementation, stand or port reservation in this step. Lasting stand deferred to acceptance.
- 2026-12-28 — Keep the five hosted checks enabled by #171 (`check (ubuntu-latest)`, `check (macos-latest)`, `check (windows-latest)`, `package`, `commits`) and the permanent shared local group lock at `$HOME/.local/state/dsh-learn/check.lock`. This claim does not run the product gates.
