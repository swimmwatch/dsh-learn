# 23: Trace typed fake and native adapter tests to results

**Disposition:** Evidence-only — Task 54, produced by 13–15 and 11.

**Status:** needs-triage

**Execution:** Not a Task 54 implementation ticket. Deferred work is scheduled by the named owner; evidence-only items are checked against the named tickets, not implemented twice.

**Depends on:** Service-owned repository and write-scope interfaces plus the composed native adapter.

**Design:** New screen groups, state IDs, components and snapshots: N/A; later owners retain their own screen inputs.

## DSH Learn adaptation

Reuse the existing node Vitest, temporary SQLite and built-Host test seams. Track proof rather than add duplicate test code.

## Verifiable result

- [ ] Link fake-port tests showing no DSH or database dependency, adapter tests showing reopened records and typed loss/failure distinctions, and the composed injection check. Record actual test outcomes, not only a green build.

## Pinned references

- [Service fake-repository tests](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/core/services/tests/test_user.py)
- [Typed fake ports](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/core/services/installation_settings_test.go)
- [Real DB integration tests](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/db/transaction/manager_test.go)
- [Evidence traceability](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/docs/engineering/test-traceability.md)
