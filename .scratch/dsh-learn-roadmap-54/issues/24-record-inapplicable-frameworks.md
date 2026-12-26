# 24: Exclude frameworks and unsupported transaction features

**Disposition:** Not applicable — documented disposition, no implementation owner.

**Status:** resolved

**Execution:** Not a Task 54 implementation ticket. Deferred work is scheduled by the named owner; evidence-only items are checked against the named tickets, not implemented twice.

**Depends on:** Native capability results in the Task 54 specification.

**Design:** New screen groups, state IDs, components and snapshots: N/A; later owners retain their own screen inputs.

## DSH Learn adaptation

A second DI container, HTTP server, background broker, outbox, deployment stack or authentication framework has no consumer in this Task. Public native storage has no nested savepoints or cross-record rollback. Do not copy these mechanisms or open a second SQLite connection.

## Verifiable result

- [x] Record the not-applicable decision using the pinned API and temporary SQLite proof. The final scope review in 11 must still verify no extra framework dependency, fictitious transaction, second raw store or deployment work was introduced.

## Pinned references

- [Project framework conventions](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/AGENTS.md)
- [Framework-specific middleware](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/apps/api/middlewares.py)
- [Framework-specific worker machinery](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/infra/worker/middlewares.py)
- [Backend-specific nested behavior](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/db/transaction/manager.go)
