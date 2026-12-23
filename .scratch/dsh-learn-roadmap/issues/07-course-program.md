# 07: Navigate a course's program in any order

**Stage:** Stage 1: reading a course with saved progress

**What to build:** The learner opens the program of modules, lessons and steps, opens any prepared lesson in any order, and sees program loading and navigation errors.

**Blocked by:** 05

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §7.2 (lines 199–204), §3 (lines 54–70); PRD §11 scenarios 4 (line 429); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** NAV-PROGRAM, NAV-LOAD, NAV-ERROR, C-11

**Owns:** PRD §7.2; scenarios 4; screens NAV-PROGRAM, NAV-LOAD, NAV-ERROR, C-11

**Shares:** PRD §3

**Depends on:** Library of Task 05.

**Out of scope:** Step content (Tasks 08–10).

**Tickets:** about 4.

- [ ] Any lesson of a prepared module opens without completing earlier ones (scenario 4).
- [ ] A prepared future module is reachable without the previous module being passed.
- [ ] Program, loading and navigation error states match their screens.
