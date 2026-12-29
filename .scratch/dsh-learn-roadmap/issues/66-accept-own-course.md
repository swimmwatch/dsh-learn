# 66: Accept milestone 3: an own course from own materials

**Stage:** Milestone 3: acceptance by the owner

**Blocked by:** 09, 10, 16, 17, 18, 20, 49, 94

**Issue:** #102

**Status:** needs-triage

**Route:** acceptance ([steps](../../../docs/agents/acceptance.md)).

**Sources:** the Tasks of this milestone in the [map](../map.md#order-of-work); [milestones and acceptance](../../../docs/agents/acceptance.md); [WORKFLOW.md](../../../WORKFLOW.md#milestones-and-acceptance)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Tickets:** none planned; confirmed corrections are later Tasks.

## Context

All Tasks of milestone 3 are merged. The owner has not tried them together yet, and the next milestone builds on them.

## Goal

The owner goes the whole way from own materials to a prepared module and studies it.

## Scope

- The invitation, the stand and the remarks as the [steps](../../../docs/agents/acceptance.md#steps) describe. Only the [refactoring](73-refactor-milestone-3.md) of this milestone runs beside this Task, and this Task closes after it.
- **Not visible yet:** Exercises with a choice only; other kinds, attempts and a change of the plan come with milestone 4.
- **For the next milestone the owner is asked for:** Nothing.

## Business logic

The script. Dot adapts it to what was really merged, keeps at most ten steps and sends it in Russian.

| Step | The owner does | He should see | Tasks |
| --- | --- | --- | --- |
| 1 | Ask to process the PDF and the scan | Volume and time come first; unread pages are named | [49](49-local-documents.md) |
| 2 | Ask for the plan, correct it once, approve it with the button | One proposal with modules, sources and settings; the course then stands in the library, and nothing is prepared | [16](16-plan-from-sources.md) |
| 3 | Ask to prepare the first module and answer the questions of the agent. For another module say «готовь сразу» | Questions only about what the plan left open; the second time none | [17](17-prepare-module.md) |
| 4 | While it is prepared ask how it goes, stop it and continue | The state is always clear, and nothing finished is lost | [18](18-long-preparation.md) |
| 5 | Open the module when it is ready | The whole module at once, with lessons and exercises within the plan | [17](17-prepare-module.md) |
| 6 | Study one lesson completely | Explanation, example and exercise fit together and to your level; every claim has a source or the mark of a supplement | [17](17-prepare-module.md) |
| 7 | Look at a diagram enlarged and in words; watch the video of a step, read its formulas | Both work without leaving the step | [09](09-lesson-diagrams.md), [10](10-media-step.md) |
| 8 | In another chat ask the teacher for a hint to a named step | A hint and not the answer; points and marks stay | [20](20-teacher-help.md) |

**Questions to the owner:**

- Is this a course you would really learn from? Level, tone, length, examples
- Can the sources be trusted, and is it visible where the model added something?
- Did the questions before the module make it better, or were they in the way?
- Is the time of the preparation acceptable?

## Data

None of its own. Remarks go under `## Remarks` in this file, in the words of the owner, each with its decision and place.

## Contract

This Task owns no operation.

## Dependencies

- [94: Accept milestone 3 UI across DSH themes](94-milestone-3-theme-acceptance.md) finishes the milestone's scoped theme review before owner acceptance.

- Blocking: every Task of milestone 3; the stand shows them only together.
- Consumers: the first Tasks of milestone 4 start after the owner has accepted.

## Acceptance Criteria

- [ ] Before the invitation a Session passed every step of the script on the acceptance stand.
- [ ] The owner got one message in the form of the [invitation](../../../docs/agents/acceptance.md#invitation), with what works, where to go and what to check.
- [ ] Between the invitation and his confirmed list no Task except the refactoring, no correction and no change of the plan was carried out, and the stand kept its build.
- [ ] Every remark has a decision that he confirmed. Corrections stand in later or new Tasks, first in the next milestone; every open Task has its line in the [reconciliation](../../../.agents/skills/reconcile-tasks/SKILL.md#record); the changed plan is merged with its sources, and the roadmap test passes.
- [ ] The owner wrote «принято» or confirmed the list of his remarks, and the entry quotes him with the time. The refactoring is merged, and the script passed again on that build.

## Testing

- The script on the acceptance stand with the build of `origin/main`. It repeats no check of another Task.
- A change of the plan passes `pnpm run check`; corrections are tested in the Tasks that make them.

## Out of Scope

New features that the owner did not confirm, and work of the next milestone.
