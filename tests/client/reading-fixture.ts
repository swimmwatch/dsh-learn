import type { ProgramView, StepView } from '../../packages/learn/src/host/types.ts'

export const course = { courseId: 'course-a', title: 'Concurrency in Python' }
export const first = {
  stepId: 'first',
  position: 1,
  kind: 'text',
  exerciseType: null,
  completed: false,
} as const
export const second = { ...first, stepId: 'second', position: 2 }
export const lesson = {
  lessonId: 'lesson',
  number: '1.1',
  title: 'The lesson',
  completedSteps: 0,
  totalSteps: 2,
  score: 0,
  maxPoints: 0,
  completed: false,
  steps: [first, second],
}
export const module = {
  moduleId: 'module',
  number: '1',
  title: 'The module',
  readiness: 'prepared',
  caption: 'none',
  weightPercent: 100,
  maxPoints: 0,
  progressPercent: 0,
  score: 0,
  completed: false,
  lessons: [lesson],
} satisfies ProgramView['modules'][number]
export const program: ProgramView = {
  courseId: 'course-a',
  title: course.title,
  metrics: {
    score: 0,
    maxScore: 0,
    preparedMaxScore: 0,
    passThreshold: 0,
    progressPercent: 0,
    passed: false,
    thresholdReachable: true,
  },
  modules: [{ ...module }],
  awaitingDiagnostic: false,
  changeNumber: 1,
}
export const firstView: Extract<StepView, { kind: 'text' }> = {
  courseId: 'course-a',
  courseTitle: course.title,
  stepId: 'first',
  lesson: { ...lesson, moduleId: 'module' },
  position: 1,
  kind: 'text',
  stepVersion: 1,
  presentationRevision: 0,
  isCurrentVersion: true,
  blocks: [
    {
      kind: 'text',
      blockId: 'material',
      markdown: 'First material.',
      modelSupplement: false,
      sources: [],
    },
  ],
  completed: false,
  video: null,
  studied: null,
  exercise: null,
  next: { kind: 'step', stepId: 'second', skippedModuleTitles: [] },
}
export const secondView: Extract<StepView, { kind: 'text' }> = {
  ...firstView,
  stepId: 'second',
  position: 2,
  next: { kind: 'program' },
}
export const exerciseView: Extract<StepView, { kind: 'exercise' }> = {
  ...firstView,
  kind: 'exercise',
  studied: null,
  exercise: {
    spec: {
      form: { kind: 'text' },
      maxPoints: 1,
      grading: { kind: 'exact' },
      scoringText: 'One point.',
      successText: 'Name a cause.',
      hasVariants: false,
      origin: { origin: 'created', source: null, changes: null, checkIsOwn: true, licence: null },
    },
    checkVersion: 1,
    openTests: [],
    dataset: null,
    countingRule: 'best',
    variant: null,
    budget: { limit: null, used: 0, reserved: 0, remaining: null },
    effective: {
      points: 0,
      maxPoints: 1,
      completed: false,
      bestAttemptNumber: null,
      lastAttemptNumber: null,
      lastPoints: null,
      completedByAttemptNumber: null,
    },
    warnBeforeSubmit: false,
    draft: { state: 'none' },
    previousAnswer: null,
    lastSubmission: null,
    unreadableCount: 0,
    practice: null,
    review: null,
  },
}
