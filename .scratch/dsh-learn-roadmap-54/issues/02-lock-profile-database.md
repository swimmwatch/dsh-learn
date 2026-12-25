# 02: Lock a profile's database across processes

**What to build:** One process owns the right to open the profile database; a contender cannot acquire it, and the next process can acquire it after a killed holder without removing the lock file.

**Blocked by:** None (can start immediately).

**Group:** 1

**Status:** ready-for-agent

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** At most 6 files, about 265 edited lines; at most 6 full code reads.

## Inputs

- [Spec, D2 and Acceptance 5](../spec.md#implementation-decisions), lines 35 and 72; [one process per database](../../../docs/contracts/entities/persistence.md#один-процесс-на-базу), lines 38–40; [Task 02 fixture](../../dsh-learn-roadmap/issues/02-course-storage-design.md#native-routing-profiles-and-the-lock), lines 190–205. Linux `flock` is evidence, not the portable implementation choice.
- [CI matrix](../../../.github/workflows/check.yml), lines 15–33; [architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24 and 58–62. Consult only the selected lock API's version-matched public declarations; no app-specific process supervisor.

## Expected changes

`packages/learn/src/host/storage/profile-lock.ts`, `tests/integration/profile-lock.test.ts`, `tests/fixtures/storage/profile-lock-child.mjs`. If required by the verified portable implementation: `packages/learn/package.json`, `pnpm-lock.yaml`, `README.md`. Introduce only a dependency actually used for locking in this ticket, never the Learn SQLite backend or future schema dependencies. Do not change the CI workflow: the real process tests belong in the existing matrix through `check`.

## Acceptance criteria

- [ ] Holding the lock beside the database excludes a different real process on the same path; a different profile path is independent. A surviving lock file alone does not grant or deny ownership.
- [ ] Verify normal release and acquisition by a new process after forced termination of the holder, without manually deleting the lock file. Assert the real process outcomes in Vitest on Linux, macOS and Windows; local results name only the actual OS.
- [ ] Contention and acquisition failure are distinguishable to the caller; no SQLite opening occurs in the lock primitive. No polling, system change or stand startup is needed for these tests.

## Pinned references

- [Resource ownership](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/infra/di/resources.py)
- [Startup checks](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/startup/checks.go)
