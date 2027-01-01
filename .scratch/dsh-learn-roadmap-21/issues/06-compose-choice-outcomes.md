# 06: Compose the choice form and result states

**What to build:** The learner can use the shipped choice form in a lesson, follow a pending check or recover its status, and see a stable result and retry action without a second attempt from a double press.

**Blocked by:** 01, 05, DSL-12.

**Status:** ready-for-agent

## Inputs and boards

- The mounted reader and draft path from 04 are required through 05. Apply the [per-file DSL-47 rule](../map.md#gated-groups) where this ticket overlaps.
- [Spec F](../spec.md#L72-L76), [Task state table](../../dsh-learn-roadmap/issues/21-choice-exercises.md#L75-L97), [send and lost response](../../../docs/contracts/conventions.md#L432-L444), [unknown outcome details](../../../docs/contracts/exercises.md#L359-L382), and [mounted seam](../spec.md#L96-L102).
- Use [exact CHOICE S5/S6 paths](../map.md#design-evidence): `normal`, `required`, `task-fetch`, `grade-answer`, `incorrect`, `check-failed`, `selection-retained`, C-13 `e24280e9-9035-8039-8008-eaad05c12691` and [DSL-11 REQ-STATUS IDs](../../dsh-learn-roadmap/issues/11-mark-studied-progress.md#L286-L297). Keep the lesson frame, retained selection, inline feedback and corrected Next. The missing 1440 `task-fetch` sources belong to 07; do not manufacture a substitute here.

## Expected file writes after the gate

- Reuse 01 and extend the existing mounted composition: look at `packages/learn/src/client/{panel.tsx,reading/step-material.tsx,reading/api.ts,locale.ts,watch-changes.ts}` and the final DSL-12 draft/reader owner on the confirmed base. Edit only equivalent current owners needed to connect choice data and actions; reuse `watchChanges`, shared frame, overlay and locales rather than a second controller or wire contract.
- Use `tests/client/{step-material.test.tsx,step-window.test.tsx}` and the existing `apply(ctx)` harness. Keep `.tsx` and request ownership separated by the established client rules; no fixture export or new production stub in this slice.

## Acceptance criteria

- [ ] Learner sees the mounted condition, ordered form and three approved pre-send lines. Required and format feedback change neither points nor Next; failed saving keeps input visible but not saved; a new version keeps the earlier choice separate. On return, a changed draft or the last submission is chosen as specified.
- [ ] A pre-send tab ID survives reload, an error makes only the panel outcome unknown, and status is reconciled with the same ID automatically once, on explicit status check or stream reopen. No fresh send/reset while unknown. A known active/restored submission follows native invalidations and no new check is started by viewing it.
- [ ] Loading uses one content skeleton. Pending grading keeps choice/order, action geometry and Next; only the result area shows an indicator, and Send stays disabled without its own spinner. Stable labels, focus, required and disabled behavior follow the indexed states and [approved deviations](../../dsh-learn-roadmap/issues/21-choice-exercises.md#L31-L36).
- [ ] A late double press after a fast result creates neither a new submission nor attempt; edit/new attempt deliberately reopens it without changing the order. Wrong/partial feedback keeps best and attempt points separate with «Начать сначала» where specified. A known technical failure conserves the prior result, choice and order and permits Send as a new submission.
- [ ] Composed results and progress use confirmed reads only; no grading, score calculation, duplicate stream owner or key in the browser. Preserve native keyboard/focus behavior and the semantic DSH states for 07's actual theme/geometry comparison.

## Evidence

Verify at `apply(ctx)` with the established mounted panel, native outcome shapes, two presses with completion between them, failed/old/new draft, lost response and restored tab ID, expected actions, and unchanged geometry intent. The actual width, focus, contrast and short/long transition witnesses remain at 07 in the product step.

## Comments

### G4 implementation evidence

| Criterion | Owner on failure | Focused witness |
| --- | --- | --- |
| 06.1: condition, displayed option order, three facts, input errors, same- and old-version drafts | `reading/step-material.tsx`, `reading/choice-answer.tsx`, `reading/{api,draft-autosave}.ts`, existing `practice/choice-form.tsx` | [Mounted step tests](../../../tests/client/step-material.test.tsx) assert public choice ordering, format without changing Next or counted result, autosave failure, choice/version retention. [Existing draft tests](../../../tests/client/draft-save.test.tsx) still exercise the shared text lane. |
| 06.2: one stored ID, same-ID recovery on reload/loss, matching native invalidations, no resend | `reading/choice-submission.ts`, `library/window.ts`, `reading/api.ts`, `watch-changes.ts` | [Mounted step tests](../../../tests/client/step-material.test.tsx) observe the UUID in tab storage before Send, no dispatch if storage is denied, restored and competing checks, manual status, stream reopen and in-flight coalescing. |
| 06.3: one loading or result indicator, stable named Send and usable Next, unknown status and focus | `panel.tsx`, `reading/{step-material,choice-answer}.tsx` and existing form/status styles | [Mounted window](../../../tests/client/step-window.test.tsx), [step](../../../tests/client/step-material.test.tsx) and [G1 form](../../../tests/client/practice/choice-form.test.tsx) distinguish loading, field feedback and pending result; retain the selected native control and Next. Overlay title/action/Escape and explicit New attempt focus are named witnesses. No pixel or live timing claim. |
| 06.4: no late duplicate, deliberate edit/retry, separate attempt and counted result, reset and failure retention | `reading/{choice-submission,draft-autosave}.ts`, `reading/choice-answer.tsx` | [Mounted RPC cases](../../../tests/client/step-material.test.tsx) check fast completion then second Send, new ID after Edit/failure, literal partial versus best values, confirmed reset and changed variant, no loss of selection/order on technical failure. |
| 06.5: confirmed DTOs only, public output and existing stream/progress ownership | `reading/{choice-answer.tsx,choice-submission.ts,api.ts}`, existing window/watch dispatcher | [Mounted step tests](../../../tests/client/step-material.test.tsx) check native partial and zero-point success and the scoped axe assertion; the panel does not reinterpret scores or add a new stream. |

- Candidate code `fe13d28451302ba73a58744a800d50af27343851` on Task `677d1364336de326a721549aec998b0332565e28`, main `ebd2721644829b395023e1e80d2d972f12a66f0f`. The archived normal, required, task-fetch, grade-answer, incorrect, check-failed, retained, C-13 and REQ-STATUS references were compared at the mounted seam. Originals, exact owner/board names and limitations are reported in `.local/task-runs/dsh-learn-roadmap-21/g4/06/{ownership.md,self-check.md}`. Four missing 1440 originals, actual layout/themes and product timing remain in 07; no new export or stand. Plugin manifest, dependencies, Client registration and Host entry are unchanged, so entry activation does not apply to this group candidate.
- Initial four-file mounted run: 217 passed, exit 0. Final Client-only diagnostic: 508 tests in 19 files passed, but exit 1 on the unchanged branch floor: 3,012/3,110 (96.84%). See `coverage-misses.txt` in the same receipt directory. Type checks (99.84% Host/tests, 100% Client), build, full lint, formatting, diff and commit checks passed. The first lint failure and rerun are retained; this focused result does not pass the full gate.
