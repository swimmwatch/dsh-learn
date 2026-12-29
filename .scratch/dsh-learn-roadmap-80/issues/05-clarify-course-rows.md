# 05: Restore course-row hierarchy and section labels

**What to build:** Make course rows easy to scan: cover, title, learning facts, progress and «О курсе» retain their emphasis. A learner can tell their section, material progress, points and formal passing apart.

**Blocked by:** [01](01-approve-eight-pager-boards.md) resolved **and** explicit owner approval of all eight actual post-edit exports; [03](03-stabilize-pager-and-activity.md) resolved because it owns the existing `CourseItems` split/slot before row changes. No dependency on 04; their write sets are disjoint.

**Status:** resolved

## Inputs

- [Spec S11–S14 and D6–D7](../spec.md#L27-L32) ([decisions](../spec.md#L58-L64), [visual evidence](../spec.md#L119-L123)); [Task row scope and criteria](../../dsh-learn-roadmap/issues/80-polish-course-library.md#L35-L49) ([criteria](../../dsh-learn-roadmap/issues/80-polish-course-library.md#L74-L76)); [L2–L5/L9](../../dsh-learn-roadmap-64/acceptance-sort.md#L100-L110).
- [LIB-15–20, LIB-47–54](../../../docs/business-logic/library-and-navigation.md#L44-L67), [row facts](../../../docs/business-logic/library-and-navigation.md#L101-L118), [list contract: supplied row fields](../../../docs/contracts/reading.md#L163-L177), [settled cases without full boards](../../dsh-learn-roadmap/issues/05-course-library.md#L179-L189), and [DESIGN Progress](../../../DESIGN.md#L348-L350).
- [Current row facts, controls, row and activity cards](../../../packages/learn/src/client/library/course-items.tsx#L44-L178), [row styles](../../../packages/learn/src/client/library/course-items-style.ts#L24-L144), [English/Russian copy](../../../packages/learn/src/client/library/course-items-copy.ts#L3-L42), and [mounted row coverage](../../../tests/client/library/course-items.test.tsx#L53-L116).

## Screen and state addresses

- `LIB-LIST`: all seven [ready address rows](../map.md#lib-list-board-addresses) at 300/480/640/1440. All/InProgress/Completed show title and cover, metrics and track, section and independent pass outcome, and a soft «О курсе»; the wide row aligns cover / facts and scale / right-side actions. My Learning retains compact current-study rows and existing recent card roles inside 03's stable region. No live «Продолжить» or last/next-lesson work here.
- `LIB-LOAD`: [address rows](../map.md#lib-load-board-addresses) `LOAD-MY-2`, `LOAD-IP-2`, `LOAD-ALL-2` for retained ready rows, not first-load or failure design changes. [C-01/C-02 and C-13](../map.md#component-board-addresses) are the button, progress, pass/threshold and Tag/Pill specimens. Below 100% with formal passing, and 100% below the threshold, retain the approved existing labels and roles; no invented full screenshot. Open the exact current boards at the affected widths from the register paths and record the originals per ID.

## Expected files and focused checks

Write set: [course-items.tsx](../../../packages/learn/src/client/library/course-items.tsx) (row/facts/actions markup only), [course-items-style.ts](../../../packages/learn/src/client/library/course-items-style.ts) (row/cover/facts and control treatment scoped to the library), [course-items-copy.ts](../../../packages/learn/src/client/library/course-items-copy.ts) (section labels through the existing locale), and [course-items.test.tsx](../../../tests/client/library/course-items.test.tsx). Preserve 03's activity region and pager order, 79's semantic roles and the row's existing About return identity. Do not edit `panel.tsx`, `view-styles.ts`, shared icon rules or any About screen. Plan: about 18–26 KB of document excerpts, at most 6 code inputs, about 140–220 changed lines in at most 4 files.

| Rule | Owner if it fails | Smallest sufficient witness |
| --- | --- | --- |
| LIB-15–17/LIB-47–54, D6 | `course-items.tsx` and `course-items-copy.ts`. | Extend existing `course-items.test.tsx:53–116`: a supplied completed/passed row below 100% still shows «Завершён», actual «Материалы», distinct «Баллы» and «Формально пройден»; a supplied in-progress at 100% below threshold still shows «Прохожу» and the existing below-threshold copy, without a pass mark. Assert independent titles/labels, retain diagnostic and unreadable guards rather than simulating grading or threshold changes. |
| LIB-20, D6 | Row title/About action and stable row identity in `course-items.tsx`. | Use the mounted row/action path and existing [About return tests](../../../tests/client/library/about-navigation.test.tsx#L417-L455) as a consumer only if the action/anchor changes. Both entry controls keep the same existing read/route; the title's link treatment does not invent an href or navigation variant. |
| L2–L5/L9 and D6 hierarchy | `course-items-style.ts` and row markup in `course-items.tsx`. | On the authorized candidate use [the existing projected scale and library frames](../../../tests/e2e/stand.spec.ts#L1828-L1923) and matching current board pairs to verify tinted cover, leading title, solid track/accent, distinct point emphasis, three-column 1440 layout and stable pointer/keyboard response. Actual metric projection is test-only; no vendor paint check or same evidence counted as native scoring. |

Planned focused command: `pnpm exec vitest run --project client tests/client/library/course-items.test.tsx tests/client/library/about-navigation.test.tsx`. Only change the row suite; the second is a read-only consumer witness. Route, appearance, contrast and focus results from the [combined disposable check](../map.md#integration-and-verification) remain separate.

## Acceptance criteria

- [ ] Course rows show a tinted cover, a leading title and a soft labelled «О курсе»; title and button still invoke the existing About route. The title is not permanently underlined and has a visible hover/focus response without shifting neighbors.
- [ ] At 1440 px rows are cover / facts and scale / actions in three columns with the wide title hierarchy and space for 12. At narrow widths the existing compact My Learning and course-row composition remain usable, without changing 03's pager/activity regions.
- [ ] «Материалы» is stronger than «Баллы», with a muted solid track and accent fill where a track is shown. «Прохожу»/«Завершён» comes from `section`, independently of the visible pass mark, progress percentage and points. The existing diagnostic, unreadable and threshold presentations are not replaced.
- [ ] Focused row witnesses prove both independent status/progress cases and existing actions; current-board comparisons and actual pointer/keyboard/contrast evidence prove the row composition on the authorized candidate, without a new full-screen mock-up or changes to shared roles.

## Answer

Course rows distinguish supplied section, material progress, points and formal passing. The existing title and «О курсе» actions keep their return identity, with scoped row layout and visible pressed styling. The original Standards reviewer cleared its finding; Spec reported none in this slice. The full locked check on `dc5eb507bcca356ef7aeb18e54273e344cf2a885` passed. Actual row geometry, focus and press paint, contrast and current board pairs are separate product evidence.

## Comments

- 2026-12-29 — Implementation `63b3dd74`: row layout and hierarchy, supplied section shown independently of progress, points and formal passing, and unchanged About action identity. The first focused run passed the four row tests but had no built `dsh-learn/remote` for the About suite; after the standard build, both suites passed 19/19. The new section assertion failed as expected before implementation. Receipts and exact originals: `.local/task-runs/dsh-learn-roadmap-80/g4-05/implementation/`.
- 2026-12-29 — Standards on `0ec3aa7f` found that Outline row actions had lost their prior pressed treatment (major). `8a47657a` restores the existing active token only for enabled healthy-row actions, without changing geometry, Recent, About or routes. The original reviewer closed it on that pin; Spec reported no 05 finding. The three selected mounted tests, both TypeScript projects and scoped lint and formatting passed on the combined correction. Actual movement, pointer/keyboard response, contrast, widths and exact board pairs are separate product evidence, not a component-test pass.
- 2026-12-29 — The corrected [G4 aggregate](04-align-library-controls.md#comments) passed on `dc5eb507bcca356ef7aeb18e54273e344cf2a885` with base `f780607470eee09be8a9b3cec28adc4ddb4202a6`, exit `0`: 3138 Node/client tests passed with 3 skipped and 146 offline stand tests passed. The first aggregate stopped in lint on a separate 04 documentation issue; no test stage ran there. The exact command and private logs are recorded in 04.
