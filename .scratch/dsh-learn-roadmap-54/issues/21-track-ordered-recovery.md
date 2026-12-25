# 21: Recover ordered record and file publication

**Disposition:** Deferred — Task 60, under its existing persistence contract. [Owning Task](../../dsh-learn-roadmap/issues/60-write-and-recover.md#acceptance-criteria).

**Status:** needs-triage

**Execution:** Not a Task 54 implementation ticket. Deferred work is scheduled by the named owner; evidence-only items are checked against the named tickets, not implemented twice.

**Depends on:** Task 54 native write and generation guarantees; do not interpret a successful prerequisite as a transaction.

**Design:** New screen groups, state IDs, components and snapshots: N/A; later owners retain their own screen inputs.

## DSH Learn adaptation

Use the deciding record, owned write queue and restart recovery to coordinate files and several records. A cross-record rollback requires a verified native capability and approval before any contract change.

## Verifiable result

- [ ] Use native temporary stores and an owned stand to assert the old view before the deciding record, the committed view after it, and safe restart after partial failure. Unknown generations never clean.

## Pinned references

- [Backend-specific commit and rollback](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/infra/db/utils/transactions.py)
- [Native transaction capability and limitations of transfer](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/db/transaction/manager.go)
