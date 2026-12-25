# 12: Validate the last place with its first real schema

**What to build:** A valid last place retains its exact course, step and opening time; an unrelated or invalid record cannot be treated as that learner's position.

**Blocked by:** 02 (shared manifest/lockfile sequencing, not a schema runtime dependency).

**Group:** 2 (parallel with 07; disjoint files).

**Status:** resolved

**Design:** Screen groups, state IDs, components and snapshots: N/A.

**Budget:** At most 6 files, about 160 edited lines; at most 5 full code reads.

## Inputs

- [Spec, D3 and Acceptance 2–3](../spec.md#implementation-decisions), lines 36 and 69–70; [last-place record](../../../docs/contracts/entities/course.md#lastplacerecord), lines 297–313; [record catalogue](../../../docs/contracts/entities.md#записи-хранилища), lines 78–92; [formats](../../../docs/contracts/conventions.md#форматы-значений), lines 81–95.
- [Architecture](../../../docs/ARCHITECTURE.md#folder-map-and-imports), lines 9–24 and 58–62; [existing Vitest projects and coverage](../../../vitest.config.ts), lines 5–22. Confirm the selected schema package against the existing dependency pins and its public declarations.

## Expected changes

`packages/learn/src/host/storage/record-formats.ts` (only scalar formats needed here), `packages/learn/src/host/reading/storage/last-place-record.ts`, `tests/host/reading/last-place-record.test.ts`, and `packages/learn/package.json`, `pnpm-lock.yaml` only for the schema dependency actually imported. If `tests/host` is still not discovered, update `vitest.config.ts` in the same commit, extending the existing node project's include. Ticket 03 can extend the tested scalar formats and owns course-related shapes.

## Acceptance criteria

- [x] A full last-place record validates without conversion. Missing, foreign, extra and invalid fields and mismatched course keys fail. The slice validates metadata only; it neither persists a record nor adds a product operation.
- [x] The focused Host test is discovered by the existing node project and runs in `pnpm run check` with unchanged coverage floors. Frozen install and the unused-dependency check pass; introduce no schema dependency without a real Learn-side import.

## Pinned references

- [Validation policy](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/docs/engineering/forms.md)
- [Input handling contrasted with stored-record validation](https://github.com/swimmwatch/gpt-assistant/blob/e72804c02a60c8a5d3323b721eb288c070f24b0d/server/internal/httpjson/input.go)

## Comments

- 2026-12-25 UTC — Integrated `b352556d2a1e905c74cf9beee79529b9731095b9`; the existing node project ran all 15 schema tests. Frozen install, Knip, full `check` and archive check passed with unchanged floors. Group review found no issues in 12.
