# DSL-88: Explain complex code and enforce useful documentation

**Status:** ready-for-agent

**Task:** [DSL-88](../dsh-learn-roadmap/issues/88-explain-complex-code.md) · [Preparation](../dsh-learn-roadmap/issues/88-explain-complex-code.md#preparation)

## Problem Statement

When a maintainer changes a long internal flow, the reason for ordering, recovery or a failure path may not be apparent from its code. The current public JSDoc rule and cyclomatic complexity limit do not tell reviewers where that explanation may be missing. Copying an upstream threshold would miss local examples, while asking for prose on every long unit would reward comments that add no information.

## Solution

Use the existing lint gate to flag missing JSDoc at an evidenced source-span boundary. Keep current public documentation and complexity checks intact. Reviewers use findings to simplify unnecessary complexity or ask for an explanation of decisions that remain, not for text that restates the code. Record the before/after inventory and any justified exception so the maintainer can see what the policy caught and what was done about it.

## User Stories

1. As a maintainer, I want the normal lint command to flag missing JSDoc on substantial internal as well as public callables, so that those responsibilities receive the same scrutiny.
2. As a maintainer, I want the current documentation guarantee on short exported functions retained, so that the new length threshold does not narrow API coverage.
3. As a maintainer, I want cyclomatic complexity checked independently, so that writing a comment does not make excessive branching acceptable.
4. As a contributor, I want an exact, documented line metric and scope, so that I can predict which declarations the rule covers.
5. As a contributor, I want the fixer not to add empty JSDoc, so that a mechanical change cannot stand in for an explanation.
6. As a reviewer, I want avoidable complexity simplified first, so that routine code does not become harder to follow merely to satisfy the gate.
7. As a reviewer, I want an explanation of the invariants, ordering and failures that matter, including in short code when necessary, so that a later change does not break them.
8. As a contributor, I want parameter and return descriptions to add meaning instead of repeating names or types, so that documentation remains useful.
9. As a maintainer, I want comparable evidence across all maintained authored paths, including those without findings, so that completion does not depend on checking only the changed files.
10. As a reviewer, I want a location and reason for every exception, so that false positives can be distinguished from unfixed findings.
11. As a reviewer, I want changed flows verified through owned interfaces, so that their outputs, errors, state and ordering stay the same.
12. As a maintainer, I want the agent guide, linting guide and review checklist to agree, so that the distinction between lint and review endures.
13. As a maintainer, I want the shared edits coordinated with DSL-87 and merged one at a time, so that neither task loses the other's rules, checks or evidence.

## Implementation Decisions

- **D1 — Independent lint rules (stories 1–3, 5).** Add a separately named `require-jsdoc` instance from the pinned JSDoc plugin to the existing ESLint configuration. Make a missing block an error with no export filter. Keep the existing public instance unthresholded, with the same export semantics and severity. Disable placeholder autofix for both presence checks, not their diagnostics. A long public declaration may produce both diagnostics; one real JSDoc block satisfies both. Do not duplicate export detection. Preserve the existing TypeScript JSDoc preset and its applicable tag checks, the cyclomatic error limit of 10, and the other lint gates.
- **D2 — Exact boundary and scope (stories 1, 4, 9).** The new instance triggers at **24 physical lines inclusive**: LF characters in the selected node text plus one, including blank lines, comments and multiline signatures within that text. A method is measured by its function node, not by the enclosing class or file. The observed one-retry and ordered cursor handlers span 24 and 25 lines; the stale-response and invalidation handler spans 27. The reference's 35 would miss all three. Length is a prompt for review, not a measure of branch count or cognitive complexity and not a maximum size. Use the plugin's native function declaration, supported bound/assigned/default-exported arrow and function expression (including object method value), and class method visitors. Retain the default accessor and constructor exceptions. No new checks on aggregate class/file size, type-only declarations or unbound call/return callbacks. Use the existing maintained JS/TS lint scope, including first-party scripts, test helpers and maintained fixtures; keep current generated, archive, vendor and private exclusions.
- **D3 — Readability and exception policy (stories 6–8, 10–11).** Simplify where the work, responsibility and evaluation boundaries become clearer. Do not pad, squeeze, split or add layers to cross a threshold. Preserve observable results, errors, state and evaluation, cancellation and write order. Explain the reason, constraint, failure handling or lifecycle decision that is not clear from the code. Keep local comments where they best explain a specific branch or ordering point. Do not add a new tag requirement, weaken existing rules or invent boilerplate. Use meaningful roles or guarantees when existing rules require tags. A length finding alone is not proof that a comment or rewrite would help; document any justified exception by location and reason. No blanket disables, silently omitted paths or unresolved lint failure. If an evidenced case cannot be handled narrowly within the agreed policy, return it to Dot rather than create a new seam or suppression mechanism.
- **D4 — Comparable inventory (stories 9–12).** Before source repairs, run the proposed configuration against the whole maintained authored lint scope; repeat after repairs using the same scope, pinned versions, threshold and rule identity. Use the existing ESLint runner. Record the base, evaluated revisions, configuration/versions, command and exit status, and the reviewed paths including those with no finding. Record each distinct finding with repository-relative file, symbol or source range, and rule. Track each finding to a simplification, useful explanation, or individually justified exception with evidence. Separate new presence diagnostics from pre-existing public, complexity and other diagnostics; note overlap without silently dropping either. Keep the comparable summary and exceptions in the Task evidence.
- **D5 — Permanent guidance and parallel work (stories 12–13).** Record the exact threshold, units, scope and exclusions in the linting guide. Update the agent guide's comment rule and matching checklist item together; reviewers judge actual usefulness and preservation of behaviour, which lint cannot prove. DSL-88 owns the documentation rule and its related fixtures and comment guidance; DSL-87 owns test value and profiling. Coordinate shared ESLint, fixture and guidance edits with Dot in separate hunks. Serialize merges and reconcile on fresh main without discarding either change or running unrelated checks.

## Testing Decisions

- Reuse the [existing ESLint configuration fixture](../../tests/tooling/lint-config.test.ts) at its virtual-file boundary, with the project configuration and without a TypeScript compiler program. Assert the rule ID, severity and fix outcome where relevant. These cases test what our configuration admits and reports, not the plugin's implementation or the upstream reference.

| First-party fixture | Expected project outcome |
| --- | --- |
| Matching maintained internal callable at 23, 24 and 25 physical lines with no JSDoc | At 23 there is no new diagnostic; at 24 and 25 the new gate reports an error. Use independent expected values and include an in-node blank or comment line to make the unit explicit. |
| Short undocumented exported function declaration and long undocumented exported declaration | The current public error still applies below 24. At or above 24 both presence policies can apply; one useful block satisfies both. Neither presence rule offers an empty block fix. |
| Supported named/bound functions and arrows, supported object method values and class methods, including an internal method | Above-boundary forms get the same configured error where applicable. A documented above-boundary example passes both applicable presence checks. |
| Unbound callback, class with only short methods, and previously excluded generated path | The new instance adds no diagnostic to the unselected callable/class shapes and does not change the path exclusion. Do not ignore the corresponding maintained fixture path. |
| Documented callable over the existing cyclomatic limit | The independent complexity error remains even when JSDoc is present. |

- Use the closest existing owned regression for a changed flow. Examples from preparation are [stream recovery](../../tests/client/library/watch-changes.test.tsx) and [About interruption](../../tests/client/library/window.test.tsx). Check observable behaviour at the interface that owns it; if a changed behaviour-preservation risk is not covered, add only a focused case at the same seam. Do not invent application tests for documentation-only changes.
- Compare the whole-scope inventories and independently review the explanations, justifications and behaviour-preserving changes. Required gates run on the final implementation head under the [approved workflow](../../WORKFLOW.md#required-checks); no vendor tests, product stand, manual product acceptance or live model checks apply.

## Out of Scope

- Changes to product behaviour, interfaces, screens, stored records, contracts, domain terms or design.
- A new parser, compiler program, custom complexity calculation, complexity plugin, test framework or parallel lint pipeline.
- Broad lint exceptions, arbitrary splits, generated placeholder comments, test-suite cost or memory profiling, or any change to the overall concurrency limit.
- Reserving or operating a stand, product acceptance, Penpot work or live model calls. If a real behaviour change is found, bring it to Dot before considering stand work.

## Further Notes

### PRD and screen traceability

| Source | In-scope scenarios, groups and state names | Mapping |
| --- | --- | --- |
| [PRD §11: Ключевые сценарии приёмки согласованной части](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части) | None: DSL-88 changes tooling and readability, not learner behaviour. | No scenario-to-story mapping. Stories 1–13 and D1–D5 describe the tooling work; D3 preserves affected behaviour. |
| [Screen group inventory](../dsh-learn-roadmap/screens.md#screen-groups) | None: no group or state names belong to DSL-88. `GRADE-REVISION` has 88 states and belongs to Task 29. | No screen-to-story mapping and no deferred board parts or missing SDK components for this Task. |

The [Task preparation](../dsh-learn-roadmap/issues/88-explain-complex-code.md#preparation) records the source spans, the pinned upstream and local rule evidence, the existing test seams and the decisions. No new seam or owner decision is needed for this specification.
