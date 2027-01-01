# Texts for the larger-Task route

[WORKFLOW.md](../../WORKFLOW.md#route-larger-task) adds each text verbatim after the skill command of its step; `<id>`, `<k>` and paths are filled in. Every step that may start subagents also gets the text of [Roles](#roles).

## Roles

Dot fills in both routes from `models`, `fallback_models` and `reasoning` of [WORKFLOW.md](../../WORKFLOW.md#sessions-and-models) and leaves out roles that the step does not need:

> Start subagents with all three fields on every launch. For each applicable role (implementer, researcher, reviewer, simple), the primary is `provider` …, `model` …, `reasoning_effort` …; the fallback is `provider` …, `model` …, `reasoning_effort` …. Use `subagent` for these launches. Continue an existing subagent only for work of its own role. Follow [Sessions and models](../../WORKFLOW.md#sessions-and-models) for when to switch and return to primary; report each switch and reason for the Task record. If both routes fail, leave the affected work for the scheduled check. End your report with one line per role: provider, model, effort and number of subagents on each route used.

## `/grill-with-docs` (step 2)

> Read the Task file, the sources it names with their line ranges, the [design package](../../.scratch/design-remaining-2084/coding-agent-current/README.md) and the screens of the Task's groups in [screens.md](../../.scratch/dsh-learn-roadmap/screens.md): get their boards from Penpot as [Material](design-acceptance.md#material) says, look at every picture, and open their `DESIGN.md` components. List the parts of the boards that a later Task builds, with its number, and the parts for which the SDK has no component. Read other parts of the PRD, the technical design, `GLOSSARY.md`, `docs/INTEGRATIONS.md` and the ADRs only where these point. Find every fact yourself, citing path and line or a command's output; ask only decisions, all independent ones in one request. A missing design or a contradiction between a design and the PRD is a question. Record under `## Preparation` in the Task file the lists `Facts from the project`, `Decided by Dot` and `Owner answers`, and commit and push Glossary and ADR edits.

## `/to-spec` (step 3)

> Map every PRD §11 scenario and every screen group of the Task to the user stories and decisions that deliver it, citing their state names. Use only facts from the Task's preparation and its sources. Commit the spec as `docs: specify <id>` and push.

## `/to-tickets` (step 4)

> Each ticket is one behaviour or one screen state group and names: its inputs as sections and files with line ranges; the screen and state IDs it builds, with the paths of their boards and the details that make them up; the files it expects to change; at most 5 acceptance criteria. Plan each ticket for about 40 KB of document inputs, 10 code files and a change of 300 lines in 6 files ([task size](task-size.md)); split one planned well above that. Write tickets only for work built in this Task; list the rest in the map under `Not in this Task`. Plan tests as [What to test](../../AGENTS.md#what-to-test) says. Mark tickets without a blocker between them as one group. Commit and push the tickets.

## `/implement-spec` (step 5)

> The integration branch is this Task branch `task-<id>`; open no draft pull request. The seams in the spec were agreed: tests use them without asking again. Start subagents as [Roles](#roles) says. Each ticket is built on a local branch `ticket-<id>-<NN>` in a worktree under `~/workspaces/dsh-learn-worktrees/`, never pushed. Implementers use focused checks under [Required checks](../../WORKFLOW.md#required-checks) and start no stand. Every commit message is a Conventional Commit. A ticket is resolved by `Status: resolved` and a Comments entry, committed on the Task branch.
>
> Work only group `<k>`: the tickets whose blockers are all resolved on the Task branch, built in parallel by separate implementer subagents. An implementer reads only its ticket's inputs, looks at the boards of its states before writing code, keeps [what has to match](design-acceptance.md#what-has-to-match), and compares its own pairs of board and panel before it reports done. Every fact it relies on comes from a file and line or a command's output; DSH and library APIs are checked in the installed packages; without a source it stops and asks. The planned size is no stop during work: the implementer finishes its behaviour and reports only a second behaviour for a new ticket. It tests as [What to test](../../AGENTS.md#what-to-test) says and calls the skill `ticket-self-check` before it reports done. Long output goes to files under `.local/task-runs/<id>/`; subagents return at most 15 lines.
>
> Wait for your subagents inside the turn with `wait_agent`, as [AGENTS.md](../../AGENTS.md#end-of-a-turn-in-a-task-session) says, and end it only when the group is done or you need a decision.
>
> Before reporting done, an implementer merges the Task branch into its branch and checks the handoff with focused evidence. This Session merges the ticket branches itself, instead of the merger subagent of the skill; a subagent resolves only a conflict.
>
> After the first group that changes how the plugin is mounted (`cordis.patch.yml`, the dependencies of the plugin package or its Host entry), and after every later group that changes it again, a subagent starts the [disposable stand](task-runs.md#disposable-stand) once, before the review. Every entry must activate; a failure is corrected in this group.
>
> After the last ticket of the group is merged into the Task branch, push it and run code-review by name in fresh subagents, with the fixed point at the Task branch commit before the group's first merge and the spec with the group's tickets as the specification. The reviewers start from the rule table in each ticket: they check its rows against the sources and the diff and look for rules without a row. They use matching focused evidence or check the affected behaviour where there is a gap. They ask for no test that [What to test](../../AGENTS.md#what-to-test) leaves out. Reviewers check new code against [Architecture](../ARCHITECTURE.md). The reviewers name the severity of each finding: critical, major or minor. Fix them in one fresh implementer subagent, in the ticket each belongs to; a judgement-call smell may remain with a reason. The same reviewers then check only their findings and the changed lines, once, using targeted checks for affected behaviour; no new full review. Only an open critical or major finding needs another correction.
>
> The Task coordinator starts the group aggregate under [Required checks](../../WORKFLOW.md#required-checks) in the background together with that review, even if the tickets fast-forwarded; its failures join the corrections. Record the review result in the tickets and commit the reviewed result with any corrections. After corrections the aggregate runs once more; without corrections the first pass counts. Push and confirm the group after the check passes. When no ticket remains, run the final review of the whole Task with the fixed point `origin/main` instead of stopping. Its Standards reviewer also answers groups A to C of the [checklist](refactoring-checklist.md) for the changed files.
