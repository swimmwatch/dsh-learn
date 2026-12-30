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

Verify at `apply(ctx)` with the established mounted panel, native outcome shapes, two presses with completion between them, failed/old/new draft, lost response and restored tab ID, expected actions, and unchanged geometry intent. The actual width, focus, contrast and short/long transition witnesses remain at 07 in the product step. Status: planned, not run.
