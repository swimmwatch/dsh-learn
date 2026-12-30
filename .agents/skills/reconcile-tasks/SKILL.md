---
name: reconcile-tasks
description: "Bring every open Task in line with what a milestone built, decided and corrected: read, correct or close."
disable-model-invocation: true
---

# Reconcile the open Tasks

What a milestone built, decided and corrected makes the descriptions of later Tasks **drift**: they still ask for what no longer holds. This skill finds the drift and removes it before the next milestone opens.

The acceptance Task and one step are given with the command: `read`, `correct` or `close`. Do that step only.

**Open Tasks** are the Tasks of the [map](../../../.scratch/dsh-learn-roadmap/map.md#order-of-work) whose file `issues/<NN>-*.md` does not say `**Status:** resolved` on `origin/main`, except the acceptance and the refactoring that are closing the milestone. Tickets are not Tasks.

## The workflow

One `workflow` run carries out a step in phases. It divides the Tasks into groups and takes each group through its phases on its own, four groups at once, because the refactoring runs beside you:

- `read` and `close`: **Read** by changes up to 6 Tasks, and those named in `full` from start to end; **Verify** with a fresh subagent, which writes the file of the group.
- `correct`: **Correct** up to 3 Tasks; **Read** the corrections, and new Tasks in full; **Verify**.

Call the tool `workflow` with `run_in_background: true` and the unchanged text of [reconcile.workflow.js](reconcile.workflow.js) as `script`, then wait with `wait_agent`: so Dot still reaches you. `args`:

| Field | Content |
| --- | --- |
| `run` | `read`, `remarks`, `correct`, `correct-2` or `close`; the files of the groups start with it |
| `repo` | Absolute path of this worktree |
| `from`, `to` | Full commit IDs: the changes lie between them |
| `tasks` | Task numbers as two digits |
| `full` | Those of `tasks` that are also read in full |
| `remarks` | The owner's words, only in the run `remarks` |
| `record` | Absolute path of the [record](#record) folder |
| `routes` | `provider` and `model` of the role `reviewer`, primary and fallback, from [WORKFLOW.md](../../../WORKFLOW.md) |

A workflow cannot set the reasoning effort. The model runs with its default; record it as `default`. The result comes back when the whole run is over: about 20 minutes for a group with a Task in `full`, 10 for a group of `correct`.

It returns each group with its file, its `real` findings, and what is `open`, `unchecked`, `unjudged` or `unread`, and the `failed` jobs. An unchecked Task is not in order, even without a finding. A finished group stays in its file. After a failure or a restart of DSH start the run again only with the Tasks that are missing. The fallback route takes over when a job fails; when DSH refuses the primary one, the whole run ends with an error: start it again with the fallback alone.

## `read`

Runs while the owner tries the product. It changes nothing except the record.

1. Merge `origin/main` into the Task branch, so that this worktree shows what is read, and write the merged commit of `origin/main` as `Covered through`. The changes start at `Covered through` in the record of the previous acceptance; in Task 65 at `d344cc80`, the state from which the Tasks were written.
2. Start the run `read` with every open Task in `tasks` and the Tasks of the next milestone in `full`. So each Task is read by changes after every milestone, and in full once, right before it can be built. After milestone 6 only Tasks 92 and 93 are open; `full` is 92.
3. Commit the record.

Done when every open Task has its line in the record and nothing that matters is unread. Report the findings and the questions that [Decisions](../../../WORKFLOW.md#decisions) leaves to the owner; Dot adds them to the list of his remarks.

When the owner says that his remarks are complete, Dot sends `read` again with them. Start the run `remarks` with every open Task and report what it adds, so that he answers one list once.

## `correct`

Runs after the owner confirmed the list, in the pull request that [changes the plan](../../../docs/agents/acceptance.md#steps).

1. Correct the sources yourself, write each answer and each corrected source into `decisions.md`, and commit. A missing Task, another blocker or another order belongs to the plan of this pull request.
2. Start the run `correct` with the Tasks that have `real` findings and the new Tasks; the new ones also in `full`.
3. Read the diff and commit. Correct the sources under `open` and those of the new findings, and start the run `correct-2` with only the Tasks that still have findings. It can name Tasks of other groups.
4. Correct yourself what the second run still finds. Only a `high` finding calls for a third.

Done when every finding is corrected or has a Task and `pnpm exec vitest run --project node tests/tooling/roadmap.test.ts` passes.

## `close`

Runs when the changed plan and the refactoring are merged.

1. Start the run `close` with every open Task, from `Covered through` to the current `origin/main`.
2. Correct as above. The corrections go into the pull request that closes the acceptance; only a new question goes to the owner.
3. Replace `Covered through` by the last commit read.

Done when no finding and no question is open.

## Correcting

- The source comes first, then every Task that relies on it. A newer decision of the owner wins over older text; after it comes the [order of the sources](../../../docs/business-logic/README.md).
- Replace the old text. A note that something else applies now leaves both versions to be read.
- State a rule in one line and link it. A Task stays within the [size of a description](../../../docs/agents/task-size.md).
- A changed goal of a Task goes to the owner.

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

The folder `.scratch/dsh-learn-roadmap-<NN>/reconciliation/` of the acceptance Task:

- `README.md`, yours: `Changes since` and `Covered through` as full commit IDs, and one line per open Task with its readings and `ok` or the IDs of its findings.
- `decisions.md`, yours: the answers of the owner and of Dot, and every corrected source with file and line.
- One file per group and run, written by the workflow.
