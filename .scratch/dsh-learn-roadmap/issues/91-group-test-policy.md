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

## Preparation

### Facts from the project

- **Ticket-to-group duplication.** At Claim `411f888ad455e85ce09bcde620ecaf6a91cb33ea`, the [implementation text](../../../docs/agents/larger-task-texts.md#L23-L35) calls `check` in the ticket worktree (line 25), again after bringing in the integration branch before handoff (line 31), after group merge commits before review (line 31), and after corrections and recheck (line 35). The claim that a fast-forward needs no further check is not sufficient for a reviewed group with a changed result. [Self-check step 6](../../../.agents/skills/ticket-self-check/SKILL.md#L8-L19) repeats the aggregate at report time, including after corrections per line 3. The [base implementation skill](../../../.agents/skills/implement-spec/SKILL.md#L29-L38) has the integration handoff and review but no aggregate command of its own.
- **Review and route overlap.** [The larger route](../../../WORKFLOW.md#L129-L135) already requires a passing group check and a final review. [Review](../../../WORKFLOW.md#L161-L169) calls for one full review and targeted rechecks; the [review skill](../../../.agents/skills/code-review/SKILL.md#L34-L41) does not prescribe an aggregate run. [Checklist “Machine first”](../../../docs/agents/refactoring-checklist.md#L3-L9) tells its readers to run both `check` and `check:package`, even though the larger route's final Standards reviewer uses A–C. [Parallel refactoring](../../../docs/agents/refactoring.md#L33-L38) imports `/implement-spec` but integrates as tickets finish and has one review at the end, not one per group. Its [second pass](../../../docs/agents/refactoring.md#L16-L21) and [finding gate](../../../docs/agents/refactoring.md#L56-L68) are separate obligations. [The small-Task route](../../../WORKFLOW.md#L149-L155) calls [`/implement`](../../../.agents/skills/implement/SKILL.md#L9-L17), which asks for the full test suite at its end before review; this is a related whole-Task instruction, not a requirement for each larger-Task ticket.
- **Selection and commands.** [Agent rules](../../../AGENTS.md#L35-L58) define the commands and required aggregate stages, not a per-ticket schedule. [What to test](../../../AGENTS.md#L68-L78) and [checklist items 36–38](../../../docs/agents/refactoring-checklist.md#L77-L84) already require an owned file, the smallest observable seam, independent expected results and a surviving witness for each distinct failure, boundary and safety obligation. [README Tests](../../../README.md#L31-L45) documents the focused form `pnpm exec vitest run --project <project> <file>`. [Runner config](../../../vitest.config.ts#L5-L12) sets coverage floors and [lines 33–39](../../../vitest.config.ts#L33-L39) assign `node`, `client` and `stand`. [Root scripts](../../../package.json#L13-L29) show that `pnpm test` is the Node/Client aggregate with coverage, and `check` already runs it plus offline `test:stand`, after typecheck, lint, formatting and build. [Linting](../../../docs/LINTING.md#L9-L38) separates package and commit checks from the aggregate; [operational boundaries](../../../docs/LINTING.md#L83-L87) keep offline verification separate from a running stand. [Memory diagnosis](../../../scripts/test-memory.ts#L39-L72) is opt-in, not another gate.
- **Final gates are distinct.** [Required checks](../../../WORKFLOW.md#L153-L155) require `check`, the package check when package contents change, whitespace verification and commit-message lint before every push. [Merge rules](../../../WORKFLOW.md#L186-L199) still require current `origin/main`, the resolved candidate and successful checks. While CI is off, the [local PR recipe](../../../docs/agents/task-runs.md#L69-L93) requires a clean worktree, current base ancestry, frozen install, `check`, `check:package` unconditionally in that block, branch commits, current PR title and changelog policy. The [CI definition](../../../.github/workflows/check.yml#L15-L56) also keeps archive validation separate; [commit/PR checks](../../../.github/workflows/check.yml#L58-L107) and the [changelog CLI](../../../scripts/check-changelog.ts#L19-L55) have metadata or revision inputs that a group `check` does not cover. The [archive CLI](../../../scripts/package-check.ts#L12-L38) checks the actual packed artifact. [The merge command](../../../docs/agents/task-runs.md#L95-L105) verifies base and pushed head and retains post-merge verification if the tree differs.
- **Coordination and receipts.** [Dot already serializes merges](../../../WORKFLOW.md#L186-L190), not every local aggregate. Task 87 documents [a shared lock for participants in one Task](../../dsh-learn-roadmap-87/issues/05-add-opt-in-memory-diagnostic.md#L29-L39) and [a later Task-local lock, commands, results and interference limit](../../dsh-learn-roadmap-87/issues/08-verify-comparable-results.md#L28-L52). Neither is a project-wide lock. No cross-Task test lock was found in the checked-in run commands, workflow or check scripts. Task 87 did not establish a default worker cap. [Larger-route output rules](../../../docs/agents/larger-task-texts.md#L25-L29), [Workflow log rules](../../../WORKFLOW.md#L175-L182) and [Task 87's targeted receipts](../../dsh-learn-roadmap-87/issues/06-switch-live-generation-gate.md#L59-L68) support retaining separate actual stdout, stderr and exits, including the first failure.
- **Examples have existing seams.** [The tooling generation gate](../../../tests/tooling/storage-generation.test.ts#L211-L220) checks live inventory, strict shapes and append-only history. [The storage boundary](../../../tests/integration/storage-generation.test.ts#L133-L171) independently asserts mutation and cleanup refusal and preserved rows on reopen; [lines 192–216](../../../tests/integration/storage-generation.test.ts#L192-L216) cover distinct ownership/layout refusals. Select the boundary file as well only if that behavior is affected; the tooling proof is not a storage safety proof. For a PR-policy-only change, [changelog cases](../../../tests/tooling/changelog-policy.test.ts#L19-L76) already check package-path classification and accepted and rejected entries. These are source witnesses for the later examples, not runs of this Task.
- **No product design input.** This Task has no owned PRD scenario, screen or component (lines 15–19 and 39–45). The [design package](../../design-remaining-2084/coding-agent-current/README.md#L7-L13) and [screen/component map](../screens.md#L20-L68) yield no assigned boards, deferred board parts or SDK gaps for DSL-91. The policy changes no product vocabulary or architecture; no Glossary, ADR or Penpot edits apply.

### Decided by Dot

- Put timing, ownership and reuse in one workflow rule, referenced by the affected route text, self-check and checklist rather than restated as new gates. Apply the smallest edits where instructions collide, including the small-Task handoff, without reworking unaffected command contracts or generic skills. The ticket and reviewers name each changed owned behavior and its test file and rationale; add an existing consuming-boundary seam when a smaller test cannot prove a changed contract. Reuse matching focused evidence; recheck findings where changes or gaps require it. Keep independent and unique witnesses, with no vendor-only or quota-driven tests. Teach with existing check commands and receipts; change executable tooling only if documentation is insufficient for an owned obligation, and then use its existing focused seam.
- After tickets are integrated, do the group review and targeted corrections/rechecks first, then one coordinator-run aggregate on the corrected candidate before confirming the group, even when review finds nothing to fix. Do not treat ticket, pre-review or fast-forward evidence as the corrected group gate. Keep final review; for the no-waves parallel refactoring route, keep its existing whole-Task review and check the corrected integrated result without introducing per-ticket groups or changing the refactoring finding gate. Record changes that invalidate evidence rather than repeating an unchanged command after each reviewer or ticket.
- Keep the required final verification on the resolved candidate with the current base merged and preserve every separately applicable check. Reuse a passing receipt only for the same required command and applicable base, checked candidate and inputs, where the route explicitly permits it; matching counts or a passing earlier ticket is not equivalence. If the base, code or checked result changes, rerun the affected required gate. A changed PR title, body or labels requires the applicable metadata check, not an automatic duplicate aggregate. Do not infer a package pass from `check`, or drop the package job from the current local CI substitute.
- 2026-12-28 — Dot's review of spec `5d3e396cfe0921d2e1d1372ffbbc7c9132d7282d` replaces per-run Dot admission to avoid another turn. Use the existing OS `flock` with one worker-local, per-user/per-repository path, `$HOME/.local/state/dsh-learn/check.lock`. `command -v flock` returned `/usr/bin/flock`; the installed help for util-linux 2.41.3 confirms the command form and flags. [Task 87's receipt](../../dsh-learn-roadmap-87/issues/05-add-opt-in-memory-diagnostic.md#L29-L39) verifies prior use, not a shared path across Tasks. The Task coordinator waits on the common lock around only the full `check` in the group, final local substitute and required post-merge check; it releases on exit. No polling, separate approval or lock for focused work. Keep the aggregate, final gates and CI unchanged, use documentation rather than a new helper, and preserve actual command, candidate/base, output and exits, including failures and unrun or superseded stages.

### Owner answers

- 2026-12-28 18:21 UTC — This Task may run in parallel within the normal limit and merge automatically after mandatory checks. Use focused relevant files for implementation and review, no default aggregate per ticket, one aggregate for the corrected integrated group, and retain the final fresh-base and applicable package gates and every unique obligation. Limit changes to workflow documentation and necessary focused tooling; no product, stand, CI enablement, releases, new scheduling mechanism, dependency, blanket resource cap or new access.
- No further owner decision is needed for preparation. Actual example results and verification of any later tooling change belong to implementation, not this step.

## Comments

- 2026-12-28 — Claim `task-dsh-learn-roadmap-91` from `b18875e90ac66eb98b6bc4fe695158f318879881` (merged plan #162). Issue #161 was fourth in `Очередь`, blockers 64/71/87 were resolved, the branch was free and 3 of 5 slots were active. The frozen install passed.
- 2026-12-28 18:21 UTC — The owner explicitly allowed this Task to run in parallel within the normal limit and to merge automatically after the mandatory checks, without asking again. Scope: workflow documentation and necessary focused checks of owned tooling only. No product, CI enablement, stand, releases, or new access or permissions. Use the checked-in rules and exact source references for subsequent steps. No default full suite per ticket; one full check of the integrated group after review fixes, with the final current-base gate and applicable package gate retained.
- 2026-12-28 — Verified the workflow's routes and their availability in the `openai-codex` catalog: ordinary and implementer `gpt-6.2-sol` / `high`; complex and reviewer `gpt-6.2-sol` / `xhigh`; researcher `gpt-6.1-terra` / `medium`; simple `gpt-6-luna` / `low`. Next ordinary `openai-codex/gpt-6.2-sol` / `high`: confirmed in the handoff. No preparation or implementation before the next prompt.
- 2026-12-28 — Preparation only. Verified 42 local source links and line ranges and all five unchanged criteria. `pnpm exec vitest run --project node tests/tooling/roadmap.test.ts`: 110 passed, exit 0; this is the tracker check, not an aggregate or final-gate receipt. No spec, tickets or implementation started.
