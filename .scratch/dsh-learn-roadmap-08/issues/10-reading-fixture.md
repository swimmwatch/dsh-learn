# 10: Supply the authored reading sample

**What to build:** Preserve the two authored samples and make a separate project-authored synthetic course available to the installed reading scenario without changing production authoring or exposing a test route.

**Blocked by:** 06 and the [fixture gate](../map.md#groups-and-blocking-edges).

**Status:** ready-for-agent

## Inputs and boundaries

- [Spec synthetic sample and product check](../spec.md#L65-L66), [Task 60 fixture contract](../../dsh-learn-roadmap/issues/60-write-and-recover.md#L152-L158) and [verified baseline](../../dsh-learn-roadmap/issues/60-write-and-recover.md#L171-L179), [test-only fixture mount](../../../tests/fixtures/sample-course/index.ts), [sample data](../../../tests/fixtures/sample-course/sample.ts#L56-L76) and [exact initial/change readback](../../../tests/fixtures/sample-course/publication.ts#L64-L145).
- [Current publisher input](../../../packages/learn/src/host/authoring/storage/authored-course-records.ts#L7-L20), [its source-ref restriction](../../../packages/learn/src/host/authoring/storage/authored-course-records.ts#L45-L63), [current composition shape](../../../packages/learn/src/host/reading/storage/authored-composition.ts#L35-L54), [existing temporary native store fixture](../../../tests/integration/fixtures/native-store.ts#L12-L49). The authored command does not publish richer data. The separate read fixture seeds only the existing ready native domain in a verified disposable profile and never opens or closes it. No production writer, extra endpoint, manual event or package exception.

## Screens and snapshot paths

None built; sample data feeds [08](08-text-material.md#screens-and-snapshot-paths) and [09](09-source-and-image.md#screens-and-snapshot-paths).

## Expected changes

The existing sample fixture and opt-in startup test, one synthetic data/seed owner, and one temporary-profile readback case in the existing Node test project. The fixture's own patch may place that same disabled-by-default entry inside Learn's existing private group; the existing opt-in overlay still enables it. No change to production composition or a stand mechanism.

## Acceptance criteria

- [ ] Keep both ordinary authored samples, exact startup and changed readback, and the one existing `change-sample` action unchanged. Ticket 11 uses that baseline for confirmed publication and old material until explicit replacement; the rich course has no update path.
- [ ] Seed a separate synthetic course only in the verified, opted-in disposable opening before product reads; keep all fixture code and data outside the product archive. Refuse aliases, lost ownership, unsupported generation and occupied synthetic identities without overwriting existing data.
- [ ] Through actual product reads show two prepared modules separated by an unprepared one, ordered steps across lessons and modules and a final step. Provide Latin/Cyrillic, inline and full long Markdown, known/plain code, saved/omitted image, marked supplement, the exact older source and pinned fragment, copy/original-only/unavailable outcomes and inert owned PDF bytes. Do not fetch an original or use learner data, keys, remote dependencies or model generation. Ticket 11 owns the installed observation.

## Comments

- 2026-12-27 — Dot approved the separate read-only sample in the existing opted-in fixture. The ordinary authored writer accepts one text-only step per prepared module and the authored readback enforces that shape; neither was expanded. The test-only [bundle patch](../../../tests/fixtures/sample-course/cordis.patch.yml) locates the same disabled fixture in the existing isolated group. The installed Loader's patch functions were exercised in process, without activating any plugin: one private-group fixture, disabled by default and enabled by the existing overlay. No stand ran.

| Rule | Owner | Offline evidence |
| --- | --- | --- |
| Preserve baseline publication, precise initial/changed readback, and at most one explicit change per activation. | [Existing publication](../../../tests/fixtures/sample-course/publication.ts), unchanged | [Startup regressions](../../../tests/stand/sample-course-startup.test.ts): both text-only courses, refusals, disposal and one confirmed change. The old-until-explicit-replacement observation stays in 11. |
| Accept only the known disposable home and launcher profile; use the existing private gate and ready domain. | [Activation check](../../../tests/fixtures/sample-course/index.ts), [ready seed](../../../tests/fixtures/sample-course/reading-fixture.ts) | Startup rejects a similarly structured foreign home before publication. [Native fixture regression](../../../tests/integration/reading/sample-course.test.ts) refuses another scope and cancelled activation, then proves ready seeded and unchanged readback. |
| Publish the synthetic read fixture only after owned, typed dependencies, with no overwrite, alternate writer surface or event. | [Fixture record and file staging](../../../tests/fixtures/sample-course/reading-fixture.ts), [test-only patch](../../../tests/fixtures/sample-course/cordis.patch.yml) | Same native storage owner and generation, seed and repeat in the temporary fixture. Files/records are outside the product workspace package. |
| Follow ordinary product reads for complete text, Next, pinned exact sources, image states and PDF bytes. | [Fixture content](../../../tests/fixtures/sample-course/reading-fixture.ts) | [Native fixture regression](../../../tests/integration/reading/sample-course.test.ts) checks independent literals via actual `getStep`, `getSource` and the registered resource invoked in process with an owner substitute. No network, vendor authorization test, or installed scenario. |

- The first foreign-home test reached the old baseline publisher instead of refusing (red, exit 1). The first rich case could not load Host decorators in the offline stand test project (exit 1); the existing Node integration project supplies that same Host transform. Its temporary SQLite helper opens the backend before the Host lock can observe a fresh database; the existing fixture pattern establishes the generation stamp before mounting Host, then borrows only Host's ready opening. No runner or check configuration changed.
- The first full run stopped on fixture lint findings. The next passed the Node and Client suites but exposed the detached Task 60 IPC regression: its substitute has no Cordis `get` and uses an owned temporary socket. The existing IPC contract remains usable there without access to any native service; real Cordis opt-in still verifies home/profile before publication. The two targeted offline startup/command files passed all 16 cases after that correction.
- Unchanged `pnpm run check` rerun: exit 0; 1,721 Node/Client tests passed, 3 skipped, 3,792/3,792 covered branches, and 48 offline stand tests passed. The ticket worktree retains `check1`, `check2`, `check3`, focused failures and reruns as separate stdout, stderr and exit evidence under `.local/task-runs/dsh-learn-roadmap-08/`.
- For 11: the synthetic course is `Маршрут по кварталу` (`f5b0d12e-bc67-4a81-b800-000000000100`), starting at `f5b0d12e-bc67-4a81-b800-000000000107`. Its first step has the sources and images; Next opens the full file-backed Markdown before crossing lessons and skipping the unprepared module. Use the existing `Чтение карты` course, not the synthetic one, for `change-sample` and explicit replacement.
