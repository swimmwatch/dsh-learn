import { expect, test } from 'vitest'

import { publishCourseContent } from '../../../packages/learn/src/host/authoring/service/publish-course-content.ts'
import { createAuthoredCoursePublication } from '../../../packages/learn/src/host/authoring/storage/authored-course-publication.ts'
import { checkAuthoredCourse } from '../../../packages/learn/src/host/authoring/storage/check-authored-course.ts'
import { createCommitAuthoredCourse } from '../../../packages/learn/src/host/authoring/storage/commit-authored-course.ts'
import {
  createAuthoredStepContent,
  type createStoredText,
} from '../../../packages/learn/src/host/reading/index.ts'
import { CourseWriteQueue } from '../../../packages/learn/src/host/storage/course-write-queue.ts'
import { createGenerationFence } from '../../../packages/learn/src/host/storage/generation-fence.ts'
import { createRecordWriter } from '../../../packages/learn/src/host/storage/record-writer.ts'

type Store = Parameters<typeof createRecordWriter>[0]
type TableName = Parameters<Store['table']>[0]

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41a'
const firstId = '93e371c6-5518-4d58-bf62-3b3667e2a41b'
const unpreparedId = '93e371c6-5518-4d58-bf62-3b3667e2a41c'
const lastId = '93e371c6-5518-4d58-bf62-3b3667e2a41d'
const fileId = '93e371c6-5518-4d58-bf62-3b3667e2a41e'
const firstLesson = 'ca6f1c14-b0b7-4a2d-b506-e4a99962c381'
const firstStep = 'ca6f1c14-b0b7-4a2d-b506-e4a99962c382'
const lastLesson = 'ca6f1c14-b0b7-4a2d-b506-e4a99962c383'
const lastStep = 'ca6f1c14-b0b7-4a2d-b506-e4a99962c384'
const createdAt = '2026-01-01T00:00:00.000Z'
const shortText = 'Point'
const longText = '🪐'.repeat(2001)
const file = {
  kind: 'file',
  fileId,
  length: 2001,
  checksum: `sha256:${'a'.repeat(64)}`,
  excerpt: '🪐',
} as const
const inline = { kind: 'inline', text: shortText } as const

function plannedModule(moduleId: string, title: string, weightPercent: number) {
  return {
    moduleId,
    title,
    learnerActions: [],
    topics: [],
    prerequisites: [],
    sources: [],
    fromModelKnowledge: true,
    expectedPractice: '',
    workload: { minHours: 0, maxHours: 0 },
    weightPercent,
    maxPoints: 1,
    execution: { required: false, languages: [] },
  }
}

/**
 * Supply prepared modules in reverse plan order with an unprepared gap, so the input order
 * cannot accidentally prove that publication follows the plan.
 * @returns Synthetic publication input with independently chosen short and long text.
 */
function request(): Parameters<ReturnType<typeof createCommitAuthoredCourse>>[0]['input'] {
  return {
    courseId,
    createdAt,
    plan: {
      modules: [
        plannedModule(firstId, 'Geometry', 30),
        plannedModule(unpreparedId, 'Algebra', 30),
        plannedModule(lastId, 'Topology', 40),
      ],
      rules: { passThreshold: 1, attemptLimit: null, countingRule: 'best' },
      materials: [],
      courseTexts: null,
      summary: null,
      limitations: [],
      coverage: [],
      withoutFullBase: false,
    },
    preparedModules: [
      { moduleId: lastId, lessonId: lastLesson, stepId: lastStep, text: longText },
      { moduleId: firstId, lessonId: firstLesson, stepId: firstStep, text: shortText },
    ],
    preferences: {
      language: 'en',
      detail: null,
      readingLanguages: [],
      exampleContext: null,
      formatLimits: null,
    },
    basis: { kind: 'confirmation', confirmationId: unpreparedId, proposalId: lastId },
  }
}

/**
 * Observe row writes, file verification and notification in one trace to check the publication boundary.
 * @param options - Fault controls at distinct admission and publication points.
 * @param options.unavailableKey - Row hidden from reads to exercise missing dependent evidence.
 * @param options.acknowledgeFirstStep - Optional delay between storing the first step and acknowledging it.
 * @returns Publication seam with storage and event evidence shared by the assertions.
 */
function fixture({
  unavailableKey,
  acknowledgeFirstStep,
}: { unavailableKey?: string; acknowledgeFirstStep?: () => Promise<void> } = {}) {
  const initial = {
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
      creationKey: 'fixture-course',
      deletion: null,
    },
  }
  const rows = new Map<string, unknown>([[`courses:${courseId}`, initial]])
  const stagedFiles = new Map<string, string>()
  const events: string[] = []
  const puts: [table: TableName, key: string][] = []
  const unsupported = () => {
    throw new Error('Unexpected grouped publication table operation')
  }
  /**
   * Let the first step row exist before its acknowledgement so the test can interrupt that gap.
   * @param name - Table identity retained in the ordered write trace.
   * @returns Minimal table operations needed by the owned writer and publication preparation.
   */
  function table(name: TableName): ReturnType<Store['table']> {
    return {
      get(key) {
        const address = `${name}:${key}`
        return address === unavailableKey ? undefined : rows.get(address)
      },
      put(key, value) {
        puts.push([name, key])
        events.push(name)
        rows.set(`${name}:${key}`, value)
        if (name === 'step_contents' && key === `${courseId}/${firstStep}/1/0`)
          return acknowledgeFirstStep?.() ?? Promise.resolve()
        return Promise.resolve()
      },
      entries: unsupported,
      keys: unsupported,
      get size() {
        return unsupported()
      },
      delete: unsupported,
      deleteMany: unsupported,
      update: unsupported,
    }
  }
  // Every table in the Learn domain has string keys and unknown raw values.
  const store: Store = { table: table as Store['table'] }
  const writer = createRecordWriter(store, createGenerationFence({ kind: 'current' }), () =>
    ['plan_versions', 'compositions', 'step_contents'].map((table) => ({
      table,
      records: [],
      unreadableProfileRecords: [],
    })),
  )
  const texts: ReturnType<typeof createStoredText> = {
    write(_courseId, text) {
      if (text !== longText) return Promise.resolve({ value: inline })
      events.push('course_files')
      stagedFiles.set(fileId, text)
      return Promise.resolve({
        value: file,
        retire: () => {
          events.push('retire')
        },
      })
    },
    read(_courseId, value) {
      if (value.kind === 'inline') return Promise.resolve(value.text)
      events.push('verify-file')
      const staged = stagedFiles.get(value.fileId)
      if (staged === undefined) return Promise.reject(new Error('Missing staged fixture text'))
      return Promise.resolve(staged)
    },
  }
  const gate = { available: () => true, eligible: () => true, freeNumber: () => true }
  const prepare = createAuthoredCoursePublication(
    writer,
    texts,
    createAuthoredStepContent(writer, texts),
  )
  const queue = new CourseWriteQueue()
  const publish = publishCourseContent(
    checkAuthoredCourse(writer, gate, prepare),
    queue,
    createCommitAuthoredCourse(writer),
    () => {
      events.push('announce')
    },
  )
  return { initial, rows, events, puts, stagedFiles, publish, queue }
}

test('publishes the three-module plan and both text placements with one deciding write', async ({
  onTestFinished,
}) => {
  const { rows, events, publish, queue } = fixture()
  onTestFinished(() => queue.dispose())
  await expect(publish(request())).resolves.toEqual({ kind: 'confirmed', changeNumber: 1 })
  expect(rows.get(`plan_versions:${courseId}/1`)).toMatchObject({
    data: { modules: [{ moduleId: firstId }, { moduleId: unpreparedId }, { moduleId: lastId }] },
  })
  const pointers = [
    { moduleId: firstId, compositionNumber: 1 },
    { moduleId: lastId, compositionNumber: 1 },
  ]
  expect(rows.get(`courses:${courseId}`)).toMatchObject({
    data: { currentPlanVersion: 1, currentCompositions: pointers, changeNumber: 1 },
  })
  expect(rows.get(`course_changes:${courseId}/1`)).toMatchObject({
    data: { planVersion: 1, compositions: pointers },
  })
  for (const [moduleId, title, lessonId, stepId, text] of [
    [firstId, 'Geometry', firstLesson, firstStep, inline],
    [lastId, 'Topology', lastLesson, lastStep, file],
  ] as const) {
    expect(rows.get(`compositions:${courseId}/${moduleId}/1`)).toMatchObject({
      data: {
        planVersion: 1,
        lessons: [{ lessonId, title, steps: [{ stepId, stepVersion: 1 }] }],
      },
    })
    expect(rows.get(`step_contents:${courseId}/${stepId}/1/0`)).toMatchObject({
      data: { blocks: [{ text }] },
    })
  }
  expect(rows.get(`compositions:${courseId}/${unpreparedId}/1`)).toBeUndefined()
  expect(events).toEqual([
    'course_files',
    'verify-file',
    'step_contents',
    'step_contents',
    'retire',
    'plan_versions',
    'compositions',
    'compositions',
    'verify-file',
    'course_changes',
    'courses',
    'announce',
  ])
})

test('rejects invalid prepared identities before writing content', async ({ onTestFinished }) => {
  const { initial, rows, events, publish, queue } = fixture()
  onTestFinished(() => queue.dispose())
  const input = request()
  const [last, first] = input.preparedModules
  if (!last || !first) throw new Error('Missing prepared fixture modules')
  const refusals = [
    {
      modules: [last, { ...first, moduleId: last.moduleId }],
      message: 'Duplicate prepared module identity',
    },
    {
      modules: [last, { ...first, moduleId: fileId }],
      message: 'Prepared module is not in the authored plan',
    },
    {
      modules: [last, { ...first, stepId: last.stepId }],
      message: 'Duplicate prepared step identity',
    },
  ]
  for (const { modules, message } of refusals) {
    await expect(publish({ ...input, preparedModules: modules })).rejects.toThrow(message)
  }
  expect(events).toEqual([])
  expect([...rows.values()]).toEqual([initial])
})

test('does not publish either module when the later composition cannot be verified', async ({
  onTestFinished,
}) => {
  const lastComposition = `${courseId}/${lastId}/1`
  const { initial, rows, events, publish, queue } = fixture({
    unavailableKey: `compositions:${lastComposition}`,
  })
  onTestFinished(() => queue.dispose())
  await expect(publish(request())).rejects.toMatchObject({
    outcome: {
      kind: 'content-unavailable',
      entity: 'composition',
      id: lastComposition,
      reason: 'record-damaged',
    },
  })
  expect(rows.get(`compositions:${courseId}/${firstId}/1`)).toBeDefined()
  expect(rows.get(`compositions:${lastComposition}`)).toBeDefined()
  expect(rows.get(`courses:${courseId}`)).toEqual(initial)
  expect(events).not.toContain('course_changes')
  expect(events).not.toContain('courses')
  expect(events).not.toContain('announce')
})

test('cancellation after one step acknowledgement prevents dispatching the next step', async ({
  onTestFinished,
}) => {
  const cancellation = new AbortController()
  const stepDispatched = Promise.withResolvers<undefined>()
  const acknowledgement = Promise.withResolvers<undefined>()
  const { initial, rows, events, puts, stagedFiles, publish, queue } = fixture({
    acknowledgeFirstStep() {
      stepDispatched.resolve(undefined)
      return acknowledgement.promise
    },
  })
  onTestFinished(() => queue.dispose())
  const firstKey = `${courseId}/${firstStep}/1/0`
  const publishing = publish(request(), cancellation.signal)
  try {
    await Promise.race([stepDispatched.promise, publishing])
    expect(puts).toStrictEqual([['step_contents', firstKey]])
  } finally {
    acknowledgement.resolve(undefined)
    cancellation.abort()
  }
  await expect(publishing).resolves.toEqual({ kind: 'cancelled' })
  expect(puts).toStrictEqual([['step_contents', firstKey]])
  expect(events).toEqual(['course_files', 'verify-file', 'step_contents'])
  expect(stagedFiles.get(fileId)).toBe(longText)
  expect(rows.get(`step_contents:${firstKey}`)).toMatchObject({
    data: { blocks: [{ text: { kind: 'inline', text: 'Point' } }] },
  })
  expect([...rows.keys()]).toStrictEqual([`courses:${courseId}`, `step_contents:${firstKey}`])
  expect(rows.get(`courses:${courseId}`)).toStrictEqual(initial)
})
