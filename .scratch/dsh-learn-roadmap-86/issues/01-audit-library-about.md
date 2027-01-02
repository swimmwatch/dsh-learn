# 01: Audit the library and About routes

**What to build:** Evidence that the learner can find a course, open its description and return
through the changed stage-2 views without losing the list, geometry, focus or readable controls.

**Blocked by:** None (can start immediately after Dot dispatches the audit group).

**Status:** ready-for-agent

## Inputs and exact states

- [Spec D2–D3](../spec.md#L92-L129), [stage-2 matrix and Russian fixture](../map.md#L21-L52),
  [eight approved pager boards](../../dsh-learn-roadmap-80/issues/01-approve-eight-pager-boards.md#L14-L23).
- `LIB-LIST`: `Courses … / All`, `InProgress`, `Completed`, `Sidebar … / 01 library` / `S1 — Моё обучение`,
  applicable empty/search, page 2 and short last page. `LIB-LOAD`: `Loading / library|all|inProgress|completed`.
  `LIB-ERROR`: `Error / … / load` and `requested page2`. `LIB-ABOUT`: `Course … / About`,
  `Loading / about`, `Error / about / description`. Use [indexed names and roots](../../design-preparation-2026-11-17/handoff-state-index.json)
  at 300/480/640/1440 per the matrix; the About ready roots are listed in the map.
- Changed portions of C-01/C-02, C-05/C-06/C-10 and DSL-84 native controls; DSL-85 Library↔About
  owns the initial route/return witness here. DSL-12 Continue is held, not part of this check.

## Files and existing seam

Only this ticket record and task-local ignored audit receipts are written. No production or test
edit. If reproduction fails, locate the owner in the [library route](../../../packages/learn/src/client/library/window.ts),
[pager](../../../packages/learn/src/client/library/pager.tsx) or [About view](../../../packages/learn/src/client/library/about-page.tsx),
not a new route. Reuse the [ordinary Russian library/About run](../../../tests/e2e/stand.spec.ts#L2479-L2527)
and [page-local read controls](../../../tests/e2e/russian-reading-route.ts#L98-L152). For a later
qualified change choose the existing [list states](../../../tests/client/library/list-states.test.tsx)
or [About read states](../../../tests/client/library/about-read-states.test.tsx) witness only as affected.

## Acceptance criteria

- [ ] Record ready, loading, empty, refusal and exact retry for the affected list and About reads
  in the four applicable Base/Claude modes, with same-state Base Light originals. Distinguish
  target loading from background reads retaining known results.
- [ ] Use the shared DSL-79 fixture and approved above-list pager on both routes. Confirm the
  real paging range and full Russian About; label synthetic presentation values separately.
- [ ] Capture relevant changed tab/search/card controls and Library↔About/Back, including rapid
  input or resize where applicable. Record actual focus, shared region and scroll, loading and
  reduced-motion outcomes without replaying prior captures or the program/material transition.
- [ ] Record actual geometry/contrast/axe results and attribute any failure, or keep the exact case
  unverified. Missing original input defers that pair only and does not become a pass.

## Comments

- 2026-12-30 UTC — **Not run on the current build.** The [shared G1 start](../../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#comments) failed before the browser. All four modes at the applicable 300/480/640/1440 widths remain open for the list states, requested page 2 and Retry, About and Back, focus/scroll, contrast and axe. The existing ordinary Russian route also guards port `43182`, not this Task's `43186`; no override or replay. `g1-visual-inputs.md` inventories historical Light references only. The eight approved rev 2350 pager originals have prior receipts but no independently readable permitted paths established here. Older pager images cannot substitute; no new pair was compared.
- 2026-12-30 UTC — **Operational subset passed; 01 remains open.** On the same reserved `43186`,
  the authorized named fixture seeded over retained bare data, with 17 observed courses and native
  pages `5/5/5/2` at offsets `0/5/10/15`. At actual 640 px Base Light, the scoped paging/search and
  About/Back tests passed: empty search, six About topics, retained exact query and focus on return
  to the opener. Scroll was `0 → 0`, not a scrolled restoration witness. Pending/refusal and Retry
  were page-local controlled reads, not native outages. See `g1-operational/test-evidence/`.
  Other widths/modes, full transition, color/axe coverage and exact visual pairs are not accepted.
- 2027-01-02 UTC — On current main `cda513409a890bb879fa325cafbda5077962b369`, integrated as
  `ee3a544b06792b152cefdaad50ff94d90a6d8580`, the first existing mounted list/About run exited `1`
  (7 passed, 19 failed at fixture registration against stale generated Remote descriptors).
  The ordinary `pnpm run build` exited `0`; the same two mounted files then passed 26/26, exit `0`.
  No product, test or fixture source was changed. First failure, build and recheck are separate
  receipts in `.local/task-runs/dsh-learn-roadmap-86/main-cda51340/`: `g1-01-mounted.*`,
  `build-current.*`, `g1-01-mounted-rebuilt.*`. This verifies the mounted read states only,
  not width, live layout/focus/contrast/axe or exact visual comparison. No current live rerun:
  reopening the retained generation-11 fixture under generation 21 would write its stamp and
  run recovery; preserve the prior native evidence. Pager rev 2350 exact originals and a safe
  current synthetic fixture remain needed. The 01 criteria and status stay open.
- 2027-01-02 UTC — With the new, separately owned named Russian fixture and exact archive
  `dsh-learn-006e0d4d6ab8.tgz`, the first browser command exited `1` before entering Learn:
  the workspace picker was inert. After reusing the exact native Preview acknowledgement, one
  corrected 01/02 command exited `0`; 01 proved Base Light 640 search, six About topics, Back
  with retained query and opener focus (scroll `0 → 0`), a locally held/refused description
  read and exact native Retry. New browser receipts: `g1-f2409e43/browser-corrected/` and
  `corrected-run-094238/` in `dsl86-g1-current-audit`. Native total/pages and pager geometry
  were not observed: the previous mixed-17 witness does not apply to the approved named-13
  fixture. No exact rev 2350 match, other theme/width pass, or full axe/contrast result.
- 2027-01-02 UTC — The separate stock named-13 case passed once on current Learn/Base Light
  at actual 640 px: 13 exact identities, offsets `0/5/10`, native pages `5/5/3`, selected labels,
  terminal Next disabled, and three measured pager/focus samples. Held first reply was native;
  page-2 refusal was local and native Retry recovered exact offset `5`. The first row started
  24 px below the pager on each page. Next/Retry/Previous focus measured `8.6406996779:1`,
  `8.70917431095:1`, `8.70917431095:1`, respectively. Zero unexpected Learn operations, material
  reads or page/console errors. See `g1-named-paging/browser-first/` and `run-100154/` in
  `dsl86-g1-named-paging`. The eight approved r2350 originals were verified by identity; visible
  sample counts differ from the native fixture. No screenshot pairing, scrolled Back, complete
  axe or other-width/mode acceptance. 01 remains open.
- 2027-01-02 UTC — **Mounted Back subset passed (5 selected, 12 excluded, exit `0`).** The existing
  [About navigation tests](../../../tests/client/library/about-navigation.test.tsx#L545-L769)
  verify the preserved query/page after late replies, assigned per-copy scroll `137/68`, and
  distinct pointer/keyboard focus restoration. The [replacement opener case](../../../tests/client/library/about-navigation.test.tsx#L867-L953)
  verifies scroll `186` with mocked rectangles and semantic DOM order after list failure.
  The existing reduced-motion and cancellation case also restores the opener and offset `137`.
  See `g1-mounted-back-c1c1ea71/mounted.{stdout,stderr,exit}`. This is jsdom with fake Host and
  assigned/mocked geometry, not an installed nonzero-scroll, focus ring or visual pair. No native
  run: ready About may write `savePanelPreferences.lastCourseId` on this base, outside this
  check's scope. Earlier installed `0 → 0` and named paging are unchanged. 01 remains open.
- 2027-01-02 UTC — Dot separately allowed the one normal selected-course `lastCourseId` in an
  isolated installed About-only case. Independent preflight found no proven guarded stock
  entry for the exact existing 43186 fixture: the ordinary route only observes Learn POSTs
  and can fall through to workspace registration; the existing retained guard is fixed to a
  different stand. Do not retry 02 or treat its earlier diagnostic as setup. No stand or
  browser started, so actual scroll, page/search retention, visible opener positions, focus
  and native preference acknowledgement are unavailable. 43186 remained free; mounted checks
  and `0 → 0` observation unchanged. 01 remains open.
