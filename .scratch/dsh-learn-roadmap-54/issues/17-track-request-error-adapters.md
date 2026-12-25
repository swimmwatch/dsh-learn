# 17: Adapt request context and typed errors at the transport

**Disposition:** Deferred — Task 05 and Task 12, then each actual operation owner. [Owning Task](../../dsh-learn-roadmap/issues/05-course-library.md#contract).

**Status:** needs-triage

**Execution:** Not a Task 54 implementation ticket. Deferred work is scheduled by the named owner; evidence-only items are checked against the named tickets, not implemented twice.

**Depends on:** A real Gateway operation and its typed feature outcome; Task 54 ticket 08 supplies storage classification.

**Design:** New screen groups, state IDs, components and snapshots: N/A; later owners retain their own screen inputs.

## DSH Learn adaptation

Keep the Gateway adapter thin: use native identity, correlation and cancellation where present, map domain outcomes to typed Remote errors, and avoid blanket transactions and an HTTP middleware clone.

## Verifiable result

- [ ] Unit-test outcome-to-wire mapping and safe metadata; integration-test actual native calls for rejected input, unavailable storage and successful results.

## Pinned references

- [Thin framework request adaptation](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/apps/api/middlewares.py)
- [Context, recovery and typed transport adaptation](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/httpserver/middleware.go)
