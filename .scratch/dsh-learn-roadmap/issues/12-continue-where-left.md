# 12: Continue where the learner left off

**Stage:** Stage 1: reading a course with saved progress

**Blocked by:** 07, 11

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.3 (lines 274–279), §8.4 (lines 290–295), §8.1 (lines 239–265); PRD §11 scenarios 10 (line 435); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** NAV-RESTORE

**Owns:** PRD §8.3; scenarios 10; screens NAV-RESTORE

**Shares:** PRD §8.1, §8.4

**Tickets:** about 4.

## Context

PRD §8.1 and §8.3 separate course state from the active workspace, chat and browser page. Deleting a chat does not delete the course or restore the deleted thread.

## Goal

Return the learner to the last open step with progress, any unfinished draft and program visibility intact. Restore access to saved teacher history without switching chats.

## Scope

- Persist the last open step and unfinished answer/code against the course using profile storage. Autosave neither submits nor spends an attempt. Restore access to the saved teacher history if its conversation still exists, leaving chat selection to the learner. Resume the course even if the related conversation is missing or deleted; do not recreate it or its history.
- Restore program visibility as a profile preference across courses and restarts. Use both `NAV-RESTORE` Program 2.1 and 2.2 states at each of 300, 480 and 640 px (six narrow/wide recovery states). The 480 px examples are `6355b972-e08b-8059-8008-f104ef880091` and `6355b972-e08b-8059-8008-f104ef884e5a`; consult the handoff for context and focus on width changes.
- Open question: What fallback is shown when a stored last step no longer resolves, or its draft belongs to a different content version? Do not silently submit or attach a stale draft to a different step.

## Dependencies

- Blocking: [Navigate a course's program in any order](07-course-program.md) supplies stable navigation and selection state; [Mark theory as studied and see progress](11-mark-studied-progress.md) supplies persisted completion and progress.
- Already required upstream: [Decide how course content and learning state are stored](02-course-storage-design.md) supplies the profile store and version/ownership decision used for position and draft recovery. Later answer editors can supply their drafts without blocking this recovery contract.
- Related: [Get help from the AI teacher in the chat](20-teacher-help.md) owns the saved main course conversation policy.

## Acceptance Criteria

- [ ] Switching workspaces or deleting the course chat leaves course content and progress intact (scenario 10).
- [ ] Returning after reload or restart restores the last open step and its unfinished answer without submitting or spending an attempt.
- [ ] Program visibility persists across courses and restarts.
- [ ] Recovered navigation follows Program 2.1 and 2.2 at each of 300, 480 and 640 px.
- [ ] Resume restores access to existing teacher history without switching chats; a missing or deleted conversation is not recreated and does not prevent course resume.

## Testing

Test persistence and recovery with a seeded step and unsent draft. On the disposable worker stand, switch workspaces and restart with an existing saved teacher conversation, then compare with missing and deleted conversation cases. Check active chat, course, draft and the six recovery states; run `pnpm run check`.

## Out of Scope

Course deletion in [Give the agent tools to read and change courses](13-agent-course-tools.md); answer submission in [Answer single and multiple choice exercises](21-choice-exercises.md) and [Run and submit code in the panel](32-run-submit-code.md).
