# 35: Add and remove languages through the agent

**Stage:** Stage 4: practice with code execution

**Blocked by:** 31

**Status:** needs-triage

**Sources:** PRD §11 scenarios 24 (line 449), 25 (line 450); [technical design](../../dsh-learn/technical-design.md) §5 › «Добавь язык» через агента (lines 245–252), §5 › «Удали язык» через агента (lines 253–261)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §5 › «Добавь язык» через агента, §5 › «Удали язык» через агента; scenarios 24, 25

**Tickets:** about 4.

## Context

A course refers to compatible versioned profiles. A language name or an imported package declaration does not make an environment ready or authorize installation.

## Goal

Let a learner add or remove a language through their chosen chat without losing active checks, drafts or past results.

## Scope

- On add, check the saved practice choice and obtain explicit enablement first if needed. If no compatible profile exists, explain the limitation and ask separately whether to pursue an enhancement. Otherwise show dependencies and changes, obtain DSH permissions, and install only the approved compatible profile pinned by digest. A failed install leaves working profiles intact; report the cause. Offer the language only after compatibility and real checks, and only on steps with matching implementations and tests.
- On remove, show profiles, dependent courses/exercises and active checks, then wait for confirmation. Confirmed removal blocks new runs. Active runs keep their pinned version until they finish or the learner explicitly stops them; then remove the profile from available environments. Preserve conditions, drafts, attempts, scores and progress. Leave shared or foreign images intact; a compatible reinstallation can restore availability without changing past work.
- **Design question:** How does the panel show actual availability for the affected exercise? No full screen is assigned in the [screen inventory](../screens.md#requirements-with-an-interface-and-no-screen). Language administration stays in chat.

## Dependencies

- Blocking: [Choose and install the optional execution build](31-execution-build-consent.md) — consumes saved execution consent, the allowed installation path and profile readiness.
- Integration: [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md) owns the dependent code-step unavailable state; this task delivers an accurate readiness change without owning that recovery UI.

## Acceptance Criteria

- [ ] Adding a language requires an authorized install and a successful check. If no compatible profile exists, the learner sees the limitation and a separate enhancement choice; existing profiles stay intact.
- [ ] Removal lists affected work and active checks, and changes availability only after confirmation.
- [ ] Confirmed removal blocks new runs and removes the profile only after pinned runs finish or are explicitly stopped; saved work and shared resources stay intact.
- [ ] The panel shows actual compatibility/availability and has no install or administration form.

## Testing

Use `pnpm run test` for consent, missing or failed profiles, and removal during a fixture run that finishes normally or is explicitly stopped. On an authorized disposable stand, verify an agreed compatible profile and owned-only cleanup with harmless fixtures, not personal courses.

## Out of Scope

The unavailable-runner recovery screen and three-OS verification belong to [Handle an unavailable runner and resource limits](33-runner-unavailable-limits.md) and [Run the execution build on macOS, Linux and Windows](37-platforms-updates.md). A new runner contract or editor grammar beyond the agreed support is separate work.
