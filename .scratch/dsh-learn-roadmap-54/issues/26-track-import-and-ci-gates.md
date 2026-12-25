# 26: Trace native verification through existing import and CI gates

**Disposition:** Evidence-only — Task 54, checks produced by 01, 02, 11 and 12; Task 61 remains the architecture owner.

**Status:** needs-triage

**Execution:** Not a Task 54 implementation ticket. Deferred work is scheduled by the named owner; evidence-only items are checked against the named tickets, not implemented twice.

**Depends on:** Existing import rules, node project discovery, full `check`, packed archive check and real three-OS process tests.

**Design:** New screen groups, state IDs, components and snapshots: N/A; later owners retain their own screen inputs.

## DSH Learn adaptation

Keep service dependencies structural, native dependencies actually used, and production limits and coverage floors unchanged. No extra CI or lint framework.

## Verifiable result

- [ ] Link full check and archive output, discovered Host tests and actual Linux/macOS/Windows process results; a build on another OS does not qualify as lock evidence.

Group 1 Standards review follow-up: compare coverage floors against the measured increase from the lock tests and update the thresholds and their documentation as a separate bounded change. Do not lower existing floors or alter the CI matrix. This is separate from pending platform results.

## Pinned references

- [Project conventions](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/AGENTS.md)
- [Project verification conventions](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/docs/engineering/go.md)
- [Dependency direction checks](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/docs/engineering/imports.md)
- [Coverage evidence](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/docs/engineering/test-traceability.md)
