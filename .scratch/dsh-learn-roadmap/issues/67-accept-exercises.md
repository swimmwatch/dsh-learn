# 67: Accept milestone 4: exercises, attempts and points

**Stage:** Milestone 4: acceptance by the owner

**Blocked by:** 19, 22, 23, 24, 25, 26, 27, 28, 29, 30, 36, 58, 95

**Issue:** #103

**Status:** needs-triage

**Route:** acceptance ([steps](../../../docs/agents/acceptance.md)).

**Sources:** the Tasks of this milestone in the [map](../map.md#order-of-work); [milestones and acceptance](../../../docs/agents/acceptance.md); [WORKFLOW.md](../../../WORKFLOW.md#milestones-and-acceptance)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Tickets:** none planned; confirmed corrections are later Tasks.

## Context

All Tasks of milestone 4 are merged. The owner has not tried them together yet, and the next milestone builds on them.

## Goal

The owner solves every kind of exercise, passes a course by points, submits open work and disputes a result.

## Scope

- The invitation, the stand and the remarks as the [steps](../../../docs/agents/acceptance.md#steps) describe. Only the [refactoring](74-refactor-milestone-4.md) of this milestone runs beside this Task, and this Task closes after it.
- **Not visible yet:** Code is not run yet; it comes with milestone 5.
- **For the next milestone the owner is asked for:** A book and a recording for the topic. For the cloud part, if wanted, a key of MinerU Cloud, Deepgram or OpenAI Embeddings.

## Business logic

The script. Dot adapts it to what was really merged, keeps at most ten steps and sends it in Russian.

| Step | The owner does | He should see | Tasks |
| --- | --- | --- | --- |
| 1 | Answer a numeric and a matching exercise, once in a wrong format | The format error costs no attempt | [22](22-numeric-matching.md) |
| 2 | Try the other formats, a formula and an exercise with a data file | Each explains what it expects and why an answer failed | [23](23-other-task-types.md), [58](58-formulas-random-values.md), [36](36-web-data-exercises.md) |
| 3 | Set a limit of attempts in the chat, use it up and open the history | The consequences come before the button; every attempt is there | [24](24-attempts-limits.md) |
| 4 | Choose whether the best or the last result counts and answer again | A warning before an answer that can lower the result | [26](26-best-or-last.md) |
| 5 | Lower the threshold in the chat until the course is passed | The course moves to «Завершены» | [25](25-pass-threshold.md) |
| 6 | Submit an open work as text and one as a file, then improve one | Points and an explanation per criterion; earlier works stay | [27](27-agent-graded-text.md), [28](28-file-answers.md), [29](29-revisions-best.md) |
| 7 | Dispute a result and ask for a full solution | A wrong check is corrected after your consent; the solution costs nothing | [30](30-solutions-and-corrections.md) |
| 8 | Ask to change the plan and one lesson, refuse once, then agree | Without the button nothing changes; the effect on points and marks is named before | [19](19-plan-changes.md) |

**Questions to the owner:**

- Is the judgement of open work fair and useful?
- Are points, attempts and progress understandable without an explanation?
- Which exercise type feels wrong to use? Order, table, gaps, Parsons and formula were built from samples, without a full board.

## Data

None of its own. Remarks go under `## Remarks` in this file, in the words of the owner, each with its decision and place.

## Contract

This Task owns no operation.

## Dependencies

- [95: Accept milestone 4 UI across DSH themes](95-milestone-4-theme-acceptance.md) finishes the milestone's scoped theme review before owner acceptance.

- Blocking: every Task of milestone 4; the stand shows them only together.
- Consumers: the first Tasks of milestone 5 start after the owner has accepted.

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
