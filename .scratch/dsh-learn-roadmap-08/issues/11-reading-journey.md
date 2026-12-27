# 11: Verify the installed reading journey

**What to build:** Make the ordinary disposable browser scenario demonstrate the learner reading, checking a source, navigating and keeping the displayed version across a published change.

**Blocked by:** 09, 10.

**Status:** resolved

## Inputs and boundaries

- [Spec product checks and fixture](../spec.md#L60-L66), [PRD scenario boundaries](../spec.md#L76-L111), [exact state matrix](../spec.md#L113-L140), [What to test](../../../AGENTS.md#L68-L76), [workflow product check](../../../WORKFLOW.md#L147-L160) and [stand guide](../../../docs/TEST-STAND.md#L1-L17).
- Extend [the normal installed library/reading scenario](../../../tests/e2e/stand.spec.ts#L350-L447) with the owned fixture from 10; use the pre-existing sample change and [standard Playwright entry](../../../scripts/stand-browser.ts#L16-L31), not the separate native RPC reconnect fixture. Assert our feature outcome, not vendor behavior or security enforcement of the PDF engine. No extra Real Model, separate browser driver, custom report parser, HTTP privileged test route, broad port changes or test of the owner's host.

## Screens and snapshot paths

This verifies, not builds, the [TEXT-STEP boards and C-04/C-14](08-text-material.md#screens-and-snapshot-paths) and the [source/image sheets](09-source-and-image.md#screens-and-snapshot-paths). The two wide index-only states are behavior/layout evidence only; no pixel match is claimed.

## Expected changes

Edit `tests/e2e/stand.spec.ts`; add `tests/e2e/text-step-appearance.ts` only as a focused scenario helper consistent with existing `tests/e2e/library-appearance.ts`. Keep the script and fixture orchestration unchanged. Estimate: ~20–26 KB input, 6 code references, ~200–250 changed lines across up to 2 files. Write assertions in the implementation group, run the disposable product check at its assigned later workflow step.

## Acceptance criteria

The scenario implementation and offline checks are complete. The first installed product check failed; the two installed evidence boxes stay open.

- [ ] The installed no-model product scenario opens a prepared lesson, reads its actual complete body, opens the pinned source/copy or Download, and follows Next through lesson/module and end-to-program without writing a mark or a place. It observes a confirmed sample update with the old material remaining visible until accepted.
- [ ] Check the actual panel at 300, 480, 640 and 1440 px, keyboard navigation/focus, base and `dsh-claude-style` Light/Dark, essential border/focus contrast of at least 3:1 and zero axe-core violations. Use the available Light captures and Dark roles, marking the two indexed-only variants as layout/behavior comparisons.
- [x] The scenario has only owned acceptance assertions and evidence; no repetition of the normal adapter tests, vendor probes, model fixture, or PDF sandbox compatibility test. The delivered unit is a regression in the existing Playwright suite, not a standalone evidence ticket.

## Comments

- 2026-12-27 — Implementer self-check; status left `ready-for-agent` for the Task lead. Opened all 18 available Light 2295 references (normal, loading and error text frames; C-04/C-07/C-14/C-15), read DESIGN's Dark roles, and checked both named 1440 pending entries in the state index. The pending entries are layout/behavior references only; no PNG or pixel match is claimed.

| Rule | Owner or seam | Test or evidence |
| --- | --- | --- |
| Criteria 1/3, D1/D2/D5, PRD §11.4–5/13–14/16–18: already published material, exact full body, neutral Next across step/lesson/module and back to the program, no preparation, mark, score, saved place or chat action. | [Existing ordinary Playwright scenario](../../../tests/e2e/stand.spec.ts) and the existing synthetic `Маршрут по кварталу`. | `Read the complete file-backed step and follow Next across lessons and modules`: complete fixture paragraphs plus closing line brought into view, current uncompleted marker, announced skipped module, destination focus, unchanged metrics, still-unprepared module and no non-read Learn requests. Persistent refusal and learning-state variants stay in the existing offline owner tests. |
| Criterion 1, D3/D4/D6, PRD §11.11–12/19–20/22: material-order chips, pinned earlier copy, actual page and excerpt, honest unavailable and original-only details; no authored external navigation. | [Ordinary Playwright scenario](../../../tests/e2e/stand.spec.ts), existing native modal and authorized file route. | `Read the synthetic first step, check its pinned excerpt and obtain its saved PDF`: exact labels/order, passive unavailable chip, close focus and Escape return, pin/page/excerpt, copyless read time/reason and separate warned original link (not followed). Download uses the live link and inspects the saved test bytes and name. An authenticated HEAD on that exact same-origin issued URL checks the full CSP without opening a PDF viewer or testing its enforcement. |
| Criterion 1, D5, PRD §11.10/12/21: an actual confirmed change must not replace the displayed material until accepted. | [Ordinary Playwright scenario](../../../tests/e2e/stand.spec.ts), existing one `change-sample` action on `Чтение карты` and existing publication observers. | `One confirmed edit refreshes About and the outline but keeps the displayed material`: old first-step text before and after the confirmed update, no new text until explicit replacement, then new text, heading focus and the same current marker and outline lesson. No write path for the synthetic course. |
| Criterion 2, D6, TEXT-STEP/C-04/C-14/C-15 and DESIGN Light/Dark: actual panel widths, capped prose, local horizontal scrolling, loaded/omitted image and retained captions/alt. | [Text-step appearance helper](../../../tests/e2e/text-step-appearance.ts), installed pane and native resize handle. | `Check installed text step`: measures 300/480/640/1440 px in both base and existing `dsh-claude-style`, Light and Dark; captures ready panel and both 1440 outline compositions. Checks decoded same-course image, distinct omission and caption bounds, and wide prose. The existing short fixture has no table or naturally overflowing code; a temporary 32 px text-size override exercises actual first-fence scrolling at 300 px and is restored in the measurement. |
| Criterion 2, story 32 and appearance handoff: native names/actions and keyboard focus; essential border/focus contrast ≥3:1; no axe-core violation. | [Text-step appearance helper](../../../tests/e2e/text-step-appearance.ts) and the portaled dialog in [the ordinary scenario](../../../tests/e2e/stand.spec.ts). | Actual Tab to Next, visible ring and current-marker stroke measured against effective paints, zero axe violations on the pane and both source dialogs. Native Copy controls remain, with no affected `![` byte-copy claim or universal failure-feedback assertion. |
| Criterion 3, spec §11 boundary rows, What to test, workflow product check, stand guide: no new seam, runner, fixture, model, install/profile operation, vendor probe or forced failure. | Existing `stand:browser` ordinary selection and opt-in sample flow; no changes to script, package, product or reconnect fixture. | Test-only change. Existing mounted tests still own pending/error/retry and unavailable transport permutations. The index-only pending variants are compared to those behaviors and the wide frame compositions, not rendered as forced installed cases. Playwright `--list --grep placeholder` is discovery only; it does not execute this journey. |

- Installed execution, screenshots, CSP delivery, contrast and axe results are **not verified** here. Run the existing ordinary `stand:browser` command at the assigned product step, with `DSH_LEARN_STEP6_CHANGE_SAMPLE=1`, a fresh owned disposable stand started with `--with-sample-course` on its reserved port, the existing theme available, the initial authored sample and the installed sandboxed Chromium. No browser, stand, profile or model was used in implementation checks. Context7 returned a quota error; the locked Playwright 1.66.1 declarations and runner source verified the API and in-process list path.

### Final review correction self-check

| Rule | Code | Test or evidence |
| --- | --- | --- |
| D2/D5 and criterion 1: the progress remains zero; the denominator counts all three planned one-point modules, including the unprepared module. | `checkReadingJourney` asserts independent `Materials 0% · Points 0 / 3`; neither fixture nor scoring changed. | `Read the complete file-backed step and follow Next across lessons and modules`; static collection only, installed execution remains later. |
| `TEST-STAND.md` and criterion 2: fail on axe violations **and** undecided checks; keep diagnostics sanitized and preserve native paint and width measurements. | Shared `checkAxe` audits the pane and each portaled dialog separately; `checkContrast` and `resizePane` retain the existing paint math and settled native gesture. | `Check installed text step` and the two source dialogs in `Read the synthetic first step…`; static collection only, no browser result claimed. |

- 2026-12-27 — Scenario implementation resolved after the whole-Task Standards and Spec rechecks; no remaining critical or major findings. Corrected code `b88d4361a2e15fa773e8639378c466a082e7920e` passed the full and package gates and lists one ordinary Playwright test. This is not an installed acceptance pass. See the [group 7 outcome](../map.md#group-7-outcome-and-final-review) for evidence and the next step on the reserved port `43180`.

### Product check correction self-check

| Rule | Code | Test or evidence |
| --- | --- | --- |
| Criterion 2: audit native dialog paint, not the entrance fade; do not alter the screen. | [Source dialog audits](../../../tests/e2e/stand.spec.ts) wait for computed opacity `1` on both the card and the mask paint before invoking the shared audit. | The same pinned-copy and original-only cases now require the settled paint state. Static collection does not execute this assertion. |
| Stand guide: fail on violations and undecided checks; retain only necessary sanitized evidence. | [Shared axe audit](../../../tests/e2e/library-appearance.ts) retains both failure categories and adds fixed source regions based on structural selectors. | The first run failed with 3 `color-contrast` violations and 5 incomplete nodes, all `other`. No palette change was inferred from those labels. |
| Criterion 3: reuse the owned scenario, no new browser or fixture path. | The correction changes only the two installed source audits and their shared summary. | The product check was not repeated; the cause of the contrast findings, settled-paint result and remaining installed assertions are unverified. |

- 2026-12-27 — Installed product check **failed** at `44ff2ef9196a79d6f09c936a0583c444abc5565c`, archive `dsh-learn-c38174a35011.tgz`, port `43180`, DSH `0.3.0-rc.4`, no model. After correcting the isolated home directory permissions, startup returned anonymous `401` and the fixture reported `initial`. The only Playwright run opened the saved-source dialog, confirmed its focus, version, page and excerpt, then failed axe `color-contrast` (3 violations, 5 incomplete nodes). Page and console errors were empty. The PDF action, original-only dialog, remaining rich navigation and full appearance matrix were not reached. The ordinary `change-sample` was confirmed once after its own exact readback, and the original text remained visible until explicit replacement before the failure. No restart, repeat change or second browser run followed. The stand is stopped; confirmed sample and evidence were not reset.
- Test-only diagnosis `74e6129cf8ed7bc45890cadc345f903d9a75ff44` waits for settled native paint and names fixed regions; both failure categories still block. Both reviewers cleared the targeted change, `pnpm run check` and static collection passed, but the diagnosis did not run against the installed product. The cause of the original contrast findings is not established. See the [product check outcome](../map.md#product-check-step-6) for the evidence and safe next step.

### Read-only product continuation self-check

- 2026-12-27 — For the one authorized continuation, start the same owned disposable profile on `43180` without `--with-sample-course` or `--with-model`, preserving the existing course records, workspace and disabled preinstalled theme. Run `DSH_LEARN_STEP6_CONTINUE_READING=1 pnpm run stand:browser /home/harness/.cloakbrowser/chromium-146.0.7680.177.5/chrome` from that checkout. Do not set `DSH_LEARN_STEP6_CHANGE_SAMPLE=1`, reset the stand, or seed missing data. If the already-published step or the saved profile baseline is absent, fail without publishing or replacing anything. Normal theme enable/restore for the appearance check is not a course write.

| Rule | Owner or seam | Test or evidence |
| --- | --- | --- |
| Criteria 1 and 3: continue without a repeated publication, generic prior library/adapter flow, new workspace, or another runner. Refuse both modes at once. | [Existing ordinary Playwright case](../../../tests/e2e/stand.spec.ts) selects the existing workspace and checks the exact new text. The continuation branch cannot call the fixture change; its Learn operation observer rejects writes. | `Read the already-published authored step without replacing it`, then the unchanged rich source/PDF/Next steps. Default and sample-change paths remain separate. |
| Criteria 2 and 3: keep the early settled dialog audit, distinguish owned source content from native chrome using bounded, sanitized findings, and fail on violations and undecided checks alike. | [Shared axe summary](../../../tests/e2e/library-appearance.ts) reports fixed regions and contrast reasons, allowlisted paint, ratio and theme only; no selectors, raw axe results or DOM content. | The existing saved-copy audit runs before PDF Download; a pass proceeds to subsequent checks without another run. |
| Criterion 2: preserve the native chat and disabled theme baseline; run the installed rich reading appearance matrix, not the generic prior library matrix. | [Existing ordinary Playwright case](../../../tests/e2e/stand.spec.ts) returns to the same native chat for Claude and restores the theme on failure or success. | `Check installed text step` at 300, 480, 640 and 1440 px, base and Claude Light/Dark, with image, omission, focus, contrast and axe assertions. Installed result remains unverified until the authorized run. |
