# 14: Confirm one deciding write through a native operation scope

**What to build:** The internal last-place service chooses a narrow write scope, stops before dispatch on cancellation, and reports what native storage actually acknowledged. Failure never fabricates rollback or silently retries.

**Blocked by:** 13 (actual service/read repository and typed fake seam, plus 10's guarded native writer).

**Group:** 10

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 6 files, about 285 edited lines; at most 8 full code reads.

## Inputs

- [Spec acceptance and native evidence](../spec.md#owner-decision-transaction-manager-and-adoption), lines 70 and 89–104; [Task acceptance and owner decision](../../dsh-learn-roadmap/issues/54-safe-storage.md#owner-answers), lines 143 and 182–183; [Native write scopes](../../../docs/ARCHITECTURE.md#native-write-scopes), lines 64–68.
- [Preserved value](../../../docs/contracts/entities/persistence.md#запись-поверх-нечитаемой), lines 103–132, and [typed storage/write failures](../../../docs/contracts/conventions.md#подробности-ошибок), lines 267–278. Use 10/13 interfaces and the installed public declarations and backend ranges cited by the spec; no raw SQLite connection.

## Expected changes

`packages/learn/src/host/reading/service/last-place.ts`, `packages/learn/src/host/reading/storage/last-place-transaction.ts`, `packages/learn/src/host/reading/storage/last-place-write.ts`, `packages/learn/src/host/storage/write-operation.ts` (only native acknowledgement and scope duties needed by this adapter), `tests/host/reading/last-place-service.test.ts`, `tests/integration/storage-last-place.test.ts`. The port, real adapter and consuming service ship together; final production wiring belongs to 11. Reuse existing diagnostics and typed error conversion, not a dispatcher, transaction framework or new package dependency.

## Acceptance criteria

- [x] Constructor-injected `TransactionManager` only prepares one typed intent through a synchronous callback, with optional abort signal and no mutation handle. Fake-port tests confirm service-owned scope and mapping of outcomes; thrown preparation or early abort dispatches nothing. No nested transaction or batch-write API.
- [x] In temporary SQLite verify success only after the actual deciding `put` is acknowledged, with the expected native notification and value after reopen. Abort while an already dispatched write is settling cannot change confirmed success into failure. Release operation-local state on success and failure; exercise a later independent invocation.
- [x] If the preservation write succeeds but cancellation or ordinary rejection prevents the deciding write, the original is still active and the preserved copy remains. Generation/ownership failures reach no unsafe mutation. No application rollback or second connection.
- [x] At the typed fault seam, native `unknown-state` is never committed, never successful rollback and never automatically retried; return `read-failed` until reload. Ticket 15 owns correlation and outcome logging. No application event dispatcher; native observation failure cannot replay or undo the acknowledged write.

## Pinned references

- [Operation scope and transaction orchestration](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/utils/transactions/manager.py)
- [Concrete transaction behavior](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/infra/db/utils/transactions.py)
- [Service-owned transaction port](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/core/repos/transaction.go)
- [Scoped native implementation](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/db/transaction/manager.go)
- [Scope, cancellation and failure tests](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/db/transaction/manager_test.go)
- [Review context (not the pin)](https://github.com/swimmwatch/gpt-assistant/pull/1); source links above use its verified immutable head.

## Comments

- **Decided by Dot:** Kept one guarded write sequence by extending the existing record writer and co-locating the adapter with the last-place write. Used the freed path for the native test fixture's public Cordis context. Implemented in `bae7daa7a2d2deb47ea1ddff10284bb4be86d1f4` (261 changed lines in six files). The initial input overrun and bounded verification are retained in the logs.
- The original reviewers' findings on same-instance reads and native late cancellation were closed in [37](37-read-acknowledged-last-place.md). The final integrated `check` passed 476 regular and 31 offline tests. No production wiring, diagnostic correlation or Group 11 work was added.
