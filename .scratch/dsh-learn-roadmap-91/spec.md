# DSL-91: Focus ticket checks and verify the corrected integration once

**Status:** ready-for-agent

**Task:** [DSL-91](../dsh-learn-roadmap/issues/91-group-test-policy.md) (#161). This spec follows the [approved preparation](../dsh-learn-roadmap/issues/91-group-test-policy.md#L73-L95) at `8acf97bc3922a68e952721d14ff9567af30a3d8b`, with the [lock decision revised after specification review](../dsh-learn-roadmap/issues/91-group-test-policy.md#L90). The Task itself remains `claimed`.

## Problem Statement

An implementer or reviewer cannot follow the current instructions without encountering repeated aggregate checks at several handoffs. Parallel ticket work competes for the same worker, yet an aggregate passed before integration or review does not prove that the corrected group passes. As a maintainer, I need fewer duplicate runs without losing an independent test, a review obligation, or evidence that the actual merge candidate passed on current `main`.

## Solution

Give ticket implementers and reviewers one rule for selecting and recording the existing focused tests that prove their changes. Give the Task coordinator one aggregate check of the reviewed and corrected integration, and preserve the distinct final merge gates. Use one host-local lock for full checks across this user's DSH Learn worktrees on the shared worker. Resource-aware focused work can continue without the lock.

## User Stories

1. As an implementer, I want to select the files that prove each changed owned behavior, so that a ticket does not run the aggregate suite by default.
2. As an implementer changing a shared contract, I want to add the affected consuming boundary test when a model test cannot prove it, so that a focused run does not miss a downstream break.
3. As a reviewer, I want existing independent witnesses for distinct failure, boundary and safety cases, so that faster verification does not mean weaker evidence.
4. As a reviewer checking a correction, I want to recheck the finding and affected behavior rather than repeat the review or aggregate, so that unrelated work is not repeated.
5. As a Task coordinator, I want one full check after the group's review and corrections, so that I can confirm the integrated result rather than infer it from ticket passes.
6. As a refactoring coordinator, I want the policy to preserve the no-waves route and its whole-Task review, so that it does not introduce review or aggregate barriers at each ticket handoff.
7. As a coordinator of parallel Tasks, I want full local checks to wait automatically on one shared lock, so that they do not overlap or require another turn from Dot or the owner.
8. As a maintainer investigating a failure, I want the actual failed attempt preserved separately from the retry or a stage that did not start, so that I can tell what was verified.
9. As a merge coordinator, I want to reuse evidence only for the same required check and candidate and to invalidate it when relevant inputs change, so that neither a redundant run nor a stale pass is mistaken for a gate.
10. As a merge coordinator with CI off, I want the final Linux substitute to retain all its jobs, so that a group pass does not stand in for the archive, commits or current PR policy evidence.
11. As a maintainer reading any Task route, I want the workflow, prompts and checklist to point to one scheduling rule, so that a generic instruction cannot restore duplicate runs.

## Implementation Decisions

- **One normative rule (stories 1, 4, 5, 11).** Keep check ownership, timing and reuse in the workflow. Make the smallest edits to the conflicting route instructions, self-check, reviewer checklist and small-Task handoff; reference the shared rule rather than duplicating it. Preserve unaffected skill behavior and command definitions. Retain the distinct final review, severity rules and any route-specific mandatory checks. Change executable tooling only when documentation cannot meet an owned obligation, and only through its existing seam.
- **Ticket evidence (stories 1–4).** Start with the smallest existing observable seam for each affected rule. Name the owned file that would change on failure, the behavior, the selected test files and why those tests are sufficient. Add the relevant consumer when a projection, wire value or shared contract changes and the narrower test cannot check it. Use independent expected results; preserve every distinct regression, failure, boundary and safety witness, including an existing ordinary real adapter path or lifecycle where a substitute cannot prove it. Do not select vendor-only, duplicate or self-fulfilling tests or impose a count. Self-check records the rule-to-test table and actual focused evidence. Reviewers use matching evidence or run relevant focused checks where a gap or correction warrants them; a ticket handoff, review or finding recheck does not trigger a full suite.
- **Integrated group (stories 4–6).** Integrate the group, perform one group review, apply corrections, and have the same reviewers recheck their findings and affected lines as the route requires. Then the Task coordinator runs the existing aggregate once on the complete corrected candidate, including if review found no corrections, and confirms the group only after a pass. Neither a ticket fast-forward nor a pre-review integration pass substitutes for this check. On failure retain the receipt; rerun the required gate after a correction or a documented technical reason, not by default on unchanged inputs. Preserve the final whole-Task review. For parallel refactoring without waves, the corrected whole-Task integration is the unit of verification; preserve its single review and targeted recheck, and leave the milestone second pass and refactoring finding gate in place.
- **Local full-check lock (stories 5, 7, 8).** The Task coordinator uses the worker's installed `flock` directly around each `pnpm run check`: the integrated group, the aggregate stage of the final Linux substitute, and a required post-merge aggregate. All participating DSH Learn worktrees under the same worker user use one stable, worker-local lock file; Task 87's per-Task lock cannot provide that exclusion, and no existing worker-wide path was found. The lock waits when busy and releases on exit, including failure. Queue once through `flock` and continue independent work if possible; do not poll, retry for contention, or ask Dot or the owner. If the lock cannot be used, report the full check as blocked, not as passed or run unlocked. Keep targeted checks and the other final stages outside this lock. The standalone aggregate command and GitHub CI stay portable and unchanged. Document the lock in the existing run commands; no executable helper, scheduler, service, system configuration, dependency or blanket worker cap is needed. Merge coordination is unchanged.
- **Final gates and reuse (stories 8–10).** Verify the final resolved candidate on a fresh merged `origin/main`, retaining the existing clean-worktree, base and pushed-head checks, package gate where applicable, commit lint and PR policy. While CI is off the Linux substitute keeps frozen install, aggregate, **unconditional package check in that recipe**, commit messages, current title and changelog policy; report macOS and Windows as not run. Do not change CI or skip an existing stage. Reuse a passing receipt only where the route explicitly permits it and the exact head, applicable base, command, scope and relevant inputs match. A changed candidate or base invalidates the affected final evidence even if it passed as a group. Changed PR metadata invalidates the applicable metadata check, not an otherwise identical local aggregate where reuse is permitted. Preserve existing base recheck and post-merge tree verification; a focused, failed, unrun or superseded check cannot satisfy an aggregate gate.
- **Receipts (stories 3, 5, 8–10).** Use existing ticket and Task records. Record the obligation and seam, exact command and checked head/base, relevant inputs, actual exit and retained sanitized stdout and stderr. Keep the first failure and subsequent results separately. Mark stages blocked or not run as such; mark evidence invalidated by newer inputs as superseded without altering its original result. Link the earlier receipt when reusing it instead of presenting it as a new run.

## Testing Decisions

Use the existing project and file selection and, only if executable tooling changes, its existing tooling test interface. No new seam is needed. A selected test must observe an owned outcome using an independent expected value. Inspect the stated rules and commands at their checked-in locations; show actual command, scope, output and exit for any run cited as evidence. The following cases define what later implementation must demonstrate, not new DSL-91 pass results.

Use the same lock path for the full check in each applicable route. Create only the user-local parent directory if needed. Leave the file in place between runs; its presence is not evidence that the lock is held. When running the documented worker recipe, capture the wrapper's actual output and exit as part of the existing check receipt.

```bash
mkdir -p -- "$HOME/.local/state/dsh-learn" &&
  flock --exclusive --close "$HOME/.local/state/dsh-learn/check.lock" pnpm run check
```

| Case | Expected evidence |
| --- | --- |
| Focused ticket | For an owned change to the live storage-generation gate, `pnpm exec vitest run --project node tests/tooling/storage-generation.test.ts` selects the documented tooling seam for inventory, strict shapes and append-only history. [Task 87's measured receipt](../dsh-learn-roadmap-87/issues/08-verify-comparable-results.md#L32-L48) records the focused command under its pinned measurement settings, 14 passes and exit 0 on its final pin. That is historical evidence for the command, not a DSL-91 pass or a worker cap. `pnpm test` is the Node/Client aggregate coverage run, not the focused default. |
| Mixed-seam ticket | If a change also affects the generation fence's storage behavior, use `pnpm exec vitest run --project node tests/integration/storage-generation.test.ts` in addition to the applicable tooling test. The [tooling assertions](../../tests/tooling/storage-generation.test.ts#L211-L220) do not prove mutation and cleanup refusal or preserved records on reopen; the [storage boundary assertions](../../tests/integration/storage-generation.test.ts#L133-L171) do. Keep distinct ownership and layout refusals [at their existing seam](../../tests/integration/storage-generation.test.ts#L192-L216). Do not run that second file just because the gate shares the word “generation.” Likewise, a pure calculation needs its own model test; add a consuming test only for an affected projection or wire boundary. |
| Corrected integrated group | Follow integration → group review → corrections and targeted rechecks → one locked `pnpm run check` on the corrected candidate before confirmation. When two Task worktrees request it, the second waits on the same path without a Dot turn; focused work can continue where resources permit. A failed check releases the lock, and its actual output and exit remain separate from any later pass. Verify the documented sequence without a vendor suite or a test service. |
| Updated merge candidate | A prior group pass on candidate H and base B is insufficient after merging newer base B2 or changing H. Apply the existing local CI substitute on the final candidate, with the same lock around its aggregate stage only and separate archive and PR/commit evidence. A lock wait does not waive freshness checks. For an exact matching successful receipt, name the route provision and checked inputs before reuse. If only a PR title, body or label changes, recheck what uses that metadata; do not mark the archive or metadata checks passed from the aggregate. |

Review the changed normative text and examples for contradictions. If an owned command or check changes, test its observable behavior using the existing seam for that check, such as the [PR-policy cases](../../tests/tooling/changelog-policy.test.ts#L19-L76) for changed package-path or changelog decisions; do not introduce a test that just searches prose. Run the required gates on the final implementation head at the designated workflow step. Offline stand-helper regressions already in the aggregate stay there; they do not call for starting or operating a stand.

## Acceptance Criteria

1. A source-cited inventory distinguishes duplicate or conflicting instructions from retained gates across the workflow, agent rules, task-run and larger-Task texts, self-check, review checklist, refactoring and checked-in commands. Minimal edits establish one normative rule with no default aggregate in ticket implementation, review or correction rechecks.
2. Ticket and review examples name the owned behavior, smallest relevant test files, why a changed consumer needs separate boundary evidence, and the actual focused command, output and exit. Existing distinct regression, failure, boundary and safety witnesses remain; vendor-only, duplicate and self-fulfilling checks and test-count quotas are not introduced.
3. The coordinator verifies the corrected integrated candidate with one aggregate after review and targeted rechecks and before group confirmation. The final review, fresh-base merge gate, applicable package gate and all jobs of the Linux CI substitute remain. Examples show exactly when a passing receipt may be reused and when changed base, head, result or metadata requires the affected check.
4. Full `pnpm run check` invocations governed by the workflow cannot overlap across DSH Learn worktrees for the same user on the same worker: the coordinators use the same stable `flock` path for group, final substitute and required post-merge aggregates. Waiting needs no Dot or owner turn, targeted checks never need the lock, and CI and other users or workers are outside its scope. Actual failures, unrun stages and superseded results remain distinguishable; no duplicate run occurs without a documented reason.
5. Examples cover a focused ticket, a mixed-seam change, a reviewed and corrected group and an updated merge candidate against real commands and checked-in test seams. Any changed executable check has proportionate focused tooling evidence, and final required verification passes with no product, coverage floor, stand, GitHub CI setting or release change.

## Out of Scope

- Product changes, product PRD scenarios, screens, application operations, stored records, API contracts, product checks and deployment.
- Stand or browser operation, CI enablement or changes to its job configuration, releases, new access, dependencies, scheduler, profiling, blanket worker limits, test-count quotas or reducing suite coverage.
- Acting on another Task's branch, worktree or ongoing turn. The policy applies only after its implementation merges. This specification does not implement the policy or create tickets.

## Further Notes

### PRD and screen traceability

No PRD §11 scenario applies to DSL-91, and no screen group, state name, deferred board part or SDK gap is assigned. Stories 1–11 and their decisions describe the development workflow only; there is no product mapping or acceptance scenario to invent. See the [Task bounds](../dsh-learn-roadmap/issues/91-group-test-policy.md#L15-L19) and [screen map](../dsh-learn-roadmap/screens.md#L20-L68).

### Governing sources

- [Preparation inventory and coordination evidence](../dsh-learn-roadmap/issues/91-group-test-policy.md#L75-L90), [approved scope](../dsh-learn-roadmap/issues/91-group-test-policy.md#L92-L95) and [Task acceptance criteria](../dsh-learn-roadmap/issues/91-group-test-policy.md#L57-L67).
- [Workflow route and review](../../WORKFLOW.md#L129-L169), [current merge rule](../../WORKFLOW.md#L186-L199), [local CI substitute and merge commands](../../docs/agents/task-runs.md#L69-L105) and [parallel refactoring route](../../docs/agents/refactoring.md#L33-L38).
- [Owned testing rules](../../AGENTS.md#L68-L78), [focused command guidance](../../README.md#L31-L43), [check commands](../../package.json#L13-L29) and [runner projects](../../vitest.config.ts#L33-L39).
