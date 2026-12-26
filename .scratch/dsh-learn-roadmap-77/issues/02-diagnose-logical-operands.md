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
