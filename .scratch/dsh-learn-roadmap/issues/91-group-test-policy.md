# 91: Run focused ticket tests and verify each integrated group once

**Stage:** Stage 2: milestone 2 verification workflow

**Blocked by:** 64, 71, 87

**Issue:** #161

**Status:** claimed

**Route:** larger Task ([steps](../../../WORKFLOW.md#route-larger-task)); workflow documentation and focused checks of owned tooling where necessary, not a feature or milestone-wide refactoring.

**Sources:** [WORKFLOW: implementation](../../../WORKFLOW.md#route-larger-task), [required checks](../../../WORKFLOW.md#required-checks) and [merge](../../../WORKFLOW.md#pull-request-and-merge); [What to test](../../../AGENTS.md#what-to-test); [Task run commands](../../../docs/agents/task-runs.md#checks-while-ci-is-off); [implementation text](../../../docs/agents/larger-task-texts.md#implement-spec-step-5); [ticket-self-check](../../../.agents/skills/ticket-self-check/SKILL.md#L18-L19); [refactoring route](../../../docs/agents/refactoring.md#parallel-tasks); [test and check commands](../../../package.json#L20-L28), [runner projects](../../../vitest.config.ts) and their owned scripts.

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:**

**Tickets:** about 3: inventory overlapping instructions, establish one test policy, verify examples and any necessary owned tooling.

## Context

The implementation text requires a full check in ticket worktrees, again before passing a ticket to integration, potentially after group integration, and after review corrections. The self-check skill also calls the full check at step 6. Task 87 improved individual tests and memory diagnosis without deciding when ticket, group and final gates run. Running an aggregate suite in each parallel ticket defeats the purpose of parallel tickets and can compete with the integrated verification on one host.

## Goal

Implementers and reviewers verify the owned changes of a ticket with appropriate targeted tests. One coordinator verifies the corrected integrated group once and retains the required final merge gate without duplicate full runs.

## Scope

- Audit the current workflow, agent instructions, task-run commands, larger-Task implementation and review text, `ticket-self-check`, the refactoring route and the check scripts. Record every conflicting or repeated full-run instruction, then align applicable rules and examples without weakening existing approvals, coverage or checks.
- Choose the smallest sufficient concrete checks by changed owner logic, consuming dependencies and shared contracts. Name the behavior, test files and why those test seams protect it, and record the actual command, output and exit. Existing independent tests may provide evidence; a unique failure, boundary or safety case must keep a witness. Do not prescribe a count or add vendor-only or redundant tests.
- Run `pnpm run check` on the integrated group only after implementation, review and corrections, before confirming the group. Ticket implementers, reviewers and targeted finding rechecks do not run the full suite. Keep one review per group, its targeted correction rechecks, and the existing final review and approval gates. Preserve the final verification on current `main`; reuse exact applicable results only where the route permits, and rerun required checks when code, base or the checked result changes. Preserve `check:package` when package contents change and any separately required gate.
- Let the existing coordinator run full group checks one at a time rather than starting duplicate full runs on the same host. Reuse an existing documented host lock or limit if applicable; do not create a scheduler, dependency or complex harness. Targeted runs may execute in parallel within resource-aware bounds. Preserve actual failure output and distinguish a failed check from an unrun or superseded one.
- Effective only after the implementation merges. Do not interrupt ongoing turns, instruct another Task to rerun checks or change any other Task's branch, worktree or implementation.

## Business logic

None: this Task changes how repository evidence is selected and scheduled, not product rules or visible behavior.

## Data

Only existing ticket and group evidence: changed owned paths, rule or behavior, selected test files and rationale, candidate/base identity, actual output and exit status. Preserve failure logs separately. No new product records or data formats.

## Contract

No product operation or transport. Use an existing focused command such as `pnpm exec vitest run --project <project> <file>`; `pnpm test` is the aggregate coverage suite, not a focused default. For pure calculation changes, run the owned model test; when the current consuming projection or wire shape changes, add its owned boundary test. For a guarded storage change, cover the writer decision and the failed or unknown outcome that the changed path can produce. For a group, run the single agreed full command against the complete reviewed result after fixes, not against each ticket tree or an intermediate integration.

## Dependencies

- [Acceptance 64](64-accept-reading.md) and [refactoring 71](71-refactor-milestone-1.md) are the milestone boundary. [Task 87](87-test-suite-efficiency.md) supplies the merged focused-test and diagnostic commands and evidence rules that this Task must reuse. Test cost, memory profiling and suite optimization stay with 87.
- Independent of 79, 46 and 48. Milestone 2 [acceptance 65](65-accept-own-start.md) and [refactoring 72](72-refactor-milestone-2.md) wait for this Task. No other dependency changes.
- Owner decision, 2026-12-28: this Task may run in parallel within the normal limit and merge automatically after the mandatory checks without a separate approval. Dot records only the matching blocker on each of the two milestone gates; the limit, other cards and their order stay unchanged.

## Acceptance Criteria

- [ ] An inventory cites the full-check instructions and contradictions in workflow, agent rules, task-run and larger-Task texts, ticket self-check, refactoring and scripts. The edited normative sources and examples no longer tell a ticket or reviewer to run the aggregate suite by default.
- [ ] Ticket and review examples explain why the selected test files prove each affected owned behavior, including when a unit test needs a consuming boundary check. They show the focused command and actual result, reject vendor-only and duplicate checks, and retain every distinct failure, boundary and safety obligation without a mechanical quota.
- [ ] The corrected integrated group has one full check before confirmation. One group review and targeted rechecks remain; the current-base final gate and applicable package gate remain. Examples show exactly when previously recorded evidence can be reused and when changed code, base or checked content requires a new run.
- [ ] The existing coordinator's instructions prevent simultaneous full runs on the shared host without a new scheduler, allow bounded targeted parallel work and retain actual failure logs. Repeating an identical run without a documented need is not part of the route.
- [ ] Owned command and rule examples cover a ticket, a mixed-seam change, a corrected integrated group and an updated merge candidate. Focused tooling tests cover any changed executable check where needed, and required verification passes without changing the product, coverage floors, stand, releases or GitHub CI settings.

## Testing

After claim, verify the rule and command examples against the checked-in projects and scripts. If an owned command or check changes, exercise that behavior with its existing tooling seam. Run the required local gates on the final implementation head. Do not run a vendor suite, product check, stand, browser or model for this workflow Task.

## Out of Scope

Implementing this policy in the planning PR, changing active Task files or turns, re-optimizing Task 87's suite or profiling, a new scheduler, a test-count quota, weakened verification, and changes to product behavior, deployment, release, stand or CI configuration.

## Comments

- 2026-12-28 — Claim `task-dsh-learn-roadmap-91` from `b18875e90ac66eb98b6bc4fe695158f318879881` (merged plan #162). Issue #161 was fourth in `Очередь`, blockers 64/71/87 were resolved, the branch was free and 3 of 5 slots were active. The frozen install passed.
- 2026-12-28 18:21 UTC — The owner explicitly allowed this Task to run in parallel within the normal limit and to merge automatically after the mandatory checks, without asking again. Scope: workflow documentation and necessary focused checks of owned tooling only. No product, CI enablement, stand, releases, or new access or permissions. Use the checked-in rules and exact source references for subsequent steps. No default full suite per ticket; one full check of the integrated group after review fixes, with the final current-base gate and applicable package gate retained.
- 2026-12-28 — Verified the workflow's routes and their availability in the `openai-codex` catalog: ordinary and implementer `gpt-6.2-sol` / `high`; complex and reviewer `gpt-6.2-sol` / `xhigh`; researcher `gpt-6.1-terra` / `medium`; simple `gpt-6-luna` / `low`. Next ordinary `openai-codex/gpt-6.2-sol` / `high`: confirmed in the handoff. No preparation or implementation before the next prompt.
