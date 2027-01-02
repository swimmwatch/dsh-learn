import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import { decideCourseDeletion } from '../../packages/learn/src/host/authoring/service/decide-course-deletion.ts'
import { previewCourseDeletion } from '../../packages/learn/src/host/authoring/service/preview-course-deletion.ts'
import { confirmationContract } from '../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import { bindCourseDeletionDecision } from '../../packages/learn/src/host/authoring/storage/course-deletion-decision.ts'
import { inspectPublicationInventory } from '../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import { CourseWriteQueue } from '../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { openNativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { classifyRecord } from '../../packages/learn/src/host/storage/record-envelope.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { readStoreGeneration } from '../../packages/learn/src/host/storage/store-state.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const questionId = '347d9d19-1a73-4306-9fd8-3287bfd59319'
const sessionId = 'synthetic-current'
const callId = 'fixture-native-call'
const at = '2026-01-02T03:04:05.000Z'
const stamp = { v: 1, owner: '', data: { generation: 21, pluginVersion: '1.0.0', updatedAt: at } }
const course = {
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
    changeNumber: 7,
    createdAt: at,
    creationKey: 'fixture-course',
    deletion: null,
  },
}
const damage = { ...course, data: { courseId, state: 'broken' } }
const noFiles = () => []
type Store = Awaited<ReturnType<typeof openNativeDomain>>
function writerFor(store: Pick<Store, 'table'>) {
  const fence = createGenerationFence(
    readStoreGeneration(store.table('store_state').get('profile')),
  )
  return createRecordWriter(
    store,
    fence,
    (id) => inspectPublicationInventory(store).course(id).scope,
  )
}
const nextQuestion = '04043d46-be40-4f2e-adf7-b045a84683ab'
const archiveSession = 'a'
const describe = () => ({
  archiveSupported: false,
  conversations: [],
  operations: [],
  sentExternally: false,
  charged: false,
})

function invocation(signal = new AbortController().signal) {
  const binding = { courseId, sessionId, questionId }
  return {
    signal,
    caller: () => ({ sessionId, callId }),
    prepare: () => ({
      kind: 'prepared' as const,
      binding,
      shown: 'Authored synthetic deletion disclosure',
      ask: () => Promise.resolve({ kind: 'approved' as const, binding, archiveSessionIds: [] }),
    }),
  }
}

async function withDecisionStore(
  onTestFinished: (cleanup: () => Promise<void>) => void,
  exercise: (store: Store, reopen: () => Promise<Store>) => Promise<void>,
) {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-decision-'))
  onTestFinished(() => rm(root, { force: true, recursive: true }))
  await withStampedDecisionStore(join(root, 'fixture.sqlite'), exercise)
}

async function withStampedDecisionStore(
  path: string,
  exercise: (store: Store, reopen: () => Promise<Store>) => Promise<void>,
) {
  await withNativeStore(path, async (facility) => {
    const reopen = () => openNativeDomain(facility, () => {})
    const store = await reopen()
    await store.table('store_state').put('profile', stamp)
    await exercise(store, reopen)
  })
}

const bind = (store: Store) =>
  bindCourseDeletionDecision(store, noFiles, new CourseWriteQueue(), writerFor(store))

test('priority is given to the acknowledged deletion while a second chat is still answering', async ({
  onTestFinished,
}) => {
  await withDecisionStore(onTestFinished, async (store) => {
    await store.table('courses').put(courseId, course)
    const decisions = bind(store)
    const decide = decideCourseDeletion(decisions, describe, () => at)
    const arrived = Promise.withResolvers<undefined>()
    const answer = Promise.withResolvers<undefined>()
    const first = invocation()
    const otherSession = 'synthetic-second'
    const binding = { courseId, sessionId: otherSession, questionId: nextQuestion }
    const second = decide(courseId, {
      ...first,
      caller: () => ({ sessionId: otherSession, callId: 'other-call' }),
      prepare: () => ({
        ...first.prepare(),
        binding,
        async ask() {
          arrived.resolve(undefined)
          await answer.promise
          return { kind: 'approved', binding, archiveSessionIds: [] }
        },
      }),
    })
    await arrived.promise
    expect(await decide(courseId, first)).toMatchObject({ kind: 'decided' })
    answer.resolve(undefined)
    expect(await second).toStrictEqual({ kind: 'course-deleting', courseId, lastFailure: null })
    expect([...store.table('confirmations').entries()]).toHaveLength(1)
  })
})

test('an acknowledged refusal never publishes a decision or reapplies the same tool call', async ({
  onTestFinished,
}) => {
  await withDecisionStore(onTestFinished, async (store) => {
    await store.table('courses').put(courseId, course)
    const decisions = bind(store)
    const decide = decideCourseDeletion(decisions, describe, () => at)
    const calling = invocation()
    const prepared = calling.prepare()
    const refuse = () => ({
      ...prepared,
      ask: () => Promise.resolve({ kind: 'declined' as const, binding: prepared.binding }),
    })
    expect(await decide(courseId, { ...calling, prepare: refuse })).toStrictEqual({
      kind: 'declined',
      confirmationId: questionId,
    })
    const binding = { ...prepared.binding, questionId: nextQuestion }
    const prepare = () => ({
      ...prepared,
      binding,
      ask: () => Promise.resolve({ kind: 'approved' as const, binding, archiveSessionIds: [] }),
    })
    expect(await decide(courseId, { ...calling, prepare })).toStrictEqual({
      kind: 'already-applied',
    })
    expect(decisions.readPending(courseId)).toBeUndefined()
    expect(store.table('courses').get(courseId)).toStrictEqual(course)
    expect([...store.table('confirmations').entries()]).toHaveLength(1)
  })
})

/**
 * For stale, cancelled or malformed intents rejected before recording an answer, check separately
 * that the writer was never entered, no table mutation was attempted and no confirmation was recorded.
 * @returns The real decision binding over storage that rejects every attempted mutation.
 */
function controlledDecisionStore() {
  type TablePort = Store['table']
  type TableName = Parameters<TablePort>[0]
  const courses = new Map<string, unknown>()
  const rows = new Map<TableName, Map<string, unknown>>([
    ['courses', courses],
    ['store_state', new Map([['profile', stamp]])],
  ])
  const mutation = vi.fn(() => Promise.reject(new Error('Unexpected deciding mutation')))
  function table(name: TableName): ReturnType<TablePort> {
    const entries = rows.get(name) ?? new Map<string, unknown>()
    return {
      get: (key) => structuredClone(entries.get(key)),
      entries: () => entries.entries(),
      keys: () => entries.keys(),
      size: entries.size,
      put: mutation,
      delete: mutation,
      deleteMany: mutation,
      update: mutation,
    }
  }
  // Every table in this domain has string keys and unknown raw values.
  const store = { table: table as TablePort }
  const writer = writerFor(store)
  const write = vi.spyOn(writer, 'write')
  const decisions = bindCourseDeletionDecision(store, noFiles, new CourseWriteQueue(), writer)
  return {
    decisions,
    seed: (raw: unknown) => {
      courses.set(courseId, raw)
      mutation.mockClear()
      write.mockClear()
    },
    expectNoMutation: () => {
      expect(mutation).not.toHaveBeenCalled()
      expect(write).not.toHaveBeenCalled()
      expect([...store.table('confirmations').entries()]).toStrictEqual([])
    },
  }
}

test('the storage boundary refuses stale, cancelled or malformed deciding intents', async () => {
  const { decisions, seed, expectNoMutation } = controlledDecisionStore()
  seed(course)
  const source = { read: decisions.read, describe }
  const preview = await previewCourseDeletion(source, courseId, sessionId)
  if (preview.kind !== 'preview') throw new Error('Expected a synthetic preview')
  const intent = {
    preview,
    questionId,
    shown: preview.shown,
    callId,
    answeredAt: at,
    approved: true,
    archiveSessionIds: [],
  }
  const signal = new AbortController().signal
  const guard = vi.fn(() => Promise.resolve(undefined))
  seed({ ...course, data: { ...course.data, changeNumber: 8 } })
  expect(await decisions.writeDecision(intent, signal, guard)).toStrictEqual({
    kind: 'course-changed',
  })
  expectNoMutation()
  seed({ ...course, data: { ...course.data, title: 'Changed' } })
  expect(await decisions.writeDecision(intent, signal, guard)).toStrictEqual({
    kind: 'consequences-changed',
  })
  expectNoMutation()
  seed({ ...course, v: 42 })
  expect(await decisions.writeDecision(intent, signal, guard)).toStrictEqual({
    kind: 'content-unavailable',
    entity: 'course',
    id: courseId,
    reason: 'record-newer',
  })
  expectNoMutation()
  seed(course)
  const stopped = new AbortController()
  stopped.abort()
  expect(await decisions.writeDecision(intent, stopped.signal, guard)).toStrictEqual({
    kind: 'ABORTED',
  })
  expectNoMutation()
  seed(damage)
  const damaged = await previewCourseDeletion(source, courseId, sessionId)
  if (damaged.kind !== 'preview') throw new Error('Expected a synthetic damaged preview')
  expect(
    await decisions.writeDecision(
      { ...intent, preview: damaged, questionId: 'bad-id' },
      signal,
      guard,
    ),
  ).toStrictEqual({ kind: 'consequences-changed' })
  expectNoMutation()
  expect(guard).not.toHaveBeenCalled()
})

test.for([[], [archiveSession]])(
  'only the separate acknowledged damaged record is pending without rewriting the damaged course (archive: %j)',
  async (selected, { onTestFinished }) => {
    await withDecisionStore(onTestFinished, async (store, reopen) => {
      await store.table('courses').put(courseId, damage)
      await store.table('conversation_links').put(`${courseId}/YQA`, {
        v: 1,
        owner: courseId,
        data: { courseId, sessionId: archiveSession, linkedAt: at },
      })
      const decisions = bind(store)
      const archiveFacts = () => ({
        ...describe(),
        archiveSupported: true,
        conversations: [
          {
            sessionId: archiveSession,
            title: 'Geometry notes',
            otherCourseTitles: [],
            canArchive: true,
          },
        ],
      })
      const decide = decideCourseDeletion(decisions, archiveFacts, () => at)
      const calling = invocation()
      const prepared = calling.prepare()
      const refusal = {
        ...calling,
        prepare: () => ({
          ...prepared,
          ask: () => Promise.resolve({ kind: 'declined' as const, binding: prepared.binding }),
        }),
      }
      expect(await decide(courseId, refusal)).toStrictEqual({
        kind: 'declined',
        confirmationId: null,
      })
      expect([...store.table('confirmations').entries()]).toStrictEqual([])
      const selectArchive = {
        ...calling,
        prepare: () => ({
          ...prepared,
          ask: () =>
            Promise.resolve({
              kind: 'approved' as const,
              binding: prepared.binding,
              archiveSessionIds: selected,
            }),
        }),
      }
      expect(await decide(courseId, selectArchive)).toMatchObject({
        kind: 'decided',
        archiveSessionIds: selected,
      })
      expect(store.table('courses').get(courseId)).toStrictEqual(damage)
      expect(store.table('confirmations').get(questionId)).toMatchObject({
        data: { subject: { kind: 'delete-damaged-course', basis: { courseId, generation: 21 } } },
      })
      await store.close()
      const reopened = await reopen()
      const pending = bind(reopened)
      expect(pending.readPending(courseId)).toMatchObject({
        basis: 'damaged',
        confirmationId: questionId,
        lastFailure: null,
        archiveSessionIds: selected,
      })
      expect(pending.pendingCourseIds()).toStrictEqual(new Set([courseId]))
      vi.spyOn(reopened.table('store_state'), 'get').mockImplementationOnce(() => {
        throw new Error('Uncertain fixture read')
      })
      expect(() => pending.readPending(courseId)).toThrow('Хранилище недоступно.')
      // Losing the exact damaged authority or compatibility invalidates the previously proved marker.
      await reopened
        .table('courses')
        .put(courseId, { ...damage, data: { ...damage.data, state: 'changed-damage' } })
      expect(pending.readPending(courseId)).toBeUndefined()
      expect(pending.pendingCourseIds()).toStrictEqual(new Set())
      await reopened.close()
    })
  },
)

test.for([
  ['confirmations', 'unknown-state', 'storage-unavailable', 'read-failed', false],
  ['courses', 'ERR_SQLITE_ERROR', 'write-failed', 'backend-error', false],
  ['courses', 'unknown-state', 'storage-unavailable', 'read-failed', false],
  ['confirmations', 'unknown-state', 'storage-unavailable', 'read-failed', true],
] as const)(
  'does not retry or publish from a failed acknowledgement: %s %s %s %s damaged=%s',
  async ([table, code, kind, reason, damaged]) => {
    // These acknowledgements are injected and reread in the same store, never after reopening.
    await withStampedDecisionStore(':memory:', async (store) => {
      const original = damaged ? damage : course
      await store.table('courses').put(courseId, original)
      const put = vi.spyOn(store.table(table), 'put').mockRejectedValueOnce({ code })
      const decisions = bind(store)
      const decide = decideCourseDeletion(decisions, describe, () => at)
      await expect(decide(courseId, invocation())).rejects.toMatchObject({
        outcome: { kind, reason },
      })
      expect(put).toHaveBeenCalledOnce()
      expect(store.table('courses').get(courseId)).toStrictEqual(original)
      expect(decisions.readPending(courseId)).toBeUndefined()
      expect(decisions.pendingCourseIds()).toStrictEqual(new Set())
      if (table === 'courses') {
        expect(store.table('confirmations').get(questionId)).toMatchObject({
          data: { subject: { kind: 'delete-course' } },
        })
        const retry = code === 'unknown-state' ? { kind, reason } : { kind: 'already-applied' }
        expect(await decide(courseId, invocation())).toStrictEqual(retry)
        expect(put).toHaveBeenCalledOnce()
      }
    })
  },
)

test.for(['shared', 'unavailable', 'caller'] as const)(
  'does not decide when %s changes while the ordinary confirmation awaits acknowledgement',
  async (change, { onTestFinished }) => {
    await withDecisionStore(onTestFinished, async (store) => {
      await store.table('courses').put(courseId, course)
      await store.table('conversation_links').put(`${courseId}/YQA`, {
        v: 1,
        owner: courseId,
        data: { courseId, sessionId: archiveSession, linkedAt: at },
      })
      const entered = Promise.withResolvers<undefined>()
      const acknowledge = Promise.withResolvers<undefined>()
      const confirmations = store.table('confirmations')
      const put = confirmations.put.bind(confirmations)
      vi.spyOn(confirmations, 'put').mockImplementationOnce(async (key, value) => {
        entered.resolve(undefined)
        await acknowledge.promise
        await put(key, value)
      })
      let changed = false
      const facts = () => ({
        ...describe(),
        archiveSupported: true,
        conversations: [
          {
            sessionId: archiveSession,
            title: 'Geometry notes',
            otherCourseTitles: changed && change === 'shared' ? ['Other course'] : [],
            canArchive: !(changed && change === 'unavailable'),
          },
        ],
      })
      const decisions = bind(store)
      const calling = invocation()
      const question = calling.prepare()
      const ask = vi.fn(() =>
        Promise.resolve({
          kind: 'approved' as const,
          binding: question.binding,
          archiveSessionIds: [archiveSession],
        }),
      )
      const pending = decideCourseDeletion(
        decisions,
        facts,
        () => at,
      )(courseId, {
        ...calling,
        caller: () => (changed && change === 'caller' ? undefined : calling.caller()),
        prepare: () => ({ ...question, ask }),
      })
      await entered.promise
      changed = true
      acknowledge.resolve(undefined)
      await expect(pending).resolves.toStrictEqual(
        change === 'caller'
          ? { kind: 'confirmation-unavailable', reason: 'no-live-agent' }
          : { kind: 'consequences-changed' },
      )
      expect(ask).toHaveBeenCalledOnce()
      expect(store.table('courses').get(courseId)).toStrictEqual(course)
      expect(decisions.readPending(courseId)).toBeUndefined()
      expect(confirmations.get(questionId)).toMatchObject({
        data: { courseId, confirmationId: questionId, subject: { kind: 'delete-course' } },
      })
    })
  },
)

test.for([
  ['answer', { kind: 'consequences-changed' }],
  ['course-number', { kind: 'course-changed' }],
  ['caller', { kind: 'confirmation-unavailable', reason: 'no-live-agent' }],
  ['cancellation', { kind: 'ABORTED' }],
] as const)(
  'refuses a change to %s while awaiting final consequence evidence',
  async ([change, expected], { onTestFinished }) => {
    await withDecisionStore(onTestFinished, async (store) => {
      const courses = store.table('courses')
      await courses.put(courseId, course)
      const confirmations = store.table('confirmations')
      const control = new AbortController()
      const calling = invocation(control.signal)
      const revised = { ...course, data: { ...course.data, changeNumber: 8 } }
      let live = true
      const facts = async () => {
        const answer = classifyRecord(
          questionId,
          confirmations.get(questionId),
          confirmationContract,
        )
        if (answer.kind !== 'readable') return describe()
        if (change === 'answer')
          await confirmations.put(questionId, {
            v: 1,
            owner: courseId,
            data: { ...answer.data, shown: 'Different synthetic disclosure' },
          })
        if (change === 'course-number') await courses.put(courseId, revised)
        if (change === 'caller') live = false
        if (change === 'cancellation') control.abort()
        return describe()
      }
      const decisions = bind(store)
      const decide = decideCourseDeletion(decisions, facts, () => at)
      await expect(
        decide(courseId, { ...calling, caller: () => (live ? calling.caller() : undefined) }),
      ).resolves.toStrictEqual(expected)
      expect(courses.get(courseId)).toStrictEqual(change === 'course-number' ? revised : course)
      expect(decisions.readPending(courseId)).toBeUndefined()
    })
  },
)

test('stops after an acknowledged ordinary answer when cancellation arrives before the deciding write', async ({
  onTestFinished,
}) => {
  await withDecisionStore(onTestFinished, async (store, reopen) => {
    await store.table('courses').put(courseId, course)
    const control = new AbortController()
    const confirmations = store.table('confirmations')
    const put = confirmations.put.bind(confirmations)
    vi.spyOn(confirmations, 'put').mockImplementationOnce(async (key, value) => {
      await put(key, value)
      control.abort()
    })
    const decide = decideCourseDeletion(bind(store), describe, () => at)
    expect(await decide(courseId, invocation(control.signal))).toStrictEqual({ kind: 'ABORTED' })
    await store.close()
    const reopened = await reopen()
    expect(reopened.table('confirmations').get(questionId)).toMatchObject({
      data: { courseId, callId },
    })
    expect(reopened.table('courses').get(courseId)).toStrictEqual(course)
    expect(bind(reopened).readPending(courseId)).toBeUndefined()
    await reopened.close()
  })
})

test.for(['lost-answer', 'new-generation', 'changed-authority', 'damaged-authority'] as const)(
  'does not publish against %s after the first native acknowledgement',
  async (change, { onTestFinished }) => {
    await withDecisionStore(onTestFinished, async (store) => {
      const courses = store.table('courses')
      await courses.put(courseId, course)
      const confirmations = store.table('confirmations')
      const put = confirmations.put.bind(confirmations)
      vi.spyOn(confirmations, 'put').mockImplementationOnce(async (key, value) => {
        if (change === 'lost-answer') return
        await put(key, value)
        if (change === 'new-generation') {
          await store
            .table('store_state')
            .put('profile', { ...stamp, data: { ...stamp.data, generation: 42 } })
        } else {
          const authority =
            change === 'damaged-authority'
              ? damage
              : { ...course, data: { ...course.data, title: 'Geometry revised' } }
          await courses.put(courseId, authority)
        }
      })
      const decisions = bind(store)
      const decide = decideCourseDeletion(decisions, describe, () => at)
      const expected =
        change === 'new-generation'
          ? { kind: 'content-unavailable', reason: 'record-newer' }
          : { kind: 'consequences-changed' }
      expect(await decide(courseId, invocation())).toMatchObject(expected)
      expect(decisions.readPending(courseId)).toBeUndefined()
    })
  },
)

test.for(['answer', 'course'] as const)(
  'handles guarded cancellation at the %s dispatch',
  async (stage) => {
    // Both injected dispatch failures are observed within one native SQLite opening.
    await withStampedDecisionStore(':memory:', async (store) => {
      await store.table('courses').put(courseId, course)
      const writer = writerFor(store)
      const nativeWrite = writer.write.bind(writer)
      const write = vi.spyOn(writer, 'write')
      if (stage === 'course') write.mockImplementationOnce(nativeWrite)
      write.mockResolvedValueOnce(false)
      const decisions = bindCourseDeletionDecision(store, noFiles, new CourseWriteQueue(), writer)
      expect(await decideCourseDeletion(decisions, describe)(courseId, invocation())).toStrictEqual(
        { kind: 'ABORTED' },
      )
      expect(decisions.readPending(courseId)).toBeUndefined()
      expect([...store.table('confirmations').entries()]).toHaveLength(stage === 'course' ? 1 : 0)
      if (stage === 'answer') return
      const fault = new TypeError('Fixture port failure')
      write.mockRejectedValueOnce(fault)
      const fresh = invocation()
      const binding = { ...fresh.prepare().binding, questionId: nextQuestion }
      const context = {
        ...fresh,
        caller: () => ({ sessionId, callId: 'distinct-fixture-call' }),
        prepare: () => ({
          ...fresh.prepare(),
          binding,
          ask: () => Promise.resolve({ kind: 'approved' as const, binding, archiveSessionIds: [] }),
        }),
      }
      await expect(decideCourseDeletion(decisions, describe)(courseId, context)).rejects.toBe(fault)
      expect(decisions.readPending(courseId)).toBeUndefined()
    })
  },
)

test('publishes the ordinary course deletion last and reads it after reopen', async ({
  onTestFinished,
}) => {
  await withDecisionStore(onTestFinished, async (store, reopen) => {
    await store.table('courses').put(courseId, course)
    const decisions = bind(store)
    const decide = decideCourseDeletion(decisions, describe, () => at)
    expect(decisions.readPending(courseId)).toBeUndefined()
    await expect(decide(courseId, invocation())).resolves.toMatchObject({
      kind: 'decided',
      confirmationId: questionId,
      archiveSessionIds: [],
    })
    expect(store.table('confirmations').get(questionId)).toMatchObject({
      data: { courseId, callId, sessionId, subject: { kind: 'delete-course', changeNumber: 7 } },
    })
    expect(store.table('courses').get(courseId)).toMatchObject({
      data: { state: 'deleting', changeNumber: 7, deletion: { confirmedAt: at, sessionIds: [] } },
    })
    await store.close()
    const reopened = await reopen()
    const pending = bind(reopened)
    expect(pending.readPending(courseId)).toMatchObject({ basis: 'readable', lastFailure: null })
    expect(pending.pendingCourseIds()).toStrictEqual(new Set([courseId]))
    await reopened.close()
  })
})
