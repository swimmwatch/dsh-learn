# 68: Accept milestone 5: code and large materials

**Stage:** Milestone 5: acceptance by the owner

**Blocked by:** 31, 32, 33, 38, 39, 40, 50, 53, 55, 57, 96

**Issue:** #104

**Status:** needs-triage

**Route:** acceptance ([steps](../../../docs/agents/acceptance.md)).

**Sources:** the Tasks of this milestone in the [map](../map.md#order-of-work); [milestones and acceptance](../../../docs/agents/acceptance.md); [WORKFLOW.md](../../../WORKFLOW.md#milestones-and-acceptance)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Tickets:** none planned; confirmed corrections are later Tasks.

## Context

All Tasks of milestone 5 are merged. The owner has not tried them together yet, and the next milestone builds on them.

## Goal

The owner writes and runs code, and builds a course from a book and a recording.

## Scope

- The invitation, the stand and the remarks as the [steps](../../../docs/agents/acceptance.md#steps) describe. Only the [refactoring](75-refactor-milestone-5.md) of this milestone runs beside this Task, and this Task closes after it.
- **Not visible yet:** Rust, SQL, HTML and CSS, export and import come with milestone 6. The cloud service (55) is an optional step, only with an own key.
- **For the next milestone the owner is asked for:** Access to a Mac and to a Windows computer with WSL 2, without personal courses on them. Two decisions for the listing in DSH Market ([Task 70](70-plugin-page-and-listing.md#scope)): public repository and npm.

## Business logic

The script. Dot adapts it to what was really merged, keeps at most ten steps and sends it in Russian.

| Step | The owner does | He should see | Tasks |
| --- | --- | --- | --- |
| 1 | Ask to install the environment for code | What changes on the computer comes before the button; Python, Go and TypeScript become ready | [31](31-execution-build-consent.md) |
| 2 | Solve an exercise in one language, first with a mistake | It is clear which test failed; one attempt per result | [32](32-run-submit-code.md) |
| 3 | Run the code with an own input several times | The output appears, and no attempt is spent | [57](57-trial-run.md) |
| 4 | Submit an endless loop. Then ask Dot to stop the environment and submit again | The limit is named; the reason is named, the code stays, and the agent offers the repair | [33](33-runner-unavailable-limits.md) |
| 5 | Build a course from the book and begin before it is read completely | Only parts already read are used | [38](38-books-large-files.md) |
| 6 | Give the recording and look at its unread parts | Speech and frames with times; you decide about the gaps | [53](53-local-recordings.md), [39](39-unread-parts.md) |
| 7 | Replace one source by a newer version | What changed and what depends on it, then your decision | [40](40-source-versions.md) |
| 8 | Look through slides and use an illustration | They work inside the step and have a text alternative | [50](50-slides-illustrations.md) |

**Questions to the owner:**

- Is the message about a failed test enough to correct the code?
- Is the waiting time for a book acceptable?
- Are the illustrations worth it?

## Data

None of its own. Remarks go under `## Remarks` in this file, in the words of the owner, each with its decision and place.

## Contract

This Task owns no operation.

## Dependencies

- [96: Accept milestone 5 UI across DSH themes](96-milestone-5-theme-acceptance.md) finishes the milestone's scoped theme review before owner acceptance.

- Blocking: every Task of milestone 5; the stand shows them only together.
- Consumers: the first Tasks of milestone 6 start after the owner has accepted.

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
