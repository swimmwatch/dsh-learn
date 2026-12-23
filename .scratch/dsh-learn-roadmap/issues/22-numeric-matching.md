# 22: Answer numeric and matching exercises

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 21

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1 (lines 318–334); PRD §11 scenarios 7 (line 432); `.scratch/dsh-learn/stepik-task-types-reference.md`; [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** NUMERIC-MATCHING, C-06, C-09

**Owns:** screens NUMERIC-MATCHING, C-06, C-09

**Shares:** PRD §9.1; scenarios 7

**Tickets:** about 4–5.

## Context

Numeric and matching tasks extend the deterministic practice flow with distinct formats. Invalid input, a valid wrong answer and a failed check are different states.

## Goal

Let the learner submit a numeric answer or pairs in Better Sidebar, receive rule-based feedback and recover without losing their input.

## Scope

- Display the condition, maximum, scoring and success criterion before submitting. Use C-06 for numeric input: distinguish required, invalid syntax and a valid number outside the task's rule. Use C-09 for matching selections, grade against configured pair rules and support only the agreed partial credit policy. Use the existing practice result and completion separation; ordinary chat is not grading.
- Preserve the entered value or selected pairs when validation or checking fails. Pending, incorrect, check-failed and recovered input remain distinct; technical failure spends no attempt. `NUMERIC-MATCHING` 640 px anchors: format error `6355b972-e08b-8059-8008-f1051e8b1ff5`, recovered number `6355b972-e08b-8059-8008-f1051e8b20a8`, matching check failed `6355b972-e08b-8059-8008-f1051e8b5dd3`. The shared [1440 px placement](../screens.md#screens-without-a-prd-requirement) is open.
- Open questions: Which decimal conventions, numeric syntax and tolerance options are supported? Are incomplete pairs, unused options or per-pair credit supported? The indexed recovery boards are numeric only; what visual treatment should show retained matching pairs after a failed check? Stepik shows examples, not DSH Learn's contract.

## Dependencies

Blocking: [Answer single and multiple choice exercises](21-choice-exercises.md) supplies deterministic submission, validation/result distinction, progress/score separation and technical-failure recovery.

## Acceptance Criteria

- [ ] Number entry distinguishes required, invalid format and valid values; valid values are graded by the task's rule.
- [ ] Matching submissions are graded by configured pairs and show their task-level feedback. A failed matching check retains the selected pairs for retry.
- [ ] Required, format, incorrect, check-failed, pending and numeric recovery states match the applicable indexed designs. Numeric recovery retains input; a technical failure spends no attempt in either format.

## Testing

Unit-test numeric parse and grading across approved boundaries and matching with valid, incorrect and incomplete pairs under the selected policy. Use component tests for pending, retained numeric values and retained pairs after failed matching checks without assuming a matching recovery screen. Verify keyboard operation on the disposable worker stand and run `pnpm run check`.

## Out of Scope

[Answer the other Stepik task types](23-other-task-types.md) owns other rule-graded formats; [Limit and count attempts](24-attempts-limits.md) owns limit configuration.
