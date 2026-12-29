# 95: Accept milestone 4 UI across DSH themes

**Stage:** Milestone 4: cross-theme design acceptance

**Blocked by:** 19, 22, 23, 24, 25, 26, 27, 28, 29, 30, 36, 58

**Issue:** #181

**Status:** needs-triage

**Sources:** [milestone order](../map.md#order-of-work), [screen map](../screens.md), [interfaces without full boards](../screens.md#requirements-with-an-interface-and-no-screen), [milestone theme review](../../../docs/agents/design-acceptance.md#milestone-theme-review).

**Designs:** NUMERIC-MATCHING, CONTINUE, GRADE-TEXT, GRADE-FILE, GRADE-REVISION, C-06, C-07, C-09, C-12, C-13, C-16; affected CHOICE, LIB-LIST, LIB-ABOUT, NAV-PROGRAM and open-step states only as listed below.

**Owns:**

**Shares:** screens NUMERIC-MATCHING, CONTINUE, GRADE-TEXT, GRADE-FILE, GRADE-REVISION, CHOICE, LIB-LIST, LIB-ABOUT, NAV-PROGRAM, TEXT-STEP, C-06, C-07, C-09, C-12, C-13, C-16

**Tickets:** about 4.

## Context

The owner's 29 December 2026 scope rule limits review to the milestone's UI delta. This milestone adds exercise families, attempt and score states, open grading and plan changes.

## Goal

Learners can answer the new forms and distinguish attempts, feedback, continuations and pass states across the agreed themes.

## Scope

- **Panel.** React components inside the DSH Learn tab of Better Sidebar `0.36.0`; [platform rules](../map.md#panel-platform).
- Apply the [milestone theme review](../../../docs/agents/design-acceptance.md#milestone-theme-review) to the following changes only.

| Source Tasks | Screen or interface delta |
| --- | --- |
| [22](22-numeric-matching.md), [23](23-other-task-types.md), [58](58-formulas-random-values.md), [36](36-web-data-exercises.md) | NUMERIC-MATCHING and C-06/C-13: numeric input, matching including «Без пары», states and feedback. C-09/C-12/C-16 and C-13: sorting, tables, gaps, text and Parsons, formulas and generated conditions, and data exercises with dataset download and local file failure/retry. Use the specified sheets and reused frame for forms without full boards. |
| [24](24-attempts-limits.md), [25](25-pass-threshold.md), [26](26-best-or-last.md) | C-13 and CONTINUE: remaining/exhausted attempts, history, points, best/last and next-step outcomes, and the warning/confirmation before risking the counted result. Check the per-step threshold line and distinguish not reached from unreachable. On existing CHOICE and LIB-LIST/LIB-ABOUT/NAV-PROGRAM check only changed attempt, score, threshold and pass/progress displays, including passed with unfinished material. The programming variant ships in milestone 5. |
| [27](27-agent-graded-text.md), [28](28-file-answers.md), [29](29-revisions-best.md), [30](30-solutions-and-corrections.md) | GRADE-TEXT, GRADE-FILE, GRADE-REVISION and C-07 attachment use: text/file submission, recipient and consent display, pending/errors, history, revision and retry. Include the new dispute guidance on A06 and failure states, the reviewed result on A12/history, and Learn-owned chat cards; no new panel solution/dispute button. |
| [19](19-plan-changes.md) | In the existing program/open-step frame, the learner-visible update after an approved move or prepared-lesson change, including the offer of the new version without losing current context. The plan-change confirmation stays in chat; there is no panel editor. |

## Business logic

The tool or exercise Task still defines submission, consent, scoring and progression. The learner must distinguish editable, pending, reviewed and terminal results and see what they can do next; appearance must not misstate a result or expose a key.

## Data

No new store or migration. Use fixtures with known limits, results, histories and an affected plan, and retain versioned design evidence.

## Contract

No operation, result format or grading-policy changes; correct Learn presentation and interactions only.

## Dependencies

The twelve source Tasks linked in Scope supply the milestone build; review it after all are merged. The separate acceptance and refactoring wait for this review.

## Acceptance Criteria

- [ ] The affected forms, feedback, progress and changed native Learn contributions pass Base and Claude Style Light/Dark at applicable widths and the approved representative additional themes.
- [ ] Keyboard and focus, pending/error/recovery, visible states and dense forms remain usable. Shared style changes have scoped prior-consumer regression evidence only.
- [ ] Correct Learn defects under the design review rules; record rechecks, external findings and not-run cases separately with exact versions and evidence.

## Testing

On the packed fixture reuse the source Task model and result cases, exercising a representative path per distinct control, state and responsive risk. Do not rerun scoring algorithms or file checking for every theme.

## Out of Scope

Unchanged choice or reading screens, later programming/SQL/web exercises, new boards, vendor patches, grading changes, owner acceptance and milestone refactoring.
