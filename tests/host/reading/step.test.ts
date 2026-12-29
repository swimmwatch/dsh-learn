import { expect, test, vi } from 'vitest'

import { createStepService } from '../../../packages/learn/src/host/reading/service/step.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const stepId = '93e371c6-5518-4d58-bf62-3b3667e2a41e'
const request = { courseId, stepId }

function fixture() {
  const read = vi.fn<Parameters<typeof createStepService>[0]['read']>()
  const projectSource = vi.fn(() => 'source')
  const projectFile = vi.fn(() => 'file')
  return { read, projectSource, projectFile }
}

// A failure changes reading/service/step.ts.
test.each([
  [{ ...request, courseId: 'wrong' }, 'courseId', 'format', null],
  [{ ...request, stepId: 'wrong' }, 'stepId', 'format', null],
  [{ ...request, presentationRevision: 0 }, 'stepVersion', 'required', null],
  [{ ...request, stepVersion: 0 }, 'stepVersion', 'too-small', 1],
  [{ ...request, stepVersion: 1.5 }, 'stepVersion', 'not-integer', null],
  [{ ...request, stepVersion: 9007199254740992 }, 'stepVersion', 'too-large', 9007199254740991],
  [
    { ...request, stepVersion: 1, presentationRevision: -1 },
    'presentationRevision',
    'too-small',
    0,
  ],
] as const)(
  'rejects invalid step request %j before touching the store',
  async (input, path, reason, limit) => {
    const ports = fixture()
    await expect(createStepService(ports).getStep(input)).resolves.toEqual({
      kind: 'invalid-input',
      issues: [{ path, reason, limit }],
    })
    expect(ports.read).not.toHaveBeenCalled()
  },
)

const sourceRef = {
  materialId: stepId,
  materialVersion: 3,
  resultNumber: 1,
  locator: { kind: 'page', label: 'page 7', start: 7, end: 7 },
  fragmentKind: 'derived',
} as const

// A failure changes reading/service/step.ts, not the injected projections.
test('projects full material and keeps a recorded image distinct from an absent image', async () => {
  const ports = fixture()
  const image = {
    kind: 'image',
    fileId: stepId,
    blockId: 'diagram',
    altText: 'Triangle',
    caption: 'Figure 1',
    modelSupplement: false,
    sources: [],
  } as const
  ports.read.mockResolvedValue({
    kind: 'snapshot',
    authority: { courseId, changeNumber: 7 },
    courseTitle: 'Geometry',
    stepVersion: 2,
    presentationRevision: 0,
    current: undefined,
    studied: null,
    blocks: [
      {
        kind: 'text',
        blockId: 'body',
        markdown: '# Full text',
        modelSupplement: true,
        sources: [sourceRef],
      },
      { ...image, sources: [] },
      { ...image, blockId: 'missing', fileId: null, sources: [] },
    ],
  })
  await expect(createStepService(ports).getStep({ ...request, stepVersion: 2 })).resolves.toEqual({
    kind: 'step',
    step: {
      courseId,
      courseTitle: 'Geometry',
      stepId,
      stepVersion: 2,
      presentationRevision: 0,
      kind: 'text',
      isCurrentVersion: false,
      position: null,
      lesson: null,
      next: { kind: 'program' },
      completed: false,
      studied: null,
      video: null,
      exercise: null,
      blocks: [
        {
          kind: 'text',
          blockId: 'body',
          markdown: '# Full text',
          modelSupplement: true,
          sources: ['source'],
        },
        {
          kind: 'image',
          blockId: 'diagram',
          file: 'file',
          altText: 'Triangle',
          caption: 'Figure 1',
          modelSupplement: false,
          sources: [],
        },
        {
          kind: 'image',
          blockId: 'missing',
          file: null,
          altText: 'Triangle',
          caption: 'Figure 1',
          modelSupplement: false,
          sources: [],
        },
      ],
    },
  })
})

// Failure changes reading/service/step.ts: a failed projection must not release its read scope early.
test('no source projection outlives a failed step read', async () => {
  const ports = fixture()
  ports.read.mockResolvedValue({
    kind: 'snapshot',
    authority: { courseId, changeNumber: 7 },
    courseTitle: 'Geometry',
    stepVersion: 2,
    presentationRevision: 0,
    current: undefined,
    studied: null,
    blocks: [
      {
        kind: 'text',
        blockId: 'body',
        markdown: 'Full text',
        modelSupplement: false,
        sources: [sourceRef, { ...sourceRef, materialId: courseId }],
      },
    ],
  })
  const failing = Promise.withResolvers<string>()
  const sibling = Promise.withResolvers<string>()
  const failure = new Error('Excerpt read failed')
  let pendingSibling = false
  const projectSource = async (_authority: unknown, ref: { materialId: string }) => {
    if (ref.materialId === stepId) return failing.promise
    pendingSibling = true
    try {
      return await sibling.promise
    } finally {
      pendingSibling = false
    }
  }
  const completed = createStepService({ ...ports, projectSource }).getStep(request)
  const rejected = completed.catch((error: unknown) => ({ error, pendingSibling }))
  failing.reject(failure)
  // Allow any eager peer to start and any fail-fast projection to leave the read scope.
  await new Promise<void>((resolve) => setImmediate(resolve))
  sibling.resolve('other source')
  await expect(rejected).resolves.toEqual({ error: failure, pendingSibling: false })
})

// Failure changes reading/service/step.ts: a formatting revision is not a semantic version.
test('withholds current navigation and mark from older formatting of the same version', async () => {
  const ports = fixture()
  ports.read.mockResolvedValue({
    kind: 'snapshot',
    authority: { courseId, changeNumber: 7 },
    courseTitle: 'Geometry',
    stepVersion: 2,
    presentationRevision: 0,
    studied: null,
    current: {
      step: {
        stepId,
        stepVersion: 2,
        presentationRevision: 1,
        checkVersion: null,
        learnerActions: [],
      },
      lesson: { moduleId: courseId, lessonId: courseId, title: 'Geometry', number: '1.1' },
      position: 2,
      next: { kind: 'step', stepId: courseId, skippedModuleTitles: [] },
    },
    blocks: [
      {
        kind: 'text',
        blockId: 'old',
        markdown: 'Earlier layout',
        modelSupplement: false,
        sources: [],
      },
    ],
  })
  await expect(
    createStepService(ports).getStep({ ...request, stepVersion: 2, presentationRevision: 0 }),
  ).resolves.toMatchObject({
    kind: 'step',
    step: {
      isCurrentVersion: true,
      position: 2,
      next: { kind: 'program' },
      completed: false,
      studied: null,
    },
  })
})

// Failure changes reading/service/step.ts: a late read must not leave the service as a success.
test('stops an aborted read before calling the projections', async () => {
  const ports = fixture()
  const controller = new AbortController()
  const cancellation = new Error('test cancellation')
  ports.read.mockImplementation(() => {
    controller.abort(cancellation)
    return Promise.resolve({ kind: 'course-not-found', courseId })
  })
  await expect(createStepService(ports).getStep(request, controller.signal)).rejects.toBe(
    cancellation,
  )
  expect(ports.projectSource).not.toHaveBeenCalled()
  expect(ports.projectFile).not.toHaveBeenCalled()
})
