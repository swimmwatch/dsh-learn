import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test } from 'vitest'

import { readPlanVersion } from '../../packages/learn/src/host/authoring/index.ts'
import { createCourseDraft } from '../../packages/learn/src/host/authoring/service/create-course-draft.ts'
import { linkCourseConversation } from '../../packages/learn/src/host/authoring/service/link-course-conversation.ts'
import { bindCourseDeletionCleanup } from '../../packages/learn/src/host/authoring/storage/cleanup-course-deletion.ts'
import { bindCourseAgentRecords } from '../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import {
  bindCourseConversationLinks,
  bindCourseLinkFacts,
} from '../../packages/learn/src/host/authoring/storage/course-conversation-links.ts'
import { bindCourseDeletionStatus } from '../../packages/learn/src/host/authoring/storage/course-deletion-status.ts'
import { bindCourseDraftWrites } from '../../packages/learn/src/host/authoring/storage/course-draft-writes.ts'
import { bindDraftLearnerFacts } from '../../packages/learn/src/host/authoring/storage/draft-learner-facts.ts'
import { bindLearnerContext } from '../../packages/learn/src/host/authoring/storage/learner-context-record.ts'
import { inspectPublicationInventory } from '../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import {
  bindAgentCourseListSnapshot,
  bindCourseListSnapshot,
  bindCourseRecords,
  createLibraryService,
  listAgentCourses,
} from '../../packages/learn/src/host/library/index.ts'
import {
  bindAgentCourseSnapshot,
  readAgentCourse,
  readModuleComposition,
} from '../../packages/learn/src/host/reading/index.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { openNativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const report = () => {}
const at = '2026-01-02T03:04:05.000Z'
const turn = { sessionId: 'fixture-chat', openingMessageId: 'fixture-message' }
const request = { title: 'Geometry' }
const readers = { plan: readPlanVersion, composition: readModuleComposition }
const courseIds = [
  '93e371c6-5518-4d58-bf62-3b3667e2a41f',
  'ff8769f7-a26e-4d45-bb25-2b9a2c9f3984',
  '45a0347b-87a2-4feb-98a1-587ecf15a5aa',
  '65173b19-052a-4b6a-9c25-000000000001',
] as const

type Store = Parameters<typeof createRecordWriter>[0]
type Table = Parameters<Store['table']>[0]

/**
 * Separate row visibility from acknowledgement so a test can suspend or refuse a write after
 * exposing it, without simulating the native store's durability mechanism.
 * @returns The narrow store and a switch for the next write acknowledgement policy.
 */
function memoryStore() {
  const tables = new Map<Table, Map<string, unknown>>()
  let save = (_table: Table, _commit: () => void) => {
    _commit()
    return Promise.resolve()
  }
  function table(name: Table): ReturnType<Store['table']> {
    const rows = tables.get(name) ?? new Map<string, unknown>()
    tables.set(name, rows)
    const forbidden = () => Promise.reject(new Error('Unexpected non-publication mutation'))
    return {
      get: (key) => rows.get(key),
      entries: () => rows.entries(),
      keys: () => rows.keys(),
      size: rows.size,
      put: (key, value) =>
        save(name, () => {
          rows.set(key, value)
        }),
      delete: forbidden,
      deleteMany: forbidden,
      update: forbidden,
    }
  }
  // The domain's native tables all have string keys and unknown raw values.
  const store = { table: table as Store['table'] }
  return {
    store,
    intercept: (next: typeof save) => {
      save = next
    },
  }
}

/**
 * Bind real draft and link operations to the same queue and acknowledgement fence, so a race
 * assertion observes the shared owner rather than comparing independent mocks.
 * @param store Test store holding the authoritative rows.
 * @param nextId Fixed allocation when a case needs an exact course address.
 * @param options Optional deterministic clock and pending-deletion evidence.
 * @param options.now Timestamp returned before writes.
 * @param options.pending Supplies a pending deletion without performing cleanup.
 * @returns Draft operations and read paths sharing one opening.
 */
function bind(
  store: Store,
  nextId?: () => string,
  options?: {
    now?: () => string
    pending?: (id: string) => { lastFailure: string | null } | undefined
  },
) {
  const queue = new CourseWriteQueue()
  const fence = createGenerationFence({ kind: 'current' })
  const writer = createRecordWriter(
    store,
    fence,
    (id) => inspectPublicationInventory(store).course(id).scope,
  )
  const pending = options?.pending
  const admission = pending ? { readPending: pending, canChangeCourse: () => true } : undefined
  const deletions = bindCourseDeletionStatus(
    bindCourseDeletionCleanup(
      store,
      queue,
      () => [],
      () => true,
    ),
  )
  const links = bindCourseConversationLinks(store, writer, queue, admission)
  const drafts = bindCourseDraftWrites(store, writer, links, deletions)
  const listAgent = bindAgentCourseListSnapshot(store, report, {
    ...readers,
    agentRecords: bindCourseAgentRecords,
    pendingDeletionCourseIds: () => new Set(links.captureUnconfirmedCourseIds()),
  })
  const { readLinks, hasCourseLink } = bindCourseLinkFacts(store, report, deletions.readPending)
  const learner = bindLearnerContext(store, fence, report)
  const detail = bindAgentCourseSnapshot(store, {
    readLinks,
    readPendingDeletion: deletions.readPending,
    captureUnconfirmedCourseIds: links.captureUnconfirmedCourseIds,
    readDraftFacts: bindDraftLearnerFacts(store.table('learner_profiles'), learner.read),
  })
  return {
    create: createCourseDraft(drafts, options?.now, nextId),
    listAgent,
    links,
    detail,
    deletions,
    hasCourseLink: (id: string) => hasCourseLink(id, links.captureUnconfirmedCourseIds),
    queue,
  }
}

test('publishes one durable draft that the agent can find but the library does not list', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-drafts-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await openNativeDomain(facility, report)
    const { create, queue } = bind(store)
    const saved = await create(request, turn).finally(async () => {
      await queue.dispose()
      await store.close()
    })
    if (saved.kind !== 'confirmed') throw new Error('Expected acknowledged draft')
    expect(saved.needsOwnConversation).toBe(false)
    const reopened = await openNativeDomain(facility, report)
    const { create: repeat, listAgent, detail, queue: reopenedQueue } = bind(reopened)
    try {
      await expect(repeat(request, turn)).resolves.toEqual(saved)
      await expect(listAgentCourses(listAgent, {}, 'en')).resolves.toMatchObject({
        kind: 'page',
        page: {
          total: 1,
          items: [{ courseId: saved.courseId, title: 'Geometry', state: 'draft' }],
        },
      })
      const { learnerProfiles } = bindCourseAgentRecords(reopened, report)
      expect(learnerProfiles.read(saved.courseId)).toMatchObject({
        kind: 'readable',
        data: {
          goal: null,
          scope: null,
          motivation: null,
          subjectExperience: null,
          difficulties: null,
          time: null,
          excludedFacts: [],
          ownPreferences: {
            language: null,
            detail: null,
            readingLanguages: null,
            exampleContext: null,
            formatLimits: null,
          },
        },
      })
      const agent = await readAgentCourse(
        { courseId: saved.courseId },
        { sessionId: turn.sessionId, chatModelProvider: null },
        {
          readSnapshot: detail,
          readConversations: () => Promise.resolve(new Map()),
        },
      )
      expect(agent).toMatchObject({
        kind: 'course',
        view: {
          state: 'draft',
          changeNumber: 0,
          preferences: null,
          rules: null,
          conversations: [{ sessionId: 'fixture-chat', role: 'main' }],
        },
      })
      const library = createLibraryService(bindCourseListSnapshot(reopened, report, readers), () =>
        Promise.reject(new Error('Unexpected detail read')),
      )
      await expect(library.listCourses({})).resolves.toMatchObject({
        kind: 'page',
        page: { total: 0, items: [] },
      })
    } finally {
      await reopenedQueue.dispose()
      await reopened.close()
    }
  })
})

test('hides an unacknowledged deciding row and blocks retry until an authoritative reopen', async () => {
  const { store, intercept } = memoryStore()
  const [first, second, knownId] = courseIds
  const ids = [knownId, first].values()
  const knownTurn = { ...turn, sessionId: 'known-chat' }
  const before = bind(store, () => ids.next().value ?? first)
  await before.create(request, knownTurn)
  const written = Promise.withResolvers<undefined>()
  const acknowledgement = Promise.withResolvers<undefined>()
  intercept((table, commit) => {
    commit()
    if (table !== 'courses') return Promise.resolve()
    written.resolve(undefined)
    return acknowledgement.promise
  })
  const outcome = before.create(request, turn).catch((error: unknown) => error)
  await written.promise
  try {
    await expect(listAgentCourses(before.listAgent, {}, 'en')).resolves.toMatchObject({
      page: { total: 1, items: [{ courseId: knownId }] },
    })
    expect(before.detail({ courseId: first }, turn.sessionId)).toEqual({
      kind: 'storage-unavailable',
      reason: 'read-failed',
    })
    expect(before.detail({ courseId: knownId }, knownTurn.sessionId)).toMatchObject({
      kind: 'snapshot',
      course: { courseId: knownId },
    })
    expect(before.hasCourseLink(turn.sessionId)).toBe(false)
    expect(before.hasCourseLink(knownTurn.sessionId)).toBe(true)
  } finally {
    acknowledgement.reject({ code: 'unknown-state' })
    await expect(outcome).resolves.toMatchObject({ outcome: { kind: 'TOOL_OUTCOME_UNKNOWN' } })
  }
  await expect(listAgentCourses(before.listAgent, {}, 'en')).resolves.toEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
  expect(before.detail({ courseId: knownId }, knownTurn.sessionId)).toEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
  expect(() => before.hasCourseLink(turn.sessionId)).toThrow()
  await expect(before.create(request, turn)).rejects.toMatchObject({
    outcome: { kind: 'TOOL_OUTCOME_UNKNOWN' },
  })
  await before.queue.dispose()
  intercept(() => Promise.reject(new Error('Repeat must not write')))
  // A new native opening may observe the same durable rows, but not the old ACK state.
  const reopened = bind({ ...store }, () => second)
  expect(reopened.hasCourseLink(turn.sessionId)).toBe(true)
  await expect(reopened.create(request, turn)).resolves.toEqual({
    kind: 'confirmed',
    courseId: first,
    needsOwnConversation: false,
  })
  await reopened.queue.dispose()
})

const publicationTables = ['learner_profiles', 'conversation_links', 'courses'] as const
const [first, second, third, fourth] = courseIds

for (const [index, lastWrite] of [undefined, ...publicationTables].entries()) {
  test(`cancellation ${lastWrite ? `after ${lastWrite}` : 'before the first write'} preserves the deciding outcome`, async () => {
    const { store, intercept } = memoryStore()
    const cancellation = new AbortController()
    const writes: Table[] = []
    const { create, queue } = bind(store, () => first, {
      now: () => {
        if (!lastWrite) cancellation.abort()
        return at
      },
    })
    intercept((table, commit) => {
      writes.push(table)
      commit()
      if (table === lastWrite) cancellation.abort()
      return Promise.resolve()
    })
    const expected =
      lastWrite === 'courses'
        ? { kind: 'confirmed', courseId: first, needsOwnConversation: false }
        : { kind: 'ABORTED' }
    await expect(create(request, turn, cancellation.signal)).resolves.toEqual(expected)
    expect(writes).toEqual(publicationTables.slice(0, index))
    await queue.dispose()
  })
}

for (const [index, failedTable] of publicationTables.entries()) {
  test(`preserves only the prerequisites written before ${failedTable} failed`, async () => {
    const { store, intercept } = memoryStore()
    const before = bind(store, () => first)
    const attempted: Table[] = []
    intercept((table, commit) => {
      attempted.push(table)
      if (table === failedTable)
        return Promise.reject(
          Object.assign(new Error('Fixture disk full'), { code: 'ERR_SQLITE_ERROR', errcode: 13 }),
        )
      commit()
      return Promise.resolve()
    })
    await expect(before.create(request, turn)).rejects.toMatchObject({
      outcome: { kind: 'write-failed', reason: 'disk-full' },
    })
    expect(attempted).toEqual(publicationTables.slice(0, index + 1))
    await expect(listAgentCourses(before.listAgent, {}, 'en')).resolves.toMatchObject({
      page: { total: 0 },
    })
    await before.queue.dispose()

    intercept((_table, commit) => {
      commit()
      return Promise.resolve()
    })
    const reopened = bind(store, () => second)
    const records = bindCourseAgentRecords(store, report)
    const priorProfiles = [...records.learnerProfiles.entries()]
    const priorLinks = [...records.conversationLinks.entries()]
    expect(priorProfiles).toHaveLength(Number(index > 0))
    expect(priorLinks).toHaveLength(Number(index > 1))
    if (index > 0) {
      const collision = bind(store, () => first)
      await expect(collision.create(request, turn)).rejects.toMatchObject({
        outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
      })
      await collision.queue.dispose()
    }
    await expect(reopened.create(request, turn)).resolves.toEqual({
      kind: 'confirmed',
      courseId: second,
      needsOwnConversation: false,
    })
    expect([...records.learnerProfiles.entries()]).toEqual(expect.arrayContaining(priorProfiles))
    expect([...records.conversationLinks.entries()]).toEqual(expect.arrayContaining(priorLinks))
    await reopened.queue.dispose()
  })
}

test('serializes competing creations and explicit main links in the same profile', async () => {
  const { store } = memoryStore()
  const ids = courseIds.values()
  const { create, links, queue, listAgent } = bind(store, () => ids.next().value ?? third)
  const outcomes = await Promise.all([
    create(request, turn),
    create(request, turn),
    create(request, { ...turn, openingMessageId: 'independent-message' }),
  ])
  expect(outcomes).toEqual([
    { kind: 'confirmed', courseId: first, needsOwnConversation: false },
    { kind: 'confirmed', courseId: first, needsOwnConversation: false },
    { kind: 'confirmed', courseId: third, needsOwnConversation: true },
  ])
  const otherTurn = { ...turn, sessionId: 'next-chat' }
  const link = linkCourseConversation(
    links,
    () => Promise.resolve(new Map([['next-chat', { title: null, available: true }]])),
    () => at,
  )
  const competition = await Promise.all([
    link({ courseId: third, role: 'main' }, otherTurn.sessionId),
    create(request, otherTurn),
  ])
  expect(competition).toMatchObject([
    { kind: 'linked', conversation: { role: 'main', sessionId: 'next-chat' } },
    { kind: 'confirmed', courseId: fourth, needsOwnConversation: true },
  ])
  await expect(create(request, otherTurn)).resolves.toEqual({
    kind: 'confirmed',
    courseId: fourth,
    needsOwnConversation: true,
  })
  await expect(listAgentCourses(listAgent, {}, 'en')).resolves.toMatchObject({ page: { total: 3 } })
  await queue.dispose()
})

test('rejects invalid input and does not infer a key from missing or unreadable authority', async () => {
  const { store, intercept } = memoryStore()
  const { create, queue } = bind(store, () => first, { now: () => 'not-a-timestamp' })
  await expect(create(request, turn)).rejects.toThrow('Invalid draft publication intent')
  expect([...store.table('learner_profiles').entries()]).toHaveLength(0)
  await store.table('courses').put(second, { v: 99, owner: second, data: {} })
  intercept(() => Promise.reject(new Error('Refused requests must not write')))
  await expect(create({ title: '  ' }, turn)).resolves.toEqual({
    kind: 'invalid-input',
    issues: [{ path: 'title', reason: 'required', limit: null }],
  })
  await expect(create({ title: 'a'.repeat(201) }, turn)).resolves.toEqual({
    kind: 'invalid-input',
    issues: [{ path: 'title', reason: 'too-long', limit: 200 }],
  })
  await expect(create(request, undefined)).resolves.toEqual({
    kind: 'storage-unavailable',
    reason: 'read-failed',
  })
  await expect(create(request, turn, AbortSignal.abort())).resolves.toEqual({ kind: 'ABORTED' })
  await expect(create(request, turn)).rejects.toMatchObject({
    outcome: { kind: 'content-unavailable', reason: 'record-newer' },
  })
  await queue.dispose()
})

test('does not republish a deleting identity or reserve its former main role', async () => {
  const { store } = memoryStore()
  let deletionPending = false
  const before = bind(store, () => first, {
    pending: (id) =>
      id === first && deletionPending ? { lastFailure: 'cleanup-delayed' } : undefined,
  })
  await before.create(request, turn)
  deletionPending = true
  await expect(before.create(request, turn)).resolves.toEqual({
    kind: 'course-deleting',
    courseId: first,
    lastFailure: 'cleanup-delayed',
  })
  await before.queue.dispose()
  const row = bindCourseRecords(store, report).read(first)
  if (row.kind !== 'readable') throw new Error('Expected initial draft')
  const deleting = {
    state: 'deleting',
    deletion: { confirmedAt: at, sessionIds: [], lastFailure: null },
  }
  await store
    .table('courses')
    .put(first, { v: 1, owner: first, data: { ...row.data, ...deleting } })
  const current = bind(store, () => second)
  await expect(current.create(request, turn)).resolves.toEqual({
    kind: 'course-deleting',
    courseId: first,
    lastFailure: null,
  })
  const independent = { ...turn, openingMessageId: 'independent-message' }
  await expect(current.create(request, independent)).resolves.toEqual({
    kind: 'confirmed',
    courseId: second,
    needsOwnConversation: false,
  })
  await store
    .table('courses')
    .put(third, { v: 1, owner: third, data: { ...row.data, courseId: third } })
  await expect(current.create(request, turn)).rejects.toMatchObject({
    outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
  })
  await current.queue.dispose()
})

const recoveredConfirmations = [
  'valid',
  'conflicting',
  'malformed',
  'damaged discriminator',
  'foreign-owner',
  'newer',
  'ordinary',
  'malformed ordinary',
  'readable owning course',
] as const

/**
 * Vary the persisted answer independently of the course row so tests can distinguish missing
 * authority from unreadable evidence of a prior decision.
 * @param confirmationId Native slot used when seeding the fixture.
 * @param scenario The exact form of evidence left by the simulated earlier operation.
 * @returns The raw confirmation envelope, including intentionally unreadable cases.
 */
function recoveredAnswer(
  confirmationId: string,
  scenario: (typeof recoveredConfirmations)[number],
) {
  const ordinary = scenario === 'ordinary' || scenario === 'malformed ordinary'
  const malformed = scenario === 'malformed' || scenario === 'malformed ordinary'
  const discriminator =
    scenario === 'damaged discriminator' || scenario === 'readable owning course'
      ? null
      : 'delete-damaged-course'
  return {
    v: scenario === 'newer' ? 2 : 1,
    owner: scenario === 'foreign-owner' ? fourth : first,
    data: {
      courseId: first,
      confirmationId,
      subject: ordinary
        ? { kind: 'delete-course', changeNumber: 0, sessionIds: [] }
        : {
            kind: discriminator,
            basis: {
              courseId: first,
              generation: 20,
              authorityChecksum: `sha256:${'b'.repeat(64)}`,
              inventory: { rows: [], files: [] },
            },
            sessionIds: [],
          },
      shown: malformed ? '' : 'Fixture damaged deletion',
      answers: [{ kind: 'decision', part: 'main', approved: true }],
      sessionId: 'current',
      callId: 'fixture-call',
      answeredAt: at,
    },
  }
}

test.for(recoveredConfirmations)(
  'distinguishes a %s recovered confirmation during a missing creation lookup',
  async (scenario) => {
    const { store, intercept } = memoryStore()
    const initial = bind(store, () => second)
    const independent = { ...turn, openingMessageId: 'independent-message' }
    const retained = await initial.create(request, independent)
    await initial.queue.dispose()
    const ownerIsReadable = scenario === 'readable owning course'
    if (ownerIsReadable) {
      const owner = bind(store, () => first)
      await owner.create({ title: 'Different course' }, { ...turn, sessionId: 'different-chat' })
      await owner.queue.dispose()
    }
    const confirmationId = '347d9d19-1a73-4306-9fd8-3287bfd59319'
    const answer = recoveredAnswer(confirmationId, scenario)
    await store.table('store_state').put('profile', {
      v: 1,
      owner: '',
      data: { generation: 20, pluginVersion: '1.0.0', updatedAt: at },
    })
    await store.table('confirmations').put(confirmationId, answer)
    if (scenario === 'conflicting') {
      const conflictingId = fourth
      await store.table('confirmations').put(conflictingId, {
        ...answer,
        data: { ...answer.data, confirmationId: conflictingId },
      })
    }
    const reopened = bind(store, () => third)
    expect(reopened.deletions.capturePendingIds()).toStrictEqual(
      new Set(scenario === 'valid' ? [first] : []),
    )
    const writes: Table[] = []
    intercept((table, commit) => {
      writes.push(table)
      commit()
      return Promise.resolve()
    })

    await expect(reopened.create(request, independent)).resolves.toStrictEqual(retained)
    if (scenario === 'ordinary' || ownerIsReadable) {
      await expect(reopened.create(request, turn)).resolves.toStrictEqual({
        kind: 'confirmed',
        courseId: third,
        needsOwnConversation: true,
      })
      expect(writes).toStrictEqual(publicationTables)
    } else {
      await expect(reopened.create(request, turn)).rejects.toMatchObject({
        outcome: { kind: 'storage-unavailable', reason: 'read-failed' },
      })
      expect(writes).toStrictEqual([])
      expect(store.table('courses').get(third)).toBeUndefined()
    }
    expect(store.table('confirmations').get(confirmationId)).toStrictEqual(answer)
    await reopened.queue.dispose()
  },
)

test('an unknown explicit main acknowledgement cannot be followed by a draft using that reservation', async () => {
  const { store, intercept } = memoryStore()
  const initial = bind(store, () => first)
  await initial.create(request, turn)
  const otherTurn = { ...turn, sessionId: 'other-chat' }
  const link = linkCourseConversation(
    initial.links,
    () => Promise.resolve(new Map([['other-chat', { title: null, available: true }]])),
    () => at,
  )
  intercept((table, commit) => {
    commit()
    return table === 'courses'
      ? Promise.reject(
          Object.assign(new Error('Fixture acknowledgement lost'), { code: 'unknown-state' }),
        )
      : Promise.resolve()
  })
  await expect(link({ courseId: first, role: 'main' }, otherTurn.sessionId)).rejects.toMatchObject({
    outcome: { kind: 'TOOL_OUTCOME_UNKNOWN' },
  })
  await expect(initial.create(request, otherTurn)).rejects.toMatchObject({
    outcome: { kind: 'TOOL_OUTCOME_UNKNOWN' },
  })
  await initial.queue.dispose()
})
