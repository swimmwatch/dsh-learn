# 12: Continue where the learner left off

**Stage:** Stage 1: reading a course with saved progress

**What to build:** After a workspace switch, a restart or a deleted conversation, the course is still there and opens at the last step with its draft answer and the program visibility preference.

**Blocked by:** 07, 11

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §8.3 (lines 274–279), §8.4 (lines 290–295), §8.1 (lines 239–265); PRD §11 scenarios 10 (line 435); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** NAV-RESTORE

**Owns:** PRD §8.3, §8.4; scenarios 10; screens NAV-RESTORE

**Shares:** PRD §8.1

**Depends on:** Program of Task 07, progress of Task 11.

**Out of scope:** Course deletion by the agent (Task 13).

**Tickets:** about 4.

- [ ] Switching the workspace or deleting the conversation keeps the course (scenario 10).
- [ ] Returning restores the place and the draft answer.
- [ ] Program visibility persists across courses and restarts.
- [ ] Navigation-restored states match their screens.
