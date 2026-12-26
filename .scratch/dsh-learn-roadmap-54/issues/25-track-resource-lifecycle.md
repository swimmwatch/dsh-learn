# 25: Trace reverse and partial startup disposal

**Disposition:** Evidence-only — Task 54, tests produced by 07 and 11.

**Status:** needs-triage

**Execution:** Not a Task 54 implementation ticket. Deferred work is scheduled by the named owner; evidence-only items are checked against the named tickets, not implemented twice.

**Depends on:** Native Cordis readiness, the verified process lock and the actual packed composition.

**Design:** New screen groups, state IDs, components and snapshots: N/A; later owners retain their own screen inputs.

## DSH Learn adaptation

Use native service and disposer ownership; drain work, release domain and backend, then release the lock. After partial startup release only acquired resources.

## Verifiable result

- [ ] Link assertions for partial failure and reverse release; on contention show that nothing opens the private database and foreign storage still works. Do not create a second lifecycle manager.

## Pinned references

- [Scoped resource disposal](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/infra/di/resources.py)
- [Partial startup and reverse shutdown](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/shared/lifecycle/lifecycle.go)
