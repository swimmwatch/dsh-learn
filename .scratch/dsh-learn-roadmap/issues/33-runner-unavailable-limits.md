# 33: Handle an unavailable runner and resource limits

**Stage:** Stage 4: practice with code execution

**What to build:** A missing server, removed language or failing environment shows as technical unavailability without spending an attempt, and resource limits stop runaway solutions.

**Blocked by:** 32

**Status:** needs-triage

**Sources:** PRD §11 scenarios 26 (line 451); [technical design](../../dsh-learn/technical-design.md) §7 (lines 287–301), §7 › Граница доверия результата (lines 302–309); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** CODE-UNAVAILABLE

**Owns:** TD §7, §7 › Граница доверия результата; scenarios 26; screens CODE-UNAVAILABLE

**Depends on:** Code steps of Task 32.

**Out of scope:** Language management (Task 35).

**Tickets:** about 4–5.

- [ ] Unavailability spends no attempt and installs nothing automatically (scenario 26).
- [ ] Time, memory, process and output limits stop a solution as TD §7 says.
- [ ] A solution cannot forge a trusted result.
- [ ] Unavailable states match their screens.
