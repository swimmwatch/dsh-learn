# 06: Exercise actual panel transitions on the disposable stand

**Status:** ready-for-agent

**Blocked by:** 05 and confirmation of the existing page-local [browser read seam](../map.md#browser-read-seam). Group 6.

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
