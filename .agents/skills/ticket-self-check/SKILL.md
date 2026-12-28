---
name: ticket-self-check
description: "Compare a finished ticket with the rules it cites, rule by rule, before review. Use when an implementer subagent is about to report its ticket done, or after corrections from a review."
---

Reviews of DSH Learn mostly find a rule that the ticket cited and the code missed. Find it first.

1. **List the rules.** Open every section, rule ID and acceptance criterion that the ticket cites and write one row for each statement the implementation must obey. Include the refusals, limits and order of steps in those sections. Done when every citation of the ticket has at least one row.
2. **Fill the rows.** Name the owned file that would change on failure, the smallest existing observable seam, and the test file and case that prove the rule. Say why the evidence suffices; add a consuming boundary check when the narrower seam cannot prove a changed contract. For a documentation rule, name the document and the focused inspection that proves it.

   | Rule | Code | Evidence |
   | --- | --- | --- |
   | COURSE-87, refuse to open a shared store for an invalid profile or when a conflicting gate already exists | [`storeDirectory`](../../../packages/learn/src/host/storage/profile-store-lock.ts#L20) validates the path; [`attemptProfileStore`](../../../packages/learn/src/host/storage/profile-store-startup.ts#L45) registers the gate. | [Mounted Host boundary](../../../tests/integration/host-service.test.ts#L1006): `the Host remains mounted without a store for invalid or conflicting profiles` checks `not-open`, the unchanged existing gate and release of the lock. |

   For code, build missing behaviour test-first and add a focused test for an owned obligation with no existing witness.
3. **Try the neighbours.** For each input of ours, check the cases its rule names: absent, damaged, newer version, foreign owner, alias, repeated call, late cancellation. Add a row for each one the rule names and the code does not handle.
4. **Screens.** For a ticket with screens add one row per detail of its boards and one per control and transition, by [design acceptance](../../../docs/agents/design-acceptance.md#what-has-to-match). The evidence names the pair of pictures or the test. A difference is corrected or asked about, never only noted.
5. **Cut.** Apply [What to test](../../../AGENTS.md#what-to-test): leave out vendor-only, duplicate and self-fulfilling tests, and keep independent witnesses for distinct regression, boundary, failure and safety cases.
6. **Record.** Follow [Required checks](../../../WORKFLOW.md#required-checks) for focused ticket evidence. Put the table and actual focused results in the ticket Comments, including the command, checked revision and scope, output and exit. Report any gaps or failed checks; report done when every applicable row has evidence.
