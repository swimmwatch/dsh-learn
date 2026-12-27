# 01: Open About and return to the same library

**What to build:** From a real course row or card, the learner opens the matching «О курсе» header and known summary using the library data already read, then returns to the same view, query, page and initiating control. No chat or saved place changes.

**Blocked by:** None within this plan (Task 05 is already merged).

**Group:** 1

**Status:** resolved

## Inputs

- [Spec D1/D4, AC1–AC3](../spec.md#implementation-decisions) (45, 51, 72–74) and [Task scope and rules](../../dsh-learn-roadmap/issues/06-course-about.md#scope) (31–35, 44–51, 77–81): LIB-20, ABOUT-01/03–08, Q37. [PRD §8.1](../../dsh-learn/prd.md#81-библиотека-и-беседа) (242–259) and [§11](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (scenarios 10, 13; 438–441).
- [CourseListItem](../../../docs/contracts/entities/course.md#courselistitem) (606–625), [window/copy ownership](../../../docs/contracts/conventions.md#панель-копии-вкладки-и-окно) (550–574), [Task 07 entry handoff](../../dsh-learn-roadmap/issues/07-course-program.md#scope) (37–39) and [DESIGN controls](../../../DESIGN.md#components) (296–302, 314–316).
- [Panel composition](../../../packages/learn/src/client/panel.tsx#L29-L105), [row/card renderers](../../../packages/learn/src/client/library/course-items.tsx#L71-L150) and [window selection](../../../packages/learn/src/client/library/window.ts#L116-L157). Use the existing 05 tab, locale and real `listCourses`; this ticket adds no Host or test-only method.

## LIB-ABOUT design

Header, known summary and return only, using the [capture root](../../dsh-learn-roadmap/screens.md#where-the-designs-are). No claim that this ticket builds the full ready board. 02 feeds the addressed read into the same renderer; 05 finishes widths and gated program controls.

| State | Board ID | Snapshot path |
| --- | --- | --- |
| `01 Normal / Course 300 / About / Full content` | `cce83b1c-a731-8066-8008-f1042ed81b2c` | `V300-01/cce83b1c-a731-8066-8008-f1042ed81b2c.png` |
| `01 Normal / Course 480 / About / Full content` | `6355b972-e08b-8059-8008-f104ef885052` | `V480-01/6355b972-e08b-8059-8008-f104ef885052.png` (geometry; text from 640) |
| `01 Normal / Course 640 / About / Full content` | `6355b972-e08b-8059-8008-f1051e8c6755` | `V640-01/6355b972-e08b-8059-8008-f1051e8c6755.png` |
| `01 Normal / Course 1440 / About / Full content` | `f8154918-27cf-80ee-8008-f1980f3efcbe` | `V1440-01/f8154918-27cf-80ee-8008-f1980f3efcbe.png` |

**Expected changes:** Under `packages/learn/src/client/`, `panel.tsx`, `locale.ts`, `library/{course-items.tsx,window.ts,about-page.tsx,about-content.tsx,about-content-copy.ts}`, and `tests/client/library/about-navigation.test.tsx` (planned). Reuse the common icon and native Button; keep focus and any source-control reference local to the initiating copy. The base ready summary takes real counts and threshold values; do not make a competing result calculation. Forecast: about 18–24 KB of source documents, 6–8 existing code inputs and 250–310 changed lines in about 8 files. No fake `getCourse` result or invented destination in production.

**Test seam and failure owner:** Use the existing `apply(ctx)` with typed Remote/Sidebar substitutes and real list metadata, via the pattern in `tests/client/mounted-panel.ts`. Add no Host integration to the existing list adapter. Wrong row/card actions or icons → `packages/learn/src/client/library/course-items.tsx`; wrong restored selection → `packages/learn/src/client/library/window.ts`; wrong known summary → `packages/learn/src/client/library/about-content.tsx`; lost source focus or accidental chat action → `packages/learn/src/client/panel.tsx` or `packages/learn/src/client/library/about-page.tsx`, whichever owns the affected behavior in the final layout.

## Acceptance criteria

- [x] An active course row and recent card each open About for their actual course ID from both the title and «О курсе». Show the real title, optional short description and available icon or common icon, plus known counts and threshold from the row. Do not claim a missing description from this data alone.
- [x] «К курсам» restores the previous view, query and page and returns keyboard focus to the still-present source action in its own copy. A second window can choose a different course.
- [x] A chat/workspace switch does not choose a different course; reading and returning perform no course, chat or last-place write. No draft or unreadable-list item gets a fake entry.
- [x] After 06's entry is present, the title no longer points to a temporary program route from 07. Keep the known program destination separate, and do not render a control without an actual target.

## Comments

- 2026-12-26 UTC — Implementer self-check. Seam: the existing Client `apply(ctx)` with typed Remote/Sidebar substitutes and canonical `listCourses` metadata. No new native adapter call, storage request, stand run or design proof. Ticket 02 owns `getCourse`; later tickets own detailed description, live outcomes and wide layout. All four ready Light 2295 snapshots above were read before code; 480 supplied the geometry and 640 the readable text. The 1440 two-column layout and browser Light/Dark verification are not claimed here. The native Button variant and ref were checked against the installed 0.3.0-rc.4 declaration.

| Rule | Code | Test or evidence |
| --- | --- | --- |
| LIB-20, AC1, criterion 1 and Task 07 handoff: title and «О курсе» in a real active row and recent card open that item's About, not a program | `course-items.tsx` (`AboutButton`, `CourseRow`, `RecentCard`), `window.ts` (`setAbout`) | `opens $name from «$list» and returns without another read` (four action/list combinations and different row/recent metadata) |
| ABOUT-01, AC1 and `CourseListItem`: title, optional short description and given icon or common glyph; list metadata does not establish that the full description is absent | `about-page.tsx`, shared `CourseIcon` | `opens $name from «$list» and returns without another read` (both metadata variants, no false empty-description message) |
| ABOUT-06: prepared lesson and step counts are named and come from the list | `about-content.tsx` (`AboutSummary`), `about-content-copy.ts` | `opens $name from «$list» and returns without another read` (18 and 108 prepared) |
| ABOUT-07: prepared modules out of the total plan, including the total count | `AboutSummary` | Same action cases (4 of 6, 6 total; a separate course shows 1) |
| ABOUT-08: threshold out of the plan maximum, not prepared maximum or status | `AboutSummary` | Same action cases (63 / 125, not prepared maximum 80) |
| ABOUT-03, D4, AC1, criterion 2 and window/copy contract: keep view, query, page and initiating focus when its control survives; share selection within one window, not across windows | `window.ts` (`setAbout`, existing page selection) and `panel.tsx` (copy-local return control and focus effect) | `preserves the filtered page and restores focus only in the initiating copy` (also replaces the source row before a second return); retained list test `reopens the last valid page when the eleventh course leaves the library` |
| ABOUT-04, D1/D4, AC2, criterion 3 and PRD §8.1/scenarios 10 and 13: read-only navigation independent of chat and workspace | `panel.tsx` does not use conversation scope; `setAbout` only publishes its in-memory snapshot | `preserves the filtered page and restores focus only in the initiating copy` (visibility transition and no extra calls); four open/return cases check unchanged Remote call traces |
| ABOUT-05, AC2 and Task 13 handoff: no course, chat or last-place write, no new addressed read or writer; confirmed removal continues to clear the existing selection | `setAbout`, `#forgetRemovedCourse`, existing list adapter | Four open/return cases check unchanged Remote traces; `one visible copy reads; hiding everything retains the subscription and collapses stale reads on show` retains the specific removal and unrelated-course checks |
| Q37, AC2 and criterion 3: drafts not listed, unreadable items not actionable | Existing active-only Host list; `CourseItems` adds entry controls only to `items` and recent cards, not `unreadable` | `projects only active courses from one snapshot with canonical defaults`; `damaged and newer courses remain separately readable without matching healthy courses` |
| AC3, criterion 4, Task 07/12 handoff and DESIGN controls: no placeholder program or Continue action, including on an eligible list item; actual controls use the native Button and host roles | `AboutPage`, `AboutButton`, `course-items-style.ts` | Four action cases see only «К курсам» on About with no program/Continue, assert focus and have zero scoped DOM accessibility violations; wider layouts and future gated controls are outside this slice |

Red/green logs are under `.local/task-runs/dsh-learn-roadmap-06/01/` in this ticket worktree: initial `red-1` lacked the generated Remote; `red-entry` failed after building at the missing title action. Initial `red-focus` had an ambiguous fixture query; `red-focus-rerun` failed on stolen chat focus after a visibility change. `green-focus` passed all 81 library Client cases. Each run has separate stdout, stderr and actual exit files.

The initial `check-initial` exited 1 on JSDoc and void-expression lint errors. `check-rerun` passed those stages and the tests but exited 1 at the required branch-coverage gate (99.88%): Russian few-form and disconnected source scenarios were missing, as well as a branch of the unchanged Runner coordinator. Both ticket scenarios were added to the same composed Client cases; `green-coverage` passed 81/81.

- 2026-12-27 UTC — `check-cover` exited 1 only at the global branch gate: 1,394 tests passed, three skipped; 2,538/2,539 branches. `check-cover.lcov` identifies the sole uncovered branch as `packages/learn/src/host/practice/service/runner/change-coordinator.ts:33`; `unchanged-runner` confirms no diff to that owner from the Task base. `package-cover` exited 0; the offline stage was run separately (`offline`, exit 0, 47/47). This ticket does not change Runner code or waive the gate. The Task coordinator owns re-verification of the common baseline before integration.

- 2026-12-27 UTC — Correction self-check at the existing `apply(ctx)` seam. Scope is list-backed About only: no addressed read, notice, write, native adapter, running stand or later-ticket behavior.

| Rule checked after review | Code | Test or evidence |
| --- | --- | --- |
| LIB-20, D4 and confirmed-removal part of LIB-43: close only the matching About, drop that course's cached entries, and reject their stale actions without changing the canonical page or starting a second read | `window.ts` (`#forgetRemovedCourse`, `openAbout`, existing list lifecycle); no tombstone collection | `confirmed removal cannot restore focus or reopen a stale row during refresh` sends an exact confirmed frame, holds the normal list reply, tries the stale source as the refresh starts, and opens another row before release. Existing `My Learning immediately drops only the removed recent card` and `reopens the last valid page when the eleventh course leaves the library` retain 05 coverage. |
| ABOUT-03, D4 and copy ownership: explicit return restores the initiating copy's surviving control; confirmed removal must not steal focus or focus the removed control | `window.ts` (`returnToLibrary`); `panel.tsx` (copy-local source and focus effect) | Removal case preserves preexisting chat focus and later returns explicitly to the other row; `preserves the filtered page and restores focus only in the initiating copy` retains explicit return from its peer and the disconnected-source case. |
| ABOUT-01 and existing theme roles: row/card and About use the same icon and its layout must survive list failure | `CourseIcon` in `course-items.tsx`; shared base layout in `view-styles.ts` mounted by `panel.tsx` | `keeps the About icon layout when a background list read fails` checks the cover and our mounted stylesheet after failure, not browser geometry or theme rendering. |
| ABOUT-06–08 and `CourseListItem`: use real prepared counts and plan threshold from both entry kinds | `AboutSummary`, explicit typed `aboutCountMessages` beside both dictionaries | Four `opens $name from «$list» and returns without another read` cases assert each entry's distinct counts, module ratio and threshold, including recent activity required by `hasActivity: true`. |
| Layout and ownership standards for this slice | `about-page.tsx` and `about-content.tsx` use named component styles with semantic surface/text roles; existing window/copy rows updated in `docs/ARCHITECTURE.md` | Kept the stacked summary, typography and 16 px inset from the named ready boards. No wide-layout or browser/theme verification claimed. |

Correction logs: `.local/task-runs/dsh-learn-roadmap-06/01/correction/`. `red-removal` exposed both stale reopening and removed-control focus; `red-icon-assertion` exposed the unmounted shared stylesheet. `green-final` passed 83/83 library Client tests. `check` initially exited 1 on complexity and an unnecessary optional chain in the correction; after fixing both, `check-after-lint` exited 0 (1,396 passed, three skipped; 2,544/2,544 branches; 47/47 offline tests). `package` and `diff-final` exited 0. Prior logs are untouched.

- 2026-12-27 UTC — Group 1 resolved. Review compared `11e0a26f24fcb36c4f72cfffcac94dac71876ce5` with `90336b1d7441489f2420d0d518797c8181627044`. On the single targeted recheck of `567ba8af4353e418d5077ce500af6b10c2f1a1e5`, Standards closed both majors, two of three minors, and the naming smell; Spec closed its major and minor. No critical or major finding remains. The remaining Standards minor is the numeric typography and spacing in the named About styles rather than a reused heading role. It preserves the captured hierarchy and does not change semantics; revisit when 05 completes responsive styling, without introducing a second style system.
- The unchanged baseline and the exact implementation rerun both passed `pnpm run check`; the intermittent Runner branch miss from the earlier attempt did not recur, and no Runner code or coverage gate was changed. Exact corrected code passed `pnpm run check`, `pnpm run check:package`, message lint and whitespace checks. Baseline, initial implementation and correction logs are retained separately in `.local/task-runs/dsh-learn-roadmap-06/01/` (`baseline/`, `ticket-branch/`, `correction/`). No mount, Host entry or dependency change; no stand or browser run.
- Handoff to 02: `LibraryWindow` owns the current About entry and preserved library selection; the originating tab copy owns return focus. Feed the confirmed `getCourse` result separately into the existing header/summary, retaining the initiating entry identity for focus and the matching list item only as fallback. No new query, store, window or placeholder program/Continue action belongs to 01. Stop at Group 1.
