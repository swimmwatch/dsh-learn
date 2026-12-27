# 11: Verify the installed reading journey

**What to build:** Make the ordinary disposable browser scenario demonstrate the learner reading, checking a source, navigating and keeping the displayed version across a published change.

**Blocked by:** 09, 10.

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec product checks and fixture](../spec.md#L60-L66), [PRD scenario boundaries](../spec.md#L76-L111), [exact state matrix](../spec.md#L113-L140), [What to test](../../../AGENTS.md#L68-L76), [workflow product check](../../../WORKFLOW.md#L147-L160) and [stand guide](../../../docs/TEST-STAND.md#L1-L17).
- Extend [the normal installed library/reading scenario](../../../tests/e2e/stand.spec.ts#L350-L447) with the owned fixture from 10; use the pre-existing sample change and [standard Playwright entry](../../../scripts/stand-browser.ts#L16-L31), not the separate native RPC reconnect fixture. Assert our feature outcome, not vendor behavior or security enforcement of the PDF engine. No extra Real Model, separate browser driver, custom report parser, HTTP privileged test route, broad port changes or test of the owner's host.

## Screens and snapshot paths

This verifies, not builds, the [TEXT-STEP boards and C-04/C-14](08-text-material.md#screens-and-snapshot-paths) and the [source/image sheets](09-source-and-image.md#screens-and-snapshot-paths). The two wide index-only states are behavior/layout evidence only; no pixel match is claimed.

## Expected changes

Edit `tests/e2e/stand.spec.ts`; add `tests/e2e/text-step-appearance.ts` only as a focused scenario helper consistent with existing `tests/e2e/library-appearance.ts`. Keep the script and fixture orchestration unchanged. Estimate: ~20–26 KB input, 6 code references, ~200–250 changed lines across up to 2 files. Write assertions in the implementation group, run the disposable product check at its assigned later workflow step.

## Acceptance criteria

- [ ] The installed no-model product scenario opens a prepared lesson, reads its actual complete body, opens the pinned source/copy or Download, and follows Next through lesson/module and end-to-program without writing a mark or a place. It observes a confirmed sample update with the old material remaining visible until accepted.
- [ ] Check the actual panel at 300, 480, 640 and 1440 px, keyboard navigation/focus, base and `dsh-claude-style` Light/Dark, essential border/focus contrast of at least 3:1 and zero axe-core violations. Use the available Light captures and Dark roles, marking the two indexed-only variants as layout/behavior comparisons.
- [ ] The scenario has only owned acceptance assertions and evidence; no repetition of the normal adapter tests, vendor probes, model fixture, or PDF sandbox compatibility test. The delivered unit is a regression in the existing Playwright suite, not a standalone evidence ticket.
