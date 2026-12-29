---
name: reconcile-tasks
description: "Bring every open Task in line with what a milestone built, decided and corrected: read, correct or close."
disable-model-invocation: true
---

# Reconcile the open Tasks

What a milestone built, decided and corrected makes the descriptions of later Tasks **drift**: they still ask for what no longer holds. This skill finds the drift and removes it before the next milestone opens.

The acceptance Task and one step are given with the command: `read`, `correct` or `close`. Do that step only.

**Open Tasks** are the Tasks of the [map](../../../.scratch/dsh-learn-roadmap/map.md#order-of-work) whose file `issues/<NN>-*.md` does not say `**Status:** resolved` on `origin/main`, except the acceptance and the refactoring that are closing the milestone. Tickets are not Tasks.

You keep the record and make the corrections. Subagents only read: role `reviewer`, launched as [Roles](../../../docs/agents/larger-task-texts.md#roles) says, at most four at once, because the refactoring runs beside you. Give each the two commits, its Tasks, [What drift is](#what-drift-is) and the text of its reading from [READINGS.md](READINGS.md).

## `read`

Runs while the owner tries the product. It changes nothing except the record.

1. `git fetch origin`, pin the commit of `origin/main` and read map, statuses and sources from it. Write it as `Covered through`. The changes start at `Covered through` in the record of the previous acceptance; in Task 65 at `d344cc80`, the state from which the Tasks were written.
2. Give out the readings:

   | Reading | Which Tasks | Tasks per subagent |
   | --- | --- | --- |
   | By changes | Every open Task | up to 6 |
   | In full | Every Task of the next milestone | 2 |

   A Task of the next milestone gets both, from different subagents. So each Task is read by changes after every milestone, and in full once, right before it can be built. After milestone 6 only Tasks 92 and 93 are open: 92 is read in full, 93 by changes.
3. Give all findings to a fresh subagent with the text [Verify](READINGS.md#verify). Until then a finding has the verdict `pending`. Only its `real` findings go on.

Done when every open Task has its line in the record, every finding has a verdict and nothing given out is unread. Report the `real` findings and the questions that [Decisions](../../../WORKFLOW.md#decisions) leaves to the owner; Dot adds them to the list of his remarks.

When the owner says that his remarks are complete, Dot sends `read` again with them. One subagent then reads by changes which open Tasks the remarks affect, and you report the additions, so that he answers one list once.

## `correct`

Runs after the owner confirmed the list, in the pull request that [changes the plan](../../../docs/agents/acceptance.md#steps).

1. Correct the source first, then every Task that relies on it. A newer decision of the owner wins over older text; after it comes the [order of the sources](../../../docs/business-logic/README.md).
2. Replace the old text. A note that something else applies now leaves both versions to be read.
3. State a rule in one line and link it. A Task stays within the [size of a description](../../../docs/agents/task-size.md).
4. A missing Task, another blocker or another order belongs to the plan of this pull request. A changed goal of a Task goes to the owner.
5. Have a fresh subagent read every new Task in full, and another one every corrected place beside its source, looking for other places that still state the old text. Correct what they find.

Done when every `real` finding is corrected or has a Task, no corrected place contradicts its source and `pnpm exec vitest run --project node tests/tooling/roadmap.test.ts` passes.

## `close`

Runs when the changed plan and the refactoring are merged.

1. One subagent reads by changes what was merged since the pinned commit.
2. Verify and correct as above. The corrections go into the pull request that closes the acceptance; only a new question goes to the owner.
3. Replace `Covered through` by the last commit read.

Done when no finding and no question is open.

## What drift is

It changes what an implementer builds, tests or asks. Quote both sides.

1. **Rule:** the Task says something else than the rule, contract or PRD it relies on.
2. **Sources:** two sources of the Task contradict each other.
3. **Built:** the Task assumes something about merged code or a resolved Task that is not so.
4. **Tasks:** two Tasks build the same, a Task needs what no earlier one supplies, or the order is wrong.
5. **Replaced:** the Task or its source still asks for what a later decision replaced.
6. **Unclear:** a requirement can be built or checked in two ways and no source settles it.

A detail that the Task leaves to the source it links is no drift. The implementer reads it there; a copy makes the Task longer and drifts next.

## Record

`.scratch/dsh-learn-roadmap-<NN>/reconciliation.md` of the acceptance Task:

- `Changes since` and `Covered through`, full commit IDs.
- One line per open Task: its readings and `ok` or the numbers of its findings.
- One line per finding: both quotes, the verdict and what became of it.
