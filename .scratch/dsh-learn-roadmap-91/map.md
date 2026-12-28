# DSL-91 ticket map

[Task](../dsh-learn-roadmap/issues/91-group-test-policy.md) · [Approved specification](spec.md), `f8df785efc840b40a8fa52b15c01ce817be84d31`. Two documentation tickets, one parallel group. PRD §11 scenarios, screen groups, state IDs, board paths and board details: none assigned ([traceability](spec.md#L74-L76)).

| Group | Ticket | Blocked by | Complete result | Exclusive implementation writes |
| --- | --- | --- | --- | --- |
| 1 | [01 — Define the verification rule, local lock and evidence examples](issues/01-define-verification-rule.md) | None | One rule determines which check runs, where it runs, and when its receipt is valid; the worker recipe and four examples apply it without changing the gates | [WORKFLOW.md](../../WORKFLOW.md), [task-runs.md](../../docs/agents/task-runs.md) |
| 1 | [02 — Apply the verification rule at ticket, review and refactoring handoffs](issues/02-align-verification-handoffs.md) | None | No handoff, self-check or review prompts a duplicate suite; route-specific review and completion obligations remain | [larger-task-texts.md](../../docs/agents/larger-task-texts.md), [ticket-self-check](../../.agents/skills/ticket-self-check/SKILL.md), [implement](../../.agents/skills/implement/SKILL.md), [refactoring.md](../../docs/agents/refactoring.md), [refactoring-checklist.md](../../docs/agents/refactoring-checklist.md) |

Both tickets may start from the approved spec. Ticket 01 owns the existing `WORKFLOW.md#required-checks` section and its route links, and adds `Full local check` before `Checks while CI is off` in the run commands. Ticket 02 links to the existing `#required-checks` anchor, which stays stable, so it can verify its route changes independently. The spec fixes the interface: focused ticket and review evidence, then one locked aggregate on the corrected integrated result, then the existing final gate with only explicitly applicable receipt reuse. There is no ticket-to-ticket write dependency. Each implementer writes only its owned files and its own ticket evidence. Keep the four examples with the run commands rather than creating a separate document or a verification-only third ticket.

## Inventory and acceptance coverage

Use the [pinned Preparation inventory](../dsh-learn-roadmap/issues/91-group-test-policy.md#L75-L90) as the baseline. Ticket 01 distinguishes the workflow summary and final CI substitute from repeat runs; agent rules, contributor commands, runner config and actual check scripts are evidence, not other write targets. Ticket 02 removes or redirects the duplicate ticket, pre-review group, review checklist and self-check instructions; the refactoring and small-Task routes retain their actual obligations.

| [Specification criterion](spec.md#L58-L64) | Proof in the plan |
| --- | --- |
| 1 — Inventory and one rule | 01: normative rule and retained gates; 02: each conflicting consumer is reconciled. |
| 2 — Relevant seams and witnesses | 01: focused and mixed-seam examples with checked-in witnesses and actual receipts; 02: handoff and self-check request the same evidence. |
| 3 — Corrected group and final gates | 01: stage ownership, base/candidate and evidence reuse, archive and local CI substitute; 02: one group review, targeted rechecks and the preserved final review. |
| 4 — Worker-local exclusion and failure evidence | 01: one path around the whole `pnpm run check`, automatic wait and release, and actual outcome records; 02: coordinator-only aggregate handoff with no per-ticket or reviewer lock. |
| 5 — Four examples and verification | 01: actual focused command evidence and the four scenarios; 02: checks its own route text. The coordinator checks integrated consistency and owns the required group and final verification, not a third ticket. |

For DSL-91 itself, the owner's instruction takes precedence over the old per-ticket aggregate wording: use only relevant focused checks in ticket, review and finding recheck, and no separate pre-review group aggregate. Integrate both tickets, review the group against the approved spec and inventory, address findings, and verify only those corrections before one locked `pnpm run check` on the corrected group. Preserve the final review and the required checks on the final resolved candidate with fresh `origin/main`, including the existing Linux CI substitute and its package and commit/PR checks. Use the same lock only around the aggregate stage when one is required. Reuse an exact passing receipt only as the spec permits and preserve failed, unrun and superseded results separately. The policy does not alter other ongoing Task runs before merge.

## Not in this Task

- Product scenarios, screens, plans for other Tasks, product or lasting stands, browser and live-model checks, deployment and releases. Keep the existing offline helper project in the aggregate.
- Test-suite profiling, changes to the coverage floors or worker defaults, a new test seam, scheduler, executable lock helper or dependency, or changes to the portable aggregate command and GitHub CI. If evidence shows an executable project change is necessary, bring the exact owned gap to the coordinator before widening the plan; do not add a test that just searches prose.
- Work on other branches, worktrees, issues or cards. This Cut publishes only the map and tickets; it does not implement or verify the final gates.
