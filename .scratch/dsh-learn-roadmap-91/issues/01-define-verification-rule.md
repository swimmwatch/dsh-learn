# 01: Define the verification rule, local lock and evidence examples

**What to build:** A Task coordinator can tell which result is needed at each stage, run the full check without overlapping another local DSH Learn aggregate, and demonstrate why the selected evidence is enough without skipping the final merge gates.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

**Designs:** Not applicable. No PRD §11 scenario, screen or state IDs, board paths or board details.

## Inputs at the approved spec pin

- [Spec §Implementation Decisions](../spec.md#L31-L36), [§Testing Decisions: lock and examples](../spec.md#L42-L56) and [criteria 1–5](../spec.md#L58-L64); [Task scope](../../dsh-learn-roadmap/issues/91-group-test-policy.md#L33-L37), [Preparation: existing commands and gates](../../dsh-learn-roadmap/issues/91-group-test-policy.md#L79-L81) and [reuse and lock decisions](../../dsh-learn-roadmap/issues/91-group-test-policy.md#L89-L90).
- [Workflow: larger route integration](../../../WORKFLOW.md#L133), [small route and required checks](../../../WORKFLOW.md#L149-L155), [review](../../../WORKFLOW.md#L161-L169), [receipts](../../../WORKFLOW.md#L181-L182) and [merge](../../../WORKFLOW.md#L186-L199); [run commands: local CI substitute and merge](../../../docs/agents/task-runs.md#L69-L105).
- [What to test](../../../AGENTS.md#L68-L78), [focused guidance](../../../README.md#L35-L37), [manifest commands](../../../package.json#L20-L28), [runner floors](../../../vitest.config.ts#L5-L12) and [project selection](../../../vitest.config.ts#L33-L39); [CI aggregate](../../../.github/workflows/check.yml#L16-L34), [archive](../../../.github/workflows/check.yml#L42-L56) and [commit and PR checks](../../../.github/workflows/check.yml#L79-L107). These definitions stay unchanged.
- [Tooling generation witnesses](../../../tests/tooling/storage-generation.test.ts#L211-L220), [storage preservation boundary](../../../tests/integration/storage-generation.test.ts#L133-L171) and [ownership/layout refusals](../../../tests/integration/storage-generation.test.ts#L192-L216); [Task 87's measured command and actual result](../../dsh-learn-roadmap-87/issues/08-verify-comparable-results.md#L34-L46).

## Expected changes and verification

- [WORKFLOW.md](../../../WORKFLOW.md): keep the single policy at the existing `Required checks` anchor; make its minimal route and merge references agree. Keep the workflow's approvals and required gates. Inventory which existing instructions are group and final gates rather than extra per-ticket duties.
- [task-runs.md](../../../docs/agents/task-runs.md): add `Full local check` immediately before `Checks while CI is off`; place the short examples with the recipe. In the existing local CI substitute and post-merge guidance, use that recipe where the aggregate is due, not around the rest of the final gate.
- Estimated change: two documentation files, roughly 70–130 changed lines, no executable changes. Validate changed rule links, whitespace and shell snippets without executing a full example. The exact focused selection and result may be shown with a clearly attributed matching record, such as Task 87's measured receipt. If a changed example needs a new targeted run to establish what it selects, name the affected example and owned behavior, run only the selected existing file, and record its actual result. Do not rerun an equivalent test solely to refresh an example. No extra lock probe suite or test that searches prose.

## Acceptance criteria

- [ ] One normative workflow rule assigns focused checks to ticket/review work, one aggregate to the corrected integrated group after review and targeted rechecks, and the unchanged required final gate to the resolved candidate. Source references distinguish removed repeat instructions from retained obligations.
- [ ] The worker recipe uses the installed blocking `flock` and the single per-user, per-repo path in the spec around only the complete aggregate for group, final substitute and a required post-merge aggregate. It waits once and releases on exit, including failure, without a new Dot or owner turn. Keep the lock file in place, report inability to use it as blocked, and keep focused checks, package and other final stages and CI outside the lock.
- [ ] The fresh-base and pushed-head checks, package policy, unconditional package step of the local CI substitute, frozen install, commits, current PR title and changelog checks and post-merge tree verification remain. The reuse example identifies exact head, applicable base, command, scope and inputs and explains why base/head/content or applicable metadata changes invalidate the affected check.
- [ ] Four concise examples cover a focused ticket, a mixed-seam change, a corrected integrated group and an updated merge candidate. For each focused selection identify the owned behavior, the file that would change on failure, why the selected test file observes it and when a consumer test is warranted. Show exact command and actual attributed output and exit, keep unique safety and failure evidence, and distinguish failed, unrun and superseded results without passing off old evidence as a new run.

## Comments

- 2026-12-28 — Planned in group 1; focused documentation and example verification only. The coordinator owns the aggregate after integration and review corrections and the applicable final gate.
