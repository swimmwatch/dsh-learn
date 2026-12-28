import { expect, test } from 'vitest'

import {
  type CourseLinkRepository,
  linkCourseConversation,
} from '../../../packages/learn/src/host/authoring/service/link-course-conversation.ts'
import { bindCourseConversationLinks } from '../../../packages/learn/src/host/authoring/storage/course-conversation-links.ts'
import { bindCourseConversationFacts } from '../../../packages/learn/src/host/authoring/tools/course-conversation-facts.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'
import { writeConfirmed } from '../../../packages/learn/src/host/storage/store-write-errors.ts'

const at = '2026-01-02T03:04:05.000Z'
const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const otherCourse = 'fe05f037-2619-4638-96ca-d252632c43a8'
const absentCourse = 'fc643a41-2a7b-4e51-833d-02fb0230e0e3'
const sessionId = 'ordinary-chat'
const replacement = 'side-chat'
const nextAt = '2026-01-03T03:04:05.000Z'
const collision = {
  kind: 'precondition-failed',
  failedChecks: [{ code: 'main-conversation-taken' }],
}

test('links the calling conversation and writes the main pointer after the link', async () => {
  const writes: unknown[] = []
  const repository: CourseLinkRepository = {
    within: async (_id, work) => work(new AbortController().signal),
    inspect: () => ({
      kind: 'ready',
      mainSessionId: null,
      linkedAt: undefined,
      otherCourseTitles: [],
      mainTaken: () => false,
      writeMain: () => {
        writes.push('authority')
        return Promise.resolve(true)
      },
    }),
    writeLink: (link) => {
      writes.push(link)
      return Promise.resolve(true)
    },
  }
  const link = linkCourseConversation(
    repository,
    () => Promise.resolve(new Map([[sessionId, { title: 'Synthetic title', available: true }]])),
    () => at,
  )
  await expect(link({ courseId, role: 'main' }, sessionId)).resolves.toEqual({
    kind: 'linked',
    conversation: {
      sessionId,
      title: 'Synthetic title',
      role: 'main',
      available: true,
      linkedAt: at,
      otherCourseTitles: [],
    },
  })
  expect(writes).toEqual([{ courseId, sessionId, linkedAt: at }, 'authority'])
})

/**
 * Include a side chat, delegated chat and unrelated chat without supplying their bodies;
 * relation checks must work on headers and the only cached projection requested is title.
 * @returns Native metadata facts and observations of the fixture's title and archive seams.
 */
function nativeMetadata() {
  const archived: string[] = []
  const titleReads: string[] = []
  const headers: {
    header: { id: string; parentSession?: string; origin?: 'side' | 'subagent' }
  }[] = [
    { header: { id: sessionId } },
    { header: { id: replacement, parentSession: sessionId, origin: 'side' } },
    { header: { id: 'delegated-chat', parentSession: sessionId, origin: 'subagent' } },
    { header: { id: 'unrequested-chat' } },
  ]
  const facts = bindCourseConversationFacts({
    sessionQuery: { listSessions: () => Promise.resolve(headers) },
    workspaceRegistry: { archivedSessionIds: archived },
    sessionProjections: {
      getProjectionsFromCache: ({ id }, keys) => {
        titleReads.push(id)
        expect(keys).toEqual(['title'])
        return id === sessionId ? { values: { title: 'Cached title' } } : undefined
      },
    },
  })
  return { facts, archived, titleReads }
}

/**
 * Select failures by table to distinguish a refused link from a failed promotion of an existing link.
 * @returns The link service, raw witnesses and controls for backend refusals and errors.
 */
function fixture() {
  const tables = new Map<string, Map<string, unknown>>()
  const table = (name: string) => {
    const stored = tables.get(name) ?? new Map<string, unknown>()
    tables.set(name, stored)
    return stored
  }
  const courses = table('courses')
  const storedLinks = table('conversation_links')
  const draft = (id: string, title: string) => ({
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
    changeNumber: 0,
    createdAt: at,
    creationKey: 'fixture',
    deletion: null,
  })
  const first = draft(courseId, 'First course')
  const second = draft(otherCourse, 'Other course')
  const storeCourse = (data: { courseId: string }, v = 1) => {
    courses.set(data.courseId, { v, owner: data.courseId, data })
  }
  storeCourse(first)
  storeCourse(second)
  const queue = new CourseWriteQueue()
  const writing: {
    refuse: string
    fail: string
    nativeError?: { code: string; errcode?: number }
  } = { refuse: '', fail: '' }
  const repository = bindCourseConversationLinks(
    { table },
    {
      async write({ table: name, key, value }) {
        if (writing.nativeError) {
          const error = Object.assign(
            new Error('Fixture backend write failure'),
            writing.nativeError,
          )
          await writeConfirmed(() => Promise.reject(error))
        }
        if (writing.fail === name) throw new Error('Unconfirmed write')
        if (writing.refuse === name) return false
        await Promise.resolve()
        table(name).set(key, value)
        return true
      },
    },
    queue,
  )
  const native = nativeMetadata()
  const time = { value: at }
  return {
    ...native,
    link: linkCourseConversation(repository, native.facts, () => time.value),
    repository,
    courses,
    storedLinks,
    first,
    second,
    storeCourse,
    writing,
    time,
  }
}

test('one racing main request wins across drafts; the other chat link can be additional', async () => {
  const { link, storedLinks } = fixture()
  const [won, lost] = await Promise.all([
    link({ courseId, role: 'main' }, sessionId),
    link({ courseId: otherCourse, role: 'main' }, sessionId),
  ])
  expect(won).toMatchObject({ kind: 'linked', conversation: { role: 'main' } })
  expect(lost).toEqual(collision)
  expect(storedLinks.size).toBe(1)
  await link({ courseId, role: 'additional' }, replacement)
  await expect(link({ courseId: otherCourse, role: 'additional' }, sessionId)).resolves.toEqual({
    kind: 'linked',
    conversation: {
      sessionId,
      title: 'Cached title',
      role: 'additional',
      available: true,
      linkedAt: at,
      otherCourseTitles: ['First course'],
    },
  })
})

test('an archived main remains main until replaced, without changing either link time', async () => {
  const { link, archived, time } = fixture()
  await link({ courseId, role: 'main' }, sessionId)
  archived.push(sessionId)
  time.value = nextAt
  await expect(link({ courseId, role: 'additional' }, sessionId)).resolves.toMatchObject({
    conversation: { role: 'main', available: false, linkedAt: at },
  })
  await expect(link({ courseId: otherCourse, role: 'main' }, sessionId)).resolves.toEqual(collision)
  await link({ courseId, sessionId: replacement, role: 'additional' }, sessionId)
  const promoted = await link({ courseId, sessionId: replacement, role: 'main' }, sessionId)
  expect(promoted).toMatchObject({ conversation: { role: 'main', linkedAt: nextAt, title: null } })
  await expect(link({ courseId, role: 'additional' }, sessionId)).resolves.toMatchObject({
    conversation: { role: 'additional', available: false, linkedAt: at },
  })
})

test('the last main request wins within one course and an exact repeat makes no write', async () => {
  const { link, writing, time } = fixture()
  await Promise.all([
    link({ courseId, role: 'main' }, sessionId),
    link({ courseId, role: 'main' }, replacement),
  ])
  time.value = nextAt
  writing.fail = 'conversation_links'
  await expect(link({ courseId, role: 'additional' }, sessionId)).resolves.toMatchObject({
    conversation: { role: 'additional', linkedAt: at },
  })
  writing.fail = 'courses'
  await expect(link({ courseId, role: 'main' }, replacement)).resolves.toMatchObject({
    conversation: { role: 'main', linkedAt: at },
  })
})

test('metadata alone writes nothing and foreign, delegated and non-exact IDs do not link', async () => {
  const { link, facts, storedLinks, titleReads } = fixture()
  await expect(facts([])).resolves.toEqual(new Map())
  await expect(facts([sessionId])).resolves.toEqual(
    new Map([[sessionId, { title: 'Cached title', available: true }]]),
  )
  for (const id of ['delegated-chat', 'foreign-profile-chat', 'Ordinary-chat']) {
    await expect(link({ courseId, sessionId: id, role: 'main' }, sessionId)).resolves.toEqual({
      kind: 'entity-not-found',
      entity: 'conversation',
      id,
    })
  }
  await expect(link({ courseId, role: 'main' }, 'delegated-chat')).resolves.toMatchObject({
    kind: 'entity-not-found',
  })
  expect(titleReads).toEqual([sessionId])
  expect(storedLinks.size).toBe(0)
})

test('missing and deleting courses cannot acquire links or appear in other course titles', async () => {
  const { link, second, storeCourse, courses } = fixture()
  await link({ courseId: otherCourse, role: 'additional' }, sessionId)
  const deleting = {
    ...second,
    state: 'deleting',
    deletion: { confirmedAt: at, sessionIds: [], lastFailure: 'disk-full' },
  }
  storeCourse(deleting)
  await expect(link({ courseId: otherCourse, role: 'main' }, sessionId)).resolves.toEqual({
    kind: 'course-deleting',
    courseId: otherCourse,
    lastFailure: 'disk-full',
  })
  await expect(link({ courseId, role: 'main' }, sessionId)).resolves.toMatchObject({
    conversation: { otherCourseTitles: [] },
  })
  courses.delete(otherCourse)
  await expect(link({ courseId: absentCourse, role: 'additional' }, sessionId)).resolves.toEqual({
    kind: 'course-not-found',
    courseId: absentCourse,
  })
  await expect(link({ courseId, role: 'additional' }, sessionId)).resolves.toMatchObject({
    conversation: { otherCourseTitles: [] },
  })
})

test('an unreadable authority cannot be overwritten or used to prove profile uniqueness', async () => {
  const { link, first, second, storeCourse, storedLinks } = fixture()
  storeCourse(second, 2)
  await expect(link({ courseId, role: 'main' }, sessionId)).rejects.toMatchObject({
    name: 'CourseOperationFailure',
    outcome: {
      kind: 'content-unavailable',
      reason: 'record-newer',
      entity: 'course',
      id: otherCourse,
    },
  })
  storeCourse(first, 2)
  await expect(link({ courseId, role: 'additional' }, sessionId)).rejects.toMatchObject({
    outcome: { reason: 'record-newer', id: courseId },
  })
  expect(storedLinks.size).toBe(0)
})

test('an unreadable exact link is not replaced', async () => {
  const { link, storedLinks } = fixture()
  await link({ courseId, role: 'additional' }, sessionId)
  const keys = [...storedLinks.keys()]
  for (const key of keys) storedLinks.set(key, { v: 1, owner: courseId, data: {} })
  await expect(link({ courseId, role: 'main' }, sessionId)).rejects.toMatchObject({
    outcome: { reason: 'record-damaged', entity: 'conversation', id: sessionId },
  })
  expect([...storedLinks.values()]).toEqual([{ v: 1, owner: courseId, data: {} }])
})

test('a stopped link write never publishes authority and a stopped promotion preserves the link', async () => {
  const { link, writing, storedLinks } = fixture()
  writing.refuse = 'conversation_links'
  await expect(link({ courseId, role: 'main' }, sessionId)).resolves.toEqual({ kind: 'ABORTED' })
  expect(storedLinks.size).toBe(0)
  writing.refuse = 'courses'
  await expect(link({ courseId, role: 'main' }, sessionId)).resolves.toEqual({ kind: 'ABORTED' })
  await expect(link({ courseId, role: 'additional' }, sessionId)).resolves.toMatchObject({
    conversation: { role: 'additional', linkedAt: at },
  })
  writing.fail = 'courses'
  await expect(link({ courseId, role: 'main' }, sessionId)).rejects.toThrow('Unconfirmed write')
})

test.each([
  [
    { code: 'ERR_SQLITE_ERROR', errcode: 13 },
    { kind: 'write-failed', reason: 'disk-full' },
  ],
  [{ code: 'unknown-state' }, { kind: 'TOOL_OUTCOME_UNKNOWN' }],
] as const)(
  'keeps a native write refusal distinct from an unknown link outcome (%#)',
  async (nativeError, outcome) => {
    const { link, writing, storedLinks } = fixture()
    writing.nativeError = nativeError
    await expect(link({ courseId, role: 'main' }, sessionId)).rejects.toMatchObject({
      name: 'CourseOperationFailure',
      outcome,
    })
    expect(storedLinks.size).toBe(0)
  },
)

test('cancellation and metadata errors never start a link', async () => {
  const { facts, repository, storedLinks } = fixture()
  const request = { courseId, role: 'main' } as const
  await expect(
    linkCourseConversation(repository, facts)(request, sessionId, AbortSignal.abort()),
  ).resolves.toEqual({ kind: 'ABORTED' })
  const listingFails = linkCourseConversation(repository, () =>
    Promise.reject(new Error('Metadata unavailable')),
  )
  await expect(listingFails(request, sessionId)).rejects.toThrow('Metadata unavailable')
  const duringListing = new AbortController()
  const lookup = bindCourseConversationFacts({
    sessionQuery: {
      listSessions: () => {
        duringListing.abort()
        return Promise.resolve([])
      },
    },
    workspaceRegistry: { archivedSessionIds: [] },
  })
  await expect(
    linkCourseConversation(repository, lookup)(request, sessionId, duringListing.signal),
  ).resolves.toEqual({ kind: 'ABORTED' })
  const beforeWrite = new AbortController()
  const cancelledAfterLookup = linkCourseConversation(repository, () => {
    beforeWrite.abort()
    return Promise.resolve(new Map([[sessionId, { title: null, available: true }]]))
  })
  await expect(cancelledAfterLookup(request, sessionId, beforeWrite.signal)).resolves.toEqual({
    kind: 'ABORTED',
  })
  expect(storedLinks.size).toBe(0)
})

test('a new link receives an ISO timestamp when no clock is supplied', async () => {
  const { facts, repository } = fixture()
  const link = linkCourseConversation(repository, facts)
  const answer = await link({ courseId, role: 'additional' }, sessionId)
  expect(answer.kind).toBe('linked')
  if (answer.kind !== 'linked') return
  const { linkedAt } = answer.conversation
  expect(new Date(linkedAt).toISOString()).toBe(linkedAt)
})
