# 26: Count the best or the last result and continue

**Stage:** Stage 3: exercises, scores and attempts

**What to build:** A course counts the best or the last result; continuation screens show the retained result, and a wrong retry under "last" removes completion while history stays.

**Blocked by:** 25

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.4 (lines 378–389), §9.5 (lines 390–404); PRD §11 scenarios 18 (line 443), 14 (line 439); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** CONTINUE

**Owns:** scenarios 18; screens CONTINUE

**Shares:** PRD §9.4, §9.5; scenarios 14

**Depends on:** Thresholds of Task 25.

**Out of scope:** Open work (Tasks 27–29).

**Tickets:** about 4.

- [ ] Under "last" a wrong retry removes step completion; under "best" success stays; history stays (scenario 18).
- [ ] A partial score without the criterion does not complete the step (scenario 14).
- [ ] Continuation and next-step loading states match their screens.
