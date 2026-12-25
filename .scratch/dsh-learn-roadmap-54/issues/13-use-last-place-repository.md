# 13: Use a narrow repository for the internal last-place service

**What to build:** Last-place reads use the same narrow repository in the internal feature service and its tests. The service distinguishes outcomes without knowing how records are stored. Ticket 14 adds the write port with its first real consumer.

**Blocked by:** 10 (native classified reads, guarded writes and preserved-value ordering, including the last-place schema from 12).

**Group:** 9

**Status:** ready-for-agent

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 4 files, about 220 edited lines; at most 7 full code reads.

## Inputs

- [Spec acceptance and owner decisions](../spec.md#owner-decision-repository-and-service), lines 70 and 83–91; [Task acceptance and owner answers](../../dsh-learn-roadmap/issues/54-safe-storage.md#owner-answers), lines 143 and 179–183; [architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24 and 54–56.
- [Last-place fields](../../../docs/contracts/entities/course.md#lastplacerecord), lines 297–313; [read outcomes and whole-value replacement](../../../docs/contracts/entities/persistence.md#что-делает-сервер), lines 80–87 and 103–108. Consume only the binding interfaces of 08–10 and the validated fields from 12; 11 owns final Host wiring.

## Expected changes

`packages/learn/src/host/reading/service/last-place.ts`, `packages/learn/src/host/reading/storage/last-place-repository.ts`, `tests/host/reading/last-place-service.test.ts`, `tests/integration/storage-last-place.test.ts`. Define the interface and feature outcomes in the service and implement it with a type-only dependency on its contract. Do not introduce the unused write interface here or replace 10's guarded writer.

## Acceptance criteria

- [ ] The constructor accepts a narrow TypeScript repository for actual last-place reads. The service imports no concrete storage, schema envelope, SQLite or Cordis; the adapter maps records and typed outcomes without hiding missing, damaged, newer or unavailable states.
- [ ] A small typed fake drives the same service without a database or DSH and asserts the outcomes remain distinct.
- [ ] At the existing temporary SQLite seam, verify the concrete adapter reads a reopened value and reports missing and unreadable distinctly. No new operation, file I/O, cleanup, transaction framework or public repository exports.

## Pinned references

- [Narrow repository protocols](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/core/repos/users.py#L22-L84)
- [Constructor dependency](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/core/services/user.py#L23-L46)
- [Fake-repository tests](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/core/services/tests/test_user.py)
- [Service fake tests](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/core/services/installation_settings_test.go)
