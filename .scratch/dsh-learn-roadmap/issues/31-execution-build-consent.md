# 31: Choose and install the optional execution build

**Stage:** Stage 4: practice with code execution

**What to build:** During onboarding the agent asks about formats that need the execution engine; on consent it installs the build with the server and the base Python, Go and TypeScript environments and checks each; on refusal nothing is installed and no such exercises are generated.

**Blocked by:** 03, 14

**Status:** needs-triage

**Sources:** [PRD](../../dsh-learn/prd.md) §9.1.1 (lines 335–352); PRD §11 scenarios 23 (line 448), 27 (line 452); [technical design](../../dsh-learn/technical-design.md) §5 (lines 169–188), §5 › Выбор при онбординге и установка сборки (lines 189–198), §5 › Выбор пользователя отдельно от готовности среды (lines 199–214), §5 › Связь с онбордингом нового курса (lines 237–244), §3 (lines 43–58), §10 (lines 360–378)

**Designs:** none: this Task has no panel screen.

**Owns:** PRD §9.1.1; TD §5, §5 › Выбор при онбординге и установка сборки, §5 › Выбор пользователя отдельно от готовности среды, §5 › Связь с онбордингом нового курса; scenarios 23, 27

**Shares:** TD §3, §10

**Depends on:** Server decisions of Task 03, onboarding of Task 14.

**Out of scope:** Running code (Task 32).

**Tickets:** about 5–6.

- [ ] Consent installs the build and each declared language passes a real readiness check (scenario 23).
- [ ] Refusal installs nothing and generates no executable exercises, even with Docker present (scenario 27).
- [ ] No answer is not consent.
- [ ] The choice is stored apart from readiness.
