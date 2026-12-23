# 30: Ask for the full solution and correct a wrong check

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 27

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1 (lines 318–334); PRD §11 scenarios 6 (line 431), 21 (line 446)

**Designs:** none: this Task has no panel screen.

**Owns:** scenarios 6, 21

**Shares:** PRD §9.1

**Tickets:** about 4.

## Context

Study help, a grading correction and a new exercise version have different effects. A question in chat is not by itself a new attempt or a passing grade.

## Goal

Let the learner get a worked solution or dispute a check without losing points or attempt history unfairly.

## Scope

- In the chosen current chat, the learner can ask for a step-by-step full solution without prerequisites on attempts or hints. It does not penalize the score; any understanding check afterward is optional ([PRD §8.2](../../dsh-learn/prd.md#L266-L272)).
- On a dispute, the agent identifies the exercise and reviews the condition, criteria and submitted answer. If the check was wrong, preview the proposed regrade and its consequences for the attempt, points, progress and marks. Wait for explicit confirmation; without it, the attempt and score stay unchanged. A confirmed regrade revises the same attempt and preserves the original result and reason.
- A formatting-only fix retains results. A change to the condition or criteria creates a new exercise version; show the effect on attempts, points, progress and marks before confirmation. The old success remains in history and is not counted as success for the new version ([PRD §7.3](../../dsh-learn/prd.md#L205-L219)).

## Dependencies

- Blocking: [Submit open text work checked by the agent](27-agent-graded-text.md) — consumes stored rubric criteria, submitted work and read-only grading history.
- Inherited: [Get help from the AI teacher in the chat](20-teacher-help.md) — consumes current-chat teaching without automatic score changes.

## Acceptance Criteria

- [ ] An explicit full-solution request returns a worked explanation with no change to score or attempt count.
- [ ] Previewing a regrade leaves the attempt and score unchanged. After explicit confirmation, it revises the same attempt without charging a new one and keeps the original result and reason visible.
- [ ] A formatting edit preserves results; a confirmed condition or criteria change creates a new version without transferring prior completion.

## Testing

Use `pnpm run test` for grading-correction and version transitions with representative saved attempts. Cover no-error disputes, preview without confirmation and history after a corrected result. Verify the worked-solution flow in the chosen chat on a separately authorized disposable stand.

## Out of Scope

New learner revisions belong to [Revise open work and keep the best result](29-revisions-best.md). Executable grading and runner failures belong to [Run and submit code in the panel](32-run-submit-code.md) and [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md).
