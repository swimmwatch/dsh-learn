---
name: ticket-self-check
description: "Compare a finished ticket with the rules it cites, rule by rule, before review. Use when an implementer subagent is about to report its ticket done, or after corrections from a review."
---

Reviews of DSH Learn mostly find a rule that the ticket cited and the code missed. Find it first.

1. **List the rules.** Open every section, rule ID and acceptance criterion that the ticket cites and write one row for each statement the code must obey. Include the refusals, limits and order of steps in those sections. Done when every citation of the ticket has at least one row.
2. **Fill the rows.** Name the place in the code and the test that fails without it.

   | Rule | Code | Test |
   | --- | --- | --- |
   | COURSE-87, two DSH profiles do not see each other's courses | `storeDirectory` in `profile-store-lock.ts` | `the Host remains mounted without a store for invalid or conflicting profiles` |

   A row without code is missing work: build it test-first. A row without a test gets one.
3. **Try the neighbours.** For each input of ours, check the cases its rule names: absent, damaged, newer version, foreign owner, alias, repeated call, late cancellation. Add a row for each one the rule names and the code does not handle.
4. **Screens.** For a ticket with screens add one row per detail of its boards and one per control and transition, by [design acceptance](../../../docs/agents/design-acceptance.md#what-has-to-match). The cell `Test` names the pair of pictures or the test. A difference is corrected or asked about, never only noted.
5. **Cut.** Remove each test that fails [What to test](../../../AGENTS.md#what-to-test): it would change no file of ours.
6. **Record.** Put the table into the Comments of the ticket, run `pnpm run check` once and report done. Done when every row has all three cells.
