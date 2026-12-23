# 03: Close the open questions of the execution server

**Stage:** Stage 0: design decisions

**Blocked by:** None (can start immediately).

**Status:** needs-triage

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1.1 (lines 335–352); [technical design](../../dsh-learn/technical-design.md) §3 (lines 43–58), §3.1 (lines 59–74), §11 (lines 379–387), §3.2 (lines 75–85)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §3, §3.1, §11

**Shares:** PRD §9.1.1; TD §3.2

**Tickets:** about 4.

## Context

PRD §9.1.1 makes the local execution build optional. TD §3–§3.2 and §11 distinguish the Linux/amd64 demonstration from supported macOS, Linux and Windows hosts. Practice consent is not evidence that the runner is ready.

## Goal

Record release decisions and owner questions that the execution Tasks can use without guessing installer, support or security policy.

## Scope

- Define delivery and installer choices for each supported host OS, CPU compatibility, minimum requirements, dependencies and readiness evidence for Python, Go and TypeScript. Linux containers remain the target runtime on all hosts; refusal leaves the main plugin usable and existing system software unchanged.
- Specify policy for trusting runner images and author tests, separation of learner runs from trusted grading, authorized local access, profile resource limits and evidence of isolation. Record operator-visible failure classes and limits without promising unsupported capacity or service levels.
- Define how saved consent differs from readiness, installed profiles and run/results. A saved decline forbids runner use and generation of exercises that need it, even when the runtime is technically ready. A technical failure with saved consent leaves that choice intact; report the cause and offer recovery. Cover how unavailability reaches generation and how interrupted or concurrent environment changes are resolved.
- Open questions: What is the delivery artifact and support matrix per OS and CPU? What approved trust policy, evidence and limits are needed for a profile? How are choice, readiness and recovery recorded? Cross-reference the shared compatibility/transport question in TD §11 bullet 2 rather than assuming it answered.

## Dependencies

None. [Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on](01-dsh-interfaces.md) is a coordination point for SDK and transport evidence, not a blocker for the design decisions of this Task.

## Acceptance Criteria

- [ ] Each TD §11 bullet except bullet 2 has a reasoned decision or an owner question with alternatives.
- [ ] TD §3 and §3.1 distinguish consent, readiness and platform support: a ready runtime does not override a saved decline, and a technical failure does not turn saved consent into decline.
- [ ] The decision record assigns each execution outcome to its consuming roadmap Task: consent/install, run and submit, failures and limits, generated practice, profiles, other executable formats, or platform support.

## Testing

Check a document matrix across macOS, Linux and Windows: decline with a ready runtime, consent with a technical failure, architecture, compatible language and recovery. Trace claims to TD §3–§3.2, §11 and PRD §9.1.1. No product, runner or live-host test applies to this document Task.

## Out of Scope

Implementation of consent and installation, runner use, unavailability handling and dependent generation in Tasks 31–34. Public DSH interface verification belongs to [Task 01](01-dsh-interfaces.md).
