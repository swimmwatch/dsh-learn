import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import {
  appendFileSync,
  close,
  fstatSync,
  fsync,
  linkSync,
  lstatSync,
  openSync,
  read,
  readdirSync,
  renameSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import {
  link,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rename,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { Readable } from 'node:stream'
import { pathToFileURL } from 'node:url'

import * as domain from '@deepseek-ai/dsh-storage-domain'
import type { TypertClientContextAdapter } from '@deepseek-ai/dsh-typert-protocol'
import { expect, test, vi } from 'vitest'

import {
  bindCourseChanges,
  bindPlanVersions,
} from '../../packages/learn/src/host/authoring/index.ts'
import { publishCourseContent } from '../../packages/learn/src/host/authoring/service/publish-course-content.ts'
import { bindAuthoredPublication } from '../../packages/learn/src/host/authoring/storage/bind-authored-publication.ts'
import type { createCommitAuthoredCourse } from '../../packages/learn/src/host/authoring/storage/commit-authored-course.ts'
import * as sourceHost from '../../packages/learn/src/host/index.ts'
import {
  LIBRARY_CHANGES,
  type LibraryChanges,
} from '../../packages/learn/src/host/library/events/index.ts'
import { bindCourseRecords } from '../../packages/learn/src/host/library/index.ts'
import { bindReadingCourseRecords } from '../../packages/learn/src/host/reading/index.ts'
import type { LastPlaceService } from '../../packages/learn/src/host/reading/service/last-place.ts'
import { bindCourseLeftovers } from '../../packages/learn/src/host/reading/storage/bind-course-leftovers.ts'
import { parseCourseFileRecord } from '../../packages/learn/src/host/reading/storage/course-file-record.ts'
import { parseStepContentRecord } from '../../packages/learn/src/host/reading/storage/step-content-record.ts'
import { bindCourseFilePlacement } from '../../packages/learn/src/host/storage/course-file-placement.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { generationHistory } from '../../packages/learn/src/host/storage/generation-history.ts'
import { nativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import type { OwnedDirectory } from '../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { tryAcquireProfileLock } from '../../packages/learn/src/host/storage/profile-lock.ts'
import { acquireProfileStore } from '../../packages/learn/src/host/storage/profile-store-lock.ts'
import { readCourseFile } from '../../packages/learn/src/host/storage/read-course-file.ts'
import {
  classifyRecord,
  envelopeSchema,
} from '../../packages/learn/src/host/storage/record-envelope.ts'
import { removeCourseFile } from '../../packages/learn/src/host/storage/remove-course-file.ts'
import { stageCourseFile } from '../../packages/learn/src/host/storage/stage-course-file.ts'
import type { CourseChangeEligibility } from '../../packages/learn/src/host/storage/startup-recovery.ts'
import { prepareStartupRecovery } from '../../packages/learn/src/host/storage/startup-recovery.ts'
import { StoreError } from '../../packages/learn/src/host/storage/store-error.ts'
import { initializeStoreState } from '../../packages/learn/src/host/storage/store-state.ts'
import { withNativeStore } from './fixtures/native-store.ts'

vi.mock('node:crypto', { spy: true })
vi.mock('node:fs', { spy: true })
vi.mock('node:fs/promises', { spy: true })

type Context = Parameters<TypertClientContextAdapter['identity']>[0]
type Gate = {
  databasePath: string
  takeFreshness(): boolean
  fail(): void
  sqliteConfig(): { path: string }
}
const gateKey = 'dshLearnProfileStoreLock'
const readGate = (ctx: Context): Gate | undefined => ctx.get(gateKey) as Gate | undefined
const readiness = (ctx: Context): { wait(): Promise<unknown> } =>
  ctx.get('dshLearnStoreReadiness') as { wait(): Promise<unknown> }

async function loadHost() {
  // Use the Cordis peer of the same installed protocol that the built Host uses.
  const requireProtocolPeer = createRequire(import.meta.resolve('@deepseek-ai/dsh-typert-protocol'))
  const cordis = pathToFileURL(requireProtocolPeer.resolve('@deepseek-ai/cordis')).href
  const { Context } = (await import(cordis)) as { Context: new () => Context }
  const entry = new URL('../../packages/learn/lib/index.js', import.meta.url).href
  const host = (await import(entry)) as typeof sourceHost
  return { Context, host }
}

async function releaseProbe(path: string) {
  const lock = await tryAcquireProfileLock(path)
  if (lock.status === 'acquired') await lock.release()
  return lock.status
}

async function profile(ctx: Context, home: string, name: string) {
  const dir = join(home, 'profiles', name)
  await mkdir(join(dir, 'dsh-learn'), { recursive: true })
  ctx.provide('profileContext', { home, name, dir })
  return join(dir, 'dsh-learn', 'courses.sqlite')
}

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const stepId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const stepOwner = `${courseId}/${stepId}`
const otherCourse = 'af81c98b-2d46-404a-86fa-2b4824490533'
const courseAgentSlots = {
  conversation_links: `${courseId}/dABlAHMAdAA`,
  learner_profiles: courseId,
  confirmations: stepId,
} as const
const value = { courseId, stepId, openedAt: '2026-01-02T03:04:05.000Z' }
const lastPlace = { v: 1, owner: courseId, data: value }
const publishedGeneration = Math.max(...generationHistory.map(({ generation }) => generation))
const futureStamp = {
  v: 1,
  owner: '',
  data: { generation: publishedGeneration + 1, pluginVersion: '5.0.0', updatedAt: value.openedAt },
}
const damagedStamp = { ...futureStamp, data: 'private stamp fixture' }
const stamps = { future: futureStamp, missing: undefined, damaged: damagedStamp }
type StampFixture = keyof typeof stamps | 'fresh'
const newerLastPlace = { v: 2, owner: otherCourse, data: 'unreadable future fixture' }
const preserved = {
  v: 1,
  owner: courseId,
  data: {
    setAsideId: courseId,
    table: 'last_places',
    key: courseId,
    raw: 'private fixture value',
    problem: 'damaged',
    at: value.openedAt,
  },
}
const futurePreservationVersion = nativeDomain.tables.set_aside_records.recordVersion + 1
const preservationRows = [
  [courseId, preserved],
  [stepId, preserved],
  [otherCourse, { ...preserved, v: futurePreservationVersion, data: 'unreadable future fixture' }],
  ['unknown-owner', { ...preserved, v: futurePreservationVersion }],
] as const

async function seedExistingPreservation(path: string) {
  await withNativeStore(path, async (facility) => {
    const store = await facility.open(nativeDomain)
    await store.table('store_state').put('profile', {
      v: 1,
      owner: '',
      data: { generation: publishedGeneration, pluginVersion: '0.1.0', updatedAt: value.openedAt },
    })
    for (const [key, record] of preservationRows) {
      await store.table('set_aside_records').put(key, record)
    }
    await seedHealthyReading(store)
    await store.close()
  })
}

async function seedExistingStore(
  path: string,
  inspectPreservation: boolean,
  ensureNonfresh: boolean,
  stamp?: StampFixture,
) {
  if (stamp === 'fresh') return
  if (!ensureNonfresh && !stamp) {
    if (inspectPreservation) await seedExistingPreservation(path)
    return
  }
  await withNativeStore(path, async (facility) => {
    const store = await facility.open(nativeDomain)
    if (stamp) {
      const raw = stamps[stamp]
      if (raw !== undefined) await store.table('store_state').put('profile', raw)
      await store.table('last_places').put(courseId, lastPlace)
      if (stamp === 'future') await store.table('last_places').put(otherCourse, newerLastPlace)
    }
    await store.close()
  })
}

function expectPreservationDiagnostics(ctx: Context) {
  const warnings = ctx.logger.buffer
    .filter(({ name, type }) => name === 'dsh-learn' && type === 'warn')
    .map(({ args }): unknown[] => args)
  expect(warnings).toHaveLength(3)
  for (const detail of [
    { table: 'set_aside_records', key: stepId, problem: 'damaged' },
    { table: 'set_aside_records', key: otherCourse, problem: 'newer-version' },
    { table: 'set_aside_records', problem: 'damaged' },
  ]) {
    expect(warnings).toContainEqual(['Private store %o', detail])
  }
}

/**
 * Separate the read-only generation fence from a single course's newer records. A bad stamp
 * must block writes globally; with a current store, newer rows in one course leave another writable.
 * @param ctx - Mounted Host context for exercising the owned read and replace interface.
 * @param openedTables - Observed tables from the native opening.
 * @param stamp - Seeded stamp variant, absent for the preservation row matrix.
 */
async function exerciseNativeReading(
  ctx: Context,
  openedTables: string[] | undefined,
  stamp: StampFixture | undefined,
) {
  const store = ctx.storageDomain.get('dsh_learn')
  assert.ok(store)
  const tableNames = Object.keys(nativeDomain.tables)
  expect(openedTables).toEqual(tableNames)
  for (const table of tableNames) expect(store.table(table)).toBeDefined()
  const reading = ctx.get('dshLearnPrivateStore') as LastPlaceService | undefined
  assert.ok(reading)
  const replacement = { ...value, openedAt: '2026-01-03T03:04:05.000Z' }
  if (stamp !== undefined && stamp !== 'fresh') {
    expect(reading.read(courseId)).toEqual({ kind: 'readable', value })
    await expect(reading.replace(replacement)).rejects.toMatchObject({
      outcome: { kind: 'storage-unavailable', reason: 'not-open' },
    })
    expect(store.table('store_state').get('profile')).toEqual(stamps[stamp])
    expect(store.table('last_places').get(courseId)).toEqual(lastPlace)
    if (stamp === 'future') {
      expect(reading.read(otherCourse)).toEqual({
        kind: 'record-newer',
        version: 2,
        message: 'Обновите DSH Learn до версии 5.0.0 или новее.',
      })
      await expect(
        reading.replace({ ...replacement, courseId: otherCourse }),
      ).rejects.toMatchObject({
        outcome: {
          kind: 'content-unavailable',
          entity: 'course',
          id: otherCourse,
          reason: 'record-newer',
        },
        message: 'Обновите DSH Learn до версии 5.0.0 или новее.',
      })
      expect(store.table('last_places').get(otherCourse)).toEqual(newerLastPlace)
    } else {
      const problem = stamp === 'damaged' ? 'unreadable' : 'missing'
      expect(storeWarnings(ctx)).toEqual([
        ['Private store %o', { table: 'store_state', key: 'profile', problem }],
      ])
    }
    return
  }
  expect(reading.read(courseId)).toEqual({ kind: 'missing' })
  await expect(reading.replace(value)).resolves.toEqual({ kind: 'confirmed' })
  expect(reading.read(courseId)).toEqual({ kind: 'readable', value })
  if (stamp === 'fresh') {
    expect(storeWarnings(ctx)).toEqual([])
    return
  }
  expectPreservationDiagnostics(ctx)
  expect(new Map(store.table('set_aside_records').entries())).toEqual(
    new Map<string, unknown>(preservationRows),
  )

  for (const [table, key, owner] of [
    ['courses', courseId, courseId],
    ['plan_versions', `${courseId}/1`, courseId],
    ['compositions', `${stepOwner}/1`, courseId],
    ['step_contents', `${stepOwner}/1/0`, stepOwner],
    ['course_files', stepOwner, courseId],
    ['course_changes', `${courseId}/1`, courseId],
    ['conversation_links', courseAgentSlots.conversation_links, courseId],
    ['learner_profiles', courseAgentSlots.learner_profiles, courseId],
    ['confirmations', courseAgentSlots.confirmations, courseId],
  ] as const) {
    const rows = store.table(table)
    const futureRow = {
      v: table === 'step_contents' ? 4 : 2,
      owner,
      data: 'unreadable future fixture',
    }
    await rows.put(key, futureRow)
    await expect(reading.replace(replacement)).rejects.toMatchObject({
      outcome: { kind: 'content-unavailable', reason: 'record-newer' },
      message: 'Обновите DSH Learn до последней версии.',
    })
    await expect(reading.replace({ ...value, courseId: otherCourse })).resolves.toEqual({
      kind: 'confirmed',
    })
    expect(rows.get(key)).toEqual(futureRow)
    expect(reading.read(courseId)).toEqual({ kind: 'readable', value })
    await rows.delete(key)
  }
  await store.table('course_changes').put('unknown-owner', { v: 1, owner: courseId, data: null })
  await expect(reading.replace(replacement)).rejects.toMatchObject({
    outcome: { kind: 'storage-unavailable', reason: 'not-open' },
  })
}

function storeWarnings(ctx: Context) {
  return ctx.logger.buffer
    .filter(({ name, type }) => name === 'dsh-learn' && type === 'warn')
    .map(({ args }): unknown[] => args)
}

type OpenStore = Awaited<ReturnType<Context['storageDomain']['open']>>

// eslint-disable-next-line jsdoc-length/require-jsdoc -- One literal draft row inserted at the supplied course address.
async function seedCourse(store: OpenStore, id: string) {
  await store.table('courses').put(id, {
    v: 1,
    owner: id,
    data: {
      courseId: id,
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
      createdAt: value.openedAt,
      creationKey: 'request-1',
      deletion: null,
    },
  })
}

// eslint-disable-next-line jsdoc-length/require-jsdoc -- Direct insertion of the fixed draft, inline step and icon facts; no lookup or branching.
async function seedHealthyReading(store: OpenStore) {
  await seedCourse(store, courseId)
  const text = { kind: 'inline', text: 'Triangle' }
  await store.table('step_contents').put(`${stepOwner}/1/0`, {
    v: 1,
    owner: stepOwner,
    data: {
      courseId,
      stepId,
      kind: 'text',
      stepVersion: 1,
      presentationRevision: 0,
      blocks: [{ kind: 'text', blockId: 'body', modelSupplement: true, sources: [], text }],
      video: null,
      exercise: null,
      origin: { origin: 'created', source: null, changes: null, checkIsOwn: false, licence: null },
      checksum: `sha256:${'ab'.repeat(32)}`,
      createdAt: value.openedAt,
    },
  })
  const fileId = 'a4ad7cc2-b5ef-4f66-87de-0e22c14d1911'
  const files = store.table('course_files')
  await files.put(`${courseId}/${fileId}`, {
    v: 1,
    owner: courseId,
    data: {
      fileId,
      courseId,
      role: 'icon',
      audience: 'browser',
      relativePath: 'images/icon.svg',
      fileName: 'icon.svg',
      mediaType: 'image/svg+xml',
      byteSize: 24,
      checksum: `sha256:${'a'.repeat(64)}`,
      createdAt: value.openedAt,
    },
  })
}

async function exerciseReading(
  ctx: Context,
  openedTables: string[] | undefined,
  built: boolean,
  stamp: StampFixture | undefined,
) {
  if (built || stamp) {
    await exerciseNativeReading(ctx, openedTables, stamp)
    return
  }
  expectPreservationDiagnostics(ctx)
  const reading = ctx.get('dshLearnPrivateStore') as LastPlaceService | undefined
  assert.ok(reading)
  await expect(reading.replace(value)).resolves.toEqual({ kind: 'confirmed' })
  expect(reading.read(courseId)).toEqual({ kind: 'readable', value })
}

// eslint-disable-next-line jsdoc-length/require-jsdoc -- Asserts keyed and keyless warning literals in the supplied log window.
function expectDamagedInventory(ctx: Context, since: number) {
  const warnings = ctx.logger.buffer
    .slice(since)
    .filter(({ name, type }) => name === 'dsh-learn' && type === 'warn')
    .map(({ args }): unknown[] => args)
  expect(warnings).toHaveLength(8)
  for (const detail of [
    { table: 'course_changes', key: `${courseId}/1`, problem: 'damaged' },
    { table: 'courses', problem: 'damaged' },
    { table: 'course_files', problem: 'damaged' },
  ]) {
    expect(warnings).toContainEqual(['Private store %o', detail])
  }
  expect(
    warnings.filter(
      ([, detail]) =>
        detail !== null &&
        typeof detail === 'object' &&
        'table' in detail &&
        detail.table === 'course_changes',
    ),
  ).toEqual([
    ['Private store %o', { table: 'course_changes', problem: 'damaged' }],
    ['Private store %o', { table: 'course_changes', problem: 'damaged' }],
    ['Private store %o', { table: 'course_changes', key: `${courseId}/1`, problem: 'damaged' }],
  ])
}

/**
 * Isolate startup inventory warnings from the other startup variants and from earlier fixture logs.
 * @param ctx - Host context reused so the test can distinguish warnings emitted by this opening.
 * @param path - Database seeded with the targeted damaged records after the ordinary run.
 * @param variant - Run options, any non-default combination of which already exercises another boundary.
 * @param variant.built - Exclude the installed-format variant.
 * @param variant.incompatible - Exclude incompatible profiles.
 * @param variant.stop - Exclude cases that interrupt startup or stop the service.
 * @param variant.stamp - Exclude cases that focus on generation admission.
 * @param variant.numbered - Exclude specialized numbered-publication cases.
 */
async function reopenDamagedInventory(
  ctx: Context,
  path: string,
  variant: {
    built: boolean
    incompatible: boolean
    stop: string | undefined
    stamp: StampFixture | undefined
    numbered: string | undefined
  },
) {
  if (
    [variant.built, variant.incompatible, variant.stop, variant.stamp, variant.numbered].some(
      Boolean,
    )
  )
    return
  await withNativeStore(path, async (facility) => {
    const store = await facility.open(nativeDomain)
    await store.table('courses').put('unknown-owner', null)
    await store.table('course_changes').put('unknown-owner', null)
    await store.table('course_changes').put('unsafe/owner', null)
    await store.table('course_changes').put(`${courseId}/1`, null)
    await store.table('course_files').put('malformed-file-key', null)
    await store.close()
  })
  const since = ctx.logger.buffer.length
  const plugin = ctx.plugin(sourceHost)
  try {
    await plugin
    await expect(readiness(ctx).wait()).resolves.toBe('ready')
    expectDamagedInventory(ctx, since)
  } finally {
    await plugin.dispose()
  }
}

const authoredText = '🔭'.repeat(2001)
const authoredRequest: Parameters<ReturnType<typeof createCommitAuthoredCourse>>[0]['input'] = {
  courseId,
  preparedModules: [{ moduleId: stepId, lessonId: stepId, stepId, text: authoredText }],
  createdAt: value.openedAt,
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
    courseTexts: { title: 'Geometry II', shortDescription: null, description: null },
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
  basis: { kind: 'confirmation', confirmationId: otherCourse, proposalId: stepId },
}

// Failure changes host/index.ts: exercise the one stream mounted before store readiness.
async function openLibraryChanges(ctx: Context, mode?: 'drain' | 'observe') {
  if (mode !== 'observe') return
  const changes = ctx.get(LIBRARY_CHANGES) as LibraryChanges | undefined
  assert.ok(changes)
  const stream = changes.watch(null)
  const { value: opened } = await stream.next()
  assert.ok(opened)
  expect(opened).toStrictEqual({
    topic: 'opened',
    cursor: { epoch: opened.cursor.epoch, sequence: 0 },
    resumed: false,
  })
  return { stream, epoch: opened.cursor.epoch }
}

/**
 * Hold the deciding acknowledgement after the row is durable to test observer and unload ordering.
 * @param ctx - Mounted Host that supplies the internal publication seam.
 * @param path - Database inspected for lock contention and then reopened after unload.
 * @param dispose - Unloads the same Host that is holding the deciding write.
 * @param mode - Choose observer reentry or disposal during the acknowledgement gap.
 * @param changes - Subscriber kept alive to inspect confirmation and shutdown notifications.
 */
async function exerciseNativePublication(
  ctx: Context,
  path: string,
  dispose: () => Promise<void>,
  mode?: 'drain' | 'observe',
  changes?: Awaited<ReturnType<typeof openLibraryChanges>>,
) {
  if (!mode) return
  type Publish = (input: typeof authoredRequest & { expectedBasis?: number }) => Promise<unknown>
  const service = ctx.get('dshLearnPrivateStore') as { publishCourseContent: Publish }
  expect(service.publishCourseContent).toBeTypeOf('function')
  const courses = ctx.storageDomain.get('dsh_learn')?.table('courses')
  assert.ok(courses)
  const entered = Promise.withResolvers<undefined>()
  const resume = Promise.withResolvers<undefined>()
  const put = courses.put.bind(courses)
  vi.spyOn(courses, 'put').mockImplementationOnce(async (...args) => {
    await put(...args)
    entered.resolve(undefined)
    await resume.promise
  })
  const observed: unknown[] = []
  let reentered: unknown
  const stop =
    mode === 'observe'
      ? ctx.on(Symbol.for('dsh-learn/course-publication-confirmed'), async (event: unknown) => {
          observed.push(event)
          reentered = await service.publishCourseContent({ ...authoredRequest, expectedBasis: 0 })
          throw new Error('Internal observer failed')
        })
      : undefined
  const published = service.publishCourseContent(authoredRequest)
  try {
    await Promise.race([
      entered.promise,
      published.then(() => assert.fail('Publication settled before the deciding acknowledgement')),
    ])
    if (mode === 'observe') {
      assert.ok(changes)
      expect(observed).toEqual([])
      resume.resolve(undefined)
      await expect(published).resolves.toEqual({ kind: 'confirmed', changeNumber: 1 })
      expect(observed).toEqual([{ courseId, changeNumber: 1 }])
      expect(reentered).toEqual({ kind: 'course-changed' })
      await expect(changes.stream.next()).resolves.toStrictEqual({
        value: { topic: 'library', cursor: { epoch: changes.epoch, sequence: 1 } },
        done: false,
      })
      const pending = changes.stream.next()
      await dispose()
      await expect(pending).resolves.toStrictEqual({ value: undefined, done: true })
    } else {
      const unloading = dispose()
      await vi.waitFor(() => {
        expect(readGate(ctx)).toBeUndefined()
      })
      expect(await releaseProbe(path)).toBe('contended')
      resume.resolve(undefined)
      await expect(published).resolves.toEqual({ kind: 'confirmed', changeNumber: 1 })
      await unloading
    }
    await expect(service.publishCourseContent(authoredRequest)).resolves.toEqual({
      kind: 'unavailable',
    })
  } finally {
    stop?.()
    resume.resolve(undefined)
  }
  await withNativeStore(path, async (facility) => {
    const reopened = await facility.open(nativeDomain)
    await expectReopenedPublication(reopened, path)
    await reopened.close()
  })
}

/**
 * Follow the persisted authority to its own file after reopen; a successful publication reply
 * does not prove that the linked text bytes can still be read.
 * @param store - Reopened native records, independent of the publishing mount.
 * @param path - Database path locating the corresponding managed files.
 */
async function expectReopenedPublication(store: OpenStore, path: string) {
  const current = [{ moduleId: stepId, compositionNumber: 1 }]
  expect(store.table('courses').get(courseId)).toMatchObject({
    data: {
      state: 'active',
      title: 'Geometry II',
      currentPlanVersion: 1,
      currentCompositions: current,
      changeNumber: 1,
      preferences: authoredRequest.preferences,
      rules: authoredRequest.plan.rules,
    },
  })
  expect(store.table('course_changes').get(`${courseId}/1`)).toMatchObject({
    data: { changeNumber: 1, planVersion: 1, compositions: current, basis: authoredRequest.basis },
  })
  expect(store.table('plan_versions').get(`${courseId}/1`)).toEqual({
    v: 1,
    owner: courseId,
    data: { ...authoredRequest.plan, courseId, planVersion: 1, createdAt: value.openedAt },
  })
  expect(store.table('compositions').get(`${stepOwner}/1`)).toMatchObject({
    data: {
      compositionNumber: 1,
      planVersion: 1,
      lessons: [{ lessonId: stepId, steps: [{ stepId, stepVersion: 1, presentationRevision: 0 }] }],
    },
  })
  const key = `${stepOwner}/1/0`
  const raw = envelopeSchema.parse(store.table('step_contents').get(key))
  const block = parseStepContentRecord(key, raw.data)?.blocks[0]
  assert.ok(block?.kind === 'text' && block.text.kind === 'file')
  const fileKey = `${courseId}/${block.text.fileId}`
  const fileRow = envelopeSchema.parse(store.table('course_files').get(fileKey))
  const file = parseCourseFileRecord(fileKey, fileRow.data)
  assert.ok(file)
  expect(
    await readFile(join(dirname(path), 'course-files', courseId, file.relativePath), 'utf8'),
  ).toBe(authoredText)
}

async function prepareTemporaryLeftover(databasePath: string, id: string) {
  const temporary = join(dirname(databasePath), 'course-files', id, `${randomUUID()}.tmp`)
  await mkdir(dirname(temporary), { recursive: true })
  await writeFile(temporary, 'partial bytes')
  return temporary
}

type LeftoverFixture = {
  seed(store: OpenStore): Promise<void>
  waitForCleanup(): Promise<void>
  verify(ctx: Context): Promise<void>
}

/**
 * Pair ambiguous course ownership with a separate removable file to prove cleanup is scoped, not disabled.
 * @param databasePath - Establishes the owned profile directory used for both placements.
 * @param kind - Optional exact record family that blocks cleanup for one course; true seeds only removable bytes.
 * @returns Setup and observations for the startup cleanup stage in the mounted Host.
 */
async function prepareLeftoverFixture(
  databasePath: string,
  kind?: true | keyof typeof courseAgentSlots,
): Promise<LeftoverFixture> {
  if (!kind) {
    const skip = () => Promise.resolve()
    return { seed: skip, waitForCleanup: skip, verify: skip }
  }
  const blocked = typeof kind === 'string' ? kind : undefined
  const retained = blocked ? await prepareTemporaryLeftover(databasePath, courseId) : undefined
  const removable = await prepareTemporaryLeftover(databasePath, blocked ? otherCourse : courseId)
  return {
    async seed(store) {
      if (blocked)
        await store.table(blocked).put(courseAgentSlots[blocked], {
          v: 1,
          owner: courseId,
          data: { courseId, confirmationId: stepId },
        })
    },
    waitForCleanup: () =>
      vi.waitFor(() => expect(readdir(dirname(removable))).resolves.toEqual([])),
    async verify(ctx) {
      if (retained) await expect(readFile(retained, 'utf8')).resolves.toBe('partial bytes')
      if (blocked === 'conversation_links') {
        const warnings = storeWarnings(ctx)
        expect(warnings).toContainEqual([
          'Private store %o',
          { table: blocked, problem: 'damaged' },
        ])
        expect(JSON.stringify(warnings)).not.toContain(courseAgentSlots.conversation_links)
      }
    },
  }
}

test.each<{
  built: boolean
  incompatible: boolean
  stop?: string | undefined
  stamp?: StampFixture
  numbered?: 'confirmed' | 'refused'
  publication?: 'drain' | 'observe'
  leftovers?: true | keyof typeof courseAgentSlots
}>([
  { built: true, incompatible: false, stop: undefined },
  { built: true, incompatible: false, stamp: 'future' },
  { built: true, incompatible: false, stamp: 'missing' },
  { built: true, incompatible: false, stamp: 'damaged' },
  { built: true, incompatible: false, stamp: 'fresh' },
  { built: true, incompatible: true, stop: undefined },
  { built: false, incompatible: false, stop: undefined },
  { built: false, incompatible: false, stamp: 'missing' },
  { built: false, incompatible: false, stamp: 'damaged' },
  { built: false, incompatible: true, stop: undefined },
  { built: false, incompatible: false, stop: 'open' },
  { built: false, incompatible: true, stop: 'open' },
  { built: false, incompatible: false, stop: 'stamp' },
  { built: false, incompatible: false, numbered: 'confirmed' },
  { built: false, incompatible: false, numbered: 'refused' },
  { built: false, incompatible: false, numbered: 'confirmed', stop: 'recovery' },
  { built: true, incompatible: false, numbered: 'confirmed', publication: 'drain' },
  { built: true, incompatible: false, numbered: 'confirmed', publication: 'observe' },
  { built: false, incompatible: false, numbered: 'confirmed', leftovers: true },
  { built: false, incompatible: false, numbered: 'confirmed', leftovers: 'conversation_links' },
  { built: false, incompatible: false, numbered: 'confirmed', leftovers: 'learner_profiles' },
  { built: false, incompatible: false, numbered: 'confirmed', leftovers: 'confirmations' },
])(
  'Host activates private tables or unwinds startup (built: $built, incompatible: $incompatible, stop: $stop, stamp: $stamp, numbered: $numbered, publication: $publication, leftovers: $leftovers)',
  async ({ built, incompatible, stop, stamp, numbered, publication, leftovers }) => {
    const { Context, host } = await loadHost()
    const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn composition ')))
    const ctx = new Context()
    const path = await profile(ctx, home, 'reading')
    const interruptedKey = `${courseId}/1`
    const otherKey = `${otherCourse}/1`
    const leftoverFixture = await prepareLeftoverFixture(path, leftovers)
    if (numbered) {
      await withNativeStore(path, async (facility) => {
        const store = await facility.open(nativeDomain)
        await store.table('store_state').put('profile', {
          ...futureStamp,
          data: { ...futureStamp.data, generation: publishedGeneration },
        })
        const changes = store.table('course_changes')
        for (const id of [courseId, otherCourse]) {
          await seedCourse(store, id)
          await changes.put(`${id}/1`, { v: 1, owner: id, data: null })
        }
        await store.table('last_places').put(courseId, lastPlace)
        await leftoverFixture.seed(store)
        await store.close()
      })
    } else await seedExistingStore(path, !stop, incompatible, stamp)
    const peers = createRequire(import.meta.resolve('@deepseek-ai/dsh-storage-domain'))
    const learn = createRequire(new URL('../../packages/learn/package.json', import.meta.url))
    const storageUrl = pathToFileURL(peers.resolve('@deepseek-ai/dsh-storage')).href
    const sqliteUrl = pathToFileURL(learn.resolve('@deepseek-ai/dsh-storage-sqlite')).href
    const { default: storage } = (await import(storageUrl)) as { default: (ctx: Context) => void }
    const sqlite = (await import(sqliteUrl)) as {
      apply: (ctx: Context, config: { path: string }) => void
    }
    const hub = ctx.plugin(storage)
    const backend = ctx.inject([gateKey, 'storage'], (child) => {
      const gate = readGate(child)
      if (!gate) throw new Error('test gate unavailable')
      child.plugin(sqlite, gate.sqliteConfig())
    })
    const route = ctx.plugin(domain, { backend: 'sqlite' })
    const entered = Promise.withResolvers<undefined>()
    const resume = Promise.withResolvers<undefined>()
    // Interrupt the Host before it receives the settled outcome.
    const holdAcknowledgement = async () => {
      entered.resolve(undefined)
      await resume.promise
    }
    let openedTables: string[] | undefined
    const observeOpen = [stop, built, stamp, numbered, incompatible].some(Boolean)
    const pause = observeOpen
      ? ctx.inject(['storageDomain'], (child) => {
          const facility = child.storageDomain
          const open = facility.open.bind(facility)
          const intercepted = vi.spyOn(facility, 'open').mockImplementationOnce(async (spec) => {
            openedTables = Object.keys(spec.tables)
            try {
              if (incompatible) {
                const refusal = new Error('Fixture version metadata')
                throw Object.assign(refusal, { code: 'version-mismatch' })
              }
              const store = await open(spec)
              if (stop === 'stamp') {
                const rows = store.table('store_state')
                const put = rows.put.bind(rows)
                vi.spyOn(rows, 'put').mockImplementationOnce(async (...args) => {
                  await put(...args)
                  await holdAcknowledgement()
                })
              }
              if (numbered) {
                const rows = store.table('course_changes')
                const remove = rows.delete.bind(rows)
                vi.spyOn(rows, 'delete').mockImplementation(async (key) => {
                  if (key !== interruptedKey) return remove(key)
                  if (numbered === 'refused') throw new Error('Fixture delete refusal')
                  const deleted = await remove(key)
                  await holdAcknowledgement()
                  return deleted
                })
              }
              return store
            } finally {
              if (stop === 'open') await holdAcknowledgement()
            }
          })
          child.effect(() => () => {
            intercepted.mockRestore()
          })
        })
      : undefined
    const plugin = ctx.plugin(built ? host : sourceHost)
    try {
      await plugin
      expect(ctx.get('dshLearn')).toBeDefined()
      const state = readiness(ctx)
      if (numbered === 'confirmed') {
        await Promise.race([
          entered.promise,
          state.wait().then(() => assert.fail('Readiness settled before recovery acknowledgement')),
        ])
        expect(ctx.get('dshLearnPrivateStore')).toBeUndefined()
      }
      const changes = await openLibraryChanges(ctx, publication)
      if (stop) {
        await entered.promise
        const facility = ctx.storageDomain
        expect(facility.get('dsh_learn') !== undefined).toBe(!incompatible)
        expect(ctx.get('dshLearnPrivateStore')).toBeUndefined()
        const pending = state.wait()
        const unloading = plugin.dispose()
        await vi.waitFor(() => {
          expect(readGate(ctx)).toBeUndefined()
        })
        expect(await releaseProbe(path)).toBe('contended')
        resume.resolve(undefined)
        await unloading
        await expect(pending).resolves.toBe('not-open')
        await expect(state.wait()).resolves.toBe('not-open')
        expect(facility.get('dsh_learn')).toBeUndefined()
      } else if (incompatible) {
        await expect(state.wait()).resolves.toBe('not-open')
        expect(ctx.storageDomain.get('dsh_learn')).toBeUndefined()
        expect(ctx.get('dshLearnPrivateStore')).toBeUndefined()
        expect(storeWarnings(ctx)).toContainEqual([
          'Private store %o',
          { problem: 'version-mismatch' },
        ])
        await vi.waitFor(() => {
          expect(readGate(ctx)).toBeUndefined()
          return expect(releaseProbe(path)).resolves.toBe('acquired')
        })
        expect(ctx.get('dshLearn')).toBeDefined()
      } else {
        resume.resolve(undefined)
        await expect(state.wait()).resolves.toBe('ready')
        expect(await releaseProbe(path)).toBe('contended')
        expect(ctx.storageDomain.get('dsh_learn')).toBeDefined()
        if (numbered) {
          const store = ctx.storageDomain.get('dsh_learn')
          assert.ok(store)
          const changes = store.table('course_changes')
          expect(changes.get(interruptedKey) !== undefined).toBe(numbered === 'refused')
          expect(changes.get(otherKey)).toBeUndefined()
          const reading = ctx.get('dshLearnPrivateStore') as LastPlaceService &
            CourseChangeEligibility
          expect(reading.read(courseId)).toEqual({ kind: 'readable', value })
          expect(reading.canChangeCourse(courseId)).toBe(numbered === 'confirmed')
          expect(reading.canChangeCourse(otherCourse)).toBe(true)
          await leftoverFixture.waitForCleanup()
        } else await exerciseReading(ctx, openedTables, built, stamp)
      }
      await exerciseNativePublication(ctx, path, () => plugin.dispose(), publication, changes)
      await plugin.dispose()
      await leftoverFixture.verify(ctx)
      expect(ctx.get('dshLearnPrivateStore')).toBeUndefined()
      expect(ctx.get('dshLearn')).toBeUndefined()
      expect(await releaseProbe(path)).toBe('acquired')
      if (!incompatible)
        await withNativeStore(path, async (facility) => {
          const store = await facility.open(nativeDomain)
          expect(Object.keys(nativeDomain.tables)).toEqual([
            'courses',
            'plan_versions',
            'compositions',
            'step_contents',
            'exercise_checks',
            'drafts',
            'condition_variants',
            'submissions',
            'closed_submissions',
            'course_files',
            'course_changes',
            'last_places',
            'studied_marks',
            'diagnostics',
            'conversation_links',
            'learner_profiles',
            'confirmations',
            'materials',
            'material_versions',
            'processing_results',
            'gap_decisions',
            'operations',
            'processing_parts',
            'knowledge_bases',
            'learner_context',
            'practice_choice',
            'panel_preferences',
            'set_aside_records',
            'store_state',
          ])
          const persisted = store.table('store_state').get('profile')
          if (stop === 'open') expect(persisted).toBeUndefined()
          else if (stamp && stamp !== 'fresh') expect(persisted).toEqual(stamps[stamp])
          else
            expect(persisted).toMatchObject({
              v: 1,
              owner: '',
              data: { generation: publishedGeneration },
            })
          await store.close()
        })
      await reopenDamagedInventory(ctx, path, { built, incompatible, stop, stamp, numbered })
    } finally {
      resume.resolve(undefined)
      await plugin.dispose()
      await pause?.dispose()
      await route.dispose()
      await backend.dispose()
      await hub.dispose()
      await rm(home, { recursive: true, force: true })
    }
  },
)

test('isolated launcher profiles gate native consumers and capture pre-open freshness', async () => {
  const { Context, host } = await loadHost()
  assert.equal(host.name, 'dsh-learn')
  assert.equal(typeof host.apply, 'function')
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh home обучение ')))
  const root = new Context()
  root.provide('storageDomain', 'foreign')
  try {
    for (const name of ['Русский профиль', 'second profile']) {
      const ctx = root.isolate('profileContext').isolate('storageDomain').isolate('lateRoute')
      const databasePath = await profile(ctx, home, name)
      const fresh = name === 'Русский профиль'
      if (!fresh) await writeFile(`${databasePath}-wal`, '')
      const evidence: (boolean | undefined)[] = []
      const consumer = ctx.inject([gateKey, 'lateRoute'], (child) => {
        evidence.push(readGate(child)?.takeFreshness())
        child.provide('storageDomain', {})
        child.provide('dshLearnPrivateStore', true)
      })
      const plugin = ctx.plugin(fresh ? sourceHost : host)
      try {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
        await plugin
        expect(readGate(ctx)).toMatchObject({ databasePath })
        expect(ctx.get('storageDomain')).toBeUndefined()
        const store = readiness(ctx)
        const opening = store.wait()
        await vi.advanceTimersByTimeAsync(4000)
        await expect(opening).resolves.toBe('route-missing')
        const disable = ctx.provide('lateRoute', true)
        await expect(store.wait()).resolves.toBe('ready')
        expect(readGate(ctx)).toMatchObject({ databasePath })
        expect(await releaseProbe(databasePath)).toBe('contended')
        disable()
        await vi.waitFor(() => expect(store.wait()).resolves.toBe('route-missing'))
        expect(readGate(ctx)).toMatchObject({ databasePath })
        ctx.provide('lateRoute', true)
        await vi.waitFor(() => expect(store.wait()).resolves.toBe('ready'))
        expect(evidence).toEqual([fresh, false])
        expect(root.get('storageDomain')).toBe('foreign')
      } finally {
        vi.useRealTimers()
        await plugin.dispose()
        await consumer.dispose()
      }
    }
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})

test('the Host remains mounted without a store for invalid or conflicting profiles', async () => {
  const { Context, host } = await loadHost()
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh rejected profiles ')))
  try {
    const profiles = join(home, 'profiles')
    const conflict = join(profiles, 'second profile')
    const linkedStore = join(profiles, 'linked store')
    await mkdir(join(conflict, 'dsh-learn'), { recursive: true })
    await mkdir(linkedStore)
    await symlink(join(home, '..'), join(profiles, 'outside'), 'junction')
    await symlink(conflict, join(profiles, 'inside'), 'junction')
    await symlink(home, join(linkedStore, 'dsh-learn'), 'junction')
    for (const [name, dir, launcherHome = home] of [
      ...['inside', 'outside'].map((name) => [name, join(profiles, name)]),
      ['linked store', linkedStore],
      ['wrong name', conflict],
      ['second profile', conflict],
      ...[undefined, ' ', 'nested/profile', 'node_modules'].map((name) => [name, conflict]),
      ['missing home', conflict, null],
      ['relative home', conflict, 'relative'],
      ...[null, undefined, 'relative', home].map((dir) => ['unknown', dir]),
    ]) {
      const ctx = new Context()
      ctx.provide('profileContext', dir === null ? undefined : { home: launcherHome, name, dir })
      if (name === 'second profile') ctx.provide(gateKey, 'foreign')
      const plugin = ctx.plugin(dir === null ? host : sourceHost)
      try {
        await plugin
        expect(ctx.get('dshLearn')).toMatchObject({
          typertRemote: { serviceKey: 'dshLearn', namespace: 'dsh-learn' },
        })
        await expect(readiness(ctx).wait()).resolves.toBe('not-open')
        expect(ctx.get(gateKey)).toBe(name === 'second profile' ? 'foreign' : undefined)
        if (dir === conflict)
          expect(await releaseProbe(join(dir, 'dsh-learn', 'courses.sqlite'))).toBe('acquired')
      } finally {
        await plugin.dispose()
      }
      expect(ctx.get('dshLearn')).toBeUndefined()
    }
  } finally {
    await rm(home, { recursive: true, force: true })
  }
})
test.each([false, true])('drains after retry (startup failure: %s)', async (fails) => {
  const { Context } = await loadHost()
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh contention ')))
  const ctx = new Context()
  const path = await profile(ctx, home, 'contended')
  const incumbent = await tryAcquireProfileLock(path)
  if (incumbent.status !== 'acquired') throw new Error('test lock unavailable')
  const draining = Promise.withResolvers<undefined>()
  const drained = Promise.withResolvers<undefined>()
  let activations = 0
  let freshnessAfterFailure: boolean | undefined
  const consumer = ctx.inject([gateKey], (child) => {
    activations++
    child.effect(() => async () => {
      draining.resolve(undefined)
      await drained.promise
    })
    if (fails) {
      const gate = readGate(child)
      gate?.fail()
      freshnessAfterFailure = gate?.takeFreshness()
    } else {
      child.provide('storageDomain', {})
      child.provide('dshLearnPrivateStore', true)
    }
  })
  vi.useFakeTimers({ toFake: ['performance', 'setTimeout', 'clearTimeout', 'setInterval'] })
  const plugin = ctx.plugin(sourceHost)
  try {
    await plugin
    const store = readiness(ctx)
    await expect(store.wait()).resolves.toBe('not-open')
    expect(activations).toBe(0)
    await incumbent.release()
    await vi.advanceTimersByTimeAsync(4999)
    await expect(store.wait()).resolves.toBe('not-open')
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(1)
    expect(activations).toBe(0)
    const expected = fails ? 'not-open' : 'ready'
    await expect(Promise.all([store.wait(), store.wait()])).resolves.toEqual([expected, expected])
    if (fails) expect(freshnessAfterFailure).toBe(false)
    const savedGate = readGate(ctx)
    if (!fails) void plugin.dispose()
    await draining.promise
    if (!fails) {
      expect(readGate(ctx)).toBeUndefined()
      expect([savedGate?.takeFreshness(), await store.wait()]).toEqual([false, 'not-open'])
    }
    expect(await releaseProbe(path)).toBe('contended')
    drained.resolve(undefined)
    vi.useRealTimers()
    await vi.waitFor(async () => {
      expect(await releaseProbe(path)).toBe('acquired')
    })
    await expect(store.wait()).resolves.toBe('not-open')
  } finally {
    vi.useRealTimers()
    drained.resolve(undefined)
    await plugin.dispose()
    await consumer.dispose()
    await incumbent.release()
    await rm(home, { recursive: true, force: true })
  }
})

const fileDisplay = {
  role: 'step-text',
  audience: 'server',
  fileName: '../../courses.sqlite',
  mediaType: 'text/plain',
} as const

async function withLockedCourseFiles(
  run: (directory: OwnedDirectory, home: string, databasePath: string) => Promise<void>,
  name = 'fixture',
) {
  const home = await realpath(await mkdtemp(join(tmpdir(), 'dsh Learn файлы курса ')))
  const dir = join(home, 'profiles', name)
  try {
    await mkdir(dir, { recursive: true })
    let staging: Promise<void> | undefined
    const identity = { home, dir, name }
    const contended = await acquireProfileStore(identity, (path, _, release, directory) => {
      staging = run(directory, home, path).finally(release)
    })
    assert(!contended && staging)
    await staging
  } finally {
    await rm(home, { recursive: true, force: true })
  }
}

test.each([
  {
    code: 'ENOTSUP',
    fileId: '00000000-0000-4000-8000-000000000003',
    cause: 'hard-link-unsupported',
  },
  { code: 'EEXIST', fileId: otherCourse, cause: undefined },
] as const)(
  'does not confirm or replace course text after hard-link refusal $code',
  ({ code, fileId, cause }) =>
    withLockedCourseFiles((directory, _home, databasePath) =>
      withNativeStore(databasePath, async (facility) => {
        const store = await facility.open(nativeDomain)
        const queue = new CourseWriteQueue()
        try {
          await seedCourse(store, courseId)
          const { admission, commit } = bindAuthoredPublication(
            store,
            { kind: 'current' },
            directory,
          ).ready({ canChangeCourse: () => true }, () => true)
          const decide = vi.fn(commit)
          const announce = vi.fn<() => void>()
          const publish = publishCourseContent(admission, queue, decide, announce)
          await expect(publish(authoredRequest)).resolves.toEqual({
            kind: 'confirmed',
            changeNumber: 1,
          })
          decide.mockClear()
          announce.mockClear()

          const folder = join(directory.path, 'course-files', courseId)
          const [prior] = await readdir(folder)
          assert(prior && prior.endsWith('.blob'))
          const foreign = join(folder, `${otherCourse}.blob`)
          await writeFile(foreign, 'foreign placement')
          const source = join(folder, `${fileId}.tmp`)
          const destination = join(folder, `${fileId}.blob`)
          const fault = Object.assign(new Error(`Fixture-only native text: ${source}`), {
            code,
            path: source,
            dest: destination,
          })
          const request = {
            ...authoredRequest,
            expectedBasis: 1,
            preparedModules: [
              { moduleId: stepId, lessonId: stepId, stepId, text: 'x'.repeat(2001) },
            ],
          }
          let refused: unknown
          const refuseLink = vi.fn<typeof linkSync>(() => {
            throw fault
          })
          vi.mocked(randomUUID).mockReturnValueOnce(fileId)
          await vi.mocked(linkSync).withImplementation(refuseLink, async () => {
            refused = await publish(request).catch((error: unknown) => error)
          })

          expect(refuseLink).toHaveBeenCalledExactlyOnceWith(source, destination)
          expect(decide).not.toHaveBeenCalled()
          expect(announce).not.toHaveBeenCalled()
          expect(store.table('courses').get(courseId)).toMatchObject({ data: { changeNumber: 1 } })
          expect(store.table('course_changes').get(`${courseId}/2`)).toBeUndefined()
          expect((await readdir(folder)).sort()).toEqual([`${otherCourse}.blob`, prior].sort())
          await expect(readFile(join(folder, prior), 'utf8')).resolves.toBe(authoredText)
          await expect(readFile(foreign, 'utf8')).resolves.toBe('foreign placement')
          assert(refused instanceof StoreError)
          expect(Object.keys(refused).sort()).toEqual(['name', 'outcome'])
          expect(refused.outcome).toStrictEqual({ kind: 'write-failed', reason: 'backend-error' })
          expect(refused.message).toBe('Запись не сохранена.')
          expect(refused.cause).toBe(cause)
        } finally {
          await queue.dispose()
          await store.close()
        }
      }),
    ),
)

test('startup checks captured temporary files against live native references and placement', () =>
  withLockedCourseFiles((directory, _home, databasePath) =>
    withNativeStore(databasePath, async (facility) => {
      const store = await facility.open(nativeDomain)
      const queue = new CourseWriteQueue()
      try {
        await initializeStoreState(
          store.table('store_state'),
          {
            updatedAt: value.openedAt,
            pluginVersion: '1',
          },
          true,
        )
        await seedCourse(store, courseId)
        const root = join(directory.path, 'course-files')
        const coursePath = join(root, courseId)
        await mkdir(coursePath, { recursive: true })
        await mkdir(join(root, 'unmanaged'))
        await mkdir(join(root, otherCourse))
        const [safe, inUse, edited, replaced, vanished, saved, linked, directoryName, late, other] =
          [
            randomUUID(),
            randomUUID(),
            randomUUID(),
            randomUUID(),
            randomUUID(),
            randomUUID(),
            randomUUID(),
            randomUUID(),
            randomUUID(),
            randomUUID(),
          ] as const
        const temp = (id: string) => join(coursePath, `${id}.tmp`)
        for (const id of [safe, inUse, edited, replaced, vanished, saved, linked]) {
          await writeFile(temp(id), 'partial bytes')
        }
        await mkdir(temp(directoryName))
        await writeFile(join(coursePath, 'manual.txt'), 'unmanaged')
        await writeFile(join(coursePath, 'manual.tmp'), 'not a generated file')
        await writeFile(join(coursePath, `${other}.blob`), 'finalized without proof')
        const final = join(coursePath, `${linked}.blob`)
        await link(temp(linked), final)
        const { file: acknowledged } = await stageCourseFile(
          directory,
          courseId,
          Readable.from([Buffer.from('metadata without a step')]),
          fileDisplay,
        )
        const metadata = store.table('course_files')
        const acknowledgedKey = `${courseId}/${acknowledged.fileId}`
        const acknowledgedPath = join(coursePath, acknowledged.relativePath)
        await metadata.put(acknowledgedKey, { v: 1, owner: courseId, data: acknowledged })
        const removeMetadata = metadata.delete.bind(metadata)
        const confirmedRemoval = vi.spyOn(metadata, 'delete').mockImplementation(async (key) => {
          if (key === acknowledgedKey) {
            await expect(readFile(acknowledgedPath)).rejects.toMatchObject({ code: 'ENOENT' })
            await expect(readFile(temp(acknowledged.fileId))).rejects.toMatchObject({
              code: 'ENOENT',
            })
          }
          return removeMetadata(key)
        })
        const poisoned = { collision: randomUUID(), mismatch: randomUUID(), foreign: randomUUID() }
        for (const id of Object.values(poisoned)) await writeFile(temp(id), 'retain')
        for (const id of [poisoned.collision, poisoned.mismatch]) {
          await writeFile(join(coursePath, `${id}.blob`), 'different inode')
        }
        await link(temp(poisoned.mismatch), join(coursePath, 'manual-link'))
        await link(join(coursePath, `${poisoned.mismatch}.blob`), join(coursePath, 'other-link'))
        await link(temp(poisoned.foreign), join(coursePath, 'another-manual-link'))

        const records = store.table('set_aside_records')
        const reference = (fileId: string, key: string) => ({
          ...preserved,
          data: { ...preserved.data, setAsideId: key, raw: { fileId } },
        })
        const savedRow = reference(saved, courseId)
        await records.put(courseId, savedRow)
        const captureLeftovers = bindCourseLeftovers({
          store,
          scope: { directory, queue },
          bindCourseInventory: (report) => [
            bindCourseRecords(store, report),
            bindPlanVersions(store, report),
            ...bindReadingCourseRecords(store, report),
            bindCourseChanges(store, report),
          ],
        })
        const prepare = () => prepareStartupRecovery({ captureLeftovers }, 'current', queue.signal)
        const contexts = store.table('learner_context')
        const context = { v: 1, owner: '', data: { facts: [], updatedAt: value.openedAt } }
        for (const [key, row] of [
          [otherCourse, context],
          ['profile', { ...context, owner: otherCourse }],
          ['profile', { ...context, v: 2 }],
        ] as const) {
          await contexts.put(key, row)
          await (await prepare()).removeLeftovers?.()
          await expect(readFile(temp(safe), 'utf8')).resolves.toBe('partial bytes')
          expect(metadata.get(acknowledgedKey)).toBeDefined()
          expect(contexts.get(key)).toStrictEqual(row)
          await contexts.delete(key)
        }
        await contexts.put('profile', context)
        const stale = await prepare()
        const misowned = { ...context, owner: otherCourse }
        await contexts.put('profile', misowned)
        await stale.removeLeftovers?.()
        await expect(readFile(temp(safe), 'utf8')).resolves.toBe('partial bytes')
        expect(metadata.get(acknowledgedKey)).toBeDefined()
        expect(contexts.get('profile')).toStrictEqual(misowned)
        await contexts.put('profile', context)
        const ready = await prepare()
        await expect(readFile(temp(safe), 'utf8')).resolves.toBe('partial bytes')
        expect(records.get(courseId)).toEqual(savedRow)
        expect(records.get(stepId)).toBeUndefined()

        const liveRow = reference(inUse, stepId)
        const entered = Promise.withResolvers<undefined>()
        const resume = Promise.withResolvers<undefined>()
        const write = queue.within(courseId, async () => {
          entered.resolve(undefined)
          await resume.promise
          await records.put(stepId, liveRow)
          await writeFile(temp(late), 'staged after capture')
          await writeFile(temp(edited), 'updated after capture')
          await rename(temp(replaced), temp(other))
          await writeFile(temp(replaced), 'new inode at captured path')
          await rm(temp(vanished))
        })
        await entered.promise
        const removal = ready.removeLeftovers?.()
        resume.resolve(undefined)
        await Promise.all([write, removal])

        await expect(readdir(coursePath)).resolves.not.toContain(`${safe}.tmp`)
        for (const id of [inUse, edited, replaced, saved, directoryName, late, other]) {
          await expect(readdir(coursePath)).resolves.toContain(`${id}.tmp`)
        }
        await expect(readdir(coursePath)).resolves.not.toContain(`${linked}.tmp`)
        await expect(readdir(coursePath)).resolves.not.toContain(`${linked}.blob`)
        expect(confirmedRemoval).toHaveBeenCalledExactlyOnceWith(acknowledgedKey)
        expect(metadata.get(acknowledgedKey)).toBeUndefined()
        await expect(readFile(join(coursePath, `${other}.blob`), 'utf8')).resolves.toBe(
          'finalized without proof',
        )
        expect(records.get(courseId)).toEqual(savedRow)
        expect(records.get(stepId)).toEqual(liveRow)
        expect(contexts.get('profile')).toStrictEqual(context)
        expect(store.table('course_files').get(`${courseId}/${safe}`)).toBeUndefined()
        for (const id of Object.values(poisoned)) {
          await expect(readFile(temp(id), 'utf8')).resolves.toBe('retain')
        }
      } finally {
        await queue.dispose()
        await store.close()
      }
    }),
  ))

test('stages complete measured course bytes without trusting the display path or storing a row', () =>
  withLockedCourseFiles(async (directory, home, databasePath) => {
    const courseDir = join(home, 'profiles', 'fixture', 'dsh-learn', 'course-files', courseId)
    const bytes = Readable.from([Buffer.from('a'), Buffer.from('bc')])
    const { file: staged } = await stageCourseFile(directory, courseId, bytes, fileDisplay)
    expect(staged).toMatchObject({
      ...fileDisplay,
      courseId,
      relativePath: `${staged.fileId}.blob`,
      byteSize: 3,
      checksum: 'sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    })
    await expect(readFile(join(courseDir, staged.relativePath), 'utf8')).resolves.toBe('abc')
    const names = new Set(await readdir(courseDir))
    expect(names).toEqual(new Set([staged.relativePath, `${staged.fileId}.tmp`]))
    await withNativeStore(databasePath, async (facility) => {
      const store = await facility.open(nativeDomain)
      expect(store.table('course_files').get(`${courseId}/${staged.fileId}`)).toBeUndefined()
      await store.close()
    })
  }))

test('resumes only receipted course file cleanup across both interrupted handoffs', () =>
  withLockedCourseFiles((directory, _home, databasePath) =>
    withNativeStore(databasePath, async (facility) => {
      const store = await facility.open(nativeDomain)
      const queue = new CourseWriteQueue()
      try {
        await initializeStoreState(
          store.table('store_state'),
          {
            updatedAt: value.openedAt,
            pluginVersion: '1',
          },
          true,
        )
        await seedCourse(store, courseId)
        const captureLeftovers = bindCourseLeftovers({
          store,
          scope: { directory, queue },
          bindCourseInventory: (report) => [
            bindCourseRecords(store, report),
            bindPlanVersions(store, report),
            ...bindReadingCourseRecords(store, report),
            bindCourseChanges(store, report),
          ],
        })
        const prepare = () => prepareStartupRecovery({ captureLeftovers }, 'current', queue.signal)
        const sweep = async () => (await prepare()).removeLeftovers?.()
        const metadata = store.table('course_files')
        const changeDuringRecheck = async (target: string, change: () => void) => {
          const ready = await prepare()
          const get = metadata.get.bind(metadata)
          let reads = 0
          const mock = vi.spyOn(metadata, 'get').mockImplementation((key) => {
            if (key === target && ++reads === 2) change()
            return get(key)
          })
          try {
            await ready.removeLeftovers?.()
          } finally {
            mock.mockRestore()
          }
        }
        const folder = join(directory.path, 'course-files', courseId)
        const stage = async () => {
          const bytes = 'Interrupted course text'
          const { file } = await stageCourseFile(
            directory,
            courseId,
            Readable.from([Buffer.from(bytes)]),
            fileDisplay,
          )
          const key = `${courseId}/${file.fileId}`
          const row = { v: 1, owner: courseId, data: file }
          await metadata.put(key, row)
          return {
            key,
            row,
            bytes,
            final: join(folder, file.relativePath),
            temporary: join(folder, `${file.fileId}.tmp`),
            receipt: join(folder, `${file.fileId}.cleanup`),
          }
        }
        const stopAtTemporary = (target: Awaited<ReturnType<typeof stage>>) => {
          vi.mocked(unlinkSync)
            .mockImplementationOnce((path) => {
              expect(path).toBe(target.final)
              rmSync(target.final)
            })
            .mockImplementationOnce((path) => {
              expect(path).toBe(target.temporary)
              throw new Error('Stopped before temporary unlink')
            })
        }

        const unproven = await stage()
        await rm(unproven.final)
        const partial = await stage()
        vi.mocked(writeFileSync).mockImplementationOnce((path) => {
          expect(path).toBe(partial.receipt)
          appendFileSync(partial.receipt, 'partial receipt')
        })
        await sweep()
        expect(metadata.get(partial.key)).toEqual(partial.row)
        await expect(readFile(partial.final, 'utf8')).resolves.toBe(partial.bytes)
        await writeFile(partial.receipt, 'x'.repeat(194))
        await sweep()
        expect(metadata.get(partial.key)).toEqual(partial.row)

        const first = await stage()
        stopAtTemporary(first)
        await sweep()
        await expect(readFile(first.final)).rejects.toMatchObject({ code: 'ENOENT' })
        await expect(readFile(first.temporary, 'utf8')).resolves.toBe(first.bytes)
        await expect(readFile(first.receipt, 'utf8')).resolves.not.toBe('')
        expect(metadata.get(first.key)).toEqual(first.row)
        await writeFile(partial.receipt, await readFile(first.receipt))

        const replacement = {
          ...first.row,
          data: { ...first.row.data, fileName: 'replacement.txt' },
        }
        await metadata.put(first.key, replacement)
        await sweep()
        expect(metadata.get(partial.key)).toEqual(partial.row)
        await expect(readFile(partial.final, 'utf8')).resolves.toBe(partial.bytes)
        expect(metadata.get(first.key)).toEqual(replacement)
        await expect(readFile(first.temporary, 'utf8')).resolves.toBe(first.bytes)
        await metadata.put(first.key, first.row)

        const pending = await prepare()
        const preservedRows = store.table('set_aside_records')
        await preservedRows.put(courseId, {
          ...preserved,
          data: { ...preserved.data, setAsideId: courseId, raw: { fileId: first.row.data.fileId } },
        })
        await pending.removeLeftovers?.()
        expect(metadata.get(first.key)).toEqual(first.row)
        await expect(readFile(first.temporary, 'utf8')).resolves.toBe(first.bytes)
        await preservedRows.delete(courseId)

        const movedReceipt = join(folder, 'detached-receipt')
        const staleScan = await prepare()
        await rename(first.receipt, movedReceipt)
        await staleScan.removeLeftovers?.()
        expect(metadata.get(first.key)).toEqual(first.row)
        await rename(movedReceipt, first.receipt)

        const foreignLink = join(folder, 'foreign-link')
        await link(first.temporary, foreignLink)
        await sweep()
        expect(metadata.get(first.key)).toEqual(first.row)
        await rm(foreignLink)
        const detached = join(folder, 'original-temporary')
        await rename(first.temporary, detached)
        await writeFile(first.temporary, first.bytes)
        await sweep()
        expect(metadata.get(first.key)).toEqual(first.row)
        await rm(first.temporary)
        await rename(detached, first.temporary)
        await changeDuringRecheck(first.key, () => {
          renameSync(first.temporary, detached)
        })
        expect(metadata.get(first.key)).toEqual(first.row)
        await rename(detached, first.temporary)

        await sweep()
        expect(metadata.get(first.key)).toBeUndefined()
        for (const path of [first.temporary, first.receipt])
          await expect(readFile(path)).rejects.toMatchObject({ code: 'ENOENT' })

        const second = await stage()
        const nativeDelete = metadata.delete.bind(metadata)
        const deletion = vi
          .spyOn(metadata, 'delete')
          .mockRejectedValueOnce(new Error('Stopped before metadata acknowledgement'))
        await sweep()
        expect(deletion).toHaveBeenCalledExactlyOnceWith(second.key)
        expect(metadata.get(second.key)).toEqual(second.row)
        for (const path of [second.final, second.temporary])
          await expect(readFile(path)).rejects.toMatchObject({ code: 'ENOENT' })
        await expect(readFile(second.receipt, 'utf8')).resolves.not.toBe('')
        deletion.mockImplementationOnce(async (key) => {
          const acknowledged = await nativeDelete(key)
          await rename(second.receipt, movedReceipt)
          return acknowledged
        })
        await sweep()
        expect(metadata.get(second.key)).toBeUndefined()
        await rename(movedReceipt, second.receipt)
        await sweep()
        await expect(readFile(second.receipt)).rejects.toMatchObject({ code: 'ENOENT' })

        expect(metadata.get(unproven.key)).toEqual(unproven.row)
        await expect(readFile(unproven.temporary, 'utf8')).resolves.toBe(unproven.bytes)
        await rm(unproven.temporary)
        await sweep()
        expect(metadata.get(unproven.key)).toEqual(unproven.row)

        const stale = await stage()
        await changeDuringRecheck(stale.key, () => {
          renameSync(stale.temporary, detached)
        })
        expect(metadata.get(stale.key)).toEqual(stale.row)
        await expect(readFile(stale.final, 'utf8')).resolves.toBe(stale.bytes)
        await expect(readFile(stale.receipt)).rejects.toMatchObject({ code: 'ENOENT' })
      } finally {
        await queue.dispose()
        await store.close()
      }
    }),
  ))

test('retires only the paired staging name and keeps a failed retirement readable', () =>
  withLockedCourseFiles(async (directory) => {
    const bytes = Buffer.from('retained text')
    const { file, retire } = await stageCourseFile(
      directory,
      courseId,
      Readable.from([bytes]),
      fileDisplay,
    )
    const folder = join(directory.path, 'course-files', courseId)
    const temporary = join(folder, `${file.fileId}.tmp`)
    const final = join(folder, file.relativePath)
    vi.mocked(unlinkSync).mockImplementationOnce(() => {
      throw new Error('Fixture unlink failed')
    })
    expect(retire).not.toThrow()
    await expect(readCourseFile(directory, courseId, file)).resolves.toEqual(bytes)
    await rm(final)
    retire()
    await expect(readFile(temporary)).resolves.toEqual(bytes)
    const detached = join(folder, 'detached-staging')
    await rename(temporary, detached)
    retire()
    await writeFile(temporary, 'replacement')
    retire()
    await expect(readFile(temporary, 'utf8')).resolves.toBe('replacement')
  }))

test('cleans refused staging before close and keeps distinct read and staging close failures', () =>
  withLockedCourseFiles(async (store) => {
    const folder = join(store.path, 'course-files', courseId)
    const stage = () =>
      stageCourseFile(store, courseId, Readable.from([Buffer.from('owned bytes')]), fileDisplay)
    const { close: nativeClose } = await vi.importActual<typeof import('node:fs')>('node:fs')
    const closeFailure = new Error('Fixture-only close failure')
    let namesAtClose: string[] | undefined
    await vi.mocked(close).withImplementation(
      (descriptor, done) => {
        namesAtClose = readdirSync(folder)
        nativeClose(descriptor, (error) => {
          done?.(error ?? closeFailure)
        })
      },
      async () => {
        await vi.mocked(linkSync).withImplementation(
          () => {
            throw new Error('Fixture-only unclassified link failure')
          },
          async () => {
            await expect(stage()).rejects.toMatchObject({
              outcome: { kind: 'write-failed', reason: 'backend-error' },
            })
          },
        )
        expect(namesAtClose).toEqual([])

        const { file, retire } = await stage()
        expect(namesAtClose?.sort()).toEqual([`${file.fileId}.blob`, `${file.fileId}.tmp`])
        retire()
        await expect(readCourseFile(store, courseId, file)).rejects.toMatchObject(
          unavailableFile(file.fileId, 'unreadable'),
        )
        await expect(readdir(folder)).resolves.toEqual([`${file.fileId}.blob`])
      },
    )
  }))

const stagingFaults = [
  'stream',
  'disk-full',
  'unsupported flush',
  'unproven',
  'directory-changed',
  'replaced',
  'size-changed',
  'same-length corruption',
] as const

test.each(stagingFaults)(
  'does not publish a final file or remove any foreign file after a %s staging failure',
  (fault) =>
    withLockedCourseFiles(async (storeDirectory, home) => {
      const directory = join(home, 'profiles', 'fixture', 'dsh-learn', 'course-files', courseId)
      await mkdir(directory, { recursive: true })
      const sentinel = `${otherCourse}.tmp`
      await writeFile(join(directory, sentinel), 'keep')
      if (fault === 'disk-full' || fault === 'unsupported flush') {
        const code = fault === 'disk-full' ? 'ENOSPC' : 'ENOTSUP'
        const flushFailure = Object.assign(new Error('Flush failure fixture'), { code })
        vi.mocked(fsync).mockImplementationOnce((_, callback) => {
          callback(flushFailure)
        })
      }
      if (fault === 'unproven')
        vi.mocked(fstatSync).mockImplementationOnce(() => {
          throw new Error('Cannot prove file ownership')
        })
      let stagedName: string | undefined
      async function* failure() {
        yield Buffer.from('partial')
        stagedName = (await readdir(directory)).find((name) => name !== sentinel)
        assert(stagedName)
        const path = join(directory, stagedName)
        if (fault === 'directory-changed') {
          await rm(directory, { recursive: true })
          await mkdir(directory)
          await writeFile(join(directory, sentinel), 'keep')
        }
        if (fault === 'replaced') await rm(path)
        if (fault === 'replaced' || fault === 'size-changed') await writeFile(path, 'changed bytes')
        if (fault === 'same-length corruption') await writeFile(path, 'altered')
        if (fault === 'stream') throw new Error('Broken stream fixture')
      }
      const reason = fault === 'disk-full' ? 'disk-full' : 'backend-error'
      const staging = stageCourseFile(storeDirectory, courseId, failure(), fileDisplay)
      await expect(staging).rejects.toMatchObject({ outcome: { kind: 'write-failed', reason } })
      await expect(staging).rejects.not.toHaveProperty('cause')
      const names = await readdir(directory)
      expect(Boolean(stagedName)).toBe(fault !== 'unproven')
      expect(names).toHaveLength(fault === 'replaced' || fault === 'unproven' ? 2 : 1)
      expect(names.every((name) => name.endsWith('.tmp'))).toBe(true)
      await expect(readFile(join(directory, sentinel), 'utf8')).resolves.toBe('keep')
    }),
)

async function observeDirectoryChange(
  path: string,
  replacement: string | undefined,
  run: (change: () => void) => Promise<void>,
) {
  // Windows may refuse to move a directory containing an open lock or staging file.
  const { lstatSync: actual } = await vi.importActual<typeof import('node:fs')>('node:fs')
  const observed = replacement === undefined ? undefined : actual(replacement, { bigint: true })
  let changed = false
  await vi.mocked(lstatSync).withImplementation(
    (candidate, options) =>
      changed && candidate === path && options?.bigint ? observed : actual(candidate, options),
    () =>
      run(() => {
        changed = true
      }),
  )
}

test.each(['missing store', 'replaced course root'] as const)(
  'does not open a temporary file with a %s before the open',
  (fault) =>
    withLockedCourseFiles(async (storeDirectory, home) => {
      const store = storeDirectory.path
      const root = join(store, 'course-files')
      const replacement = join(home, 'replacement')
      await mkdir(join(replacement, courseId), { recursive: true })
      await writeFile(join(replacement, courseId, 'sentinel'), 'keep')
      const stage = async () => {
        vi.mocked(openSync).mockClear()
        await expect(
          stageCourseFile(
            storeDirectory,
            courseId,
            Readable.from([Buffer.from('abc')]),
            fileDisplay,
          ),
        ).rejects.toMatchObject({ outcome: { kind: 'write-failed', reason: 'backend-error' } })
        expect(openSync).not.toHaveBeenCalled()
      }
      if (fault === 'missing store') {
        const before = await readdir(store)
        await observeDirectoryChange(store, undefined, async (change) => {
          change()
          await stage()
        })
        await expect(readdir(store)).resolves.toEqual(before)
      } else {
        vi.mocked(randomUUID).mockImplementationOnce(() => {
          renameSync(root, join(home, 'detached'))
          renameSync(replacement, root)
          return randomUUID()
        })
        await stage()
      }
      const sentinelDir = join(fault === 'missing store' ? replacement : root, courseId)
      await expect(readdir(sentinelDir)).resolves.toEqual(['sentinel'])
      await expect(readFile(join(sentinelDir, 'sentinel'), 'utf8')).resolves.toBe('keep')
    }),
)

test.each(['store', 'profile'])(
  'rejects a replaced locked %s before creating course paths',
  (ancestor) =>
    withLockedCourseFiles(async (storeDirectory, home) => {
      const store = storeDirectory.path
      const replaced = ancestor === 'store' ? store : dirname(store)
      const replacement = join(home, 'replacement')
      await mkdir(replacement)
      const sentinel = join(store, 'sentinel')
      await writeFile(sentinel, 'keep')
      const before = await readdir(store)
      await observeDirectoryChange(replaced, replacement, async (change) => {
        change()
        await expect(
          stageCourseFile(
            storeDirectory,
            courseId,
            Readable.from([Buffer.from('abc')]),
            fileDisplay,
          ),
        ).rejects.toMatchObject({ outcome: { kind: 'write-failed', reason: 'backend-error' } })
      })
      await expect(readdir(store)).resolves.toEqual(before)
      await expect(readFile(sentinel, 'utf8')).resolves.toBe('keep')
    }),
)

test('does not write the first bytes after the course root is replaced', () =>
  withLockedCourseFiles(async (storeDirectory, home) => {
    const root = join(storeDirectory.path, 'course-files')
    const foreign = join(home, 'foreign')
    await mkdir(join(foreign, courseId), { recursive: true })
    const sentinel = join(foreign, courseId, 'sentinel')
    await writeFile(sentinel, 'keep')
    await observeDirectoryChange(root, foreign, async (change) => {
      function* replaceBeforeFirstByte() {
        change()
        yield Buffer.from('must not be written')
      }
      vi.mocked(openSync).mockClear()
      const staging = stageCourseFile(
        storeDirectory,
        courseId,
        Readable.from(replaceBeforeFirstByte()),
        fileDisplay,
      )
      expect(openSync).toHaveBeenCalledTimes(1)
      await expect(staging).rejects.toMatchObject({
        outcome: { kind: 'write-failed', reason: 'backend-error' },
      })
    })
    const staged = await readdir(join(root, courseId))
    expect(staged).toHaveLength(1)
    const [temporary] = staged
    assert(temporary && temporary.endsWith('.tmp'))
    await expect(readFile(join(root, courseId, temporary), 'utf8')).resolves.toBe('')
    await expect(readdir(join(foreign, courseId))).resolves.toEqual(['sentinel'])
    await expect(readFile(sentinel, 'utf8')).resolves.toBe('keep')
  }))

test('rejects course traversal and a directory linked outside the owned course', () =>
  withLockedCourseFiles(async (storeDirectory, home) => {
    const root = join(home, 'profiles', 'fixture', 'dsh-learn', 'course-files')
    const foreign = join(home, 'foreign')
    await Promise.all([mkdir(root, { recursive: true }), mkdir(foreign)])
    await writeFile(join(foreign, 'sentinel'), 'keep')
    await symlink(foreign, join(root, courseId), 'junction')
    for (const id of ['../foreign', '..\\foreign', courseId]) {
      const bytes = Readable.from([Buffer.from('abc')])
      await expect(stageCourseFile(storeDirectory, id, bytes, fileDisplay)).rejects.toMatchObject({
        outcome: { kind: 'write-failed', reason: 'backend-error' },
      })
    }
    await expect(readdir(foreign)).resolves.toEqual(['sentinel'])
    await expect(readFile(join(foreign, 'sentinel'), 'utf8')).resolves.toBe('keep')
  }))

const unavailableFile = (id: string, reason: string) => ({
  outcome: { kind: 'content-unavailable', entity: 'file', id, reason },
})

/**
 * Bind the placement from classified native readback, not the in-memory staging result. This
 * keeps tests at the persisted file boundary after the storage handle closes.
 * @param store - Owned directory that the reopened metadata must address.
 * @param databasePath - Native store containing the fixture metadata.
 * @param staged - Newly staged facts to persist and read back.
 * @returns The file placement admitted for the persisted metadata.
 */
async function loadOwnedPlacement(
  store: OwnedDirectory,
  databasePath: string,
  staged: Awaited<ReturnType<typeof stageForAccess>>['file'],
) {
  const key = `${courseId}/${staged.fileId}`
  let data: ReturnType<typeof parseCourseFileRecord>
  await withNativeStore(databasePath, async (facility) => {
    const native = await facility.open(nativeDomain)
    try {
      const files = native.table('course_files')
      await files.put(key, { v: 1, owner: courseId, data: { ...staged } })
      const row = classifyRecord(key, files.get(key), {
        version: 1,
        parse: parseCourseFileRecord,
        ownerOf: (value) => value.courseId,
      })
      if (row.kind === 'readable') data = row.data
    } finally {
      await native.close()
    }
  })
  assert(data)
  return bindCourseFilePlacement(store, data)
}

test('rejects placement from another locked profile even when all file IDs and bytes match', () =>
  withLockedCourseFiles(async (store, home, databasePath) => {
    const staged = await stageForAccess(store)
    const file = await loadOwnedPlacement(store, databasePath, staged.file)
    const { fileId, relativePath, byteSize, checksum } = file
    const unbound = { fileId, courseId, relativePath, byteSize, checksum }
    // @ts-expect-error Metadata without the profile proof must not be accepted by the file API.
    const unboundRead = readCourseFile(store, courseId, unbound)
    await expect(unboundRead).rejects.toMatchObject(unavailableFile(fileId, 'unreadable'))
    const ownSentinel = join(home, 'sentinel')
    await writeFile(ownSentinel, 'own sentinel')
    await withLockedCourseFiles(async (foreign, foreignHome, foreignDatabase) => {
      vi.mocked(randomUUID).mockReturnValueOnce(staged.file.fileId)
      const same = await stageForAccess(foreign)
      const foreignFile = await loadOwnedPlacement(foreign, foreignDatabase, same.file)
      const foreignSentinel = join(foreignHome, 'sentinel')
      await writeFile(foreignSentinel, 'foreign sentinel')
      expect(same.file).toMatchObject({
        courseId,
        fileId: file.fileId,
        relativePath: file.relativePath,
      })
      const attemptedReads = await Promise.allSettled([
        readCourseFile(foreign, courseId, file),
        readCourseFile(foreign, courseId, file, { offset: 1, length: 3 }),
      ])
      const [attemptedRemoval] = await Promise.allSettled([
        Promise.resolve().then(() => removeCourseFile(foreign, courseId, file, () => true)),
      ])
      const rejected = { status: 'rejected', reason: unavailableFile(file.fileId, 'unreadable') }
      expect([...attemptedReads, attemptedRemoval]).toMatchObject([rejected, rejected, rejected])
      expect(openSync).not.toHaveBeenCalledWith(same.path, expect.any(Number))
      await expect(readCourseFile(foreign, courseId, foreignFile)).resolves.toEqual(
        Buffer.from('éabc'),
      )
      await expect(readCourseFile(store, courseId, file)).resolves.toEqual(Buffer.from('éabc'))
      expect(removeCourseFile(store, courseId, file, () => true)).toBe(true)
      await expect(readFile(staged.path)).rejects.toMatchObject({ code: 'ENOENT' })
      await expect(readFile(same.path, 'utf8')).resolves.toBe('éabc')
      await expect(readFile(ownSentinel, 'utf8')).resolves.toBe('own sentinel')
      await expect(readFile(foreignSentinel, 'utf8')).resolves.toBe('foreign sentinel')
    }, 'another profile')
  }))

async function stageForAccess(store: OwnedDirectory) {
  const source = Readable.from([Buffer.from('éabc')])
  const { file, retire } = await stageCourseFile(store, courseId, source, fileDisplay)
  retire()
  const directory = join(store.path, 'course-files', courseId)
  return { file, directory, path: join(directory, file.relativePath) }
}

test('reads exact whole and range bytes and checks the recorded size before reading a range', () =>
  withLockedCourseFiles(async (store) => {
    const { file, path } = await stageForAccess(store)
    const whole = readCourseFile(store, courseId, file)
    await expect(whole).resolves.toEqual(Buffer.from([195, 169, 97, 98, 99]))
    const readRange = () => readCourseFile(store, courseId, file, { offset: 1, length: 3 })
    await expect(readRange()).resolves.toEqual(Buffer.from([169, 97, 98]))
    appendFileSync(path, '!')
    await expect(readRange()).rejects.toMatchObject(unavailableFile(file.fileId, 'altered'))
    for (const offset of [-1, 0.5, 6]) {
      const result = readCourseFile(store, courseId, file, { offset, length: 1 })
      await expect(result).rejects.toThrow(RangeError)
    }
  }))

test('removes only the owned file after the caller confirms current eligibility', () =>
  withLockedCourseFiles(async (store, home) => {
    const { file, directory } = await stageForAccess(store)
    const source = join(home, 'исходный файл.txt')
    await writeFile(source, 'source')
    const candidate = bindCourseFilePlacement(store, { ...file, fileName: source })
    expect(removeCourseFile(store, courseId, candidate, () => false)).toBe(false)
    expect(removeCourseFile(store, courseId, candidate, () => true)).toBe(true)
    await expect(readdir(directory)).resolves.toEqual([])
    await expect(readFile(source, 'utf8')).resolves.toBe('source')
  }))

test('reports damage, failed I/O and missing content without returning file bytes', () =>
  withLockedCourseFiles(async (store) => {
    const { file, path, directory } = await stageForAccess(store)
    const readWhole = () => readCourseFile(store, courseId, file)
    const rejects = (reason: string) =>
      expect(readWhole()).rejects.toMatchObject(unavailableFile(file.fileId, reason))
    await writeFile(path, 'wrong')
    await rejects('altered')
    for (const [code, reason] of [
      ['EACCES', 'unreadable'],
      ['ENOENT', 'missing'],
    ] as const) {
      vi.mocked(openSync).mockImplementationOnce(() => {
        throw Object.assign(new Error('Fixture open failure'), { code })
      })
      await rejects(reason)
    }
    await rm(path)
    await rejects('missing')
    await mkdir(path)
    await rejects('unreadable')
    await rm(directory, { recursive: true })
    await rejects('missing')
  }))

test.each(['short read', 'growth', 'replacement'])('refuses partial bytes after file %s', (fault) =>
  withLockedCourseFiles(async (store) => {
    const { file, path } = await stageForAccess(store)
    if (fault === 'short read')
      vi.mocked(read).mockImplementationOnce((...args: unknown[]) => {
        const done = args[5]
        assert(typeof done === 'function')
        Reflect.apply(done, undefined, [null, 0, args[1]])
      })
    const pending = readCourseFile(store, courseId, file, { offset: 1, length: 3 })
    if (fault === 'growth') appendFileSync(path, '!')
    if (fault === 'replacement') {
      renameSync(path, join(store.path, 'detached'))
      writeFileSync(path, 'éabc')
    }
    await expect(pending).rejects.toMatchObject(unavailableFile(file.fileId, 'altered'))
  }),
)

test('rejects escaped or mismatched placements and leaves external bytes untouched', () =>
  withLockedCourseFiles(async (store, home) => {
    const { file, directory, path } = await stageForAccess(store)
    const sentinel = join(home, file.relativePath)
    await writeFile(sentinel, 'éabc')
    const refuses = async (target: typeof file, owner = target.courseId) => {
      const expected = unavailableFile(target.fileId, 'unreadable')
      await expect(readCourseFile(store, owner, target)).rejects.toMatchObject(expected)
      const remove = () => removeCourseFile(store, owner, target, () => true)
      expect(remove).toThrow(expect.objectContaining(expected))
    }
    for (const relativePath of [`../../../${file.relativePath}`, `..\\..\\${file.relativePath}`]) {
      await refuses(bindCourseFilePlacement(store, { ...file, relativePath }))
    }
    await refuses(bindCourseFilePlacement(store, { ...file, courseId: 'invalid' }))
    await refuses(file, otherCourse)
    await rm(path)
    await link(sentinel, path)
    await refuses(file)
    await rm(directory, { recursive: true })
    await symlink(home, directory, 'junction')
    await refuses(file)
    await expect(readFile(sentinel, 'utf8')).resolves.toBe('éabc')
  }))
