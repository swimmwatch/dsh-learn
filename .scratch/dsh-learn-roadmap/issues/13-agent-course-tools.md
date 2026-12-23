# 13: Give the agent tools to read and change courses

**Stage:** Stage 2: course creation by the agent

**What to build:** In the current chat the agent lists the library, reads a course's structure and progress, and writes or deletes course content through the plugin's tools and skill, never through panel forms.

**Blocked by:** 01, 02, 05

**Status:** needs-triage

**Sources:** PRD §11 scenarios 13 (line 438); [technical design](../../dsh-learn/technical-design.md) §4.3 (lines 142–168), §4 (lines 86–113)

**Designs:** none: this Task has no panel screen.

**Owns:** TD §4.3

**Shares:** TD §4; scenarios 13

**Depends on:** Interfaces of Task 01, library of Task 05.

**Out of scope:** Onboarding and generation (Tasks 14–17).

**Tickets:** about 4–5.

- [ ] The agent lists courses and reads a course's structure through the tools only.
- [ ] Writes go through the storage of Task 02 and appear in the panel.
- [ ] The panel gets no creation or onboarding controls (scenario 13).
