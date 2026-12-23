# 04: Practice with code execution

**What to build:** With the learner's consent the agent installs the optional build with the execution server and the base Python, Go and TypeScript environments, adds and removes languages on request, and executable exercises are checked by real runs; without consent nothing is installed and the course keeps its other practice.

**Blocked by:** 03

**Status:** needs-triage

**Covers:** PRD §9.1 (executable checks); PRD §11 scenarios 23–28, 29 (environment side) and 30. Technical design §3, §3.1, §3.2 (installed build, host OS and containers, portability), §5 (language profiles and installation), §6 (check cycle with the server), §7 (resource limits and security), §9 (licences and updates of the runner), §10 (integration acceptance).

- [ ] The listed scenarios pass the product check on the stand; the three-OS parts of scenario 30 and technical design §10 item 13 are checked on each OS or reported as blocked for that OS.
