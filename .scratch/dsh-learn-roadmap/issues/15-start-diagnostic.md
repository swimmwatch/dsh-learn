# 15: Run the short diagnostic without scores

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 14

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §4.3 (lines 87–101); PRD §11 scenarios 2 (line 427)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §4.3; scenarios 2

**Tickets:** about 3.

## Context

PRD §4.3 uses a short start-of-course diagnostic to adapt the plan, not to gate access or award points. Prior results and self-assessment can inform question selection, not replace unverified prerequisites.

## Goal

Give the plan builder a dated, course-specific account of observed and unverified prerequisites from the chosen chat.

## Scope

- Run the short diagnostic in the learner's chosen chat at first initialization of the plugin or profile and before plan agreement. Ask a small set of relevant open or closed questions/tasks, aiming for 5–10 minutes; for a course, check prerequisites that could change the plan. “I don't know” is a valid answer, not a skipped block. No panel diagnostic form, grade, formal global level or automatic credit.
- Keep self-description, specific answers, cautious interpretation and unverified assumptions distinct. Briefly clarify a contradiction or use a small second example; if doubt remains, record it as unverified. After the short block, planning may proceed with incomplete evidence; state the unverified prerequisites and proposed support without treating them as passed. The same unscored diagnostic can inform an imported-course route without rewriting its prepared materials.
- Open questions: The original Task refers to skipping, but PRD §4.3 mandates the short block and allows “I don't know” and incomplete evidence, not skipping the whole block. Confirm what happens if the learner declines it entirely. How should dated observations be carried into the plan using the agreed storage and agent contracts?

## Dependencies

Blocking: [Onboard a new course in the chat](14-onboarding-profile.md) supplies goal, relevant context, preparation and preferences to choose diagnostic prerequisites.

## Acceptance Criteria

- [ ] The short diagnostic runs only in the chosen chat, both at first initialization of the plugin or profile and before plan agreement (scenario 2).
- [ ] It saves specific observations and unknowns for the plan, adds no points and grants no credit.
- [ ] “I don't know” and incomplete evidence leave prerequisites visibly unverified; any skip behavior follows the owner's clarification of §4.3.

## Testing

Use conversation fixtures for first plugin/profile initialization, pre-plan diagnosis, known prerequisites, “I don't know” and a discrepancy. Test whole-block refusal only after the owner confirms the handling. Verify planner inputs without changing scores or exposing panel forms; run `pnpm run check`.

## Out of Scope

The plan and source selection belong to [Build a personal plan from the learner's sources](16-plan-from-sources.md).
