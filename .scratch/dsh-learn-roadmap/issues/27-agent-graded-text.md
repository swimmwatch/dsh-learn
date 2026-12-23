# 27: Submit open text work checked by the agent

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 24, 20

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1 (lines 318–334); PRD §11 scenarios 7 (line 432); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** GRADE-TEXT

**Owns:** screens GRADE-TEXT

**Shares:** PRD §9.1; scenarios 7

**Tickets:** about 5.

## Context

An open answer needs rubric-based review of the submitted work, not a deterministic answer key or a grade inferred from ordinary conversation.

## Goal

Let a learner submit open text, see rubric feedback in the step, and inspect earlier results without editing them.

## Scope

- Show the rubric, maximum and success criterion before submission. Keep the editable draft separate from the submitted text and assignment/rubric version. Save a draft without submitting; invalid or empty input creates no attempt.
- The agent checks the accepted submission against the rubric. Show accepted/checking, partial or failed feedback, and passed results in context. Show the numeric partial score when the rubric defines partial credit. Do not start a teaching conversation automatically. Ordinary chat does not award or spend points.
- A known technical failure preserves the draft and previous results and spends no attempt. If acceptance or the outcome is unknown, check the same operation before retrying; retain the input, do not report a grade or create another submission. Read-only history has its own pending state when a fetch is needed.
- `GRADE-TEXT` includes A01, A02, A05/A05-text, A06, A07-text, A10, A11 and A12. See [handoff Note 7](../../design-workflow-2026-11-12/final-handoff.md#handoff-note-7) and the [state index](../../design-preparation-2026-11-17/handoff-state-index.json); 640 px A05-text is `6355b972-e08b-8059-8008-f1051e8a1263`, A10 is `6355b972-e08b-8059-8008-f1051e89a72d` and A11 is `6355b972-e08b-8059-8008-f1051e89a6d3`.

## Dependencies

- Blocking: [Limit and count attempts](24-attempts-limits.md) — consumes accepted-result attempt accounting and read-only history.
- Blocking: [Get help from the AI teacher in the chat](20-teacher-help.md) — consumes the separation of contextual agent help from a formal exercise grade.

## Acceptance Criteria

- [ ] The rubric grades the immutable submitted text, not a later edit or an ordinary chat message.
- [ ] Draft, accepted, checking, partial/fail, passed and history states match `GRADE-TEXT`; a rubric-defined partial result shows the numeric score.
- [ ] A technical failure or an unresolved outcome spends no attempt; recovery checks the same operation before issuing another submission.
- [ ] The A12 manual-review history displays a previously reviewed attempt and its results read-only, without regrading.

## Testing

Use `pnpm run test` with fixture rubric responses and delayed, failed and unknown outcomes; use an already-reviewed fixture for A12. On a separately authorized disposable stand, verify rubric feedback stays on the submitted step.

## Out of Scope

Attachments, new revisions and grading disputes belong to [Answer open work with files](28-file-answers.md), [Revise open work and keep the best result](29-revisions-best.md) and [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md) respectively.
