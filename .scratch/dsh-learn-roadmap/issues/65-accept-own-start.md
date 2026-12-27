# 65: Accept milestone 2: study and start an own course

**Stage:** Milestone 2: acceptance by the owner

**Blocked by:** 11, 12, 14, 15, 21, 46, 47, 48

**Issue:** #101

**Status:** needs-triage

**Route:** acceptance ([steps](../../../docs/agents/acceptance.md)).

**Sources:** the Tasks of this milestone in the [map](../map.md#order-of-work); [milestones and acceptance](../../../docs/agents/acceptance.md); [WORKFLOW.md](../../../WORKFLOW.md#milestones-and-acceptance)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Tickets:** none planned; one per confirmed correction.

## Context

All Tasks of milestone 2 are merged. The owner has not tried them together yet, and the next milestone builds on them.

## Goal

The owner studies with progress and exercises, and brings an own course from the goal to the diagnostic.

## Scope

- The invitation, the stand and the remarks as the [steps](../../../docs/agents/acceptance.md#steps) describe. Only the [refactoring](72-refactor-milestone-2.md) of this milestone runs beside this Task, and this Task closes after it.
- **Not visible yet:** There is no plan and no module yet. The draft stands only in the chat, not in the library.
- **For the next milestone the owner is asked for:** A PDF and a scan that belong to the topic.

## Business logic

The script. Dot adapts it to what was really merged, keeps at most ten steps and sends it in Russian.

| Step | The owner does | He should see | Tasks |
| --- | --- | --- | --- |
| 1 | Mark a text step as studied | Step, lesson, module and course show the progress; the points stay | [11](11-mark-studied-progress.md) |
| 2 | Answer an exercise with one option and one with several, once wrong and once right | The result follows the rules at once, and the choice is still there | [21](21-choice-exercises.md) |
| 3 | Leave an answer unsent, ask Dot to restart the stand, press «Продолжить» | The same step with the unfinished answer | [12](12-continue-where-left.md) |
| 4 | In a new chat say vaguely what you want to learn | A few short blocks of questions, then a draft with goal and scope | [14](14-onboarding-profile.md) |
| 5 | Accept the environment for materials when the agent offers it | Size, memory and changes come before the button; afterwards it is ready or names the reason. The download takes a while | [46](46-processing-environment.md) |
| 6 | Give a link, a file and pasted text | The agent says what was read and asks what to do with the rest | [48](48-add-materials.md) |
| 7 | Ask something that stands in the materials | Passages with material and place | [47](47-course-knowledge-base.md) |
| 8 | Take the diagnostic and answer one question with «не знаю» | 5–10 minutes, no points, a short summary of what was observed | [15](15-start-diagnostic.md) |

**Questions to the owner:**

- Are the questions of the first conversation useful, and are there too many of them?
- Is the diagnostic about the right things for the goal?
- Does the exercise show clearly what was wrong?

## Data

None of its own. Remarks go under `## Remarks` in this file, in the words of the owner, each with its decision and place.

## Contract

This Task owns no operation.

## Dependencies

- Blocking: every Task of milestone 2; the stand shows them only together.
- Consumers: the first Tasks of milestone 3 start after the owner has accepted.

## Acceptance Criteria

- [ ] Before the invitation a Session passed every step of the script on the acceptance stand.
- [ ] The owner got one message in the form of the [invitation](../../../docs/agents/acceptance.md#invitation), with what works, where to go and what to check.
- [ ] Between the invitation and his confirmed list no Task except the refactoring, no correction and no change of the plan was carried out, and the stand kept its build.
- [ ] Every remark has a decision that he confirmed. Corrections stand in later or new Tasks, first in the next milestone; the changed plan is merged with its sources, and the roadmap test passes.
- [ ] The owner wrote «принято» or confirmed the list of his remarks, and the entry quotes him with the time. The refactoring is merged, and the script passed again on that build.

## Testing

- The script on the acceptance stand with the build of `origin/main`. It repeats no check of another Task.
- A change of the plan passes `pnpm run check`; corrections are tested in the Tasks that make them.

## Out of Scope

New features that the owner did not confirm, and work of the next milestone.
