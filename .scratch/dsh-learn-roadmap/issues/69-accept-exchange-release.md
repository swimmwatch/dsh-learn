# 69: Accept milestone 6: languages, exchange and release

**Stage:** Milestone 6: acceptance by the owner

**Blocked by:** 34, 35, 37, 41, 42, 43, 44, 51, 52, 59, 62, 70, 97

**Issue:** #105

**Status:** needs-triage

**Route:** acceptance ([steps](../../../docs/agents/acceptance.md)).

**Sources:** the Tasks of this milestone in the [map](../map.md#order-of-work); [milestones and acceptance](../../../docs/agents/acceptance.md); [WORKFLOW.md](../../../WORKFLOW.md#milestones-and-acceptance)

**Designs:** none: this Task has no panel screen.

**Owns:**

**Tickets:** none planned; confirmed corrections are later Tasks.

## Context

All Tasks of milestone 6 are merged. The owner has not tried them together yet, and the next milestone builds on them.

## Goal

The owner tries the remaining languages, passes a course on, reads the final account and decides about the release.

## Scope

- The invitation, the stand and the remarks as the [steps](../../../docs/agents/acceptance.md#steps) describe. Only the [refactoring](76-refactor-milestone-6.md) of this milestone runs beside this Task, and this Task closes after it.
- **Not visible yet:** No further product milestone is planned. The final documentation site follows the checked final product build. What is missing becomes a remark.
- **For the next milestone the owner is asked for:** Nothing.

## Business logic

The script. Dot adapts it to what was really merged, keeps at most ten steps and sends it in Russian.

| Step | The owner does | He should see | Tasks |
| --- | --- | --- | --- |
| 1 | Ask to add Rust, solve one exercise, then remove it | Readiness only after its own control runs; the removal names what it touches | [35](35-languages-add-remove.md), [62](62-rust-exercises.md) |
| 2 | Prepare a module with programming exercises | Every exercise was proved by real runs before you see it | [34](34-executable-generation.md) |
| 3 | Solve an SQL and an HTML/CSS exercise | Trying costs no attempt; the preview is separate from the panel | [51](51-sql-exercises.md), [52](52-html-css-exercises.md) |
| 4 | Quote a passage of a step into the chat | Course, step and version stand in the draft, nothing is sent | [41](41-quote-step.md) |
| 5 | Export the course | What goes and what stays comes before the file; no personal history in it | [42](42-export-course.md) |
| 6 | Install the file in the second profile that Dot prepared, answer the questions of the author and study a lesson | An own copy that works without the first course | [43](43-import-course.md), [59](59-recipient-onboarding.md) |
| 7 | Read the report about macOS, Linux and Windows | For every system what works, what does not and what nobody tried | [37](37-platforms-updates.md) |
| 8 | Open the page of the plugin in Plugins, then read the draft for DSH Market with its pictures | Everything on it is true, clear to a stranger and in both languages; nothing is published yet | [70](70-plugin-page-and-listing.md) |
| 9 | Read the account of delivery and decide about each uncovered requirement | Every requirement is delivered or has a named follow-up | [44](44-coverage-review.md) |

**Questions to the owner:**

- Would you give this course to another person?
- Which uncovered requirement blocks the release?
- Would a stranger understand from the page what the plugin does and what it touches?
- Release now, or after which corrections?

## Data

None of its own. Remarks go under `## Remarks` in this file, in the words of the owner, each with its decision and place.

## Contract

This Task owns no operation.

## Dependencies

- [97: Accept milestone 6 UI across DSH themes](97-milestone-6-theme-acceptance.md) finishes the milestone's scoped theme review before owner acceptance.

- Blocking: every Task of milestone 6; the stand shows them only together.
- Consumer: [the final documentation site](92-final-documentation-site.md) waits for this acceptance, Task 76 and any required final product corrections. The release is the decision of the owner.

## Acceptance Criteria

- [ ] Before the invitation a Session passed every step of the script on the acceptance stand.
- [ ] The owner got one message in the form of the [invitation](../../../docs/agents/acceptance.md#invitation), with what works, where to go and what to check.
- [ ] Between the invitation and his confirmed list no Task except the refactoring, no correction and no change of the plan was carried out, and the stand kept its build.
- [ ] Every remark has a decision that he confirmed. Every open Task has its line in the [reconciliation](../../../.agents/skills/reconcile-tasks/SKILL.md#record). The record lists required post-close product corrections or explicitly says there are none. Task 92 waits for the checked final build by the [final product baseline rule](../../../docs/agents/acceptance.md#final-documentation-acceptance); the changed plan is merged with its sources, and the roadmap test passes.
- [ ] The owner wrote «принято» or confirmed the list of his remarks, and the entry quotes him with the time. The refactoring is merged, and the script passed again on that build.

## Testing

- The script on the acceptance stand with the build of `origin/main`. It repeats no check of another Task.
- A change of the plan passes `pnpm run check`; corrections are tested in the Tasks that make them.

## Out of Scope

New features that the owner did not confirm, and work of the next milestone.
