# 88: Explain complex code and enforce useful documentation

**Stage:** Stage 2: milestone 2 readability tooling

**Blocked by:** 64, 71

**Issue:** #151

**Status:** claimed

**Route:** larger Task ([steps](../../../WORKFLOW.md#route-larger-task)); authored-code linting and behaviour-preserving readability changes, not the milestone-wide refactoring route.

**Sources:** [CloakBrowser MCP's pinned ESLint configuration: JSDoc](https://github.com/swimmwatch/cloakbrowser-mcp/blob/2f3086fa3e90033ed8367e82c6d2042c6d94a382/eslint.config.js#L136-L156) and [separate complexity rules](https://github.com/swimmwatch/cloakbrowser-mcp/blob/2f3086fa3e90033ed8367e82c6d2042c6d94a382/eslint.config.js#L101-L104); [DSH Learn linting](../../../docs/LINTING.md#tool-configuration), [ESLint configuration](../../../eslint.config.js), [manifest](../../../package.json) and [lockfile](../../../pnpm-lock.yaml); [AGENTS.md: Architecture and programming style](../../../AGENTS.md#architecture-and-programming-style), [refactoring checklist](../../../docs/agents/refactoring-checklist.md) and [What to test](../../../AGENTS.md#what-to-test).

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:**

**Tickets:** about 4: define and test the lint policy, inventory findings, make scoped readability repairs, and verify the resulting inventory and guidance.

## Context

CloakBrowser MCP warns on `jsdoc/require-jsdoc` with `enableFixer: false`, `minLineCount: 35`, and public ESM scope for arrow functions, class and function declarations, and methods. It separately warns for missing descriptions, parameter descriptions and return descriptions. Its complexity warning of 15 and SonarJS cognitive complexity warning of 20 are separate from the line-count trigger. DSH Learn already pins ESLint 10.17.0, `eslint-plugin-jsdoc` 65.9.1 and `typescript-eslint` 8.77.0; it uses `jsdoc/require-jsdoc` with `publicOnly: true` and an independent `complexity` error limit of 10. The upstream configuration is a reference, not a threshold or plugin list to copy.

## Goal

Readers can understand the decisions, constraints and failure paths in important authored code. Simplify unnecessary complexity first; where it remains justified, require an explanation that helps the next reader preserve behaviour.

## Scope

- **Fitted rule.** Choose and document the exact trigger, units, threshold, scope and severity from evidence in DSH Learn's authored code. Treat line count and structural or cognitive complexity as different signals. Prefer the pinned JSDoc plugin and a narrow supported configuration, with boundary fixtures; do not add a home-grown parser, runtime compiler, new test framework or complexity plugin merely to copy the upstream warnings. Do not silently relax the existing public documentation or complexity checks.
- **Meaningful scope.** Cover important public and internal complex functions, methods or classes where the agreed rule applies. Avoid generated or vendor code, archive fixtures and trivial code. Explain exclusions precisely. Keep completion enforceable in the existing lint gate without blanket disables, autofixed placeholder comments, arbitrary quotas or boilerplate parameter and return text that adds no information.
- **Readability repair.** Survey the whole maintained authored code set under the proposed policy, not only changed files. For each confirmed actionable finding, simplify without changing behaviour where possible; otherwise document why, relevant invariants, trade-offs, failure handling, ordering or lifecycle. A comment must not restate a name. Keep a specific evidence-supported exception when a finding does not warrant a change; record the reason and exact location.
- **Permanent rule and evidence.** Keep the exact lint intent and threshold in the appropriate guide, and change `AGENTS.md` and the matching checklist item together. Record the pinned before/after inventory, covered paths, resolved findings and exceptions. Use independent review under the current workflow to check that the fixes and comments make the code easier to understand and preserve behaviour.

## Business logic

None: this Task changes how authored code is explained and checked, not product rules or visible behaviour.

## Data

No persisted records, formats or learner data change. Keep source locations, findings, decisions and before/after lint evidence in the Task record, using only authored fixtures for lint checks.

## Contract

This Task owns no application operation, event or public interface. The lint configuration detects an observable documentation boundary; review determines whether the explanation is useful. Preserve existing contracts, outputs, errors, state changes and evaluation or write order in affected code.

## Dependencies

- Blocking: [Accept milestone 1: open and read a course](64-accept-reading.md) (#100) and [Refactor the project after milestone 1](71-refactor-milestone-1.md) (#115) are the milestone boundary. The CloakBrowser configuration is a read-only reference, not a runtime dependency.
- Related, not blocking: [Task 87](87-test-suite-efficiency.md) (#148) owns test simplification and memory profiling. Coordinate edits in ESLint tooling, lint fixtures, `AGENTS.md` and the refactoring checklist. Keep the two scopes and implementations separate, serialize the merges, and reconcile shared edits on fresh `main` without discarding either Task's checks or rules.
- Consumers: [Accept milestone 2](65-accept-own-start.md) (#101) and [refactor after milestone 2](72-refactor-milestone-2.md) (#116) wait for this Task. No ordinary milestone 2 Task gains a dependency on it.
- Owner decision, 2026-12-28: this Task alone may use one extra parallel slot when the normal limit is full and may use automatic merge for its later implementation after the mandatory gates pass. This is separate from the Task 87 exception, does not change `max_active_tasks` or waive the milestone boundary, and does not authorize an early merge of the setup PR. Wait for 64 to close and Dot to verify the merged setup before claiming.

## Acceptance Criteria

- [ ] The chosen rule's threshold, units, syntax scope and exclusions are documented and match the pinned configuration. Focused fixtures show the own configuration accepts below-boundary and justified excluded code and diagnoses relevant missing explanations above the boundary without inserting placeholder comments.
- [ ] The before/after inventory covers all maintained authored paths in scope. Every confirmed actionable finding is resolved, or has a specific evidence-supported exception naming its location and why a change is not justified.
- [ ] A changed complex flow is simpler where feasible, or has a useful explanation for the decisions that remain. Focused existing or new owned regression cases and independent review confirm unchanged behaviour at affected interfaces.
- [ ] `AGENTS.md`, the checklist and lint guidance agree on the durable policy, including the distinction between lint's structural trigger and review of comment quality. Required local checks pass and neither Task 87's scope nor its evidence is changed.

## Testing

Use the existing lint configuration tests for authored public/internal examples, threshold edges, supported declaration forms, exclusions and disabled autofix. Check our configuration and owned outcomes, not the plugin's internals or another vendor. Run a bounded whole-scope lint inventory before and after, use existing regression seams for behavioural preservation and run the required local gates on the final implementation head. No live model, stand or product acceptance is needed for this tooling Task.

## Out of Scope

Feature or contract changes, mandatory boilerplate on trivial code, a new parser or parallel lint pipeline, vendor tests, test-suite cost or memory profiling, changes to the general concurrency limit, and edits to Tasks 64 or 71 or their stand allocations.

## Comments

- 2026-12-27 — Claimed on `task-dsh-learn-roadmap-88` from `origin/main` at `bb0b42191fd10191d8ac6c5db49563fc12194e18` (merged PR #150). Tasks 64 and 71 are resolved on `main`; issues #100 and #115 are closed. Issue #151 was fifth in the native queue at verification.
- 2026-12-27 — Pre-claim count: 3 ordinary runs of the normal limit of 5; neither tooling run was active. Tasks 87 and 88 each have their own owner-authorized overflow slot if needed; the normal limit is unchanged. For Task 88 automatic merge is authorized only after the required gates pass.
- 2026-12-27 — Workflow model selection: `openai-codex/gpt-6.2-sol` high for ordinary and implementer work, xhigh for complex and reviewer work; `openai-codex/gpt-6.1-terra` medium for research; `openai-codex/gpt-6-luna` low for simple work. Claim effort not reported; no subagents requested in this step. Future child calls must set provider, model and reasoning effort explicitly and be awaited within the turn.
- 2026-12-27 — No product stand or live model is needed or reserved. Before editing shared ESLint configuration, lint fixtures or guidance, coordinate with Task 87 without changing its scope; serialize merges and retain both Tasks' rules and checks on fresh `main`.
