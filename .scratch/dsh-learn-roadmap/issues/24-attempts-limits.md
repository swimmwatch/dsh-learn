# 24: Limit and count attempts

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 21

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.3 (lines 368–377), §10 (lines 405–421); PRD §11 scenarios 8 (line 433)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §9.3; scenarios 8

**Shares:** PRD §10

**Tickets:** about 3.

## Context

A learner can retry an exercise; neither a transport failure nor a settings change should erase or consume their work.

## Goal

Count completed checks per exercise, and let learners intentionally change retry limits without losing history.

## Scope

- Default to unlimited attempts. A configured limit blocks the next submission when exhausted; hints and a full explanation remain available. Retried scores do not add together above the exercise maximum.
- Count a graded submission, not a draft, malformed input or technical failure. A recorded result remains in history when limits change. The panel only reads history; settings change through the agent, with consequences shown before confirmation ([PRD §9.3–9.4](../../dsh-learn/prd.md#L368-L389)).

## Dependencies

- Blocking: [Answer single and multiple choice exercises](21-choice-exercises.md) — consumes a valid submission and its deterministic result, distinct from local validation and a failed check.

## Acceptance Criteria

- [ ] An exercise starts with unlimited attempts; an exhausted configured limit blocks its next submission without disabling study help.
- [ ] The learner can confirm a limit change and continue where allowed; all prior attempts remain visible in read-only panel history.
- [ ] A technical failure spends no attempt; retrying does not combine points across attempts.

## Testing

Use `pnpm run test` for the count/limit boundary, persisted-history reload, settings confirmation and the panel's exhausted/read-only state. Exercise the service with a technical failure separately from a graded wrong answer.

## Out of Scope

Course passage belongs to [Pass a course by its score threshold](25-pass-threshold.md); the effective best/last result and continuation belong to [Count the best or the last result and continue](26-best-or-last.md).
