---
status: draft
tracker: docs/agents/issue-tracker.md
approvals:
  specification: automatic
  merge: automatic
  deployment: owner
max_active_tasks: 2
models:
  ordinary: dt-gateway/gpt-6.2-sol
  complex: dt-gateway/gpt-6.3-astra
check_interval_minutes: 30
reminder_hours: 24
stuck:
  attempts: 3
  minutes_without_progress: 60
paid_checks: automatic
prohibited:
  - "Do not touch the owner's running DSH (dsh-worker.service, port 3080, ~/.dsh): no restart and no change to its profile, settings, plugins, skills or Sessions. Installing DSH Learn into it is the owner's deployment."
  - "Do not touch the main copy ~/workspaces/dsh-learn beyond git fetch, adding or removing this Task's own worktrees and branches, and the fast-forward the route names. Read its screenshots and fonts by absolute path only."
  - "Operate the lasting stand only through pnpm run stand:lasting update, start, stop and status. Never reset, delete or edit its data."
  - "Never read, copy or print credential files or login URLs of any stand or of ~/.dsh. The one exception is pnpm run stand start --with-model on the disposable stand, which copies the Gateway key record itself; no key goes anywhere else."
  - "Do not touch other worktrees or branches; work only in this Task's worktrees and branches."
  - "Do not push to main directly, force-push or rewrite published history."
  - "No sudo or system changes, no Git hooks, release automation or publishing."
  - "Keep secrets, tokens, keys, Host or Session references and Dot conversation addresses out of commits, pull requests, the tracker and reports."
  - "Do not change GitHub settings, other pull requests or issues."
---

# DSH Learn Project workflow

Draft for the owner's approval. Settings follow the DotBridge skill `conduct-task-run`. `models.ordinary` and `models.complex` are written `<modelProvider>/<model>` for `select_session_model`. Model calls have no budget (`paid_checks: automatic`); `stuck` stops a run that loops. The goal is a working plugin with which the owner creates courses and learns, practice included, as the [product requirements](.scratch/dsh-learn/prd.md) and the [technical design](.scratch/dsh-learn/technical-design.md) describe. Rules: [AGENTS.md](AGENTS.md), [Linting](docs/LINTING.md), [Test stand](docs/TEST-STAND.md); commands of every step: [Task run commands](docs/agents/task-runs.md).

## Tasks and the tracker

- Local Markdown ([issue tracker](docs/agents/issue-tracker.md), [triage labels](docs/agents/triage-labels.md)). A Task is `.scratch/<feature>/issues/<NN>-<slug>.md`, identifier `<feature>-<NN>`. Dot lists `.scratch` with `browse_workspace` and reads exact paths with `read_file_lines`.
- **Larger Tasks** are the files of `.scratch/dsh-learn-roadmap/issues/`, in this order: 00 the technical design for DSH 0.3.0-rc.4 (a document Task); 01 reading a course with saved progress; 02 course creation by the agent; 03 exercises, scores and attempts; 04 practice with code execution; 05 books and large materials; 06 export, import, quoting and the rest. Each is raw, `Status: needs-triage` on `origin/main`, and its route specifies it; it is ready when every Task in `Blocked by:` is `resolved` and no `task-<id>` branch exists. Its spec and tickets go to `.scratch/<feature>-<NN>/`.
- **Small Tasks** are other Tasks with `Status: ready-for-agent`, resolved blockers, acceptance criteria and test seams. Any other Task, a raw one outside the roadmap included, goes to the owner.
- With no Task named, Dot takes the next ready larger Task, or asks. Two Task runs may be active: larger Tasks go in order, so the second one is usually small.

### One source of truth

- While `task-<id>` exists on `origin`, the Task file on that branch is authoritative; otherwise the copy on `origin/main` is. Tracker files change only by commits on the Task branch, pushed at once; the merge carries them to `main`.
- The claim is the first push of the Task branch. Active Task runs are the `task-*` branches on `origin` whose Task is neither `resolved` on `origin/main` nor `needs-triage` on its branch ([listing](docs/agents/task-runs.md#active-task-runs)). A branch counts from its claim to its deletion after the merge, also while paused or waiting for the owner.
- Entries go under `## Comments` as `- <UTC date> — <entry>`: Session titles, branches, decisions with reasons, checks, the pull request.
- **Pause and waiting** keep `Status: claimed`, the branch, the worktree and the place under `max_active_tasks`; the entry says `Paused by the owner`, `Waiting for the owner: <question>`, `Reminder sent` or `Resumed`. **Cancel** commits and pushes the completed work, sets `Status: needs-triage` on the Task branch with the completed steps, and frees the place; branch and worktree stay until the owner decides. `needs-triage` on a Task branch always means cancelled, and the existing branch keeps that Task from being claimed again.

## Sessions and models

All through `dt-gateway`. Dot creates each Session with its model; Sessions start subagents with `provider: dt-gateway` and the model named here.

| Work | Who | Model |
| --- | --- | --- |
| Claim, `/grill-with-docs`, `/to-spec`, `/to-tickets`, design edits | Session `<id> spec` | `gpt-6.3-astra` |
| `/implement-spec`, `/implement`, implementer, merger and review subagents, fixes, `/pr`, merge, lasting stand | Session `<id> build` | `gpt-6.2-sol` |
| Exploration, product check, test runs, audits, the real-model check | Session `<id> check` and subagents | `gpt-6.1-terra` |
| Browser scenarios, screenshots, simple test runs | subagents of `<id> check` | `gpt-6-luna` |

Each step is one message. A step with a skill starts with exactly that skill command and names other skills without a slash.

## Route: larger Task

1. **Claim** (`<id> spec`, no skill), with [these commands](docs/agents/task-runs.md#claim): fetch; stop if `WORKFLOW.md` or the Task file differs from `origin/main`, if the Task is not ready, if `task-<id>` exists on `origin` or if `max_active_tasks` runs are active. Enter a new worktree `task-<id>` from `origin/main` with DSH `enter_worktree`, `pnpm install --frozen-lockfile`, set `Status: claimed` with the claim entry, commit `chore: claim <id>` and push with `--porcelain`. Done when the push shows `[new branch]` and the recount stays within `max_active_tasks`; otherwise withdraw and stop.
2. **`/grill-with-docs`** with the Task file. The message says: read the PRD, the technical design, `DESIGN.md`, `GLOSSARY.md`, `docs/INTEGRATIONS.md` and the ADRs first; find every fact yourself, citing path and line; ask only decisions, all independent ones in one request. Dot answers what that evidence, this file or the Task states, quoting it; the rest goes to the owner in one message, each question with its context, the options, how they differ and a recommendation. Done when every question has an answer, the Task file lists under `## Preparation` the `Facts from the project` (path and line), `Decided by Dot` (reason) and `Owner answers` (UTC date), Glossary and ADR edits are committed and pushed, and the Session reports a shared understanding.
3. **`/to-spec`**: Dot agrees seams that reuse the existing ones (component tests through `apply(ctx)`, tooling tests, the stand); a new seam goes to the owner. Done when `.scratch/<feature>-<NN>/spec.md` maps its PRD §11 scenarios and is committed `docs: specify <id>` and pushed. With `approvals.specification: automatic` Dot sends the owner a short summary and continues; an owner's refusal is recorded with his reason and the run waits for him.
4. **`/to-tickets`**: Dot approves a breakdown of vertical slices with correct blockers, seams and acceptance criteria that together cover the spec. Done when the tickets are committed and pushed.
5. **`/implement-spec`** (`<id> build`, entering the worktree `task-<id>`) with the spec path, followed by the [implementation text](#implementation-text) verbatim. Done when every ticket is `resolved` on the Task branch, the final review is clean and `pnpm run check` passes.
6. **Product check** (`<id> check`, no skill): the [product check](#product-check). Findings go to `<id> build` as a fix step (no skill: fix, check, commit, push, report), then the check runs again. After `stuck.attempts` rounds Dot reports to the owner.
7. **`/pr`** (`<id> build`), then [pull request and merge](#pull-request-and-merge).
8. **Lasting stand** (`<id> build`, no skill): [update it](docs/agents/task-runs.md#lasting-stand). Exit code 1 means the previous build was restored: report it to the owner with the log path.
9. **Report** (Dot): unsubscribe the Events and report to the owner in Russian.

**Document Task 00** keeps steps 1, 2, 7 and 9: after the claim and `/grill-with-docs`, `<id> spec` edits the technical design (no skill) and commits it; then `<id> build` runs the code-review skill command with the fixed point `origin/main` and the Task file as the specification, and fixes until the review is clean. The product check does not apply; the lasting stand is not updated.

## Route: small Task

One Session `<id> build` carries every step: the claim of step 1; **`/implement`** with the Task file, saying that the Task names the agreed seams, that its review uses the fixed point `origin/main` and the Task file as the specification, and that commits are Conventional Commits on the Task branch; without a complete review report, a step starting with the code-review skill command, then fix steps until it is clean; the product check through subagents on `gpt-6.1-terra` and `gpt-6-luna`; then steps 7–9.

## Implementation text

Added verbatim to the message that starts `/implement-spec`:

> The integration branch is this Task branch `task-<id>`; open no draft pull request. The seams in the spec were agreed: tests use them without asking again. Start implementer, merger and review subagents with `provider: dt-gateway`, model `gpt-6.2-sol`, and exploration subagents with `gpt-6.1-terra`. Each ticket is built on a local branch `ticket-<id>-<NN>` in a worktree under `~/workspaces/dsh-learn-worktrees/`, never pushed; implementers run `pnpm run check` there and start no stand. Every commit message is a Conventional Commit. A ticket is resolved by `Status: resolved` and a Comments entry, committed on the Task branch.
>
> Work the ticket graph in groups: a group is the set of tickets started from one frontier. After the last ticket of a group is merged into the Task branch, push it and run code-review by name in fresh subagents, with the fixed point at the Task branch commit before the group's first merge and the spec with the group's tickets as the specification. Fix every Standards violation and every missing, partial or wrong Spec finding in a fresh implementer subagent; a judgement-call smell may remain with a reason. Run `pnpm run check`, commit, push and record the review result in the tickets. Start the next group only from that corrected branch. The final review of the whole Task, with the fixed point `origin/main`, stays at the end.

## Required checks

From the Task worktree after the last change: `pnpm run check`, `pnpm run check:package` when package contents change, `git diff --check`. Evidence is the actual output; a check that ran and failed is failed, also on an environment error.

## Product check

The Session tests the running product; Dot compares the evidence with the Task and asks for specific points to be verified, without testing itself. Commands: [disposable stand](docs/agents/task-runs.md#disposable-stand); the second active Task run adds `--port 43182`.

1. **Fresh stand**: stop, `reset --discard-credentials`, `start`. Expected: `stand ready … HTTP 401`.
2. **Panel and accessibility**: `stand:browser`. Expected: `lightAccessibility: []`, `darkAccessibility: []`, `pageErrors: []`, exit code 0.
3. **Scenarios**: every PRD §11 scenario the Task covers, and those of Tasks already merged, on the stand in its chat and panel; each with steps, expected and actual result and evidence under `.local/stand/evidence/`. Focus, disabled and error states included.
4. **Designs**: panel-region screenshots in light and dark against the saved designs, not live Penpot: `/home/harness/workspaces/dsh-learn/.scratch/design-screen-defects/gate-20261220/light-2295/` (screen IDs in each `manifest.json`), `DESIGN.md` and the other `.scratch/design-*/` records. Each difference with a screen ID.
5. **Real model**, for Tasks where the agent acts (02 on): the stand starts with `--with-model`, which installs the Gateway plugin and copies its key; nobody types a key. The check uses `gpt-6.1-terra` on a course on multithreading and multiprocessing in Python; Dot asks the owner his level and goal before the first such check and records them in the Task. No budget or deadline applies; `stuck` limits a loop. Afterwards stop, `reset --discard-credentials` and confirm no key is left on the stand.
6. **Not applicable** when only tests, documents or tracker files change: the reason goes into the outcome entry and the pull request.
7. The stand runs on Linux only; CI covers Linux, macOS and Windows.

## Pull request and merge

1. `git fetch origin`, merge `origin/main` into the Task branch. A conflict resolved by keeping both sides unchanged is allowed and named in the outcome entry; one that changes behaviour stops the run for the owner. Then the required checks, product check steps 1–3 for the behaviour the update touched, and push. Note `base`, the `origin/main` commit merged. A fix that would change what another Task merged goes to the owner.
2. `gh pr create --base main`; its evidence is the actual check output. `gh pr checks <number> --watch --fail-fast`: Linux, macOS, Windows, `package` and `commits` pass.
3. Record `Status: resolved` with the pull request, checks, product check, review results and decisions; commit `docs: resolve <id>`, push, wait for the checks.
4. Merge only when checks pass, reviews are clean and the product check passed, with the [merge commands](docs/agents/task-runs.md#merge): the merge runs only if `origin/main` is still `base`, else repeat 1–4. After it, check that `origin/main` has the tree of the Task branch; then delete `task-<id>` on `origin`.
5. If the merge fails: `Status: claimed` with the reason, push, stop.
6. Leave the worktree with DSH `exit_worktree`, remove it and the ticket worktrees, delete the local branches, and fast-forward the [main copy](docs/agents/task-runs.md#main-copy) when it is clean and on `main`; otherwise report it.
7. Report the pull request, `git log -1 origin/main` and the status line from `git show origin/main:<Task file>`.

## Deployment

Installing DSH Learn into the owner's working DSH is the owner's step (`approvals.deployment: owner`). The lasting stand is not a deployment: step 8 updates it after every merged Task that changes the plugin.
