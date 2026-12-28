# Task 07 implementation map

**Plan:** [Specification](spec.md) approved at `46172878343b2a9ed1a94ef70cd2e507f499121c`; [Task and Preparation](../dsh-learn-roadmap/issues/07-course-program.md#preparation). The Task remains `claimed`. This plan does not authorize implementation.

## Groups and blocking edges

| Group | Ticket | Direct prerequisites | Deliverable and exclusive edit ownership in the group |
| --- | --- | --- | --- |
| 1 | [01 — Read the published program](issues/01-read-published-program.md) | — | Native read/projection, public types and typed RPC; one normal Host integration. |
| 2 | [02 — Open the program page](issues/02-open-course-program.md) | 01 | First mounted end-to-end entry, program states, reading target and the existing window's inputs/outcomes; includes the shared presentation wiring subsequent tickets consume. |
| 3 | [03 — Show the lesson frame, markers and outline](issues/03-show-lesson-and-outline.md) | 02 | Lesson and outline components, panel wiring, local layout, copy/locale and focused Client tests. Does not edit stream or window read logic. |
| 3 | [04 — Keep the selected program and step current](issues/04-keep-program-current.md) | 02 | Existing window read, invalidation and recovery logic with stream, focused Client tests and ordinary Playwright assertions. Does not edit renderers, locale or styles. |

01 publishes the shared contract before either Client slice uses it; no placeholder transport or duplicate DTO. Within Group 3, 03 needs the read and selection intents already mounted by 02, not 04's freshness implementation. 04 uses those same mounted intents and mock replies for isolated coverage; the visible outline failure/recovery assertion and ordinary installed scenario consume the integrated 03+04 result. If a change to the agreed intents proves necessary, coordinate it on the Task branch, not by concurrent edits of shared files. The [size estimates](../../docs/agents/task-size.md#size) are planning estimates, not stopping criteria after work starts. A change to an approved test seam goes to Dot first.

Task 13 is related, not blocking: [the second merge reuses the first's `ModuleView` projection](../dsh-learn-roadmap/issues/13-agent-course-tools.md#dependencies) without routing agent tools through Client RPC or building another projection. Recheck fresh `origin/main` before code and at integration; resolve shared ownership in this Task only. Use Task 54/60's native readers, store and recovery, and Task 05's single window/stream owner. No preparatory code or worktree changes in another Task.

## Story and decision trace

Story numbers and D1–D6 refer to [the specification](spec.md#user-stories). Where a row lists several tickets, each owns only the cited responsibility.

| Stories | Decisions | Tickets and acceptance surface |
| --- | --- | --- |
| 1 | D1 | 02: user opens the program from the library title. |
| 2–3 | D1–D3 | 01: ordered typed facts and metrics; 02: all planned modules and lesson metrics shown. |
| 4–5 | D1–D3 | 02: first step without writes or a skip warning; 03: marker selection stays read-only; 04: ordinary scenario confirms neither omission nor selection earns credit. |
| 6–7 | D2–D3 | 01: truthful published readiness; 02: captions, empty state and chat-only preparation; 03: non-actionable outline caption. |
| 8–9 | D2–D3, D5 | 01: existing diagnostic interpretation and published composition; 02: keep names, explain wait; 04: change events unlock or refresh without restart. |
| 10–13 | D2–D4 | 01: header and marker metadata; 03: show metrics, markers, current/collapsed outline and progress. |
| 14–16 | D1, D4–D5 | 02: per-window intents registered; 03: pin/menu, overlay and resize/focus; 04: single subscription and independent windows/chat/workspace. |
| 17–18 | D5–D6 | 02: one skeleton, known summary and same-course retry; 04: apply only current requests. |
| 19–21 | D1, D4–D6 | 03: render outline failure and recovered selection; 04: local retry, stale responses, reorder and vanished target. |
| 22 | D2, D5–D6 | 01: typed refusals; 02: distinguish unreadable from transient program failure; 04: return on removal/absence/deletion. |
| 23 | D1, D4 | 02/03: wrap titles and implement accessible presentation; 04: verify actual width/theme/focus. |

**[PRD §11 scenario 4](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части):** 01 returns the prepared targets, 02 opens the later lesson at its first step, 03 exposes direct marker and outline navigation, and 04 joins the observable no-write scenario and published refresh. Scope intersections with other scenarios are exactly the [specification's boundaries](spec.md#scenario-and-design-coverage), not separate acceptance scenarios for 07.

## Rule and contract trace

Use the [Task rule table](../dsh-learn-roadmap/issues/07-course-program.md#business-logic) (47–74), [navigation rules](../../docs/business-logic/library-and-navigation.md#3-программа-курса-и-переходы) (249–299, 305–326, 355–363) and [program read contract](../../docs/contracts/reading.md#getprogram) (386–426).

| Requirement | Implementing tickets |
| --- | --- |
| NAV-01, COURSE-01/15 — hierarchy, ordinal labels distinct from identity | 01 projects order and IDs; 02 and 03 display them; 04 preserves ID selection on reorder. |
| NAV-02–04/13/41 — arbitrary lesson, first step, no skip warning | 01 supplies targets in order; 02 selects first step; 03 opens any allowed lesson; 04 verifies scenario 4. |
| NAV-05/06 — no credit for opening or skipping | 02/03 issue navigation intent only; 04 asserts read-only calls and unchanged completion. |
| NAV-07–10 — unprepared module metrics, no lesson or action, chat explanation | 01 projects readiness; 02/03 render contextual captions and 02 explains chat-only preparation. |
| NAV-11/12 — weights/maxima, completed and total steps, earned/maximum points | 01 projects; 02 displays on page, including a zero maximum where applicable. |
| NAV-14–17/38 — icon markers, no side arrows, names and completion check | 01 supplies marker facts; 03 renders and dispatches selection. |
| NAV-18/19 — lesson header and course/module progress; PROG-01/08/13 — completion and rounding | 01 projects separate score and progress; 02/03 show the view data, with 03 owning lesson and outline chrome. |
| NAV-20/40 — current lesson in a module/lesson tree, not step rows | 03. |
| NAV-25/39/43/44 — one beside-step preference, manual narrow overlay | 02 supplies window intent; 03 renders and preserves layout behavior. |
| NAV-27/28/42 — actual container widths, no lost selection/input/focus | 03 for the responsive frame, 02 for program layout, 04 for ordinary browser verification. |
| NAV-29 — initially expanded, no remembered collapse | 03. |
| NAV-45 — named menu left and «Моё обучение» right | 03. |
| NAV-31 — outline error must not hide an open step | 03 renders; 04 isolates state and retry. |
| NAV-32/33 — live confirmed publication and no partial lesson | 01 owns authoritative read; 04 owns invalidation/refresh. |
| NAV-34/35 and LIB-28 — vanished target, stable ID reorder, latest equal and smaller reply rules | 04, using IDs from 01. |
| NAV-36/37 — independent windows, not tied to chat/workspace | 02 mounts one real route; 04 proves activity and selection isolation. |
| NAV-46 — one real loader, zero local-toggle loaders | 02/03 render the appropriate region; 04 checks shared reads and recovery. |
| NAV-50/51 — wrapping and omission of the inert footer icons | 02/03 wrap; 03 omits icons. |
| NAV-47/49, LIB-56, DIAG-34/46 — names visible, explain waiting, unlock on completion | 01 derives the wait; 02/03 respect it in selection; 04 rereads on `lessons-opened`. |
| LIB-20 / LIB-43 — temporary entry and course refusals | 02 takes title for now; 01 maps refusals; 04 returns to refreshed library. |
| `getProgram`, `listCourses`, `watchChanges` — contract, single snapshot and stream, errors | 01 owns typed read and errors; 02 consumes native read and presents program states; 03 presents outline states; 04 keeps one stream/live refresh, exact retry/return and stale handling. |

## State and snapshot trace

Use the [read-only Light 2295 root](../dsh-learn-roadmap/screens.md#where-the-designs-are) and the [specification's state names](spec.md#scenario-and-design-coverage). Exact paths/IDs are reproduced in the owning tickets' tables; the cross-ticket behavioral checks in 04 reference those same paths.

| Task state | Presentation owner and snapshot table | Behavior owner |
| --- | --- | --- |
| Library → program loading, known summary and skeleton | [02: `NAV-LOAD` at all four widths](issues/02-open-course-program.md#screens-and-snapshot-paths); missing 1440 export uses S2 geometry and 640 skeleton | 02 entry/read; 04 current read |
| Program loaded and choose lesson at its first step | [02: `02 syllabus`, S2](issues/02-open-course-program.md#screens-and-snapshot-paths) | 01 view; 02 selection; 03 frame |
| No prepared lessons, stopped/failed preparation reference, recipient waiting | [02: C-05/C-13 with the existing layout; no full boards](issues/02-open-course-program.md#screens-and-snapshot-paths) | 01 readiness; 02 explanation; 04 unlock; no 17/18 action or writer |
| Program error and same-course retry | [02: `syllabus / load` errors at all widths](issues/02-open-course-program.md#screens-and-snapshot-paths) | 01 refusal; 02/04 retry/refusal routing |
| Open outline, current lesson, lesson header/markers, pin and menu | [03: `Program 2.1`/`2.2`, C-11 and wide reference](issues/03-show-lesson-and-outline.md#screens-and-snapshot-paths) | 02 intent; 03 layout; 04 stable selection |
| Outline error and recovery to the same selected lesson | [03: `program21`/`program22` error/recovery](issues/03-show-lesson-and-outline.md#screens-and-snapshot-paths); wide side-by-side error geometry plus recovered 640 tree, no 1440 recovery board | 03 renders; 04 isolates read and leaves the step intact |
| Change event, reorder, stale reply or course removal | Same currently displayed state, then its valid successor; no separate board | 04, retaining prior structure until valid refresh |

## Verification handoff

Run only our behavior tests per [AGENTS.md](../../AGENTS.md#what-to-test) (68–76). 01 owns the normal native RPC call for the read adapter; the ordinary product scenario verifies the whole installed UI, not a second transport proof. Mock time, error, abort and competing response paths at the existing seams. Do not start a stand or reserve a port at planning; later [reserve the first free unreserved port at first start](../../docs/agents/task-runs.md#disposable-stand). No model. Keep separate full sanitized stdout, stderr and exit status under `.local/task-runs/dsh-learn-roadmap-07/` for the first failure and reruns. CI stays off; the [exact local gates](https://github.com/swimmwatch/dsh-learn/blob/779709de9d49b71c31171606154ed9b720e22c66/docs/agents/task-runs.md#checks-while-ci-is-off) apply at the later workflow steps, including the actual PR metadata only when a PR exists.

## Not in this Task

- Task 06 About page and eventual title ownership; Task 08 `getStep`, content, step-load errors and Next (NAV-21–24/30); Task 12 last place, stored outline visibility (NAV-26), preferences and drafts. The task does not restore a saved place even when `NAV-RESTORE` succeeds.
- Task 11 marks and Task 21 results, content/answer access gates in their respective operations (NAV-48), Tasks 17/18 preparation operations and real long-operation captions, Task 43 diagnostic creation/answers and import, Task 13 agent tools, and course export. Only read their existing facts or contract events where needed for the program.
- No schema/table creation, progress writes, own stream, new transport, UI kit, panel chat, breadcrumb/step rows in the outline, inert footer icons, search or editing the program. No future-feature placeholders, dependency proof, extra task, model or stand activity during this step.

## Group 1 outcome

- 2026-12-26 — [01](issues/01-read-published-program.md#comments) resolved. The native owner-panel `getProgram` reads one published course snapshot using existing storage and RPC. No Client consumption, progress writes or new store. The shared `ModuleView` agreement with Task 13 remains in force.
- Initial native integration and `check:package` passed. The first full run failed on old generated-endpoint expectations; a rerun failed at 99.88% branch coverage, then two attempts hit a 5-second `storage-generation.test.ts` timeout. The complete rerun with `VITEST_MAX_WORKERS=2` passed before review (1,367 tests, three skipped, 100% branches, and 47 offline stand regressions). The first correction aggregate failed at `return-await` lint; the corrected run on `530802d403685f446f7b996f090c16a0f9cff3ff` passed (1,370 tests including the generated native RPC, three skipped outside this ticket, 47 offline stand regressions, and `check:package`). Whitespace and commit lint passed. Separate stdout, stderr and exit status are retained under `.local/task-runs/dsh-learn-roadmap-07/group-1-ticket-01/` and `group-1-corrections/`.
- Required ordinary Host activation on `1768b1844f1c116b92b59815613bdfe407521b7c` passed on reserved port `43180`: standard start exited 0 with readiness and HTTP 401, standard stop exited 0 and released the port. No sample, model, browser or reset. Corrections did not change mount wiring. Evidence is under `.local/task-runs/dsh-learn-roadmap-07/group-1-activation/`. This is not a product check.
- Review base `938a82b445f5ee1f02657e13d62c4402dfbf000c`. Standards and Spec each found one major and three minor issues. The same reviewers closed all findings in their focused recheck; no major or critical issue remains. CI stays off; no PR. Stop here until the instruction for Group 2.

## Group 2 outcome

- 2026-12-26 — [02](issues/02-open-course-program.md#comments) resolved. The title now opens the real program through the existing window and `getProgram`. The program distinguishes loading, empty, wait and error states. A prepared lesson opens at its first step in memory, without a write. The full lesson chrome and notified refresh stay with 03 and 04.
- Original `check` failed on Client type coverage, then import order and JSDoc; recovery passed on `6c6a89399aa43cc24f184053ad9827226dc9c4fb` (1,381 tests, four skipped including the native RPC due to the installation-root value, and 47 offline stand regressions). The first correction focused and aggregate runs failed on the unreadable-reason mapping and lint, respectively. Corrected `4768cba354be02a3ca2bc51f9bb957e275158056` passed 86 focused cases, `VITEST_MAX_WORKERS=2 pnpm run check` with the native release root (1,387 tests including the generated RPC, three unrelated opt-in skips, 100% branches and 47 offline stand regressions), `check:package`, whitespace and commit lint. Evidence is under `.local/task-runs/dsh-learn-roadmap-07/group-2-ticket-02/` and `group-2-corrections/`.
- Reviews against base `3b395797c69de9524467874ee15d1e342d5e2bbc`: Standards found one major and five minor issues; Spec found two major and two minor issues. In the one targeted recheck, all majors and all Spec findings closed. Standards recorded two non-blocking minors: typed declarations still repeat the wire names used by the shared runtime constants; repeat activation of the same diagnostic-wait lesson leaves focus on the button while the already visible explanation remains. No second full review or additional correction round.
- No manifest, dependency or Host entry/mount change: Client composition passes the existing native method to the same window and contribution. No additional stand activation, new reservation, browser, model, PR or GitHub CI. Stop until Group 3 is authorized.

## Group 3 outcome

- 2026-12-27 (UTC) — [03](issues/03-show-lesson-and-outline.md#comments) and [04](issues/04-keep-program-current.md#comments) resolved. The frame, direct markers and responsive outline use the existing window; one stream refreshes accepted program data, preserves the current step across reorder or outline errors, and returns to a refreshed library on a course refusal or matching removal. Navigation remains read-only. Main `6365b061cf2405fe5e12eff8f23e17cc078c0082` was incorporated before the group, retaining Task 77's readability changes and Task 07's course entry. A type-only boundary kept the two implementation paths disjoint.
- Reviews against base `4d629e48b787475984ed977304fb5859c50a73e9`: Standards found two major and three minor issues plus a naming judgement; Spec found two major and two minor issues (one major also in Standards). The same reviewers closed all majors after `f124b54623dac79b6c5d1d80c8966c88654266b8` in one targeted recheck. Remaining minor: indexed loading/error/recovery geometry is not deterministically exercised by the ordinary browser fixture. Mounted tests prove those behaviors, not browser geometry. Ordinary Playwright assertions are prepared, not run; retain this limitation in step 6.
- Combined check first failed a TypeScript test locator option; rerun passed (1,445 tests, three skipped, 47 offline stand regressions). The correction's earlier full run missed two focus branches; the final rerun on `f124b54623dac79b6c5d1d80c8966c88654266b8` passed: 96 focused tests, 1,449 Client/Node tests including the native RPC, three unrelated opt-in skips, 2,824/2,824 branches, 47 offline stand regressions and `check:package`. Retained separate stdout, stderr and exit status under `.local/task-runs/dsh-learn-roadmap-07/group-3-ticket-03/`, `group-3-ticket-04/`, `group-3-integrated/` and `group-3-corrections/`.
- Mounting did not change; no live activation, new reservation, actual product check, model, PR, GitHub CI, main merge or lasting-stand update. Final whole-Task review follows within the implementation step.

## Whole-Task review outcome

- 2026-12-27 (UTC) — Reviewed `origin/main` at `6365b061cf2405fe5e12eff8f23e17cc078c0082` through `1ab2739d1126440bdab494843f86750efbbf376a`. Standards found one major and four new minors. Checklist A passed (composition, storage, projection, adapter and window each have an owner); B passed after unifying runtime reason constants and recovering the selected course read across a carrier interruption; C passed after naming the public reader ports and the guarded diagnostic read stages. The replay assertion verifies exactly one notice per matching frame. Spec found one major (stale target could be selected after a failed refresh) and one new minor (open-step isolation evidence); both were corrected without a new seam or operation. A late or unmatched reply cannot displace the current reading frame.
- The same reviewers rechecked only their findings in `1ab2739d1126440bdab494843f86750efbbf376a..f7ff1824aade234a42909405ce7c8d4008317006` and closed all new findings. No critical or major issues remain. Existing minor limits from Groups 2 and 3 remain as recorded, including deterministic browser geometry of loading/error/recovery. The normal Playwright scenario is prepared; only the offline mounted tests have run for those failures and for independent open steps across windows.
- Initial whole-review correction run failed at the global branch threshold (2,840/2,841). The exact rerun on `f7ff1824aade234a42909405ce7c8d4008317006` passed: 1,456 Client/Node tests including the generated native RPC, three unrelated opt-in skips, 2,841/2,841 branches, and 47 offline stand regressions. Frozen install, `check:package`, whitespace and commit-message lint passed. Separate stdout, stderr and actual exit files are in the Task worktree under `.local/task-runs/dsh-learn-roadmap-07/final-review-corrections/`.
- Implementation is complete. The Task remains `claimed`. Next is the separate product check on the own disposable stand, reusing reserved `43180`, with no model. Do not treat successful local checks as evidence of rendered geometry or of an installed product run.

## Product check outcome

- 2026-12-27 (UTC) — Attempt 04 passed the ordinary opt-in Playwright product scenario (one test, exit 0) on `488cf5c5a6f303672f75189998d954197c92b643`. The fresh isolated Task 07 stand on reserved `43180` returned HTTP 401 and the standard installer verified the packed files. Tested archive: `dsh-learn-43cff8270897.tgz`, SHA-256 `43cff8270897fb857fad1223d3ec6c401a37014e913adbb504c585e0d9b39b69`. Used the existing Task 60 sample and `dsh-claude-style@0.24.0` only in the disposable profile; no model. `pnpm run check` on the same source passed (1,456 tests, three unrelated opt-in skips, 2,841/2,841 branches and 47 offline stand regressions).
- **PRD scenario 4 and carried-forward library scenario.** The installed library opened from the native sidebar, accepted keyboard search and preserved the filter across visibility, workspace and chat changes. In «Чтение карты», the first prepared lesson stayed at `0 / 1` while lesson 3.1 opened first. Its marker was current and focusable, and opening it did not send a write or change progress/score from zero. The same open lesson/marker survived native workspace and chat switches without an extra program read. The existing fixture command published exactly one change (exit 0); `getProgram` advanced from `changeNumber` 1 to 2 with unchanged progress and score, the library reread, and the outline and marker kept the same selection. The fixture has one marker per lesson, so selection of a different marker and isolation between independent windows are still evidenced by the mounted regressions, not by this live scenario.
- **Ready-state visual check.** Program and outline were captured at actual pane widths 300/480/640/1440 in base and Claude Light/Dark. Keyboard focus, selected row, wrapping, unavailable lesson without an action, text/indicator contrast and axe assertions passed. Axe violations and incomplete checks, uncaught page errors and console errors were all empty. On Light `02 syllabus` boards `cce83b1c-a731-8066-8008-f1042ed63cac`, `6355b972-e08b-8059-8008-f104ef8795ed` and `6355b972-e08b-8059-8008-f1051e895c2c`, the product follows the title/vertical-module/right-metric arrangement; number labels are neutral rather than blue. For `S2 — Программа курса` (`56dfeee2-bda7-806c-8008-f105dc774f0a`), the final 1440 images show the course summary grouped at the top, with the extra known metrics preserved; the new ready-layout assertion passed in all four themes.
- **Outline comparison.** The ready `Program 2.1`/`2.2` boards at 300 (`cce83b1c-a731-8066-8008-f1042ed7969b`/`cce83b1c-a731-8066-8008-f1042ed7ffdf`), 480 (`6355b972-e08b-8059-8008-f104ef883fe0`/`6355b972-e08b-8059-8008-f104ef884da9`) and 640 (`6355b972-e08b-8059-8008-f1051e8c06a6`/`6355b972-e08b-8059-8008-f1051e8c0846`) show the same overlay arrangement; Light product captures use the active theme's light surface, high-contrast selected fill and outlined empty progress tracks instead of the dark surface, blue selection and solid tracks in the boards. At 1440 the side outline and toolbar use the wide composition reference `56dfeee2-bda7-806c-8008-f105dc772764` plus the 640 ready tree; this is not a wide error capture. Dark was checked using native semantic roles and the running contrast assertions, not a full Dark board. Fixture titles, language, number of rows and progress differ intentionally; lesson body, Next and prototype controls are out of scope.
- **Limits and first failures.** Loading, program/outline failure and recovery behavior remains covered by the mounted tests. Ordinary browser evidence does not deterministically reproduce their geometry, and the missing wide loading PNG and wide ready/recovery boards were not treated as matched. Attempt 01 was incomplete: without the product opt-in it passed only the base library smoke. Attempt 02 failed at Claude Light/300 on selected lesson text contrast (3.121888781312851 < 4.5); the runner's capture fault lost full browser stdout/stderr for that attempt, but its original exit 1, exact assertion excerpt and screenshots were preserved. `31e0db16111b4a551a7ad1869596da1c6ab7f108` fixed that contrast and passed attempt 03. Comparison then showed the wide left summary spread vertically rather than grouping at the top (S2); `488cf5c5a6f303672f75189998d954197c92b643` fixed it and passed attempt 04. No new fixture or error injection was used; no pixel-perfect claim.
- **Evidence and cleanup.** Separate sanitized stdout, stderr and actual exit files for attempts are under `.local/task-runs/dsh-learn-roadmap-07/product-attempt-01/` through `product-attempt-04/`. Attempt 04 evidence is under `.local/stand/evidence/playwright-IT9Vhv/`; a private copy of the safe logs and 52 PNGs was preserved outside the repository. Standard stop and `reset --discard-credentials` exited 0; `43180` has no listener and the disposable credential file is absent. No PR, main merge, lasting stand, or GitHub CI.
- **What the owner can try:** In DSH Learn, open «Чтение карты» by its title, choose lesson 3.1 before lesson 1.1 and open the outline. The current marker and lesson are shown without recording a last place or giving credit for skipped work.
