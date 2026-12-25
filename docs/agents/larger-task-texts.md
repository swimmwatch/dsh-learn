# Texts for the larger-Task route

[WORKFLOW.md](../../WORKFLOW.md#route-larger-task) adds each text verbatim after the skill command of its step; `<id>`, `<k>` and paths are filled in.

## `/grill-with-docs` (step 2)

> Read the Task file, the sources it names with their line ranges, the [design package](../../.scratch/design-remaining-2084/coding-agent-current/README.md) and the screens of the Task's groups in [screens.md](../../.scratch/dsh-learn-roadmap/screens.md): open their snapshots and their `DESIGN.md` components. Read other parts of the PRD, the technical design, `GLOSSARY.md`, `docs/INTEGRATIONS.md` and the ADRs only where these point. Find every fact yourself, citing path and line or a command's output; ask only decisions, all independent ones in one request. A missing design or a contradiction between a design and the PRD is a question. Record under `## Preparation` in the Task file the lists `Facts from the project`, `Decided by Dot` and `Owner answers`, and commit and push Glossary and ADR edits.

## `/to-spec` (step 3)

> Map every PRD §11 scenario and every screen group of the Task to the user stories and decisions that deliver it, citing their state names. Use only facts from the Task's preparation and its sources. Commit the spec as `docs: specify <id>` and push.

## `/to-tickets` (step 4)

> Each ticket is one behaviour or one screen state group and names: its inputs as sections and files with line ranges; the screen and state IDs it builds, with their snapshot paths; the files it expects to change; at most 5 acceptance criteria. Keep each ticket within 40 KB of document inputs, 10 code files read in full and a change of 300 lines in 6 files ([task size](task-size.md)); split any that does not fit. Mark tickets without a blocker between them as one group. Commit and push the tickets.

## `/implement-spec` (step 5)

> The integration branch is this Task branch `task-<id>`; open no draft pull request. The seams in the spec were agreed: tests use them without asking again. Start implementer, merger and review subagents with `provider: openai-codex`, model `gpt-6.2-sol`, and exploration subagents on the same provider with `gpt-6.1-terra`. Each ticket is built on a local branch `ticket-<id>-<NN>` in a worktree under `~/workspaces/dsh-learn-worktrees/`, never pushed; implementers run `pnpm run check` there and start no stand. Every commit message is a Conventional Commit. A ticket is resolved by `Status: resolved` and a Comments entry, committed on the Task branch.
>
> Work only group `<k>`: the tickets whose blockers are all resolved on the Task branch, built in parallel by separate implementer subagents. An implementer reads only its ticket's inputs, looks at the snapshots of its states before writing code, and uses the tokens and components of `DESIGN.md`. Every fact it relies on comes from a file and line or a command's output; DSH and library APIs are checked in the installed packages; without a source it stops and asks. A ticket that turns out larger than its limits is stopped: commit what passes and report it for splitting. Long output goes to files under `.local/task-runs/<id>/`; subagents return at most 15 lines.
>
> After the last ticket of the group is merged into the Task branch, push it and run code-review by name in fresh subagents, with the fixed point at the Task branch commit before the group's first merge and the spec with the group's tickets as the specification. The reviewers check each implementer's report against the ticket's sources and the diff. Reviewers check new code against [Architecture](../ARCHITECTURE.md). The reviewers name the severity of each finding: critical, major or minor. Fix them in one fresh implementer subagent; a judgement-call smell may remain with a reason. The same reviewers then check only their findings and the changed lines, once; no new full review. Only an open critical or major finding needs another correction. Run `pnpm run check`, commit, push, record the review result in the tickets, and stop. When no ticket remains, run the final review of the whole Task with the fixed point `origin/main` instead of stopping.
