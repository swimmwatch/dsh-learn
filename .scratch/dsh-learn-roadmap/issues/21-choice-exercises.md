# 21: Answer single and multiple choice exercises

**Stage:** Stage 3: exercises, scores and attempts

**What to build:** Single and multiple choice exercises show their condition, accept an answer, are checked by rules, and show result, feedback and the retained selection after errors.

**Blocked by:** 11

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9 (lines 316–317), §9.1 (lines 318–334), §9.2 (lines 353–367); PRD §11 scenarios 7 (line 432); `.scratch/dsh-learn/stepik-task-types-reference.md`; [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** CHOICE, C-03

**Owns:** PRD §9, §9.1; scenarios 7; screens CHOICE, C-03

**Shares:** PRD §9.2

**Depends on:** Steps of Task 08, progress of Task 11.

**Out of scope:** Attempt limits (Task 24).

**Tickets:** about 5.

- [ ] Rules check the answer; ordinary chat changes no score (scenario 7).
- [ ] Maximum, scoring and success condition are visible before submitting.
- [ ] Required, incorrect, check-failed, pending and recovery states match their screens.
- [ ] A technical failure spends no attempt.
