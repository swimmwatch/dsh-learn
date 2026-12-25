# 08: Read healthy records beside unreadable records

**What to build:** Reopening course data through native SQLite returns exact valid records and separates absent values, damaged values and newer record versions without rewriting them.

**Blocked by:** 01 (actual native SQLite dependency and configuration), 05 and 06 (all seven feature record contracts, including 03, 04 and 12 transitively).

**Group:** 6

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** 6 files, about 285 edited lines; at most 9 full code reads. Inspect other already tested table contracts by declaration or relevant range only.

## Inputs

- [Spec, D3–D4 and Acceptance 3](../spec.md#implementation-decisions), lines 36–37 and 70; [persistence envelope/reader](../../../docs/contracts/entities/persistence.md#оболочка-и-проверка-записей), lines 16–36, 70–87 and 134–143; [typed error details](../../../docs/contracts/conventions.md#подробности-ошибок), lines 267–278 and 300; [Task 02 raw-record evidence](../../dsh-learn-roadmap/issues/02-course-storage-design.md#record-validation-and-downgrade), lines 207–215.
- [Architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24; [verified native read API](../../dsh-learn-roadmap/issues/54-safe-storage.md#facts-from-the-project), lines 162–167. Consume already verified feature schema contracts supplied by composition, never import features from common storage.

## Expected changes

`packages/learn/src/host/storage/native-domain.ts`, `packages/learn/src/host/storage/record-envelope.ts`, `packages/learn/src/host/storage/record-reader.ts`, `packages/learn/src/host/storage/record-read-errors.ts`, `tests/integration/storage-record-reads.test.ts`, `tests/integration/storage-medium-errors.test.ts`. Keep the actual product assembly for 11 and use temporary SQLite with test data at the same native boundary here.

## Acceptance criteria

- [x] Domain version 1 accepts any JSON value at the native schema; application validation and ownership separate readable, missing and unreadable outcomes on key and course-level reads. A healthy sibling remains visible, and raw unreadable rows and occupied keys are unchanged.
- [x] A supported older kind translates in memory; failed translation or invalid shape is damaged; higher `v` is newer. A malformed envelope uses a trustworthy course-bearing key or reports unknown ownership. A test version suffices to exercise translation without inventing legacy product schemas.
- [x] Verify `record-damaged` and `record-newer` details for dependent items, the latter with the known required plugin version or update guidance if unknown. Diagnostics identify table/key and condition without stored values. Non-JSON rows, unreadable media and incompatible domain version fail as `not-open`, not as absence.

## Pinned references

- [Storage outcome mapping](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/db/sqlite/installation_settings.go)
- [Storage-neutral repository contract](https://github.com/swimmwatch/fastapi-app-template/blob/2e260d30f9839852bd02117a6de7cd8fa56d92c3/%7B%7Bcookiecutter.project_slug%20and%20'.'%7D%7D/backend/core/repos/users.py#L22-L84)

## Comments

- 2026-12-25 UTC — The implementer reproduced the native reopen on a scratch lockfile. The prototype required a version-pinned domain test dependency that the existing frozen install could not resolve. Adding its two paths to the six existing paths would exceed the file limit. [Proposed prerequisite 32](32-prove-portable-native-record-reopen.md) separates the first real use of that dependency, native domain setup and raw JSON reopen. All original 08 acceptance remains, using the prerequisite evidence for the native boundary.
- 2026-12-25 UTC — The combined prototype measured 347 changed lines in five files and failed lint. Candidate `6c28c49ab9220490d7ec6c042ef3cb5254abc7f6` provides the reader, envelope, translation and dependent-item errors in 300 changed lines across four paths. Its full check passed, but the executor exceeded the input budget; independently verify the candidate in a bounded pass before integration. [Proposed 33](33-classify-native-storage-open-failures.md) keeps the medium, domain-version and non-JSON cases required by this ticket. Do not mark 08 resolved until that evidence and the group review pass.
- The exact reader was independently verified before merge at `4dab6ddab252dd406ccd691b624252868e155688`: at most 24,251 substantive document bytes and seven full code reads; 440 regular and 31 offline tests passed. The original overrun and prototype remain in the logs. [33](33-classify-native-storage-open-failures.md) completes the native opening and diagnostic criteria; no major or critical findings remain after the original reviewers' targeted checks.
