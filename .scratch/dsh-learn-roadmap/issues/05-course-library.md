# 05: See the course library in the panel

**Stage:** Stage 1: reading a course with saved progress

**What to build:** The DSH Learn panel shows the profile's course library with the All, In progress and Completed lists, their loading, empty, error and next-page states, and the request-status overlay, from courses stored as Task 02 decided.

**Blocked by:** 01, 02

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §3 (lines 54–70), §8 (lines 233–238), §8.1 (lines 239–265), §8.3.1 (lines 280–289); PRD §11 scenarios 13 (line 438); [technical design](../../dsh-learn/technical-design.md) §4 (lines 86–113), §8 (lines 310–317); [screens](../screens.md) of the groups below, [DESIGN.md](../../../DESIGN.md) tokens and components, [design package](../../design-remaining-2084/coding-agent-current/README.md)

**Designs:** LIB-LIST, LIB-LOAD, LIB-ERROR, REQ-STATUS, C-01, C-02, C-05, C-08, C-10

**Owns:** PRD §3, §8, §8.1, §8.3.1; scenarios 13; screens LIB-LIST, LIB-LOAD, LIB-ERROR, REQ-STATUS, C-01, C-02, C-05, C-08, C-10

**Shares:** TD §4, §8

**Depends on:** Panel skeleton, interfaces of Task 01, storage of Task 02.

**Out of scope:** Course page (Task 06); creation by the agent (Task 13 on).

**Tickets:** about 5–6.

- [ ] A course stored in the agreed format appears in the right list on the stand.
- [ ] Loading, error and next-page states match their screens at 300, 480 and 640 px in light and dark.
- [ ] The panel has no forms or buttons for creation, onboarding or diagnostics (scenario 13).
- [ ] axe-core reports no violation.
