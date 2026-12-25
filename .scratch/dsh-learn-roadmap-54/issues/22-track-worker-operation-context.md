# 22: Own work context and cleanup at actual worker operations

**Disposition:** Deferred — Task 17 for preparation; Task 60 for the write queue and restart recovery. [Owning Task](../../dsh-learn-roadmap/issues/17-prepare-module.md#acceptance-criteria).

**Status:** needs-triage

**Execution:** Not a Task 54 implementation ticket. Deferred work is scheduled by the named owner; evidence-only items are checked against the named tickets, not implemented twice.

**Depends on:** A real preparation operation or write queue, not a new starter or background runner in Task 54.

**Design:** New screen groups, state IDs, components and snapshots: N/A; later owners retain their own screen inputs.

## DSH Learn adaptation

Use existing DSH task and operation lifecycle, cancellation and scoped cleanup. Keep owner-specific work and cleanup in their owning features. No worker broker or middleware framework.

## Verifiable result

- [ ] At actual operation seams, exercise cancel/error/disposal and verify unrelated work is unchanged; exercise restart recovery separately under Task 60.

## Pinned references

- [Worker scope and failure cleanup](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/infra/worker/middlewares.py)
- [Resource scope](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/infra/di/resources.py)
- [Lifecycle ownership](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/shared/lifecycle/lifecycle.go)
