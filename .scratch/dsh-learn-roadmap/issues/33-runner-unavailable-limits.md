# 33: Handle an unavailable runner and resource limits

**Stage:** Stage 4: practice with code execution

**Blocked by:** 32

**Status:** needs-triage

**Sources:** PRD §11 scenarios 26 (line 451); [technical design](../../dsh-learn/technical-design.md) §7 (lines 287–301), §7 › Граница доверия результата (lines 302–309); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** CODE-UNAVAILABLE

**Owns:** TD §7, §7 › Граница доверия результата; scenarios 26; screens CODE-UNAVAILABLE

**Tickets:** about 4–5.

## Context

An enabled environment can be missing, removed or broken. That is not refusal, poor learner performance or proof that a grade is safe to trust. The demonstration runner is not evidence of production isolation.

## Goal

Keep executable practice and its results bounded by the approved isolation policy; show a recoverable, ungraded unavailable state when a check cannot safely run.

## Scope

- A missing server, removed/incompatible language or failing environment keeps the draft, previous results and consent. With saved consent, report the cause and offer restoration; installation or changes require separate approval. Keep other material usable, with no silent changes to the course, language or tests.
- Use the approved runner boundary: the plugin Host controls access to the local server; an archive or generated task grants no installation, network, host-file or secret access. Keep execution network access closed by default; any exception requires an explicit owner decision. Enforce CPU, memory, process, file/disk, wall-clock, output and report limits in the approved non-privileged environment. On timeout or cancellation, stop the owned execution and report cleanup failures.
- Verify host isolation and the trusted grading boundary before enabling learner Run/Submit for untrusted submissions. Use the prerequisite's approved isolation, per-profile limits and cause classification. Unresolved controls keep the gate closed; prototype values are not product limits.
- Use `CODE-UNAVAILABLE` for this state; the 640 px state is `6355b972-e08b-8059-8008-f1051e8c05f7` and the desktop program-hidden state is `f8154918-27cf-80ee-8008-f1980f3eb400` in the [state index](../../design-preparation-2026-11-17/handoff-state-index.json).

## Dependencies

- Blocking: [Run and submit code in the panel](32-run-submit-code.md) — consumes the code step, immutable submission and diagnostic/result boundary.
- Inherited: [Close the open questions of the execution server](03-execution-server-design.md) — consumes the selected threat model, trusted runner/test policy and limits under which execution can be accepted.

## Acceptance Criteria

- [ ] Technical unavailability with consent shows the cause and offers restoration without installing or changing anything automatically; the draft, attempt count, previous grades and consent stay intact.
- [ ] Configured time, memory, process, file and output limits and cancellation stop the owned execution; cleanup cannot remove unrelated resources.
- [ ] Before enabling untrusted learner submissions, verify effective host isolation, default-denied execution networking and trusted grading; an invalid or untrusted result cannot change scores.

## Testing

Use `pnpm run test` for unavailable states, classification and restoration offers with fixture statuses and invalid report fixtures. On an authorized isolated stand use only harmless, bounded fixtures to verify the configured limits, isolation policy and owned-only recovery. No production service or learner data is a test target.

## Out of Scope

Selecting and managing installed languages belongs to [Add and remove languages through the agent](35-languages-add-remove.md); confirming the same guarantees on all target platforms belongs to [Run the execution build on macOS, Linux and Windows](37-platforms-updates.md).
