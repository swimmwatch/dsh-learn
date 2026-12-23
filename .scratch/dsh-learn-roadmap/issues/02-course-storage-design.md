# 02: Decide how course content and learning state are stored

**Stage:** Stage 0: design decisions

**What to build:** The technical design decides which course content lives in Markdown files and which state lives in SQLite, where both live per DSH profile, and how a course survives a workspace switch or a deleted conversation.

**Blocked by:** None (can start immediately).

**Status:** needs-triage

**Route:** document Task ([WORKFLOW.md](../../../WORKFLOW.md#route-larger-task)).

**Sources:** [PRD](../../dsh-learn/prd.md) §8.3.1 (lines 280–289), §8.4 (lines 290–295); [technical design](../../dsh-learn/technical-design.md) §8 (lines 310–317), §8.1 (lines 318–327), §8.2 (lines 328–353)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §8, §8.1, §8.2

**Shares:** PRD §8.3.1, §8.4

**Depends on:** —

**Out of scope:** Code changes; export format (Task 42).

**Tickets:** about 3.

- [ ] TD §8.2 becomes an approved decision with its reason, or a question for the owner with options.
- [ ] The decision names the files and tables Tasks 05, 11 and 12 read and write.
- [ ] PRD §8.3.1 and §8.4 are satisfied by the decision, quoted line by line.
