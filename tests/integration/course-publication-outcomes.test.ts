import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { expect, test, vi } from 'vitest'

import type { createCommitAuthoredCourse } from '../../packages/learn/src/host/authoring/storage/commit-authored-course.ts'
import * as host from '../../packages/learn/src/host/index.ts'
import { parseCourseFileRecord } from '../../packages/learn/src/host/reading/storage/course-file-record.ts'
import { parseStepContentRecord } from '../../packages/learn/src/host/reading/storage/step-content-record.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { envelopeSchema } from '../../packages/learn/src/host/storage/record-envelope.ts'
import { initializeStoreState } from '../../packages/learn/src/host/storage/store-state.ts'
import { type Context, withNativeStore } from './fixtures/native-store.ts'

type Store = Awaited<ReturnType<Context['storageDomain']['open']>>
type Input = Parameters<ReturnType<typeof createCommitAuthoredCourse>>[0]['input']
type Publish = (input: Input & { expectedBasis?: number }, signal?: AbortSignal) => Promise<unknown>
type FixtureUnit = { putRecord(table: string, key: string, raw: unknown): Promise<void> }
type FixtureStore = Pick<Store, 'table'> & { unit: FixtureUnit }

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const stepId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const createdAt = '2026-01-02T03:04:05.000Z'
const prepared = { moduleId: stepId, lessonId: stepId, stepId, text: 'First lesson' }
const first: Input = {
  courseId,
  preparedModules: [prepared],
  createdAt,
  plan: {
    modules: [
      {
        moduleId: stepId,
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
    courseTexts: { title: 'Geometry', shortDescription: null, description: null },
    summary: null,
    limitations: [],
    coverage: [],
    withoutFullBase: false,
  },
  preferences: {
    language: 'en',
    detail: null,
    readingLanguages: [],
    exampleContext: null,
    formatLimits: null,
  },
  basis: {
    kind: 'confirmation',
    confirmationId: 'af81c98b-2d46-404a-86fa-2b4824490533',
    proposalId: stepId,
  },
}
const replacementText = '🔭'.repeat(2001)
const replacement = {
  ...first,
  expectedBasis: 1,
  preparedModules: [{ ...prepared, text: replacementText }],
}

test('the injected Learn service reopens the authored course and reads both exact texts', async () => {
  const home = await mkdtemp(join(tmpdir(), 'dsh-learn-authored-service-'))
  const name = 'test-profile'
  const dir = join(home, 'profiles', name)
  const path = join(dir, 'dsh-learn', 'courses.sqlite')
  const unpreparedId = '93e371c6-5518-4d58-bf62-3b3667e2a41a'
  const preparedId = '93e371c6-5518-4d58-bf62-3b3667e2a41b'
  const longStep = '93e371c6-5518-4d58-bf62-3b3667e2a41c'
  const creationKey = 'authored-adapter-test'
  const [module] = first.plan.modules
  assert.ok(module)
  const input = {
    ...first,
    expectedBasis: 0,
    draft: { creationKey, title: 'Geometry draft' },
    plan: {
      ...first.plan,
      modules: [
        { ...module, weightPercent: 40 },
        { ...module, moduleId: unpreparedId, weightPercent: 20 },
        { ...module, moduleId: preparedId, weightPercent: 40 },
      ],
    },
    preparedModules: [
      prepared,
      { moduleId: preparedId, lessonId: preparedId, stepId: longStep, text: replacementText },
    ],
  }
  type Service = {
    publishCourseContent(request: typeof input): Promise<unknown>
    readAuthoredCourse(courseId: string): Promise<unknown>
  }
  async function withLearn(exercise: (service: Service) => Promise<void>) {
    await withNativeStore(path, async (_facility, ctx) => {
      ctx.provide('profileContext', { home, name, dir })
      const mount = ctx.plugin(host)
      const injected = Promise.withResolvers<Service>()
      const stop = ctx.inject(['dshLearn'], (consumer) => {
        injected.resolve((consumer as Context & { dshLearn: Service }).dshLearn)
      })
      try {
        await mount
        await exercise(await injected.promise)
      } finally {
        await stop.dispose()
        await mount.dispose()
      }
    })
  }
  try {
    let closedService: Service | undefined
    await mkdir(dirname(path), { recursive: true })
    await withNativeStore(path, async (facility) => {
      const store = await facility.open(nativeDomain)
      try {
        await initializeStoreState(
          store.table('store_state'),
          { pluginVersion: '1.0.0', updatedAt: createdAt },
          true,
        )
      } finally {
        await store.close()
      }
    })
    await withLearn(async (service) => {
      closedService = service
      await expect(service.readAuthoredCourse(courseId)).resolves.toStrictEqual({ kind: 'missing' })
      await expect(service.publishCourseContent(input)).resolves.toStrictEqual({
        kind: 'confirmed',
        changeNumber: 1,
      })
    })
    assert.ok(closedService)
    await expect(closedService.publishCourseContent(input)).resolves.toStrictEqual({
      kind: 'unavailable',
    })
    await expect(closedService.readAuthoredCourse(courseId)).resolves.toStrictEqual({
      kind: 'unavailable',
    })
    await withLearn(async (service) => {
      await expect(service.readAuthoredCourse(courseId)).resolves.toStrictEqual({
        kind: 'readable',
        courseId,
        creationKey,
        changeNumber: 1,
        planVersion: 1,
        moduleIds: [stepId, unpreparedId, preparedId],
        preparedModules: [
          {
            moduleId: stepId,
            compositionNumber: 1,
            lessonId: stepId,
            stepId,
            stepVersion: 1,
            presentationRevision: 0,
            text: 'First lesson',
          },
          {
            moduleId: preparedId,
            compositionNumber: 1,
            lessonId: preparedId,
            stepId: longStep,
            stepVersion: 1,
            presentationRevision: 0,
            text: replacementText,
          },
        ],
      })
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

// eslint-disable-next-line jsdoc-length/require-jsdoc -- One insert of an explicit draft authority row, with no conditional work.
async function seedDraft(store: Store) {
  await store.table('courses').put(courseId, {
    v: 1,
    owner: courseId,
    data: {
      courseId,
      title: 'Geometry',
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
      changeNumber: 0,
      createdAt,
      creationKey: 'request-1',
      deletion: null,
    },
  })
}

/**
 * Stamp the database the fixture creates before Host can establish freshness. After the exercise,
 * reopen the native rows directly so startup recovery cannot remove evidence of the write outcome.
 * @param exercise - Scenario invoked after the original authority is confirmed.
 * @param expectedAuthority - Revision that must remain visible before recovery.
 */
async function withPublication(
  exercise: (publish: Publish, store: FixtureStore, ctx: Context) => Promise<void>,
  expectedAuthority: 1 | 2,
) {
  const home = await mkdtemp(join(tmpdir(), 'dsh-learn-publication-'))
  const name = 'test-profile'
  const dir = join(home, 'profiles', name)
  const path = join(dir, 'dsh-learn', 'courses.sqlite')
  try {
    await mkdir(dirname(path), { recursive: true })
    await withNativeStore(path, async (facility) => {
      const store = await facility.open(nativeDomain)
      try {
        const state = { pluginVersion: '1.0.0', updatedAt: createdAt }
        await initializeStoreState(store.table('store_state'), state, true)
        await seedDraft(store)
      } finally {
        await store.close()
      }
    })
    let prior: string | undefined
    let history: string | undefined
    await withNativeStore(path, async (facility, ctx) => {
      ctx.provide('profileContext', { home, name, dir })
      const mount = ctx.plugin(host)
      try {
        await mount
        const readiness = ctx.get('dshLearnStoreReadiness') as { wait(): Promise<unknown> }
        await expect(readiness.wait()).resolves.toBe('ready')
        const native: unknown = facility.get('dsh_learn')
        assert.ok(native && typeof native === 'object' && 'unit' in native && 'table' in native)
        const store = native as FixtureStore
        const { publishCourseContent: publish } = ctx.get('dshLearnPrivateStore') as {
          publishCourseContent: Publish
        }
        await expect(publish(first)).resolves.toStrictEqual({ kind: 'confirmed', changeNumber: 1 })
        prior = JSON.stringify(store.table('courses').get(courseId))
        history = historicalRows(store)
        await exercise(publish, store, ctx)
      } finally {
        await mount.dispose()
      }
    })
    await withNativeStore(path, async (facility) => {
      const reopened = await facility.open(nativeDomain)
      try {
        expect(historicalRows(reopened)).toStrictEqual(history)
        expectAuthority(reopened, expectedAuthority)
        if (expectedAuthority === 1)
          expect(JSON.stringify(reopened.table('courses').get(courseId))).toBe(prior)
        await expectReplacementDependents(reopened, path)
      } finally {
        await reopened.close()
      }
    })
  } finally {
    await rm(home, { recursive: true, force: true })
  }
}

function atDecidingPut(unit: FixtureUnit, decide: (put: () => Promise<void>) => Promise<void>) {
  const put = unit.putRecord.bind(unit)
  return vi.spyOn(unit, 'putRecord').mockImplementation((table, key, raw) => {
    if (table === 'courses' && key === courseId) return decide(() => put(table, key, raw))
    return put(table, key, raw)
  })
}

function expectAuthority(store: Store, number: 1 | 2) {
  expect(store.table('courses').get(courseId)).toMatchObject({
    data: {
      state: 'active',
      changeNumber: number,
      currentPlanVersion: number,
      currentCompositions: [{ moduleId: stepId, compositionNumber: number }],
    },
  })
}

function historicalRows(store: Pick<Store, 'table'>) {
  const rows = [
    store.table('course_changes').get(`${courseId}/1`),
    store.table('plan_versions').get(`${courseId}/1`),
    store.table('compositions').get(`${courseId}/${stepId}/1`),
    store.table('step_contents').get(`${courseId}/${stepId}/1/0`),
  ]
  expect(rows).not.toContain(undefined)
  return JSON.stringify(rows)
}

async function expectReplacementDependents(store: Store, path: string) {
  expect(store.table('course_changes').get(`${courseId}/2`)).toMatchObject({
    data: { changeNumber: 2, planVersion: 2 },
  })
  expect(store.table('plan_versions').get(`${courseId}/2`)).toMatchObject({
    data: { planVersion: 2 },
  })
  const composition = store.table('compositions').get(`${courseId}/${stepId}/2`)
  expect(composition).toMatchObject({ data: { compositionNumber: 2, planVersion: 2 } })
  const contentKey = `${courseId}/${stepId}/2/0`
  const content = envelopeSchema.parse(store.table('step_contents').get(contentKey))
  const block = parseStepContentRecord(contentKey, content.data)?.blocks[0]
  assert.ok(block?.kind === 'text' && block.text.kind === 'file')
  const fileKey = `${courseId}/${block.text.fileId}`
  const row = envelopeSchema.parse(store.table('course_files').get(fileKey))
  const file = parseCourseFileRecord(fileKey, row.data)
  assert.ok(file)
  const filePath = join(dirname(path), 'course-files', courseId, file.relativePath)
  expect(await readFile(filePath, 'utf8')).toBe(replacementText)
}

const publicationConfirmed = Symbol.for('dsh-learn/course-publication-confirmed')

test.each([
  ['disk-full', 13],
  ['backend-error', 8],
] as const)(
  'keeps the active view and earlier acknowledged rows after deciding SQLite %s',
  async (reason, errcode) => {
    await withPublication(async (publish, store, ctx) => {
      const courses = store.table('courses')
      const nativePut = courses.put.bind(courses)
      const failure = Object.assign(new Error('Fixture deciding write rejection'), {
        code: 'ERR_SQLITE_ERROR',
        errcode,
      })
      const deciding = vi.spyOn(courses, 'put').mockImplementation((key, row) => {
        if (key === courseId) return Promise.reject(failure)
        return nativePut(key, row)
      })
      const announce = vi.fn()
      const stop = ctx.on(publicationConfirmed, announce)
      try {
        await expect(publish(replacement)).rejects.toMatchObject({
          outcome: { kind: 'write-failed', reason },
        })
        expect(deciding).toHaveBeenCalledTimes(1)
        expect(deciding.mock.calls[0]).toMatchObject([courseId, { data: { changeNumber: 2 } }])
        expect(announce).not.toHaveBeenCalled()
      } finally {
        stop()
        deciding.mockRestore()
      }
    }, 1)
  },
)

test.each([true, false])('blocks retry after unknown write (%s)', async (persisted) => {
  await withPublication(
    async (publish, { unit }, ctx) => {
      const peers = createRequire(import.meta.resolve('@deepseek-ai/dsh-storage-domain'))
      const { StorageError } = peers('@deepseek-ai/dsh-storage') as {
        StorageError: new (code: 'unknown-state', message: string) => Error
      }
      const announce = vi.fn()
      const stop = ctx.on(publicationConfirmed, announce)
      const calls = atDecidingPut(unit, async (put) => {
        if (persisted) await put()
        // The native fault seam reports uncertainty regardless of whether the put persisted.
        throw new StorageError('unknown-state', 'Fixture lost acknowledgement')
      })
      try {
        const unavailable = { outcome: { kind: 'storage-unavailable', reason: 'read-failed' } }
        await expect(publish(replacement)).rejects.toMatchObject(unavailable)
        const dispatches = calls.mock.calls.length
        expect(calls.mock.calls.at(-1)?.slice(0, 2)).toStrictEqual(['courses', courseId])
        await expect(publish(replacement)).rejects.toMatchObject(unavailable)
        expect(calls).toHaveBeenCalledTimes(dispatches)
        expect(calls.mock.calls.filter(([table]) => table === 'courses')).toHaveLength(1)
        expect(announce).not.toHaveBeenCalled()
      } finally {
        stop()
      }
    },
    persisted ? 2 : 1,
  )
})

test('confirms the native deciding acknowledgement despite late abort', async () => {
  await withPublication(async (publish, { unit }) => {
    const abort = new AbortController()
    atDecidingPut(unit, async (put) => {
      await put()
      abort.abort()
    })
    await expect(publish(replacement, abort.signal)).resolves.toStrictEqual({
      kind: 'confirmed',
      changeNumber: 2,
    })
    expect(abort.signal.aborted).toBe(true)
  }, 2)
})
