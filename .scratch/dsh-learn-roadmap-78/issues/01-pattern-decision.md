# 01: Decide on a pattern from evidence

**What to build:** A refactoring reviewer can make and verify a pattern decision using the same requirement in the agent guide and checklist, including a supported decision to keep simpler code. Covers D1, T1 and AC 1.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Screens, state IDs and snapshots:** None; developer rule only.

## Inputs

- Specification: [D1](../spec.md#L34-L36), [T1](../spec.md#L44-L48) and [AC 1](../spec.md#L54-L58).
- Task: [pattern scope](../../dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md#L31-L33), [preparation decision](../../dsh-learn-roadmap/issues/78-refactoring-survey-and-patterns.md#L85-L87).
- Agent guide: [What to test](../../../AGENTS.md#L68-L76) and [Architecture and programming style](../../../AGENTS.md#L96-L109). Checklist: [instructions and group B](../../../docs/agents/refactoring-checklist.md#L3-L29), especially item 11.
- Architecture: [Shared mechanisms](../../../docs/ARCHITECTURE.md#L66-L86). Refactoring: [findings and preserved behaviour](../../../docs/agents/refactoring.md#L20-L36).

## Expected changes and evidence

- [Agent guide](../../../AGENTS.md) and [refactoring checklist](../../../docs/agents/refactoring-checklist.md): the matching rule and distinct item land in the same commit, with the existing abstraction item's wording aligned. Only this ticket edits those two files. Ticket 03 uses the distinct item in the survey procedure.
- T1 walkthrough: use a supported candidate, a candidate lacking demonstrated harm, and an evidence-backed no-pattern decision. Record the results, the commit containing both files, and the concrete behaviour-preserving tests the supported recommendation names. If the walkthrough cannot classify one of these correctly, correct the guide and checklist; no tool or application test is needed for this walkthrough.

## Acceptance criteria

- [ ] One commit adds the distinct pattern item and its matching source rule; the existing abstraction item retains demonstrated needs but no repetition trigger, mandatory pattern or quota.
- [ ] A candidate requires an exact file and line, concrete harm from demonstrated variation, responsibility, coupling or a future-change need, the pattern and fit, and a simpler alternative including direct code, no change, native DSH or an existing shared mechanism where relevant.
- [ ] The choice records net benefit and costs, and names tests of observable behaviour that will remain unchanged, including any affected contracts, records, messages, errors and write order.
- [ ] The recorded T1 walkthrough accepts a supported recommendation and a supported no-pattern choice, and rejects an unsupported proposal. It changes no product code and adds no gate.
