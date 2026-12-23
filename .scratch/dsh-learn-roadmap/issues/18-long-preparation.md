# 18: Follow long preparation and its errors

**Stage:** Stage 2: course creation by the agent

**Blocked by:** 17

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §7.4 (lines 221–232)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §7.4

**Tickets:** about 3.

## Context

Analysis and preparation may outlast a chat or DSH process. PRD §7.4 requires recoverable operation state, not a fictional percentage or an always-open conversation.

## Goal

Let the learner inspect, stop and return to long material analysis or module preparation without duplicate modules, loss of prepared work or a false Ready result.

## Scope

- Before start identify the scope and available cost estimate, or say no reliable estimate exists; name the selected module for preparation. Report In progress, Stopped, Error and Ready, available actual cost data, and the applicable continuation/retry. Do not promise exact price, finish time or made-up completion percent.
- For both long material analysis and module preparation, show actual status, allow the learner to stop and return, and keep prepared content available, even after chat closure or DSH restart. Explain errors and offer retry of unfinished portions. Repeat preparation must not duplicate a module; partial preparation cannot make a module Ready.
- Open questions: Where does the learner view status, stop or resume in the chosen chat, and is any status visible in the panel? [The screen map](../screens.md#requirements-with-an-interface-and-no-screen) lists no panel design for this. What verified operation-state, cancellation, recovery and cost contracts exist? Do not assume disabling a plugin aborts model requests.

## Dependencies

Blocking: [Prepare a module when the learner starts it](17-prepare-module.md) supplies the explicitly started operation, unfinished work and checked publication boundary used for recovery.

## Acceptance Criteria

- [ ] Before start the learner sees scope and available estimate or its absence; after start they see the actual status, applicable action and available actual cost data.
- [ ] During both long material analysis and module preparation, the learner can see status, stop the operation and return after closing chat or restarting; prepared work remains available and repeated preparation does not create a duplicate module.
- [ ] Failure states show the reason and unfinished scope, permit a targeted retry and never report a partial module as Ready.

## Testing

Use deterministic operation fixtures for learner stop, restart and interrupted checkpoints. On the disposable worker stand, check status, stop, closing and reopening chat, and resume/retry for both operations; include a failed required module check. Confirm the status presentation against the owner's decision and run `pnpm run check`.

## Out of Scope

Plan revisions belong to [Task 19](19-plan-changes.md); decisions about partially read material belong to [Task 39](39-unread-parts.md).
