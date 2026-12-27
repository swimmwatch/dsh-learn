# 10: Supply the authored reading sample

**What to build:** Make the agreed project-authored reading data available to the installed product scenario without changing production authoring or exposing a test route.

**Blocked by:** 06 and the [fixture gate](../map.md#groups-and-blocking-edges).

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec synthetic sample and product check](../spec.md#L65-L66), [Task 60 fixture contract](../../dsh-learn-roadmap/issues/60-write-and-recover.md#L152-L158) and [verified baseline](../../dsh-learn-roadmap/issues/60-write-and-recover.md#L171-L179), [test-only fixture mount](../../../tests/fixtures/sample-course/index.ts#L24-L39), [sample data](../../../tests/fixtures/sample-course/sample.ts#L56-L76) and [exact initial/change readback](../../../tests/fixtures/sample-course/publication.ts#L64-L145).
- [Current publisher input](../../../packages/learn/src/host/authoring/storage/authored-course-records.ts#L7-L20), [its source-ref restriction](../../../packages/learn/src/host/authoring/storage/authored-course-records.ts#L45-L63), [current composition shape](../../../packages/learn/src/host/reading/storage/authored-composition.ts#L35-L54), [existing temporary native store fixture](../../../tests/integration/fixtures/native-store.ts#L12-L49). Do not claim richer data can already be published through the existing authored command. Keep the opt-in Task 60 baseline and observed publication/re-read; agree a reuse path with Dot if a richer installed sample would need a new seam. No production writer, second writer, extra endpoint, packager exception or stand operations at planning.

## Screens and snapshot paths

None built; sample data feeds [08](08-text-material.md#screens-and-snapshot-paths) and [09](09-source-and-image.md#screens-and-snapshot-paths).

## Expected changes

Only existing test-side sample owners: `tests/fixtures/sample-course/sample.ts`, `tests/fixtures/sample-course/publication.ts`, `tests/fixtures/sample-course/index.ts` if needed for existing opt-in composition, one new `tests/fixtures/sample-course/reading-fixture.ts` or owned data asset, and the existing `tests/stand/sample-course-startup.test.ts` if activation evidence changes. No change to a Native domain writer or a fresh stand mechanism. Estimate after the fixture gate: ~14–20 KB input, 6 code references, ~300 lines across 4–6 test-only files; return any wider seam to Dot before changes.

## Acceptance criteria

- [ ] Existing opt-in authored sample and normal change/readback remain intact and use only their owned test boundary; no new entry into production. Approved richer case provides two prepared modules separated by an unprepared one, several ordered text steps, another lesson and a final step.
- [ ] Provide owned Latin/Cyrillic, inline and full long Markdown, known and plain code, saved/omitted image, marked model supplement, exact older source and pinned fragment, copy/original-only/unavailable source outcomes and an inert owned PDF. Fixtures contain no learner data, keys, remote dependencies or model generation.
- [ ] The chosen setup can demonstrate a confirmed reorder or update and observed old material until refresh, with source/byte data exposed only through actual product reads. Keep fixture and any seed data outside the product archive. If this cannot be demonstrated within the agreed fixture boundaries, stop this ticket for Dot rather than changing the scope or acceptance criterion.
