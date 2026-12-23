---
status: draft
tracker: docs/agents/issue-tracker.md
approvals:
  specification: automatic
  merge: automatic
  deployment: owner
max_active_tasks: 1
models:
  ordinary: dt-gateway/gpt-6.2-sol
  complex: dt-gateway/gpt-6.3-astra
paid_checks: owner
prohibited:
  - "Do not touch the owner's running DSH (dsh-worker.service, port 3080, ~/.dsh): no restart and no change to its profile, settings, plugins, skills or Sessions. Installing DSH Learn into it is the owner's deployment."
  - "Do not touch the main copy ~/workspaces/dsh-learn beyond git fetch, adding or removing this Task's own worktree and branch, and the fast-forward the route names. Read its screenshots and fonts by absolute path only."
  - "Operate the lasting stand only through pnpm run stand:lasting update, start, stop and status. Never reset, delete or edit its data."
  - "Never read, copy or print credential files or login URLs of any stand. A person types model keys in the stand's own settings."
  - "Do not touch other worktrees or branches; work only in this Task's worktree, its ticket worktrees and their branches."
  - "Do not push to main directly, force-push or rewrite published history."
  - "No sudo or system changes, no Git hooks, release automation or publishing."
  - "Keep secrets, tokens, keys, Host or Session references and Dot conversation addresses out of commits, pull requests, the tracker and reports."
  - "Do not change GitHub settings, other pull requests or issues."
---

# DSH Learn Project workflow

Draft for the owner's approval. Settings follow the DotBridge skill `conduct-task-run`; a model is written as `<modelProvider>/<model>`. The goal of the project is a working plugin with which the owner creates courses and learns, practice included, as the [product requirements](.scratch/dsh-learn/prd.md) and the [technical design](.scratch/dsh-learn/technical-design.md) describe. Project rules: [AGENTS.md](AGENTS.md), [Linting](docs/LINTING.md), [Test stand](docs/TEST-STAND.md), [README](README.md).

Every Session command runs on homelab-worker with `export PATH=/home/harness/.local/bin:/opt/dsh-worker/current/app/node_modules/.bin:$PATH` first.

## Tasks and the tracker

- The tracker is local Markdown ([issue tracker](docs/agents/issue-tracker.md), [triage labels](docs/agents/triage-labels.md)). A Task is one file `.scratch/<feature>/issues/<NN>-<slug>.md`, identifier `<feature>-<NN>`. Dot lists `.scratch` with `browse_workspace` and reads exact paths with `read_file_lines`.
- A Task is ready when its `Status:` is `ready-for-agent` and every Task in `Blocked by:` is `resolved`. With no Task named, Dot takes the next ready Task of the order below, or asks.
- **Large Tasks** are the files of `.scratch/dsh-learn-roadmap/issues/`, in this working order set by the coordinator: 01 reading a course with saved progress; 02 course creation by the agent; 03 exercises, scores and attempts; 04 practice with code execution; 05 books and large materials; 06 export, import, quoting and the rest of the product requirements. A large Task's spec and tickets go to `.scratch/<slug>/` of its own slug.
- **Small Tasks** are other ready Tasks that name their acceptance criteria and test seams. Any other Task goes to the owner.

### One source of truth

- While `task-<feature>-<NN>` exists on `origin`, the Task file on that branch is authoritative; otherwise the copy on `origin/main` is. Tracker files change only by commits on the Task branch, pushed at once; the merge carries them to `main`.
- The claim is the first push of the Task branch; Git refuses a second one. Active Task runs are the `task-*` branches on `origin` whose Task file says `Status: claimed`.
- Entries go under `## Comments` as `- <UTC date> — <entry>`: Session titles, branches, decisions with reasons, checks, the pull request.

## Sessions and models

Every model goes through the `dt-gateway` provider. Dot creates each Session with its model; the Session starts subagents with `provider: dt-gateway` and the model named here.

| Work | Who | Model |
| --- | --- | --- |
| Claim, `/grill-with-docs`, `/to-spec`, `/to-tickets` | Session `<id> spec` | `gpt-6.3-astra` |
| `/implement-spec` or `/implement`, implementer, merger and review subagents, fixes, `/pr`, merge, lasting stand | Session `<id> build` | `gpt-6.2-sol` |
| Exploration for tickets, the product check, test runs and audits | Session `<id> check` and its subagents | `gpt-6.1-terra` |
| Browser scenarios, screenshots, simple test runs | subagents of `<id> check` | `gpt-6-luna` |

Each step is one message. A step with a skill starts with exactly that one skill command and names other skills without a slash. Dot starts a step only after the previous Turn has ended and its evidence matches the step's criterion.

## Route: large Task

1. **Claim** (Session `<id> spec`, no skill):
   1. `git fetch origin`; stop if `WORKFLOW.md` or the Task file differs: `git show origin/main:<path> | cmp - <path>`.
   2. Stop if the Task is not ready, if `git ls-remote --exit-code --heads origin task-<id>` finds the branch (exit 0), or if `max_active_tasks` Task runs are active.
   3. Enter a new worktree `task-<id>` from `origin/main` with DSH `enter_worktree`; run `pnpm install --frozen-lockfile`.
   4. Set `Status: claimed`, add the claim entry, commit `chore: claim <id>`, `git push -u origin task-<id>`. A rejected push means another run holds the claim: remove the worktree and stop.
2. **`/grill-with-docs`** with the Task file. The Session reads the PRD, the technical design, `DESIGN.md`, `GLOSSARY.md`, `docs/INTEGRATIONS.md` and its ADRs first. Dot answers a question itself only when one of these documents, this file or the Task states the answer, and quotes it. The rest reaches the owner in one message, each question with its context, the options and how they differ. Done when every question has an answer, Glossary and ADR edits are committed and pushed, and the Session reports a shared understanding.
3. **`/to-spec`**: Dot agrees the seams when they reuse the existing ones (component tests through `apply(ctx)`, tooling tests, the stand); a new seam goes to the owner. Done when `.scratch/<slug>/spec.md` maps the PRD scenarios of §11 it covers, is committed `docs: specify <slug>` and pushed. Dot sends the owner a short summary and continues; no approval is awaited.
4. **`/to-tickets`**: Dot approves the breakdown when every ticket is a vertical slice with correct blockers, names its seams and acceptance criteria, and the tickets together cover the spec. Done when the ticket files are committed and pushed.
5. **`/implement-spec`** (Session `<id> build`, entering the existing worktree `task-<id>`) with the spec path, followed by the [implementation text](#implementation-text) verbatim. Done when every ticket is `resolved` on the Task branch, the final review is clean, and `pnpm run check` passes with its actual output.
6. **Product check** (Session `<id> check`, no skill): the [product check](#product-check). Findings go back to `<id> build` as a fix step (no skill): fix, check, commit, push, report; then the check runs again. After `stuck.attempts` rounds Dot reports to the owner.
7. **`/pr`** (Session `<id> build`) for the body, then [pull request and merge](#pull-request-and-merge).
8. **Lasting stand** (Session `<id> build`, no skill): [update it](#lasting-stand-after-a-merge).
9. **Report** (Dot): unsubscribe the Events and report to the owner in Russian.

## Route: small Task

One Session `<id> build` on `gpt-6.2-sol` carries every step:

1. The claim of the large route's step 1.
2. **`/implement`** with the Task file. The message says that the Task names the agreed seams, that the review inside uses the fixed point `origin/main` and the Task file as the specification, and that commits are Conventional Commits on the Task branch. Done when commits, the required checks with actual output and a review on both axes with fixes are reported.
3. Without a complete review report, a step starting with the code-review skill command, with the same fixed point and specification. Remaining findings get a fix step (no skill) until the review is clean.
4. The product check, run by subagents on `gpt-6.1-terra` and `gpt-6-luna`, then steps 7–9 of the large route.

## Implementation text

Added verbatim to the message that starts `/implement-spec`:

> The integration branch is this Task branch `task-<id>`; open no draft pull request. The seams in the spec were agreed: tests use them without asking again. Start implementer, merger and review subagents with `provider: dt-gateway`, model `gpt-6.2-sol`, and an exploration subagent with `gpt-6.1-terra`. Ticket branches are `task-<id>-<NN>` in worktrees under `~/workspaces/dsh-learn-worktrees/`; implementers run `pnpm run check` there and start no stand. Every commit message is a Conventional Commit. A ticket is resolved by `Status: resolved` and a Comments entry, committed on the Task branch.
>
> Work the ticket graph in groups: a group is the set of tickets started from one frontier. After the last ticket of a group is merged into the Task branch, push it and run code-review by name in fresh subagents, with the fixed point at the Task branch commit before the group's first merge and the spec with the group's tickets as the specification. Fix every Standards violation and every missing, partial or wrong Spec finding in a fresh implementer subagent; a judgement-call smell may remain with a reason. Run `pnpm run check`, commit, push and record the review result in the tickets. Start the next group only from that corrected branch. The final review of the whole Task, with the fixed point `origin/main`, stays at the end.

## Required checks

From the Task worktree, after the last change: `pnpm run check`, `pnpm run check:package` when package contents change, and `git diff --check`. Evidence is the actual output. A check that ran and failed is failed, also on an environment error.

## Product check

The Session tests the running product; Dot compares the evidence with the Task and asks for specific points to be verified, without testing itself.

1. **Fresh stand** in the Task worktree: `pnpm run stand stop`, `pnpm run stand reset --discard-credentials`, `pnpm run stand start`. Expected: `stand ready … HTTP 401`.
2. **Panel and accessibility:** `pnpm run stand:browser /home/harness/.cloakbrowser/chromium-146.0.7680.177.5/chrome`. Expected: the panel text, `lightAccessibility: []`, `darkAccessibility: []`, `pageErrors: []`, exit code 0.
3. **Scenarios:** every PRD §11 scenario the spec maps, and those of Tasks already merged, carried out on the stand in its chat and panel. Report each with steps, expected and actual result and evidence under `.local/stand/evidence/`. Check focus, disabled and error states.
4. **Designs:** compare panel-region screenshots in light and dark with the saved designs, not live Penpot: `/home/harness/workspaces/dsh-learn/.scratch/design-screen-defects/gate-20261220/light-2295/` (screen IDs in each `manifest.json`), `DESIGN.md` and the other `.scratch/design-*/` records. List each difference with a screen ID.
5. **Real model**, for Tasks where the agent acts (from 02 on): a course on multithreading and multiprocessing in Python. Before the first such check Dot asks the owner for his level and goal and records them in the Task. The owner opens a tunnel to the disposable stand, as [README](README.md#lasting-stand) shows for port 43181 but with 43180 and the Task worktree's `.local/stand/run/launch-url`, and types the model key in the stand's settings; the Session never reads it. The live rules of the [test stand guide](docs/TEST-STAND.md#live-acceptance) apply: the owner names the model, request budget and deadline. Afterwards the owner removes the key before the stand is reset.
6. **Not applicable** when only tests, documents or tracker files change: record the reason in the outcome entry and the pull request.
7. Stop the stand: `pnpm run stand stop`. CI covers Linux, macOS and Windows; the stand runs on Linux only.

## Pull request and merge

1. `git fetch origin` and merge `origin/main` into the Task branch. A conflict that changes behaviour stops the run for the owner. After any change of `origin/main`: `pnpm install --frozen-lockfile`, the required checks, and product check steps 1–3 for the behaviour the merge touched.
2. Push and open the pull request with `gh pr create --base main`; its evidence is the actual check output.
3. `gh pr checks <number> --watch --fail-fast`: every job on Linux, macOS and Windows, `package` and `commits` must pass.
4. Record `Status: resolved` and an entry with the pull request, checks, product check, review results and decisions; commit `docs: resolve <id>`, push, wait for checks again.
5. Merge only when checks pass, reviews are clean and the product check passed: `git fetch origin`; if `origin/main` moved, repeat 1–5; else `gh pr merge <number> --merge --match-head-commit <sha>` and `git push origin --delete task-<id>`.
6. If the merge fails: `Status: claimed` with the reason, push, stop.
7. Leave the worktree with DSH `exit_worktree`, remove it and its ticket worktrees with `git worktree remove`, delete local branches. Fast-forward the main copy only when it is clean and on `main`: `git -C ~/workspaces/dsh-learn status --porcelain` is empty, then `git -C ~/workspaces/dsh-learn merge --ff-only origin/main`; otherwise report it.
8. Report the pull request, the merge commit from `git log -1 origin/main` and the status line from `git show origin/main:<Task file>`.

## Lasting stand after a merge

The owner's lasting stand runs as the systemd user service `dsh-learn-preview.service` ([README](README.md#lasting-stand)), so a Session can update it and it outlives `dsh-worker.service` restarts:

```sh
git fetch origin
git worktree add --detach ~/workspaces/dsh-learn-worktrees/lasting-update origin/main
cd ~/workspaces/dsh-learn-worktrees/lasting-update && pnpm install --frozen-lockfile
pnpm run stand:lasting update && pnpm run stand:lasting status
cd ~ && git -C ~/workspaces/dsh-learn worktree remove ~/workspaces/dsh-learn-worktrees/lasting-update
```

Expected: `updated to …`, `unit dsh-learn-preview.service: enabled` and a cgroup under `user@1000.service`. Exit code 1 means the previous build was restored: report it to the owner with the log path. The owner opens the stand from the laptop as README shows.

## Deployment

Installing DSH Learn into the owner's working DSH is the owner's step (`approvals.deployment: owner`). No route step deploys.
