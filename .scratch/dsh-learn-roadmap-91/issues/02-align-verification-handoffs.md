# 02: Apply the verification rule at ticket, review and refactoring handoffs

**What to build:** An implementer, reviewer or refactoring coordinator can follow each existing handoff without being told to rerun an aggregate at ticket level or before review, while keeping independent witnesses and all required reviews and completion checks.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Designs:** Not applicable. No PRD §11 scenario, screen or state IDs, board paths or board details.

## Inputs at the approved spec pin

- [Spec §Implementation Decisions](../spec.md#L29-L36) and [criteria 1–5](../spec.md#L58-L64); [Task scope](../../dsh-learn-roadmap/issues/91-group-test-policy.md#L31-L37) and [prepared duplicate-rule inventory](../../dsh-learn-roadmap/issues/91-group-test-policy.md#L75-L83).
- [Larger implementation text](../../../docs/agents/larger-task-texts.md#L23-L35); [ticket self-check](../../../.agents/skills/ticket-self-check/SKILL.md#L8-L19); [small-Task implementation handoff](../../../.agents/skills/implement/SKILL.md#L9-L17) and [small-Task route](../../../WORKFLOW.md#L149-L155); [review rule](../../../WORKFLOW.md#L161-L169) and [review skill baseline](../../../.agents/skills/code-review/SKILL.md#L34-L41).
- [Refactoring: second pass](../../../docs/agents/refactoring.md#L16-L21), [parallel route](../../../docs/agents/refactoring.md#L33-L38) and [finding gate](../../../docs/agents/refactoring.md#L56-L68); [checklist reader instruction](../../../docs/agents/refactoring-checklist.md#L3-L9), [test items](../../../docs/agents/refactoring-checklist.md#L77-L84) and [What to test](../../../AGENTS.md#L68-L78).

## Expected changes and verification

- [larger-task-texts.md](../../../docs/agents/larger-task-texts.md): change only `/implement-spec` ticket handoff, group sequence and review correction wording. [ticket-self-check](../../../.agents/skills/ticket-self-check/SKILL.md): retain rule table and neighbors/screens where applicable; replace the aggregate at report time with focused evidence. [implement](../../../.agents/skills/implement/SKILL.md): qualify the general end-of-work test default for the repository's Task route, without rewriting the generic skill flow.
- [refactoring.md](../../../docs/agents/refactoring.md): align the no-waves handoff and corrected whole-Task result without adding a review wave or changing second-pass and finding obligations. [refactoring-checklist.md](../../../docs/agents/refactoring-checklist.md): adjust “Machine first” so using the checklist does not initiate a separate full or package run; use the route's evidence and keep test items unchanged. Refer to the agreed stable [Required checks anchor](../../../WORKFLOW.md#required-checks), not a copy of the command, lock recipe or reuse policy. The review skill and agent test-value rules are read-only inputs.
- Estimated change: five documentation files, roughly 35–80 changed lines, no executable changes. Verify whitespace, links and the before/after route sequence for each owned document, including the no-finding group, one corrected finding and the no-waves case. Use the existing rule-to-test self-check as appropriate to the docs; no ticket aggregate, new tooling test, or test that searches prose.

## Acceptance criteria

- [ ] Each of the implementation-text aggregate calls and the self-check and checklist collisions is explicitly accounted for against its pinned source. The relevant route instructions refer to the central policy, with no default full suite at ticket work, integration handoff, review or finding recheck, including the small-Task handoff before review.
- [ ] The implementer records the rule-to-test table, smallest relevant owned file/seam and actual focused result; reviewers use matching evidence or targeted rechecks for changed behavior or gaps. Independent expectations and distinct boundary, failure and safety witnesses still apply.
- [ ] The larger route integrates, reviews once, corrects and rechecks findings before the coordinator's aggregate on the corrected result. No pre-review aggregate or fast-forward exemption remains. The final review, existing review disposition and separate mandatory checks are preserved.
- [ ] Parallel refactoring still integrates without waves and gets its existing whole-Task review, corrections and targeted recheck before the corrected whole-Task verification. Milestone second pass and refactoring finding gate remain; checklist use does not start its own package gate.

## Comments

- 2026-12-28 — Planned in group 1 with disjoint writes. Existing workflow anchor and approved spec allow this ticket to start without ticket 01; the coordinator checks the combined route and examples after integration.
