# DSL-80: Stabilize library search, pages and cards

**Status:** ready-for-agent — specification for ticket planning only. [DSL-80 / #138](../dsh-learn-roadmap/issues/80-polish-course-library.md) stays `claimed`. This document does not start Ticket 1, grant editor access or approve any image or product code.

**Authority:** [Task scope and acceptance](../dsh-learn-roadmap/issues/80-polish-course-library.md#L29-L80), [preparation](../dsh-learn-roadmap/issues/80-polish-course-library.md#L86-L119) accepted at `3ae10c251bfbb076817ac2d7570077aee7b42fe7`, and `origin/main` `42d3c50653cdda8dabb4706650019987d09f81bd`. [Milestone 1 answers](../dsh-learn-roadmap/issues/64-accept-reading.md#L89-L99) authorize the narrow pager move, not the resulting images. Terms follow the [glossary](../../GLOSSARY.md#language); [ADR 0001](../../docs/adr/0001-course-storage-and-recovery.md#L3-L13) is unchanged.

## Problem Statement

I want to find a course in my library, turn pages and come back from «О курсе» without losing what I was looking at. Today search waits for a submission, the pager can move with the length of the list, and a late activity region can push «Прохожу сейчас» down. At narrow widths the controls compete for space; at wide widths the row hierarchy and navigation are harder to scan. The library should keep my place and help me tell material progress, points, course section and formal passing apart.

## Solution

Keep the existing read-only library in Better Sidebar. Search by title after a short pause, or immediately on Enter or «Искать». Retain the last confirmed rows during a same-view read and make failures distinguishable from an empty result. Put paging immediately above the list and keep the controls usable and stable. Keep the four views and «О курсе» navigation, restore the right origin, and make rows easier to scan at the same four reference widths. First verify, move and export only the pager on the exact eight boards; the owner must explicitly approve the actual exports before **any product code**.

## User Stories

1. **S01.** As a learner, I want my profile's library independent of workspace and chat, so I can browse it without switching or sending anything in chat.
2. **S02.** As a learner, I want «Моё обучение», «Прохожу», «Завершены» and «Все курсы» to remain distinct, so I know the scope of the list and whether title search applies.
3. **S03.** As a learner, I want a title query to take effect after I pause typing, or immediately on Enter or «Искать», so I can search without moving focus or issuing the same pending search twice.
4. **S04.** As a learner, I want a new search to start at page one and show only the latest result, so neither the old page number nor a late reply hides my matches.
5. **S05.** As a learner, I want familiar rows to remain visible during a same-view search, paging or refresh, so I can keep reading while the new result is pending.
6. **S06.** As a learner, I want a slow first load, a failure, an empty library, an empty section and no matches to look different, so I can choose the right next action without losing the search field or menu.
7. **S07.** As a learner, I want Retry on the failed view to keep the same query and requested page, so I can recover without repeating my choices.
8. **S08.** As a learner, I want the pager just above the list, with the result range, page numbers and available arrows, so I can page without looking for moving controls.
9. **S09.** As a learner, I want the total for all matches, no pager for at most one page, and the server's surviving page after deletion, so the controls describe the actual result.
10. **S10.** As a learner, I want the delayed cards in «Моё обучение» not to push the list or pager down, so I can keep my place even when activity arrives later.
11. **S11.** As a learner, I want a course title and «О курсе» to open the existing About screen and Back to return to the view, query and page I came from, even if I opened a retained row during a pending read.
12. **S12.** As a learner, I want selected views, keyboard focus, hover, pressed and disabled states to be noticeable without layout shifts, so I can operate the panel at any of the reference widths.
13. **S13.** As a learner, I want the cover, title, material progress and actions to be easy to scan, with «Материалы» stronger than «Баллы», so the row's hierarchy makes sense on narrow and wide panels.
14. **S14.** As a learner, I want a row's section, material progress, points and formal passing to be separate facts, so a passed course with unfinished material is not shown as 100% studied and vice versa.
15. **S15.** As the owner, I want to approve eight real post-edit exports showing only the pager move, so an approximate image or approval of the plan cannot authorize code.
16. **S16.** As a reviewer, I want exact board sources, real panel measurements and separately labelled synthetic fixture results, so I can verify the correction without mistaking older images or simulated responses for current parity.

## Implementation Decisions

### D1 — Design before code: move the pager only

Ticket 1 is the only Penpot change. After its separate start, verify an already authorized editor for the existing DSH Learn file and its four pages, with read, edit, save and export for those boards. Viewer-only access does not permit the edit. Before **any** write, read back and record all eight live page/board pairs in the inventory below, exact names and widths, and the existing pager group, list and enclosing layout. If the editor or export is unavailable, stop and report the evidence gap. If a board is missing or ambiguous, or the pager cannot be moved without unrelated changes, stop and ask for a decision: no lookalike, alternate file, detached instance, new board, access change or speculative substitute.

Move only the existing range, numbered pages and arrow group **from below to immediately above** the course rows on those eight boards. On Courses it follows search; in «Моё обучение» it follows «Прохожу сейчас», below the activity cards. Preserve other shapes, roles, labels and states except displacement directly required by moving the group. Save and read back the exact IDs and affected subtrees. Export each actual board at 1× and inspect the full original; verify identity, width, placement, visible text and arrows, and unchanged other content. A textless export is not a pass. Present all eight real images and wait for the **owner's explicit approval of those actual exports before any product code**, including later library slices. Permission to start the edit, approval of this spec, silence and approval of the plan do not pass the image gate.

### D2 — Preserve the read-only library and existing contracts

Keep the existing window-scoped library owner, confirmed snapshot, native `listCourses`, `watchChanges`, and About navigation. Tab copies in one window use the existing shared read state; no change to how the window, profile, chat or workspace are owned. Keep list input/output, persistence and ordering untouched: AND filters; title substring, case-insensitive, `ё` equals `е`, trim outer whitespace, at most 200 characters, empty means no search; no new search service or sort control. Default is `library`, `offset: 0`, `limit: 5` (1–50). Without `section`, even with `search` or `hasActivity`, `library` puts in-progress before completed; within that order it uses the later of creation and last activity, newest first, then ascending `courseId`. `-lastActivityAt` puts newest activity first with null last and ascending `courseId` as tie-breaker, without grouping by section. Existing read-only content and diagnostic guidance remain; no chat action, draft, Help, new storage or course fields.

### D3 — Title search, pending intent and return

In the three course views, wait a short pause on input; Enter and «Искать» submit at once and cancel an equivalent pending timer. Do not equate this pause with the shared skeleton-appearance delay. The new query starts at offset zero, preserving the current field focus and control geometry. Keep the confirmed list during a same-view read; never show one view's results under a different view's heading. Older replies must not settle or overwrite the active intent, including rereads triggered by the existing stream. Preserve the existing view-switch behavior and query restoration. Opening About from a retained row supersedes the pending list intent and binds Back to that row's **confirmed** view, query and returned page, not the unfinished query or requested offset. Preserve the existing return anchor and focus fallback; no new About route or detail composition.

### D4 — Local loading, failure and empty states

Do not remount common controls. A fast first read does not flash a skeleton; a long first read uses the existing contextual list skeleton and one waiting indication, respecting reduced motion. Historical page-2 skeletons do not override the confirmed-list rule. Use the existing library read error and Retry, not the unknown-write-outcome dialog. Hide the count on failure without shifting search; page failure identifies the requested page, and Retry reissues the same view, query and page. Keep the shipped distinctions and actions for no matches (including clear search), empty section and empty library. Keep unreadable rows separate from results and totals. No change to the shared frame, status presentation owner or stream.

### D5 — Stable pager and activity region

After the owner approves D1's actual exports, use the approved above-list position throughout the existing library views wherever multiple pages require it. Derive visibility, range and controls from the confirmed response (`total > limit`); use the returned `offset`, including the corrected last page or offset zero for an empty result. The current page and disabled arrows do not request; the view count is the total before paging, not the visible rows. Keep common control geometry stable through a full page, short last page, pending read, empty result and error/retry; do not show inactive page UI on an empty or single page just to reserve space. «Моё обучение» has no search. Keep the existing separate two-card activity query and «Прохожу сейчас» read; reserve the region so delayed cards do not move the list or pager, with the cards stacked at 300/480/640 and side by side at 1440. Prove the region with test-only activity, not with new learner data or actual continuation.

### D6 — Library-only composition and response

Use the existing public SDK primitives and shared frame and visual roles from DSL-79. At 300 px keep the three course views on one line and make selection distinct without changing their widths; stack the search input and button. At 300/480/640 align the shared left edge and emphasize «Моё обучение»; at 480/640/1440 keep the search input and button inline at equal height. At 1440 give this library's rail a distinguishable full-height tone and house icon and show cover, facts/scale and actions as three columns; match the wide title hierarchy, with the course title leading the row's metrics and actions. The house is not the Better Sidebar tab glyph. Keep room for DSL-12's later action. Use a tinted cover, soft labelled control/card borders, a readable outline on the input where needed, and a muted solid progress track with accent fill. Titles retain the link affordance without permanent underline; title and soft «О курсе» invoke the existing action. Make «Материалы» stronger than «Баллы» and derive the visible «Прохожу»/«Завершён» row label from `section`, independently of `metrics.passed`, material progress and points. Reuse existing compositions for pager, search, library rail, cards, progress, empty/error and contextual waiting where the SDK has no complete component. No new UI kit or shared behavioral changes. Widths are panel samples, not CSS breakpoint declarations.

### D7 — Evidence is not design authorization

Historical, synthetic and current evidence have different roles. Original PNGs from DSL-79 and Light 2295 support the preparation decisions; neither proves today's board, SDK rendering or post-move position. Keep the existing approved copy and semantics where a full board is missing (including formal pass below 100% material, or 100% below the pass threshold); do not add another board or edit C-13. A genuinely missing design or unsettled contradiction is a decision, not an instruction to approximate. Use the existing scopes and verification seams below; no product acceptance or live design claim in the spec step.

## Acceptance Mapping

[PRD §11](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) numbers are scenario numbers, not Task IDs. Non-library portions of shared scenarios are not delivered or retested by DSL-80.

| PRD §11 | Disposition in DSL-80 | User stories / decisions |
| --- | --- | --- |
| 1–3 | Outside: course plan, chat diagnosis and explicit module preparation. Do not add a chat workflow to the panel. | No delivery; boundary S01 / D2 |
| 4 | Existing title/About entry and return only; no lesson ordering, access policy or program changes. | S11 / D2–D3 |
| 5 | Preserve distinct material and points readouts; no «Изучено», progress write or scoring. | S13–S14 / D2, D6 |
| 6–9 | Outside: help, grading, attempt policy, result or threshold edits. Preserve read-only confirmed facts. | No delivery; boundary S01, S14 / D2, D6 |
| 10 | Preserve the profile library and current view/query/page during the existing navigation and context changes. No chat deletion path, durable last place or draft restore. | S01, S11 / D2–D3 |
| 11–12 | Outside: unread materials, source replacement, adaptation or course versions. | No delivery / D2 |
| 13 | Library slice: four views, quick title search, paging, states and read-only outcomes in Better Sidebar, without switching or sending to chat, creating or installing a course, or starting diagnostics. No change to non-library panels or workflows. | S01–S16 / D1–D7 |
| 14 | Preserve display of confirmed material progress separately from weights and points; no module formula, grading or step completion change. | S13–S14 / D2, D6 |
| 15 | Preserve the existing read-only diagnostic state/copy; no recipient flow or preparation. | S01, S14 / D2, D6–D7 |
| 16 | Outside: readiness for export and module preparation. | No delivery / D2 |
| 17 | Show formal passing separately from material percentage and points; retain confirmed classification including a passed course below 100% materials. | S13–S14, S16 / D2, D6–D7 |
| 18 | Preserve use of the confirmed section and results after a normal refresh; no best/last policy, attempt or history behavior. | S05, S14 / D2–D4, D6 |
| 19–22 | Outside: transfer defaults and sources, quoting, revisions/rechecks, reading and researching sources. In particular library actions do not write to chat. | No delivery; boundary S01 / D2–D3 |
| 23–30 | Outside: execution environments, languages, consent, real execution or platform setup/maintenance. Hosted checks on three OSes are not scenario 30 evidence. | No delivery / D2 |

State names follow the [screen registry](../dsh-learn-roadmap/screens.md#L20-L65) and its [indexed names](../design-preparation-2026-11-17/handoff-state-index.json). In the table, `<w>` is one of 300, 480, 640, 1440 unless narrowed; brace alternatives are exact substitutions, and an optional suffix is only used for the named second-page variants. These map existing groups, not permission to edit their boards.

| Screen group | Indexed state names or sheet specimens | User stories / decisions |
| --- | --- | --- |
| `LIB-LIST` (28) | `01 Normal / Courses <w> / {All,InProgress,Completed} / Full content`; only All and InProgress also `/ course page 2`. «Моё обучение»: `01 Normal / Sidebar <w> / 01 library / Full content` at 300/480/640, `01 Normal / S1 — Моё обучение / Full content` at 1440, both also `/ course page 2`. Empty/search/threshold cases use the documented existing treatment, not new boards. Only the eight first pages below enter D1. | S01–S05, S08–S16 / D1–D3, D5–D7 |
| `LIB-LOAD` (28) | `Loading / {library,all,inProgress,completed} / <w> / page1`; `Loading / {library,all,inProgress} / <w> / page2`. First load may show a local skeleton; the second-page variants are not a visual rule for an already confirmed list. | S03–S06, S08, S10–S12, S16 / D3–D5, D7 |
| `LIB-ERROR` (28) | `02 Errors / Error / {library,all,inProgress,completed} / load / <w> / Full content`; `Error / {library,all,inProgress} / requested page2 / <w>`. The three wide second-page originals are still owed. | S06–S09, S12, S16 / D3–D5, D7 |
| `C-01` | `Button — Base`: Ghost/Md/Default for button baseline, not a new theme. | S07–S08, S11–S13 / D4–D6 |
| `C-02` | `Button — State matrix`: Default, Hover, PressedPointer, FocusKeyboard, Disabled; Primary/Outline pager and labelled actions. | S07–S08, S11–S13 / D4–D6 |
| `C-05` | `Dialog, Tooltip, Popover и общие состояния`: Empty, Loading and Recovery are reference treatments; no dialog or result-status overlay for library reads. | S05–S07, S12 / D4, D6–D7 |
| `C-06` | `Input, Textarea, поиск, числовой ввод`: Search Empty, Focus and Filled plus the native input specimen, not textarea, numeric input or a new search validation rule. | S03–S06, S12 / D3–D4, D6 |
| `C-10` | `Tabs и переключатели разделов`: Tabs and SegmentedControl selection, hover and focus; disabled specimens are `Control · опция недоступна` and `Control · все опции недоступны`. No new tab mode. | S02, S12 / D6 |
| `C-13` | `Прогресс, баллы, попытки и feedback`: MaterialProgress at zero/partial/complete, below threshold/formal pass and Tag/Pill specimens; attempt and feedback actions remain outside. | S13–S14, S16 / D6–D7 |

## Exact Ticket 1 Inventory

This is the closed inventory from the [preparation receipt](../dsh-learn-roadmap/issues/80-polish-course-library.md#L98-L107), not a new live validation. Revision 2346 was reported in the earlier mapping; the retained originals corroborate IDs, names and widths, not that revision number. All IDs in this table must be rechecked in the working editor before any edit. No page-2, InProgress, Completed, pending, error or component-sheet board may substitute for these IDs.

| Width | Penpot page ID | Courses / All, page 1 | «Моё обучение», page 1 |
| --- | --- | --- | --- |
| 300 | `cce83b1c-a731-8066-8008-f10426df505d` | `cce83b1c-a731-8066-8008-f1042ed81bf4` | `cce83b1c-a731-8066-8008-f1042ed5ea7f` |
| 480 | `6355b972-e08b-8059-8008-f10499b5f8ed` | `6355b972-e08b-8059-8008-f104ef88ada5` | `6355b972-e08b-8059-8008-f104ef876b9c` |
| 640 | `6355b972-e08b-8059-8008-f10516204281` | `6355b972-e08b-8059-8008-f1051e8ca6d6` | `6355b972-e08b-8059-8008-f1051e88aca7` |
| 1440 | `6355b972-e08b-8059-8008-f10543f0f470` | `f8154918-27cf-80ee-8008-f1980f3efdee` | `56dfeee2-bda7-806c-8008-f105dc76d30c` |

## Testing Decisions

1. **Mounted component contract.** Reuse the [existing `apply(ctx)` harness and controlled replies](../../tests/client/mounted-panel.ts#L36-L144) ([mount](../../tests/client/mounted-panel.ts#L193-L243)) and the existing [view](../../tests/client/library/views.test.tsx), [window](../../tests/client/library/window.test.tsx), [list states](../../tests/client/library/list-states.test.tsx), [watch changes](../../tests/client/library/watch-changes.test.tsx), [About navigation](../../tests/client/library/about-navigation.test.tsx) and [course rows](../../tests/client/library/course-items.test.tsx) suites. Assert visible controls, focus/route, retained rows, absence of duplicate or stale outcomes and exact owned requests, including pause/immediate search, superseded replies, retry of a page and corrected offset. Cover full/short/empty/single/error cases and section/metrics distinctions with independently expected values. Test a changed projection at its smallest observable owner and add its consumer only if the narrower seam cannot prove it. Do not retest the SDK, timer, browser or transport implementation.
2. **Tooling.** Keep the [existing roadmap tooling check](../../tests/tooling/roadmap.test.ts#L249-L278) for Task, rules and screen ownership, and current Markdown/link/commit checks for documentation. No new tooling seam, rule, dependency or coverage floor change. Ticket checks cover only their actual obligations; give each an owned file, smallest existing witness and why it is sufficient. Keep ordinary real paths and distinct failure/boundary witnesses without duplicate suites or new test-count goals.
3. **Disposable native and visual checks, later only.** Reuse [DSL-79's Russian fixture and scoped projection](../dsh-learn-roadmap-79/spec.md#L24-L35), existing [native readback and Back route](../../tests/e2e/stand.spec.ts#L1420-L1598), [synthetic rendering path](../../tests/e2e/stand.spec.ts#L1860-L1930) and [design capture path](../../tests/e2e/stand.spec.ts#L2388-L2400). The [existing capture-only read gate](../../tests/e2e/russian-reading-route.ts#L161-L195) can hold an exact `listCourses` read or deliver its documented refusal for first load or page 2. Keep the ordinary native list and About reads distinct from controlled refusal or synthetic activity/progress. On the authorized disposable candidate measure menu/search, pager, list start, scroll and returned focus before, while and after a delayed search/page/refresh, retry, Back or resize. Use a full page, short last page, empty/single results, separate late activity and real pointer/keyboard states. Check base Light and Dark and approved `dsh-claude-style` Light/Dark at all four panel widths, with the actual loaded theme/build, axe-core, at least 3:1 contrast for meaningful elements without replacing soft borders with hard outlines, and reduced motion. A fresh reviewer compares full base Light pairs at the matching width/state and clicks controls under [design acceptance](../../docs/agents/design-acceptance.md#L21-L50); screenshots alone do not prove transitions, keyboard focus, network races or no jump. If a live case cannot be induced with an existing seam, flag the gap rather than claim a component test as live evidence or add a new seam. No synthetic image as the design half of any pair. No new interception facility, stand mode or unapproved installation.
4. **Verification cadence.** Follow [required checks](../../WORKFLOW.md#L155-L160): focused per-ticket observations, focused finding rechecks, then one full local aggregate on each complete corrected and reviewed integration, even if review found no correction, through the [permanent shared lock](../../docs/agents/task-runs.md#L69-L78) at `$HOME/.local/state/dsh-learn/check.lock`. A focused or pre-review pass is no substitute. Keep the final whole-Task review and [resolved-head PR gates](../../WORKFLOW.md#L195-L203), including applicable package and PR-policy checks. CI is enabled by [PR #171](https://github.com/swimmwatch/dsh-learn/pull/171) on the current base: `check (ubuntu-latest)`, `check (macos-latest)`, `check (windows-latest)`, `package`, `commits`. Those are not results for the future candidate. Retain sanitized output and exit, exact input, scope, head and base; do not turn unrun or superseded evidence into a pass.

## Outstanding Visual Evidence

- Preparation had no working Penpot connection, fresh live readback, export or image approval. All eight current board locations, content and pager groups still require the D1 pre-edit readback. The eight saved, inspected, post-move exports and explicit approval are not present. The 640 «Моё обучение» original showed range and button shapes without visible glyphs; confirm actual text and arrows in the new design export rather than manufacturing them or widening the edit. Apply the documented same-board export check if text is missing.
- The [reused inventory](../dsh-learn-roadmap/issues/80-polish-course-library.md#L93-L95) is 28 original `LIB-LIST`, 28 original `LIB-LOAD`, 25 historical Light 2295 `LIB-ERROR` images and six reference sheets (C-01/C-02/C-05 retained originals; C-06/C-10/C-13 Light 2295). These are not current proof for unaffected listed boards, pending/error screens or current component states. Before writing code for each slice, open the exact current boards of its states, including the error family and three wide errors below for the relevant slice. If access or export is unavailable, report the evidence gap; for a genuinely missing design or unsettled contradiction stop the affected part and ask before coding. Do not postpone that decision until final design acceptance. The 12 old pending page-2 skeletons are documented mismatches with the approved retained-list behavior, not a parity requirement or permission to edit them. No live product pairs, timing/geometry results, theme, focus, contrast or accessibility passes were gathered by this spec step.
- [Known designs without full-screen boards](../dsh-learn-roadmap/screens.md#L80-L86): a formally passed course below 100% materials and the related pass/threshold display use settled C-13 treatment and shipped labels; for an installed course waiting for diagnostics, only the existing read-only copy is preserved here and real behavior is DSL-43. The existing empty treatments are kept as well. This does not authorize an extra mockup, board edit, synthetic substitute or a different decision on passing.

| Missing historical Light 2295 `LIB-ERROR` PNG | Exact board ID |
| --- | --- |
| `Error / library / requested page2 / 1440` | `bb65c48f-7d07-8089-8008-f30f322b0966` |
| `Error / inProgress / requested page2 / 1440` | `bb65c48f-7d07-8089-8008-f30f3375a731` |
| `Error / all / requested page2 / 1440` | `bb65c48f-7d07-8089-8008-f30f34ad2552` |

## Out of Scope

- No new sort or search service, operation or server payload, durable search/route state, learner-record changes, new SDK component library, dependency or test seam. No change to the frame, navigation anchors, fixture contract or shared read-state roles from 79. DSL-81 owns About/program composition; DSL-82 owns lesson/outline; DSL-83 owns the launcher/tab glyph. DSL-84/85 own general motion and DSL-86 owns all-screen theme acceptance.
- DSL-12 owns «Продолжить», real activity and the last/next lesson and place; DSL-11 owns progress writes and the unknown-write-outcome dialog; the related exercise/threshold and recipient states remain with DSL-18/21/24–26/43 as recorded in preparation. No redesign of any other Penpot element or state. No synthetic image in place of Penpot originals.
- This step writes and publishes only the spec and its Task receipt. No tickets, live Penpot access attempt, authentication change, product code, runtime or stand run, reservation, lasting stand update or deployment. The lasting stand remains deferred to acceptance.

## Further Notes

- Source precedence: [PRD §8.1](../dsh-learn/prd.md#81-библиотека-и-беседа), approved [LIB rules and conflicts](../../docs/business-logic/library-and-navigation.md#L462-L478), [reading contract](../../docs/contracts/reading.md#L100-L200) and the [design rules](../../DESIGN.md#L296-L391) govern; prototype counts, historic labels and geometry are examples. Q37 and Q50 use the [settled Task 05 decisions](../dsh-learn-roadmap/issues/05-course-library.md#L179-L189), not reopened questions.
- Dot next reads the pushed spec and plans tickets in a separate step. The first actual ticket is D1 only. The technical inability to read/export current boards does not block this spec and does not waive later exact evidence or owner approval.
