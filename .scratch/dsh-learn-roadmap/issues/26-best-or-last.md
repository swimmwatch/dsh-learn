# 26: Count the best or the last result and continue

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 25

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.4 (lines 378–389), §9.5 (lines 390–404); PRD §11 scenarios 18 (line 443), 14 (line 439); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** CONTINUE

**Owns:** scenarios 18; screens CONTINUE

**Shares:** PRD §9.4, §9.5; scenarios 14

**Tickets:** about 4.

## Context

A retry can change the retained outcome. The next-step surface must not imply that partial points alone complete a step or that every retry overwrites an earlier success.

## Goal

Apply the learner's confirmed best/last rule and show the retained result while they continue.

## Scope

- Default to best result. Show the active rule before submission. Changing the rule through the agent shows the effect on scores and status before confirmation; attempts remain in history.
- Keep points and success separate. Count a practice step as complete only when the retained result meets its criterion, including zero-weight practice. Recalculate affected progress and passage without summing retry scores. Module progress remains the share of successfully completed steps, not an average of lessons or a weighted score.
- Use `CONTINUE` retained-best and retained-partial states and the matching next-fetch states. The [state index](../../design-preparation-2026-11-17/handoff-state-index.json) identifies the 640 px step-4 examples `6355b972-e08b-8059-8008-f1051e8aff47` (best), `6355b972-e08b-8059-8008-f1051e8affac` (partial), `bb65c48f-7d07-8089-8008-f32fac6bd5f9` (best pending) and `bb65c48f-7d07-8089-8008-f32fb5173250` (partial pending); use its full group mapping for all widths.

## Dependencies

- Blocking: [Pass a course by its score threshold](25-pass-threshold.md) — consumes formal threshold passage and the separation between material progress and points.
- Inherited: [Limit and count attempts](24-attempts-limits.md) — consumes recorded attempts and the retry limit without treating an ungraded request as a result.

## Acceptance Criteria

- [ ] A wrong retry after a pass removes step completion under Last and preserves it under Best; both outcomes keep history.
- [ ] Partial points without success do not complete the step, and changing a rule updates the aggregate indicators only after confirmation.
- [ ] The next-step and pending views show the retained result and match the `CONTINUE` states.

## Testing

Use `pnpm run test` for best/last, zero-weight success and the three-of-six step count from scenario 14. Drive the continuation component from retained-best and retained-partial state through a delayed next-step read.

## Out of Scope

Returning to the last open step belongs to [Continue where the learner left off](12-continue-where-left.md). Open work and its revisions belong to [Submit open text work checked by the agent](27-agent-graded-text.md), [Answer open work with files](28-file-answers.md) and [Revise open work and keep the best result](29-revisions-best.md).
