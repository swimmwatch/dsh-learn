# Task 63: Ticket plan

[Task](../dsh-learn-roadmap/issues/63-no-restriction-check-on-computers.md) remains `claimed`. The [specification](spec.md) at `59e0131` is approved. Publish this plan for direct reading; do not start implementation on publication.

## Groups in execution order

| Group | Ticket | Depends on | Result |
| --- | --- | --- | --- |
| 1 | [01 Qualify profiles without a local restriction self-check](issues/01-qualify-without-self-check.md) | None; Task 56 is resolved | The runtime, typed client, strict private state, internal contract and own regressions change together. |
| 2 | [02 Separate readiness from release admission in guidance](issues/02-align-readiness-guidance.md) | 01 integrated | The named rules, product-facing contracts and dependent Task documents describe the actual behavior. Both groups go into the same pull request. |

The first ticket has the larger mechanical removal and fixture fallout. Splitting its live changes by protocol layer would require either keeping a second proof path or shipping mismatched peers and state; neither is in scope. Keep the approved behavior together, with focused reads from the named seams. The second ticket depends on the integrated wire/state behavior, not on the native run. Do not count lines or files during implementation.

## Integration and evidence

- Each implementer runs the required offline checks and `ticket-self-check` before reporting. The parent integrates the checked tip; no repeat of the same check for an unchanged fast-forward. Follow the [group route](../../docs/agents/larger-task-texts.md#implement-spec-step-5) if integration changes the tree. Verify the packed output at the Task gate.
- After implementation, run the existing native product case exactly once with one language and harmless controls: typed install, six expected outcomes, `ready`, exact owned cleanup. All alternate paths use substitutes. No stand, native test or implementation during planning.
- Merged milestone baseline `3f564ba`: see `origin/main` roadmap lines 15–19 and Task 64 lines 3–5, 29–32. Task 63 is internal to milestone 1: the final outcome entry should say in at most three lines that nothing new is visible in the panel or chat and point to the verification evidence. Preserve the milestone blockers in Tasks 31 and 35 when aligning them; do not edit the milestone plan.

## Not in this Task

- Installer/onboarding, new operations and UI; no screen groups, state IDs from designs, snapshots or components. Runtime state names are in ticket 01 and the spec.
- Opening LIMIT-18, new restriction evidence for learner trial/submission, platform acceptance, and Rust qualification. Keep Task 56 and its historical evidence unchanged.
- New Docker or product probes, a restriction matrix, changes to actual restrictions or container options, compatibility migration of development state, stand or model work, and unrelated Task or tracker changes.
