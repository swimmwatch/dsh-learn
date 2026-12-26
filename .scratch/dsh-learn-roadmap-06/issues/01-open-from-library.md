# 01: Open About and return to the same library

**What to build:** From a real course row or card, the learner opens the matching «О курсе» header and known summary using the library data already read, then returns to the same view, query, page and initiating control. No chat or saved place changes.

**Blocked by:** None within this plan (Task 05 is already merged).

**Group:** 1

**Status:** ready-for-agent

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

- [ ] An active course row and recent card each open About for their actual course ID from both the title and «О курсе». Show the real title, optional short description and available icon or common icon, plus known counts and threshold from the row. Do not claim a missing description from this data alone.
- [ ] «К курсам» restores the previous view, query and page and returns keyboard focus to the still-present source action in its own copy. A second window can choose a different course.
- [ ] A chat/workspace switch does not choose a different course; reading and returning perform no course, chat or last-place write. No draft or unreadable-list item gets a fake entry.
- [ ] After 06's entry is present, the title no longer points to a temporary program route from 07. Keep the known program destination separate, and do not render a control without an actual target.
