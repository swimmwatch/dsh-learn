# 25: Pass a course by its score threshold

**Stage:** Stage 3: exercises, scores and attempts

**What to build:** A course has a score threshold; reaching it gives a formal pass mark shown apart from material progress; changing it shows its consequences before applying.

**Blocked by:** 24

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.4 (lines 378–389), §10 (lines 405–421); PRD §11 scenarios 9 (line 434), 17 (line 442)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §9.4; scenarios 9, 17

**Shares:** PRD §10

**Depends on:** Attempts of Task 24.

**Out of scope:** Best or last result (Task 26).

**Tickets:** about 3–4.

- [ ] Reaching the threshold gives the pass mark even below 100 % progress, both shown apart (scenario 17).
- [ ] A threshold change shows its consequences and applies after confirmation (scenario 9).
- [ ] The rule change keeps history.
- [ ] The agent proposes the threshold when the course is created, and a course without practice of positive score weight is not accepted (PRD §9.4).
