import assert from 'node:assert/strict'
import { mkdtemp, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { addMaterial } from '../../../packages/learn/src/host/materials/service/add-material.ts'
import {
  type MaterialUpdate,
  updateMaterial,
} from '../../../packages/learn/src/host/materials/service/update-material.ts'
import { bindMaterialPublication } from '../../../packages/learn/src/host/materials/storage/material-publication.ts'
import { bindMaterialUpdate } from '../../../packages/learn/src/host/materials/storage/material-update.ts'
import { bindSourceSnapshot } from '../../../packages/learn/src/host/materials/storage/source-snapshot.ts'
import { readAgentCourse } from '../../../packages/learn/src/host/reading/service/read-agent-course.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../../packages/learn/src/host/storage/generation-fence.ts'
import {
  nativeDomain,
  type openNativeDomain,
} from '../../../packages/learn/src/host/storage/native-domain.ts'
import { captureDirectory } from '../../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { createRecordWriter } from '../../../packages/learn/src/host/storage/record-writer.ts'
import { StoreError } from '../../../packages/learn/src/host/storage/store-error.ts'
import type { LearnMaterialWriteUpdateRequest } from '../../../packages/learn/src/host/types.ts'
import { publication as planFixture, stepId } from '../../fixtures/storage/course-crash-profile.ts'
import { withNativeStore } from '../../integration/fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const draft = {
  courseId,
  title: 'Draft title',
  shortDescription: null,
  description: null,
  iconFileId: null,
  origin: { kind: 'created' } as const,
  state: 'draft' as const,
  currentPlanVersion: null,
  currentCompositions: [],
  preferences: null,
  mainSessionId: null,
  lastPackageVersion: 0,
  rules: null,
  changeNumber: 0,
  createdAt: '2026-01-02T03:04:05.000Z',
  creationKey: 'fixture-course',
  deletion: null,
}
type Changes = Partial<Omit<LearnMaterialWriteUpdateRequest, 'kind'>>

/**
 * @param exercise The typed updater and the readback from the same real temporary store.
 * @param addedBy Whether the existing material is a learner candidate or an agent fact check.
 */
async function withMaterial(
  exercise: (fixture: {
    update: (changes: Changes, signal?: AbortSignal) => ReturnType<typeof updateMaterial>
    within: MaterialUpdate['within']
    snapshot: () => ReturnType<ReturnType<typeof bindMaterialPublication>['snapshot']>
    bind: (
      eligible: Parameters<typeof bindMaterialUpdate>[2],
      publication?: Parameters<typeof bindMaterialUpdate>[3],
    ) => MaterialUpdate
    store: Awaited<ReturnType<typeof openNativeDomain>>
    materialId: string
    readPinnedText: () => ReturnType<ReturnType<typeof bindSourceSnapshot>['readFragments']>
  }) => Promise<void>,
  addedBy: 'learner' | 'agent' = 'learner',
) {
  const root = await mkdtemp(join(await realpath(tmpdir()), 'dsh-learn-update-material-'))
  try {
    await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
      const store = await facility.open(nativeDomain)
      const queue = new CourseWriteQueue()
      const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () => [])
      const eligible = () => true
      const directory = captureDirectory(root)
      const publication = bindMaterialPublication(store, writer, directory, queue, eligible)
      const ports = bindMaterialUpdate(writer, queue, eligible, publication)
      try {
        await store.table('courses').put(courseId, { v: 1, owner: courseId, data: draft })
        const added = await addMaterial(publication, {
          kind: 'add',
          courseId,
          title: 'First title',
          addedBy,
          purpose: addedBy === 'learner' ? 'basis' : 'fact-check',
          source: { kind: 'chat-text', text: 'Synthetic retained text.' },
        })
        assert.equal(added.kind, 'acknowledged')
        const { materialId } = added.value
        await exercise({
          update: (changes, signal) =>
            updateMaterial(ports, { kind: 'update', courseId, materialId, ...changes }, signal),
          within: ports.within.bind(ports),
          snapshot: () => publication.snapshot(courseId),
          bind: (allowed, view = publication) => bindMaterialUpdate(writer, queue, allowed, view),
          store,
          materialId,
          readPinnedText: () =>
            bindSourceSnapshot(store, () => {}, directory).readFragments(
              { courseId, changeNumber: 0 },
              { materialId, materialVersion: 1, resultNumber: 1 },
            ),
        })
      } finally {
        await queue.dispose()
        await store.close()
        vi.restoreAllMocks()
      }
    })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
}

test('a live current version without its result cannot admit a metadata update', async () => {
  await withMaterial(async ({ store, materialId, update }) => {
    const key = `${courseId}/${materialId}`
    const before = store.table('materials').get(key)
    await store.table('processing_results').delete(`${key}/1/1`)

    expect(await update({ title: 'Must not change' })).toEqual({
      kind: 'storage-unavailable',
      reason: 'read-failed',
    })
    expect(store.table('materials').get(key)).toEqual(before)
  })
})

test('a metadata update requires both write admission and intact stored authority', async () => {
  await withMaterial(async ({ store, materialId, bind, snapshot }) => {
    const row = store.table('materials')
    const write = vi.spyOn(row, 'put')
    const lastView = snapshot()
    const run = vi.fn<Parameters<MaterialUpdate['within']>[2]>()
    const denied = bind(() => false)
    const unreadable = bind(() => true, {
      snapshot: () => ({ kind: 'unreadable', reason: 'record-damaged' }),
    })
    expect(await denied.within(courseId, materialId, run)).toEqual({
      kind: 'storage-unavailable',
      reason: 'read-failed',
    })
    expect(await unreadable.within(courseId, materialId, run)).toEqual({
      kind: 'storage-unavailable',
      reason: 'read-failed',
    })
    await row.delete(`${courseId}/${materialId}`)
    const stale = bind(() => true, { snapshot: () => lastView })
    expect(await stale.within(courseId, materialId, run)).toEqual({
      kind: 'storage-unavailable',
      reason: 'read-failed',
    })
    expect(run).not.toHaveBeenCalled()
    expect(write).not.toHaveBeenCalled()
  })
})

test('unhandled metadata workflow failures disclose no details; pre-dispatch cancellation still wins', async () => {
  await withMaterial(async ({ within, materialId }) => {
    const contentFailure = () =>
      Promise.reject(
        new StoreError(
          {
            kind: 'content-unavailable',
            reason: 'unreadable',
            entity: 'material',
            id: materialId,
          },
          'Private fixture locator',
        ),
      )
    expect(await within(courseId, materialId, contentFailure)).toEqual({
      kind: 'storage-unavailable',
      reason: 'read-failed',
    })

    const signal = new AbortController()
    const cancelledFailure = () => {
      signal.abort()
      return Promise.reject(new Error('Private fixture failure'))
    }
    expect(await within(courseId, materialId, cancelledFailure, signal.signal)).toEqual({
      kind: 'ABORTED',
    })
  })
})

test('ordinary metadata writes return the safe view and preserve omitted fields', async () => {
  await withMaterial(async ({ update, snapshot }) => {
    const outcome = await update({ title: 'Updated title' })
    expect(outcome).toMatchObject({
      kind: 'acknowledged',
      value: {
        title: 'Updated title',
        purpose: 'basis',
        state: 'candidate',
        packageTransfer: 'undecided',
        transcriptOf: null,
        currentVersion: 1,
        completeness: 'full',
      },
    })
    assert.equal(outcome.kind, 'acknowledged')
    expect(outcome.value).not.toHaveProperty('sourceLocation')
    expect(snapshot()).toStrictEqual({ kind: 'readable', items: [outcome.value] })
    expect(await update({ packageTransfer: 'forbidden' })).toMatchObject({
      kind: 'acknowledged',
      value: { title: 'Updated title', packageTransfer: 'forbidden', packagedState: null },
    })
  })
})

test('the update service requires active admission and a confirmed put before acknowledging', async () => {
  await withMaterial(async ({ materialId, snapshot }) => {
    const stored = snapshot()
    assert.equal(stored.kind, 'readable')
    const [current] = stored.items
    assert.ok(current)
    const intent = { kind: 'update', courseId, materialId, title: 'Unconfirmed' } as const
    const write = vi.fn(() => Promise.resolve(false))
    const admission = new AbortController()
    const repository: MaterialUpdate = {
      within: (_course, _material, run) => run({ current, write }, admission.signal),
    }
    expect(await updateMaterial(repository, intent)).toEqual({ kind: 'ABORTED' })
    expect(write).toHaveBeenCalledExactlyOnceWith({ title: 'Unconfirmed' })

    admission.abort()
    expect(await updateMaterial(repository, intent)).toEqual({ kind: 'ABORTED' })
    expect(write).toHaveBeenCalledTimes(1)
  })
})

test('linked participation is delegated to the supplied transcript scope, never an ordinary put', async () => {
  await withMaterial(async ({ materialId, snapshot }) => {
    const stored = snapshot()
    assert.equal(stored.kind, 'readable')
    const [current] = stored.items
    assert.ok(current)
    const video = 'c0d0e35d-6390-4617-9620-48b328448a38'
    const write = vi.fn<Parameters<Parameters<MaterialUpdate['within']>[2]>[0]['write']>()
    const updateTranscript = vi.fn(() => Promise.resolve({ kind: 'ABORTED' } as const))
    const repository: MaterialUpdate = {
      within: (_course, _material, run) =>
        run(
          {
            current: { ...current, transcriptOf: { materialId: video, materialVersion: 1 } },
            write,
            updateTranscript,
          },
          new AbortController().signal,
        ),
    }
    expect(
      await updateMaterial(repository, { kind: 'update', courseId, materialId, excluded: true }),
    ).toEqual({
      kind: 'ABORTED',
    })
    expect(updateTranscript).toHaveBeenCalledExactlyOnceWith(undefined, { state: 'excluded' })
    expect(write).not.toHaveBeenCalled()
  })
})

test('rejects missing changes, invalid fields and noncanonical addresses before the scope', async () => {
  const within = vi.fn<MaterialUpdate['within']>()
  const base: LearnMaterialWriteUpdateRequest = {
    kind: 'update',
    courseId,
    materialId: 'c0d0e35d-6390-4617-9620-48b328448a38',
  }
  const cases: ReadonlyArray<readonly [object, string, string, number | null]> = [
    [{ unrecognized: true }, 'request', 'required', null],
    [{ courseId: courseId.toUpperCase(), excluded: true }, 'request.courseId', 'format', null],
    [{ materialId: 'invalid', excluded: true }, 'request.materialId', 'format', null],
    [{ title: ' ' }, 'request.title', 'empty', null],
    [{ title: 'я'.repeat(201) }, 'request.title', 'too-long', 200],
    [{ title: null }, 'request.title', 'unknown-value', null],
    [{ purpose: 'unknown' }, 'request.purpose', 'unknown-value', null],
    [{ excluded: null }, 'request.excluded', 'unknown-value', null],
    [{ packageTransfer: 'undecided' }, 'request.packageTransfer', 'unknown-value', null],
    [{ transcriptOf: null }, 'request.transcriptOf', 'unknown-value', null],
  ]
  for (const [invalid, path, reason, limit] of cases) {
    expect(await updateMaterial({ within }, Object.assign({}, base, invalid))).toStrictEqual({
      kind: 'invalid-input',
      issues: [{ path, reason, limit }],
    })
  }
  expect(within).not.toHaveBeenCalled()
})

test('competing updates merge after acknowledgement; equal values and false on a candidate do not write', async () => {
  await withMaterial(async ({ store, update, snapshot }) => {
    const rows = store.table('materials')
    const put = rows.put.bind(rows)
    const entered = Promise.withResolvers<undefined>()
    const release = Promise.withResolvers<undefined>()
    const writes = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
      entered.resolve(undefined)
      await release.promise
      return put(key, value)
    })
    const first = update({ title: 'First confirmed', purpose: 'fact-check' })
    await entered.promise
    const second = update({ title: 'Last confirmed', packageTransfer: 'allowed' })
    release.resolve(undefined)
    expect(await first).toMatchObject({
      kind: 'acknowledged',
      value: { title: 'First confirmed', purpose: 'fact-check' },
    })
    const last = await second
    expect(last).toMatchObject({
      kind: 'acknowledged',
      value: {
        title: 'Last confirmed',
        purpose: 'fact-check',
        packageTransfer: 'allowed',
        state: 'candidate',
      },
    })
    assert.equal(last.kind, 'acknowledged')
    expect(snapshot()).toStrictEqual({ kind: 'readable', items: [last.value] })
    expect(
      await update({ title: 'Last confirmed', packageTransfer: 'allowed', excluded: false }),
    ).toStrictEqual(last)
    expect(writes).toHaveBeenCalledTimes(2)
  })
})

test('a metadata write capability cannot dispatch after its callback returns or dispatch twice', async () => {
  await withMaterial(async ({ store, materialId, within }) => {
    const puts = vi.spyOn(store.table('materials'), 'put')
    let escaped: (() => Promise<boolean>) | undefined
    await within(courseId, materialId, ({ current, write }) => {
      escaped = () => write({ title: 'Too late' })
      return Promise.resolve({ kind: 'acknowledged', value: current })
    })
    assert.ok(escaped)
    expect(await escaped()).toBe(false)
    expect(puts).not.toHaveBeenCalled()

    await within(courseId, materialId, async ({ current, write }) => {
      expect(await write({ title: 'First write' })).toBe(true)
      expect(await write({ title: 'Second write' })).toBe(false)
      return { kind: 'acknowledged', value: current }
    })
    expect(puts).toHaveBeenCalledTimes(1)
  })
})

test('a dispatched metadata put retains the course queue after the callback returns', async () => {
  await withMaterial(async ({ store, materialId, within }) => {
    const rows = store.table('materials')
    const put = rows.put.bind(rows)
    const entered = Promise.withResolvers<undefined>()
    const release = Promise.withResolvers<undefined>()
    vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
      entered.resolve(undefined)
      await release.promise
      return put(key, value)
    })
    let pending: Promise<boolean> | undefined
    const first = within(courseId, materialId, ({ current, write }) => {
      pending = write({ title: 'First write' })
      return Promise.resolve({ kind: 'acknowledged', value: current })
    })
    await entered.promise
    const second = within(courseId, materialId, ({ current }) =>
      Promise.resolve({ kind: 'acknowledged', value: current }),
    )
    try {
      const observed = await Promise.race([
        first.then(() => 'released'),
        new Promise((resolve) => {
          setImmediate(() => {
            resolve('waiting')
          })
        }),
      ])
      expect(observed).toBe('waiting')
    } finally {
      release.resolve(undefined)
      await first
      await pending
      await second
    }
    expect(await second).toMatchObject({ kind: 'acknowledged', value: { title: 'First write' } })
  })
})

test('excluding the last draft candidate requires a replacement without altering its pinned source', async () => {
  await withMaterial(async ({ store, materialId, update, snapshot, readPinnedText }) => {
    const readDraft = () =>
      readAgentCourse(
        { courseId },
        { sessionId: 'draft-chat', chatModelProvider: null },
        {
          readSnapshot: () => ({
            kind: 'snapshot',
            course: draft,
            draftFacts: { hasGoalAndScope: true, hasExplanationLanguage: true },
            draftMaterials: snapshot(),
            draftDiagnostic: { kind: 'missing' },
            metrics: null,
            modules: [],
            selectedLessons: [],
            links: [],
            callingConversationMainElsewhere: false,
            unreadable: [],
          }),
          readConversations: () => Promise.resolve(new Map()),
        },
      )
    expect(await readDraft()).toMatchObject({
      kind: 'course',
      view: { missingForPlan: ['diagnostic'] },
    })
    const owner = `${courseId}/${stepId}`
    const stepKey = `${owner}/1/0`
    const prepared = {
      v: 1,
      owner,
      data: {
        courseId,
        stepId,
        kind: 'text',
        stepVersion: 1,
        presentationRevision: 0,
        blocks: [
          {
            blockId: 'body',
            kind: 'text',
            modelSupplement: false,
            text: { kind: 'inline', text: 'Previously prepared lesson.' },
            sources: [
              {
                materialId,
                materialVersion: 1,
                resultNumber: 1,
                fragmentKind: 'verbatim',
                locator: { kind: 'unknown', label: 'unknown', start: null, end: null },
              },
            ],
          },
        ],
        video: null,
        exercise: null,
        origin: { origin: 'created', source: null, changes: null, checkIsOwn: true, licence: null },
        checksum: `sha256:${'ab'.repeat(32)}`,
        createdAt: draft.createdAt,
      },
    }
    await store.table('step_contents').put(stepKey, prepared)
    const sourceHistory = () =>
      (['courses', 'material_versions', 'processing_results', 'course_files'] as const).map(
        (table) => [...store.table(table).entries()],
      )
    const history = sourceHistory()
    expect(await update({ excluded: true })).toMatchObject({
      kind: 'acknowledged',
      value: { state: 'excluded' },
    })
    expect(await readDraft()).toMatchObject({
      kind: 'course',
      view: { missingForPlan: ['materials', 'diagnostic'], changeNumber: 0 },
    })
    expect(await readPinnedText()).toMatchObject({
      kind: 'readable',
      value: [{ text: 'Synthetic retained text.' }],
    })
    expect(store.table('step_contents').get(stepKey)).toStrictEqual(prepared)
    expect(await update({ excluded: false })).toMatchObject({
      kind: 'acknowledged',
      value: { state: 'candidate' },
    })
    expect(await readDraft()).toMatchObject({
      kind: 'course',
      view: { missingForPlan: ['diagnostic'] },
    })
    expect(sourceHistory()).toStrictEqual(history)
    expect(store.table('step_contents').get(stepKey)).toStrictEqual(prepared)
  })
})

test('the plan in force refuses exclusion before writing any accompanying change', async () => {
  await withMaterial(async ({ store, materialId, update, snapshot }) => {
    const { plan, preferences } = planFixture('Acting plan', 'Text', 0)
    await store.table('plan_versions').put(`${courseId}/1`, {
      v: 1,
      owner: courseId,
      data: {
        ...plan,
        courseId,
        planVersion: 1,
        createdAt: draft.createdAt,
        materials: [{ materialId, materialVersion: 1 }],
      },
    })
    await store.table('courses').put(courseId, {
      v: 1,
      owner: courseId,
      data: {
        ...draft,
        state: 'active',
        currentPlanVersion: 1,
        preferences,
        rules: plan.rules,
        changeNumber: 1,
      },
    })
    const writes = vi.spyOn(store.table('materials'), 'put')
    expect(
      await update({ excluded: true, title: 'Do not save', packageTransfer: 'forbidden' }),
    ).toMatchObject({
      kind: 'precondition-failed',
      failedChecks: [{ code: 'material-in-plan', moduleIds: [], stepIds: [] }],
    })
    expect(snapshot()).toMatchObject({
      kind: 'readable',
      items: [{ state: 'approved', title: 'First title', packageTransfer: 'undecided' }],
    })
    expect(writes).not.toHaveBeenCalled()
    expect(await update({ excluded: false, purpose: 'fact-check' })).toMatchObject({
      kind: 'acknowledged',
      value: { state: 'approved', purpose: 'fact-check' },
    })
  })
})

test('a transcript request without the subtitle owner is refused with no partial metadata write', async () => {
  await withMaterial(async ({ store, update, snapshot }) => {
    const writes = vi.spyOn(store.table('materials'), 'put')
    expect(
      await update({ transcriptOf: 'c0d0e35d-6390-4617-9620-48b328448a38', title: 'Do not save' }),
    ).toStrictEqual({
      kind: 'invalid-input',
      issues: [{ path: 'request.transcriptOf', reason: 'unknown-value', limit: null }],
    })
    expect(snapshot()).toMatchObject({
      kind: 'readable',
      items: [{ transcriptOf: null, title: 'First title' }],
    })
    expect(writes).not.toHaveBeenCalled()
  })
})

test('recorded remains recorded on false, and returns as a candidate after exclusion', async () => {
  await withMaterial(async ({ store, update }) => {
    const writes = vi.spyOn(store.table('materials'), 'put')
    expect(await update({ excluded: false })).toMatchObject({
      kind: 'acknowledged',
      value: { state: 'recorded' },
    })
    expect(writes).not.toHaveBeenCalled()
    expect(await update({ excluded: true })).toMatchObject({
      kind: 'acknowledged',
      value: { state: 'excluded' },
    })
    expect(await update({ excluded: false })).toMatchObject({
      kind: 'acknowledged',
      value: { state: 'candidate', addedBy: 'agent', purpose: 'fact-check' },
    })
  }, 'agent')
})

test('a foreign material looks absent; damaged and newer rows cannot be replaced', async () => {
  await withMaterial(async ({ store, materialId, update, snapshot }) => {
    const foreign = 'c0d0e35d-6390-4617-9620-48b328448a38'
    expect(await update({ courseId: foreign, excluded: true })).toStrictEqual({
      kind: 'entity-not-found',
      entity: 'course',
      id: foreign,
    })
    await store
      .table('courses')
      .put(foreign, { v: 1, owner: foreign, data: { ...draft, courseId: foreign } })
    expect(await update({ courseId: foreign, excluded: true })).toStrictEqual({
      kind: 'entity-not-found',
      entity: 'material',
      id: materialId,
    })
    expect(snapshot()).toMatchObject({ kind: 'readable', items: [{ state: 'candidate' }] })
    const rows = store.table('materials')
    const key = `${courseId}/${materialId}`
    for (const version of [1, 999]) {
      const unreadable = { v: version, owner: courseId, data: null }
      await rows.put(key, unreadable)
      expect(await update({ title: 'Do not replace' })).toStrictEqual({
        kind: 'storage-unavailable',
        reason: 'read-failed',
      })
      expect(rows.get(key)).toStrictEqual(unreadable)
    }
  })
})

test('cancellation while queued never dispatches, and late cancellation cannot retract acknowledgement', async () => {
  await withMaterial(async ({ store, update, snapshot }) => {
    const rows = store.table('materials')
    const put = rows.put.bind(rows)
    const entered = Promise.withResolvers<undefined>()
    const release = Promise.withResolvers<undefined>()
    const writes = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
      await put(key, value)
      entered.resolve(undefined)
      await release.promise
    })
    const late = new AbortController()
    const issued = update({ title: 'Committed title' }, late.signal)
    await entered.promise
    const waiting = new AbortController()
    const skipped = update({ title: 'Cancelled title' }, waiting.signal)
    late.abort()
    waiting.abort()
    release.resolve(undefined)
    expect(await issued).toMatchObject({
      kind: 'acknowledged',
      value: { title: 'Committed title' },
    })
    expect(await skipped).toStrictEqual({ kind: 'ABORTED' })
    expect(snapshot()).toMatchObject({ kind: 'readable', items: [{ title: 'Committed title' }] })
    expect(writes).toHaveBeenCalledTimes(1)
  })
})

test('lost acknowledgement is unknown and blocks repeats in the original opening', async () => {
  await withMaterial(async ({ store, update }) => {
    const rows = store.table('materials')
    const put = rows.put.bind(rows)
    const writes = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
      await put(key, value)
      throw Object.assign(new Error('Synthetic loss of acknowledgement'), { code: 'unknown-state' })
    })
    expect(await update({ packageTransfer: 'forbidden' })).toStrictEqual({
      kind: 'TOOL_OUTCOME_UNKNOWN',
    })
    expect(await update({ packageTransfer: 'forbidden' })).toStrictEqual({
      kind: 'storage-unavailable',
      reason: 'read-failed',
    })
    expect(writes).toHaveBeenCalledTimes(1)
  })
})
