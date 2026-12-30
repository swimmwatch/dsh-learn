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
