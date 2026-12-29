import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, test, vi } from 'vitest'

import {
  bindCourseAgentRecords,
  bindProcessingConfirmation,
  confirmationContract,
  conversationLinkContract,
  conversationLinkKey,
  type DamagedDeletionBasis,
  learnerProfileContract,
  parseConfirmationRecord,
  parseConversationLinkRecord,
  parseLearnerProfileRecord,
} from '../../packages/learn/src/host/authoring/storage/course-agent-records.ts'
import { inspectPublicationInventory } from '../../packages/learn/src/host/authoring/storage/publication-inventory.ts'
import { createGenerationFence } from '../../packages/learn/src/host/storage/generation-fence.ts'
import { openNativeDomain } from '../../packages/learn/src/host/storage/native-domain.ts'
import { createRecordWriter } from '../../packages/learn/src/host/storage/record-writer.ts'
import { withNativeStore } from './fixtures/native-store.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const at = '2026-01-02T03:04:05.000Z'
const noReport = () => {}
const otherCourse = 'fe05f037-2619-4638-96ca-d252632c43a8'
const link = { courseId, sessionId: 'a/b', linkedAt: at }
const profile = {
  courseId,
  goal: null,
  scope: null,
  motivation: null,
  subjectExperience: null,
  difficulties: null,
  time: { hoursPerWeek: '1–2', sessionLength: null, deadline: null },
  ownPreferences: {
    language: 'ru',
    detail: 'Keep examples short',
    readingLanguages: null,
    exampleContext: null,
    formatLimits: { impossible: ['video'], inconvenient: [] },
  },
  excludedFacts: ['interests'],
  updatedAt: at,
}
const approved = { kind: 'decision', part: 'main', approved: true }
const confirmation = {
  confirmationId: '79c57e9d-77a0-4b9e-891b-454a23a36d42',
  courseId,
  subject: { kind: 'delete-course', changeNumber: 0, sessionIds: ['other-chat'] },
  shown: 'Remove the course; keep its linked conversation unless selected.',
  answers: [approved],
  sessionId: 'current-chat',
  callId: 'test-call',
  answeredAt: at,
}
const declined = {
  ...confirmation,
  confirmationId: '0bde90e4-8fdb-471b-a359-e609c0a188bc',
  callId: 'refused-call',
  answers: [{ ...approved, approved: false }],
}
const fileId = '504fcbb5-f31d-4fed-9f7d-d981dd380bf0'
const checksum = `sha256:${'1'.repeat(64)}`
const damagedDecision = {
  ...confirmation,
  confirmationId: '6762b617-80d5-431f-9ea1-a42cf669b36e',
  callId: 'damaged-call',
  shown: 'The course is damaged; removal cannot be undone.',
  subject: {
    kind: 'delete-damaged-course',
    sessionIds: [],
    basis: {
      courseId,
      generation: 6,
      authorityChecksum: checksum,
      inventory: {
        rows: [{ table: 'learner_profiles', key: courseId, checksum }],
        files: [{ fileId, name: `${fileId}.blob`, checksum }],
      },
    } satisfies DamagedDeletionBasis,
  },
}

test('round-trips scoped course agent records through acknowledged native writes', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-course-agent-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await openNativeDomain(facility, noReport)
    const fence = createGenerationFence({ kind: 'current' })
    const writer = createRecordWriter(
      store,
      fence,
      (id) => inspectPublicationInventory(store).course(id).scope,
    )
    const key = conversationLinkKey(courseId, link.sessionId)
    expect(key).toBe('93e371c6-5518-4d58-bf62-3b3667e2a41f/YQAvAGIA')
    await expect(
      writer.write({
        table: 'conversation_links',
        key: `${courseId}/YgB`,
        courseId,
        value: { v: 1, owner: courseId, data: link },
        contract: conversationLinkContract,
      }),
    ).rejects.toThrow('Invalid course record write')
    await expect(
      writer.write({
        table: 'conversation_links',
        key,
        courseId,
        value: { v: 1, owner: courseId, data: link },
        contract: conversationLinkContract,
      }),
    ).resolves.toBe(true)
    await expect(
      writer.write({
        table: 'learner_profiles',
        key: courseId,
        courseId,
        value: { v: 1, owner: courseId, data: profile },
        contract: learnerProfileContract,
      }),
    ).resolves.toBe(true)
    for (const data of [confirmation, declined, damagedDecision]) {
      await expect(
        writer.write({
          table: 'confirmations',
          key: data.confirmationId,
          courseId,
          value: { v: 1, owner: courseId, data },
          contract: confirmationContract,
        }),
      ).resolves.toBe(true)
    }
    await store.close()

    const reopened = await openNativeDomain(facility, noReport)
    const inventory = inspectPublicationInventory(reopened)
    expect([...inventory.courseIds()]).toStrictEqual([courseId])
    expect(
      inventory.course(courseId).scope.find(({ table }) => table === 'conversation_links'),
    ).toStrictEqual({
      table: 'conversation_links',
      records: [[key, { kind: 'readable', owner: courseId, data: link }]],
      unreadableProfileRecords: [],
    })
    expect(
      inventory.course(courseId).scope.find(({ table }) => table === 'learner_profiles'),
    ).toStrictEqual({
      table: 'learner_profiles',
      records: [[courseId, { kind: 'readable', owner: courseId, data: profile }]],
      unreadableProfileRecords: [],
    })
    expect(
      inventory.course(courseId).scope.find(({ table }) => table === 'confirmations')?.records,
    ).toStrictEqual(
      [confirmation, declined, damagedDecision].map((data) => [
        data.confirmationId,
        { kind: 'readable', owner: courseId, data },
      ]),
    )

    // Neither an opaque diagnostic nor a newer preserve proves scope from an empty owner.
    const diagnostic = envelope(null, '')
    const setAside = envelope({ future: true }, '', 4)
    await reopened.table('diagnostics').put(fileId, diagnostic)
    await reopened.table('set_aside_records').put(fileId, setAside)
    const { scope } = inspectPublicationInventory(reopened).course(otherCourse)
    for (const table of ['diagnostics', 'set_aside_records']) {
      expect(scope.find((entry) => entry.table === table)?.unreadableProfileRecords).toStrictEqual([
        fileId,
      ])
    }
    expect(fence.canMutate(true, otherCourse, scope)).toBe(false)
    expect(fence.cleanupBlock(scope)).toBe('unknown-ownership')
    expect(reopened.table('diagnostics').get(fileId)).toStrictEqual(diagnostic)
    expect(reopened.table('set_aside_records').get(fileId)).toStrictEqual(setAside)
    await reopened.close()
  })
})

const envelope = (data: unknown, owner = courseId, v = 1) => ({ v, owner, data })

type ProfileAnswer = Parameters<ReturnType<typeof bindProcessingConfirmation>['write']>[0]
const processingAnswer: ProfileAnswer = {
  ...confirmation,
  courseId: null,
  subject: { kind: 'processing-environment-change', change: { kind: 'install' } },
  answers: [{ kind: 'decision', part: 'main', approved: true }],
  shown: 'Install local processing parts.',
}

test('writes a profile answer once without claiming a course or deciding an environment', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-processing-answer-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await openNativeDomain(facility, noReport)
    const fence = createGenerationFence({ kind: 'current' })
    const writer = createRecordWriter(store, fence, () => {
      throw new Error('A profile answer must not use a course scope')
    })
    const bound = bindProcessingConfirmation(writer, noReport)
    const { signal } = new AbortController()
    const { confirmationId } = processingAnswer
    expect(bound.read(confirmationId)).toStrictEqual({ kind: 'missing' })
    await expect(bound.write(processingAnswer, signal)).resolves.toStrictEqual({
      kind: 'confirmed',
    })
    expect(bound.read(confirmationId)).toStrictEqual({ kind: 'readable', data: processingAnswer })
    await expect(
      bound.write(
        { ...processingAnswer, answers: [{ kind: 'decision', part: 'main', approved: false }] },
        signal,
      ),
    ).resolves.toStrictEqual({ kind: 'duplicate-call' })
    await expect(
      bound.write({ ...processingAnswer, confirmationId: declined.confirmationId }, signal),
    ).resolves.toStrictEqual({ kind: 'duplicate-call' })
    expect([...store.table('confirmations').entries()]).toStrictEqual([
      [confirmationId, envelope(processingAnswer, '')],
    ])
    expect([...store.table('processing_environment').entries()]).toStrictEqual([])

    const rows = store.table('confirmations')
    const retained = envelope({ future: true }, '', 2)
    await rows.put(declined.confirmationId, retained)
    const refuse = {
      ...processingAnswer,
      confirmationId: declined.confirmationId,
      callId: 'distinct-call',
    }
    await expect(bound.write(refuse, signal)).resolves.toStrictEqual({ kind: 'duplicate-call' })
    expect(rows.get(declined.confirmationId)).toStrictEqual(retained)
    await store.close()
  })
})

test('preserves unreadable answers and refuses new authority for their exact profile calls', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-processing-answer-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await openNativeDomain(facility, noReport)
    const fence = createGenerationFence({ kind: 'current' })
    const writer = createRecordWriter(store, fence, () => undefined)
    const bound = bindProcessingConfirmation(writer, noReport)
    const rows = store.table('confirmations')
    const { signal } = new AbortController()
    const { confirmationId } = processingAnswer
    const proposed = { ...processingAnswer, confirmationId: declined.confirmationId }
    for (const [raw, problem] of [
      [{ ...envelope(processingAnswer, ''), damagedEnvelope: true }, 'damaged'],
      [envelope({ ...processingAnswer, answers: [] }, ''), 'damaged'],
      [envelope({ ...processingAnswer, future: true }, '', 2), 'newer-version'],
    ] as const) {
      await rows.put(confirmationId, raw)
      expect(bound.read(confirmationId)).toMatchObject({ kind: 'unreadable', problem })
      await expect(bound.write(proposed, signal)).resolves.toStrictEqual({ kind: 'duplicate-call' })
      expect([...rows.entries()]).toStrictEqual([[confirmationId, raw]])
    }
    // Unproved ownership must not create a new call reservation; course inventory remains fenced.
    const unknown = envelope({ ...processingAnswer, confirmationId: proposed.confirmationId }, '')
    await rows.put(confirmationId, unknown)
    await expect(bound.write(proposed, signal)).resolves.toStrictEqual({ kind: 'confirmed' })
    expect(rows.get(confirmationId)).toStrictEqual(unknown)
    await store.close()
  })
})

test('only an exact profile address and subject reserve a processing call', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-processing-answer-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await openNativeDomain(facility, noReport)
    const fence = createGenerationFence({ kind: 'current' })
    const writer = createRecordWriter(store, fence, () => undefined)
    const answer = bindProcessingConfirmation(writer, noReport)
    const rows = store.table('confirmations')
    const invalidKey = 'misaddressed-confirmation'
    const { callId, sessionId } = processingAnswer
    await rows.put(invalidKey, envelope({ ...processingAnswer, confirmationId: invalidKey }, ''))
    await rows.put(confirmation.confirmationId, envelope(confirmation))
    await rows.put(
      declined.confirmationId,
      envelope({ ...declined, courseId: null, callId, sessionId }, ''),
    )
    expect(answer.read(confirmation.confirmationId)).toStrictEqual({ kind: 'missing' })
    const record = { ...processingAnswer, confirmationId: damagedDecision.confirmationId }
    await expect(
      answer.write({ ...record, confirmationId: invalidKey }, new AbortController().signal),
    ).rejects.toThrow(TypeError)
    await expect(answer.write(record, AbortSignal.abort())).resolves.toStrictEqual({
      kind: 'ABORTED',
    })
    expect(answer.read(record.confirmationId)).toStrictEqual({ kind: 'missing' })
    await expect(answer.write(record, new AbortController().signal)).resolves.toStrictEqual({
      kind: 'confirmed',
    })
    expect(answer.read(record.confirmationId)).toStrictEqual({ kind: 'readable', data: record })
    await store.close()
  })
})

test('withholds visible processing confirmation bytes through unknown acknowledgement', async ({
  onTestFinished,
}) => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-learn-processing-answer-'))
  onTestFinished(() => rm(root, { recursive: true, force: true }))
  await withNativeStore(join(root, 'fixture.sqlite'), async (facility) => {
    const store = await openNativeDomain(facility, noReport)
    const fence = createGenerationFence({ kind: 'current' })
    const bind = () =>
      bindProcessingConfirmation(
        createRecordWriter(store, fence, () => undefined),
        noReport,
      )
    const answer = bind()
    const rows = store.table('confirmations')
    const visible = Promise.withResolvers<undefined>()
    const ack = Promise.withResolvers<undefined>()
    const put = rows.put.bind(rows)
    const attempt = vi.spyOn(rows, 'put').mockImplementationOnce(async (key, value) => {
      await put(key, value)
      visible.resolve(undefined)
      return ack.promise
    })
    const { signal } = new AbortController()
    const writing = answer.write(processingAnswer, signal)
    const unavailable = { kind: 'storage-unavailable', reason: 'read-failed' }
    await visible.promise
    try {
      expect(rows.get(processingAnswer.confirmationId)).toStrictEqual(
        envelope(processingAnswer, ''),
      )
      expect(() => answer.read(processingAnswer.confirmationId)).toThrow(
        expect.objectContaining({ outcome: unavailable }),
      )
    } finally {
      ack.reject({ code: 'unknown-state' })
      await expect(writing).resolves.toStrictEqual({ kind: 'unknown' })
    }
    const rebound = bind()
    expect(() => rebound.read(processingAnswer.confirmationId)).toThrow(
      expect.objectContaining({ outcome: unavailable }),
    )
    const movedKey = { ...processingAnswer, confirmationId: declined.confirmationId }
    await expect(rebound.write(movedKey, signal)).rejects.toThrow(
      expect.objectContaining({ outcome: unavailable }),
    )
    expect(attempt).toHaveBeenCalledTimes(1)
    await store.close()
  })
})

test('reads only a single main answer on an exactly owned processing confirmation', () => {
  const { confirmationId: key } = processingAnswer
  expect(parseConfirmationRecord(key, processingAnswer)).toStrictEqual(processingAnswer)
  const refusal = { ...processingAnswer, answers: declined.answers }
  expect(parseConfirmationRecord(key, refusal)).toStrictEqual(refusal)
  for (const invalid of [
    { ...processingAnswer, courseId },
    { ...processingAnswer, courseId: undefined },
    { ...processingAnswer, answers: [approved, approved] },
    { ...processingAnswer, answers: [{ kind: 'gap-choice', choice: 'continue' }] },
    { ...processingAnswer, subject: { ...processingAnswer.subject, change: { kind: 'stop' } } },
    { ...processingAnswer, subject: { ...processingAnswer.subject, courseId } },
    { ...processingAnswer, confirmationId: declined.confirmationId },
  ]) {
    expect(parseConfirmationRecord(key, invalid)).toBeUndefined()
  }
  const bound = (owner: string, data: unknown = processingAnswer, version = 1) =>
    bindCourseAgentRecords(
      {
        table: (name) =>
          new Map(name === 'confirmations' ? [[key, envelope(data, owner, version)]] : []),
      },
      noReport,
    ).confirmations.read(key)
  expect(bound('')).toStrictEqual({ kind: 'readable', owner: '', data: processingAnswer })
  for (const nativeVersion of [1, 2])
    for (const claimed of [null, courseId])
      expect(
        bound(courseId, { ...processingAnswer, courseId: claimed }, nativeVersion),
      ).toStrictEqual({
        kind: 'unreadable',
        owner: null,
        problem: 'damaged',
      })
})

test('preserves future versions and holds misaddressed rows outside course ownership', () => {
  const futureKey = '93e371c6-5518-4d58-bf62-3b3667e2a41f/YQAvAGIA'
  const miskey = '93e371c6-5518-4d58-bf62-3b3667e2a41f/YgA'
  const alias = '93e371c6-5518-4d58-bf62-3b3667e2a41f/YgB'
  const invalidKey = '/synthetic/private/course.sqlite'
  const futureCourse = 'a37c98b0-f49d-4c86-9062-9fd8b6bdf69b'
  const conflictingScope = 'de8fa8cb-b03d-43b6-9e55-bf2643a6c798'
  const profileAnswer = '90f6c465-2349-4bb5-8ac6-e8d40180ba26'
  const future = envelope({ newShape: true }, courseId, 2)
  const rows = {
    conversation_links: new Map([
      [futureKey, future],
      [miskey, envelope(link)],
      [alias, future],
      [invalidKey, envelope(link)],
      [courseId, future],
      [`${futureKey}/suffix`, envelope(link)],
    ]),
    learner_profiles: new Map([
      [otherCourse, envelope(profile)],
      [
        courseId,
        envelope({ ...profile, ownPreferences: { ...profile.ownPreferences, language: 7 } }),
      ],
    ]),
    confirmations: new Map([
      [confirmation.confirmationId, envelope({ nextShape: true }, '', 2)],
      [declined.confirmationId, envelope(confirmation)],
      [damagedDecision.confirmationId, envelope({ ...damagedDecision, answers: declined.answers })],
      [futureCourse, future],
      [conflictingScope, envelope({}, `${courseId}/${otherCourse}`, 2)],
      [profileAnswer, envelope({ confirmationId: profileAnswer, courseId: null }, '')],
    ]),
  }
  const before = structuredClone(rows)
  const diagnostics: unknown[] = []
  const { conversationLinks, learnerProfiles, confirmations } = bindCourseAgentRecords(
    { table: (name) => rows[name] },
    (diagnostic) => diagnostics.push(diagnostic),
  )
  const unknownOwner = { kind: 'unreadable', owner: null, problem: 'damaged' }
  expect(conversationLinks.read(miskey)).toStrictEqual(unknownOwner)
  expect(conversationLinks.read(alias)).toStrictEqual(unknownOwner)
  expect(conversationLinks.read(invalidKey)).toStrictEqual(unknownOwner)
  expect(conversationLinks.read(courseId)).toStrictEqual(unknownOwner)
  expect(conversationLinks.read(`${futureKey}/suffix`)).toStrictEqual(unknownOwner)
  expect(conversationLinks.read('absent')).toStrictEqual({ kind: 'missing' })
  expect(learnerProfiles.read(otherCourse)).toStrictEqual(unknownOwner)
  expect(confirmations.read(declined.confirmationId)).toStrictEqual(unknownOwner)
  expect(learnerProfiles.read(courseId)).toStrictEqual({ ...unknownOwner, owner: courseId })
  expect(confirmations.read(damagedDecision.confirmationId)).toStrictEqual({
    ...unknownOwner,
    owner: courseId,
  })
  expect(confirmations.read(confirmation.confirmationId)).toStrictEqual({
    kind: 'unreadable',
    owner: '',
    problem: 'newer-version',
    version: 2,
  })
  expect(confirmations.read(conflictingScope)).toStrictEqual(unknownOwner)
  expect(confirmations.read(profileAnswer)).toStrictEqual({ ...unknownOwner, owner: '' })
  const linkScope = conversationLinks.course(courseId)
  const confirmationScope = confirmations.course(courseId)
  expect(linkScope.records).toStrictEqual([
    [
      futureKey,
      {
        kind: 'unreadable',
        owner: courseId,
        problem: 'newer-version',
        version: 2,
      },
    ],
  ])
  expect(confirmationScope.unreadableProfileRecords).toStrictEqual([
    declined.confirmationId,
    conflictingScope,
  ])
  expect(confirmationScope.records).toContainEqual([
    futureCourse,
    { kind: 'unreadable', owner: courseId, problem: 'newer-version', version: 2 },
  ])
  const fence = createGenerationFence({ kind: 'current' })
  expect(fence.canMutate(true, courseId, [linkScope, confirmationScope])).toBe(false)
  expect(fence.cleanupBlock([linkScope, confirmationScope])).toBe('unknown-ownership')
  expect(diagnostics).toContainEqual({
    table: 'conversation_links',
    key: futureKey,
    problem: 'newer-version',
  })
  expect(diagnostics).toContainEqual({
    table: 'conversation_links',
    key: '[invalid-key]',
    problem: 'damaged',
  })
  expect(JSON.stringify(diagnostics)).not.toContain(invalidKey)
  expect(rows).toStrictEqual(before)
})

test('uses canonical addresses to scope unreadable rows without blocking unrelated courses', () => {
  const linkKey = '93e371c6-5518-4d58-bf62-3b3667e2a41f/YQAvAGIA'
  const unreadableDataKey = '93e371c6-5518-4d58-bf62-3b3667e2a41f/YgA'
  const partialLinkKey = '93e371c6-5518-4d58-bf62-3b3667e2a41f/YwA'
  const agreesKey = '93e371c6-5518-4d58-bf62-3b3667e2a41f/ZAA'
  const profileAnswer = envelope(
    { confirmationId: confirmation.confirmationId, courseId: null },
    '',
  )
  const rows = {
    conversation_links: new Map<string, unknown>([
      [linkKey, null],
      [unreadableDataKey, envelope(null)],
      [partialLinkKey, { owner: 'not-a-native-owner', data: { courseId, sessionId: 'c' } }],
      [agreesKey, { owner: courseId }],
    ]),
    learner_profiles: new Map([[courseId, { v: 1, owner: 7 }]]),
    confirmations: new Map([[confirmation.confirmationId, profileAnswer]]),
  }
  const { conversationLinks, learnerProfiles, confirmations } = bindCourseAgentRecords(
    { table: (name) => rows[name] },
    noReport,
  )
  const fence = createGenerationFence({ kind: 'current' })
  const forCourse = (id: string) =>
    [conversationLinks, learnerProfiles, confirmations].map((r) => r.course(id))
  const courseDamage = { kind: 'unreadable', problem: 'damaged', owner: courseId }

  expect(conversationLinks.read(linkKey)).toStrictEqual(courseDamage)
  expect(conversationLinks.read(unreadableDataKey)).toStrictEqual(courseDamage)
  expect(conversationLinks.read(partialLinkKey)).toStrictEqual(courseDamage)
  expect(conversationLinks.read(agreesKey)).toStrictEqual(courseDamage)
  expect(learnerProfiles.read(courseId)).toStrictEqual(courseDamage)
  expect(confirmations.course('').records).toStrictEqual([
    [confirmation.confirmationId, { ...courseDamage, owner: '' }],
  ])
  expect(fence.cleanupBlock(forCourse(''))).toBe('unreadable-course-record')
  expect(fence.cleanupBlock(forCourse(courseId))).toBe('unreadable-course-record')
  expect(fence.cleanupBlock(forCourse(otherCourse))).toBeUndefined()
  expect(fence.canMutate(true, otherCourse, forCourse(otherCourse))).toBe(true)
})

test('does not recover a course owner when a damaged envelope contradicts its address', () => {
  const linkKey = '93e371c6-5518-4d58-bf62-3b3667e2a41f/YQAvAGIA'
  const anotherLink = '93e371c6-5518-4d58-bf62-3b3667e2a41f/YgA'
  const wrongOwner = '93e371c6-5518-4d58-bf62-3b3667e2a41f/YwA'
  const wrongSlot = '93e371c6-5518-4d58-bf62-3b3667e2a41f/ZAA'
  const rows = {
    conversation_links: new Map<string, unknown>([
      [linkKey, { owner: 7, data: { courseId: otherCourse } }],
      [anotherLink, { data: { sessionId: 'a/b' } }],
      [wrongOwner, envelope({}, otherCourse, 2)],
      [wrongSlot, { data: { sessionId: 7 } }],
    ]),
    learner_profiles: new Map<string, unknown>([
      [courseId, { v: 'damaged', owner: otherCourse }],
      [otherCourse, { v: 'damaged', owner: '' }],
    ]),
    confirmations: new Map([[confirmation.confirmationId, null]]),
  }
  const { conversationLinks, learnerProfiles, confirmations } = bindCourseAgentRecords(
    { table: (name) => rows[name] },
    noReport,
  )
  const unknownOwner = { kind: 'unreadable', problem: 'damaged', owner: null }

  expect(conversationLinks.read(linkKey)).toStrictEqual(unknownOwner)
  expect(conversationLinks.read(anotherLink)).toStrictEqual(unknownOwner)
  expect(conversationLinks.read(wrongOwner)).toStrictEqual(unknownOwner)
  expect(conversationLinks.read(wrongSlot)).toStrictEqual(unknownOwner)
  expect(learnerProfiles.read(courseId)).toStrictEqual(unknownOwner)
  expect(learnerProfiles.read(otherCourse)).toStrictEqual(unknownOwner)
  expect(confirmations.read(confirmation.confirmationId)).toStrictEqual(unknownOwner)
})

test('rejects derived link fields and incomplete or surplus learner facts', () => {
  const key = '93e371c6-5518-4d58-bf62-3b3667e2a41f/YQAvAGIA'
  expect(parseConversationLinkRecord(key, { ...link, role: 'main' })).toBeUndefined()
  expect(parseConversationLinkRecord(key, { ...link, linkedAt: '2026-01-02' })).toBeUndefined()
  expect(parseLearnerProfileRecord(courseId, { ...profile, time: {} })).toBeUndefined()
  expect(
    parseLearnerProfileRecord(courseId, { ...profile, excludedFacts: ['interests', 'interests'] }),
  ).toBeUndefined()
  const formatLimits = { impossible: ['video'], inconvenient: [], extra: 'unsupported' }
  expect(
    parseLearnerProfileRecord(courseId, {
      ...profile,
      ownPreferences: { ...profile.ownPreferences, formatLimits },
    }),
  ).toBeUndefined()
})

test('does not recognize an unmatched or ambiguous answer as a supported confirmation', () => {
  const selection = { kind: 'sessions', sessionIds: ['other-chat'] }
  const selected = { ...confirmation, answers: [approved, selection] }
  expect(parseConfirmationRecord(confirmation.confirmationId, selected)).toStrictEqual(selected)
  for (const answers of [
    [selection],
    [approved, approved],
    [{ ...approved, approved: false }, selection],
    [approved, { ...selection, sessionIds: ['not-offered'] }],
    [approved, { ...selection, text: 'extra text' }],
  ]) {
    expect(
      parseConfirmationRecord(confirmation.confirmationId, { ...confirmation, answers }),
    ).toBeUndefined()
  }
  const wrongSubject = {
    ...damagedDecision.subject,
    basis: { ...damagedDecision.subject.basis, courseId: otherCourse },
  }
  expect(
    parseConfirmationRecord(damagedDecision.confirmationId, {
      ...damagedDecision,
      subject: wrongSubject,
    }),
  ).toBeUndefined()
  const { basis } = damagedDecision.subject
  const opaque = { table: 'diagnostics', key: otherCourse, checksum }
  const withOpaqueAddress = {
    ...damagedDecision,
    subject: {
      ...damagedDecision.subject,
      basis: { ...basis, inventory: { ...basis.inventory, rows: [opaque] } },
    },
  }
  expect(parseConfirmationRecord(damagedDecision.confirmationId, withOpaqueAddress)).toStrictEqual(
    withOpaqueAddress,
  )
  for (const inventory of [
    { ...basis.inventory, rows: [{ table: 'store_state', key: 'profile', checksum }] },
    {
      ...basis.inventory,
      rows: [{ table: 'confirmations', key: damagedDecision.confirmationId, checksum }],
    },
    { ...basis.inventory, rows: [...basis.inventory.rows, ...basis.inventory.rows] },
    { ...basis.inventory, rows: [{ table: 'learner_profiles', key: otherCourse, checksum }] },
    { ...basis.inventory, rows: [{ table: 'plan_versions', key: `${otherCourse}/1`, checksum }] },
    {
      ...basis.inventory,
      rows: [{ table: 'conversation_links', key: `${otherCourse}/YgA`, checksum }],
    },
    { ...basis.inventory, files: [{ fileId, name: '../other.blob', checksum }] },
    {
      ...basis.inventory,
      files: [{ fileId, name: `course-files/${otherCourse}/${fileId}.blob`, checksum }],
    },
  ]) {
    const subject = { ...damagedDecision.subject, basis: { ...basis, inventory } }
    expect(
      parseConfirmationRecord(damagedDecision.confirmationId, {
        ...damagedDecision,
        subject,
      }),
    ).toBeUndefined()
  }
})
