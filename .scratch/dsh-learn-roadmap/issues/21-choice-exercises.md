# 21: Answer single and multiple choice exercises

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 11

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9 (lines 316–317), §9.1 (lines 318–334), §9.2 (lines 353–367); PRD §11 scenarios 7 (line 432); `.scratch/dsh-learn/stepik-task-types-reference.md`; [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** CHOICE, C-03

**Owns:** PRD §9, §9.1; scenarios 7; screens CHOICE, C-03

**Shares:** PRD §9.2

**Tickets:** about 5.

## Context

Choice exercises are graded by defined rules, not by the AI teacher's ordinary chat. PRD §9.1 separates a valid incorrect answer from a technical failure.

## Goal

In Better Sidebar, let the learner submit one choice or several choices and get the rule-based result in the context of the task.

## Scope

- Display the condition, options, maximum score, award rules and success criterion before submission. Single choice accepts one selection; multiple choice accepts a set. Use C-03 and the `CHOICE` views. Grade the answer against the agreed criteria and allow partial score only where defined. Practice with zero score weight still gives feedback and completes the step on success without changing total points or the pass threshold.
- Distinguish task-fetch and answer-check pending, required selection, wrong answer, technical check failure and recovery. Preserve learner selection through the error/retry path; a technical failure neither spends an attempt nor produces a graded result. Render feedback on the task rather than automatically opening teacher chat.
- `CHOICE` anchors at 640 px: single check failed `6355b972-e08b-8059-8008-f1051e8a558b`, single retained selection `6355b972-e08b-8059-8008-f1051e8aa63b`, multiple check failed `6355b972-e08b-8059-8008-f1051e8ac014`. Follow the shared [1440 px placement question](../screens.md#screens-without-a-prd-requirement).
- Open question: Are Stepik reference features such as shuffling or showing a subset of choices required? The reference is a catalogue, not an approved runtime rule.

## Dependencies

- Blocking: [Mark theory as studied and see progress](11-mark-studied-progress.md) supplies score-independent completion rules and C-13 feedback/progress semantics.
- Already required upstream: [Read a text step](08-text-step.md) supplies the lesson-step surface for the condition and navigation context.

## Acceptance Criteria

- [ ] Single and multiple answers follow the task's deterministic rules; ordinary chat does not modify scores (scenario 7).
- [ ] The maximum, scoring rules and success criterion are visible before submission.
- [ ] Required, incorrect, check-failed, pending and retained-selection recovery states match the indexed designs.
- [ ] A technical failure retains the selection and spends no attempt; valid incorrect feedback remains distinguishable from that failure.
- [ ] A zero-weight exercise gives feedback and marks the step complete on success without changing total points or the course pass threshold (PRD §9.2, §9.5).

## Testing

Unit-test both formats, including a defined partial result and a successful zero-weight answer that changes completion but leaves points and threshold unchanged. Use `apply(ctx)` component tests for status and keyboard selection; verify one submission/retry path on the disposable worker stand and run `pnpm run check`.

## Out of Scope

[Answer numeric and matching exercises](22-numeric-matching.md) owns those inputs; [Limit and count attempts](24-attempts-limits.md) owns configurable limits and history policy.
