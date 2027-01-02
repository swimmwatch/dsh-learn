import { rmSync } from 'node:fs'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { ChangeCourse } from '../../packages/learn/src/host/authoring/service/change-course.ts'
import { publishCourseContent } from '../../packages/learn/src/host/authoring/service/publish-course-content.ts'
import { createAuthoredCoursePublication } from '../../packages/learn/src/host/authoring/storage/authored-course-publication.ts'
import { bindAuthoredPublication } from '../../packages/learn/src/host/authoring/storage/bind-authored-publication.ts'
import { checkAuthoredCourse } from '../../packages/learn/src/host/authoring/storage/check-authored-course.ts'
import { createCommitAuthoredCourse } from '../../packages/learn/src/host/authoring/storage/commit-authored-course.ts'
import {
  bindCourseChanges,
  bindPlanVersions,
  readPublishedChanges,
} from '../../packages/learn/src/host/authoring/storage/course-inventory.ts'
import { createCoursePublication } from '../../packages/learn/src/host/authoring/storage/course-publication.ts'
import { recoverCourseChanges } from '../../packages/learn/src/host/authoring/storage/recover-course-changes.ts'
import { bindCourseRecords } from '../../packages/learn/src/host/library/index.ts'
import {
  bindReadingCourseRecords,
  createAuthoredStepContent,
  createStoredText,
} from '../../packages/learn/src/host/reading/index.ts'
import { bindAuthoredModuleReadback } from '../../packages/learn/src/host/reading/storage/read-authored-module.ts'
import { parseStepContentRecord } from '../../packages/learn/src/host/reading/storage/step-content-record.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { captureDirectory } from '../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { envelopeSchema } from '../../packages/learn/src/host/storage/record-envelope.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { prepareStartupRecovery } from '../../packages/learn/src/host/storage/startup-recovery.ts'
import { type Context, withNativeStore } from './fixtures/native-store.ts'

type Store = Parameters<typeof recoverCourseChanges>[0]
const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const otherId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const createdAt = '2026-01-02T03:04:05.000Z'
const sessionId = 'fixture-session'
const generation = { kind: 'current' } as const
const courseRow = (id: string, title: string, changeNumber: number) => ({
  v: 1,
  owner: id,
  data: {
    courseId: id,
    title,
    shortDescription: null,
    description: null,
    iconFileId: null,
    origin: { kind: 'created' },
    state: 'draft',
    currentPlanVersion: null,
    currentCompositions: [],
    preferences: null,
    mainSessionId: null,
    lastPackageVersion: 0,
    rules: null,
    changeNumber,
    createdAt,
    creationKey: 'fixture-course',
    deletion: null,
  },
})
const changeRow = (id: string, changeNumber: number, title: string) => ({
  v: 1,
  owner: id,
  data: {
    courseId: id,
    changeNumber,
    planVersion: null,
    compositions: [],
    removedModuleIds: [],
    rulesBefore: null,
    rulesAfter: null,
    regradedSubmissionIds: [],
    acceptedMaterials: [],
    infoChanges: [{ field: 'title', value: title }],
    basis: { kind: 'direct-request', sessionId },
    createdAt,
  },
})
const before = courseRow(courseId, 'Geometry', 1)
const prior = changeRow(courseId, 1, 'Geometry')
const other = courseRow(otherId, 'Algebra', 1)
const rename = { courseId, title: 'Topology', expectedBasis: 1, sessionId, createdAt }

async function temporaryDatabase(onTestFinished: (cleanup: () => Promise<void>) => void) {
  const directory = await realpath(await mkdtemp(join(tmpdir(), 'dsh-learn-publication-')))
  onTestFinished(() => rm(directory, { recursive: true, force: true }))
  return async (
    exercise: (store: Store, context: Context, directory: string) => void | Promise<void>,
  ) => {
    await withNativeStore(join(directory, 'fixture.sqlite'), async (facility, context) => {
      const store = await facility.open(nativeDomain)
      try {
        await exercise(store, context, directory)
      } finally {
        await store.close()
      }
    })
  }
}

async function seed(store: Store) {
  await store.table('courses').put(courseId, before)
  await store.table('courses').put(otherId, other)
  await store.table('course_changes').put(`${courseId}/1`, prior)
}

function publication(store: Store, mayChange = true) {
  const ignore = () => {}
  const writer = createRecordWriter(store, createGenerationFence(generation), (id) => [
    bindCourseRecords(store, ignore).course(id),
    bindCourseChanges(store, ignore).course(id),
  ])
  return createCoursePublication(writer, { canChangeCourse: () => mayChange }, () => true)
}

test('publishes the deciding course after its change and keeps history on SQLite reopen', async ({
  onTestFinished,
}) => {
  const open = await temporaryDatabase(onTestFinished)
  await open(async (store, context) => {
    await seed(store)
    const order: string[] = []
    const unsubscribe = context.on('domain/changed', ({ table }) => {
      order.push(table)
    })
    const queue = new CourseWriteQueue()
    try {
      const service = new ChangeCourse(publication(store), queue, (id, number) => {
        order.push(`confirmed ${id}/${String(number)}`)
      })
      await expect(service.rename(rename)).resolves.toEqual({ kind: 'confirmed', changeNumber: 2 })
      expect(order).toEqual(['course_changes', 'courses', `confirmed ${courseId}/2`])
    } finally {
      unsubscribe()
      await queue.dispose()
    }
  })
  await open((store) => {
    const updated = changeRow(courseId, 2, 'Topology')
    expect(store.table('courses').get(courseId)).toEqual(courseRow(courseId, 'Topology', 2))
    expect(store.table('courses').get(otherId)).toEqual(other)
    expect(store.table('course_changes').get(`${courseId}/1`)).toEqual(prior)
    expect(store.table('course_changes').get(`${courseId}/2`)).toEqual(updated)
    expect([...readPublishedChanges(store, courseId, 2)]).toEqual([
      {
        table: 'course_changes',
        key: `${courseId}/2`,
        record: { kind: 'readable', owner: courseId, data: updated.data },
      },
      {
        table: 'course_changes',
        key: `${courseId}/1`,
        record: { kind: 'readable', owner: courseId, data: prior.data },
      },
    ])
  })
})

test('shares the fresh draft and numbered-recovery fences and reports newer content', async ({
  onTestFinished,
}) => {
  const open = await temporaryDatabase(onTestFinished)
  await open(async (store, context, directory) => {
    await store.table('courses').put(courseId, before)
    const bound = bindAuthoredPublication(store, generation, captureDirectory(directory))
    const queue = new CourseWriteQueue()
    const request = {
      courseId: otherId,
      createdAt,
      draft: { creationKey: 'fixture-draft', title: 'Geometry draft' },
    }
    const changes: string[] = []
    const unlisten = context.on('domain/changed', ({ table }) => changes.push(table))
    const check = (eligible: () => boolean) => {
      const { admission } = bound.ready({ canChangeCourse: eligible }, () => true)
      return publishCourseContent(
        { ...admission, prepare: vi.fn<() => Promise<undefined>>().mockResolvedValue(undefined) },
        queue,
        () => Promise.resolve(false),
        () => {},
      )
    }
    const newer = (id: string) => ({
      outcome: { kind: 'content-unavailable', entity: 'course', id, reason: 'record-newer' },
    })
    try {
      const futurePreservation = nativeDomain.tables.set_aside_records.recordVersion + 1
      for (const [table, key, row] of [
        ['last_places', otherId, { v: 2, owner: otherId, data: {} }],
        ['set_aside_records', otherId, { v: futurePreservation, owner: otherId, data: {} }],
        ['set_aside_records', otherId, { v: 2, owner: 'unknown', data: {} }],
      ] as const) {
        const rows = store.table(table)
        await rows.put(key, row)
        changes.length = 0
        await expect(check(() => true)(request)).rejects.toMatchObject(
          row.owner === otherId
            ? newer(otherId)
            : { outcome: { kind: 'storage-unavailable', reason: 'not-open' } },
        )
        expect(store.table('courses').get(otherId)).toBeUndefined()
        expect(changes).toEqual([])
        if (row.owner === otherId)
          expect([...bound.steps.recoverNumberedPublications.courses()]).toContain(otherId)
        else await expect(check(() => false)(request)).resolves.toEqual({ kind: 'unavailable' })
        await rows.delete(key)
      }
      const owner = `${courseId}/${otherId}`
      await store.table('step_contents').put(`${owner}/1/0`, { v: 4, owner, data: {} })
      const startup = await prepareStartupRecovery(bound.steps, 'current', queue.signal)
      expect(startup.eligibility.canChangeCourse(courseId)).toBe(false)
      changes.length = 0
      const existing = { courseId, createdAt }
      await expect(
        check(() => startup.eligibility.canChangeCourse(courseId))(existing),
      ).rejects.toMatchObject(newer(courseId))
      expect(store.table('courses').get(courseId)).toEqual(before)
      expect(changes).toEqual([])
    } finally {
      unlisten()
      await queue.dispose()
    }
  })
})

test('refuses a higher interrupted change across a number gap until numbered recovery', async ({
  onTestFinished,
}) => {
  const open = await temporaryDatabase(onTestFinished)
  const interrupted = changeRow(courseId, 3, 'Interrupted title')
  const unrelated = changeRow(otherId, 4, 'Unrelated title')
  await open(async (store) => {
    await seed(store)
    const changes = store.table('course_changes')
    const notices: number[] = []
    const queue = new CourseWriteQueue()
    const service = new ChangeCourse(publication(store), queue, (_, number) => {
      notices.push(number)
    })
    try {
      await changes.put(`${courseId}/3`, interrupted)
      await changes.put(`${otherId}/4`, unrelated)
      await expect(service.rename(rename)).resolves.toEqual({ kind: 'interrupted-number' })
      expect(store.table('courses').get(courseId)).toEqual(before)
      expect(changes.get(`${courseId}/2`)).toBeUndefined()
      expect(changes.get(`${courseId}/3`)).toEqual(interrupted)
      expect(notices).toEqual([])

      await changes.put(`${courseId}/03`, interrupted)
      await expect(service.rename(rename)).rejects.toMatchObject({
        outcome: { kind: 'storage-unavailable', reason: 'not-open' },
      })
      expect(changes.get(`${courseId}/03`)).toEqual(interrupted)
      expect(notices).toEqual([])
      await changes.delete(`${courseId}/03`)

      const plans = store.table('plan_versions')
      const malformedPlanKey = `${courseId}/01`
      await plans.put(malformedPlanKey, { v: 1, owner: courseId, data: null })
      await expect(recoverCourseChanges(store, generation, courseId)).resolves.toBe(false)
      expect(changes.get(`${courseId}/3`)).toEqual(interrupted)
      expect(store.table('courses').get(courseId)).toEqual(before)
      await plans.delete(malformedPlanKey)

      await expect(recoverCourseChanges(store, generation, courseId)).resolves.toBe(true)
      await expect(service.rename(rename)).resolves.toEqual({ kind: 'confirmed', changeNumber: 2 })
      expect(notices).toEqual([2])
    } finally {
      await queue.dispose()
    }
  })
  await open((store) => {
    const changes = store.table('course_changes')
    expect(store.table('courses').get(courseId)).toEqual(courseRow(courseId, 'Topology', 2))
    expect(changes.get(`${courseId}/1`)).toEqual(prior)
    expect(changes.get(`${courseId}/2`)).toEqual(changeRow(courseId, 2, 'Topology'))
    expect(changes.get(`${courseId}/3`)).toBeUndefined()
    expect(changes.get(`${otherId}/4`)).toEqual(unrelated)
    expect(store.table('courses').get(otherId)).toEqual(other)
  })
})

test('refuses stale and interrupted renames and reuses a number only after recovery', async ({
  onTestFinished,
}) => {
  const open = await temporaryDatabase(onTestFinished)
  const pending = changeRow(courseId, 2, 'Interrupted title')
  await open(async (store) => {
    const changes = store.table('course_changes')
    const confirmed: number[] = []
    const queue = new CourseWriteQueue()
    const service = new ChangeCourse(publication(store), queue, (_, number) => {
      confirmed.push(number)
    })
    try {
      await expect(service.rename(rename)).resolves.toEqual({ kind: 'unavailable' })
      await expect(service.rename({ ...rename, courseId: 'invalid' })).resolves.toEqual({
        kind: 'unavailable',
      })
      await store.table('courses').put(courseId, null)
      await expect(service.rename(rename)).rejects.toMatchObject({
        outcome: { kind: 'content-unavailable', reason: 'record-damaged' },
      })
      await seed(store)
      const blocked = new ChangeCourse(publication(store, false), queue, () => {})
      await expect(blocked.rename(rename)).resolves.toEqual({ kind: 'unavailable' })
      await expect(service.rename({ ...rename, expectedBasis: 0 })).resolves.toEqual({
        kind: 'course-changed',
      })
      await expect(service.rename({ ...rename, createdAt: 'not-a-timestamp' })).rejects.toThrow(
        'Invalid course record write',
      )
      expect(store.table('courses').get(courseId)).toEqual(before)
      expect(changes.get(`${courseId}/2`)).toBeUndefined()
      await changes.put(`${courseId}/2`, pending)
      await expect(service.rename(rename)).resolves.toEqual({ kind: 'interrupted-number' })
      expect(confirmed).toEqual([])
    } finally {
      await queue.dispose()
    }
  })
  await open(async (store) => {
    const changes = store.table('course_changes')
    expect(store.table('courses').get(courseId)).toEqual(before)
    expect(changes.get(`${courseId}/1`)).toEqual(prior)
    expect(changes.get(`${courseId}/2`)).toEqual(pending)
    expect([...readPublishedChanges(store, courseId, 1)].map(({ key }) => key)).toEqual([
      `${courseId}/1`,
    ])
    await expect(recoverCourseChanges(store, generation, courseId)).resolves.toBe(true)
    expect(changes.get(`${courseId}/2`)).toBeUndefined()
    const queue = new CourseWriteQueue()
    try {
      const service = new ChangeCourse(publication(store), queue, () => {})
      await expect(service.rename(rename)).resolves.toEqual({ kind: 'confirmed', changeNumber: 2 })
    } finally {
      await queue.dispose()
    }
  })
})

test('prepares hidden native dependents without replacing occupied versions', async ({
  onTestFinished,
}) => {
  await expect(authoredPublicationFixture(onTestFinished, false)).resolves.toBeUndefined()
})

test('refuses fixture exercise content in the authored theory readback', async ({
  onTestFinished,
}) => {
  const open = await temporaryDatabase(onTestFinished)
  await open(async (store) => {
    const moduleId = otherId
    const compositionNumber = 1
    const step = {
      stepId: otherId,
      stepVersion: 1,
      presentationRevision: 0,
      checkVersion: null,
      learnerActions: [],
    }
    const key = `${courseId}/${step.stepId}/1/0`
    const origin = {
      origin: 'created',
      source: null,
      changes: null,
      checkIsOwn: true,
      licence: null,
    }
    const data = {
      courseId,
      stepId: step.stepId,
      stepVersion: 1,
      presentationRevision: 0,
      kind: 'exercise',
      video: null,
      origin,
      blocks: [
        {
          kind: 'text',
          blockId: 'body',
          text: { kind: 'inline', text: 'Question' },
          sources: [],
          modelSupplement: false,
        },
      ],
      checksum: `sha256:${'42'.repeat(32)}`,
      createdAt,
      exercise: {
        form: { kind: 'text' },
        maxPoints: 1,
        grading: { kind: 'exact' },
        scoringText: 'One point.',
        successText: 'Give one answer.',
        hasVariants: false,
        origin,
      },
    }
    await store.table('compositions').put(`${courseId}/${moduleId}/1`, {
      v: 1,
      owner: courseId,
      data: {
        courseId,
        moduleId,
        compositionNumber,
        planVersion: 1,
        createdAt,
        reason: 'proposed-change',
        operationId: null,
        lessons: [{ lessonId: otherId, title: 'Question', steps: [step] }],
      },
    })
    expect(parseStepContentRecord(key, data)).toStrictEqual(data)
    await store.table('step_contents').put(key, { v: 2, owner: `${courseId}/${step.stepId}`, data })
    const readback = bindAuthoredModuleReadback(
      (table, key) => store.table(table).get(key),
      () => Promise.reject(new Error('Authored readback must refuse before reading the exercise')),
    )
    await expect(readback(courseId, 1, { moduleId, compositionNumber })).rejects.toMatchObject({
      outcome: {
        kind: 'content-unavailable',
        entity: 'step-version',
        id: key,
        reason: 'record-damaged',
      },
    })
  })
})

test('publishes the whole authored view at the deciding ACK and preserves history on reopen', async ({
  onTestFinished,
}) => {
  await expect(authoredPublicationFixture(onTestFinished, true)).resolves.toBeUndefined()
})

test('rereads queued authored changes for one course without blocking another', async ({
  onTestFinished,
}) => {
  await expect(authoredPublicationFixture(onTestFinished, 'concurrent')).resolves.toBeUndefined()
})

test('establishes and reuses a guarded authored draft across SQLite reopen', async ({
  onTestFinished,
}) => {
  await expect(authoredPublicationFixture(onTestFinished, 'draft')).resolves.toBeUndefined()
})

/**
 * Pair each publication boundary with its own store history; reopen to distinguish durable state from live observations.
 * @param onTestFinished - Owns deletion of the database after all assertions against reopened state.
 * @param deciding - Selects preparation/refusals, final publication, a concurrent publication, or draft replay.
 */
async function authoredPublicationFixture(
  onTestFinished: (cleanup: () => Promise<void>) => void,
  deciding: boolean | 'concurrent' | 'draft',
) {
  const open = await temporaryDatabase(onTestFinished)
  const id = courseId
  const moduleId = '93e371c6-5518-4d58-bf62-3b3667e2a41e'
  const initial = before
  const text = '🪐'.repeat(2001)
  const reserved = { v: 1, owner: id, data: {} }
  const interrupted = changeRow(id, 3, 'Interrupted')
  const ignore = () => {}
  const snapshots = (store: Store, report: Parameters<typeof bindCourseRecords>[1]) => [
    bindCourseRecords(store, report),
    bindCourseChanges(store, report),
    bindPlanVersions(store, report),
    ...bindReadingCourseRecords(store, report),
  ]
  let checkHistory: ((store: Store, directory: string) => Promise<void>) | undefined
  await open(async (store, context, directory) => {
    await store.table('courses').put(id, initial)
    await store.table('courses').put(otherId, other)
    await store.table('course_changes').put(`${id}/1`, prior)
    await store.table('plan_versions').put(`${id}/7`, reserved)
    await store.table('compositions').put(`${id}/${moduleId}/8`, reserved)
    await store
      .table('step_contents')
      .put(`${id}/${moduleId}/9/0`, { ...reserved, owner: `${id}/${moduleId}` })
    const writer = createRecordWriter(store, createGenerationFence(generation), (course) =>
      snapshots(store, ignore).map((reader) => reader.course(course)),
    )
    let cancelDuringStaging: AbortController | undefined
    const staging: { failure?: Error } = {}
    const owned = captureDirectory(directory)
    const files = createStoredText(
      {
        ...owned,
        verify() {
          owned.verify()
          if (staging.failure) throw staging.failure
          cancelDuringStaging?.abort()
        },
      },
      writer,
    )
    const prepare = createAuthoredCoursePublication(
      writer,
      files,
      createAuthoredStepContent(writer, files),
    )
    const rows: unknown[] = []
    const queue = new CourseWriteQueue()
    const stop = context.on('domain/changed', ({ table }) =>
      rows.push([table, store.table('courses').get(id)]),
    )
    const preparedModule = { moduleId, lessonId: moduleId, stepId: moduleId, text }
    const input: Parameters<typeof prepare>[0] = {
      courseId: id,
      preparedModules: [preparedModule],
      createdAt,
      plan: {
        modules: [
          {
            moduleId,
            title: 'Geometry',
            learnerActions: [],
            topics: [],
            prerequisites: [],
            sources: [],
            fromModelKnowledge: true,
            expectedPractice: '',
            workload: { minHours: 0, maxHours: 0 },
            weightPercent: 100,
            maxPoints: 1,
            execution: { required: false, languages: [] },
          },
        ],
        rules: { passThreshold: 1, attemptLimit: null, countingRule: 'best' },
        materials: [],
        courseTexts: null,
        summary: null,
        limitations: [],
        coverage: [],
        withoutFullBase: false,
      },
    }
    const preferences = {
      language: 'en',
      detail: null,
      readingLanguages: [],
      exampleContext: null,
      formatLimits: null,
    }
    const basis = { kind: 'confirmation', confirmationId: otherId, proposalId: moduleId } as const
    const request = { ...input, preferences, basis }
    if (deciding === 'draft') {
      stop()
      const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41d'
      const draft = { creationKey: 'fixture-draft', title: 'Geometry draft' }
      const candidate = { ...request, courseId, draft, expectedBasis: 0 }
      const read = (store: Store) => bindCourseRecords(store, ignore).course(courseId).records
      const publisher = (
        store: Store,
        directory: string,
        scope: CourseWriteQueue,
        guard: () => boolean,
      ) => {
        const { admission, commit } = bindAuthoredPublication(
          store,
          generation,
          captureDirectory(directory),
        ).ready({ canChangeCourse: guard }, () => true)
        return publishCourseContent(admission, scope, commit, ignore)
      }
      const after = new AbortController()
      const stopAfterDraft = context.on('domain/changed', ({ table }) => {
        if (table === 'courses') after.abort()
      })
      let before: AbortController | undefined
      const publish = publisher(store, directory, queue, () => {
        before?.abort()
        return true
      })
      try {
        await expect(publish(candidate, after.signal)).resolves.toEqual({ kind: 'cancelled' })
        expect(read(store)).toMatchObject([
          [
            courseId,
            {
              kind: 'readable',
              data: {
                state: 'draft',
                title: 'Geometry draft',
                creationKey: 'fixture-draft',
                changeNumber: 0,
                currentPlanVersion: null,
                currentCompositions: [],
                preferences: null,
                mainSessionId: null,
              },
            },
          ],
        ])
        expect(store.table('course_changes').get(`${courseId}/1`)).toBeUndefined()
        const unused = '93e371c6-5518-4d58-bf62-3b3667e2a41c'
        await expect(publish({ ...candidate, courseId: 'invalid' })).resolves.toEqual({
          kind: 'unavailable',
        })
        await expect(
          publish({ ...candidate, courseId: unused, draft: { ...draft, creationKey: '' } }),
        ).resolves.toEqual({ kind: 'unavailable' })
        before = new AbortController()
        await expect(publish({ ...candidate, courseId: unused }, before.signal)).resolves.toEqual({
          kind: 'cancelled',
        })
        expect(store.table('courses').get(unused)).toBeUndefined()
      } finally {
        stopAfterDraft()
        await queue.dispose()
      }
      const original = read(store)
      /**
       * Compare the refused replacement with the reopened original before replaying the same
       * creation identity. Replay must remain idempotent even when its proposed title differs.
       * @param reopened - Store reopened after the initial publication.
       * @param directory - The original owned file placement boundary.
       */
      checkHistory = async (reopened, directory) => {
        const queue = new CourseWriteQueue()
        try {
          const publish = publisher(reopened, directory, queue, () => true)
          const conflict = { ...candidate, draft: { ...draft, creationKey: 'different-key' } }
          await expect(publish(conflict)).resolves.toEqual({ kind: 'unavailable' })
          expect(read(reopened)).toEqual(original)
          await expect(
            publish({ ...candidate, draft: { ...draft, title: 'Do not replace' } }),
          ).resolves.toEqual({ kind: 'confirmed', changeNumber: 1 })
          expect(read(reopened)).toMatchObject([
            [
              courseId,
              {
                data: {
                  state: 'active',
                  title: 'Geometry draft',
                  creationKey: 'fixture-draft',
                  changeNumber: 1,
                  createdAt,
                },
              },
            ],
          ])
          expect(reopened.table('courses').get(otherId)).toEqual(other)
        } finally {
          await queue.dispose()
        }
      }
      return
    }
    if (deciding === 'concurrent') {
      stop()
      const entered = Promise.withResolvers<undefined>()
      const resume = Promise.withResolvers<undefined>()
      const gate = createCoursePublication(writer, { canChangeCourse: () => true }, () => true)
      const commit = createCommitAuthoredCourse(writer)
      const publish = publishCourseContent(
        checkAuthoredCourse(writer, gate, prepare),
        queue,
        async (verified, signal) => {
          if (verified.input.courseId === id && verified.changeNumber === 2) {
            entered.resolve(undefined)
            await resume.promise
          }
          return commit(verified, signal)
        },
        ignore,
      )
      const first = publish({ ...request, expectedBasis: 1 })
      try {
        await Promise.race([
          entered.promise,
          first.then(() => {
            throw new Error('First change was not held')
          }),
        ])
        const stale = publish({ ...request, expectedBasis: 1 })
        const next = publish({
          ...request,
          preparedModules: [{ ...preparedModule, text: 'Follow-up' }],
        })
        let independent: unknown
        const otherChange = publish({ ...request, courseId: otherId }).then((result) => {
          independent = result
          return result
        })
        await vi.waitFor(() => {
          expect(independent).toEqual({ kind: 'confirmed', changeNumber: 2 })
        })
        expect(store.table('courses').get(id)).toEqual(initial)
        resume.resolve(undefined)
        await expect(Promise.all([first, stale, next, otherChange])).resolves.toEqual([
          { kind: 'confirmed', changeNumber: 2 },
          { kind: 'course-changed' },
          { kind: 'confirmed', changeNumber: 3 },
          { kind: 'confirmed', changeNumber: 2 },
        ])
        expect([...store.table('plan_versions').entries()].map(([key]) => key).sort()).toEqual(
          [`${id}/7`, `${id}/8`, `${id}/9`, `${otherId}/1`].sort(),
        )
        expect(store.table('course_changes').get(`${id}/3`)).toMatchObject({
          data: { planVersion: 9 },
        })
      } finally {
        resume.resolve(undefined)
        await queue.dispose()
      }
      return
    }
    if (deciding) {
      stop()
      input.plan.courseTexts = { title: 'Geometry II', shortDescription: null, description: null }
      const later: Parameters<typeof prepare>[0] = structuredClone(input)
      later.preparedModules = [{ ...preparedModule, text: '🔭'.repeat(2001) }]
      const [laterModule] = later.plan.modules
      if (!laterModule) throw new Error('Missing fixture plan module')
      laterModule.title = 'Topology'
      later.plan.rules.attemptLimit = 2
      const authority = (version: number) => ({
        ...before,
        data: {
          ...before.data,
          state: 'active',
          title: 'Geometry II',
          preferences,
          rules: version === 1 ? input.plan.rules : later.plan.rules,
          currentPlanVersion: version + 7,
          currentCompositions: [{ moduleId, compositionNumber: version + 8 }],
          changeNumber: version + 1,
        },
      })
      /**
       * Follow the same publication through plan, composition and file text so a mixed revision cannot pass.
       * @param store - Store from the current or reopened fixture lifetime.
       * @param directory - Owned directory that must still hold the exact text for the selected revision.
       * @param version - Logical fixture revision, before accounting for deliberately occupied counters.
       */
      async function expectView(store: Store, directory: string, version: number) {
        const fixture = version === 1 ? input : later
        const planVersion = version + 7
        const plan = store.table('plan_versions').get(`${id}/${String(planVersion)}`)
        const { data } = envelopeSchema.parse(plan)
        expect(data).toEqual({ ...fixture.plan, courseId: id, planVersion, createdAt })
        const row = store.table('compositions').get(`${id}/${moduleId}/${String(version + 8)}`)
        expect(row).toMatchObject({
          data: {
            planVersion: version + 7,
            lessons: [
              {
                lessonId: moduleId,
                title: version === 1 ? 'Geometry' : 'Topology',
                steps: [{ stepId: moduleId, stepVersion: version + 9 }],
              },
            ],
          },
        })
        const key = `${courseId}/${moduleId}/${String(version + 9)}/0`
        const raw = envelopeSchema.parse(store.table('step_contents').get(key))
        const block = parseStepContentRecord(key, raw.data)?.blocks[0]
        if (block?.kind !== 'text') throw new Error('Missing published text')
        const writer = createRecordWriter(store, createGenerationFence(generation), () => undefined)
        await expect(
          createStoredText(captureDirectory(directory), writer).read(courseId, block.text),
        ).resolves.toBe(fixture.preparedModules[0]?.text)
      }
      const gate = createCoursePublication(writer, { canChangeCourse: () => true }, () => true)
      const observed: unknown[] = []
      const controller = new AbortController()
      const observeAuthority = context.on('domain/changed', ({ table }) => {
        if (table !== 'course_changes' && table !== 'courses') return
        observed.push([table, store.table('courses').get(courseId)])
        if (table === 'courses') controller.abort()
      })
      const publish = publishCourseContent(
        checkAuthoredCourse(writer, gate, prepare),
        queue,
        createCommitAuthoredCourse(writer),
        (id, number) =>
          queue.within(id, () => {
            observed.push(['confirmed', number])
            return number === 3 ? Promise.reject(new Error('Observer failed')) : Promise.resolve()
          }),
      )
      try {
        // @ts-expect-error Exercise a malformed runtime basis at the internal service seam.
        const nullBasis = publish({ ...request, expectedBasis: null })
        await expect(nullBasis).resolves.toEqual({ kind: 'course-changed' })
        const invalid = [
          { ...request, basis: { ...basis, confirmationId: 'not-an-id' } },
          { ...request, preferences: { ...preferences, language: '' } },
        ]
        for (const candidate of invalid) {
          await expect(publish(candidate)).rejects.toThrow(TypeError)
          expect(store.table('courses').get(id)).toEqual(initial)
          expect([...store.table('course_files').entries()]).toEqual([])
          expect([...store.table('step_contents').entries()]).toHaveLength(1)
          expect([...store.table('plan_versions').entries()]).toHaveLength(1)
          expect([...store.table('compositions').entries()]).toHaveLength(1)
          expect([...store.table('course_changes').entries()]).toEqual([[`${id}/1`, prior]])
        }
        expect(observed).toEqual([])
        await expect(publish({ ...input, preferences, basis }, controller.signal)).resolves.toEqual(
          {
            kind: 'confirmed',
            changeNumber: 2,
          },
        )
        await expect(publish({ ...later, preferences, basis, expectedBasis: 2 })).resolves.toEqual({
          kind: 'confirmed',
          changeNumber: 3,
        })
        expect(observed).toEqual([
          ['course_changes', before],
          ['courses', authority(1)],
          ['confirmed', 2],
          ['course_changes', authority(1)],
          ['courses', authority(2)],
          ['confirmed', 3],
        ])
        for (const version of [1, 2]) await expectView(store, directory, version)
      } finally {
        observeAuthority()
        await queue.dispose()
      }
      checkHistory = async (store, directory) => {
        expect(store.table('courses').get(id)).toEqual(authority(2))
        for (const version of [1, 2]) {
          expect(store.table('course_changes').get(`${id}/${String(version + 1)}`)).toMatchObject({
            data: {
              changeNumber: version + 1,
              planVersion: version + 7,
              compositions: [{ moduleId, compositionNumber: version + 8 }],
              basis,
            },
          })
          await expectView(store, directory, version)
        }
      }
      return
    }
    try {
      await expect(prepare(input, AbortSignal.abort())).resolves.toBeUndefined()
      await expect(
        queue.within(id, (signal) =>
          prepare(
            { ...input, preparedModules: [{ ...preparedModule, lessonId: 'invalid' }] },
            signal,
          ),
        ),
      ).rejects.toThrow('Invalid authored composition')
      await expect(queue.within(id, (signal) => prepare(input, signal))).resolves.toMatchObject({
        planVersion: 8,
        compositions: [{ moduleId, compositionNumber: 9 }],
        dependencies: [{ stepVersion: 10 }],
      })
      const order = ['course_files', 'step_contents', 'plan_versions', 'compositions']
      expect(rows).toEqual(order.map((table) => [table, initial]))
      for (const cancelAt of ['course_files', 'step_contents', 'plan_versions']) {
        const compositions = [...store.table('compositions').entries()]
        const controller = new AbortController()
        const unsubscribe = context.on('domain/changed', ({ table }) => {
          if (table === cancelAt) controller.abort()
        })
        try {
          await expect(
            queue.within(id, (signal) => prepare(input, signal), controller.signal),
          ).resolves.toBeUndefined()
          expect([...store.table('compositions').entries()]).toEqual(compositions)
        } finally {
          unsubscribe()
        }
      }
      const metadata = [...store.table('course_files').entries()]
      cancelDuringStaging = new AbortController()
      await expect(
        queue.within(id, (signal) => prepare(input, signal), cancelDuringStaging.signal),
      ).resolves.toBeUndefined()
      expect(cancelDuringStaging.signal.aborted).toBe(true)
      expect([...store.table('course_files').entries()]).toEqual(metadata)
      cancelDuringStaging = undefined

      let eligible = false
      let available = true
      let handoffs = 0
      type Prepared = NonNullable<Awaited<ReturnType<typeof prepare>>>
      function preparedFixtureModule({ compositions, dependencies }: Prepared) {
        const [composition] = compositions
        const [dependency] = dependencies
        if (!composition || !dependency) throw new Error('Missing prepared fixture module')
        return { ...composition, stepVersion: dependency.stepVersion }
      }
      const disturbance: { run?: (prepared: Prepared) => Promise<unknown> } = {}
      const gate = createCoursePublication(
        writer,
        { canChangeCourse: () => eligible },
        () => available,
      )
      const admission = checkAuthoredCourse(writer, gate, async (...args) => {
        const prepared = await prepare(...args)
        if (prepared) await disturbance.run?.(prepared)
        return prepared
      })
      const cancelled = new AbortController()
      const publish = publishCourseContent(
        admission,
        queue,
        (verified, signal) => {
          const { course, prepared } = verified
          handoffs++
          expect(course).toEqual(initial.data)
          expect(preparedFixtureModule(prepared).moduleId).toBe(moduleId)
          expect(store.table('courses').get(id)).toEqual(initial)
          cancelled.abort()
          return createCommitAuthoredCourse(writer)(verified, signal)
        },
        ignore,
      )
      await expect(publish(request)).resolves.toEqual({ kind: 'unavailable' })
      eligible = true
      const closing = queue.within(id, () => {
        available = false
        return Promise.resolve()
      })
      await expect(publish(request)).resolves.toEqual({ kind: 'unavailable' })
      await closing
      await expect(publish(request)).resolves.toEqual({ kind: 'unavailable' })
      available = true
      for (const absent of ['invalid-uuid', moduleId])
        await expect(publish({ ...request, courseId: absent })).resolves.toEqual({
          kind: 'unavailable',
        })
      await store.table('courses').put(id, { ...initial, data: {} })
      await expect(publish(request)).rejects.toMatchObject({
        outcome: { reason: 'record-damaged' },
      })
      await store.table('courses').put(id, courseRow(id, 'Geometry', Number.MAX_SAFE_INTEGER))
      await expect(publish(request)).resolves.toEqual({ kind: 'unavailable' })
      await store.table('courses').put(id, initial)
      await expect(publish(request, AbortSignal.abort())).resolves.toEqual({ kind: 'cancelled' })
      cancelDuringStaging = new AbortController()
      await expect(publish(request, cancelDuringStaging.signal)).resolves.toEqual({
        kind: 'cancelled',
      })
      cancelDuringStaging = undefined
      staging.failure = new Error('Owned directory proof failed')
      await expect(publish(request)).rejects.toMatchObject({
        outcome: { kind: 'write-failed', reason: 'backend-error' },
      })
      delete staging.failure
      await expect(publish({ ...request, expectedBasis: 0 })).resolves.toEqual({
        kind: 'course-changed',
      })
      await store.table('course_changes').put(`${id}/3`, interrupted)
      await expect(publish(request)).resolves.toEqual({ kind: 'interrupted-number' })
      expect(store.table('course_changes').get(`${id}/3`)).toEqual(interrupted)
      expect(handoffs).toBe(0)
      expect([...store.table('course_files').entries()]).toEqual(metadata)
      await store.table('course_changes').delete(`${id}/3`)
      await expect(publish(request, cancelled.signal)).resolves.toEqual({ kind: 'cancelled' })
      expect(handoffs).toBe(1)
      const knownFiles = new Set([...store.table('course_files').entries()].map(([key]) => key))
      disturbance.run = () => {
        const key = [...store.table('course_files').entries()].find(
          ([key]) => !knownFiles.has(key),
        )?.[0]
        const fileId = key?.split('/')[1]
        if (!fileId) throw new Error('Missing prepared file in fixture')
        rmSync(join(directory, 'course-files', id, `${fileId}.blob`))
        return Promise.resolve()
      }
      await expect(publish(request)).rejects.toMatchObject({
        outcome: { kind: 'content-unavailable', entity: 'file', reason: 'missing' },
      })
      disturbance.run = (prepared) =>
        store.table('plan_versions').delete(`${id}/${String(prepared.planVersion)}`)
      await expect(publish(request)).rejects.toMatchObject({
        outcome: { kind: 'content-unavailable', entity: 'plan-version', reason: 'record-damaged' },
      })
      disturbance.run = ({ planVersion }) =>
        store.table('plan_versions').put(`${id}/${String(planVersion)}`, {
          ...reserved,
          data: {
            ...input.plan,
            summary: null,
            limitations: ['Unexpected'],
            courseId: id,
            planVersion,
            createdAt,
          },
        })
      await expect(publish(request)).rejects.toMatchObject({
        outcome: { reason: 'record-damaged' },
      })
      const compositions = store.table('compositions')
      disturbance.run = (prepared) => {
        const { planVersion } = prepared
        const { compositionNumber } = preparedFixtureModule(prepared)
        const key = `${id}/${moduleId}/${String(compositionNumber)}`
        const row = envelopeSchema.parse(compositions.get(key))
        expect(row.data).toMatchObject({ planVersion })
        if (typeof row.data !== 'object' || row.data === null)
          throw new Error('Missing composition data in fixture')
        return compositions.put(key, { ...row, data: { ...row.data, planVersion: 1 } })
      }
      await expect(publish(request)).rejects.toMatchObject({
        outcome: { kind: 'content-unavailable', entity: 'composition', reason: 'record-damaged' },
      })
      disturbance.run = (prepared) =>
        store
          .table('step_contents')
          .delete(`${id}/${moduleId}/${String(preparedFixtureModule(prepared).stepVersion)}/0`)
      await expect(publish(request)).rejects.toMatchObject({
        outcome: { kind: 'content-unavailable', entity: 'step-version', reason: 'record-damaged' },
      })
      disturbance.run = (prepared) => {
        const { stepVersion } = preparedFixtureModule(prepared)
        const key = `${id}/${moduleId}/${String(stepVersion)}/0`
        const row = envelopeSchema.parse(store.table('step_contents').get(key))
        const content = parseStepContentRecord(key, row.data)
        const block = content?.blocks[0]
        if (!block) throw new Error('Missing authored step fixture')
        return store.table('step_contents').put(key, {
          ...row,
          data: { ...content, blocks: [block, { ...block, blockId: 'extra' }] },
        })
      }
      await expect(publish(request)).rejects.toMatchObject({
        outcome: { kind: 'content-unavailable', entity: 'step-version', reason: 'record-damaged' },
      })
      const { value: substitute } = await files.write(id, preparedModule.text)
      disturbance.run = (prepared) => {
        const { stepVersion } = preparedFixtureModule(prepared)
        const key = `${id}/${moduleId}/${String(stepVersion)}/0`
        const row = envelopeSchema.parse(store.table('step_contents').get(key))
        const content = parseStepContentRecord(key, row.data)
        const block = content?.blocks[0]
        if (block?.kind !== 'text' || block.text.kind !== 'file' || substitute.kind !== 'file')
          throw new Error('Expected file-backed authored step')
        expect(substitute.fileId).not.toBe(block.text.fileId)
        const data = { ...content, blocks: [{ ...block, text: substitute }] }
        expect(parseStepContentRecord(key, data)).toEqual(data)
        return store.table('step_contents').put(key, { ...row, data })
      }
      await expect(publish(request)).rejects.toMatchObject({
        outcome: { kind: 'content-unavailable', entity: 'step-version', reason: 'record-damaged' },
      })
      expect(store.table('courses').get(id)).toEqual(initial)
      expect(store.table('course_changes').get(`${id}/2`)).toBeUndefined()
      expect(handoffs).toBe(1)
      await store.table('course_changes').put(`${id}/3`, interrupted)
    } finally {
      stop()
      await queue.dispose()
    }
  })
  if (deciding === 'concurrent') return
  await open(async (store, _, directory) => {
    expect(store.table('courses').get(otherId)).toEqual(other)
    expect(store.table('course_changes').get(`${id}/1`)).toEqual(prior)
    if (checkHistory) return checkHistory(store, directory)
    expect(store.table('courses').get(id)).toEqual(initial)
    expect(store.table('course_changes').get(`${id}/3`)).toEqual(interrupted)
    expect(store.table('course_changes').get(`${id}/2`)).toBeUndefined()
    expect(store.table('plan_versions').get(`${id}/7`)).toEqual(reserved)
    expect(store.table('compositions').get(`${id}/${moduleId}/8`)).toEqual(reserved)
    expect(store.table('plan_versions').get(`${id}/8`)).toMatchObject({
      data: { modules: [{ moduleId, title: 'Geometry' }] },
    })
    expect(store.table('compositions').get(`${id}/${moduleId}/9`)).toMatchObject({
      data: {
        planVersion: 8,
        lessons: [{ lessonId: moduleId, steps: [{ stepId: moduleId, stepVersion: 10 }] }],
      },
    })
    const key = `${id}/${moduleId}/10/0`
    const raw = envelopeSchema.parse(store.table('step_contents').get(key))
    const block = parseStepContentRecord(key, raw.data)?.blocks[0]
    if (block?.kind !== 'text') throw new Error('Published text block is missing')
    const writer = createRecordWriter(store, createGenerationFence(generation), () => undefined)
    await expect(
      createStoredText(captureDirectory(directory), writer).read(id, block.text),
    ).resolves.toBe(text)
  })
}
