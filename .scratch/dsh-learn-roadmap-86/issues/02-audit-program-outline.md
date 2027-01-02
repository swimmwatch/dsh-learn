# 02: Audit program navigation and outline recovery

**What to build:** Evidence that the learner can recognize the current lesson and navigate or
retry the existing course outline while the prepared material stays usable.

**Blocked by:** None (can start immediately after Dot dispatches the audit group).

**Status:** ready-for-agent

## Inputs and exact states

- [Spec D3 and DSL-85](../spec.md#L113-L155), [matrix and program ready roots](../map.md#L21-L41),
  [registry rules](../../dsh-learn-roadmap/screens.md#L28-L36).
- `NAV-PROGRAM`: `Sidebar … / 02 syllabus`, `S2 — Программа курса`, `Program 2.1` and `Program 2.2`;
  `NAV-LOAD`: `Loading / syllabus`; `NAV-ERROR`: `Error / syllabus / load` and
  `Error / program21|program22 / navigation`; `NAV-RESTORE`: `Recovery / program21|program22 / navigation-restored`
  at 300/480/640. Select exact [indexed roots](../../design-preparation-2026-11-17/handoff-state-index.json).
  No invented 1440 recovery board or claim about the DSL-12 saved place. Applicable C-11 outline
  controls and C-13 metric placement only; study writes/progress semantics belong to 04.

## Files and existing seam

Only this ticket and ignored evidence change. Read-only attribution owners are the
[program styles](../../../packages/learn/src/client/reading/program-style.ts#L17-L25) and
[program view](../../../packages/learn/src/client/reading/program-page.tsx). Reuse the existing
[installed program → lesson read](../../../tests/e2e/stand.spec.ts#L1776-L1919) and
[settled DSL-85 sampling](../../../tests/e2e/stand.spec.ts#L3220-L3262). Existing consumer seams:
[program view](../../../tests/client/program-page.test.tsx) and [lesson frame](../../../tests/client/lesson-frame.test.tsx).
No source or test change unless later issued as a precise eligible correction.

## Acceptance criteria

- [ ] Record ready, pending, target error and the distinct outline-only error/Retry at applicable
  widths in Base/Claude Light/Dark. Verify retained step when only outline fails and readable
  prepared/unprepared rows, selected/current lesson and focus against the indexed originals/contract.
- [ ] Check the changed About↔program and program/outline→lesson transitions, including relevant
  hover, keyboard focus, competing navigation and reduced motion. Reuse the shared traversal;
  measure the frame before/during/after only for the changed region. Hand off material content
  observations to 03 without replaying the transition.
- [ ] At Claude Light 300/480/1440 remeasure the settled lesson metrics against `4.5:1` without
  rounding. Record exact ink, background, respective winners and the actual settled region;
  the historical `4.49156242:1` or an unchanged style is not proof of present ownership.
- [ ] Classify each affected result and retain exact failures and missing pairs. No acceptance
  of restore behavior or fixes in this audit.

## Comments

- 2026-12-30 UTC — **Not run on the current build.** The [shared G1 start](../../dsh-learn-roadmap/issues/86-panel-theme-acceptance.md#comments) failed before the browser. Ready/pending/error/Retry, retained material, current lesson, reduced motion and transition geometry remain unwitnessed in all four applicable modes. `g1-handoff-index.md` preserves the historical Claude Light `4.49156242:1` against `4.5:1`; no current settled measurements at 300/480/1440 or verified winning styles/owner. The existing DSL-85 completion sampler is bound to `43188`; no bypass, replay or new comparison.
- 2026-12-30 UTC — **Operational subset passed; 02 remains open.** The native Base Light 640 Program
  had six modules and 18 lesson rows. Controlled outline-only refusal and Retry retained the same
  material node and selected lesson `2.1`, without another step read. Settled Claude Light row
  metrics at 300/480/1440 measured `5.354566:1` each, `#70696b` on white, above `4.5:1` on this
  specimen. This is not the historical `#ebebeb` backdrop; neither the prior failure nor exact CSS
  ownership is superseded. See `g1-operational/test-evidence/`. Full theme/width transitions,
  keyboard and pointer states, and exact board pairs remain open.
- 2027-01-02 UTC — On the current stock Russian fixture and archive
  `dsh-learn-006e0d4d6ab8.tgz`, the first selected 01/02 command exited `1` at workspace setup;
  one corrected command exited `0`. Base Light 640: real Program returned six modules and
  18 lessons; the controlled Program wait/refusal and outline-only Retry retained the active
  lesson and exact material node, with no extra step reads in recovery. See test-owned
  `native-program-and-outline-retry.json` and `outline-only-refusal.json` in `corrected-run-094238/`
  under the preserved `dsl86-g1-current-audit` checkout. The result does not verify DSL-12
  restored place, current Claude metric colors, exact pairs or remaining transition/focus states.
- 2027-01-02 UTC — The current named paging run did not select the 300/480/1440 Claude Light
  Program metrics. The established route opens About and Program; current
  [About settlement](../../../packages/learn/src/client/library/window.ts#L1019-L1027) and
  [Program settlement](../../../packages/learn/src/client/library/window.ts#L1894-L1913) can
  persist `lastCourseId` through `savePanelPreferences` before material opens. No permission to
  suppress or allow this write in the non-mutating paging run. The two historical backdrop
  specimens and the current Base Light 640 Program receipt remain separate and unchanged.
- 2027-01-02 UTC — With one exact normal `lastCourseId` write approved, the guarded 02-only
  attempt on Pack `006e0d4d6ab8` exited `1`: in the fresh browser context native sign-in attempted
  session creation twice; both requests were blocked before dispatch. Preference admission `0`,
  no acknowledgement, material reads `0`, context closed. Claude Light 300/480/1440 metrics and
  both winning rules remain unrun on the current fixture; no effect, screenshot, or visual pass
  is inferred. `g1-program-metrics/browser-first/` and `run-101938/` retain first evidence. A
  supported no-create entry to an already-selected owned synthetic conversation is required
  before retry. Neither the old Base Light 640 pass nor the two historical Claude specimens was
  replayed or superseded. Stand stopped, 43186 free; status unchanged.
- 2027-01-02 UTC — Dot separately approved ordinary synthetic setup before the unchanged
  measured guard. The first distinct prepared mode exited `1` in setup: 12 requests were
  refused as unplanned, create attempted/admitted/acknowledged `0/0/0`, exact workspace and
  conversation not proved, and context closed. The measured phase was never entered; no
  preference admission or contrast/geometry evidence may be inferred. First evidence in
  `g1-program-metrics-split/browser-first/` and `run-103851/` (auxiliary worktree). The category
  receipt does not identify the exact blocked stock operations; classify them from sanctioned
  evidence before considering a scoped technical correction. Neither guard was weakened.
  Stand stopped, 43186 free, no retry; 02 remains open.
