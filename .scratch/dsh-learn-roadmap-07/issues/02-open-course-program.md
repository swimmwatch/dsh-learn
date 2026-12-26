# 02: Open a course and read its program page

**What to build:** Open the program by course title from the real DSH Learn tab, show the indexed loading, ready, empty and failure states, and accept a prepared lesson as the first-step target without writing progress. Give the reading frame a real selection to render in 03 and keep one window owner for 04.

**Blocked by:** [01 — native program read](01-read-published-program.md), for the real operation and canonical DTOs.

**Status:** ready-for-agent

## Inputs

- [Specification stories 1–8, 17–18, 22–23](../spec.md#L15-L39) (17–24, 33–34, 38–39), [D1–D3/D6](../spec.md#L43-L48), [Task scope and states](../../dsh-learn-roadmap/issues/07-course-program.md#L29-L41) (29–41, 76–89) and [PRD scenario 4](../../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) (425–432).
- [LIB-20/56, LIB-28/43](../../../docs/business-logic/library-and-navigation.md#L50-L62) (50–62, 92–99, 150–155); [NAV structure and access](../../../docs/business-logic/library-and-navigation.md#L249-L269), [load/error/empty states](../../../docs/business-logic/library-and-navigation.md#L305-L326), [getProgram errors](../../../docs/contracts/reading.md#L414-L426).
- [Design package](../../design-remaining-2084/coding-agent-current/README.md#что-читать) (5–13), [DESIGN roles, controls and responsive layout](../../../DESIGN.md#colors) (198–237, 296–303, 335–350, 375–377), [spec state names and board references](../spec.md#L54-L78).
- Existing seam and candidates: [Client mount and locale](../../../packages/learn/src/client/index.ts#L21-L45), [locale composition](../../../packages/learn/src/client/locale.ts#L1-L26), [Remote shapes](../../../packages/learn/src/client/host-types.ts#L36-L74), [panel composition](../../../packages/learn/src/client/panel.tsx#L29-L109), [course titles](../../../packages/learn/src/client/library/course-items.tsx#L71-L157), [window snapshot boundary](../../../packages/learn/src/client/library/window.ts#L85-L164), [existing `apply(ctx)` test harness](../../../tests/client/mounted-panel.ts#L121-L155), [mounted retry precedent](../../../tests/client/panel.test.tsx#L76-L159).

## Screens and snapshot paths

Paths are relative to the read-only [Light 2295 root](../../dsh-learn-roadmap/screens.md#where-the-designs-are) (7–12). The full names match [the index](../spec.md#scenario-and-design-coverage) (54–59); each filename is an exact state ID.

| State | 300 px | 480 px | 640 px | 1440 px |
| --- | --- | --- | --- | --- |
| `NAV-PROGRAM`: `02 syllabus` / `S2 — Программа курса` | `V300-02/cce83b1c-a731-8066-8008-f1042ed63cac.png` | `V480-02/6355b972-e08b-8059-8008-f104ef8795ed.png` | `V640-02/6355b972-e08b-8059-8008-f1051e895c2c.png` | `V1440-02/56dfeee2-bda7-806c-8008-f105dc774f0a.png` |
| `NAV-LOAD`: `Loading / syllabus / … / page1` | `V300-12/f66d7d1d-7e5f-802a-8008-f3092c1dc11d.png` | `V480-06/f66d7d1d-7e5f-802a-8008-f30a345d7c73.png` | `V640-15/f66d7d1d-7e5f-802a-8008-f30af4742a3a.png` | `bb65c48f-7d07-8089-8008-f30e2987e6ec`, index only: S2 geometry plus 640 skeleton and known summary |
| `NAV-ERROR`: `Error / syllabus / load` | `V300-05/cce83b1c-a731-8066-8008-f1042ed63d5e.png` | `V480-04/6355b972-e08b-8059-8008-f104ef87969f.png` | `V640-06/6355b972-e08b-8059-8008-f1051e895cde.png` | `V1440-05/56dfeee2-bda7-806c-8008-f105dc775049.png` |

No full board for an all-unprepared course, preparation failed or stopped, or waiting diagnosis. Use C-05 empty `C-05/e24280e9-9035-8039-8008-eaad05365601.png`, C-13 reference `C-13/e24280e9-9035-8039-8008-eaad05c12691.png` and D3; the operational captions and actions of Task 17/18 are not implemented here.

## Expected files

Under `packages/learn/src/client/`: `index.ts` and `host-types.ts` (existing native binding), `library/course-items.tsx` and `panel.tsx` (title intent, route and current-reading handoff), `library/window.ts` (initial program/selection and transient outline intent boundary), `reading/program-page.tsx` and `reading/program-copy.ts` (page and its strings), `locale.ts` (register copy). Tests: `tests/client/mounted-panel.ts` and `tests/client/program-page.test.tsx`. Keep shared wiring narrowly changed; plan about 25–33 KB of document inputs, eight code inputs and about 330–370 changed lines across ten files, with most existing-file edits small. State and route stay with the existing window/panel; do not add a parallel controller. Ticket 03 takes the existing reading target and outline intents, and 04 finishes invalidation and recovery behavior at that boundary.

## Acceptance criteria

- [ ] A user opens the program from an active course title in the existing tab and returns to «Моё обучение». Before Task 06 the title is the sole interim entry; no dead action or About implementation. The read uses only `getProgram(courseId)` through the existing contribution.
- [ ] Show ordered module and lesson rows, metrics and wrapping titles; use one skeleton during load and keep the known title/progress/points. Render the indexed first error distinctly from empty, retry the same course on transient unavailability, and distinguish an unreadable program from that transient error.
- [ ] Unprepared and all-unprepared states keep weights/maximums and caption; no click starts work. The waiting course retains names and returns the LIB-56 explanation on lesson selection, without sending to chat, selecting a step, opening another chat or offering a diagnostic action.
- [ ] With earlier work unfinished, selecting a different prepared lesson sets its first step ID in memory only, without writes or a skip warning. The existing panel switches to the selected lesson frame with its title; pass the same selection and window intents to 03 without creating an alternate render/test entry.
- [ ] Through `apply(ctx)` with the existing mounted-panel fixture, assert title/return, page states, retry/refusal/caption, waiting click and read-only entry into the selected lesson. Assert the exact first step ID at the existing window seam when not yet visible in the frame. A failing request, target selection or return changes `client/index.ts` or `library/window.ts`; title/markup/copy/focus failure changes `library/course-items.tsx`, `panel.tsx` or `reading/program-page.tsx`/`program-copy.ts`. Defer actual pixel/width/contrast checks to the ordinary browser route.

## Comments

- 2026-12-26 — Implementer self-check. The approved seams are the mounted `apply(ctx)` fixture and `LibraryWindow`; no extra vendor test, transport or stand. `NAV-PROGRAM` and `NAV-ERROR` inspected against all four Light 2295 samples; `NAV-LOAD` against the three captures with the approved 1440 S2/640 fallback. C-05 informs the empty state and C-13 the captions and metrics. The pixel, contrast and real-browser checks stay on the ordinary product route.

| Rule | Code | Evidence |
| --- | --- | --- |
| Criteria 1/5, story 1, D1, LIB-20: one interim title action, native mounted tab, return to My Learning. | `library/course-items.tsx`, `client/index.ts`, `panel.tsx`, `LibraryWindow.returnToLearning` | `the course title opens one pending program with the known summary and returns to My Learning`; recent cards exercise their own title in `course-items.test.tsx`. |
| D2, `getProgram` request/result §§386–412: only `courseId`, existing contribution and canonical snapshot, no write or content read. | `reading/api.ts`, `host-types.ts`, `client/index.ts` | Mounted title and later-lesson tests assert exact program requests and read-only call sequence. The ordinary generated Host integration stays in 01. |
| D3, NAV-01/07/08/11/12/33, stories 2–3/6: preserve plan and lesson order, distinct progress and score, weights and maxima including zero, caption without partial lessons. | `reading/program-page.tsx` (`ProgramModule`, `ProgramModules`) | `ordered modules and metrics give access to a later prepared lesson even with unfinished work`; `all-unprepared modules keep their planned maximum and explain chat-only preparation`. |
| NAV-09/10, story 7 and C-05: no preparation action; explicit chat-only guidance and all planned modules remain. | `ProgramModules` and `reading/program-copy.ts` | `all-unprepared modules keep their planned maximum and explain chat-only preparation`. |
| LIB-56, NAV-47, story 8: show names and explain the diagnostic wait on lesson choice, without entering a step or changing chat. | `LibraryWindow.selectLesson`, `ProgramPage`, existing LIB-56 dictionary | `a waiting course keeps lesson names and supplies guidance only when a lesson is chosen`. |
| D1, PRD scenario 4, NAV-02–06/13/41, stories 4–5: choose a later prepared lesson at its exact first step without credit, warning or persistence. | `LibraryWindow.selectLesson`, `ProgramRoute.target`, `ProgramPage` | `ordered modules and metrics give access to a later prepared lesson even with unfinished work`; `the window hands off the first step of the explicitly chosen lesson` checks IDs, invalid target and memory-only outline/step intents for 03. |
| Criteria 2/5, D6, NAV-46, story 17: one skeleton keeps known title and metrics; another visible copy presents it if needed. LIB-28: abandoning a request cannot replace the returned view. | `LibraryWindow`, `use-course-list.ts`, `ProgramPage` | `the course title opens one pending program with the known summary and returns to My Learning`; `one visible copy presents the pending structure and returning abandons that read`. Activity refresh and competing current-course reads belong to 04. |
| D6, LIB-43, `getProgram` errors §§414–424, stories 18/22: transient errors retry the same course; unreadable, missing and deleting replies are distinct from empty; do not expose Remote diagnostics. | `reading/api.ts`, `LibraryWindow.retryProgram`, `ProgramFailure` | `transient failure retains the known summary and retries the same course`; `an unreadable program is not an empty program and offers no automatic retry`; `a non-retryable program failure … cannot look like empty data`. Automatic library refresh on course refusal stays in 04. |
| NAV-27/42/50, story 23, DESIGN roles and layout: titles wrap, narrow and wide use panel width, semantic buttons, visible focus, no prototype controls. | `reading/program-style.ts`, `program-page.tsx`, `library/view-styles.ts`, `panel.tsx` | Mounted title, later-lesson and retry tests assert named control roles, focus and a ready-page axe check. Actual width, pixels and theme contrast are 04/product-check evidence, not inferred from the snapshots. |
