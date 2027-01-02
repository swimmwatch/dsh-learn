---
status: approved
tracker: docs/agents/issue-tracker.md
task_id: DSL-{NN}
links:
  task: https://github.com/swimmwatch/dsh-learn/issues/{issue}
  change_request: https://github.com/swimmwatch/dsh-learn/pull/{N}
approvals:
  specification: automatic
  merge: automatic
  deployment: owner
max_active_tasks: 5
# models, fallback_models and reasoning share the same six role keys.
models:
  ordinary: dt-gateway/gpt-6.2-sol
  complex: dt-gateway/gpt-6.2-sol
  implementer: dt-gateway/gpt-6.2-sol
  researcher: dt-gateway/gpt-6.1-terra
  reviewer: dt-gateway/gpt-6.2-sol
  simple: dt-gateway/gpt-6-luna
fallback_models:
  ordinary: openai-codex/gpt-6.2-sol
  complex: openai-codex/gpt-6.2-sol
  implementer: openai-codex/gpt-6.2-sol
  researcher: openai-codex/gpt-6.1-terra
  reviewer: openai-codex/gpt-6.2-sol
  simple: openai-codex/gpt-6-luna
reasoning:
  ordinary: high
  complex: xhigh
  implementer: high
  researcher: medium
  reviewer: xhigh
  simple: low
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
  - "Never read, copy or print credential files or login URLs of any stand or of ~/.dsh. Two exceptions, both on this Task's disposable stand: pnpm run stand start --with-model copies the Gateway key record itself, and a check script reads run/launch-url itself to sign in, as pnpm run stand:browser does. The URL is never printed, copied, recorded or shown to a model; no key goes anywhere else."
  - "Do not touch other worktrees or branches; work only in this Task's worktrees and branches."
  - "Do not push to main directly, force-push or rewrite published history."
  - "No sudo or system changes, no Git hooks, release automation or publishing."
  - "Keep secrets, tokens, keys, Host or Session references and Dot conversation addresses out of commits, pull requests, the tracker and reports."
  - "Do not change GitHub settings, other pull requests or issues. Of the board only the card of this Task's own issue is moved. An acceptance Task may also create and change the issues, blockers, milestones and cards that the plan confirmed by the owner names."
---

# DSH Learn Project workflow

The owner approved this workflow on 2026-12-23, the 60-task roadmap and its board on 2026-12-24; Task 61 was added at his request on 2026-12-25. Settings follow the DotBridge skill `conduct-task-run`. `models` and `fallback_models` are written `<modelProvider>/<model>`; `reasoning` holds the effort for both routes of the same role. Model calls have no budget (`paid_checks: automatic`); `stuck` stops a run that loops. The goal is a working plugin with which the owner creates courses and learns, practice included, as the [product requirements](.scratch/dsh-learn/prd.md) and the [technical design](.scratch/dsh-learn/technical-design.md) describe. Rules: [AGENTS.md](AGENTS.md), [Linting](docs/LINTING.md), [Test stand](docs/TEST-STAND.md), as items to check in the [refactoring checklist](docs/agents/refactoring-checklist.md); commands of every step: [Task run commands](docs/agents/task-runs.md).

## Tasks and the tracker

- Local Markdown ([issue tracker](docs/agents/issue-tracker.md), [triage labels](docs/agents/triage-labels.md)). A Task is `.scratch/<feature>/issues/<NN>-<slug>.md`, identifier `<feature>-<NN>`. Dot lists `.scratch` with `browse_workspace` and reads exact paths with `read_file_lines`.
- **Roadmap Tasks** are the larger Tasks of `.scratch/dsh-learn-roadmap/issues/` ([map](.scratch/dsh-learn-roadmap/map.md)), grouped in stages 0–7: design decisions, reading with progress, course creation, exercises and scores, code execution, books, export and import, and final documentation. A larger Task normally takes 3–6 tickets and one pull request. Each has a GitHub issue, named in its header, and a card on the [board](docs/agents/issue-tracker.md#board-of-the-roadmap). Each is raw, `Status: needs-triage` on `origin/main`; it is ready when every Task in `Blocked by:` is `resolved`, its `Starts when:` holds and no `task-<id>` branch exists. Its spec and tickets go to `.scratch/<feature>-<NN>/`.
- **Small Tasks** are other Tasks with `Status: ready-for-agent`, resolved blockers, acceptance criteria and test seams. Any other Task, a raw one outside the roadmap included, goes to the owner.
- With no Task named, Dot takes the first ready card in the column `Очередь`: a Session without a skill reads the [queue](docs/agents/task-runs.md#board) and reports it. The owner orders the cards; Dot never does. If GitHub does not answer, Dot starts nothing new and says so. Up to five independent Tasks may run side by side (`max_active_tasks`, owner, 2026-12-27). Inside one Task the tickets of a group run in parallel.

### One source of truth

- While `task-<id>` exists on `origin`, the Task file on that branch is authoritative; otherwise the copy on `origin/main` is. Tracker files change only by commits on the Task branch, pushed at once; the merge carries them to `main`.
- The claim is the first push of the Task branch. Active Task runs are the `task-*` branches on `origin` whose Task is neither `resolved` on `origin/main` nor `needs-triage` on its branch ([listing](docs/agents/task-runs.md#active-task-runs)). A branch counts from its claim to its deletion after the merge, also while paused or waiting for the owner.
- The board shows this state, it does not replace it: during a run the Task file wins. The Session that records a change moves the card in the same step ([commands](docs/agents/task-runs.md#board)). A move that fails is reported and repeated with the next record; it never stops the run.
- Entries go under `## Comments` as `- <UTC date> — <entry>`: Session titles, branches, decisions with reasons, checks, the pull request.
- **Pause and waiting** keep `Status: claimed`, the branch, the worktree and the place under `max_active_tasks`; the entry says `Paused by the owner`, `Waiting for the owner: <question>`, `Reminder sent` or `Resumed`. **Cancel** commits and pushes the completed work, sets `Status: needs-triage` on the Task branch with the completed steps, and frees the place; branch and worktree stay until the owner decides. `needs-triage` on a Task branch always means cancelled, and the existing branch keeps that Task from being claimed again.

## Sessions and models

Task Session steps and new subagent calls start with `models` (DT Gateway). If the selected route is actually missing, rejected by the provider for a technical reason, out of capacity or at a usage limit after its normal retries, immediately use `fallback_models` (OpenAI Codex) for the same role. If Gateway itself is unavailable, use the fallback without waiting for retries. Do not use fallback to bypass a safety or approval decision. Keep the model ID and reasoning effort unchanged. Dot switches the same Task Session while idle and resumes from the last confirmed result without replaying completed actions. Start the next step on the primary again; a fallback does not change any profile or another run's route. Record each switch and its reason in the Task record, including the return to primary and any failure of both routes.

A targeted follow-up continues the existing subagent where required by [Review](#review); a new fallback reviewer does not replace a required recheck by the same reviewer. If that recheck cannot run, it stays pending for the normal scheduled check.

Model and reasoning effort of every kind of work stand in the settings block and only there. Neither is left to a default of the Host or of a model.

| Key | Work | Who sets it |
| --- | --- | --- |
| `ordinary` | Steps of the Session `<id>` without a mark, from the claim to the lasting stand | Dot, when it selects the model of the Session |
| `complex` | Steps of the same Session marked **complex** | Dot, before the step, while the Session is idle |
| `implementer` | Subagents that write or correct code | The Session, in every `subagent` call |
| `researcher` | Subagents for exploration, product check, test runs and audits | The Session |
| `reviewer` | Subagents that review | The Session |
| `simple` | Subagents for browser scenarios, screenshots and simple test runs | The Session |

Dot explicitly selects provider, model and reasoning effort for every Task Session step. Every `subagent` launch, including a fallback, passes `provider`, `model` and `reasoning_effort` together: with a model and no effort the inherited one is lost ([text](docs/agents/larger-task-texts.md#roles)). The Task file records per kind of work the effort that Dot read back (`confirmed`), did not find (`not reported`) or that the Session requested for subagents (`requested`).

Each step is one message. A step with a skill starts with exactly that skill command and names other skills without a slash. One Task has one Session, named `<id>`, for all its steps and ticket groups (owner, 2026-12-25); DSH compacts a long history itself. Dot opens another one, `<id> 2`, only when the Session cannot go on: it is lost, or stuck as `stuck` defines ([context rules](docs/agents/task-size.md#context-of-coordinating-sessions)).

**Turns and prompts.** A Task Session waits for its subagents inside its turn and ends it only when the step is finished or it needs Dot ([rule](AGENTS.md#end-of-a-turn-in-a-task-session)). Every prompt of a step with subagents says so. A prompt sent with `mode: "queue"` is read only after the turn; what a running Session must take in at once, such as a word of the owner or a correction, goes with `mode: "steer"`. When a turn ended although subagents still work and nothing is asked, Dot reads the status once and does nothing else.

## Decisions

Approved by the owner on 2026-12-24:

- Dot itself accepts a rule with the status `предложение` and an [open question](docs/business-logic/owner-questions.md) that has a recommendation. It records each under `Decided by Dot` with the reason and lists them in the report. The status in the documents stays, so the owner can still decide otherwise.
- This section wins over a mark in a Task file, such as "the owner decides" or an open question with a recommendation: Dot decides it.
- Dot waits for the owner only when a decision may lose or disclose data, touches security, costs money beyond model calls or is hard to undo (owner, 2026-12-26).
- A decision that visibly changes the product or departs from something he approved does not wait when it has a recommendation and can be undone. Dot sends the owner the question with its options, takes the recommended one, records it as `Decided by Dot, open to the owner` and goes on. His later answer wins; before the merge it is applied in this Task. Without a recommendation Dot waits.
- [What to test](AGENTS.md#what-to-test) wins over a criterion, a spec or a ticket that asks to prove how a tool itself behaves. Dot replaces that point with the test of our call, or with evidence already recorded, and notes it under `Decided by Dot`. Rules of the product stay in force.
- An acceptance is never decided by Dot, whatever it recommends: only the owner accepts ([Milestones and acceptance](#milestones-and-acceptance)).
- A finding or a wish that adds a confirmation, a limit or a check which neither the Task nor its rules ask for is not added.

## Stuck runs

Decided by the owner on 2026-12-25. For technical causes this replaces waiting for the owner after `stuck`.

1. A technical failure (check script, stand, browser, environment, CI, unknown cause) never waits for the owner. After `stuck.attempts` failures at the same goal, also with different errors, Dot changes the method instead of repeating it: a subagent without the history finds the cause from the full error text, or a simpler established tool replaces the failing one. Dot records it under `Decided by Dot` and tells the owner in one message. A defect of a project tool, such as the stand or a check script, is repaired with a regression test in the Task that meets it first; Dot names that Task to the others and forbids no such repair.
2. A Task moves to `Ждёт владельца` only for a decision that [Decisions](#decisions) leaves to the owner. Its criteria are never weakened to get past a failure.
3. If no other card is ready, Dot does not stop: it goes on with every part of the waiting Task that the answer does not touch. It stops only when nothing is left to do without the owner, and says so in one message. An acceptance is the exception: there Dot stops at once.
4. For a model-route failure, use the same-role fallback in [Sessions and models](#sessions-and-models), not a different model or a lower effort. If neither route can run the call, the normal scheduled check resumes the affected work starting on primary; do not loop or wait for the owner on this technical failure.

## Milestones and acceptance

The [map](.scratch/dsh-learn-roadmap/map.md#order-of-work) starts with six product milestones (owner, 2026-12-26). Each ends with an acceptance Task, 64–69, in which the owner tries the product and gives his remarks. [Acceptance](docs/agents/acceptance.md) holds the steps, the stand and the form of the message. The following rules apply to those six product milestones.

- **When:** the acceptance Task is ready as soon as every Task of its milestone is `resolved`. It is taken at once, together with the [refactoring Task](#route-refactoring-task) of the milestone and nothing else; the Tasks of the next milestone are blocked by it.
- **During the acceptance Dot carries out one work only, the refactoring** with its parallel Tasks (owner, 2026-12-26). The Session of the acceptance also [reads the open Tasks](#reconciling-the-open-tasks) and changes none. There is no other Task, no correction and no change of the plan, small Tasks included. It answers the owner, keeps his stand on the build he was invited to and writes his remarks down.
- **What the owner gets:** one message in Russian that says briefly what works now, where to go, what to look at and which steps to try, with the expected result of each.
- **After his remarks** Dot sorts them into additions to later Tasks, new Tasks and points without a change. The owner confirms the list. Corrections are not made in the acceptance: they are added to later Tasks or become new ones, first in the next milestone (owner, 2026-12-27). Dot brings every open Task and its sources in line with the list and with what the milestone built and decided, by [`/reconcile-tasks`](#reconciling-the-open-tasks).
- **End:** the next milestone opens when the owner wrote «принято» or confirmed the list of his remarks, the changed plan and the refactoring are merged and the script passed again on that build. Silence is no acceptance.

**Final documentation milestone** (owner, 2026-12-29): Task 92 starts only after Tasks 69 and 76 are resolved and its `Starts when` condition for the final product build holds. Record and check that condition under the [documentation acceptance route](docs/agents/acceptance.md#final-documentation-acceptance), without adding product corrections to milestone 7. Task 92 verifies a local site for that build, without a new product check or lasting-stand update. Task 93 waits for 92 and runs alone, without another refactoring Task. Publication is a separate decision after explicit owner acceptance.

### Reconciling the open Tasks

What is built, decided and corrected changes what later Tasks rely on, so their descriptions follow it (owner, 2026-12-29).

- **During a milestone** a pull request that changes a business rule, a contract, the PRD or the technical design, that records an owner's decision or renames code that a Task names, also corrects the unclaimed Tasks of the same milestone that rely on the old text. A Task that already runs gets the change from Dot and corrects its own file on its branch. Later milestones wait for the next point: none of their Tasks can start before.
- **At the end of a milestone** the Session of the acceptance Task brings every open Task in line with [`/reconcile-tasks`](.agents/skills/reconcile-tasks/SKILL.md): `read` beside the refactoring, `correct` after the owner confirmed his list, `close` after both are merged. Each step runs as one DSH `workflow` in phases, at the default reasoning effort of the model, because a workflow cannot set another. [Acceptance](docs/agents/acceptance.md#steps) says when Dot sends each, with the text of [Roles](docs/agents/larger-task-texts.md#roles).

## Size, evidence and designs

- A ticket is one behaviour or one screen state group, with its inputs as sections and files with line ranges, its screen and state IDs, its expected changed files and at most 5 criteria, planned for 40 KB of inputs and a change of 300 lines ([task size](docs/agents/task-size.md)). The numbers serve the split before work. During work the implementer finishes the behaviour; only a second behaviour becomes a new ticket.
- A fact comes with its file and line or command output; DSH and library APIs are checked in the installed version; without a source it is a question. A fresh reviewer checks each report against the ticket's sources.
- Designs are inputs: the [design package](.scratch/design-remaining-2084/coding-agent-current/README.md) and the Task's [screen groups](.scratch/dsh-learn-roadmap/screens.md). The panel keeps the substance and details of a board with the means of DSH; [design acceptance](docs/agents/design-acceptance.md) says what has to match and how Sessions read Penpot. Implementers look at a state's board before writing code. A missing design or a contradiction with the PRD goes to the owner.

## Route: larger Task

After every step of this route and after every ticket group of step 5, Dot sends the owner one short message in Russian: the linked `task_id`, tickets done and all as `5/22`, what is done, which step follows. It continues without waiting for an answer and skips steps that do not apply (owner, 2026-12-24).

At every scheduled check Dot sends the owner one message in Russian for all active Task runs together, a line for each, also when nothing changed: the linked `task_id`, its step, tickets as `5/22` and what remains (owner, 2026-12-26). It names a standstill as one and gives a time only when it follows from finished work. The line is left out when Dot reported progress less than `check_interval_minutes` ago, and during an acceptance.

1. **Claim** (no skill), with [these commands](docs/agents/task-runs.md#claim): fetch; stop if `WORKFLOW.md` or the Task file differs from `origin/main`, if the Task is not ready, if `task-<id>` exists on `origin` or if `max_active_tasks` runs are active. Enter a new worktree `task-<id>` from `origin/main` with DSH `enter_worktree`, `pnpm install --frozen-lockfile`, set `Status: claimed` with the claim entry, commit `chore: claim <id>` and push with `--porcelain`, then move the card to `В работе`. Done when the push shows `[new branch]` and the recount stays within `max_active_tasks`; otherwise withdraw and stop.
2. **`/grill-with-docs`**, complex, with the Task file, followed verbatim by its [text](docs/agents/larger-task-texts.md#grill-with-docs-step-2): the Task's sources, the design package and its screens first. Dot answers what that evidence, this file or the Task states, quoting it, and accepts what carries a recommendation as [Decisions](#decisions) allows; the rest goes to the owner in one message, each question with its context, the options, how they differ and a recommendation. Done when every question has an answer, the Task file lists under `## Preparation` the `Facts from the project` (path and line), `Decided by Dot` (reason) and `Owner answers` (UTC date), Glossary and ADR edits are committed and pushed, and the Session reports a shared understanding.
3. **`/to-spec`**, complex, with its [text](docs/agents/larger-task-texts.md#to-spec-step-3): Dot agrees seams that reuse the existing ones (component tests through `apply(ctx)`, tooling tests, the stand); a new seam goes to the owner. Done when `.scratch/<feature>-<NN>/spec.md` maps its PRD §11 scenarios and screen groups and is committed `docs: specify <id>` and pushed. With `approvals.specification: automatic` Dot sends the owner a short summary and continues; an owner's refusal is recorded with his reason and the run waits for him.
4. **`/to-tickets`**, complex, with its [text](docs/agents/larger-task-texts.md#to-tickets-step-4): Dot approves vertical slices with correct blockers, seams, screen and state IDs, and the size limits, that together cover the spec. Done when the tickets are committed and pushed.
5. **`/implement-spec`**, once per ticket group, in the worktree `task-<id>`, with the spec path followed verbatim by the [implementation text](docs/agents/larger-task-texts.md#implement-spec-step-5). Done for a group when its tickets are `resolved`, its review fixes are pushed and the corrected group passes [Required checks](#required-checks); done for the step when no ticket remains and the final review is clean.
6. **Product check** (no skill), through subagents: the [product check](#product-check). Findings become a fix step (no skill: fix, check, commit, push, report), then the check runs again. After `stuck.attempts` rounds: [Stuck runs](#stuck-runs).
7. **`/pr`**, then [pull request and merge](#pull-request-and-merge).
8. **Lasting stand** (no skill): [update it](docs/agents/task-runs.md#lasting-stand) when applicable and not deferred by the owner. Exit code 1 means the previous build was restored: report it to the owner with the log path.
9. **Final cleanup and report** (Dot and the Session): after a verified merge or a confirmed final result with no merge required, preserve evidence and run [final cleanup](docs/agents/task-runs.md#final-cleanup-and-receipt). This also applies to the routes below and to completed standalone work. Dot unsubscribes the run's Events and reports in Russian with the cleanup receipt. A residual is reported, not called clean.

**Document Tasks** (stage 0, Tasks 44 and 61) keep steps 1, 2, 7 and 9: after the claim and `/grill-with-docs`, the Session edits the technical design or writes the review (no skill) and commits it; then it runs the code-review skill command, whose reviewers are fresh subagents, with the fixed point `origin/main` and the Task file as the specification, and fixes as [Review](#review) says. The product check does not apply; the lasting stand is not updated.

**Acceptance Tasks** (64–69) follow [Acceptance](docs/agents/acceptance.md#steps) instead of this route.

## Route: refactoring Task

Tasks 71–76, one after each product milestone, beside its acceptance (owner, 2026-12-26). The whole project is checked against the [refactoring checklist](docs/agents/refactoring-checklist.md), item by item, and simplified without a change of behaviour. The [steps](docs/agents/refactoring.md#steps) replace steps 2 to 4 of the larger route with a survey and Choose, keep `/to-spec`, `/to-tickets` and `/implement-spec`, and add a second pass by other subagents before the product check. Sessions, models, checks, review and merge are those of the larger route, except for the [refactoring finding and completion gate](docs/agents/refactoring.md#what-a-finding-is), which overrides the general review severity gate for these Tasks only.

From Task 72 on it has [two stages](docs/agents/refactoring.md#steps) (owner, 2026-12-27): the Task surveys, chooses and divides; then up to three refactoring Tasks correct different files at the same time, each with its own Session, review and pull request. When they are merged, the first Task checks the whole and closes.

## Route: small Task

The Session carries every step: the claim of step 1; **`/implement`** with the Task file, saying that the Task names the agreed seams, that its review uses the fixed point `origin/main` and the Task file as the specification, and that commits are Conventional Commits on the Task branch; without a complete review report, a step starting with the code-review skill command, then fix steps as [Review](#review) says; the product check through subagents of the roles `researcher` and `simple`; then steps 7–9. Use [Required checks](#required-checks) for implementation, review and the final candidate.

## Required checks

- **Resource lifecycle.** Follow [Resource use and cleanup](docs/agents/task-runs.md#resource-use-and-cleanup) before provisioning and after each check. It applies to Task runs and separately authorized standalone work without changing their approval gates.
- **Ticket, review and correction.** Follow [What to test](AGENTS.md#what-to-test). For each changed behavior, name the owned file that would change on failure, the smallest existing test file that observes it, and why that test is sufficient. Add the relevant consumer test when a changed projection, wire value or shared contract is not proved at the narrower seam. Keep independent expected results and distinct regression, failure, boundary and safety witnesses, including the ordinary real adapter path and any lifecycle a substitute cannot prove. Exclude vendor-only, duplicate and self-fulfilling cases; use no test-count quota. Record the rule-to-test table and actual focused evidence. Reviewers use matching evidence or run focused checks for gaps and corrections; handoffs and finding rechecks do not trigger the aggregate. Use the same focused rule for small-Task implementation and review.
- **Corrected integration.** The Task coordinator integrates the group, then has it reviewed once and, together with the review, starts one [full local check](docs/agents/task-runs.md#full-local-check) of it in the background. Failures of the check join the corrections of that review; the same reviewers recheck their findings and affected lines as [Review](#review) requires. After corrections the check runs once more on the complete candidate; without corrections the first pass counts. The coordinator confirms the group only after a pass. A ticket pass or fast-forward does not replace it. Keep the final whole-Task review. For [parallel refactoring without waves](docs/agents/refactoring.md#parallel-tasks), apply this to the whole-Task integration with its single review and targeted recheck, not to per-ticket groups; keep the milestone second pass and refactoring finding gate.
- **Final candidate.** Follow [Pull request and merge](#pull-request-and-merge) on the resolved, pushed head with fresh `origin/main` merged. Keep the package check when package contents change, the CI archive job, and the commit and current PR-policy checks. Run any required local aggregate through [Full local check](docs/agents/task-runs.md#full-local-check). Run `git diff --check` before committing. Before every push, lint the full message of each commit in `git rev-list --no-merges origin/main..HEAD` via `git log -1 --format=%B <sha> | pnpm run lint:commit`, as the `commits` job does, including the 100-character body and footer limit.
- **Receipts and reuse.** In the existing ticket or Task record, name the obligation and seam, exact command and scope, checked head and applicable base, relevant inputs, actual exit, and retained sanitized stdout and stderr. Keep long output and the exact final pushed-head receipts under the ignored `.local/task-runs/<id>/`; reference final receipts as [Pull request and merge](#pull-request-and-merge) directs. Keep the first failure separate from any rerun. A check that ran and failed is failed, including an environment error; a check that could not start is blocked. Mark unrun stages as not run and evidence invalidated by new inputs as superseded without changing its original result. Rerun a failed required gate after a correction or documented technical reason. Repeating the same gate on unchanged inputs requires a documented reason. Reuse a pass only where the route explicitly permits it and the exact head, applicable base, command, scope and relevant inputs match; link the earlier receipt. A change to those inputs requires the affected check, even after a group pass. A change only to PR metadata requires the affected metadata check, not an otherwise identical aggregate where reuse is allowed. Focused, failed, unrun or superseded evidence cannot pass an aggregate gate. See the [examples](docs/agents/task-runs.md#verification-examples).

## What Dot reads

Dot approves a spec or a ticket plan only after it has read the file itself. If the file does not open, Dot takes the exact path in the worktree from the Session and reads it again; a summary by the Session does not replace it (owner, 2026-12-25).

## Review

Approved by the owner on 2026-12-24, for every route. "Clean" in this file means this section.

1. One full review. It starts from the rule table that `ticket-self-check` left in each ticket and names the severity of each finding: critical, major or minor.
2. One check of the corrections by the same reviewers: their findings and the changed lines, no new full review. Select checks as [Required checks](#required-checks) says.
3. Only an open critical or major finding stops the merge. If the check finds one, it is corrected and checked alone; after `stuck.attempts` rounds: [Stuck runs](#stuck-runs).
4. Minor findings are corrected without another round, or listed in the outcome entry when the Task works without them.
5. A correction belongs to the ticket whose code it changes and is recorded in its Comments; it gets no ticket of its own.

## Product check

The Session tests the running product; Dot compares the evidence with the Task and asks for specific points to be verified, without testing itself. Commands: [disposable stand](docs/agents/task-runs.md#disposable-stand); each active Task run uses its own port.

1. **Fresh stand**: stop, `reset --discard-credentials`, `start`. Expected: `stand ready … HTTP 401`.
2. **Panel and accessibility**: `stand:browser`. Expected: `lightAccessibility: []`, `darkAccessibility: []`, `pageErrors: []`, exit code 0.
3. **Scenarios**: every PRD §11 scenario the Task covers, and those of Tasks already merged, on the stand in its chat and panel; each with steps, expected and actual result and evidence under `.local/stand/evidence/`. Focus, disabled and error states included.
4. **[Design acceptance](docs/agents/design-acceptance.md)**, for Tasks with screens: a fresh reviewer compares every state the tickets name with its board in Penpot, clicks through controls, transitions and animations, and writes findings; they are corrected and checked again until no critical or major one is open.
5. **Real model**, for Tasks whose Testing asks for a real model: the stand starts with `--with-model`, which installs the Gateway plugin and copies its key; nobody types a key. This checks the plugin inside the stand, separately from the Task Session provider. The check uses `dt-gateway/gpt-6.1-terra`, with the reasoning effort chosen on the stand and written into the record, on a course on multithreading and multiprocessing in Python; Dot asks the owner his level and goal before the first such check and records them in the Task. No budget or deadline applies; `stuck` limits a loop. Afterwards preserve the required evidence, then stop, `reset --discard-credentials` and confirm no key is left on the stand.
6. **Browser checks** are ordinary Playwright tests in the repository, with assertions and the normal report. No own browser driver, protocol client or report parser is written; `agent-browser` serves only to look at a page. Until Task 45 has added Playwright, `stand:browser` stays as it is.
7. **Full error text**: the output of every check, error output included, goes to a file under `.local/task-runs/<id>/` and is never discarded, for example with `2>/dev/null`. Only keys and login URLs are removed.
8. **Not applicable** when only tests, documents or tracker files change: the reason goes into the outcome entry and the pull request.
9. **What the owner can try:** the outcome entry says in at most three lines what became visible, where, and how to check it, or that nothing did. The next acceptance is built from these lines.
10. The stand runs on Linux only; CI covers Linux, macOS and Windows.

## Pull request and merge

Dot serializes merges and their lasting-stand updates: the next merge waits until the previous merge is verified and any required lasting-stand update is finished.

A pull request that changes the package contents adds an entry under `## [Unreleased]` of `CHANGELOG.md`, or carries the label `changelog: skip` with its reason in the body; the CI job checks it. See [PR #91](https://github.com/swimmwatch/dsh-learn/pull/91).

1. `git fetch origin`, merge `origin/main` into the Task branch. A conflict resolved by keeping both sides unchanged is allowed and named in the outcome entry; one that changes behaviour stops the run for the owner. Verify the affected behaviour, including product check steps 1–3 when applicable, then push under [Required checks](#required-checks). If the Task changed a rule, a contract, the PRD or the technical design, or recorded an owner's decision, first correct the other open Tasks [of this milestone](#reconciling-the-open-tasks). Note `base`, the `origin/main` commit merged. A fix that would change what another Task merged goes to the owner.
2. `gh pr create --base main`; its evidence is the actual check output, and its body says `Closes #<issue>` for a Task with an issue. Move the card to `Проверка`; the merge closes the issue and so moves the card to `Готово`.
3. Record `Status: resolved` with the pull request, prior check evidence, product check, review results and decisions; commit `docs: resolve <id>` and push. Verify the clean worktree and exact resolved, pushed head against the freshly fetched `base`. `gh pr checks <number> --watch --fail-fast` must show Linux, macOS, Windows, `package` and `commits` passing on that candidate. Save the exact final receipts as [Required checks](#required-checks) directs. Reference them in a PR comment with the checked head and base, results and [durable receipt paths](docs/agents/task-runs.md#final-cleanup-and-receipt); leave the checked title, body, labels and Git tree unchanged.
4. Merge only when checks pass, reviews are clean and the applicable product check passed. Immediately before merging, follow the [merge commands](docs/agents/task-runs.md#merge) to recheck the base and head. If `origin/main` changed, repeat 1–4. If only PR metadata changed, stop, recheck only the affected metadata stages and repeat the freshness checks before merging. After the merge, check that `origin/main` has the tree of the Task branch and follow the post-merge check rule if it differs; then delete `task-<id>` on `origin`.
5. If the merge fails: `Status: claimed` with the reason, push, stop.
6. Fast-forward the [main copy](docs/agents/task-runs.md#main-copy) when it is clean and on `main`; otherwise report it. Keep the Task worktree until required follow-up and evidence preservation are complete. In the step 9 report include the pull request, `git log -1 origin/main` and the status line from `git show origin/main:<Task file>` when this run has a Task file.

## Deployment

Installing DSH Learn into the owner's working DSH is the owner's step (`approvals.deployment: owner`). The lasting stand is not a deployment: step 8 updates it after every merged Task that changes the plugin.
