# 06: Exercise actual panel transitions on the disposable stand

**Status:** resolved

**Blocked by:** 05 (resolved). Group 6. The code and final source review are complete; the existing page-local [browser read seam](../map.md#browser-read-seam) still needs its live witness during the coordinator's product check.

## Inputs and ownership

- [Spec browser verification and review](../spec.md#L81-L88), [design transition/check rules](../../../docs/agents/design-acceptance.md#L21-L50), [stand browser safety](../../../docs/TEST-STAND.md#L34-L41) and [deterministic browser acceptance](../../../docs/TEST-STAND.md#L54-L60).
- [Native Learn unary observations](../../../tests/e2e/stand.spec.ts#L637-L709), [browser readback/capture helpers](../../../tests/e2e/library-appearance.ts#L589-L647), [fixture change](../../../tests/e2e/library-fixture-change.ts#L42-L71) and [typed retryable refusal](../../../docs/contracts/reading.md#L514-L525).
- [Existing scoped browser routing](https://playwright.dev/docs/network#modify-responses) and the installed declarations pinned at 1.66.1. No new product fault hook or separate browser package.

| Rule | Work |
| --- | --- |
| T1/T3/T6/T8, ABOUT-03, NAV-27/28 | Capture actual frame/scroll through forward, scrolled return, Back while pending, resize and switch; record meaningful focus evidence. |
| T4/T5, NAV-30/31/46, STEP-19/20 | Deliver selected Learn replies in controlled order in the owned page; observe stability, retained states and exact retry without repeating the full component matrix. |
| T10 and design acceptance | Save a frame or short video for visual changes, then report actual accessible states and themed roles. |

## States and board files

Use [map paths](../map.md#evidence-paths-and-board-ownership) and the linked boards in 01–05. Run one connected library → About → program → lesson path across `LIB-LIST`, `LIB-LOAD`, `LIB-ABOUT`, `NAV-PROGRAM`, `NAV-LOAD`, `TEXT-STEP`; C-01/02/05 are control references. Use the same Russian fixture and representative 300/480/640/1440 base Light states; observe base Dark and approved Claude Style Light/Dark through the existing driver. The fresh reviewer does exact-state pairs and clears the [ten 1440 px debts](../spec.md#deferred-design-evidence) at final review, not by running extra sessions inside this ticket.

For progressed/recent/Completed visual states, wire 01's shared board-value map only through the existing owned Playwright page-local handler. Match the exact variant, origin, operation and fixture course IDs; preserve genuine seed content and use the smallest test-only presentation overlay. Keep the unmodified read path and its zero metrics as separate owned evidence. Neither synthetic screenshots nor refusal/delay injection proves a native progress engine. No new seed, in-product hook or stand service.

## Expected files and checks

Own only `tests/e2e/stand.spec.ts`, an adjacent focused helper if needed, and `tests/e2e/library-appearance.ts` or `tests/e2e/text-step-appearance.ts` for existing measurements. Reuse `change-sample` once when a real change is needed; no fixture/server switches to simulate API faults. For delay, forward the exact matching native read and hold its response until released. For error, simulate one documented typed refusal at the same browser boundary, not a fabricated healthy reply or arbitrary HTTP abort. Keep the test local to the authenticated disposable page and release/unroute in teardown. If exact safe routing is not verifiable, report the seam blocker and stop rather than adding a production hook. The implementer starts no stand; the coordinator runs the candidate on `43182` in the product-check phase. A failure identifies Learn's frame, interaction, or read-state owner from 02–05, not a vendor to retest.

## Acceptance criteria

- [ ] The scenario keeps an ordinary native success, one intentionally held reply and one typed failure/retry in the owned page. Untargeted operations and stream are untouched; interceptors and holds are cleaned up on failure as well as success.
- [ ] Measured header, rail, content edge and scroll plus short frame/video evidence show movement or absence of movement before, during and after the representative chain: forward, scrolled Back, Next, retry, change event, switch, quick actions and resize. Report classic/overlay environment and keyboard/pointer separately.
- [ ] On the built/loaded candidate, confirm brief and delayed wait behavior, one relevant placeholder, exact-target error/retry and no stale reset; observe owned control states, reduced motion and changed-surface axe/contrast through the approved theme matrix. Do not treat component tests, own snapshots or an unavailable theme as a passed runtime cell.
- [ ] Publish sanitized and separately labeled native readback, synthetic visual-state evidence (16%, 18/100, activity and Completed) and references for Penpot comparison. Defer the exact ten board comparisons to the fresh design reviewer; no product defaults, profile or Penpot changes here.

## Comments

### G6 completion receipt — implementation only

- 2026-12-28 — Dot read and accepted G5 at `1ba120b0706509c8c5a65231c2b956ac79ca289c`. G6 changed only three Playwright test files. Initial published candidate `3af64526eacb5c8deea8a67275d3c8e8de90c0bd`, correction `b2422ccf818dab59f5d14bd6925ccb1450d9d5e6`, final code `e8cbe6c4a5c498142f1f975f46341634cc784211`. No stand, browser, theme installation, Penpot operation, production hook or draft PR was started. The four runtime criteria above remain unchecked.

| Rule | Implemented scenario | Evidence still to collect |
| --- | --- | --- |
| 06(1), exact page-local read and retry | In the explicit Russian fixture phase, observe native library pages and zero metrics before routing; then hold one genuine addressed Next reply, record browser delivery or cancellation, use one typed retryable refusal, and leave the exact native Retry unmodified. Clean up the registered handler and pending hold; keep safe stage diagnostics, not raw requests. | [Route helper](../../../tests/e2e/russian-reading-route.ts) and [controlled Next case](../../../tests/e2e/stand.spec.ts#L1613) are reviewed code. Real interception, cleanup, and delivery/cancellation are product-check evidence, not offline results. |
| 06(2), stable reading frame | Measure visible geometry, scroll and focus before and after the held read, route switch and retry; assert native pager selection before moving on, cross the real outline breakpoint on resize, and distinguish the observed scrollbar mode from an unmeasured one. | Candidate-specific Learn-only frames and geometry. No measured scrollbar mode or captured transition is credited yet. |
| 06(3), timing, actual theme and accessibility | Independently measure the ordinary Program transition; do not treat an unproved brief cell as passed. Verify the native body dark marker before capturing either scheme and compare computed backdrop; exercise scoped pending/error axe and outline contrast. Use approved preinstalled Claude Style only when present. | [Theme assertions](../../../tests/e2e/stand.spec.ts#L1971-L2000) reviewed. Real brief/held wait, motion, theme, axe and contrast cells remain open until the build is loaded. |
| D1 and 06(4), separate synthetic evidence | Use only previously witnessed Russian native fixture rows with the shared visual map to render recent activity, In Progress with a populated 16%/18-of-100 scale, and coherent Completed status. Keep synthetic evidence separate from the untouched ordinary native read. | [Projection helper](../../../tests/e2e/russian-reading-route.ts#L348) and [projection scenario](../../../tests/e2e/stand.spec.ts#L1797) reviewed. The ten named wide boards still require original PNGs and exact final pairs; no substitutes. |

- **Whole-Task final review:** fixed point `origin/main` `5a5547d23215209146aa221188025f54175ede5f`, candidate `3af6452`. Standards (including checklist A–C) found 1 major and 3 minor: mislabeled palette, brief-read oracle, sanitized diagnostics and unclear theme policy. Spec found 3 major and 1 minor: synthetic projection coherence/coverage, transition geometry and request settlement, actual scheme/accessibility, and pager/brief timing. Same reviewers checked their findings on `b2422cc`; the residual Spec D4 major was checked again only in `b2422cc..e8cbe6c` and explicitly closed. The final scheme wait gates both Light and Dark on installed `body[data-ds-dark-theme]` before sampling backdrop and still requires computed paint to change. No open critical or major source finding. Model: `openai-codex/gpt-6.2-sol`, high ×2 implementers, xhigh ×2 reviewers including their targeted rechecks.
- **Checks:** existing final `pnpm run check` for `e8cbe6c` completed with exit 0: 2,578 passed, 3 skipped, 135 offline stand tests, 100% measured branches (7,173/7,173). Task-local `g6-final-check.{stdout,stderr,exit}` holds the exact result. `check:package` was not repeated: G6 changed no packaged product, dependency, fixture or launcher; the green G5 package check at `6008e70` applies to the identical source. No provider failure code is asserted from the interrupted coordinator turn.
- **Next — existing product check:** on the owned disposable candidate use `pnpm run stand start --port 43182 --with-sample-course=russian-reading`, then `DSH_LEARN_STEP6_CONTINUE_READING=russian-reading pnpm run stand:browser <approved Chromium executable>` in that same worktree. Record real native, synthetic, geometry and actual theme results separately; the fresh design reviewer still needs all ten deferred 1440 px comparisons. Leave the owner's lasting stand on `43181` unchanged.
