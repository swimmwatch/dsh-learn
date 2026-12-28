# 88: Explain complex code and enforce useful documentation

**Stage:** Stage 2: milestone 2 readability tooling

**Blocked by:** 64, 71

**Issue:** #151

**Status:** resolved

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

## Preparation

### Facts from the project

- Verified on `bb0b42191fd10191d8ac6c5db49563fc12194e18`: the [CloakBrowser reference](https://github.com/swimmwatch/cloakbrowser-mcp/blob/2f3086fa3e90033ed8367e82c6d2042c6d94a382/eslint.config.js#L136-L156) uses a separate 35-line JSDoc warning with an ESM-public filter and no fixer. Its [cyclomatic 15 and cognitive 20 warnings](https://github.com/swimmwatch/cloakbrowser-mcp/blob/2f3086fa3e90033ed8367e82c6d2042c6d94a382/eslint.config.js#L101-L104) do not drive that check.
- Our [manifest](../../../package.json) lines 49–51 and [lockfile](../../../pnpm-lock.yaml) lines 68–73 pin ESLint 10.17.0 and `eslint-plugin-jsdoc` 65.9.1. Our [ESLint configuration](../../../eslint.config.js) lines 128–174 applies the TypeScript JSDoc preset, unthresholded public JSDoc and separate `complexity: ['error', 10]`. The pinned [preset source](https://github.com/gajus/eslint-plugin-jsdoc/blob/v65.9.1/src/index.js#L337-L407) already validates applicable parameter and return tags and their descriptions; we do not need to import CloakBrowser's recipe for those.
- The pinned [rule](https://github.com/gajus/eslint-plugin-jsdoc/blob/v65.9.1/src/rules/requireJsdoc.js#L603-L650) counts LF characters in the selected node text plus one, including blank/comment lines and multiline signatures inside the node. It skips only when the count is strictly below the threshold. [Its listeners](https://github.com/gajus/eslint-plugin-jsdoc/blob/v65.9.1/src/rules/requireJsdoc.js#L812-L939) independently apply the public filter, recognise the supported callable forms, and measure a class method's function value, not the class or file span.
- Authored evidence: [the stream's `run` and `consume`](../../../packages/learn/src/client/watch-changes.ts) lines 205–228 and 179–203 span 24 and 25 physical lines. They own the one-retry boundary and the opening/cursor acceptance order. [The private `#loadAbout` method](../../../packages/learn/src/client/library/window.ts) lines 338–364 spans 27 lines, with stale response handling and ordered invalidation; `#acceptOpening` at lines 715–733 spans 19 and is a reminder that short code can still need review. The CloakBrowser cutoff would miss all three 24–27-line examples even without its public filter. [The publication owner](../../../packages/learn/src/host/authoring/service/publish-course-content.ts) lines 15–21 and 63–77 shows the target kind of explanation: announcement follows the deciding write and cannot undo it.
- [The existing lint fixture](../../../tests/tooling/lint-config.test.ts) lines 10–30 and 685–695 exercises the repository configuration with virtual files and no TypeScript program, and distinguishes generated from maintained protocol paths. [Linting](../../../docs/LINTING.md#tool-configuration) owns the static gate; [AGENTS](../../../AGENTS.md#architecture-and-programming-style) and [checklist item 18](../../../docs/agents/refactoring-checklist.md#c-objects-functions-and-names) own review of why the code works as it does.
- This Task owns no screen. The [screen inventory](../screens.md#screen-groups) lists `88` in the States column of `GRADE-REVISION`, owned by Task 29, not as Task 88. The [design package index](../../design-remaining-2084/coding-agent-current/README.md#что-читать) supplies no Task 88 design inputs. There are no boards, deferred board parts or missing SDK components for this Task. No domain term or durable product architecture changes; no glossary or ADR edits.

### Decided by Dot

- Keep the existing public JSDoc requirement (no minimum, same export semantics), the TypeScript JSDoc preset and the cyclomatic error limit of 10. Add one separately named `require-jsdoc` instance from the same pinned plugin to the existing lint configuration, with no export filter, severity `error` and `minLineCount: 24`. An option added to the existing public rule would weaken the short-export guarantee; a second instance using the same implementation avoids a compiler program, custom rule, new dependency or parallel lint pipeline. Turn off the empty-block fixer for both presence checks, not their diagnostics. When both report the same undocumented long public declaration, one real JSDoc block satisfies both; do not recreate export detection to deduplicate it.
- Use the plugin's native visitors for function declarations, supported bound/assigned/default-exported arrow and function expressions (including object method values), and class methods. Retain the plugin's default accessor and constructor exceptions. No new rule for class/file length, type declarations or unbound call/return callbacks: wrapping and the sum of small methods do not justify aggregate docs; reviewers still ask for class invariants or short non-obvious flows where needed. Apply across maintained TS/JS, including owned test and tooling helpers, using the current lint scope and exclusions; do not add archive, vendor, generated or private paths. Do not equate physical span with complexity or require meaningless new tags. Simplify where possible; use useful JSDoc and retain local comments where they explain a boundary best. Do not relax the existing tag checks; where they require tags, use them to explain roles, guarantees or exceptional outcomes rather than repeating types or names. Record any justified exception by location and reason, not a blanket disable.
- Use 24 inclusive, the shorter of the two stream lifecycle examples, as the first fitted cutoff instead of importing 35. A 24-line internal function must be visible to the gate and a 23-line internal function need not be, while short exported function declarations covered today keep their current guarantee. In implementation, cover 23/24/25 and supported forms, an excluded path, meaningful JSDoc and no fix in the existing tooling seam. Inventory the whole maintained scope before/after; separate genuine issues from justified exceptions. Where source is simplified, use an existing owned interface regression (for example [stream recovery](../../../tests/client/library/watch-changes.test.tsx) or [About interruption](../../../tests/client/library/window.test.tsx)) and check order, state and errors. Do not test plugin internals or add product checks for comments/config alone.
- Task 87 now has a published claim. Task 88 owns the documentation rule, its lint fixtures and checklist item 18; Task 87 owns its test-value guidance and profiling/test changes. Coordinate shared `eslint.config.js`, tooling fixtures and guidance with Dot before edits; keep changes in separate hunks where possible, serialize merges, verify fresh `main` and preserve both sides, without blocking ordinary work or adding unrelated checks. If a genuine behaviour change is found, bring it to Dot before starting any stand work.

### Owner answers

- 2026-12-27 UTC — Separate tooling Task for useful explanations and a fitted adaptation of CloakBrowser MCP, with no stand or live model. Task 88 has its own overflow permission and later automatic merge after the required gates only. No additional owner decision is needed for the reversible lint policy within that scope.

## Comments

- 2026-12-27 — Claimed on `task-dsh-learn-roadmap-88` from `origin/main` at `bb0b42191fd10191d8ac6c5db49563fc12194e18` (merged PR #150). Tasks 64 and 71 are resolved on `main`; issues #100 and #115 are closed. Issue #151 was fifth in the native queue at verification.
- 2026-12-27 — Pre-claim count: 3 ordinary runs of the normal limit of 5; neither tooling run was active. Tasks 87 and 88 each have their own owner-authorized overflow slot if needed; the normal limit is unchanged. For Task 88 automatic merge is authorized only after the required gates pass.
- 2026-12-27 — Workflow model selection: `openai-codex/gpt-6.2-sol` high for ordinary and implementer work, xhigh for complex and reviewer work; `openai-codex/gpt-6.1-terra` medium for research; `openai-codex/gpt-6-luna` low for simple work. Claim effort not reported; no subagents requested in this step. Future child calls must set provider, model and reasoning effort explicitly and be awaited within the turn.
- 2026-12-27 — No product stand or live model is needed or reserved. Before editing shared ESLint configuration, lint fixtures or guidance, coordinate with Task 87 without changing its scope; serialize merges and retain both Tasks' rules and checks on fresh `main`.
- 2026-12-27 — Preparation recorded on the claimed base. Complex role effort was not reported; no subagent requested. Source inspection only; no lint inventory, implementation, spec, tickets or stand work in this step.
- 2026-12-28 — [PR #153](https://github.com/swimmwatch/dsh-learn/pull/153), base `b75f8f541877847bcea6bb70043d7a4bcee1882b` (DSL-87). The new presence error uses the pinned plugin, 24 physical lines inclusive and the existing scope; the public rule and complexity 10 are unchanged. Baseline 438 paths and 264 reports; activated inventory 439 paths and no active diagnostics. All 22 approved single-callable directives target the new rule only, three existing suppressions are unchanged, and the original `liveRecordShapes` report was removed by DSL-87. The complete [ticket 06 record](../../dsh-learn-roadmap-88/issues/06-enforce-and-verify-documentation.md#comments) includes the new peer paths, one new length finding and four virtual-fixture findings and their corrections.
- 2026-12-28 — Independent Standards and Spec reviewed `c2406dd1edf6a0e8e29da362cf89d0d1426a384d` from fresh main; neither found a critical or major issue. The original reviewers rechecked the relevant lines at `10db1bc0c5c960c79304329010001c2d7fd4fc81`. The remaining minor wording was corrected at `18e6a239b43847f168d2172bd09142795ec0030d` without another full review. The activation commit passed the local aggregate (2,281 passed, 3 existing skips, 121 offline helpers) and package check; targeted corrections passed lint, format, and the focused fixture cases. The final CI-off check receipts for the merge head are recorded in the PR and must pass before merge. macOS and Windows: not run.
- 2026-12-28 — Nothing changes for the learner. Product acceptance, a live stand, a real model and a lasting-stand update do not apply to a tooling and source-comment change; only the required offline regressions run. DSL-87's testing policy and provenance witness are retained. The owner authorized ordinary merge after the gates on fresh main, not deployment.
