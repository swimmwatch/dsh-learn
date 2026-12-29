# DSL-80 implementation map

**Progress: 5/5 tickets resolved.** [DSL-80 / #138](../dsh-learn-roadmap/issues/80-polish-course-library.md) stays `claimed`. Dot accepted [specification](spec.md) `9709adb33d1db3d71641c652bd5c54f4a88cbd39` for ticket planning on `42d3c50653cdda8dabb4706650019987d09f81bd`; the later image approval is recorded separately below.

## Decisions so far

- 2026-12-29 — G1/01 is resolved: the owner approved the top pager on all eight actual revised boards (Penpot 2350) after delivery of both Library overviews. [Exact approval, original IDs and SHA-256](issues/01-approve-eight-pager-boards.md#answer). G2/02 is unblocked by G1; use these eight originals, not the pre-move files or the overview crops, and keep the current evidence requirement for other states.
- 2026-12-29 — The [G2 evidence update](issues/02-search-by-title.md#comments) adds 58 exact PNGs at revision 2351 for the indexed Courses lists, loading and errors, and C-05/C-06. Reuse those originals when an exact state and width match in later groups. `LIST-ALL-2` at 300 is geometry-only because its headings and labels are missing; it is not a usable full visual reference. This neither replaces the eight approved revision 2350 originals nor covers other states outside these 58 addresses.
- 2026-12-29 — [G2/02 resolved](issues/02-search-by-title.md#answer): title search, obsolete-read protection, exact Retry and confirmed About return passed both targeted review rechecks and the full local check. The original-only review is not a running-panel comparison. G3/03 is next and was not started.
- 2026-12-29 — [G3/03 resolved](issues/03-stabilize-pager-and-activity.md#answer): stable pager and activity composition passed both review rechecks and the complete locked local check on `a715c742` with two Vitest workers. The two earlier failed checks remain recorded. Live product evidence is still separate; 04 and 05 are unblocked with disjoint write sets.
- 2026-12-29 — [G4/04](issues/04-align-library-controls.md#answer) and [G4/05](issues/05-clarify-course-rows.md#answer) resolved after both review rechecks and the complete locked local check on `dc5eb507`. The first G4 lint failure remains recorded separately. All five tickets are resolved; the whole-Task review and separate product check remain before any release decision.

## Groups and blocking edges

| Group | Ticket | Direct blockers | Owned outcome | Expected product and test diff |
| --- | --- | --- | --- | --- |
| G1 | [01 — Move only the pager on eight boards](issues/01-approve-eight-pager-boards.md) | Resolved; design approved | Exact design-only move, eight inspected actual exports and explicit owner approval recorded. | 0 product files; eight existing board groups; documentation only in Git. |
| G2 | [02 — Search as the learner types without losing the source page](issues/02-search-by-title.md) | Resolved; G1 design approval recorded | Pause/immediate title search, current-only results and confirmed About origin through the existing window owner. | Up to 5 files; about 180–250 lines. |
| G3 | [03 — Keep paging and the list start stable](issues/03-stabilize-pager-and-activity.md) | 01 resolved **and** image approval; 02 resolved | Approved top pager, stable read-area controls and reserved «Моё обучение» activity region. | Up to 6 files; about 230–300 lines. |
| G4 | [04 — Restore library navigation and search-control layout](issues/04-align-library-controls.md) | 01 resolved **and** image approval; 03 resolved (02 transitively) | Width-aware library menu and search controls with stable selected/focus states. | Up to 3 files; about 100–180 lines. |
| G4 | [05 — Restore course-row hierarchy and section labels](issues/05-clarify-course-rows.md) | 01 resolved **and** image approval; 03 resolved | Clear read-only course rows: cover, facts/scale and actions, plus independent section and pass indicators. | Up to 4 files; about 140–220 lines. |

02 owns the window intent and its panel/search wiring. 03 writes the same `panel.tsx` to compose page order and therefore follows 02; it does not change window read policy. 04 then owns only library navigation/search selectors in `view-styles.ts` and controls in `views.tsx`, both already used by earlier slices. 05 builds on 03's `CourseItems` separation of activity/heading, pager and rows. Only 04 and 05 run together: 04 owns `views.tsx`, `view-styles.ts` and `views.test.tsx`; 05 owns `course-items.tsx`, `course-items-style.ts`, `course-items-copy.ts` and `course-items.test.tsx`. Their other references are read-only; 05 scopes cover styling to library rows rather than editing the shared icon/rail styles. If the necessary paths stop being disjoint, Dot sequences the work before anyone edits them; do not move a shared file to manufacture parallelism.

## Current evidence gate and paths

Address a board through **DSH Learn → named page (page ID below) → exact board ID**. The address register is an index, not a live check or a permission grant. Expected original path in the owning DSL-80 worktree is `.local/task-runs/dsh-learn-roadmap-80/design/<board ID>.png`; keep Ticket 01's before/after originals separately under `design/01/before/` and `design/01/after/`. The `after` files of the eight approved IDs are the design originals for subsequent comparisons, not the pre-move files. Record page and board IDs, exact state, revision if observed, source, dimensions and digest in the retained receipt. The DSL-79 `design/<board ID>.png` files and the Light 2295 archive are historical references only. No replacement PNG, binary or private browser/profile evidence goes into Git.

Before writing code for each affected state, open its exact current board per [Material](../../docs/agents/design-acceptance.md#L33-L45). Use [spec evidence rules](spec.md#L119-L129): if current access/export fails, report the actual gap and stop the affected part; do not invent or substitute. Ask when a design is truly absent, ambiguous or conflicts with an unsettled requirement. Reuse settled empty, pass/threshold and diagnostic treatments rather than drawing new boards. Only 01 changes Penpot. Historical page-2 skeletons do not override the confirmed-page retention rule; document the intentional difference in the affected current pairs. The `*` cells are the three 1440 requested-page-2 PNGs missing from the historical archive, not evidence that the indexed live designs are absent. The 640 My Learning pre-move archive lacks readable pager glyphs; check the real board and export, without widening the design edit.

For subsequent groups, first check `design/02/rev2351/verified.json` in the same private evidence directory. It now covers the exact 1440 `ERR-ALL-2` and `ERR-IP-2` IDs despite the historical `*`; the `ERR-MY-2` ID is outside that capture. For `LIST-ALL-2` at 300, pair only its visible geometry and record the missing-text portion as blocked, not replaced by a wider original. Other `LIST-MY-*`, `LOAD-MY-*`, `ERR-MY-*` and component IDs not in the two saved sets retain their own evidence requirements.

| Width | Penpot page | Page ID |
| --- | --- | --- |
| 300 | 03 Mobile — 300 | `cce83b1c-a731-8066-8008-f10426df505d` |
| 480 | 04 Mobile — 480 | `6355b972-e08b-8059-8008-f10499b5f8ed` |
| 640 | 05 Panel — 640 | `6355b972-e08b-8059-8008-f10516204281` |
| 1440 | 06 Desktop — 1440 | `6355b972-e08b-8059-8008-f10543f0f470` |

### LIB-LIST board addresses

[Indexed names](../design-preparation-2026-11-17/handoff-state-index.json#L1-L46) and [spec mapping](spec.md#L87-L96). `<w>` is the column width. On 1440 only, `Sidebar <w> / 01 library` is named `S1 — Моё обучение`. The four `LIST-ALL-1` and four `LIST-MY-1` cells are the **only** editable boards.

| State key | Indexed name | 300 | 480 | 640 | 1440 |
| --- | --- | --- | --- | --- | --- |
| `LIST-MY-1` | `01 Normal / Sidebar <w> / 01 library / Full content` | `cce83b1c-a731-8066-8008-f1042ed5ea7f` | `6355b972-e08b-8059-8008-f104ef876b9c` | `6355b972-e08b-8059-8008-f1051e88aca7` | `56dfeee2-bda7-806c-8008-f105dc76d30c` |
| `LIST-MY-2` | `01 Normal / Sidebar <w> / 01 library / Full content / course page 2` | `6694e711-09ae-8097-8008-f1aeeeb5a160` | `6694e711-09ae-8097-8008-f1a9e3a2ed3e` | `6694e711-09ae-8097-8008-f1a7cbc29649` | `53b4c305-be1e-8076-8008-f1b318097208` |
| `LIST-IP-1` | `01 Normal / Courses <w> / InProgress / Full content` | `cce83b1c-a731-8066-8008-f1042ed7c17f` | `6355b972-e08b-8059-8008-f104ef884f49` | `6355b972-e08b-8059-8008-f1051e8c664c` | `f8154918-27cf-80ee-8008-f1980f3efb7d` |
| `LIST-IP-2` | `01 Normal / Courses <w> / InProgress / Full content / course page 2` | `6694e711-09ae-8097-8008-f1af12b1f288` | `6694e711-09ae-8097-8008-f1ab77f6a6d7` | `6694e711-09ae-8097-8008-f1a97744a6a6` | `53b4c305-be1e-8076-8008-f1b342e4be99` |
| `LIST-DONE-1` | `01 Normal / Courses <w> / Completed / Full content` | `cce83b1c-a731-8066-8008-f1042ed81b95` | `6355b972-e08b-8059-8008-f104ef88ad46` | `6355b972-e08b-8059-8008-f1051e8c67be` | `f8154918-27cf-80ee-8008-f1980f3efd4f` |
| `LIST-ALL-1` | `01 Normal / Courses <w> / All / Full content` | `cce83b1c-a731-8066-8008-f1042ed81bf4` | `6355b972-e08b-8059-8008-f104ef88ada5` | `6355b972-e08b-8059-8008-f1051e8ca6d6` | `f8154918-27cf-80ee-8008-f1980f3efdee` |
| `LIST-ALL-2` | `01 Normal / Courses <w> / All / Full content / course page 2` | `6694e711-09ae-8097-8008-f1af1fc3ac26` | `6694e711-09ae-8097-8008-f1abe89e8394` | `6694e711-09ae-8097-8008-f1a994c094d2` | `53b4c305-be1e-8076-8008-f1b359addf02` |

### LIB-LOAD board addresses

| State key | Indexed name | 300 | 480 | 640 | 1440 |
| --- | --- | --- | --- | --- | --- |
| `LOAD-MY-1` | `Loading / library / <w> / page1` | `f66d7d1d-7e5f-802a-8008-f307f7cc23e8` | `f66d7d1d-7e5f-802a-8008-f30a2e9ecafc` | `f66d7d1d-7e5f-802a-8008-f30ae83bb01b` | `bb65c48f-7d07-8089-8008-f30e0abfd841` |
| `LOAD-MY-2` | `Loading / library / <w> / page2` | `f66d7d1d-7e5f-802a-8008-f30965efc7ac` | `f66d7d1d-7e5f-802a-8008-f30a7f6bd0de` | `f66d7d1d-7e5f-802a-8008-f30b5d31d25b` | `bb65c48f-7d07-8089-8008-f30ec93b74d1` |
| `LOAD-IP-1` | `Loading / inProgress / <w> / page1` | `f66d7d1d-7e5f-802a-8008-f309319e83b8` | `f66d7d1d-7e5f-802a-8008-f30a54399102` | `f66d7d1d-7e5f-802a-8008-f30b1f341290` | `bb65c48f-7d07-8089-8008-f30e74737b69` |
| `LOAD-IP-2` | `Loading / inProgress / <w> / page2` | `f66d7d1d-7e5f-802a-8008-f3098971ddbf` | `f66d7d1d-7e5f-802a-8008-f30a82be8dfe` | `f66d7d1d-7e5f-802a-8008-f30b641fd880` | `bb65c48f-7d07-8089-8008-f30ed5dc0c77` |
| `LOAD-DONE-1` | `Loading / completed / <w> / page1` | `f66d7d1d-7e5f-802a-8008-f3095dd38259` | `f66d7d1d-7e5f-802a-8008-f30a5a1c981a` | `f66d7d1d-7e5f-802a-8008-f30b2c8a8114` | `bb65c48f-7d07-8089-8008-f30eb311d0e7` |
| `LOAD-ALL-1` | `Loading / all / <w> / page1` | `f66d7d1d-7e5f-802a-8008-f30961994569` | `f66d7d1d-7e5f-802a-8008-f30a5cce316c` | `f66d7d1d-7e5f-802a-8008-f30b326058ba` | `bb65c48f-7d07-8089-8008-f30ebdee1c22` |
| `LOAD-ALL-2` | `Loading / all / <w> / page2` | `f66d7d1d-7e5f-802a-8008-f3098decd1dd` | `f66d7d1d-7e5f-802a-8008-f30a865a59f0` | `f66d7d1d-7e5f-802a-8008-f30b6ade5e0b` | `bb65c48f-7d07-8089-8008-f30ee2817cc7` |

### LIB-ERROR board addresses

| State key | Indexed name | 300 | 480 | 640 | 1440 |
| --- | --- | --- | --- | --- | --- |
| `ERR-MY-1` | `02 Errors / Error / library / load / <w> / Full content` | `cce83b1c-a731-8066-8008-f1042ed5eb4b` | `6355b972-e08b-8059-8008-f104ef879528` | `6355b972-e08b-8059-8008-f1051e88fb98` | `56dfeee2-bda7-806c-8008-f105dc76d4af` |
| `ERR-MY-2` | `Error / library / requested page2 / <w>` | `f66d7d1d-7e5f-802a-8008-f309d63d5684` | `f66d7d1d-7e5f-802a-8008-f30aa501678a` | `f66d7d1d-7e5f-802a-8008-f30b8f196a1d` | `bb65c48f-7d07-8089-8008-f30f322b0966` `*` |
| `ERR-IP-1` | `02 Errors / Error / inProgress / load / <w> / Full content` | `cce83b1c-a731-8066-8008-f1042ed81b0c` | `6355b972-e08b-8059-8008-f104ef885032` | `6355b972-e08b-8059-8008-f1051e8c6735` | `f8154918-27cf-80ee-8008-f1980f3efc7d` |
| `ERR-IP-2` | `Error / inProgress / requested page2 / <w>` | `f66d7d1d-7e5f-802a-8008-f309d6b27a97` | `f66d7d1d-7e5f-802a-8008-f30aa55302b6` | `f66d7d1d-7e5f-802a-8008-f30b8fc58ed7` | `bb65c48f-7d07-8089-8008-f30f3375a731` `*` |
| `ERR-DONE-1` | `02 Errors / Error / completed / load / <w> / Full content` | `cce83b1c-a731-8066-8008-f1042ed81bd4` | `6355b972-e08b-8059-8008-f104ef88ad85` | `6355b972-e08b-8059-8008-f1051e8ca6b6` | `f8154918-27cf-80ee-8008-f1980f3efdad` |
| `ERR-ALL-1` | `02 Errors / Error / all / load / <w> / Full content` | `cce83b1c-a731-8066-8008-f1042ed81d05` | `6355b972-e08b-8059-8008-f104ef88aeb6` | `6355b972-e08b-8059-8008-f1051e8ca7e7` | `f8154918-27cf-80ee-8008-f1980f3f1eed` |
| `ERR-ALL-2` | `Error / all / requested page2 / <w>` | `f66d7d1d-7e5f-802a-8008-f309d712ae73` | `f66d7d1d-7e5f-802a-8008-f30aa59ddf71` | `f66d7d1d-7e5f-802a-8008-f30b906210d0` | `bb65c48f-7d07-8089-8008-f30f34ad2552` `*` |

### Component board addresses

Read-only specimens on **DSH Learn → 02 Components** (`585ce1b5-f426-8075-8008-ea64d1615f4a`), keyed by the [screen registry](../dsh-learn-roadmap/screens.md#L49-L65) and identified in the component archive manifests. No editing a specimen or copying its old theme into the product.

| Group | Board name | Board ID | Applicable specimen |
| --- | --- | --- | --- |
| `C-01` | Button — Base | `585ce1b5-f426-8075-8008-ea6578962a9c` | Ghost/Md/Default, labelled button baseline |
| `C-02` | Button — State matrix | `e24280e9-9035-8039-8008-ea7c612156f9` | default, pointer press, hover, keyboard focus, disabled; Outline/Primary |
| `C-05` | Dialog, Tooltip, Popover и общие состояния | `e24280e9-9035-8039-8008-eaad05365601` | inline list Empty, Loading, Recovery reference only |
| `C-06` | Input, Textarea, поиск, числовой ввод | `e24280e9-9035-8039-8008-eaad03397ad1` | Search Empty/Focus/Filled and native Input; not numeric/textarea |
| `C-10` | Tabs и переключатели разделов | `e24280e9-9035-8039-8008-eaad03e5b2df` | selected, hover, focus; unavailable options on Control only |
| `C-13` | Прогресс, баллы, попытки и feedback | `e24280e9-9035-8039-8008-eaad05c12691` | MaterialProgress, threshold and Tag/Pill samples; not attempt controls |

## Integration and verification

See the [G2 check receipt](issues/02-search-by-title.md#answer) for the completed group. For the remaining groups apply [What to test](../../AGENTS.md#what-to-test) and [required checks](../../WORKFLOW.md#required-checks): focused owned behavior checks on ticket branches, targeted recheck of reviewer findings, then **one** full local aggregate on each complete corrected and reviewed integration through the [permanent shared lock](../../docs/agents/task-runs.md#full-local-check) (`$HOME/.local/state/dsh-learn/check.lock`). 01's design receipt needs no product test to prove the image decision; neither an aggregate nor a passing local check replaces that decision. Keep final whole-Task review, applicable archive/PR-policy checks and the five hosted checks on the resolved pushed candidate: Linux, macOS, Windows, `package`, `commits` ([PR #171](https://github.com/swimmwatch/dsh-learn/pull/171) restored them on the planning base). The hosted checks were not run for G2.

Use the [existing component, tooling and disposable checks](spec.md#L112-L117), without new seams. The coordinator handles the separately authorized disposable product run, with DSL-79's existing Russian fixture, native readback and separate test-only activity/progress projection. Keep full, short, empty/single, delayed native list, late activity, exact refusal/retry, focus/Back and resize evidence. Check Base and approved `dsh-claude-style`, Light/Dark, all four measured panel widths, plus axe, meaningful contrast and reduced motion. In Base Light use exact current boards and matching full-height states; keep pointer/focus evidence and before/during/after geometry or frames separately. Record blocked cells rather than borrowing a substitute or waiving a state. No stand during this step, in ticket worktrees, or merely to validate documentation. Keep sanitized outputs, exit codes, exact head/base and scope in the Task's private receipts.

- **Disposable origin boundary.** The current Russian test route pins `http://127.0.0.1:43182` ([route origin and matching](../../tests/e2e/russian-reading-route.ts#L7-L16), [page/phase guard](../../tests/e2e/russian-reading-route.ts#L94-L122), [stand ownership guard](../../tests/e2e/stand.spec.ts#L302-L320)). At the later authorized start follow the [first-free unreserved port rule](../../docs/agents/task-runs.md#L55-L57). If that isolated allocation is incompatible with the guards, report the exact browser cells as blocked to Dot for a compatible, authorized route before claiming evidence. Do not select or reserve 43182 here, skip another free slot, use another Task's stand, bypass a guard or change the shared route as part of these tickets.
- **Current pairing, not the DSL-79 static batch.** The old [batch phase list](../../tests/e2e/stand.spec.ts#L2389-L2405) does not capture `LIB-ERROR`, and its [static originals and ID filter](../../tests/e2e/russian-design-batch.ts#L39-L49) ([selection and height](../../tests/e2e/russian-design-batch.ts#L95-L129)) cannot attest to the eight new originals. 03 owns the localized library cases in the existing Playwright scenario; at product check the coordinator collects actual candidate images and pairs privately against the current registry above, not against the batch's old heights/digests. For all 28 `ERR-*` addresses drive the existing exact capture-only `listCourses` refusal, confirm the first/requested-page state and exact Retry, and capture the shown state at its measured width before perturbing it with the Retry. For the eight `LIST-ALL-1`/`LIST-MY-1` addresses, capture the same ready view/page at the measured width. Keep neutral full-height candidate files as `candidate/<board ID>.png` beside the current-original registry, separate from geometry/interaction evidence; use `design/01/after/` as originals for those eight. The existing refusal primitive is not itself a capture pass. No new batch mode/registry in product code, no fixture change and no claim if the existing path cannot provide a full current pair.
- **Missing measurements and appearance cells.** The [existing appearance loop](../../tests/e2e/stand.spec.ts#L2055-L2090) covers all four widths only in Base Light; its other variants only use 640. [The existing frame](../../tests/e2e/library-appearance.ts#L712-L755) samples shared regions and focus, not input/button heights, neighbor positions, pager, list start or rail extent. 03 is the only ticket that may extend library-only measurements in the same `stand.spec.ts` scenario. The coordinator uses them on the final candidate for all four actual widths in each required theme/scheme: bounding boxes of input/button, view neighbors before/after selection, rail extent, pager, list start and scroll/focus. Do not expand the About/Program/lesson loops or let G4 write a second browser driver. Record missing cells if the existing setup cannot produce them.
- **Late synthetic activity is not a proven browser path.** [The existing projection](../../tests/e2e/russian-reading-route.ts#L422-L455) fulfills right away after its native read. The capture-only hold releases a native reply, and the [native fixture has no activity](../../tests/e2e/stand.spec.ts#L1462-L1479). 03 must prove empty-to-late card arrival after a ready list at the mounted seam. Actual stability on delayed synthetic data remains an open browser witness until observed with authorized reuse of the existing path; do not call its steady-state frame or the mounted case a live pass. If it cannot be witnessed, raise the exact missing case to Dot instead of inventing a delay or changing fixtures or routing.

## Not in this Task

- DSL-79's frame, shared states, focus anchors, theme primitives and fixture stay unchanged. DSL-81 owns About/program composition; DSL-82 owns lesson/outline; DSL-83 owns the Better Sidebar tab glyph; DSL-84/85 own general native motion and page transitions; DSL-86 owns all-screen theme acceptance. Read-only references and tests of the existing About route are not ownership of that route or another task's UI.
- DSL-12 owns «Продолжить», real activity, the last/next-lesson line and durable place; DSL-11 owns studied writes and unknown-write-outcome dialog. DSL-18/21/24–26/43 keep module preparation, exercise/attempt/threshold decisions and real diagnostic state. No host, SDK, transport, storage, course-data, release or change-stream additions; no new dependencies, test hooks or fixture changes.
- No other design edits, mockups, permission changes, exporter repair, invented images or screenshot-only parity claims. No control to open chat/diagnostics or help without a destination. No stand/port work in planning; lasting stand stays deferred to acceptance and owner deployment stays separate.
