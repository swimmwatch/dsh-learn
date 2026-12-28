import { expect, test, vi } from 'vitest'

import {
  createProgramService,
  type ProgramRead,
} from '../../../packages/learn/src/host/reading/service/program.ts'

type ReadProgram = (courseId: string, signal?: AbortSignal) => Promise<ProgramRead>

const courseId = '93e371c6-5518-4d58-bf62-3b3667e2a41f'
const request = { courseId }

// Failure changes reading/service/program.ts: retain the plan and an installed course's names.
test('projects the ordered plan and only published lessons while awaiting diagnosis', async () => {
  const read = vi.fn<ReadProgram>().mockResolvedValue({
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
  const read = vi.fn<ReadProgram>()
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
  const read = vi.fn<ReadProgram>().mockImplementation(() => {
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

// Failure changes program.ts for view mapping or program-progress.ts for weighted arithmetic.
test('uses stable moved step IDs and rounds weighted progress only after summing', async () => {
  const read = vi.fn<ReadProgram>().mockResolvedValue({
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

type Snapshot = Extract<ProgramRead, { kind: 'snapshot' }>
type ModuleFact = Snapshot['course']['modules'][number]
type LessonFact = NonNullable<ModuleFact['lessons']>[number]

function readProgram(modules: readonly ModuleFact[], passThreshold = 0) {
  const snapshot: Snapshot = {
    kind: 'snapshot',
    course: {
      courseId,
      title: 'Geometry',
      awaitingDiagnostic: false,
      passThreshold,
      changeNumber: 8,
      modules,
    },
  }
  return createProgramService(() => Promise.resolve(snapshot)).getProgram(request)
}

function textLesson(lessonId: string, markers: readonly boolean[]): LessonFact {
  return {
    lessonId,
    title: lessonId,
    steps: markers.map((completed, index) => ({
      stepId: `${lessonId}-${String(index + 1)}`,
      kind: 'text',
      exerciseType: null,
      completed,
      score: 0,
      maxPoints: 0,
    })),
  }
}

function prepared(moduleId: string, weightPercent: number, ...lessons: LessonFact[]): ModuleFact {
  return { moduleId, title: moduleId, weightPercent, maxPoints: 0, lessons }
}

// Failure changes reading/model/program-progress.ts: a step counts equally regardless of lesson size.
test('counts three of six steps across uneven lessons as 50 percent', async () => {
  const module = prepared(
    'triangles',
    100,
    textLesson('sides', [true]),
    textLesson('angles', [true, false, false, true, false]),
  )

  await expect(readProgram([module])).resolves.toMatchObject({
    kind: 'program',
    program: {
      modules: [
        {
          progressPercent: 50,
          completed: false,
          lessons: [
            { completedSteps: 1, totalSteps: 1, completed: true },
            { completedSteps: 2, totalSteps: 5, completed: false },
          ],
        },
      ],
    },
  })
})

// Completion failures belong to program-progress.ts; score and marker mapping belong to program.ts.
test('counts zero-point success but not positive partial points as completion', async () => {
  const practice = [
    { stepId: 'worked', completed: true, score: 7, maxPoints: 7 },
    { stepId: 'partial', completed: false, score: 3, maxPoints: 5 },
  ]
  const readWithZeroPointMarker = (completed: boolean) => {
    const facts = [...practice, { stepId: 'unscored', completed, score: 0, maxPoints: 0 }]
    const exercises = facts.map<LessonFact['steps'][number]>((fact) => ({
      ...fact,
      kind: 'exercise',
      exerciseType: 'single-choice',
    }))
    const lesson: LessonFact = {
      lessonId: 'proofs',
      title: 'Proofs',
      steps: [...textLesson('intro', [true]).steps, ...exercises],
    }
    return readProgram([{ ...prepared('triangles', 100, lesson), maxPoints: 12 }], 10)
  }

  await expect(readWithZeroPointMarker(false)).resolves.toMatchObject({
    kind: 'program',
    program: {
      metrics: { progressPercent: 50, score: 10, passed: true },
      modules: [
        {
          progressPercent: 50,
          score: 10,
          lessons: [{ completedSteps: 2, totalSteps: 4, completed: false, score: 10 }],
        },
      ],
    },
  })
  await expect(readWithZeroPointMarker(true)).resolves.toMatchObject({
    kind: 'program',
    program: {
      metrics: { progressPercent: 75, score: 10, passed: true },
      modules: [
        {
          progressPercent: 75,
          score: 10,
          lessons: [
            {
              completedSteps: 3,
              totalSteps: 4,
              completed: false,
              score: 10,
              steps: [
                { completed: true },
                { stepId: 'worked', completed: true },
                { stepId: 'partial', completed: false },
                { stepId: 'unscored', completed: true },
              ],
            },
          ],
        },
      ],
    },
  })
})

// Failure changes reading/model/program-progress.ts: add both fractional shares before flooring.
test('displays 33 percent for two of six completed steps in each equally weighted module', async () => {
  const proofs = textLesson('proofs', [false, true, false, false, true, false])
  const radius = textLesson('radius', [true, false, false, true, false, false])
  const modules = [prepared('triangles', 50, proofs), prepared('circles', 50, radius)]
  await expect(readProgram(modules)).resolves.toMatchObject({
    kind: 'program',
    program: {
      metrics: { progressPercent: 33 },
      modules: [
        {
          progressPercent: 33,
          completed: false,
          lessons: [{ completedSteps: 2, totalSteps: 6, completed: false }],
        },
        {
          progressPercent: 33,
          completed: false,
          lessons: [{ completedSteps: 2, totalSteps: 6, completed: false }],
        },
      ],
    },
  })
})

// Weighted progress belongs to program-progress.ts; retained plan metadata belongs to program.ts.
test('reports 45 percent without redistributing the unprepared module weight', async () => {
  const sides = textLesson('sides', [true, true, true, true, true])
  const radius = textLesson('radius', [true, false, true, false, true, false])
  const modules = [
    prepared('triangles', 20, sides),
    prepared('circles', 50, radius),
    { moduleId: 'lines', title: 'Lines', weightPercent: 30, maxPoints: 7, lessons: null },
  ]
  await expect(readProgram(modules)).resolves.toMatchObject({
    kind: 'program',
    program: {
      metrics: { progressPercent: 45, maxScore: 7, preparedMaxScore: 0 },
      modules: [
        { progressPercent: 100, lessons: [{ completedSteps: 5, totalSteps: 5, completed: true }] },
        { progressPercent: 50, lessons: [{ completedSteps: 3, totalSteps: 6, completed: false }] },
        {
          readiness: 'not-prepared',
          weightPercent: 30,
          maxPoints: 7,
          progressPercent: 0,
          completed: false,
          lessons: [],
        },
      ],
    },
  })
})

// Failure changes reading/model/program-progress.ts: one remaining step keeps progress below 100%.
test('displays 99 percent when one of 400 steps remains incomplete', async () => {
  const completed = Array.from({ length: 399 }, () => true)
  const lesson = textLesson('proofs', [...completed, false])
  await expect(readProgram([prepared('triangles', 100, lesson)])).resolves.toMatchObject({
    kind: 'program',
    program: {
      metrics: { progressPercent: 99 },
      modules: [{ progressPercent: 99, completed: false }],
    },
  })
})

// Failure changes reading/model/program-progress.ts: exact progress avoids floating-point loss.
test('displays 100 percent for complete modules weighted 84, 8 and 8', async () => {
  const modules = [
    prepared('triangles', 84, textLesson('sides', [true])),
    prepared('circles', 8, textLesson('radius', [true])),
    prepared('lines', 8, textLesson('segments', [true])),
  ]
  await expect(readProgram(modules)).resolves.toMatchObject({
    kind: 'program',
    program: {
      metrics: { progressPercent: 100 },
      modules: [{ completed: true }, { completed: true }, { completed: true }],
    },
  })
})
