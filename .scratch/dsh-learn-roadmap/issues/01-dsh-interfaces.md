# 01: Verify the DSH 0.3.0-rc.4 interfaces the plugin builds on

**Stage:** Stage 0: design decisions

**Blocked by:** None (can start immediately).

**Status:** needs-triage

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD](../../dsh-learn/prd.md) §13 (lines 469–482); [technical design](../../dsh-learn/technical-design.md) §1 (lines 8–19), §2 (lines 20–42), §4 (lines 86–113), §4.1 (lines 114–130), §4.2 (lines 131–141), §4.3 (lines 142–168), §11 (lines 379–387); `README.md` "Verified host interfaces"; `src/client/host-types.ts`; installed packages under `/opt/dsh-worker/current/app/node_modules/@deepseek-ai/`

**Designs:** none: this Task has no panel screen.

**Owns:** PRD —; TD §1, §2, §4, §4.1, §4.2

**Shares:** PRD §13; TD §4.3, §11

**Tickets:** about 3.

## Context

The existing plugin is a placeholder tab, not a course implementation. [The README](../../../README.md#verified-host-interfaces) records what the skeleton proved on the stand; TD §4.2–§4.3 cite older Harness versions and are not evidence for the target pair.

## Goal

Give panel, agent-tool and quote implementers a versioned technical-design reference that distinguishes verified public interfaces from gaps.

## Scope

- Use installed public declarations and implementation for DSH `0.3.0-rc.4` and Better Sidebar `0.36.0`. Record the supported client registration, injection, session scope, preferences and disposal; keep Host and browser responsibilities distinct. Distinguish the execution mini-MVP from proof of the plugin contract.
- Trace authenticated resource HTTP, purpose-specific REST, native RPC and streams to their public registration, authorization and reconnect boundaries. A course ID does not substitute for authorization; chat and panel course selection are independent. Identify the supported agent tool, bundled skill and instruction registration paths, and what the current chat can discover under its configured scope.
- Verify how the plugin can edit the current chat **draft** without sending or switching chats. Map each unverified contract to the Task and integration it blocks: tab, Host/client transport and reconnect for [Task 05](05-course-library.md); agent registration, discovery and invocation for [Task 13](13-agent-course-tools.md); current-chat draft editing for [Task 41](41-quote-step.md). A documented gap does not authorize the affected integration or its stand acceptance.
- Open questions: Which registrations and transport contracts in the older TD evidence still apply to this pair? What remains to verify for process rights and transport/authentication of the separate runner (TD §11 bullet 2), and which later Task needs that evidence?

## Dependencies

None. The placeholder and its existing stand evidence are the baseline.

## Acceptance Criteria

- [ ] Every interface claim in TD §2 and §4–§4.3 cites an installed file and line for the relevant version, or is marked unverified.
- [ ] TD §11 bullet 2 records a sourced decision or maps each unresolved item to the consuming Task and blocked integration, including process control for [Task 31](31-execution-build-consent.md) and Host-to-runner transport/authentication for [Task 32](32-run-submit-code.md).
- [ ] The library tab, agent capabilities and quote-to-draft consumers each have a sourced contract or an explicit gap naming the integration that remains blocked.

## Testing

Cross-check the design against installed public exports, the README's verified interfaces and the narrow client types; compare design claims with existing stand evidence. This document Task does not require active-host, application or stand tests.

## Out of Scope

Code changes are excluded. [Decide how course content and learning state are stored](02-course-storage-design.md) owns storage design; [Close the open questions of the execution server](03-execution-server-design.md) owns runner policy.
