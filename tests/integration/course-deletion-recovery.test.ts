import assert from 'node:assert/strict'
import { link as hardLink, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { decideCourseDeletion } from '../../packages/learn/src/host/authoring/service/decide-course-deletion.ts'
import { finishCourseDeletion } from '../../packages/learn/src/host/authoring/service/finish-course-deletion.ts'
import { bindCourseDeletionCleanup } from '../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts'
import { bindCourseDeletionDecision } from '../../packages/learn/src/host/authoring/storage/course-deletion-decision.ts'
import { inspectPublicationInventory } from '../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import {
  bindCourseDeletionFileRemoval,
  bindCourseDeletionFiles,
} from '../../packages/learn/src/host/reading/storage/course-deletion-files.ts'
import {
  courseBytesFingerprint,
  leftoverCleanupPaths,
} from '../../packages/learn/src/host/reading/storage/owned-leftover-cleanup.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { openNativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import {
  captureDirectory,
  identityAt,
} from '../../packages/learn/src/host/storage/owned-directory-chain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { prepareStartupRecovery } from '../../packages/learn/src/host/storage/startup-recovery.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const otherId = '78933731-ade9-4414-95bf-d90a2766753b'
const fileId = '504fcbb5-f31d-4fed-9f7d-d981dd380bf0'
const stageId = 'e75d4afb-f127-4cd7-975a-b76cc5e50bc8'
const receiptId = 'cc51b42c-f58b-4dd1-8c83-1043272a7850'
const singleId = '87d9095a-d612-48d0-908a-bc914ae6c5e0'
const questionId = '347d9d19-1a73-4306-9fd8-3287bfd59319'
const at = '2026-01-02T03:04:05.000Z'
const stamp = { v: 1, owner: '', data: { generation: 7, pluginVersion: '1.0.0', updatedAt: at } }
const draft = (id: string) => ({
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
    changeNumber: 7,
    createdAt: at,
    creationKey: 'fixture-course',
    deletion: null,
  },
})
const file = {
  v: 1,
  owner: courseId,
  data: {
    courseId,
    fileId,
    role: 'step-text',
    audience: 'server',
    relativePath: `${fileId}.blob`,
    fileName: 'lesson.txt',
    mediaType: 'text/plain',
    byteSize: 3,
    checksum: 'sha256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    createdAt: at,
  },
}
const link = {
  v: 1,
  owner: courseId,
  data: { courseId, sessionId: 'a', linkedAt: at },
}
const describe = () => ({
  archiveSupported: true,
  conversations: [
    { sessionId: 'a', title: 'Synthetic chat', otherCourseTitles: [], canArchive: true },
  ],
  operations: [],
  sentExternally: false,
  charged: false,
})

type Store = Parameters<typeof bindCourseDeletionCleanup>[0]
type Capture = Parameters<typeof bindCourseDeletionCleanup>[2]
const active = () => new AbortController().signal

function decisionsFor(store: Store, capture: Capture) {
  const writer = createRecordWriter(
    store,
    createGenerationFence({ kind: 'current' }),
    (id) => inspectPublicationInventory(store).course(id).scope,
  )
  const decisions = bindCourseDeletionDecision(store, capture, new CourseWriteQueue(), writer)
  const decide = decideCourseDeletion(decisions, describe, () => at)
  const sessionId = 'current'
  const binding = { courseId, questionId, sessionId }
  return {
    decisions,
    decide: (approved = true) =>
      decide(courseId, {
        signal: active(),
        caller: () => ({ sessionId, callId: 'synthetic-call' }),
        prepare: () => ({
          kind: 'prepared',
          shown: 'Authored deletion confirmation',
          binding,
          ask: () =>
            Promise.resolve(
              approved
                ? { kind: 'approved', binding, archiveSessionIds: ['a'] }
                : { kind: 'declined', binding },
            ),
        }),
      }),
  }
}

async function seedPlacements(folder: string) {
  const blob = join(folder, `${fileId}.blob`)
  await writeFile(blob, 'abc')
  await hardLink(blob, join(folder, `${fileId}.tmp`))
  const staged = join(folder, `${stageId}.tmp`)
  await writeFile(staged, 'Synthetic staged copy')
  await hardLink(staged, join(folder, `${stageId}.blob`))
  const receipted = {
    ...file,
    data: { ...file.data, fileId: receiptId, relativePath: `${receiptId}.blob` },
  }
  const paths = leftoverCleanupPaths(captureDirectory(folder), { courseId, fileId: receiptId })
  await writeFile(paths.temporary, 'abc')
  await hardLink(paths.temporary, paths.final)
  const observed = identityAt(paths.temporary)
  assert(observed)
  assert(paths.receipt.write(receipted, courseBytesFingerprint(observed)))
  const single = {
    ...file,
    data: { ...file.data, fileId: singleId, relativePath: `${singleId}.blob` },
  }
  await writeFile(join(folder, single.data.relativePath), 'abc')
  return [receipted, single]
}

test('startup finishes a native acknowledged deletion and leaves original and foreign records intact', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-cleanup-'))
  onTestFinished(() => rm(root, { force: true, recursive: true }))
  const original = join(root, 'original.txt')
  const exported = join(root, 'export.zip')
  const courseFolder = join(root, 'course-files', courseId)
  const blob = join(courseFolder, `${fileId}.blob`)
  await mkdir(courseFolder, { recursive: true })
  const placements = await seedPlacements(courseFolder)
  await writeFile(original, 'original')
  await writeFile(exported, 'archive')
  const directory = captureDirectory(root)
  const capture = bindCourseDeletionFiles(directory)
  const database = join(root, 'fixture.sqlite')
  await withNativeStore(database, async (facility) => {
    const store = await openNativeDomain(facility, () => {})
    await store.table('store_state').put('profile', stamp)
    await store.table('courses').put(courseId, draft(courseId))
    await store.table('courses').put(otherId, draft(otherId))
    await store.table('course_files').put(`${courseId}/${fileId}`, file)
    for (const placement of placements)
      await store.table('course_files').put(`${courseId}/${placement.data.fileId}`, placement)
    await store.table('conversation_links').put(`${courseId}/YQA`, link)
    const { decisions, decide } = decisionsFor(store, capture)
    const result = await decide()
    expect(result).toMatchObject({ kind: 'decided' })
    expect(decisions.read(courseId)).toMatchObject({ kind: 'course-deleting' })
    await store.close()
  })
  await withNativeStore(database, async (facility) => {
    const store = await openNativeDomain(facility, () => {})
    const archiveConversation = vi.fn(() => Promise.resolve({ kind: 'archived' as const }))
    const clearLastSelectionIf = vi.fn(async () => {
      expect(store.table('courses').get(courseId)).toBeDefined()
      await expect(readFile(blob, 'utf8')).resolves.toBe('abc')
    })
    const repository = bindCourseDeletionCleanup(
      store,
      new CourseWriteQueue(),
      capture,
      bindCourseDeletionFileRemoval(directory),
    )
    const finish = finishCourseDeletion(repository, {
      stopCourseWork: async () => {},
      clearLastSelectionIf,
      archiveConversation,
    })
    await prepareStartupRecovery({ 1: finish.recover }, 'current', new AbortController().signal)
    expect(clearLastSelectionIf.mock.calls).toStrictEqual([[courseId, expect.any(AbortSignal)]])
    expect(archiveConversation).not.toHaveBeenCalled()
    expect(repository.read(courseId)).toStrictEqual({ kind: 'course-not-found', courseId })
    expect([...store.table('confirmations').entries()]).toStrictEqual([])
    expect([...store.table('course_files').entries()]).toStrictEqual([])
    expect([...store.table('conversation_links').entries()]).toStrictEqual([])
    expect(store.table('store_state').get('profile')).toStrictEqual(stamp)
    expect(store.table('courses').get(otherId)).toStrictEqual(draft(otherId))
    for (const [id, suffixes] of [
      [fileId, ['blob', 'tmp']],
      [stageId, ['blob', 'tmp']],
      [receiptId, ['blob', 'tmp', 'cleanup']],
      [singleId, ['blob']],
    ] as const) {
      for (const suffix of suffixes)
        await expect(readFile(join(courseFolder, `${id}.${suffix}`), 'utf8')).rejects.toMatchObject(
          { code: 'ENOENT' },
        )
    }
    await expect(readFile(original, 'utf8')).resolves.toBe('original')
    await expect(readFile(exported, 'utf8')).resolves.toBe('archive')
    await store.close()
  })
})

type TablePort = Store['table']
type Table = Parameters<TablePort>[0]
type Change = { action: 'put' | 'delete'; table: Table; key: string }
const fileKey = `${courseId}/${fileId}`
const linkKey = `${courseId}/YQA`
const approve = {
  confirmationId: questionId,
  callingSessionId: 'current',
  archiveSessionIds: ['a'],
}
const ready = () => Promise.resolve(undefined)

function controlledStore() {
  const rows = new Map<Table, Map<string, unknown>>()
  const affected: Change[] = []
  const intercept: {
    before: (change: Change) => void
    after: (change: Change) => void
    read: (table: Table, key: string) => void
  } = {
    before: () => {},
    after: () => {},
    read: () => {},
  }
  function table(name: Table): ReturnType<TablePort> {
    const entries = rows.get(name) ?? new Map<string, unknown>()
    rows.set(name, entries)
    function mutate(action: Change['action'], key: string, value?: unknown) {
      const change = { action, table: name, key }
      try {
        intercept.before(change)
        let removed = false
        if (action === 'put') entries.set(key, structuredClone(value))
        else removed = entries.delete(key)
        affected.push(change)
        intercept.after(change)
        return Promise.resolve(removed)
      } catch (error) {
        return Promise.reject(error instanceof Error ? error : new Error('Unknown fixture failure'))
      }
    }
    return {
      get(key) {
        intercept.read(name, key)
        return structuredClone(entries.get(key))
      },
      entries: () => entries.entries(),
      keys: () => entries.keys(),
      size: entries.size,
      put: (key, value) => mutate('put', key, value).then(() => undefined),
      delete: (key) => mutate('delete', key),
      deleteMany: () => Promise.reject(new Error('Unexpected bulk deletion')),
      update: () => Promise.reject(new Error('Unexpected generic update')),
    }
  }
  // Every native table in this domain has string keys and unknown raw values.
  return { store: { table: table as TablePort }, affected, intercept }
}

async function controlledFixture(damaged = false, capture: Capture = () => []) {
  const { store, affected, intercept } = controlledStore()
  await store.table('store_state').put('profile', stamp)
  await store
    .table('courses')
    .put(
      courseId,
      damaged ? { ...draft(courseId), data: { courseId, state: 'broken' } } : draft(courseId),
    )
  await store.table('course_files').put(fileKey, file)
  await store.table('conversation_links').put(linkKey, link)
  const effects = {
    stopCourseWork: vi.fn(ready),
    clearLastSelectionIf: vi.fn(ready),
    archiveConversation: vi.fn(() => Promise.resolve({ kind: 'archived' as const })),
  }
  const fileRemoval = vi.fn(() => true)
  const open = () => {
    const repository = bindCourseDeletionCleanup(
      store,
      new CourseWriteQueue(),
      capture,
      fileRemoval,
    )
    return { repository, finish: finishCourseDeletion(repository, effects) }
  }
  return {
    store,
    affected,
    intercept,
    effects,
    fileRemoval,
    open,
    decide: decisionsFor(store, capture).decide,
  }
}

test.for([
  'ordinary-answer',
  'refusal',
  'legacy',
  'course-replaced',
  'new-row',
  'changed-row',
  'foreign-owner',
  'new-generation',
  'unknown-generation',
] as const)('recovery does not grant effects for %s', async (scenario) => {
  const { store, affected, effects, fileRemoval, open, decide } = await controlledFixture()
  expect(await decide(scenario !== 'refusal')).toMatchObject({
    kind: scenario === 'refusal' ? 'declined' : 'decided',
  })
  const mutations = {
    'ordinary-answer': () => store.table('courses').put(courseId, draft(courseId)),
    refusal: ready,
    legacy: () =>
      store.table('courses').put(courseId, {
        ...draft(courseId),
        data: {
          ...draft(courseId).data,
          state: 'deleting',
          deletion: { confirmedAt: at, sessionIds: [], lastFailure: null },
        },
      }),
    'course-replaced': async () => {
      const courses = store.table('courses')
      const replacement = courses.get(courseId)
      if (
        !replacement ||
        typeof replacement !== 'object' ||
        !('data' in replacement) ||
        !replacement.data ||
        typeof replacement.data !== 'object'
      )
        throw new Error('Missing fixture authority')
      await courses.put(courseId, {
        ...replacement,
        data: { ...replacement.data, title: 'Unapproved title' },
      })
    },
    'new-row': () =>
      store
        .table('conversation_links')
        .put(`${courseId}/YgA`, { ...link, data: { ...link.data, sessionId: 'b' } }),
    'changed-row': () =>
      store
        .table('conversation_links')
        .put(linkKey, { ...link, data: { ...link.data, linkedAt: '2026-01-03T03:04:05.000Z' } }),
    'foreign-owner': () =>
      store.table('conversation_links').put(linkKey, { ...link, owner: otherId }),
    'new-generation': () =>
      store
        .table('store_state')
        .put('profile', { ...stamp, data: { ...stamp.data, generation: 8 } }),
    'unknown-generation': () => store.table('store_state').delete('profile'),
  }
  await mutations[scenario]()
  affected.length = 0
  await open().finish.recover(active())
  expect(effects.stopCourseWork).not.toHaveBeenCalled()
  expect(effects.archiveConversation).not.toHaveBeenCalled()
  expect(fileRemoval).not.toHaveBeenCalled()
  expect(affected).toStrictEqual([])
})

test('damaged authority survives interruptions before its final removal and never revives the course', async () => {
  const { store, affected, intercept, effects, open, decide } = await controlledFixture(true)
  expect(await decide()).toMatchObject({ kind: 'decided' })
  const stopped = new AbortController()
  intercept.after = (change) => {
    if (change.action === 'delete' && change.table === 'courses') stopped.abort()
  }
  await open().finish.recover(stopped.signal)
  const { repository, finish } = open()
  expect(repository.read(courseId)).toMatchObject({ kind: 'course-deleting' })
  expect(store.table('courses').get(courseId)).toBeUndefined()
  expect(store.table('confirmations').get(questionId)).toBeDefined()
  await finish.recover(active())
  expect(repository.read(courseId)).toMatchObject({ kind: 'course-not-found' })
  expect(
    affected.filter(({ action }) => action === 'delete').map(({ table }) => table),
  ).toStrictEqual(['conversation_links', 'course_files', 'courses', 'confirmations'])
  expect(effects.archiveConversation).not.toHaveBeenCalled()
})

test.for([false, true])(
  'unknown row write is not retried until reopening (actually removed: %s)',
  async (applied) => {
    const { store, affected, intercept, effects, open, decide } = await controlledFixture()
    expect(await decide()).toMatchObject({ kind: 'decided' })
    const failure = (change: Change) => {
      if (change.action === 'delete' && change.table === 'conversation_links')
        throw Object.assign(new Error('Unknown fixture outcome'), { code: 'unknown-state' })
    }
    if (applied) intercept.after = failure
    else intercept.before = failure
    affected.length = 0
    const current = open()
    await expect(current.finish.live(courseId, approve)).resolves.toStrictEqual({
      kind: 'pending',
      lastFailure: 'storage-outcome-unknown',
      failedSessions: [],
    })
    expect(current.repository.read(courseId)).toMatchObject({
      kind: 'course-deleting',
      lastFailure: 'storage-outcome-unknown',
    })
    await current.finish.recover(active())
    expect(affected.map(({ table }) => table)).toStrictEqual(
      applied ? ['confirmations', 'conversation_links'] : ['confirmations'],
    )
    expect(store.table('courses').get(courseId)).toBeDefined()
    intercept.after = intercept.before = () => {}
    const reopened = open()
    await reopened.finish.recover(active())
    expect(reopened.repository.read(courseId)).toMatchObject({ kind: 'course-not-found' })
    expect(effects.archiveConversation.mock.calls).toStrictEqual([['a', expect.any(AbortSignal)]])
  },
)

test.for([false, true])(
  'known failure persists in either deciding record (%s damaged)',
  async (damaged) => {
    const { effects, open, decide } = await controlledFixture(damaged)
    expect(await decide()).toMatchObject({ kind: 'decided' })
    effects.clearLastSelectionIf.mockRejectedValueOnce(new Error('Private fixture cause'))
    await open().finish.recover(active())
    const restarted = open()
    expect(restarted.repository.read(courseId)).toMatchObject({
      kind: 'course-deleting',
      lastFailure: 'selection-clear-failed',
    })
    expect(restarted.repository.readPending(courseId)).toMatchObject({
      lastFailure: 'selection-clear-failed',
    })
    await restarted.finish.recover(active())
    expect(restarted.repository.read(courseId)).toMatchObject({ kind: 'course-not-found' })
  },
)

test('a missing previously proved link is complete for cleanup but no longer eligible for archive', async () => {
  const { store, effects, open, decide } = await controlledFixture()
  expect(await decide()).toMatchObject({ kind: 'decided' })
  await store.table('conversation_links').delete(linkKey)
  const { finish, repository } = open()
  await expect(finish.live(courseId, approve)).resolves.toStrictEqual({
    kind: 'finished',
    failedSessions: [{ sessionId: 'a', title: 'Без названия', reason: 'archive-not-attempted' }],
  })
  expect(effects.archiveConversation).not.toHaveBeenCalled()
  expect(repository.read(courseId)).toMatchObject({ kind: 'course-not-found' })
})

test('unsafe new ownership and an ordinary answer without a deciding record grant no effects', async () => {
  const { store, open, effects, decide } = await controlledFixture()
  expect(await decide()).toMatchObject({ kind: 'decided' })
  const { finish, repository } = open()
  const foreign = { ...file, owner: 'unverified', data: { courseId } }
  await store.table('last_places').put(courseId, foreign)
  await expect(finish.live(courseId, approve)).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: 'scope-unverified',
  })
  expect(repository.read(courseId)).toMatchObject({
    kind: 'course-deleting',
    lastFailure: 'scope-unverified',
  })
  await store.table('courses').put(courseId, draft(courseId))
  await expect(finish.live(courseId, approve)).resolves.toMatchObject({ kind: 'not-pending' })
  expect(effects.stopCourseWork).not.toHaveBeenCalled()
})

test('an unreadable authority at admission neither archives nor deletes', async () => {
  const { intercept, open, effects, decide } = await controlledFixture()
  expect(await decide()).toMatchObject({ kind: 'decided' })
  const { finish, repository } = open()
  intercept.read = (table) => {
    if (table === 'courses') throw new Error('Uncertain fixture read')
  }
  await expect(finish.live(courseId, approve)).resolves.toMatchObject({
    kind: 'pending',
    lastFailure: 'scope-unverified',
  })
  expect(effects.archiveConversation).not.toHaveBeenCalled()
  intercept.read = () => {}
  expect(repository.read(courseId)).toMatchObject({ kind: 'course-deleting' })
})

test.for([
  'file-refused',
  'file-still-present',
  'authority-changed',
  'record-rejected',
  'diagnostic-rejected',
] as const)('retains the deciding record and reports a safe reason for %s', async (scenario) => {
  const observed = [{ fileId, name: `${fileId}.blob`, checksum: file.data.checksum }]
  const capture = () => (scenario === 'file-still-present' ? observed : [])
  const { effects, affected, store, intercept, fileRemoval, open, decide } =
    await controlledFixture(false, capture)
  expect(await decide()).toMatchObject({ kind: 'decided' })
  const { finish, repository } = open()
  if (scenario === 'file-refused') fileRemoval.mockReturnValueOnce(false)
  if (scenario === 'authority-changed') {
    effects.clearLastSelectionIf.mockImplementationOnce(() => {
      intercept.read = (table) => {
        if (table === 'courses') throw new Error('Could not reread authority')
      }
      return ready()
    })
  }
  if (scenario === 'record-rejected' || scenario === 'diagnostic-rejected') {
    intercept.before = (change) => {
      if (change.action === 'delete' || scenario === 'diagnostic-rejected')
        throw Object.assign(new Error('File path must not escape'), {
          code: 'ERR_SQLITE_ERROR',
          errcode: 13,
        })
    }
  }
  affected.length = 0
  await finish.recover(active())
  expect(affected.filter(({ action }) => action === 'delete')).toStrictEqual([])
  intercept.read = () => {}
  expect(store.table('courses').get(courseId)).toBeDefined()
  const lastFailure =
    scenario === 'record-rejected' || scenario === 'diagnostic-rejected'
      ? 'record-cleanup-failed'
      : 'scope-unverified'
  expect(repository.read(courseId)).toMatchObject({ kind: 'course-deleting', lastFailure })
  expect(effects.archiveConversation).not.toHaveBeenCalled()
})

test('interrupted row cleanup resumes keys already proved without replaying the archive', async () => {
  const { store, affected, intercept, open, decide } = await controlledFixture()
  expect(await decide()).toMatchObject({ kind: 'decided' })
  const stopped = new AbortController()
  intercept.after = (change) => {
    if (change.action === 'delete' && change.table === 'confirmations') stopped.abort()
  }
  await open().finish.recover(stopped.signal)
  expect(store.table('confirmations').get(questionId)).toBeUndefined()
  expect(store.table('conversation_links').get(linkKey)).toBeDefined()
  expect(store.table('courses').get(courseId)).toBeDefined()
  affected.length = 0
  const reopened = open()
  await reopened.finish.recover(active())
  expect(reopened.repository.read(courseId)).toMatchObject({ kind: 'course-not-found' })
  expect(
    affected.filter(({ action }) => action === 'delete').map(({ table }) => table),
  ).toStrictEqual(['conversation_links', 'course_files', 'courses'])
})

test('a lost generation after removing the unreadable course row cannot retire damaged authority', async () => {
  const { store, intercept, open, decide } = await controlledFixture(true)
  expect(await decide()).toMatchObject({ kind: 'decided' })
  intercept.after = (change) => {
    if (change.action === 'delete' && change.table === 'courses')
      void store.table('store_state').delete('profile')
  }
  await open().finish.recover(active())
  expect(store.table('courses').get(courseId)).toBeUndefined()
  expect(store.table('confirmations').get(questionId)).toBeDefined()
  expect(open().repository.read(courseId)).toMatchObject({ kind: 'content-unavailable' })
})

test('a later independent pending marker cannot inherit the prior in-memory failure reason', async () => {
  const { store, effects, intercept, open, decide } = await controlledFixture()
  expect(await decide()).toMatchObject({ kind: 'decided' })
  effects.clearLastSelectionIf.mockRejectedValueOnce(new Error('Private fixture cause'))
  intercept.before = () => {
    throw new Error('Failure reason only recorded in memory')
  }
  const { finish, repository } = open()
  await finish.recover(active())
  expect(repository.read(courseId)).toMatchObject({
    kind: 'course-deleting',
    lastFailure: 'selection-clear-failed',
  })
  intercept.before = () => {}
  const previous = draft(courseId)
  await store.table('courses').put(courseId, {
    ...previous,
    data: {
      ...previous.data,
      state: 'deleting',
      deletion: { confirmedAt: '2026-01-03T03:04:05.000Z', sessionIds: [], lastFailure: null },
    },
  })
  expect(repository.read(courseId)).toMatchObject({ kind: 'course-deleting', lastFailure: null })
})
