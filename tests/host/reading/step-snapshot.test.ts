import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { readPlanVersion } from '../../../packages/learn/src/host/authoring/index.ts'
import {
  type ChoiceVariantPorts,
  createSaveDraft,
} from '../../../packages/learn/src/host/reading/service/save-draft.ts'
import { createStepService } from '../../../packages/learn/src/host/reading/service/step.ts'
import { readModuleComposition } from '../../../packages/learn/src/host/reading/storage/course-inventory.ts'
import { bindStepSnapshot } from '../../../packages/learn/src/host/reading/storage/step-snapshot.ts'
import { putStudiedMark } from '../../../packages/learn/src/host/reading/storage/studied-mark-record.ts'
import { courseFileError } from '../../../packages/learn/src/host/storage/course-file-errors.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../../packages/learn/src/host/storage/generation-fence.ts'
import { nativeDomain } from '../../../packages/learn/src/host/storage/native-domain.ts'
import type { RecordDiagnosticSink } from '../../../packages/learn/src/host/storage/record-reader.ts'
import { createRecordWriter } from '../../../packages/learn/src/host/storage/record-writer.ts'
import { StoreError } from '../../../packages/learn/src/host/storage/store-error.ts'
import { asyncTextExercise } from '../../fixtures/sample-course/russian-reading-data.ts'
import { courseId, publication, stepId } from '../../fixtures/storage/course-crash-profile.ts'
import { withNativeStore } from '../../integration/fixtures/native-store.ts'

const uuid = (n: number) => `1f23e567-e89b-42d3-a456-${String(n).padStart(12, '0')}`
const moduleId = uuid(1)
const gap = uuid(2)
const finalModule = uuid(3)
const lessonId = uuid(4)
const within = uuid(5)
const afterLesson = uuid(6)
const final = uuid(7)
const removed = uuid(8)
const otherCourse = uuid(9)
const { plan, createdAt, preferences, basis } = publication('Geometry', 'Unused', 0)
const studiedAt = '2026-03-05T13:00:00.000Z'
const mark = (stepId: string) => ({
  v: 1,
  owner: courseId,
  data: { courseId, stepId, stepVersion: 1, studiedAt },
})
const active = {
  courseId,
  title: 'Geometry',
  shortDescription: null,
  description: null,
  iconFileId: null,
  origin: { kind: 'created' },
  state: 'active',
  currentPlanVersion: 1,
  currentCompositions: [
    { moduleId, compositionNumber: 3 },
    { moduleId: finalModule, compositionNumber: 1 },
  ],
  preferences,
  mainSessionId: null,
  lastPackageVersion: 0,
  rules: plan.rules,
  changeNumber: 3,
  createdAt,
  creationKey: 'fixture-course',
  deletion: null,
}
const selected = (id: string, version = 1, revision = 0, checkVersion: number | null = null) => ({
  stepId: id,
  stepVersion: version,
  presentationRevision: revision,
  checkVersion,
  learnerActions: [],
})
const lesson = (id: string, ...steps: ReturnType<typeof selected>[]) => ({
  lessonId: id,
  title: 'Triangles',
  steps,
})
const ref = (materialVersion: number) =>
  ({
    materialId: uuid(10),
    materialVersion,
    resultNumber: 3,
    locator: { kind: 'page', label: 'page 7', start: 7, end: 7 },
    fragmentKind: 'derived',
  }) as const
// eslint-disable-next-line jsdoc-length/require-jsdoc -- One versioned text record literal with an explicit version-specific reference.
const content = (
  stepId: string,
  stepVersion: number,
  presentationRevision: number,
  label: string,
) => ({
  courseId,
  stepId,
  stepVersion,
  presentationRevision,
  kind: 'text',
  video: null,
  exercise: null,
  blocks: [
    {
      blockId: 'text',
      kind: 'text',
      text: { kind: 'inline', text: label },
      modelSupplement: false,
      sources: [ref(stepVersion)],
    },
  ],
  origin: { origin: 'created', source: null, changes: null, checkIsOwn: true, licence: null },
  checksum: `sha256:${'ab'.repeat(32)}`,
  createdAt,
})

type Store = Parameters<typeof bindStepSnapshot>[0]
type Text = Parameters<typeof bindStepSnapshot>[3]
type MatchSource = Parameters<ReturnType<typeof bindStepSnapshot>['findPublishedSource']>[2]
// Reading only dispatches the matcher; Materials tests the exact field equality.
const matchesVersion =
  (number: number): MatchSource =>
  (candidate) =>
    candidate.materialVersion === number
const readers = { plan: readPlanVersion, composition: readModuleComposition }

async function withStepStore(
  onTestFinished: (cleanup: () => Promise<void>) => void,
  exercise: (store: Store) => Promise<void>,
) {
  const home = await mkdtemp(join(tmpdir(), 'dsh-learn-step-'))
  onTestFinished(() => rm(home, { recursive: true, force: true }))
  await withNativeStore(join(home, 'course.sqlite'), async (facility) => {
    const store = await facility.open(nativeDomain)
    try {
      await exercise(store)
    } finally {
      await store.close()
    }
  })
}

/**
 * Keep staged and foreign versions beside the published history so raw row presence cannot select content.
 * @param store - Native test store that admits all the competing records before the snapshot is read.
 * @param currentCheck - Optional check pinned to the current edition.
 */
async function seed(store: Store, currentCheck: number | null = null) {
  const put = async (
    table: keyof typeof nativeDomain.tables,
    key: string,
    owner: string,
    data: unknown,
  ) => store.table(table).put(key, { v: 1, owner, data })
  const base = plan.modules[0]
  assert(base)
  const modules = [
    { ...base, moduleId, title: 'Triangles', weightPercent: 40 },
    { ...base, moduleId: gap, title: 'Polygons', weightPercent: 20 },
    { ...base, moduleId: finalModule, title: 'Constructions', weightPercent: 40 },
  ]
  const composition = async (
    moduleId: string,
    compositionNumber: number,
    lessons: ReturnType<typeof lesson>[],
    owner = courseId,
  ) =>
    put('compositions', `${owner}/${moduleId}/${String(compositionNumber)}`, owner, {
      courseId: owner,
      moduleId,
      compositionNumber,
      planVersion: 1,
      lessons,
      reason: 'proposed-change',
      operationId: null,
      createdAt,
    })
  const change = async (changeNumber: number, compositionNumber: number, owner = courseId) =>
    put('course_changes', `${owner}/${String(changeNumber)}`, owner, {
      courseId: owner,
      changeNumber,
      planVersion: null,
      compositions: [{ moduleId, compositionNumber }],
      removedModuleIds: [],
      rulesBefore: null,
      rulesAfter: null,
      regradedSubmissionIds: [],
      acceptedMaterials: [],
      infoChanges: [],
      basis,
      createdAt,
    })
  await put('courses', courseId, courseId, active)
  await put('plan_versions', `${courseId}/1`, courseId, {
    ...plan,
    courseId,
    planVersion: 1,
    modules,
    createdAt,
  })
  await composition(moduleId, 1, [
    lesson(lessonId, selected(stepId), selected(removed), selected(within)),
  ])
  await composition(moduleId, 2, [lesson(uuid(20), selected(stepId, 1, 2), selected(afterLesson))])
  await composition(moduleId, 3, [
    lesson(lessonId, selected(stepId, 2, 1, currentCheck), selected(within)),
    lesson(uuid(11), selected(afterLesson, 1, 1)),
  ])
  await composition(moduleId, 4, [lesson(lessonId, selected(stepId, 1, 9))])
  await composition(moduleId, 1, [lesson(lessonId, selected(stepId, 9, 0))], otherCourse)
  await composition(finalModule, 1, [lesson(uuid(12), selected(final))])
  await change(1, 1)
  await change(2, 2)
  await change(3, 3)
  await change(4, 4)
  await change(1, 1, otherCourse)
  for (const data of [
    content(stepId, 1, 0, 'First layout'),
    content(stepId, 1, 2, 'Last published layout'),
    content(stepId, 2, 1, 'Current text'),
    content(stepId, 1, 9, 'Uncommitted'),
    content(stepId, 9, 0, 'Other course'),
    content(removed, 1, 0, 'Removed history'),
    content(afterLesson, 1, 1, 'Reformatted step'),
    ...[within, afterLesson, final].map((id) => content(id, 1, 0, 'Another step')),
  ]) {
    const owner = `${courseId}/${data.stepId}`
    await put(
      'step_contents',
      `${owner}/${String(data.stepVersion)}/${String(data.presentationRevision)}`,
      owner,
      data,
    )
  }
}

// Failure changes the feature reader's fallback and preservation rule, not the optional RPC adapter.
test('resume starts at the first prepared step for an absent or unreadable place', async ({
  onTestFinished,
}) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store)
    const report = vi.fn<RecordDiagnosticSink>()
    const { readResumeTarget } = bindStepSnapshot(store, report, readers, () => {
      throw new Error('Resume must not read text')
    })
    const places = store.table('last_places')
    const first = { kind: 'step', reason: 'first-step', stepId }
    expect(await readResumeTarget({ courseId })).toStrictEqual(first)
    expect(places.get(courseId)).toBeUndefined()
    expect(report).not.toHaveBeenCalled()

    const damaged = {
      v: 1,
      owner: courseId,
      data: { courseId, stepId: 'damaged', openedAt: studiedAt },
    }
    await places.put(courseId, damaged)
    expect(await readResumeTarget({ courseId })).toStrictEqual(first)
    expect(places.get(courseId)).toStrictEqual(damaged)
    expect(report).toHaveBeenCalledExactlyOnceWith({
      table: 'last_places',
      key: courseId,
      problem: 'damaged',
    })
  })
})

// Failure changes the feature reader's confirmed facts, not the native RPC adapter.
test('resume proves the old module is still planned but no longer prepared', async ({
  onTestFinished,
}) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store)
    const report = vi.fn<RecordDiagnosticSink>()
    const snapshot = bindStepSnapshot(store, report, readers, () =>
      Promise.reject(new Error('Resume must not read text')),
    )
    const places = store.table('last_places')
    const place = { v: 1, owner: courseId, data: { courseId, stepId, openedAt: studiedAt } }
    await places.put(courseId, place)
    const change = store.table('course_changes')
    const newest = change.get(`${courseId}/3`)
    assert.ok(newest)
    // Current placement outranks history, even if a predecessor is damaged.
    await change.delete(`${courseId}/3`)
    expect(await snapshot.readResumeTarget({ courseId })).toStrictEqual({
      kind: 'step',
      reason: 'last-place',
      stepId,
    })
    expect(report).not.toHaveBeenCalled()

    // Keep the plan and a different prepared module, withdrawing only the saved module's composition.
    const unprepared = {
      ...active,
      currentCompositions: [{ moduleId: finalModule, compositionNumber: 1 }],
    }
    await store.table('courses').put(courseId, { v: 1, owner: courseId, data: unprepared })
    expect(await snapshot.readResumeTarget({ courseId })).toEqual({
      kind: 'content-unavailable',
      entity: 'course',
      id: courseId,
      reason: 'record-damaged',
    })
    expect(report).toHaveBeenCalledExactlyOnceWith({
      table: 'course_changes',
      key: `${courseId}/3`,
      problem: 'damaged',
    })
    await change.put(`${courseId}/3`, newest)
    expect(await snapshot.readResumeTarget({ courseId })).toStrictEqual({
      kind: 'module-not-prepared',
      courseId,
      moduleId,
    })
    expect(places.get(courseId)).toStrictEqual(place)

    // A readable place with no matching ancestry may fall back only after proving the whole chain.
    const unknownPlace = { ...place, data: { ...place.data, stepId: uuid(99) } }
    await places.put(courseId, unknownPlace)
    expect(await snapshot.readResumeTarget({ courseId })).toStrictEqual({
      kind: 'step',
      reason: 'first-step',
      stepId: final,
    })
    expect(report).toHaveBeenCalledTimes(1)
    expect(places.get(courseId)).toStrictEqual(unknownPlace)
  })
})

// Failure changes the published structured-image use proof in the Reading snapshot.
test('proves structured images only from acting or committed content of the same course', async ({
  onTestFinished,
}) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store)
    const table = store.table('step_contents')
    const acting = uuid(70)
    const historical = uuid(71)
    const uncommitted = uuid(72)
    const storedText = uuid(73)
    const putImage = async (id: string, version: number, revision: number, fileId: string) => {
      const owner = `${courseId}/${id}`
      await table.put(`${owner}/${String(version)}/${String(revision)}`, {
        v: 1,
        owner,
        data: {
          ...content(id, version, revision, 'Text'),
          blocks: [
            {
              kind: 'image',
              fileId,
              altText: 'Triangle',
              caption: null,
              blockId: 'diagram',
              modelSupplement: false,
              sources: [],
            },
          ],
        },
      })
    }
    await putImage(stepId, 2, 1, acting)
    await putImage(removed, 1, 0, historical)
    await putImage(stepId, 1, 9, uncommitted)
    await store.table('course_changes').put(`${courseId}/2`, { v: 99, owner: courseId, data: null })
    const owner = `${courseId}/${stepId}`
    await table.put(`${owner}/1/2`, { v: 99, owner, data: null })
    const brokenOwner = `${courseId}/${afterLesson}`
    // The active composition now names this step's reformatted edition.
    await table.put(`${brokenOwner}/1/1`, { v: 99, owner: brokenOwner, data: null })
    const full = content(within, 1, 0, 'Some text')
    const fullOwner = `${courseId}/${within}`
    await table.put(`${fullOwner}/1/0`, {
      v: 1,
      owner: fullOwner,
      data: {
        ...full,
        blocks: [
          {
            ...full.blocks[0],
            text: {
              kind: 'file',
              fileId: storedText,
              length: 20_000,
              checksum: full.checksum,
              excerpt: 'Stored text preview',
            },
          },
        ],
      },
    })
    const snapshot = bindStepSnapshot(
      store,
      () => {},
      readers,
      () => Promise.reject(new Error('Proof must not read file bytes')),
    )
    expect(snapshot.readStructuredImageUse(courseId, acting)).toEqual({
      courseId,
      fileId: acting,
      kind: 'structured-image',
    })
    expect(snapshot.readStructuredImageUse(courseId, historical)).toEqual({
      courseId,
      fileId: historical,
      kind: 'structured-image',
    })
    expect(snapshot.readStructuredImageUse(courseId, uncommitted)).toBeUndefined()
    expect(snapshot.readStructuredImageUse(courseId, storedText)).toBeUndefined()
    expect(snapshot.readStructuredImageUse(otherCourse, acting)).toBeUndefined()
    await store.table('plan_versions').put(`${courseId}/1`, { v: 99, owner: courseId, data: null })
    expect(snapshot.readStructuredImageUse(courseId, acting)).toBeUndefined()
  })
})

// Failures here change reading/storage/step-snapshot.ts or reading/model/step-navigation.ts.
test('reads only acting and committed revisions and follows the current published order', async ({
  onTestFinished,
}) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store)
    const marks = store.table('studied_marks')
    await marks.put(`${courseId}/${removed}`, mark(removed))
    await marks.put(`${courseId}/${afterLesson}`, mark(afterLesson))
    const { readStep, findPublishedSource } = bindStepSnapshot(
      store,
      (problem) => {
        throw new Error(JSON.stringify(problem))
      },
      readers,
      (_, text) => {
        assert(text.kind === 'inline')
        return Promise.resolve(text.text)
      },
    )
    const { getStep } = createStepService({
      read: readStep,
      projectSource: (_, source) => source,
      projectFile: (_, id) => id,
    })
    const request = { courseId, stepId }
    await expect(getStep(request)).resolves.toMatchObject({
      step: { completed: false, studied: null },
    })
    await marks.put(`${courseId}/${stepId}`, mark(stepId))
    await expect(getStep(request)).resolves.toMatchObject({
      kind: 'step',
      step: {
        stepVersion: 2,
        presentationRevision: 1,
        isCurrentVersion: true,
        completed: true,
        studied: { stepVersion: 1, studiedAt: '2026-03-05T13:00:00.000Z' },
        position: 1,
        lesson: { lessonId, number: '1.1', title: 'Triangles' },
        next: { kind: 'step', stepId: within, skippedModuleTitles: [] },
        blocks: [{ markdown: 'Current text' }],
      },
    })
    await expect(getStep({ courseId, stepId: within })).resolves.toMatchObject({
      step: {
        completed: false,
        studied: null,
        next: { kind: 'step', stepId: afterLesson, skippedModuleTitles: [] },
      },
    })
    const reformatted = { courseId, stepId: afterLesson }
    await expect(getStep(reformatted)).resolves.toMatchObject({
      step: {
        presentationRevision: 1,
        completed: true,
        studied: { stepVersion: 1, studiedAt: '2026-03-05T13:00:00.000Z' },
        next: { kind: 'step', stepId: final, skippedModuleTitles: ['Polygons'] },
      },
    })
    await expect(
      getStep({ ...reformatted, stepVersion: 1, presentationRevision: 0 }),
    ).resolves.toMatchObject({ step: { isCurrentVersion: true, completed: false, studied: null } })
    await expect(getStep({ courseId, stepId: final })).resolves.toMatchObject({
      step: { next: { kind: 'program' } },
    })
    await expect(getStep({ ...request, stepVersion: 1 })).resolves.toMatchObject({
      step: {
        presentationRevision: 2,
        isCurrentVersion: false,
        completed: false,
        studied: null,
        blocks: [{ markdown: 'Last published layout' }],
      },
    })
    await expect(
      getStep({ ...request, stepVersion: 1, presentationRevision: 0 }),
    ).resolves.toMatchObject({ step: { blocks: [{ markdown: 'First layout' }] } })
    for (const version of [{ stepVersion: 1, presentationRevision: 9 }, { stepVersion: 9 }]) {
      await expect(getStep({ ...request, ...version })).resolves.toEqual({
        kind: 'entity-not-found',
        entity: 'step-version',
        id: `${stepId}/${String(version.stepVersion)}`,
      })
    }
    await expect(getStep({ courseId, stepId: removed })).resolves.toEqual({
      kind: 'entity-not-found',
      entity: 'step',
      id: removed,
    })
    await expect(getStep({ courseId, stepId: removed, stepVersion: 1 })).resolves.toMatchObject({
      step: {
        completed: false,
        studied: null,
        lesson: null,
        position: null,
        next: { kind: 'program' },
        blocks: [{ markdown: 'Removed history' }],
      },
    })
    await expect(findPublishedSource(courseId, removed, matchesVersion(1))).resolves.toEqual({
      kind: 'published',
      courseId,
      changeNumber: 3,
      ref: ref(1),
    })
    await expect(findPublishedSource(courseId, stepId, matchesVersion(2))).resolves.toEqual({
      kind: 'published',
      courseId,
      changeNumber: 3,
      ref: ref(2),
    })
    await expect(findPublishedSource(courseId, stepId, matchesVersion(9))).resolves.toEqual({
      kind: 'unmatched',
    })
    const checked: number[] = []
    await expect(
      findPublishedSource(courseId, within, (ref) => {
        checked.push(ref.materialVersion)
        return false
      }),
    ).resolves.toEqual({ kind: 'unmatched' })
    expect(checked).toEqual([1])
    expect(marks.get(`${courseId}/${stepId}`)).toEqual(mark(stepId))
    expect(marks.get(`${courseId}/${removed}`)).toEqual(mark(removed))
    expect(Array.from(store.table('last_places').entries())).toEqual([])
    expect(store.table('courses').get(courseId)).toEqual({ v: 1, owner: courseId, data: active })
  })
})

// Failure changes reading/storage/step-snapshot.ts: only damage is noncounting with a usable body.
test('reports damaged and newer marks without rewriting them or blocking history', async ({
  onTestFinished,
}) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store)
    const marks = store.table('studied_marks')
    const key = `${courseId}/${stepId}`
    const report = vi.fn<RecordDiagnosticSink>()
    const { readStep } = bindStepSnapshot(store, report, readers, (_, text) => {
      assert(text.kind === 'inline')
      return Promise.resolve(text.text)
    })
    const request = { courseId, stepId }
    const damaged = { ...mark(stepId), data: { ...mark(stepId).data, stepId: within } }
    await marks.put(key, damaged)
    await expect(readStep(request)).resolves.toMatchObject({ kind: 'snapshot', studied: null })
    expect(report).toHaveBeenLastCalledWith({ table: 'studied_marks', key, problem: 'damaged' })
    expect(marks.get(key)).toStrictEqual(damaged)

    const newer = { v: 2, owner: courseId, data: { opaque: true } }
    await marks.put(key, newer)
    await expect(readStep(request)).resolves.toEqual({
      kind: 'content-unavailable',
      entity: 'step-version',
      id: `${stepId}/2`,
      reason: 'record-newer',
    })
    expect(report).toHaveBeenLastCalledWith({
      table: 'studied_marks',
      key,
      problem: 'newer-version',
    })
    report.mockClear()
    await expect(readStep({ ...request, stepVersion: 1 })).resolves.toMatchObject({
      kind: 'snapshot',
      studied: null,
      blocks: [{ markdown: 'Last published layout' }],
    })
    expect(report).not.toHaveBeenCalled()
    expect(marks.get(key)).toStrictEqual(newer)
  })
})

// Failure changes reading/storage/step-snapshot.ts: a point read must share the mark writer's opening.
test('ordinary recheck refuses a visibly persisted mark with an unsettled acknowledgement', async ({
  onTestFinished,
}) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store)
    const rows = store.table('studied_marks')
    const persist = rows.put.bind(rows)
    const pending = Promise.withResolvers<undefined>()
    const release = Promise.withResolvers<undefined>()
    vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
      await persist(key, value)
      pending.resolve(undefined)
      await release.promise
      throw Object.assign(new Error('Fixture acknowledgement loss'), { code: 'unknown-state' })
    })
    const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
    const { readStep } = bindStepSnapshot(
      store,
      () => {},
      readers,
      () => {
        throw new Error('Unsettled mark should refuse the step')
      },
    )
    const writing = putStudiedMark(writer, mark(stepId).data)
    const writeFailure = writing.catch((error: unknown) => error)
    const request = { courseId, stepId }
    const refusal = { kind: 'storage-unavailable', reason: 'read-failed' }
    try {
      await Promise.race([pending.promise, writing])
      await expect(readStep(request)).resolves.toEqual(refusal)
    } finally {
      release.resolve(undefined)
      await expect(writeFailure).resolves.toBeInstanceOf(Error)
    }
    await expect(readStep(request)).resolves.toEqual(refusal)
  })
})

test('a historical theory edition cannot prove a choice variant for the current exercise', async ({
  onTestFinished,
}) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store, 1)
    const snapshot = bindStepSnapshot(
      store,
      () => {},
      readers,
      () => Promise.resolve('Theory'),
    )
    const subject = snapshot.readChoiceSubject({ courseId, stepId, submissionId: uuid(23) })
    expect(subject).toMatchObject({ kind: 'subject', stepKind: 'exercise', stepVersion: 2 })
    assert(subject.kind === 'subject')
    const pins = { stepVersion: 1, presentationRevision: 2 }
    // A request without a variant can reach the version refusal; a claimed variant cannot.
    expect(subject.knownVariant({ ...pins, variantId: null })).toBe(true)
    expect(subject.knownVariant({ ...pins, variantId: uuid(24) })).toBe(false)
  })
})

// Failure changes reading/storage/step-snapshot.ts: no non-admitted course reaches the body.
test('refuses missing, draft, deleting and diagnostic courses before reading content', async ({
  onTestFinished,
}) => {
  await withStepStore(onTestFinished, async (store) => {
    const table = store.table('courses')
    const readText: Text = () => {
      throw new Error('Read a body before admission')
    }
    const { readStep, findPublishedSource } = bindStepSnapshot(store, () => {}, readers, readText)
    const request = { courseId, stepId }
    const notFound = { kind: 'course-not-found', courseId }
    await expect(readStep(request)).resolves.toEqual(notFound)
    const scenarios = [
      [
        {
          ...active,
          state: 'draft',
          currentPlanVersion: null,
          currentCompositions: [],
          preferences: null,
          rules: null,
          changeNumber: 0,
        },
        notFound,
      ],
      [
        {
          ...active,
          state: 'deleting',
          deletion: { confirmedAt: createdAt, sessionIds: [], lastFailure: 'private error' },
        },
        { kind: 'course-deleting', courseId, cleanupFailed: true },
      ],
      [
        {
          ...active,
          origin: {
            kind: 'package',
            packageTitle: 'Original',
            package: {
              packageId: uuid(13),
              sourceCourseId: uuid(14),
              packageVersion: 1,
              checksum: `sha256:${'ab'.repeat(32)}`,
            },
          },
        },
        { kind: 'diagnostic-required', courseId },
      ],
    ] as const
    for (const [data, refusal] of scenarios) {
      await table.put(courseId, { v: 1, owner: courseId, data })
      await expect(readStep(request)).resolves.toEqual(refusal)
      await expect(findPublishedSource(courseId, stepId, matchesVersion(2))).resolves.toEqual(
        refusal,
      )
    }
    const unreadable = { kind: 'content-unavailable', entity: 'course', id: courseId }
    await store.table('diagnostics').put(uuid(21), { v: 2, owner: courseId, data: {} })
    await expect(readStep(request)).resolves.toEqual({ ...unreadable, reason: 'record-newer' })
    await table.put(courseId, { v: 2, owner: courseId, data: active })
    await expect(readStep(request)).resolves.toEqual({ ...unreadable, reason: 'record-newer' })
    await table.put(courseId, { v: 1, owner: courseId, data: active })
    await expect(readStep(request)).resolves.toEqual({ ...unreadable, reason: 'record-damaged' })
  })
})

// Failure changes reading/storage/step-snapshot.ts: provenance never gives draft content access.
test('distinguishes known unfinished preparation from an absent step and store failure', async ({
  onTestFinished,
}) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store)
    const step = uuid(15)
    await store
      .table('compositions')
      .put(`${courseId}/${gap}/2`, { v: 2, owner: courseId, data: {} })
    await store.table('compositions').put(`${courseId}/${gap}/1`, {
      v: 1,
      owner: courseId,
      data: {
        courseId,
        moduleId: gap,
        compositionNumber: 1,
        planVersion: 1,
        createdAt,
        operationId: uuid(16),
        reason: 'first-preparation',
        lessons: [lesson(uuid(17), selected(step))],
      },
    })
    const readText: Text = () => {
      throw new Error('No step was published')
    }
    const { readStep, findPublishedSource, readDraftSubject } = bindStepSnapshot(
      store,
      () => {},
      readers,
      readText,
    )
    await expect(readStep({ courseId, stepId: step })).resolves.toEqual({
      kind: 'module-not-prepared',
      courseId,
      moduleId: gap,
    })
    const missing = { kind: 'entity-not-found', entity: 'step', id: uuid(18) }
    await expect(readStep({ courseId, stepId: uuid(18) })).resolves.toEqual(missing)
    await expect(findPublishedSource(courseId, uuid(18), matchesVersion(2))).resolves.toEqual(
      missing,
    )
    const signal = new AbortController().signal
    await expect(readDraftSubject({ courseId, stepId: step }, signal)).resolves.toStrictEqual({
      kind: 'module-not-prepared',
      courseId,
      moduleId: gap,
    })
    await expect(readDraftSubject({ courseId, stepId: removed }, signal)).resolves.toStrictEqual({
      kind: 'entity-not-found',
      entity: 'step',
      id: removed,
    })
    await expect(
      readDraftSubject({ courseId: otherCourse, stepId: step }, signal),
    ).resolves.toStrictEqual({
      kind: 'course-not-found',
      courseId: otherCourse,
    })
    await expect(readDraftSubject({ courseId, stepId }, signal)).resolves.toMatchObject({
      kind: 'current',
      stepKind: 'text',
      stepVersion: 2,
    })
    const currentCompositions = [
      ...active.currentCompositions,
      { moduleId: gap, compositionNumber: 1 },
    ]
    await store
      .table('courses')
      .put(courseId, { v: 1, owner: courseId, data: { ...active, currentCompositions } })
    await expect(readStep({ courseId, stepId: uuid(18) })).resolves.toEqual(missing)
    const broken = bindStepSnapshot(
      {
        table: () => {
          throw new Error('private storage fault')
        },
      },
      () => {},
      readers,
      readText,
    )
    await expect(broken.readStep({ courseId, stepId })).resolves.toEqual({
      kind: 'storage-unavailable',
      reason: 'read-failed',
    })
  })
})

// Failure changes reading/storage/step-snapshot.ts: StoredText uses its full reader, never its excerpt.
test('distinguishes unreadable records and text failures without replacing the requested pair', async ({
  onTestFinished,
}) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store)
    const row = content(stepId, 2, 1, 'Unused body')
    const block = row.blocks[0]
    assert(block)
    const full = `${'a'.repeat(2100)} complete.`
    const fileId = uuid(19)
    const text = {
      kind: 'file',
      fileId,
      length: 2110,
      checksum: row.checksum,
      excerpt: 'Not the full text',
    }
    const table = store.table('step_contents')
    const owner = `${courseId}/${stepId}`
    const key = `${owner}/2/1`
    let textFailure: Error | 'missing' | 'altered' | 'unreadable' | undefined
    const { readStep } = bindStepSnapshot(
      store,
      () => {},
      readers,
      (course, stored) => {
        assert(course === courseId && stored.kind === 'file' && stored.fileId === fileId)
        if (textFailure instanceof Error) throw textFailure
        if (textFailure) throw courseFileError(fileId, textFailure)
        return Promise.resolve(full)
      },
    )
    const request = { courseId, stepId }
    const refusal = { kind: 'content-unavailable', entity: 'step-version', id: `${stepId}/2` }
    await table.put(key, { v: 4, owner, data: row })
    await expect(readStep(request)).resolves.toEqual({ ...refusal, reason: 'record-newer' })
    await table.put(key, {
      v: 2,
      owner,
      data: {
        ...row,
        kind: 'exercise',
        exercise: { ...asyncTextExercise.spec, origin: row.origin },
      },
    })
    await expect(readStep(request)).resolves.toStrictEqual({ ...refusal, reason: 'record-damaged' })
    for (const blocks of [[], [{ ...block, kind: 'other' }]]) {
      await table.put(key, { v: 1, owner, data: { ...row, blocks } })
      await expect(readStep(request)).resolves.toEqual({ ...refusal, reason: 'record-damaged' })
    }
    const image = {
      kind: 'image',
      fileId,
      blockId: 'diagram',
      altText: 'Triangle',
      caption: null,
      modelSupplement: false,
      sources: [],
    }
    await table.put(key, { v: 1, owner, data: { ...row, blocks: [{ ...block, text }, image] } })
    await expect(readStep(request)).resolves.toMatchObject({
      kind: 'snapshot',
      blocks: [{ markdown: full }, image],
    })
    for (const reason of ['missing', 'altered', 'unreadable'] as const) {
      textFailure = reason
      await expect(readStep(request)).resolves.toEqual({ ...refusal, reason })
    }
    textFailure = new Error('test text reader defect')
    await expect(readStep(request)).rejects.toBe(textFailure)
    await store.table('compositions').put(`${courseId}/${moduleId}/3`, {
      v: 1,
      owner: courseId,
      data: {
        courseId,
        moduleId,
        compositionNumber: 3,
        planVersion: 1,
        reason: 'proposed-change',
        operationId: null,
        createdAt,
        lessons: [lesson(lessonId, selected(stepId, 2, 1, 1))],
      },
    })
    await expect(readStep(request)).resolves.toEqual({ ...refusal, reason: 'record-damaged' })
  })
})

test('reads only the current addressed draft and retains absent-envelope and disputed rows', async ({
  onTestFinished,
}) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store, 1)
    const owner = `${courseId}/${stepId}`
    const material = content(stepId, 2, 1, 'Current question')
    const contents = store.table('step_contents')
    const contentKey = `${owner}/2/1`
    const form = {
      v: 2,
      owner,
      data: {
        ...material,
        kind: 'exercise',
        exercise: { ...asyncTextExercise.spec, origin: material.origin },
      },
    }
    await contents.put(contentKey, form)
    const report = vi.fn<RecordDiagnosticSink>()
    const readText = vi.fn<Text>().mockResolvedValue('Current question')
    const { readStep, readDraftSubject } = bindStepSnapshot(store, report, readers, readText)
    const { getStep } = createStepService({
      read: readStep,
      projectSource: () => null,
      projectFile: () => null,
    })
    const request = { courseId, stepId }
    const refusal = { kind: 'content-unavailable', entity: 'step-version', id: `${stepId}/2` }
    await expect(getStep(request)).resolves.toStrictEqual({ ...refusal, reason: 'record-damaged' })
    const subject = await readDraftSubject(request, new AbortController().signal)
    assert.ok(subject.kind === 'current')
    expect(subject).toMatchObject({ stepKind: 'exercise', stepVersion: 2 })
    expect(subject.proveForm()).toStrictEqual({ ...refusal, reason: 'record-damaged' })
    expect(readText).not.toHaveBeenCalled()

    const publish = vi.fn()
    const saveDraft = createSaveDraft(new CourseWriteQueue(), {
      subject: readDraftSubject,
      read: () => assert.fail('A newer form must not read the draft slot'),
      put: () => assert.fail('A newer form must not write a draft'),
      publish,
      now: () => studiedAt,
      variants: { latest: vi.fn(), exact: vi.fn(), issue: vi.fn() },
    })
    const saveRequest = {
      ...request,
      stepVersion: 2,
      variantId: null,
      revision: 0,
      answer: { kind: 'text', value: 'Typed answer' },
    } as const
    const courseRefusal = {
      kind: 'content-unavailable',
      entity: 'course',
      id: courseId,
      reason: 'record-newer',
    }
    await contents.put(contentKey, { ...form, v: 4 })
    await expect(getStep(request)).resolves.toStrictEqual({ ...refusal, reason: 'record-newer' })
    await expect(saveDraft(saveRequest)).resolves.toStrictEqual(courseRefusal)
    await contents.put(contentKey, form)

    const checks = store.table('exercise_checks')
    const checkKey = `${owner}/2/1`
    const future = { v: 3, owner, data: { stepVersion: '2' } }
    await checks.put(checkKey, future)
    await expect(getStep(request)).resolves.toStrictEqual({ ...refusal, reason: 'record-newer' })
    await expect(saveDraft(saveRequest)).resolves.toStrictEqual(courseRefusal)
    expect(checks.get(checkKey)).toStrictEqual(future)
    expect(publish).not.toHaveBeenCalled()
    for (const [raw, reason] of [
      [{ ...future, owner: `${otherCourse}/${stepId}` }, 'record-damaged'],
      [{ ...future, owner: null }, 'record-damaged'],
      [{ ...future, v: 1 }, 'record-damaged'],
    ] as const) {
      await checks.put(checkKey, raw)
      await expect(getStep(request)).resolves.toStrictEqual({ ...refusal, reason })
      expect(checks.get(checkKey)).toStrictEqual(raw)
    }
    expect(readText).not.toHaveBeenCalled()
    await checks.put(checkKey, {
      v: 1,
      owner,
      data: {
        courseId,
        stepId,
        stepVersion: 2,
        checkVersion: 1,
        content: asyncTextExercise.check,
        checksum: material.checksum,
        createdAt,
      },
    })
    const admitted = await readDraftSubject(request, new AbortController().signal)
    assert.ok(admitted.kind === 'current')
    expect(admitted.proveForm()).toBeUndefined()
    expect(readText).not.toHaveBeenCalled()
    const drafts = store.table('drafts')
    const key = `${owner}/2`
    const expected = (draft: unknown) => ({
      kind: 'step',
      step: { kind: 'exercise', stepVersion: 2, presentationRevision: 1, exercise: { draft } },
    })
    await expect(getStep(request)).resolves.toMatchObject(expected({ state: 'none' }))

    const display = {
      stepVersion: 2,
      variantId: null,
      answer: { kind: 'text', value: '  exact 🧩  ' },
      revision: 3,
      updatedAt: studiedAt,
    }
    const data = { ...display, courseId, stepId, resetFromRevision: null }
    await drafts.put(key, { v: 1, owner, data })
    await expect(getStep(request)).resolves.toMatchObject(
      expected({ state: 'loaded', draft: display }),
    )

    for (const raw of [
      null,
      { v: 1, data },
      { v: 1, owner: null, data },
      { v: 1, owner, data: null },
    ]) {
      await drafts.put(key, raw)
      await expect(getStep(request)).resolves.toMatchObject(expected({ state: 'failed' }))
      expect(drafts.get(key)).toStrictEqual(raw)
    }
    for (const [raw, reason] of [
      [{ v: 1, owner: `${otherCourse}/${stepId}`, data }, 'record-damaged'],
      [{ v: 1, owner: `${otherCourse}/${stepId}` }, 'record-damaged'],
      [{ v: 1, data: { ...data, stepVersion: 1 } }, 'record-damaged'],
      [{ v: 1, owner: null, data: { ...data, stepVersion: 1 } }, 'record-damaged'],
      [{ v: 3, owner, data: { opaque: true } }, 'record-newer'],
      [{ v: 3, data: { opaque: true } }, 'record-newer'],
    ] as const) {
      await drafts.put(key, raw)
      await expect(getStep(request)).resolves.toStrictEqual({ ...refusal, reason })
      expect(drafts.get(key)).toStrictEqual(raw)
    }
    expect(report).toHaveBeenCalledWith({ table: 'drafts', key, problem: 'damaged' })
  })
})

test('projects only separately proved past answers and retains the current draft on formatting changes', async ({
  onTestFinished,
}) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store, 1)
    const owner = `${courseId}/${stepId}`
    const prev = content(stepId, 1, 2, 'Historical question')
    const current = content(stepId, 2, 1, 'Current question')
    for (const [version, presentationRevision, compositionNumber, material] of [
      [1, 2, 2, prev],
      [1, 9, 4, prev],
      [2, 1, 3, current],
    ] as const) {
      await store
        .table('step_contents')
        .put(`${owner}/${String(version)}/${String(presentationRevision)}`, {
          v: 2,
          owner,
          data: {
            ...material,
            presentationRevision,
            kind: 'exercise',
            exercise: { ...asyncTextExercise.spec, origin: material.origin },
          },
        })
      await store
        .table('compositions')
        .put(`${courseId}/${moduleId}/${String(compositionNumber)}`, {
          v: 1,
          owner: courseId,
          data: {
            courseId,
            moduleId,
            compositionNumber,
            planVersion: 1,
            reason: 'proposed-change',
            operationId: null,
            createdAt,
            lessons: [lesson(lessonId, selected(stepId, version, presentationRevision, 1))],
          },
        })
    }
    for (const [version, material] of [
      [1, prev],
      [2, current],
    ] as const) {
      await store.table('exercise_checks').put(`${owner}/${String(version)}/1`, {
        v: 1,
        owner,
        data: {
          courseId,
          stepId,
          stepVersion: version,
          checkVersion: 1,
          content: asyncTextExercise.check,
          checksum: material.checksum,
          createdAt,
        },
      })
    }
    const retained = { v: 2, owner, data: { opaque: true } }
    await store.table('drafts').put(`${owner}/1`, retained)
    const snapshot = bindStepSnapshot(
      store,
      () => {},
      readers,
      (_, body) =>
        body.kind === 'inline'
          ? Promise.resolve(body.text)
          : Promise.reject(new Error('Expected inline fixture')),
    )
    const { getStep } = createStepService({
      read: snapshot.readStep,
      projectSource: () => null,
      projectFile: () => null,
    })
    const request = { courseId, stepId, stepVersion: 1 }
    await expect(getStep(request)).resolves.toMatchObject({
      kind: 'step',
      step: {
        kind: 'exercise',
        isCurrentVersion: false,
        presentationRevision: 2,
        studied: null,
        next: { kind: 'program' },
        blocks: [{ markdown: 'Historical question' }],
        exercise: { checkVersion: 1, draft: { state: 'none' }, previousAnswer: null },
      },
    })
    await expect(getStep({ ...request, presentationRevision: 9 })).resolves.toStrictEqual({
      kind: 'entity-not-found',
      entity: 'step-version',
      id: `${stepId}/1`,
    })
    const drafts = store.table('drafts')
    const open = { courseId, stepId }
    await expect(getStep(open)).resolves.toMatchObject({
      step: { exercise: { draft: { state: 'none' }, previousAnswer: null } },
    })
    expect(drafts.get(`${owner}/1`)).toStrictEqual(retained)
    const save = (stepVersion: number, value: string) =>
      drafts.put(`${owner}/${String(stepVersion)}`, {
        v: 1,
        owner,
        data: {
          courseId,
          stepId,
          stepVersion,
          answer: { kind: 'text', value },
          variantId: null,
          revision: 3,
          resetFromRevision: null,
          updatedAt: studiedAt,
        },
      })
    await save(1, '  earlier choice  ')
    await save(9, 'Unpublished answer')
    const courses = store.table('courses')
    await courses.put(courseId, {
      v: 1,
      owner: courseId,
      data: {
        ...active,
        changeNumber: 2,
        currentCompositions: [{ moduleId, compositionNumber: 2 }],
      },
    })
    await expect(getStep(open)).resolves.toMatchObject({
      step: {
        isCurrentVersion: true,
        stepVersion: 1,
        blocks: [{ markdown: 'Historical question' }],
        exercise: {
          draft: { state: 'loaded', draft: { answer: { value: '  earlier choice  ' } } },
          previousAnswer: null,
        },
      },
    })
    await courses.put(courseId, { v: 1, owner: courseId, data: active })
    const earlier = {
      stepVersion: 1,
      shownForm: { kind: 'text' },
      variant: null,
      answer: { kind: 'text', value: '  earlier choice  ' },
      updatedAt: studiedAt,
    }
    await expect(getStep(open)).resolves.toMatchObject({
      step: { exercise: { draft: { state: 'none' }, previousAnswer: earlier } },
    })
    const contents = store.table('step_contents')
    const pastAddress = `${owner}/1/2`
    const provedForm = contents.get(pastAddress)
    const history = store.table('course_changes')
    const pastChange = `${courseId}/2`
    const provedChange = history.get(pastChange)
    const none = { step: { exercise: { draft: { state: 'none' }, previousAnswer: null } } }
    await history.put(pastChange, { v: 99, owner: courseId, data: {} })
    await expect(getStep(open)).resolves.toMatchObject(none)
    await history.put(pastChange, provedChange)
    await contents.put(pastAddress, { v: 99, owner, data: {} })
    await expect(getStep(open)).resolves.toMatchObject(none)
    await contents.put(pastAddress, provedForm)
    await drafts.put(`${owner}/1`, { v: 1, owner, data: {} })
    for (const fault of [
      new Error('Failure in an injected diagnostic sink'),
      new StoreError(
        { kind: 'write-failed', reason: 'backend-error' },
        'Not a historical read refusal',
      ),
    ]) {
      const { readStep } = bindStepSnapshot(
        store,
        ({ table }) => {
          if (table === 'drafts') throw fault
        },
        readers,
        () => Promise.resolve('Not reached'),
      )
      await expect(readStep(open)).rejects.toBe(fault)
    }
    await save(1, '  earlier choice  ')
    const getDraft = drafts.get.bind(drafts)
    const unavailablePast = vi.spyOn(drafts, 'get').mockImplementation((key) => {
      if (key === `${owner}/1`) throw new Error('Unconfirmed historical read')
      return getDraft(key)
    })
    try {
      await expect(getStep(open)).resolves.toMatchObject(none)
    } finally {
      unavailablePast.mockRestore()
    }
    for (const [table, address] of [
      ['compositions', `${courseId}/${moduleId}/2`],
      ['step_contents', pastAddress],
      ['exercise_checks', `${owner}/1/1`],
    ] as const) {
      const source = store.table(table)
      const get = source.get.bind(source)
      const unavailable = vi.spyOn(source, 'get').mockImplementation((key) => {
        if (key === address) throw new Error('Unconfirmed original condition read')
        return get(key)
      })
      try {
        await expect(getStep(open)).resolves.toMatchObject(none)
      } finally {
        unavailable.mockRestore()
      }
    }
    await save(2, 'Current choice')
    await expect(getStep(open)).resolves.toMatchObject({
      step: {
        stepVersion: 2,
        presentationRevision: 1,
        blocks: [{ markdown: 'Current question' }],
        exercise: {
          draft: {
            state: 'loaded',
            draft: {
              stepVersion: 2,
              revision: 3,
              variantId: null,
              answer: { kind: 'text', value: 'Current choice' },
            },
          },
          previousAnswer: earlier,
        },
      },
    })
    await expect(getStep(request)).resolves.toMatchObject({
      step: { exercise: { draft: { state: 'none' }, previousAnswer: null } },
    })
    const updated = content(stepId, 2, 2, 'Current question with formatting')
    await contents.put(`${owner}/2/2`, {
      v: 2,
      owner,
      data: {
        ...updated,
        kind: 'exercise',
        exercise: { ...asyncTextExercise.spec, origin: updated.origin },
      },
    })
    await store.table('compositions').put(`${courseId}/${moduleId}/3`, {
      v: 1,
      owner: courseId,
      data: {
        courseId,
        moduleId,
        compositionNumber: 3,
        planVersion: 1,
        reason: 'proposed-change',
        operationId: null,
        createdAt,
        lessons: [lesson(lessonId, selected(stepId, 2, 2, 1))],
      },
    })
    await expect(getStep(open)).resolves.toMatchObject({
      step: {
        isCurrentVersion: true,
        stepVersion: 2,
        presentationRevision: 2,
        blocks: [{ markdown: 'Current question with formatting' }],
        exercise: {
          draft: { state: 'loaded', draft: { answer: { value: 'Current choice' }, revision: 3 } },
          previousAnswer: earlier,
        },
      },
    })
    expect(drafts.get(`${owner}/1`)).toMatchObject({
      data: { answer: { value: '  earlier choice  ' }, revision: 3 },
    })
    await expectPreviousChoice(store, prev, updated)
  })
})

/**
 * @param store Existing native fixture with a proved previous and current publication.
 * @param previous Previously published condition material.
 * @param current Current published condition material.
 */
async function expectPreviousChoice(
  store: Store,
  previous: ReturnType<typeof content>,
  current: ReturnType<typeof content>,
) {
  const owner = `${courseId}/${stepId}`
  const options = [
    { itemId: 'b', markdown: 'Second' },
    { itemId: 'a', markdown: 'First' },
  ]
  const form = { kind: 'single-choice', options, shuffled: false, shownCount: null }
  for (const [stepVersion, material] of [
    [1, previous],
    [2, current],
  ] as const) {
    await store.table('step_contents').put(`${owner}/${String(stepVersion)}/2`, {
      v: 3,
      owner,
      data: {
        ...material,
        kind: 'exercise',
        exercise: { ...asyncTextExercise.spec, origin: material.origin, form },
      },
    })
    await store.table('exercise_checks').put(`${owner}/${String(stepVersion)}/1`, {
      v: 2,
      owner,
      data: {
        courseId,
        stepId,
        stepVersion,
        checkVersion: 1,
        checksum: material.checksum,
        createdAt,
        content: { ...asyncTextExercise.check, key: { kind: 'single-choice', correctIds: ['a'] } },
      },
    })
  }
  const drafts = store.table('drafts')
  await drafts.delete(`${owner}/2`)
  const answer = { kind: 'single-choice', optionIds: ['b'] }
  await drafts.put(`${owner}/1`, {
    v: 2,
    owner,
    data: {
      courseId,
      stepId,
      stepVersion: 1,
      revision: 1,
      resetFromRevision: null,
      variantId: null,
      answer,
      updatedAt: studiedAt,
    },
  })
  const { readStep } = bindStepSnapshot(
    store,
    () => {},
    readers,
    () => Promise.resolve('Published choice condition'),
  )
  await expect(readStep({ courseId, stepId })).resolves.toMatchObject({
    exercise: {
      draft: { state: 'none' },
      previousAnswer: {
        stepVersion: 1,
        shownForm: form,
        variant: null,
        answer,
        updatedAt: studiedAt,
      },
    },
  })
  await expect(readStep({ courseId, stepId, stepVersion: 1 })).resolves.toMatchObject({
    stepVersion: 1,
    exercise: { spec: { form }, draft: { state: 'none' }, previousAnswer: null },
  })
  await expectHistoricalChoiceCondition(store, previous)
}

/**
 * A historical edition is never issued again and an old answer needs its own proved condition.
 * @param store Existing native fixture with a proved previous and current publication.
 * @param previous Previously published condition material.
 */
async function expectHistoricalChoiceCondition(store: Store, previous: ReturnType<typeof content>) {
  const owner = `${courseId}/${stepId}`
  const address = { courseId, stepId, stepVersion: 1 }
  const current = { courseId, stepId }
  const edition = {
    ...previous,
    kind: 'exercise',
    exercise: {
      ...asyncTextExercise.spec,
      origin: previous.origin,
      hasVariants: true,
      form: {
        kind: 'single-choice',
        shuffled: true,
        shownCount: null,
        options: [
          { itemId: 'b', markdown: 'Second' },
          { itemId: 'a', markdown: 'First' },
        ],
      },
    },
  }
  await store.table('step_contents').put(`${owner}/1/2`, { v: 3, owner, data: edition })
  const variantId = uuid(99)
  const answer = { kind: 'single-choice', optionIds: ['b'] }
  const draft = { ...address, revision: 1, resetFromRevision: null, updatedAt: studiedAt }
  const drafts = store.table('drafts')
  await drafts.put(`${owner}/1`, { v: 2, owner, data: { ...draft, variantId: null, answer } })
  const exact = vi.fn<ChoiceVariantPorts['exact']>()
  const variants = {
    latest: vi.fn<ChoiceVariantPorts['latest']>(),
    exact,
    issue: vi.fn<ChoiceVariantPorts['issue']>(),
  }
  const { readStep } = bindStepSnapshot(
    store,
    () => {},
    readers,
    () => Promise.resolve('Choice'),
    undefined,
    variants,
  )
  await expect(readStep(address)).resolves.toMatchObject({
    exercise: { spec: { form: { options: [] } }, variant: null, draft: { state: 'none' } },
  })
  expect(variants.issue).not.toHaveBeenCalled()
  const absent = { exercise: { draft: { state: 'none' }, previousAnswer: null } }
  await expect(readStep(current)).resolves.toMatchObject(absent)
  await drafts.put(`${owner}/1`, {
    v: 1,
    owner,
    data: { ...draft, variantId: null, answer: { kind: 'text', value: 'Obsolete kind' } },
  })
  await expect(readStep(current)).resolves.toMatchObject(absent)
  await drafts.put(`${owner}/1`, { v: 2, owner, data: { ...draft, variantId, answer } })
  await expect(readStep(current)).resolves.toMatchObject(absent)
  exact.mockImplementationOnce(() => {
    throw new StoreError(
      {
        kind: 'content-unavailable',
        entity: 'step-version',
        id: `${stepId}/1`,
        reason: 'record-newer',
      },
      'History condition is not readable',
    )
  })
  await expect(readStep(current)).resolves.toMatchObject(absent)
  const fault = new Error('Unexpected condition port fault')
  exact.mockImplementationOnce(() => {
    throw fault
  })
  await expect(readStep(current)).rejects.toBe(fault)
  const variant = {
    variantId,
    values: [],
    orders: [{ list: 'options' as const, gapId: null, itemIds: ['a', 'b'] }],
  } satisfies NonNullable<ReturnType<ChoiceVariantPorts['exact']>>
  exact.mockReturnValueOnce(variant)
  await expect(readStep(current)).resolves.toMatchObject({
    exercise: {
      draft: { state: 'none' },
      previousAnswer: {
        stepVersion: 1,
        variant,
        answer,
        shownForm: {
          options: [
            { itemId: 'a', markdown: 'First' },
            { itemId: 'b', markdown: 'Second' },
          ],
        },
      },
    },
  })
  expect(variants.issue).not.toHaveBeenCalled()
}

test('proves the acting source without needing unreadable history', async ({ onTestFinished }) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store)
    const history = store.table('course_changes')
    await history.put(`${courseId}/2`, { v: 2, owner: courseId, data: {} })
    const report = () => {
      throw new Error('Unneeded history was read')
    }
    const { findPublishedSource } = bindStepSnapshot(store, report, readers, () => {
      throw new Error('Proof does not load a text body')
    })
    await expect(findPublishedSource(courseId, stepId, matchesVersion(2))).resolves.toEqual({
      kind: 'published',
      courseId,
      changeNumber: 3,
      ref: ref(2),
    })
  })
})

test('proves a historical source without reading older content or substituting a broken candidate', async ({
  onTestFinished,
}) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store)
    const owner = `${courseId}/${stepId}`
    const contents = store.table('step_contents')
    await contents.put(`${owner}/1/0`, { v: 4, owner, data: {} })
    const { findPublishedSource } = bindStepSnapshot(
      store,
      () => {},
      readers,
      () => {
        throw new Error('Proof does not load a text body')
      },
    )
    await expect(findPublishedSource(courseId, stepId, matchesVersion(1))).resolves.toEqual({
      kind: 'published',
      courseId,
      changeNumber: 3,
      ref: ref(1),
    })
    await expect(findPublishedSource(courseId, stepId, matchesVersion(9))).resolves.toEqual({
      kind: 'content-unavailable',
      entity: 'step-version',
      id: `${stepId}/1`,
      reason: 'record-newer',
    })
  })
})

test('stops full text reads at the first owned failure', async ({ onTestFinished }) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store)
    const row = content(stepId, 2, 1, 'First body')
    const block = row.blocks[0]
    assert(block)
    const owner = `${courseId}/${stepId}`
    await store.table('step_contents').put(`${owner}/2/1`, {
      v: 1,
      owner,
      data: {
        ...row,
        blocks: [
          block,
          { ...block, blockId: 'sibling', text: { kind: 'inline', text: 'Sibling body' } },
        ],
      },
    })
    const started: string[] = []
    const { readStep } = bindStepSnapshot(
      store,
      () => {},
      readers,
      (_, text) => {
        assert(text.kind === 'inline')
        started.push(text.text)
        if (text.text === 'First body') {
          return Promise.reject(courseFileError(uuid(19), 'unreadable'))
        }
        assert.fail('A sibling read outlived the failure of the first owned read')
      },
    )
    await expect(readStep({ courseId, stepId })).resolves.toEqual({
      kind: 'content-unavailable',
      entity: 'step-version',
      id: `${stepId}/2`,
      reason: 'unreadable',
    })
    expect(started).toEqual(['First body'])
  })
})

// Failure changes reading/storage/step-snapshot.ts: broken historical authority does not prove a pair.
test('does not silently replace an older edition when its publication proof cannot be read', async ({
  onTestFinished,
}) => {
  await withStepStore(onTestFinished, async (store) => {
    await seed(store)
    const { readStep, findPublishedSource } = bindStepSnapshot(
      store,
      () => {},
      readers,
      (_, text) => {
        assert(text.kind === 'inline')
        return Promise.resolve(text.text)
      },
    )
    const request = { courseId, stepId }
    const refusal = { kind: 'content-unavailable', entity: 'course', id: courseId }
    const history = store.table('course_changes')
    const historicalKey = `${courseId}/2`
    const saved = history.get(historicalKey)
    assert(saved)
    await history.put(historicalKey, { v: 2, owner: courseId, data: {} })
    await expect(readStep({ ...request, stepVersion: 1 })).resolves.toEqual({
      ...refusal,
      reason: 'record-newer',
    })
    await expect(findPublishedSource(courseId, stepId, matchesVersion(9))).resolves.toEqual({
      ...refusal,
      reason: 'record-newer',
    })
    await expect(findPublishedSource(courseId, removed, matchesVersion(1))).resolves.toEqual({
      kind: 'published',
      courseId,
      changeNumber: 3,
      ref: ref(1),
    })
    await expect(readStep(request)).resolves.toMatchObject({ kind: 'snapshot', stepVersion: 2 })
    await history.put(historicalKey, saved)
    await store.table('compositions').delete(`${courseId}/${moduleId}/2`)
    await expect(readStep({ ...request, stepVersion: 1 })).resolves.toEqual({
      ...refusal,
      reason: 'record-damaged',
    })
  })
})
