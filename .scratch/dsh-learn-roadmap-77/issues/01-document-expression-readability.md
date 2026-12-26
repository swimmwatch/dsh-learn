# 01: Document readable compound expressions

**What to build:** Give authors and reviewers one consistent way to decide when to name stages in an expression, what may stay inline and how to preserve evaluation.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Designs and PRD §11:** N/A — no screen group, state name or ID, snapshot path or product scenario.

## Inputs

- [Spec: D1, D4](../spec.md#implementation-decisions), lines 26–31, and [criterion 1 trace](../spec.md#task-acceptance-coverage), lines 56–60.
- [Task: Scope and acceptance](../../dsh-learn-roadmap/issues/77-expression-readability.md#scope), lines 31–36 and 55–57.
- [Agent guide: Architecture and programming style](../../../AGENTS.md#architecture-and-programming-style), lines 96–109; [What to test](../../../AGENTS.md#what-to-test), lines 68–76.
- [Linting: Tool configuration and adaptations](../../../docs/LINTING.md#tool-configuration), lines 40–56; [Architecture: Code rules and enforcement](../../../docs/ARCHITECTURE.md#code-rules-and-enforcement), lines 125–129; [Checklist C17](../../../docs/agents/refactoring-checklist.md#c-objects-functions-and-names), lines 32–41.

## Expected changes and evidence

- [Agent guide](../../../AGENTS.md), [linting guide](../../../docs/LINTING.md), and [refactoring checklist](../../../docs/agents/refactoring-checklist.md), no code. Plan: under 15 KB of selected guidance, about 30–60 changed lines in three files.
- Review examples and guidance together. A missing distinction or unsafe example changes the agent guide; a wrong lint boundary or premature enforcement claim changes the linting guide; a mismatched review item changes the checklist. Check links and whitespace in these three files; no new automated test is needed for this prose. The route's existing checks still apply.

## Acceptance criteria

- [ ] The guides show when retrieval, parsing, validation, normalization and use merit named intermediate results, without requiring a helper, singleton or new layer.
- [ ] Both guides distinguish the narrow `&&`/`||` lint boundary from the broader review judgment. Clear guards, dotted properties, a single read-only lookup, clear short builder chains and deferred callbacks are not subject to blanket extraction. Source readability is distinct from UI wrapping, formatting and file length.
- [ ] Examples preserve exact operand values, guarded evaluation, order, count and lifetime, including null-safe and deferred work. Checklist item C17 is updated in the same commit as the agent guidance.
