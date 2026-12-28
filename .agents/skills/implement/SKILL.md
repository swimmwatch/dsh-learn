---
name: implement
description: "Implement a piece of work based on a spec or set of tickets."
disable-model-invocation: true
---

Implement the work described by the user in the spec or tickets.

If the user passes a ticket reference, fetch it from the issue tracker and state its title before starting. If the reference is ambiguous, ask.

Call the Skill tool with "tdd" where possible, at pre-agreed seams.

Run typechecking and single test files regularly. Run the full test suite once at the end, except on a DSH Learn Task: follow [Required checks](../../../WORKFLOW.md#required-checks) for its handoff to review.

Once done, call the Skill tool with "code-review" to review the work.

Commit your work to the current branch.
