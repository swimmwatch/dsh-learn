import { expect, test } from 'vitest'

import { bindAuthoredCourseReadback } from '../../../packages/learn/src/host/authoring/storage/read-authored-course.ts'
import { bindAuthoredCourseDrafts } from '../../../packages/learn/src/host/library/index.ts'
import { bindAuthoredModuleReadback } from '../../../packages/learn/src/host/reading/index.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const moduleId = 'c0d0e35d-6390-4617-9620-48b328448a38'
const stepId = 'c0d0e35d-6390-4617-9620-48b328448a39'
const otherId = 'af81c98b-2d46-404a-86fa-2b4824490533'
const createdAt = '2026-01-02T03:04:05.000Z'
const planKey = `${courseId}/5`
const compositionKey = `${courseId}/${moduleId}/2`
const contentOwner = `${courseId}/${stepId}`
const contentKey = `${contentOwner}/4/2`
const rules = { passThreshold: 1, attemptLimit: null, countingRule: 'best' }
const pointer = { moduleId, compositionNumber: 2 }
const preferences = {
  language: 'en',
  detail: null,
  readingLanguages: [],
  exampleContext: null,
  formatLimits: null,
}
const authority = {
  courseId,
  title: 'Geometry',
  shortDescription: null,
  description: null,
  iconFileId: null,
  origin: { kind: 'created' },
  mainSessionId: null,
  lastPackageVersion: 0,
  changeNumber: 7,
  createdAt,
  creationKey: 'fixture-key',
  deletion: null,
  state: 'active',
  currentPlanVersion: 5,
  currentCompositions: [pointer],
  preferences,
  rules,
}
const plan = {
  courseId,
  planVersion: 5,
  createdAt,
  rules,
  materials: [],
  courseTexts: null,
  summary: null,
  limitations: [],
  coverage: [],
  withoutFullBase: false,
  modules: [
    {
      moduleId,
      title: 'Patterns',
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
}
const step = {
  stepId,
  stepVersion: 4,
  presentationRevision: 2,
  checkVersion: null,
  learnerActions: [],
}
const lesson = { lessonId: moduleId, title: 'Patterns', steps: [step] }
const composition = {
  ...pointer,
  courseId,
  planVersion: 5,
  createdAt,
  reason: 'proposed-change',
  operationId: null,
  lessons: [lesson],
}
const block = { blockId: 'body', modelSupplement: false, sources: [] }
const text = { ...block, kind: 'text', text: { kind: 'inline', text: 'Wrong bytes' } }
const content = {
  courseId,
  stepId,
  stepVersion: 4,
  presentationRevision: 2,
  kind: 'text',
  video: null,
  exercise: null,
  createdAt,
  checksum: `sha256:${'a'.repeat(64)}`,
  origin: { origin: 'created', source: null, changes: null, checkIsOwn: true, licence: null },
  blocks: [text],
}

const row = (data: unknown, owner = courseId) => ({ v: 1, owner, data })

function substitute(overrides: [string, unknown][]) {
  const rows = new Map<string, unknown>([
    [courseId, row(authority)],
    [planKey, row(plan)],
    [compositionKey, row(composition)],
    [contentKey, row(content, contentOwner)],
    ...overrides,
  ])
  const read = (_table: string, key: string) => rows.get(key)
  const course = bindAuthoredCourseDrafts({
    read,
    write: () => Promise.reject(new Error('Readback attempted a write')),
  })
  const readModule = bindAuthoredModuleReadback(read, (_courseId, value) => {
    if (value.kind !== 'inline') throw new Error('Unexpected file in test substitute')
    return Promise.resolve(value.text)
  })
  return bindAuthoredCourseReadback((id) => course.read(id), read, readModule)
}

test('an unpublished draft is not mistaken for an absent course', async () => {
  const read = substitute([
    [
      courseId,
      row({
        ...authority,
        state: 'draft',
        changeNumber: 0,
        currentPlanVersion: null,
        currentCompositions: [],
        preferences: null,
        rules: null,
      }),
    ],
  ])
  await expect(read(courseId)).resolves.toStrictEqual({
    kind: 'draft',
    courseId,
    creationKey: 'fixture-key',
    changeNumber: 0,
  })
})

test.each([
  ['damaged authority', [[courseId, null]], 'course', courseId, 'record-damaged'],
  ['newer plan', [[planKey, { ...row(plan), v: 2 }]], 'plan-version', planKey, 'record-newer'],
  [
    'only a later plan',
    [
      [planKey, undefined],
      [`${courseId}/6`, row({ ...plan, planVersion: 6 })],
    ],
    'plan-version',
    planKey,
    'record-damaged',
  ],
  [
    'module outside the plan',
    [[courseId, row({ ...authority, currentCompositions: [{ ...pointer, moduleId: otherId }] })]],
    'course',
    courseId,
    'record-damaged',
  ],
  [
    'only a later composition',
    [
      [compositionKey, undefined],
      [`${courseId}/${moduleId}/3`, row({ ...composition, compositionNumber: 3 })],
    ],
    'composition',
    compositionKey,
    'record-damaged',
  ],
  [
    'composition from another plan',
    [[compositionKey, row({ ...composition, planVersion: 6 })]],
    'composition',
    compositionKey,
    'record-damaged',
  ],
  [
    'multiple authored lessons',
    [
      [
        compositionKey,
        row({
          ...composition,
          lessons: [
            lesson,
            { ...lesson, lessonId: otherId, steps: [{ ...step, stepId: otherId }] },
          ],
        }),
      ],
    ],
    'composition',
    compositionKey,
    'record-damaged',
  ],
  [
    'multiple steps in an authored lesson',
    [
      [
        compositionKey,
        row({
          ...composition,
          lessons: [{ ...lesson, steps: [step, { ...step, stepId: otherId }] }],
        }),
      ],
    ],
    'composition',
    compositionKey,
    'record-damaged',
  ],
  [
    'only a later presentation',
    [
      [contentKey, undefined],
      [`${contentOwner}/4/3`, row({ ...content, presentationRevision: 3 }, contentOwner)],
    ],
    'step-version',
    contentKey,
    'record-damaged',
  ],
  [
    'an image in place of authored text',
    [
      [
        contentKey,
        row(
          {
            ...content,
            blocks: [{ ...block, kind: 'image', fileId: null, altText: '', caption: null }],
          },
          contentOwner,
        ),
      ],
    ],
    'step-version',
    contentKey,
    'record-damaged',
  ],
  [
    'multiple blocks in an authored step',
    [
      [
        contentKey,
        row({ ...content, blocks: [text, { ...text, blockId: 'extra' }] }, contentOwner),
      ],
    ],
    'step-version',
    contentKey,
    'record-damaged',
  ],
  ['changed text', [], 'step-version', contentKey, 'record-damaged'],
] satisfies [string, [string, unknown][], string, string, string][])(
  'readback refuses %s rather than returning absence or partial content',
  async (_name, rows, entity, id, reason) => {
    await expect(substitute(rows)(courseId)).rejects.toMatchObject({
      outcome: { kind: 'content-unavailable', entity, id, reason },
    })
  },
)
