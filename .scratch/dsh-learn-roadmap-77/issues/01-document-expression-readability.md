# 01: Document readable compound expressions

**What to build:** Give authors and reviewers one consistent way to decide when to name stages in an expression, what may stay inline and how to preserve evaluation.

**Blocked by:** None (can start immediately).

**Status:** resolved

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

- [x] The guides show when retrieval, parsing, validation, normalization and use merit named intermediate results, without requiring a helper, singleton or new layer.
- [x] Both guides distinguish the narrow `&&`/`||` lint boundary from the broader review judgment. Clear guards, dotted properties, a single read-only lookup, clear short builder chains and deferred callbacks are not subject to blanket extraction. Source readability is distinct from UI wrapping, formatting and file length.
- [x] Examples preserve exact operand values, guarded evaluation, order, count and lifetime, including null-safe and deferred work. Checklist item C17 is updated in the same commit as the agent guidance.

## Comments

### Rule-by-rule self-check

| Rule | Guidance | Review evidence |
| --- | --- | --- |
| D1; Task Scope (Rules); criterion 1: name meaningful stages without creating a helper, singleton or new layer | [Agent guide](../../../AGENTS.md#expression-readability), [linting guide](../../../docs/LINTING.md#expression-readability) | Read the retrieval, parsing, validation, normalization and use in the guarded example in order; local names reveal the stages without introducing a new owner. |
| D1; Task Scope (Rules); retain clear inline work and distinguish review from lint | [Agent guide](../../../AGENTS.md#expression-readability), [linting guide](../../../docs/LINTING.md#expression-readability) | Both guides keep clear guards, dotted access, a single read-only lookup, short builders and deferred callbacks inline where readable. The lint guide makes clear that a builder name is not an exemption. |
| Task Scope (Gate and Files); existing tool configuration and adaptations; approved rollout | [Linting guide](../../../docs/LINTING.md#expression-readability) | Compared the documented operators, expression contexts, call and lookup shapes, negation, optional chaining and deferred-body boundary with D2. The described scope retains existing exclusions and uses ordinary lint without autofix, but does not claim ordinary enforcement before the severity switch. |
| D1; Architecture code rules; criterion 1: separate source readability from UI wrapping, formatting and length | [Agent guide](../../../AGENTS.md#expression-readability), [linting guide](../../../docs/LINTING.md#expression-readability) | Both link the same soft file-responsibility guide, without recommending a length gate or artificial split. |
| D4; Task Scope (Preserve semantics): keep the exact operand, short-circuiting, null safety, order and count | [Guarded return](../../../AGENTS.md#expression-readability) | Compared paths: the optional lookup runs once. An absent session yields `undefined`; any other falsy source returns unchanged without retrieval or parsing. The taken path reads, parses, validates and normalizes once in order and returns the normalized result. |
| D4; Task Scope (Preserve semantics): keep side effects, lifetime, cancellation and deferred execution | [Deferred callback](../../../AGENTS.md#expression-readability) | Compared registration and invocation separately. Neither version reads the cache at registration. A hit returns the original value; a miss reads before validating, once each. The prose keeps work inside its original guard, cancellation boundary or callback; the examples do not introduce a cancellation path. |
| D1; Architecture and programming style; C17 correspondence | [Checklist C17](../../../docs/agents/refactoring-checklist.md#c-objects-functions-and-names) | Matched C17 to the guidance and checked the same diff for both files. The item catches obscured stages, blanket extraction and changed evaluation even outside lint's narrow pattern. |
| What to test; ticket evidence and route | The three guidance files and this ticket | Manually reviewed examples and rule wording and checked links and whitespace. No new automated test: a failed prose review changes the guide, linting guide or checklist, not runtime or tooling code. The required aggregate check is separate. |

- 2026-12-26 — Resolved with `584cc2e584cd8e119535ce6a7dc8a507d8dd1a4c`. Standards and Spec found no issue in 01 on the group range `2e2f627fce7f4a6790c17a8d0100527725f37138...f075ce8b47d33371b4e6064199c2aa8dd36d2c5a`. Links, whitespace, commit-message check and ticket `pnpm run check` passed. Final group `pnpm run check` at `1d7db0aeffdc8082cb03f5a1779a79d90f77640b` exited 0 (1,376 passed, 3 skipped; 47 offline stand regressions passed). Full logs: `.local/task-runs/dsh-learn-roadmap-77/01/` and `group-1-final/` under the same evidence directory.
