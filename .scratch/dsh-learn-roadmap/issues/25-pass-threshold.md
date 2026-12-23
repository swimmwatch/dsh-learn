# 25: Pass a course by its score threshold

**Stage:** Stage 3: exercises, scores and attempts

**Blocked by:** 24, 16

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.4 (lines 378–389), §10 (lines 405–421); PRD §11 scenarios 9 (line 434), 17 (line 442)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §9.4; scenarios 9, 17

**Shares:** PRD §10

**Tickets:** about 3–4.

## Context

Material completion and the formal score-based pass mark measure different things. A learner may pass before finishing all material.

## Goal

Let learners see why a course is formally passed and change their score threshold without losing history.

## Scope

- The agent proposes a course-specific threshold at creation; the learner sets it. Reject courses consisting only of theory or zero-weight practice, but do not require positive-weight practice in every module. Use the agreed module weights and maximums, including for not-yet-prepared content.
- Determine passage by comparing the provided effective course score total with the threshold, not by using the percentage of completed steps or recomputing best/last results. The panel displays the pass mark and material progress separately. The agent previews the effect of a threshold change, then applies it only after confirmation, without regenerating exercises or rewriting history.
- **Design question:** Where and how is the pass mark shown alongside material progress? The [screen inventory](../screens.md#requirements-with-an-interface-and-no-screen) has C-13 but no complete state for scenario 17.

## Dependencies

- Blocking: [Limit and count attempts](24-attempts-limits.md) — supplies saved individual attempts, history and limits, not the effective result.
- Blocking: [Build a personal plan from the learner's sources](16-plan-from-sources.md) — consumes the course-creation plan and the agreed module weights and maximum scores used to propose and validate a threshold.
- Downstream: [Count the best or the last result and continue](26-best-or-last.md) applies best/last and feeds the resulting effective total into this threshold calculation; verify passage here against fixture totals.

## Acceptance Criteria

- [ ] The agent proposes a threshold at course creation; a course with no positive-score practice is not accepted.
- [ ] Reaching the threshold produces a formal pass mark even below 100% material progress; the panel presents both distinctly.
- [ ] The agent previews the new status before applying a different threshold; confirmation changes the rule without changing exercises or attempts.

## Testing

Use `pnpm run test` for exact-threshold and below-threshold cases, unfinished modules and zero-point practice, cancellation and reloading after a confirmed change. Verify the panel against the confirmed pass-mark design.

## Out of Scope

Exercise result selection belongs to [Count the best or the last result and continue](26-best-or-last.md). The PRD does not introduce certificates, a final exam or one global pass threshold.
