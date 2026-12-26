# 02: Diagnose complex logical operands

**What to build:** Report the agreed unreadable nesting in compound logical expressions at the source, without flagging simple guards or rewriting code. Prove the diagnostic and intended file scope in the existing lint configuration regression suite.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Designs and PRD §11:** N/A — no screen group, state name or ID, snapshot path or product scenario.

## Inputs

- [Spec: D2–D3](../spec.md#implementation-decisions), lines 26–30, and [Testing Decisions](../spec.md#testing-decisions), lines 33–52, including the complete diagnostic table.
- [Task: Scope and acceptance](../../dsh-learn-roadmap/issues/77-expression-readability.md#scope), lines 31–36 and 55–65; [group decision](../map.md#decided-by-dot), lines 16–19.
- [Linting: Tool configuration and adaptations](../../../docs/LINTING.md#tool-configuration), lines 40–56; [What to test](../../../AGENTS.md#what-to-test), lines 68–76.
- [Lint configuration](../../../eslint.config.js#L87-L147), lines 87–147 and 195–218; [local rule pattern](../../../eslint.import-boundaries.js#L152-L175), lines 152–175; [virtual lint fixtures and exclusions](../../../tests/tooling/lint-config.test.ts#L10-L22), lines 10–22, 466–518; [lint command and dependency declarations](../../../package.json#L12-L26), lines 12–26, 49 and 67.

## Expected changes and evidence

- A local rule module (planned path `eslint.expression-readability.js`), [ESLint configuration](../../../eslint.config.js) and [existing virtual-source regression suite](../../../tests/tooling/lint-config.test.ts). Plan: under 20 KB of document excerpts, four existing code inputs, about 150–250 changed lines in three files.
- Use `ESLint.lintText` through the existing suite. A false positive, missed finding, wrong source location, unhelpful diagnostic or offered fix changes the new rule module. A wrong file scope, inactive fixture path or broken exclusion changes the lint configuration or its fixture setup, according to which is wrong. The fixture enables the staged rule at its existing seam, without replacing the production path matching. 03 removes the temporary enablement.

## Acceptance criteria

- [ ] Both `&&` and `||` report nested calls and constructor work, including a constructor passed as an argument and a constructor with a nested call. Reject `ready && accepts(read())` and `ready || !accepts(read())`. The same finding is produced in a condition, an initializer and a return; the diagnostic identifies what to simplify and offers no fix.
- [ ] Reject `ready && read().status`, `ready && rows[index]?.valid` and `ready && read()[index]`. Accept `ready && !validator.isValid(value)`, `session?.user && entries[index]`, `accepts(read())` as a standalone guard, and `ready && register(() => accepts(read()))`. Negation and optional chaining cannot hide a finding; callback work is not attributed to the enclosing operand, but compound expressions inside the callback are still checked in their own right.
- [ ] Verify the registered scope with representative authored Host, Client and shared TS/TSX, tests, scripts and authored JS; keep existing generated and vendor exclusions, including generated protocol output, dependencies, coverage, private state and installed skills. Assert our diagnostic and scope, not parser behaviour.
- [ ] The module and registration reuse the existing stack with no new parser, dependency, regex scan, lint command, formatting rule or line/length gate. At the end of 02, normal lint is unchanged by the staged severity, fixtures exercise the rule, and the required checks pass without suppressing an existing rule. Severity is enabled in 03.

## Comments

### Rule-by-rule self-check

| Rule | Code | Evidence |
| --- | --- | --- |
| Spec D2; Task criterion 2; 02 criterion 1: report nested calls and constructor work for both logical operators, not just in conditions. | [Call traversal](../../../eslint.expression-readability.js#L43-L65) and [operand visitor](../../../eslint.expression-readability.js#L75-L89) | `reports the nested call operand without offering a rewrite` and `uses the registered scope and diagnostic` cover a condition, an initializer and a return; both constructor positions and negation are included. |
| Spec D2; Task criterion 2; 02 criterion 2: reject chained dotted or computed access from a call or computed lookup, including optional and negated operands. | [`isLookupOnCallOrComputedAccess`](../../../eslint.expression-readability.js#L23-L33) and [AST traversal](../../../eslint.expression-readability.js#L43-L65) | `reports the chained lookup` and `uses the registered scope and diagnostic` cover a call result, computed base, optional member/call and transparent wrappers. |
| Spec D2; 02 criterion 2: allow simple calls and lookups and standalone guards. | [Logical and function boundaries](../../../eslint.expression-readability.js#L15-L20) and [traversal](../../../eslint.expression-readability.js#L43-L65) | `allows the readable guard` covers the allowed examples and an out-of-scope operator; `reports only the innermost offending operand` covers a compound chain without duplicate reports. |
| Spec D2; 02 criterion 2: count a directly called synchronous function literal as immediate work; do not infer callback timing or count uncalled nested functions or suspended bodies. Check logical expressions inside deferred bodies separately. | [`invokedLiteralHasWork`](../../../eslint.expression-readability.js#L35-L41), [callee-only descent](../../../eslint.expression-readability.js#L43-L65), and [logical visitor](../../../eslint.expression-readability.js#L75-L89) | `reports work in the immediately invoked function` failed for both direct arrow and wrapped optional function calls before the correction and passed afterward. `allows the readable guard` covers registration, a returned function and a generator body; `reports only the innermost offending operand` checks a logical expression in a deferred callback. |
| Spec D2 and Testing Decisions; Task criterion 2; 02 criterion 1: identify the offending source and suggest a guarded simplification without a fix. | [Message and report](../../../eslint.expression-readability.js#L67-L89), following the [local rule pattern](../../../eslint.import-boundaries.js#L152-L175) | `reports the nested call operand without offering a rewrite` asserts the message, source range and absence of a fix or suggestion. |
| Spec D3; Task criterion 3; 02 criterion 3; Linting tool configuration and adaptations: check maintained JS/TS/TSX without inheriting the import boundary scope or losing exclusions. | [Rule scope alongside the import rule](../../../eslint.config.js#L133-L145) and [unchanged global ignores](../../../eslint.config.js#L88-L102) | `uses the registered scope and diagnostic`, nested call and lookup fixtures exercise Host, Client, shared, tests, scripts and JS. Existing private/generated and protocol exclusions are exercised with staged activation and now include dependency paths. |
| Map staging decision; Spec D3; 02 criterion 4: leave ordinary severity off and activate only the registered rule in virtual fixtures. | [Staged severity](../../../eslint.config.js#L133-L137) and [fixture override](../../../tests/tooling/lint-config.test.ts#L24-L32) | The first focused red was missing registration and passes with the real config. The ordinary config and the override do not share severity; 03 removes the override when enabling the rule. |
| Task scope; Spec D3; 02 criterion 4; Linting and package scripts: reuse the parser and pipeline, without a new dependency, regex scan, formatting/length rule or suppression. | [Rule registration](../../../eslint.config.js#L133-L137), local AST module, and [unchanged scripts and package pins](../../../package.json#L12-L26) | [`allows a long logical operand with only dotted access`](../../../tests/tooling/lint-config.test.ts#L117-L120) exercises the active staged rule. Diff inspection verifies no new pipeline, parser, dependency or lint suppression. |
| AGENTS «What to test» and naming rules; checklist B7 and G37; approved virtual-source seam; 02 evidence: test the local diagnostic through the existing configuration, with an independent fixed identity. | [`READABILITY_RULE_ID` and `readabilityFindings`](../../../tests/tooling/lint-config.test.ts#L24-L39) use an independent literal and the existing `ESLint.lintText` pattern. | Each fixture checks the local diagnostic, source range or path; a failure points to the local rule, registration or fixture. No new seam or product test. |
