import { expect, test, vi } from 'vitest'

import { createProgramService } from '../../../packages/learn/src/host/reading/service/program.ts'

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const request = { courseId }

// Failure changes reading/service/program.ts: retain the plan and an installed course's names.
test('projects the ordered plan and only published lessons while awaiting diagnosis', async () => {
  const read = vi.fn<Parameters<typeof createProgramService>[0]>().mockResolvedValue({
    kind: 'snapshot',
    course: {
      courseId,
      title: 'Geometry',
      awaitingDiagnostic: true,
      passThreshold: 5,
      changeNumber: 7,
      modules: [
        {
          moduleId: 'module-z',
          title: 'Triangles',
          weightPercent: 40,
          maxPoints: 3,
          lessons: null,
        },
        {
          moduleId: 'module-a',
          title: 'Circles',
          weightPercent: 60,
          maxPoints: 6,
          lessons: [
            {
              lessonId: 'lesson-z',
              title: 'Radius',
              steps: [
                {
                  stepId: 'step-z',
                  kind: 'text',
                  exerciseType: null,
                  completed: false,
                  score: 0,
                  maxPoints: 0,
                },
              ],
            },
          ],
        },
      ],
    },
  })
  await expect(createProgramService(read).getProgram(request)).resolves.toStrictEqual({
    kind: 'program',
    program: {
      courseId,
      title: 'Geometry',
      awaitingDiagnostic: true,
      changeNumber: 7,
      metrics: {
        maxScore: 9,
        preparedMaxScore: 6,
        passThreshold: 5,
        score: 0,
        progressPercent: 0,
        passed: false,
        thresholdReachable: true,
      },
      modules: [
        {
          moduleId: 'module-z',
          number: '1',
          title: 'Triangles',
          readiness: 'not-prepared',
          caption: 'not-prepared',
          weightPercent: 40,
          maxPoints: 3,
          progressPercent: 0,
          score: 0,
          completed: false,
          lessons: [],
        },
        {
          moduleId: 'module-a',
          number: '2',
          title: 'Circles',
          readiness: 'prepared',
          caption: 'none',
          weightPercent: 60,
          maxPoints: 6,
          progressPercent: 0,
          score: 0,
          completed: false,
          lessons: [
            {
              lessonId: 'lesson-z',
              number: '2.1',
              title: 'Radius',
              completedSteps: 0,
              totalSteps: 1,
              score: 0,
              maxPoints: 0,
              completed: false,
              steps: [
                {
                  stepId: 'step-z',
                  position: 1,
                  kind: 'text',
                  exerciseType: null,
                  completed: false,
                },
              ],
            },
          ],
        },
      ],
    },
  })
  expect(read).toHaveBeenCalledExactlyOnceWith(courseId, undefined)
})

// Failure changes reading/service/program.ts: a malformed identifier never reaches the store.
test('refuses a noncanonical course ID before reading', async () => {
  const read = vi.fn<Parameters<typeof createProgramService>[0]>()
  await expect(
    createProgramService(read).getProgram({ courseId: 'not-an-id' }),
  ).resolves.toStrictEqual({
    kind: 'invalid-input',
    issues: [{ path: 'courseId', reason: 'format', limit: null }],
  })
  expect(read).not.toHaveBeenCalled()
})

// Failure changes reading/service/program.ts: honor both pre-read and post-read cancellation.
test('does not admit an aborted request or return an abandoned snapshot result', async () => {
  const abort = new AbortController()
  const reason = new Error('test cancellation')
  const read = vi.fn<Parameters<typeof createProgramService>[0]>().mockImplementation(() => {
    abort.abort(reason)
    return Promise.resolve({ kind: 'storage-unavailable', reason: 'not-open' })
  })
  const service = createProgramService(read)
  await expect(service.getProgram(request, AbortSignal.abort(reason))).rejects.toBe(reason)
  expect(read).not.toHaveBeenCalled()
  await expect(service.getProgram(request, abort.signal)).rejects.toBe(reason)
  expect(read).toHaveBeenCalledExactlyOnceWith(courseId, abort.signal)
  await expect(service.getProgram(request)).resolves.toStrictEqual({
    kind: 'storage-unavailable',
    reason: 'not-open',
  })
})

// Failure changes reading/service/program.ts: material steps count for progress, never points.
test('uses stable moved step IDs and rounds weighted progress only after summing', async () => {
  const read = vi.fn<Parameters<typeof createProgramService>[0]>().mockResolvedValue({
    kind: 'snapshot',
    course: {
      courseId,
      title: 'Geometry',
      awaitingDiagnostic: false,
      passThreshold: 2,
      changeNumber: 8,
      modules: [
        {
          moduleId: 'module-z',
          title: 'Triangles',
          weightPercent: 30,
          maxPoints: 4,
          lessons: [
            {
              lessonId: 'lesson-z',
              title: 'Shapes',
              steps: [
                {
                  stepId: 'moved-first',
                  kind: 'exercise',
                  exerciseType: 'single-choice',
                  completed: true,
                  score: 2,
                  maxPoints: 4,
                },
                {
                  stepId: 'was-first',
                  kind: 'text',
                  exerciseType: null,
                  completed: false,
                  score: 0,
                  maxPoints: 0,
                },
              ],
            },
            {
              lessonId: 'lesson-a',
              title: 'Proofs',
              steps: [
                {
                  stepId: 'proof',
                  kind: 'text',
                  exerciseType: null,
                  completed: false,
                  score: 9,
                  maxPoints: 10,
                },
              ],
            },
          ],
        },
        {
          moduleId: 'module-a',
          title: 'Circles',
          weightPercent: 70,
          maxPoints: 0,
          lessons: [
            {
              lessonId: 'circle',
              title: 'Radius',
              steps: [
                {
                  stepId: 'radius',
                  kind: 'video',
                  exerciseType: null,
                  completed: true,
                  score: 19,
                  maxPoints: 20,
                },
              ],
            },
          ],
        },
      ],
    },
  })
  await expect(createProgramService(read).getProgram(request)).resolves.toMatchObject({
    kind: 'program',
    program: {
      metrics: {
        score: 2,
        maxScore: 4,
        preparedMaxScore: 4,
        passThreshold: 2,
        passed: true,
        thresholdReachable: true,
        progressPercent: 80,
      },
      modules: [
        {
          progressPercent: 33,
          score: 2,
          completed: false,
          lessons: [
            {
              lessonId: 'lesson-z',
              number: '1.1',
              completedSteps: 1,
              totalSteps: 2,
              score: 2,
              maxPoints: 4,
              completed: false,
              steps: [
                {
                  stepId: 'moved-first',
                  position: 1,
                  kind: 'exercise',
                  exerciseType: 'single-choice',
                  completed: true,
                },
                {
                  stepId: 'was-first',
                  position: 2,
                  kind: 'text',
                  exerciseType: null,
                  completed: false,
                },
              ],
            },
            {
              lessonId: 'lesson-a',
              number: '1.2',
              completedSteps: 0,
              totalSteps: 1,
              score: 0,
              maxPoints: 0,
              completed: false,
            },
          ],
        },
        {
          progressPercent: 100,
          score: 0,
          completed: true,
          lessons: [
            {
              number: '2.1',
              completedSteps: 1,
              totalSteps: 1,
              score: 0,
              maxPoints: 0,
              completed: true,
            },
          ],
        },
      ],
    },
  })
})
