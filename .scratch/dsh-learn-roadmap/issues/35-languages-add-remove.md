# 35: Add and remove languages through the agent

**Stage:** Stage 4: practice with code execution

**What to build:** The learner asks the agent to add a compatible language or remove one; adding becomes available only after a checked install; removing shows affected exercises and waits for confirmation.

**Blocked by:** 31

**Status:** needs-triage

**Sources:** PRD §11 scenarios 24 (line 449), 25 (line 450); [technical design](../../dsh-learn/technical-design.md) §5 › «Добавь язык» через агента (lines 245–252), §5 › «Удали язык» через агента (lines 253–261)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §5 › «Добавь язык» через агента, §5 › «Удали язык» через агента; scenarios 24, 25

**Depends on:** Execution build of Task 31.

**Out of scope:** Platforms (Task 37).

**Tickets:** about 4.

- [ ] A language is available only after a successful check (scenario 24).
- [ ] Removal lists affected exercises and waits for confirmation (scenario 25).
- [ ] Old attempts, scores, progress and code stay.
- [ ] The panel gets no install form.
