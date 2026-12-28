# Task 05 implementation map

**Plan:** [Approved specification](spec.md), `a5477e994ac86f7156db679f81b93bbd574760a5`; [Task and preparation](../dsh-learn-roadmap/issues/05-course-library.md#preparation). Only the specification handoff rule changes here. This map does not authorize implementation.

## Groups and blocking edges

Run the independent tickets of each group together once approved. The numbers in “Direct prerequisites” omit transitive edges; group integration adds the review/check boundary, not a data dependency. Each slice gives an observable result at its real consumer boundary; no temporary production tool or stub endpoint exists just to make a slice demoable.

| Group | Ticket | Direct prerequisites | Delivered result and edit ownership |
| --- | --- | --- | --- |
| 1 | [01 — Project the readable course snapshot](issues/01-project-course-snapshot.md) | — | Read current-profile authority, separate unreadable rows, derive metrics; owns library snapshot/projection, not common store composition. |
| 1 | [02 — Read Better Sidebar availability](issues/02-read-sidebar-availability.md) | — | Native in-process sign only; owns its adapter and narrow registration, not library storage or Client. |
| 1 | [03 — Seed the opt-in sample set](issues/03-seed-opt-in-sample-set.md) | — | Two distinct authored samples through the existing disposable fixture, retaining its explicit update path; no production files. |
| 2 | [04 — Query one canonical library page](issues/04-query-canonical-page.md) | 01 | Typed Forms, search, stable sorting and paging at the library port; no composition, generation or snapshot edits. |
| 2 | [05 — Derive the recipient diagnostic wait](issues/05-derive-diagnostic-wait.md) | 01 | Connect strict diagnostic facts to the projection; own native table/generation changes only if needed. No editing the selector or publication. |
| 2 | [06 — Replay only confirmed course invalidations](issues/06-replay-confirmed-invalidations.md) | 02 | Own confirmed-change callback, store-independent stream lifetime and replay in Host composition. Integrate with the exact composition output of 02; leave list selector and diagnostic schema alone. |
| 3 | [07 — Expose both library operations in the native archive](issues/07-expose-native-library-operations.md) | 04, 05, 06 | One Gateway service; generated operations and archive verification. Integrate the completed Host slices, no Client mount yet. |
| 4 | [08 — Keep the library live in one window](issues/08-keep-one-window-live.md) | 07 | Mount generated Remote contribution once; one cursor, read/state owner, visible copy lifecycle. First normal list through the registered tab, no temporary route. |
| 5 | [09 — Show status in course rows and cards](issues/09-show-course-status.md) | 08 | Own row/card markup and its copy, including unreadable summaries and diagnostic and action guards. |
| 5 | [10 — Distinguish loading, empty and failed lists](issues/10-show-load-empty-error.md) | 08 | Own list-state presentation and its copy. No row/card or controller changes. |
| 6 | [11 — Browse and verify the four views](issues/11-browse-four-views.md) | 03, 09, 10 | Own visible navigation/search/pager and the ordinary packed-product Playwright scenario through the completed UI and fixture. |

02 → 06 sequences writes to the Host entry; 07 edits the assembled Host only after 04–06. 01 writes the feature's snapshot/projection entry, while 02 writes only the narrow sign boundary outside it. 04 owns selector behavior; 05 can extend the snapshot/projection without changing 04's input or output. 08 owns the window state, the first real native primitive usage and its import/build contract, and gives separate row and list-state presentation boundaries. 09 and 10 change disjoint renderers, locale fragments and focused tests, with shared Client composition integrated once by their parent if needed. 11 adds controls to that real panel rather than driving a parallel render path. 03 needs no other change because Task 60's internal service already exists; 11 is the first consumer depending on its sample set.

## Implementation and review handoff

- Start only after direct approval. The planning fetch observed `origin/main` `79a054b42280951121b682d80838b4a4eaaed40c` containing PR 121's approved head. Fetch and merge the then-current `origin/main` before first code, keep both sides, and reread changed rules. Follow the [spec handoff rule](spec.md#implementation-handoff-rule) for pending PR 122, old lint diagnostics and the no-hard-cap decision. No PR merge, CI retry or rule workaround belongs to this plan.
- The [Shared mechanisms table and worked example](spec.md#implementation-decisions) precede any new mechanism. Verify approved maintenance guidance from the exact references if missing in the implementation checkout. Planned paths are forecasts of responsibilities, not instructions to create one file per function or to split for a count. Keep the [pre-work estimates](../../docs/agents/task-size.md#size); after starting, finish the behavior. Final Standards review answers checklist groups A–C for changed files.
- [Acceptance and test trace](spec.md#prd-11-trace): 01/04/05 own T1; 02/06/07 own the normal native adapter boundary and substitutes in T2; 08–11 exercise T3; 03/07/11 supply T4. Keep one normal integration per adapter and one normal Playwright product run in the current route. 07's normal generated contract includes list plus stream; 11 verifies the learner-facing path through the same product, not another native carrier matrix. The required mount smoke in a relevant future group is not a second product scenario. Reuse [Task 45](../dsh-learn-roadmap/issues/45-package-rpc-storage.md#comments) (158–161) and [Task 60](../dsh-learn-roadmap-60/issues/13-prove-crash-recovery.md#decided-by-dot) (15–24); do not duplicate physical reconnect, process-stop, Docker, OS or database proofs.
- For visual tickets the snapshot paths are relative to the documented [Light 2295 capture root](../dsh-learn-roadmap/screens.md#where-the-designs-are). Open captures by their absolute source path; do not copy them. Use [the complete state index](../design-preparation-2026-11-17/handoff-state-index.json) with each family's rules. No exact-match claim for missing/outdated states or full Dark captures.

## Not in this Task

- Course creation/management or agent draft list (13), notices (14), program (07), About (06), continuation/activity writes (12), diagnosis writers (15/43), removal producer (13), progress/attempt/threshold writers (11/21/25/26), unknown-outcome overlay (11) and chat quotation (41). Future action targets remain absent; the existing events contract may name their future invalidations without implementing those writers.
- No optional model, separate database, raw SQL in services, additional event journal, extra Gateway service or owned transport, new Forms/filter framework, catalog, personal sample data in the archive, or owner-stand changes in planning. Only a second real consumer with the same predicate semantics can justify extraction (Task 54 ticket 20).
- No refactoring Tasks 71–76, PR 122 intervention, or evidence-only ticket for rerunning a dependency proof. The full product check remains a later step.

## Group 1 outcome

- 2026-12-26 — [01](issues/01-project-course-snapshot.md#comments), [02](issues/02-read-sidebar-availability.md#comments) and [03](issues/03-seed-opt-in-sample-set.md#comments) resolved. The original review fixed point was `65cce242aa11f1f434c1b8bb0b0a118c45dd1a2d`. Standards: one major; Spec: one major and one minor, all in 01. The same reviewers closed all three on correction `50835c1061d2ee7374f2f695d65423e6cb96dd34`; no second full review or open finding. Ticket 07 should inject `readPlanVersion` and `readModuleComposition` from their public feature modules into `bindCourseListSnapshot`, keeping one profile opening and the Host root untouched in Group 1.
- Exact corrected code with main `4c697847f271ea975ac5e752962231984a3239f0` merged: frozen install, `pnpm run check`, and `pnpm run check:package` all exited 0. `check`: 1,188 Node/Client passed, two skipped, 46 offline passed and 2,036/2,036 branches; it included the anchored native Plugin Manager integration. Retain the complete check and package evidence in `.local/task-runs/dsh-learn-roadmap-05/group-1-corrected/`.
- One ordinary disposable activation smoke at `205589db04377d09ad746f35827428a46b69ffe1`: start exit 0 on 43180, HTTP 401, installed archive identity and standard startup gate passed; stop exit 0, port released. No model, sample flag or browser. The correction did not touch mount wiring. This is activation evidence, not the library product check. Logs are in `.local/task-runs/dsh-learn-roadmap-05/group-1-mount/`.
- CI remains off. Follow [the local PR checks](https://github.com/swimmwatch/dsh-learn/blob/779709de9d49b71c31171606154ed9b720e22c66/docs/agents/task-runs.md#checks-while-ci-is-off) at the later PR step on the final clean Task commit after taking that step's fresh main; actual PR-title and changelog checks do not apply to a group without a PR. macOS and Windows: not run
- Stop after Group 1; Group 2 awaits Dot's instruction.

## Group 2 outcome

- 2026-12-26 — [04](issues/04-query-canonical-page.md#comments), [05](issues/05-derive-diagnostic-wait.md#comments), and [06](issues/06-replay-confirmed-invalidations.md#comments) resolved. The fixed review range was `86ad69b3ea7c23fe2bc259d36c28a980605c53c4...e0389c5f3ae5e8cd8cbdb60a35ab5315e0499bcd`. Standards: two majors and one minor; Spec: one overlapping major and one minor. The same reviewers closed all findings on `32242a21d92fbb77f4c7e3c0e7508e3f1419aab4` and `098fbe395102781e5124b96669f16c02bdf6a4bf`; no new full review or open issues.
- Exact corrected code `098fbe395102781e5124b96669f16c02bdf6a4bf`, with main `4c697847f271ea975ac5e752962231984a3239f0` already merged: frozen install, `pnpm run check`, and `pnpm run check:package` all exited 0; 1,256 Node/Client passed, two skipped, 46 offline passed, 2,167/2,167 branches. Correction focused tests 81/81. Full evidence under `.local/task-runs/dsh-learn-roadmap-05/group-2-corrected/`; initial run before correction retained separately.
- Group 2 changed Host entry wiring. One ordinary disposable activation at `e0389c5f3ae5e8cd8cbdb60a35ab5315e0499bcd` on reserved port 43180 passed installed archive identity, readiness and HTTP 401. Start and stop exited 0; port released. No model, sample flag or browser. Correction did not touch mount wiring. Evidence under `.local/task-runs/dsh-learn-roadmap-05/group-2-mount/`; not a product check.
- Handoff for 07: connect the existing `bindCourseListSnapshot` to the same current profile store and inject `readPlanVersion` and `readModuleComposition` from their public Authoring/Reading modules; its generation-5 diagnostic fact already reaches the selector. Use `createLibraryService(readSnapshot)`, the existing owner-access and input byte limit at the native adapter, and the one already-composed `LIBRARY_CHANGES` stream. Map typed errors once; no replacement readiness path or transport. Preserve the last handled cursor when reopening after an eviction.
- CI remains off. Actual PR title, changelog, base/head and tree checks are for the later PR step, not this group. macOS and Windows: not run
- Stop after Group 2; Group 3 awaits Dot's instruction.

## Group 3 outcome

- 2026-12-26 — [07](issues/07-expose-native-library-operations.md#comments) resolved. The fixed review range was `4b1911884313a2e417342d96687677207764de91...fdbf2f6639dadeae34263b4a96a9f72c617b1107`. Standards: one major and two minors; Spec: one major and one minor. The same reviewers closed all five on `63d86ce80af67445db1b3fa13332e3aa9b288bbb`; no second full review or open issues.
- The worker fast-forwarded the exact verified ticket commits. Initial frozen install and focused 155/155 passed. Corrected full `check`: 1,269 Node/Client passed, two skipped, 46 offline passed, 2,179/2,179 branches, exit 0. `check:package`, message lint and whitespace checks passed. The normal native integration actually ran, exercised both generated operations on the recovered profile and received `opened` and a confirmed event. Full safe stdout/stderr/exit under `.local/task-runs/dsh-learn-roadmap-05/07/` in the ticket worktree (initial and correction separated).
- One ordinary disposable activation at `fdbf2f6639dadeae34263b4a96a9f72c617b1107` on reserved port 43180 passed installed archive identity, readiness and HTTP 401; stop passed and released the port. No model, sample flag or browser. The correction changed the diagnostic sink, not the mount wiring. Evidence under `.local/task-runs/dsh-learn-roadmap-05/group-3-mount/`; not a product check.
- Handoff for 08: the packed `dsh-learn/remote` is the generated contribution for native `ctx.remote.$mount()`, and `dsh-learn/types` provides the DTOs. The same `dsh-learn` namespace registers only `listCourses` and `watchChanges`; keep native carrier/reopen and the last handled cursor on the Client side. The product Web plugin does not mount this contribution yet. User copy must come from codes/details, not the English RPC diagnostic messages.
- CI remains off. Actual PR title, changelog, base/head and tree checks are for the later PR step. macOS and Windows: not run
- Stop after Group 3; Group 4 awaits Dot's instruction.

## Group 4 outcome

- 2026-12-26 — [08](issues/08-keep-one-window-live.md#comments) resolved. The fixed range was `2a9af48523c833f49ffe2dbd132a3d2534995f94...d3ebc3a6abca3de133a15831e39a55d8ce3b5f02`. Standards: three minors; Spec: two majors and one minor. The same reviewers closed all six on `6413824fe78464d3bd288316311aacc179fb6525`; no second full review or open findings. The fetched main `dd2d4211fabdbd5f545de3b88f5261b7bf5fadf4` changed only the roadmap relative to the already merged rules/source baseline; take the fresh main at the later PR step.
- Initial frozen install passed. Corrected worker `check`: 1,308 Node/Client passed, three skipped, 46 offline passed and 2,331/2,331 branches; focused 71/71. `check:package`, message lint and whitespace checks passed. The built offline Client test mounts the real generated contribution with real React and native primitive, and verifies acceptance before the first read. Keep initial/corrected stdout, stderr and exits in ticket worktree `.local/task-runs/dsh-learn-roadmap-05/08/`.
- Ordinary activation on port 43180: the only start attempt at `d3ebc3a6abca3de133a15831e39a55d8ce3b5f02` was interrupted by a subagent failure; the launcher reported `ELIFECYCLE` and its actual exit code was not captured. The parent verified the Task-owned running process, one redacted readiness record, no inactive-entry warnings, and HTTP 401. `stand stop` exited 0 and released 43180; no repeat, reset, model, sample or browser. The correction did not change mount wiring. Evidence under `.local/task-runs/dsh-learn-roadmap-05/group-4-mount/`; browser activation and theme verification remain for the later product run.
- CI remains off. Actual PR title, changelog, base/head and tree checks are for the later PR step. macOS and Windows: not run
- Stop after Group 4; Group 5 awaits Dot's instruction.

## Group 5 handoff from 08

- [Ticket 08](issues/08-keep-one-window-live.md#comments) owns the single window lifetime and existing built-in module gates. Use `src/client/library/use-course-list.ts` to observe `selection` and `result`; do not open another stream, mount the contribution again, own another window state, or patch the build gates for the same public primitive.
- 09 owns rows/cards: consume the canonical page items and unreadable summaries, keep course actions guarded by available destinations. 10 owns list-state presentation: distinguish `loading`, `ready` and `failed`; use the controller's `retry()` for the same request and map localized copy from outcome categories. Replace the first-list shell's minimal placeholders, keep the parent panel composition singular, and integrate the shared entry point once. The existing component test loader supplies the real pinned primitive bundle and React.
- 11 owns visible view/search/pager controls and the product scenario. `LibraryWindow` already owns `setView`, `setSearch`, `setOffset`, `setCourse`, accepted canonical offset, and same-identity request joining. Do not place those values in a per-copy hook or pass chat identity into the library request. The controller reads the main list only in 08; do not infer that activity cards, fallback reads or the full UI already exist.

## Group 5 outcome

- 2026-12-26 — [09](issues/09-show-course-status.md#comments) (`da8f6b21c00b419ecf7d317423b5149318309d5a`) and [10](issues/10-show-load-empty-error.md#comments) (`70d41f899c8f7b34d96bb4bcccb373367ba7bb42`) resolved; ten of eleven tickets resolved. The fixed range was `efeeea6d1a6c335f5a160d921c5fe6a85dfafdb0...491fe0f1391f96e73a4c91504501ab5222f55715`. Standards: one major and two minors; Spec: two majors (one overlaps Standards) and four minors. Both original reviewers closed their findings on `7fcd3d22da77cbfbad4b9042ce669342bafa54b0`; no new review or outstanding issue.
- 09 focused 4/4 and 10 focused 8/8; integrated correction focused 68/68. On the exact corrected code, `pnpm run check` and `check:package` exited 0: 1,333 Node/Client tests passed, two skipped, 46 offline passed and 2,425/2,425 branches; the native RPC and Sidebar cases executed. Frozen install, `commitlint` and whitespace checks passed. Local logs and earlier type/lint/coverage failures are preserved under `.local/task-runs/dsh-learn-roadmap-05/09/` and `/10/` in the respective worktrees and `group-5-integrated/` and `group-5-review/` in their owning worktrees.
- No mount wiring, package dependency or Host entry changed; no activation was required and none was repeated. No browser, product, PR, model or lasting operation. CI remains off; apply the actual local PR checks in that later step. macOS and Windows: not run
- Handoff for [11](issues/11-browse-four-views.md): use the existing window's `setView`, `setSearch`, `setOffset` and `setCourse`, its ready-only result, explicit initial/page read intent and `libraryEmpty` fact. Reuse the shared `DEFAULT_COURSE_PAGE_SIZE`. The complete shell supplies active nav/search/pager and up to two actual recent results to `CourseItems`; no second controller, no mock data in the production bundle, and no placeholder destinations. Browser focus, contrast and available visual references are still to be verified in the later product run. Stop here until Dot authorizes Group 6.

## Group 6 outcome

- 2026-12-26 — [11](issues/11-browse-four-views.md#comments) resolved; all eleven implementation tickets are resolved. Fixed range `9a2976133679353254cadb6ab970b3b691c258b1...350997fecb0c943d06507c323b76d76ca793506f`. Standards: three majors and two minors; Spec: one major and three minors. Same-reviewer checks closed all original findings on `f2dceab9bd0f178746b0123356fff94cb9ead22c`. The remaining minor concerns measuring border or underline paint without proving the indicator was drawn; actual appearance evidence belongs to the later product run.
- Initial frozen install passed. Corrected `check`: 1,338 Node/Client passed, two optional live-runner tests skipped, 47 offline passed, 2,473/2,473 branches, exit 0. Both native integration cases ran. `check:package`, message lint and whitespace checks passed. Separate safe stdout, stderr and exit under `.local/task-runs/dsh-learn-roadmap-05/11/` in the ticket worktree. No mount wiring change and no activation or product run.
- The ordinary Playwright scenario is implemented and typechecked, not executed. [Product handoff](issues/11-browse-four-views.md#product-check-handoff): two actual fixture courses fit on one page; positive paging uses composed offline tests. Product and PR steps await separate authorization. macOS and Windows: not run

## Final Task review

- 2026-12-26 — The whole Task was reviewed once on both axes at fixed `origin/main` `dd2d4211fabdbd5f545de3b88f5261b7bf5fadf4` versus Task `3428b2c2afd04db8f65dc67a4e40ccc6824abcfe`, starting from all eleven self-check tables. Spec: two major and one minor; same reviewer closed all three on `0d87f00931d1fd93180c6d8b542281f6d5cf60bc`: recover interrupted reads on resume, reject stale failures and remove only the known deleted card immediately. No direct regression and no new full review.
- Standards: zero critical or major, four initial minors. Same reviewer confirmed the actual ordering owner is documented and the unused icon identifier was removed from list facts without changing storage or DTO. Cursor value rules and field paths now have a shared owner; the generic `dsh-learn/invalid-input` code is still repeated at the native boundaries. Named diagnostic interfaces replaced positional extraction on the changed read path; an existing authored-module read still extracts a named pointer type by position. The latter two remain nonblocking; no wire drift was observed, and no wider adapter refactor is needed for the product check. The Group 6 contrast evidence limitation remains separate.
- Standards checklist A–C after recheck: **A 1–5 clean** (feature modules, thin entries, typed cross-feature ports, one window owner). **B 6–13 clean except the B6/7/9 DTO error-code residual** (shared store/queue/fence, native Remote and primitives, locked dependencies, no unused list icon fact). **C 14–19 clean except the C16 authored-module pointer residual** (narrow ports, pure query/pager/metrics transforms, named operations, scoped lifecycle and glossary vocabulary).
- Exact corrected code `0d87f00931d1fd93180c6d8b542281f6d5cf60bc`: focused 210/210; full `check` 1,348 Node/Client passed, two opt-in runner skips, 47 offline passed, 2,496/2,496 branches. Frozen install, `check:package`, message lint and whitespace checks all exited 0; both anchored native cases executed. Separate safe stdout, stderr and exit evidence under `.local/task-runs/dsh-learn-roadmap-05/final-review/` in the correction worktree.
- All implementation tickets resolved; the Task stays claimed. No new mount wiring or activation check, no product/browser run, no PR, no merge, no lasting update and no GitHub CI. Next authorized step is [the product check handoff](issues/11-browse-four-views.md#product-check-handoff), not the PR. macOS and Windows: not run

## Product check outcome

- 2026-12-26 — The ordinary Linux product scenario passed on exact code `71e3f8f25483148c788cb6ff481bc42bac57d2df` (attempt 04, exit 0, one passed). Fresh owned disposable: the standard start built, packed, installed and checked the current artifact, and reported HTTP 401 on reserved port 43180. The archive filename was not captured before reset. Two Task 60 sample courses and `dsh-claude-style@0.24.0` were used only in the disposable profile; no model. Earlier attempts remain failures: 01, active theme before the disabled baseline; 02, base Light text contrast; 03, Claude Light focus contrast 2.995346:1. The setup and product fixes are preserved in `47409aa81818c71f57fc5bdc4eb32d269332fc59`, `ae151e5d0103727a9dc209d98d1d4ab9ab192134` and the commits through the tested head.
- Scenario 13, expected → actual: four views and profile-wide data → both samples found across two native chats/workspaces; search by keyboard and two-way chat independence → passed with filter and selection retained; hide/show without redundant reads → passed; confirmed fixture change followed by visible reread → passed with one observed read. The two real samples fit on one page, with no pager or unsupported actions. Forward/backward paging and corrected offset, disabled pager actions, and failure-state variants remain covered offline, not live page turns or injected product failures.
- Base and Claude Light/Dark: axe violations and incomplete checks were empty, page and console errors were empty, and keyboard focus, the contrast thresholds and scroll-to-end assertions passed. The fixture has 0% progress: only the configured fill paint was measured, not a rendered nonzero fill; exact passing ratios are not recorded. All 16 themed width captures measured exactly 300, 480, 640 or 1440 px. Evidence: `.local/stand/evidence/playwright-ebQwTs/`; full sanitized browser and cleanup stdout/stderr/exit: `.local/task-runs/dsh-learn-roadmap-05/product-attempt-04/`. Attempts 01–03 retain separate outputs. Stop and reset exited 0, no processes or listener remained, and credential-file absence was checked by presence only.
- Compared actual base Light `All Courses` with the matching revision 2295 boards below, and representative base/Claude Dark and Light with `DESIGN.md` roles. Shared differences: two actual courses with zero progress and no pager, future actions, or Help; tighter rows and stronger search/scale borders than the illustrative boards. No pixel-fidelity claim. There are no full Dark design boards; use semantic roles. No live captures for positive page 2, loading/error variants or other unmatched states; use the documented nearest reference for index-only/outdated boards, not a claim that those states were visually passed. Dot verification of the available evidence is still required.

| Actual pane width | Light board, `All / Full content` | Observed layout comparison |
| --- | --- | --- |
| 300 px | `cce83b1c-a731-8066-8008-f1042ed81bf4` | Stacked search and single-column rows match the narrow structure; the English All Courses navigation wraps to another line. |
| 480 px | `6355b972-e08b-8059-8008-f104ef88ada5` | Inline search and single-column rows in both; actual rows omit the future action strip. |
| 640 px | `6355b972-e08b-8059-8008-f1051e8ca6d6` | Same menu/search/list arrangement; shorter rows and more space below the two samples. |
| 1440 px | `f8154918-27cf-80ee-8008-f1980f3efdee` | Side navigation and one content column; actual content starts higher and is wider, with no separate future-action column. |

- To try: Open DSH Learn in Better Sidebar on an isolated stand with the two opt-in samples. Switch library views, search by course title and switch between chats; the library keeps its selection. The fixture is not shipped with the plugin.
- The Task stays claimed pending Dot's review. No PR, main merge, lasting update or GitHub CI. macOS and Windows: not run

## Light state inventory

The PNG filename is the exact board ID. Paths below are relative to the documented capture root; an index-only entry lists its ID and has no captured PNG. This is a path inventory, not a visual pass. Keep the 2295/2345 page-2 caveat and the accepted nearest-reference rule; full Dark screenshots do not exist. Boards specify reference widths, not hard breakpoints.

### LIB-LIST

| Width | Exact indexed state | Light 2295 path or index-only ID |
| --- | --- | --- |
| 300 | `01 Normal / Courses 300 / All / Full content` | `V300-01/cce83b1c-a731-8066-8008-f1042ed81bf4.png` |
| 300 | `01 Normal / Courses 300 / All / Full content / course page 2` | `V300-01/6694e711-09ae-8097-8008-f1af1fc3ac26.png` |
| 300 | `01 Normal / Courses 300 / Completed / Full content` | `V300-01/cce83b1c-a731-8066-8008-f1042ed81b95.png` |
| 300 | `01 Normal / Courses 300 / InProgress / Full content` | `V300-01/cce83b1c-a731-8066-8008-f1042ed7c17f.png` |
| 300 | `01 Normal / Courses 300 / InProgress / Full content / course page 2` | `V300-01/6694e711-09ae-8097-8008-f1af12b1f288.png` |
| 300 | `01 Normal / Sidebar 300 / 01 library / Full content` | `V300-01/cce83b1c-a731-8066-8008-f1042ed5ea7f.png` |
| 300 | `01 Normal / Sidebar 300 / 01 library / Full content / course page 2` | `V300-01/6694e711-09ae-8097-8008-f1aeeeb5a160.png` |
| 480 | `01 Normal / Courses 480 / All / Full content` | `V480-01/6355b972-e08b-8059-8008-f104ef88ada5.png` |
| 480 | `01 Normal / Courses 480 / All / Full content / course page 2` | `V480-01/6694e711-09ae-8097-8008-f1abe89e8394.png` |
| 480 | `01 Normal / Courses 480 / Completed / Full content` | `V480-01/6355b972-e08b-8059-8008-f104ef88ad46.png` |
| 480 | `01 Normal / Courses 480 / InProgress / Full content` | `V480-01/6355b972-e08b-8059-8008-f104ef884f49.png` |
| 480 | `01 Normal / Courses 480 / InProgress / Full content / course page 2` | `V480-01/6694e711-09ae-8097-8008-f1ab77f6a6d7.png` |
| 480 | `01 Normal / Sidebar 480 / 01 library / Full content` | `V480-01/6355b972-e08b-8059-8008-f104ef876b9c.png` |
| 480 | `01 Normal / Sidebar 480 / 01 library / Full content / course page 2` | `V480-01/6694e711-09ae-8097-8008-f1a9e3a2ed3e.png` |
| 640 | `01 Normal / Courses 640 / All / Full content` | `V640-01/6355b972-e08b-8059-8008-f1051e8ca6d6.png` |
| 640 | `01 Normal / Courses 640 / All / Full content / course page 2` | `V640-01/6694e711-09ae-8097-8008-f1a994c094d2.png` |
| 640 | `01 Normal / Courses 640 / Completed / Full content` | `V640-01/6355b972-e08b-8059-8008-f1051e8c67be.png` |
| 640 | `01 Normal / Courses 640 / InProgress / Full content` | `V640-01/6355b972-e08b-8059-8008-f1051e8c664c.png` |
| 640 | `01 Normal / Courses 640 / InProgress / Full content / course page 2` | `V640-01/6694e711-09ae-8097-8008-f1a97744a6a6.png` |
| 640 | `01 Normal / Sidebar 640 / 01 library / Full content` | `V640-01/6355b972-e08b-8059-8008-f1051e88aca7.png` |
| 640 | `01 Normal / Sidebar 640 / 01 library / Full content / course page 2` | `V640-01/6694e711-09ae-8097-8008-f1a7cbc29649.png` |
| 1440 | `01 Normal / Courses 1440 / All / Full content` | `V1440-01/f8154918-27cf-80ee-8008-f1980f3efdee.png` |
| 1440 | `01 Normal / Courses 1440 / All / Full content / course page 2` | `V1440-01/53b4c305-be1e-8076-8008-f1b359addf02.png` |
| 1440 | `01 Normal / Courses 1440 / Completed / Full content` | `V1440-01/f8154918-27cf-80ee-8008-f1980f3efd4f.png` |
| 1440 | `01 Normal / Courses 1440 / InProgress / Full content` | `V1440-01/f8154918-27cf-80ee-8008-f1980f3efb7d.png` |
| 1440 | `01 Normal / Courses 1440 / InProgress / Full content / course page 2` | `V1440-01/53b4c305-be1e-8076-8008-f1b342e4be99.png` |
| 1440 | `01 Normal / S1 — Моё обучение / Full content` | `V1440-01/56dfeee2-bda7-806c-8008-f105dc76d30c.png` |
| 1440 | `01 Normal / S1 — Моё обучение / Full content / course page 2` | `V1440-01/53b4c305-be1e-8076-8008-f1b318097208.png` |

### LIB-LOAD

| Width | Exact indexed state | Light 2295 path or index-only ID |
| --- | --- | --- |
| 300 | `Loading / all / 300 / page1` | `V300-11/f66d7d1d-7e5f-802a-8008-f30961994569.png` |
| 300 | `Loading / all / 300 / page2` | `V300-12/f66d7d1d-7e5f-802a-8008-f3098decd1dd.png` |
| 300 | `Loading / completed / 300 / page1` | `V300-12/f66d7d1d-7e5f-802a-8008-f3095dd38259.png` |
| 300 | `Loading / inProgress / 300 / page1` | `V300-12/f66d7d1d-7e5f-802a-8008-f309319e83b8.png` |
| 300 | `Loading / inProgress / 300 / page2` | `V300-12/f66d7d1d-7e5f-802a-8008-f3098971ddbf.png` |
| 300 | `Loading / library / 300 / page1` | `V300-12/f66d7d1d-7e5f-802a-8008-f307f7cc23e8.png` |
| 300 | `Loading / library / 300 / page2` | `V300-12/f66d7d1d-7e5f-802a-8008-f30965efc7ac.png` |
| 480 | `Loading / all / 480 / page1` | `V480-05/f66d7d1d-7e5f-802a-8008-f30a5cce316c.png` |
| 480 | `Loading / all / 480 / page2` | `V480-06/f66d7d1d-7e5f-802a-8008-f30a865a59f0.png` |
| 480 | `Loading / completed / 480 / page1` | `V480-06/f66d7d1d-7e5f-802a-8008-f30a5a1c981a.png` |
| 480 | `Loading / inProgress / 480 / page1` | `V480-06/f66d7d1d-7e5f-802a-8008-f30a54399102.png` |
| 480 | `Loading / inProgress / 480 / page2` | `V480-06/f66d7d1d-7e5f-802a-8008-f30a82be8dfe.png` |
| 480 | `Loading / library / 480 / page1` | `V480-06/f66d7d1d-7e5f-802a-8008-f30a2e9ecafc.png` |
| 480 | `Loading / library / 480 / page2` | `V480-06/f66d7d1d-7e5f-802a-8008-f30a7f6bd0de.png` |
| 640 | `Loading / all / 640 / page1` | `V640-14/f66d7d1d-7e5f-802a-8008-f30b326058ba.png` |
| 640 | `Loading / all / 640 / page2` | `V640-14/f66d7d1d-7e5f-802a-8008-f30b6ade5e0b.png` |
| 640 | `Loading / completed / 640 / page1` | `V640-14/f66d7d1d-7e5f-802a-8008-f30b2c8a8114.png` |
| 640 | `Loading / inProgress / 640 / page1` | `V640-14/f66d7d1d-7e5f-802a-8008-f30b1f341290.png` |
| 640 | `Loading / inProgress / 640 / page2` | `V640-15/f66d7d1d-7e5f-802a-8008-f30b641fd880.png` |
| 640 | `Loading / library / 640 / page1` | `V640-15/f66d7d1d-7e5f-802a-8008-f30ae83bb01b.png` |
| 640 | `Loading / library / 640 / page2` | `V640-15/f66d7d1d-7e5f-802a-8008-f30b5d31d25b.png` |
| 1440 | `Loading / all / 1440 / page1` | Index only: `bb65c48f-7d07-8089-8008-f30ebdee1c22` |
| 1440 | `Loading / all / 1440 / page2` | Index only: `bb65c48f-7d07-8089-8008-f30ee2817cc7` |
| 1440 | `Loading / completed / 1440 / page1` | Index only: `bb65c48f-7d07-8089-8008-f30eb311d0e7` |
| 1440 | `Loading / inProgress / 1440 / page1` | Index only: `bb65c48f-7d07-8089-8008-f30e74737b69` |
| 1440 | `Loading / inProgress / 1440 / page2` | Index only: `bb65c48f-7d07-8089-8008-f30ed5dc0c77` |
| 1440 | `Loading / library / 1440 / page1` | Index only: `bb65c48f-7d07-8089-8008-f30e0abfd841` |
| 1440 | `Loading / library / 1440 / page2` | Index only: `bb65c48f-7d07-8089-8008-f30ec93b74d1` |

### LIB-ERROR

| Width | Exact indexed state | Light 2295 path or index-only ID |
| --- | --- | --- |
| 300 | `02 Errors / Error / all / load / 300 / Full content` | `V300-03/cce83b1c-a731-8066-8008-f1042ed81d05.png` |
| 300 | `02 Errors / Error / completed / load / 300 / Full content` | `V300-04/cce83b1c-a731-8066-8008-f1042ed81bd4.png` |
| 300 | `02 Errors / Error / inProgress / load / 300 / Full content` | `V300-04/cce83b1c-a731-8066-8008-f1042ed81b0c.png` |
| 300 | `02 Errors / Error / library / load / 300 / Full content` | `V300-04/cce83b1c-a731-8066-8008-f1042ed5eb4b.png` |
| 300 | `Error / all / requested page2 / 300` | `V300-11/f66d7d1d-7e5f-802a-8008-f309d712ae73.png` |
| 300 | `Error / inProgress / requested page2 / 300` | `V300-11/f66d7d1d-7e5f-802a-8008-f309d6b27a97.png` |
| 300 | `Error / library / requested page2 / 300` | `V300-11/f66d7d1d-7e5f-802a-8008-f309d63d5684.png` |
| 480 | `02 Errors / Error / all / load / 480 / Full content` | `V480-03/6355b972-e08b-8059-8008-f104ef88aeb6.png` |
| 480 | `02 Errors / Error / completed / load / 480 / Full content` | `V480-03/6355b972-e08b-8059-8008-f104ef88ad85.png` |
| 480 | `02 Errors / Error / inProgress / load / 480 / Full content` | `V480-03/6355b972-e08b-8059-8008-f104ef885032.png` |
| 480 | `02 Errors / Error / library / load / 480 / Full content` | `V480-03/6355b972-e08b-8059-8008-f104ef879528.png` |
| 480 | `Error / all / requested page2 / 480` | `V480-05/f66d7d1d-7e5f-802a-8008-f30aa59ddf71.png` |
| 480 | `Error / inProgress / requested page2 / 480` | `V480-05/f66d7d1d-7e5f-802a-8008-f30aa55302b6.png` |
| 480 | `Error / library / requested page2 / 480` | `V480-05/f66d7d1d-7e5f-802a-8008-f30aa501678a.png` |
| 640 | `02 Errors / Error / all / load / 640 / Full content` | `V640-03/6355b972-e08b-8059-8008-f1051e8ca7e7.png` |
| 640 | `02 Errors / Error / completed / load / 640 / Full content` | `V640-04/6355b972-e08b-8059-8008-f1051e8ca6b6.png` |
| 640 | `02 Errors / Error / inProgress / load / 640 / Full content` | `V640-04/6355b972-e08b-8059-8008-f1051e8c6735.png` |
| 640 | `02 Errors / Error / library / load / 640 / Full content` | `V640-04/6355b972-e08b-8059-8008-f1051e88fb98.png` |
| 640 | `Error / all / requested page2 / 640` | `V640-14/f66d7d1d-7e5f-802a-8008-f30b906210d0.png` |
| 640 | `Error / inProgress / requested page2 / 640` | `V640-14/f66d7d1d-7e5f-802a-8008-f30b8fc58ed7.png` |
| 640 | `Error / library / requested page2 / 640` | `V640-14/f66d7d1d-7e5f-802a-8008-f30b8f196a1d.png` |
| 1440 | `02 Errors / Error / all / load / 1440 / Full content` | `V1440-04/f8154918-27cf-80ee-8008-f1980f3f1eed.png` |
| 1440 | `02 Errors / Error / completed / load / 1440 / Full content` | `V1440-04/f8154918-27cf-80ee-8008-f1980f3efdad.png` |
| 1440 | `02 Errors / Error / inProgress / load / 1440 / Full content` | `V1440-04/f8154918-27cf-80ee-8008-f1980f3efc7d.png` |
| 1440 | `02 Errors / Error / library / load / 1440 / Full content` | `V1440-04/56dfeee2-bda7-806c-8008-f105dc76d4af.png` |
| 1440 | `Error / all / requested page2 / 1440` | Index only: `bb65c48f-7d07-8089-8008-f30f34ad2552` |
| 1440 | `Error / inProgress / requested page2 / 1440` | Index only: `bb65c48f-7d07-8089-8008-f30f3375a731` |
| 1440 | `Error / library / requested page2 / 1440` | Index only: `bb65c48f-7d07-8089-8008-f30f322b0966` |
