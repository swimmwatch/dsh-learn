# Task 79: Stabilize the panel frame and loading

**Status:** Published for Dot's spec review. Task #137 stays `claimed`. No implementation before the spec and ticket map are accepted.

**Authority:** [DSL-79 preparation and owner answer](../dsh-learn-roadmap/issues/79-stabilize-panel-loading.md#preparation), evidence checkpoint `2f07888ca5dcf98c3675c2e22d914112e0b1e17b`, and fresh `main` `d7f0ba459c21e9a9139f102109ed08d15b2f730f`. Use the 88 verified product PNGs and three verified component sheets in this Task's worktree, indexed by `design/png-artifacts.tsv`. Its SHA-256 is `1ad65f99faa558b2046461bc22713149cdf6f3b41bfc6e2c42e54fa3afcab1b2`. The owner's 2026-12-28 11:41:43 UTC «Да, начинать разработку» defers only [ten wide comparisons](#deferred-design-evidence) to final design acceptance. It is not approval of those states, a Penpot edit, or a waiver of design acceptance.

## Problem and boundary

Library, About, program and lesson do not consistently share their frame, reading region or return position. A quick read can flash a placeholder; a slow or failed read can displace useful content or the heading. Keep the learner oriented during an existing operation, without changing what the operation does. The public Better Sidebar boundary, approved book glyph from DSL-83, existing RPC, change stream, storage, course identity and chat remain unchanged. No new settings, persisted position, operation, variant of the SDK or design edit.

## User stories

| ID | Learner or maintainer outcome |
| --- | --- |
| S1 | The team can reproduce the same Russian course, lists and lesson for DSL-79–82 on a disposable stand without using learner records. |
| S2 | I can move between library, About, program and lesson, and return to the originating list or lesson row without jumping or losing my place. |
| S3 | I can distinguish refresh of what I am already reading from a read of a different target, and retry the right thing if it fails. |
| S4 | I keep context while waiting: no flash on short reads, one quiet placeholder in the correct region for a long new read, and a local error when it fails. |
| S5 | I can use pointer and keyboard and resize the pane without losing focus, content or selection, in base and Claude Style Light/Dark. |
| S6 | The reviewer can compare the actual panel and boards, including all ten deferred wide states, without treating screenshots as proof of interaction or treating a vendor result as Learn's behavior. |

## Decisions

### D1 — One Russian fixture before panel code

Use the [disposable opt-in](../../scripts/stand/sample-course.ts#L11-L31) and [fixture entry](../../tests/fixtures/sample-course/index.ts#L20-L65). The existing [Russian sample inputs](../../tests/fixtures/sample-course/sample.ts#L106-L162) provide starting data and the [seed](../../tests/fixtures/sample-course/reading-fixture.ts#L438-L506) gives an owned seam for prepared and unprepared content. Neither already supplies the board-matching course. Extend this fixture only; keep the existing cases other suites rely on and keep it opt-in and fail-closed outside the owned disposable profile.

- Use «Python: от основ к практике» across routes. Copy the full hierarchy and text from the verified About, program and text-step boards, not a short description or a translated surrogate: six modules with four prepared, 18 prepared lessons, 108 steps, 60/100 threshold, 16% material and 18 points in the representative course. Include lesson 2.1 with six step markers and its full text through «Следующий шаг», short and long code and a harmless synthetic image. «Практический Python» is a display inconsistency noted in preparation, not a separate course. Never describe an unstarted module as being prepared (ABOUT-12).
- Seed representative course names and order, the native in-progress list, a real second page and a short last page through one explicitly named variant of the existing disposable opt-in. Leave the legacy `--with-sample-course` path unchanged; the [G1 receipt](issues/01-russian-reading-fixture.md#comments) records the existing mismatch between its three-course browser expectation and the Linux launcher's source. The ordinary readback asserts actual 0%/0 points, no activity and empty Completed on this baseline; Task 11 owns persisted study progress. For Tasks 79–82 keep one shared test-only map with the expected board values (16% material, 18/100 points, activity and completed rows), separate from seed and product data. Only 06 wires this map through the disposable Playwright page-local response seam for visual comparisons. Distinguish native owned readback, synthetic visual-state evidence and live Penpot board evidence. None substitutes for another. Do not change page-size defaults, real learner data or lasting/acceptance stands.

### D2 — Shared frame, navigation, scroll and focus

Use the existing [panel and window boundaries](../../docs/ARCHITECTURE.md#L131-L157). Align menu rail, header and primary content edges across library, About and program at 1440 px; share the frame at narrow widths, not each screen's internal composition. In lesson, keep the strip, metrics and applicable outline area stable outside the material region. Respond to the actual pane width, not viewport width (NAV-27–28, NAV-42). Keep selected course/step, library input and outcome, outline preference and meaningful focus through resize; local toggles never start a wait indicator.

On forward navigation, start the destination at its intended position. On explicit return, restore the original library view, query, page and usable row, or originating program/lesson row; if it no longer exists, preserve the existing valid fallback rather than focusing a detached row. Remember position/anchor per visible copy only, without writing last place, letting a second copy pull focus, or moving scroll merely to set focus. Back and a new intent cancel or supersede the earlier read. A late reply cannot reopen a route, update a different course or move focus. A chat change does not change course selection, and Learn does not send chat content or change the chat. Measure classic and overlay scrollbar behavior on the actual candidate and correct sideways movement only if observed. Preserve pager placement, search behavior and per-screen layout work assigned to 80–82.

### D3 — Scoped pending, failure and retry

Keep the existing [list and About reads](../../docs/contracts/reading.md#L100-L175), [About states](../../docs/contracts/reading.md#L306-L319), [program contract](../../docs/contracts/reading.md#L388-L428) and [step updates](../../docs/contracts/reading.md#L599-L633). `LibraryWindow` owns route/read lifetime; the [mounted view](../../packages/learn/src/client/library/use-course-list.ts#L11-L31) renders its snapshot and keeps the existing one-visible-copy indicator ownership. No second request or stream for the summary, skeleton or a different copy. Keep the agreed cancellation, stale reply and version guards; the presentation timer never changes a request's identity or settles a read.

| Case | Keep visible | Waiting, failure and retry |
| --- | --- | --- |
| Library initial read | Menu, title and applicable search/pager geometry | Long wait occupies the list region only. Failed first read is not an empty library; retry the same read. |
| Library already has a confirmed list | Its rows and stable controls | Do not replace the list on refresh/reread. The page-2 skeleton boards are reference shapes, not a new paging rule; Task 80 owns search/paging composition and interactions. |
| About opened from a course row | Title, short description, tabs and available summary/counts/metrics | Reserve space for missing facts; only the missing region waits or fails. Keep confirmed About on refresh; honor the existing safe fallback for missing/damaged records, without inventing fields or rendering obsolete data under another course. |
| Program first read or reread | Matching header and available program context; a confirmed program stays on reread | Skeleton only when the program structure is not known and the wait is long. A failure confined to the outline keeps readable material; local retry requests the outline only. |
| Same open step reread or change event | The confirmed shown material; keep valid state per the existing edition contract | Do not show a new-target skeleton or silently replace material. A newer edition is offered under STEP-20. Exact removal and retry eligibility follow the existing contract. |
| New course/step, including Next or retry of that target | Shared lesson regions and only facts valid for the target | Reserve the material region immediately, show its skeleton if long, replace that region with the target error on failure, and retry only that address. Never show the previous step as its material or enable mark/quote while it is pending or failed (STEP-19, NAV-30). |

One Learn skeleton with four contextual shapes (list, About, program and text material) uses `--dsw-alias-bg-skeleton`. Delay the appearance, not the read: a reply before the delay shows no skeleton; after it, only the waiting region has one localized indicator per request. A quick error uses the same reserved region. Cancel obsolete presentation on settle, Back, change of target or disposal; reassignment between visible copies does not restart the same read. Use a soft shimmer without a new framework and a static placeholder under reduced motion. Do not copy the prototype footer, stack status and skeleton for the same read, or render an overlay that changes navigation.

### D4 — Theme semantics and control states

Use native semantic surface, border, ink, accent and focus roles and the existing public primitives where appropriate. Where base Light layer fills coincide, distinguish adjacent meaningful surfaces with a suitable native tone, not an arbitrary outline or theme-specific selector. Use muted solid progress tracks with an accent fill; meaningful inputs, scales, focus and states require at least 3:1 contrast without rounding. Leave a readable button/card's border soft. Follow the [C sheets and design rules](../../docs/agents/design-acceptance.md#L7-L31), not fixed Penpot colors. Check rest, hover, keyboard focus, pressed, selected and disabled on the controls Learn owns. Geometry stays still. Address a mouse-only focus ring or missing press response only when reproduced and owned by Learn; do not override the SDK globally. Keep motion short, interruptible and off for reduced motion. Task 86 owns all-screen theme acceptance and the native sidebar issues transferred from 83; do not change the glyph, launcher or shared workflow here.

## Acceptance mapping

The numbers below refer to [PRD §11](../dsh-learn/prd.md#L429-L462). These are preservation/surface requirements unless explicitly a new visual behavior above.

| PRD scenarios | DSL-79 coverage | Stories and decisions |
| --- | --- | --- |
| 4 and 13 | Library → About → arbitrary prepared lesson (ready, pending and failed states); independent chat and read-only course facts. No creation, diagnostics or attempt UI. | S1–S4, D1–D3 |
| 10 | Preserve the current panel course/step across navigation, Back and host chat/workspace switches. Durable place and draft restoration and chat deletion are unchanged, not implemented here. | S2–S3, D2–D3 |
| 5, 14 and 17 | Show separate confirmed progress and points where already supported; navigation and retry never count as study or change scores/threshold. No mark/progress calculation or pass-state behavior is added. | S1, S3, S5; D1, D3–D4 |
| 12 and 21 | A reread never silently replaces the shown step or changes results. Source adaptation, publication, grading and version writes are not part of this Task. | S3, D3 |
| 20 | No quote action for pending/failed target; normal quoting belongs to Task 41. No chat or draft writes here. | S3, D3 |
| 1–3, 6–9, 11, 15–16, 18–19, 22–30 | Outside scope: course authoring/diagnostics, exercises/attempts, rule writes, transfer and execution environments. Preserve existing behavior without new tests of those workflows. | No implementation |

State names follow the [screen registry](../dsh-learn-roadmap/screens.md#L20-L57); `…` stands for the exact indexed width/name suffix, not an invented state. The retained inventory contains 98 product states and three sheets; 88 product states and all sheets have verified PNGs at this checkpoint.

| Group | Mapped states | Stories and decisions |
| --- | --- | --- |
| `LIB-LIST` | `01 Normal / Courses … / All`, `InProgress`, `Completed`; `S1 — Моё обучение` and `Sidebar … / 01 library`; indexed page-2 variants | S1–S2, S5–S6; D1–D2, D4 |
| `LIB-LOAD` | `Loading / library`, `all`, `inProgress`, `completed` across widths and their indexed page-2 variants | S2, S4–S6; D2–D4 |
| `LIB-ABOUT` | `01 Normal / Course … / About`, `Loading / about`, `02 Errors / Error / about / description` | S1–S6; D1–D4 |
| `NAV-PROGRAM` | `01 Normal / Sidebar … / 02 syllabus`, `Program 2.1`, `Program 2.2`, `S2 — Программа курса` | S1–S3, S5–S6; D1–D4 |
| `NAV-LOAD` | `Loading / syllabus / … / page1` at all four widths | S2–S6; D2–D4 |
| `TEXT-STEP` | `01 Normal / Sidebar … / 03 text`, `S3 — Текстовый шаг` open or with outline hidden; `Loading / text` including hidden-outline; `02 Errors / Error / text / load` and `navigation-only` | S1–S6; D1–D4 |
| `C-01`, `C-02`, `C-05` | `Button — Base`, `Button — State matrix`, `Dialog, Tooltip, Popover и общие состояния`: reference for labelled control and status appearance, not new dialogs or components | S4–S6; D3–D4 |

## Verification seams and order

1. **Fixture first.** Use the [stand sample entry](../../scripts/stand/sample-course.ts#L18-L31) and one real in-process readback on an owned disposable profile. A failing read belongs to the owned fixture files, not a reason to run vendor checks. Do not start a stand just to resolve 01. The variant's live browser use belongs to 06 on the authorized disposable stand, with no model or real key needed for these read paths.
2. **Component contract.** Reuse [mounted `apply(ctx)` and deferred RPC/event replies](../../tests/client/mounted-panel.ts#L24-L144). Add or extend focused assertions in the existing library/window, About, program refresh and step window suites. Failure should point to `panel.tsx`, `library/window.ts`, its read owners or the shared presentation being changed. Exercise both sides of the delay, single indicator with two visible copies, retained summary/list/material, local failures, exact retry, newer edition, Back or switch while pending and out-of-order settlement. Assert independently expected labels, addresses and retained elements; do not duplicate known native RPC, stream, browser, or library behavior.
3. **Running layout and interaction.** Reuse the [library appearance driver](../../tests/e2e/library-appearance.ts#L589-L647), the existing text-step appearance and [owned fixture change](../../tests/e2e/library-fixture-change.ts#L42-L71) through [stand browser acceptance](../../docs/TEST-STAND.md#L54-L60). Record header, rail, content edge and scroll before, during and after library → About → program → lesson, scrolled Back, Next, retry, change event, course switch, fast double actions and resize. Check pointer, keyboard focus and pressed states, reduced motion and both scrollbar behaviors. Collect short video/frames for perceptual cases; DOM assertions alone do not prove this. The confirmed timed/failing reply control is the component seam; the stand sample command confirms a real change, not a general way to pause arbitrary reads. Use existing scoped browser/fixture control only if it can produce the required delayed, reordered and failed reads. If not, surface the precise missing stand seam before ticket approval under [workflow step 3](../../WORKFLOW.md#route-larger-task); do not add a production fault hook, turn a component test into a claimed browser pass, or drop the live evidence requirement.
4. **Fresh design reviewer at the end.** On the actual candidate compare base Light at 300, 480, 640 and 1440 px with the exact boards. Also inspect base Dark and available approved `dsh-claude-style` Light/Dark; report actual loaded theme/build. No unapproved theme installs. Record sensitive geometry separately from screenshot differences, hover and keyboard focus separately, and axe/contrast results for Learn's changed surfaces. Require the deferred evidence below in addition to the [design acceptance procedure](../../docs/agents/design-acceptance.md#L43-L50). Fix and recheck all critical or major findings before PR/merge; a missing comparison is not a pass.

Before the first implementation edit, fetch fresh `main` again and preserve the merged DSL-83 registration and all shared rule changes. The implementation sequence starts with D1 before any panel code; subsequent ownership slices are D2, D3 and D4, planned and accepted in `/to-tickets`. Do not start tickets from this spec step. Keep the project check pipeline for implementation. No runtime tests, stand startup or vendor verification are part of publishing this spec.

## Deferred design evidence

All rows below are 1440 px and were deferred during preparation. The owner supplied their exact originals from Viewer Inspect PNG 1× at final acceptance; the ten IDs, dimensions, byte counts and hashes are verified in the private evidence registry. This clears only the original-PNG debt, not the live design comparisons. Pair each exact board with the actual candidate in the same Russian fixture state, and record geometry and applicable approved behavior; older pending list examples do not override LIB-24. No synthetic image, neighboring board, preview-only reference or earlier scope decision may stand in for an original. No Penpot change is authorized.

| Group | Exact indexed state | Board ID |
| --- | --- | --- |
| `LIB-LIST` | `01 Normal / Courses 1440 / InProgress / Full content` | `f8154918-27cf-80ee-8008-f1980f3efb7d` |
| `LIB-LIST` | `01 Normal / Courses 1440 / Completed / Full content` | `f8154918-27cf-80ee-8008-f1980f3efd4f` |
| `LIB-LOAD` | `Loading / inProgress / 1440 / page1` | `bb65c48f-7d07-8089-8008-f30e74737b69` |
| `LIB-LOAD` | `Loading / completed / 1440 / page1` | `bb65c48f-7d07-8089-8008-f30eb311d0e7` |
| `LIB-LOAD` | `Loading / all / 1440 / page1` | `bb65c48f-7d07-8089-8008-f30ebdee1c22` |
| `LIB-LOAD` | `Loading / library / 1440 / page2` | `bb65c48f-7d07-8089-8008-f30ec93b74d1` |
| `LIB-LOAD` | `Loading / inProgress / 1440 / page2` | `bb65c48f-7d07-8089-8008-f30ed5dc0c77` |
| `LIB-LOAD` | `Loading / all / 1440 / page2` | `bb65c48f-7d07-8089-8008-f30ee2817cc7` |
| `TEXT-STEP` | `01 Normal / S3 — Текстовый шаг — Программа скрыта / Full content` | `56dfeee2-bda7-806c-8008-f105dc7728ee` |
| `TEXT-STEP` | `02 Errors / Error / text / load / 1440 / program hidden / Full content` | `56dfeee2-bda7-806c-8008-f105dc774eba` |

## Out of scope

- 80: pager move and approval, live search and library composition; 81: About/program composition; 82: lesson/outline styling and image reservation; 83: approved glyph; 84/85: native control and page/content motion; 86: stage-wide theme acceptance. Reuse shared regions, fixture and roles instead of giving those tasks parallel loaders or frames.
- Marking, quoting, durable place, preparation, practice, scoring and continuation behavior; no new course data schema, SDK dependency, host profile or deployment. Penpot exporter diagnosis is independent of this implementation.
