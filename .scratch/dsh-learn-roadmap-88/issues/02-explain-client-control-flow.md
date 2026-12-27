# 02: Explain Client control flow

**What to build:** Preserve Client behaviour while making confirmed non-obvious stream, response and state-transition decisions readable to the next maintainer.

**Blocked by:** [01: Baseline the documentation policy](01-baseline-documentation-policy.md).

**Status:** ready-for-agent

**Screens, state IDs, boards:** None; this changes implementation readability, not screens. See [spec traceability](../spec.md#prd-and-screen-traceability), lines 63–68.

## Inputs and edit boundary

- [Spec](../spec.md), D2–D4 and existing interface seams, lines 34–36 and 51–52; [Task preparation](../../dsh-learn-roadmap/issues/88-explain-complex-code.md#preparation), lines 78–80; [What to test](../../../AGENTS.md#what-to-test), lines 68–76; 01's Client path/range assignment.
- Starting source candidates and expected edits only for confirmed findings: [change stream](../../../packages/learn/src/client/watch-changes.ts), lines 179–228, and [library window](../../../packages/learn/src/client/library/window.ts), lines 338–364 and 715–733. Record any other bounded Client edit paths from 01 before coding.
- If a source simplification needs a regression adjustment, use [stream opening, cursor and recovery tests](../../../tests/client/library/watch-changes.test.tsx), lines 105–150 and 252–280, or [stale read and About interruption tests](../../../tests/client/library/window.test.tsx), lines 384–444 and 486–532. Expected at most those adjacent test edits and this ticket's outcome. Planning budget: under 12 KB of documents, about 4 code inputs, 150–240 lines across 5 files.

## Acceptance criteria

- [ ] Every assigned finding is closed by a clearer flow, a useful explanation, or a specific evidence-backed disposition; do not add comments that repeat names or split work solely for length.
- [ ] Preserve opening acceptance and cursor progression, one retry at the handled cursor, stale-result rejection and invalidation/refresh order wherever the touched flow owns them.
- [ ] When control flow changes, the relevant owned interface regression passes without rewriting its expected contract. For comments alone, add no application tests.
- [ ] Report locations and outcomes against 01 without changing Host/shared source, lint policy or DSL-87's tests.
