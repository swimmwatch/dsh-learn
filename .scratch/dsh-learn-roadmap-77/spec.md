# Task 77: Make complex source expressions readable

**Status:** ready-for-agent

**Source of scope:** [Task 77](../dsh-learn-roadmap/issues/77-expression-readability.md), with [accepted preparation](../dsh-learn-roadmap/issues/77-expression-readability.md#preparation) at `10660e7430e37ee8f5f9a293a6888257c151292a`. The Task remains `claimed`; this specification is not a ticket plan.

## Problem Statement

A maintainer reading a compound condition has to reconstruct which nested calls, lookups and transformations run and which are guarded. The engineering guide asks authors to name complex expressions, but the existing lint gate does not catch the agreed structural cases. Extracting everything indiscriminately can make simple code harder to read or cause previously guarded work to run early.

## Solution

Document what to name and what to leave inline. Add a narrow diagnostic to the existing lint gate for complex operands of `&&` and `||`. Repair only actual findings, keeping the result, timing and side effects of each expression unchanged. Learners see no change.

## User Stories

1. As an author, I want guidance on when to name intermediate stages and results, so that a reader can distinguish retrieval, parsing, validation, normalization and use where those responsibilities differ.
2. As a reviewer, I want clear guards, dotted properties, single lookups, short builder chains and deferred callbacks to stay inline where they remain clear, so that readability does not come at the cost of boilerplate or new layers.
3. As an author, I want a useful diagnostic on nested calls, constructor work and chained lookups inside compound logical expressions, so that I can see what to simplify even when the expression appears in an initializer or return rather than a condition.
4. As an author, I want the rule to recognize negation and optional chaining without treating deferred callback work as immediate, so that it reports the work the operand actually represents.
5. As a maintainer, I want the same check in the existing lint command across authored Host, Client and shared TS/TSX, tests, scripts and authored JavaScript, so that the rule applies consistently without inspecting generated or vendor code.
6. As a maintainer, I want the lint gate to report findings without rewriting source or measuring line or file length, so that I control how a finding is fixed and preserve guarded evaluation.
7. As a maintainer, I want focused evidence that a refactor preserves exact values and observable execution, so that readability does not change results, side effects, null handling, cancellation or deferred execution.
8. As a learner, I want the same UI, operations and stored learning data after this change, so that an internal tooling improvement is invisible to me.

## Implementation Decisions

- **D1 — Engineering guidance.** Explain meaningful stages and intermediate results in the agent guide and linting guide; update checklist item C17 in the same commit as the agent rule. Keep the general review judgment separate from the narrower lint rule. Naming a value does not imply a helper, singleton or new layer. UI wrapping, formatting and the soft file-responsibility guide are separate concerns.
- **D2 — Diagnostic boundary.** Use a local syntactic rule for operands of compound `&&` and `||` expressions, regardless of enclosing statement. Report nested calls or constructor work and member or indexed lookups chained from a call result or a computed lookup. Look through negation and optional chaining for classification. A clear single call or lookup is not enough for a finding, and nesting in a standalone guard outside a compound expression is not in scope. Builder-looking names are not a blanket exception. Do not descend into a deferred callback body as work of its enclosing operand; a logical expression in that body can still be checked in its own right. Report the offending source and an actionable diagnostic, with no automatic rewrite.
- **D3 — Lint integration.** Reuse the existing ESLint stack, TypeScript ESTree parser configuration and local-rule pattern. Enable the check for maintained source, tests, scripts and JavaScript without inheriting the import rule's narrower source-only scope. Keep existing generated, vendor and other global exclusions intact. Add no dependency, parser, regex scan, second check command, format gate, or line or character limit.
- **D4 — Repair and compatibility.** Change only demonstrated findings. Reuse an existing shared mechanism first when it already owns the same responsibility; otherwise name intermediates in their current owner. Do not hoist work past a guard, move execution across a callback or cancellation boundary, duplicate evaluation, or coerce a selected operand to a boolean. Preserve the exact returned operand value, left-to-right order, evaluation count, short-circuiting, null safety, side effects and lifetime. Keep product behaviour, interfaces and data unchanged.

## Testing Decisions

Use the approved virtual-source seam through `ESLint.lintText` in the [existing lint configuration regressions](../../tests/tooling/lint-config.test.ts#L10-L22). Assert the project rule's diagnostic and location for rejected cases, lack of that diagnostic for allowed cases, and no offered fix. Exercise the repository configuration for scope and exclusions. These tests are evidence about the local rule and its registration, not ESLint or the parser.

### Diagnostic examples

| Source expression | Expected project decision |
| --- | --- |
| `ready && accepts(read())` | Reject nested calls under `&&`. |
| `ready \|\| !accepts(read())` | Reject nested calls under `\|\|`, even when negated. |
| `ready && read().status` | Reject lookup on a call result. |
| `ready && rows[index]?.valid` | Reject the optional chained lookup after computed access. |
| `ready && read()[index]` | Reject the computed lookup on a call result. |
| `ready && accepts(new Entry())`; `ready && new Entry(read())` | Reject nested constructor work. |
| `ready && !validator.isValid(value)` | Allow one negated validation call. |
| `session?.user && entries[index]` | Allow optional dotted access and a single terminal computed lookup. |
| `accepts(read())` as a standalone guard | Allow: no compound logical expression. |
| `ready && register(() => accepts(read()))` | Allow: the nested work belongs to the deferred callback. |

Exercise the same rule in a condition, an initializer and a return. Use representative maintained Host, Client and shared paths, including TSX, plus test, script and authored JavaScript paths. Check the existing exclusions with representative generated build output and protocol declarations, dependency trees, private state, installed skills and coverage output. Confirm the configuration introduces no length-based finding or second gate.

For actual repairs, use existing behavioural seams for the owning code. Compare the observed result and execution trace before and after the repair where behaviour is at risk. In applicable short-circuit cases, `0 && accepts(read())` returns `0` with no read, and `'cached' || accepts(read())` returns `'cached'` with no read. On a taken path, read then validate once, and keep the selected result unchanged. Where the repair touches nullable, cancelled or deferred paths, verify the same outcomes and which work runs, including absence of eager work. Do not add a seam or a test of the language in isolation.

### Task acceptance coverage

| [Task criterion](../dsh-learn-roadmap/issues/77-expression-readability.md#acceptance-criteria) | Stories | Decisions | Observable evidence |
| --- | --- | --- | --- |
| 1. Guides explain naming, inline allowances and evaluation | 1, 2, 6 | D1, D4 | Both guides distinguish readability from formatting, UI wrapping and length; they explain guarded extraction. The checklist matches the agent guide. |
| 2. Structural positives and negatives | 2, 3, 4, 6 | D2 | The diagnostic examples produce the expected results through virtual source. Position is reported, no automatic fix is offered, and the decision holds outside conditions. |
| 3. Existing lint pipeline and intended file scope | 5, 6 | D3 | Configuration fixtures cover maintained paths and exclusions. The existing lint command runs the new rule without a separate check, new parser or length gate. |
| 4. Repair actual findings without behaviour change | 7, 8 | D4 | Findings account for the source refactors; focused regressions at existing seams preserve exact values and relevant effects. Review confirms no UI, contract or data change. |

## Out of Scope

UI wrapping or redesign, product features, acceptance or milestone-wide refactoring, blanket reformatting, mechanical extraction, replacing Prettier, artificially splitting or compressing files, changes to GPT Assistant, and work on other roadmap Tasks.

## Further Notes

- [PRD §11](../dsh-learn/prd.md#11-ключевые-сценарии-приёмки-согласованной-части): **N/A**. None of its product scenarios is delivered or changed. The learner story is a compatibility obligation, not a new acceptance scenario.
- [Screen groups and components](../dsh-learn-roadmap/screens.md#screen-groups): **N/A**. Task 77 declares no designs and is assigned no groups, state names, state IDs, snapshots or components.
- The [required local checks](../../WORKFLOW.md#required-checks) and [checks while CI is off](https://github.com/swimmwatch/dsh-learn/blob/779709de9d49b71c31171606154ed9b720e22c66/docs/agents/task-runs.md#checks-while-ci-is-off) remain in force for the later route. No browser, product check or live or lasting stand is needed for this behaviour-preserving tooling change.
