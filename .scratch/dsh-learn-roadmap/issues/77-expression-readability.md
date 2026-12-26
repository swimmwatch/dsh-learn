# 77: Make complex source expressions readable

**Stage:** Stage 1: milestone 1 tooling

**Blocked by:** 05

**Issue:** #123

**Status:** claimed

**Route:** larger Task ([steps](../../../WORKFLOW.md#route-larger-task)); tooling and behaviour-preserving refactoring, not a document Task or the milestone-wide refactoring route.

**Sources:** [AGENTS.md: Architecture and programming style](../../../AGENTS.md#architecture-and-programming-style), [Linting: tool configuration](../../../docs/LINTING.md#tool-configuration), [Architecture: code rules and enforcement](../../../docs/ARCHITECTURE.md#code-rules-and-enforcement), [refactoring checklist](../../../docs/agents/refactoring-checklist.md); GPT Assistant reference read by Dot at the owner's request: `swimmwatch/gpt-assistant`, home laptop, working branch `build/backend-foundation`, HEAD `e72804c`; `AGENTS.md` §Expressions, conditions and constants; `Makefile` targets `readability-check` and `script-readability`; `docs/engineering/development.md` §Verification commands; `scripts/ci/check-js-readability.py` and `scripts/ci/test_js_readability.py`.

**Designs:** none: this Task has no panel screen.

**Owns:**

**Shares:**

**Tickets:** about 3: document the rule, add the AST gate and fixtures, refactor actual violations with regression evidence.

## Context

DSH Learn already asks authors to name complex expressions without changing evaluation order, count or lifetime. It has no focused gate for nested work and chained lookups inside logical expressions. Dot read the GPT Assistant reference on 2026-12-26 at the owner's request. The relevant changes are local, including unstaged and untracked files, and are not published at the cited HEAD. Before implementation, reread the current reference where authorised or obtain the relevant content from Dot. Do not copy secrets, change GPT Assistant or treat the commit as evidence that the files are published.

## Goal

Developers can read the decisions made by compound conditions and see named intermediate results where they matter. The existing lint gate detects the agreed structural violations without enforcing a line length or changing product behaviour.

## Scope

- **Rules.** Document the distinction in `AGENTS.md` and `docs/LINTING.md`: name meaningful intermediate stages and results; separate retrieval, parsing, validation, normalization and use where they are distinct. Keep straightforward guards, dotted properties, a single read-only lookup, short builder chains and deferred callbacks when they are clear. Naming an intermediate does not require a helper, singleton or new layer.
- **Gate.** Use the existing ESLint stack and TypeScript ESTree for a local AST rule, following the local import-rule regression-test pattern. Check nested calls and constructor calls, and chained lookups on a call result or a computed lookup, within compound `&&` and `||` expressions, including initializers and returns, not just `if`. Recognize negation and optional chaining; a deferred callback body is not evaluated as part of its enclosing operand. Use the existing parser if sufficient; do not add Python, another parser, a regex scan or a second lint pipeline.
- **Files.** Apply to authored TS, TSX and JavaScript in Host, Client and shared code, tests and scripts. Preserve existing generated and vendor exclusions. Refactor only demonstrated violations; prefer existing shared mechanisms with a real common responsibility. Follow the soft 300–400-line file guide, without automatic splitting, line or character limits, or compression to fit a number.
- **Preserve semantics.** Keep short-circuiting, evaluation order and count, null-safety, side effects, cancellation and deferred execution. A named lookup that was guarded must still be guarded; never hoist it eagerly to silence the rule.

## Business logic

None: this Task changes how repository code is written and checked, not product rules, state transitions or user-visible behaviour.

## Data

None: no data, persisted records or formats change. Fixtures are authored source snippets and expected lint diagnostics, not user data.

## Contract

This Task owns no operation and changes no public or internal application contract. The local rule reports the source expression and a useful diagnostic through the existing lint command, and leaves behavioural refactors to the author; it does not automatically rewrite expressions.

## Dependencies

- Blocking: [See the course library in the panel](05-course-library.md) (#16) supplies the merged baseline. Do not start against its working branches or delay its current implementation.
- Consumers: [Accept milestone 1: open and read a course](64-accept-reading.md) (#100) and [Refactor the project after milestone 1](71-refactor-milestone-1.md) (#115) start after this Task as part of their existing milestone boundary. This Task adds no acceptance scenario and does not replace the milestone-wide survey. No new dependency on this Task is added to the ordinary milestone cards.

## Acceptance Criteria

- [ ] The two engineering guides explain what to name, what may stay inline and how to preserve evaluation. They distinguish actual source readability from UI wrapping, formatting and file length.
- [ ] The project's AST gate rejects `ready && accepts(read())`, `ready || !accepts(read())`, `ready && read().status`, `ready && rows[index]?.valid` and `ready && read()[index]`, and rejects nested constructor work. Positive fixtures accept `ready && !validator.isValid(value)`, `session?.user && entries[index]`, `accepts(read())` as a standalone guard, and `ready && register(() => accepts(read()))`. The same rule works in a logical initializer as in a condition.
- [ ] The existing lint pipeline applies the rule to authored Host, Client and shared TS/TSX, tests, scripts and authored JS without inspecting generated or vendor code. No new parser, format gate, line count or separate check is added.
- [ ] Only actual violations are refactored. Focused before/after cases show the same results, short-circuit paths, side-effect order and count, null handling, cancellation and deferred execution where affected. No existing product contract, UI or stored data changes.

## Testing

- Use the existing local-rule tooling seam for positive and negative fixtures; assert the project's diagnostic and allowance decisions, not ESLint or the parser itself. Cover both operators, optional access, TSX and authored JS, expression context, deferred callbacks and configuration exclusions.
- Use existing regression seams for changed code and add focused tests only where behaviour preservation needs proof. Run the required repository checks. No browser, live stand or product check is needed for tooling and behaviour-preserving changes with no product surface change.

## Out of Scope

UI soft wrapping, replacing Prettier, blanket reformatting, mechanical extraction of every subexpression, artificial splits, unrelated refactoring, changes to GPT Assistant and implementation of other roadmap Tasks.

## Comments

- 2026-12-26 — Claimed on `task-dsh-learn-roadmap-77` from `f01a1e4c5de6e2c054e90de53cb630ff1571d2a5`.
