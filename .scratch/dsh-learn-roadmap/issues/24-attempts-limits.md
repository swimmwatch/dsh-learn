# 24: Limit and count attempts

**Stage:** Stage 3: exercises, scores and attempts

**What to build:** Attempts are counted per exercise, the limit can change without deleting history, and a technical failure spends no attempt.

**Blocked by:** 21

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.3 (lines 368–377), §10 (lines 405–421); PRD §11 scenarios 8 (line 433)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §9.3; scenarios 8

**Shares:** PRD §10

**Depends on:** Exercises of Task 21.

**Out of scope:** Thresholds (Task 25).

**Tickets:** about 3.

- [ ] Changing the limit keeps the history (scenario 8).
- [ ] A technical failure spends no attempt.
- [ ] Attempt history is read-only in the panel.
