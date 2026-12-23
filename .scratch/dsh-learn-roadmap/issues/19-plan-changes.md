# 19: Change the plan and adapt the course

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 17

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §7.3 (lines 205–220); PRD §11 scenarios 12 (line 437)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §7.3

**Shares:** scenarios 12

**Tickets:** about 3–4.

## Context

Changing a learning goal, material or difficulty may justify a different future plan. PRD §7.3 protects prepared content and historical attempts against automatic rewrites.

## Goal

Let the learner review and confirm changes in the chosen chat, with an explicit account of impact on existing learning records.

## Scope

- Propose changes to the remaining approved plan on request or relevant new input. For every change, preview what changes, why and its consequences for attempts, scores, progress and completion; apply only after explicit confirmation. Refining details of an unprepared module within agreed goals is not a plan change.
- Keep prepared modules, progress and attempts unchanged by ordinary adaptation. Changes to ready content require separate explicit action. Distinguish presentation-only corrections (preserve results), grading-error review (no new attempt; keep prior result and reason) and changed condition/criteria (new version required; old success remains history, not credit for the new task).
- Open question: How do supported services present plan changes and their version impact and record confirmation?

## Dependencies

Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) supplies the distinction between planned and published modules and the publication boundary that adaptation must respect.

## Acceptance Criteria

- [ ] Any proposed change to the remaining approved plan shows reasons and effects on attempts, scores, progress and completion before confirmation. Rejection or no confirmation leaves the plan and records unchanged.
- [ ] Preparing or adapting future content does not automatically rewrite prepared modules or prior attempts (scenario 12).
- [ ] The preview distinguishes presentation edits, grading corrections and a new condition/criterion, retaining history as PRD §7.3 specifies.

## Testing

Use deterministic before/after plan fixtures with prepared and unprepared modules and prior attempts. Cover unconfirmed and confirmed plan changes, an in-goal refinement that leaves the plan intact, and the three task-change classes; run `pnpm run check`.

## Out of Scope

[Keep prepared modules when a source changes](40-source-versions.md) owns source-version detection and its learner decision; [Ask for the full solution and correct a wrong check](30-solutions-and-corrections.md) owns reviewing and correcting a particular grade.
