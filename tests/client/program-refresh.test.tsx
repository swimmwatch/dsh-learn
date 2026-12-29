import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type {
  LibraryRemote,
  ProgramRemote,
  ProgramReply,
} from '../../packages/learn/src/client/host-types.ts'
import { apply } from '../../packages/learn/src/client/index.ts'
import { LibraryWindow } from '../../packages/learn/src/client/library/window.ts'
import type { ProgramView } from '../../packages/learn/src/host/types.ts'
import { mountPlugin, noRecentItems, normalPage, type ProgramRead } from './mounted-panel.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('./native-primitives.ts')
  return loadNativePrimitives(importActual)
})

const course = {
  courseId: 'course-a',
  title: 'Concurrency',
  metrics: {
    score: 0,
    maxScore: 0,
    preparedMaxScore: 0,
    passThreshold: 0,
    progressPercent: 0,
    passed: false,
    thresholdReachable: true,
  },
}
const firstStep = {
  stepId: 'first',
  position: 1,
  kind: 'text',
  exerciseType: null,
  completed: false,
} as const
const secondStep = { ...firstStep, stepId: 'second', position: 2 }
const lesson = {
  lessonId: 'later-lesson',
  number: '3.1',
  title: 'Later lesson',
  completedSteps: 0,
  totalSteps: 2,
  score: 0,
  maxPoints: 0,
  completed: false,
  steps: [firstStep, secondStep],
} satisfies ProgramView['modules'][number]['lessons'][number]
const laterModule = {
  moduleId: 'later-module',
  number: '3',
  title: 'Later module',
  readiness: 'prepared',
  caption: 'none',
  weightPercent: 50,
  maxPoints: 0,
  progressPercent: 0,
  score: 0,
  completed: false,
  lessons: [lesson],
} satisfies ProgramView['modules'][number]
const view: ProgramView = {
  ...course,
  modules: [laterModule],
  awaitingDiagnostic: false,
  changeNumber: 8,
}
const ready = (program = view) => ({ ok: true, value: program }) as const
const refusal = (code: string) => ({ ok: false, error: { code } }) as const
const programLessonName = /^3\.1 Later lesson(?: |$)/u

const windows: LibraryWindow[] = []
const disposals: (() => Promise<void>)[] = []
afterEach(async () => {
  cleanup()
  vi.useRealTimers()
  for (const window of windows.splice(0)) window.dispose()
  for (const dispose of disposals.splice(0)) await dispose()
  vi.restoreAllMocks()
})

function fixture(failList = false) {
  const pending: PromiseWithResolvers<ProgramReply>[] = []
  const getProgram = vi.fn<ProgramRemote['getProgram']>(() => {
    const reply = Promise.withResolvers<ProgramReply>()
    pending.push(reply)
    return reply.promise
  })
  const listCourses = vi.fn<LibraryRemote['listCourses']>((request) => {
    if (failList) return Promise.reject(new Error('Local list binding failure'))
    return Promise.resolve(request.hasActivity ? noRecentItems : { ok: true, value: normalPage })
  })
  const window = new LibraryWindow({ listCourses, getCourse: vi.fn(), getProgram }, document)
  windows.push(window)
  const snapshot = window.getSnapshot
  async function answer(index: number, reply: ProgramReply) {
    const call = pending[index]
    if (!call) throw new Error('Expected program read')
    call.resolve(reply)
    await call.promise
    await Promise.resolve()
  }
  return { window, snapshot, getProgram, listCourses, answer }
}

// Failure changes library/window.ts: matching invalidation, recovery and version/intent ordering.
test('only the current request refreshes the open tree and keeps the selected step', async () => {
  const { window, snapshot, answer, getProgram } = fixture()
  window.openProgram(course)
  await answer(0, ready())
  window.selectLesson('later-module', 'later-lesson')
  window.selectStep('second')
  window.onChange({ kind: 'invalidated', courseId: 'another-course' })
  window.onChange({ kind: 'invalidated', removed: 'another-course' })
  window.onChange({ kind: 'opened', resumed: true })
  expect(getProgram).toHaveBeenCalledTimes(1)

  window.onChange({ kind: 'invalidated', courseId: 'course-a' })
  expect(snapshot().program).toMatchObject({
    result: { kind: 'ready', program: { changeNumber: 8 } },
    target: { stepId: 'second' },
    pending: true,
  })
  window.onChange({ kind: 'opened', resumed: false })
  expect(getProgram.mock.calls[1]?.[1].aborted).toBe(true)
  window.selectStep('first')
  expect(snapshot().program?.target?.stepId).toBe('second')
  await answer(2, ready({ ...view, title: 'New caption', changeNumber: 8 }))
  await answer(1, ready({ ...view, title: 'Obsolete request', changeNumber: 8 }))
  window.onChange({ kind: 'preparation', courseId: 'course-a' })
  await answer(3, ready({ ...view, title: 'Older tree', changeNumber: 7 }))
  expect(snapshot().program).toMatchObject({
    result: { kind: 'ready', program: { title: 'New caption', changeNumber: 8 } },
    target: { stepId: 'first' },
  })
  expect(snapshot().program?.refreshFailure).toBeUndefined()
  expect(getProgram.mock.calls.map(([request]) => request)).toEqual([
    { courseId: 'course-a' },
    { courseId: 'course-a' },
    { courseId: 'course-a' },
    { courseId: 'course-a' },
  ])
})

// Failure changes reading/api.ts or library/window.ts: an accepted notice survives unary carrier loss.
test.each(['reply before waiting', 'waiting before reply', 'opening before reply'] as const)(
  'resumed watch recovers an interrupted selected-program read once (%s)',
  async (order) => {
    const { window, snapshot, answer, getProgram, listCourses } = fixture()
    window.onChange({ kind: 'opened', resumed: false })
    window.openProgram(course)
    await answer(0, ready())
    window.selectLesson('later-module', 'later-lesson')
    window.selectStep('second')

    window.onChange({ kind: 'preparation', courseId: 'course-a' })
    const failRead = () => answer(1, refusal('gateway/internal'))
    if (order === 'reply before waiting') await failRead()
    window.onChange({ kind: 'waiting' })
    if (order === 'waiting before reply') await failRead()
    expect(snapshot().program?.target?.stepId).toBe('second')
    expect(getProgram).toHaveBeenCalledTimes(2)
    window.onChange({ kind: 'opened', resumed: true })
    if (order === 'opening before reply') await failRead()
    expect(snapshot().program).toMatchObject({ pending: true, target: { stepId: 'second' } })
    expect(getProgram.mock.calls[2]?.[0]).toEqual({ courseId: 'course-a' })
    await answer(2, ready({ ...view, title: 'Recovered program', changeNumber: 9 }))
    expect(snapshot().program).toMatchObject({
      course: { title: 'Recovered program' },
      pending: false,
      target: { stepId: 'second' },
    })
    expect(snapshot().program?.refreshFailure).toBeUndefined()
    window.onChange({ kind: 'waiting' })
    window.onChange({ kind: 'opened', resumed: true })
    expect(getProgram).toHaveBeenCalledTimes(3)
    expect(listCourses).not.toHaveBeenCalled()
  },
)

// Failure changes library/window.ts: publication changes lesson availability without reopening the frame.
test('preparation adds an available lesson while the current step is retained', async () => {
  const { window, snapshot, answer, getProgram } = fixture()
  const planned: ProgramView['modules'][number] = {
    ...laterModule,
    moduleId: 'future',
    number: '4',
    readiness: 'not-prepared',
    caption: 'not-prepared',
    lessons: [],
  }
  const future = {
    ...laterModule,
    moduleId: 'future',
    number: '4',
    lessons: [
      {
        ...lesson,
        lessonId: 'future-lesson',
        number: '4.1',
        steps: [{ ...firstStep, stepId: 'future-step' }],
      },
    ],
  }
  window.openProgram(course)
  await answer(0, ready({ ...view, modules: [laterModule, planned] }))
  window.selectLesson('future', 'future-lesson')
  expect(snapshot().programNotice).toBe('target-unavailable')
  expect(snapshot().program?.refreshFailure).toBeUndefined()
  await answer(1, ready({ ...view, modules: [laterModule, planned] }))
  window.selectLesson('later-module', 'later-lesson')
  window.selectStep('second')
  window.onChange({ kind: 'preparation', courseId: 'course-a' })
  await answer(2, ready({ ...view, changeNumber: 9, modules: [laterModule, future] }))
  expect(snapshot().program?.target?.stepId).toBe('second')
  window.selectLesson('future', 'future-lesson')
  expect(snapshot().program?.target?.stepId).toBe('future-step')
  expect(getProgram).toHaveBeenCalledTimes(3)
})

// Failure changes library/window.ts: a failure belongs to the outline, not the current step.
test('outline storage failure retries the same course without restarting the current lesson', async () => {
  const { window, snapshot, answer, getProgram } = fixture()
  window.openProgram(course)
  await answer(0, ready())
  window.selectLesson('later-module', 'later-lesson')
  window.selectStep('second')
  window.setOutlineOpen('overlay', true)
  window.onChange({ kind: 'invalidated', courseId: 'course-a' })
  await answer(1, refusal('dsh-learn/storage-unavailable'))
  expect(snapshot().program).toMatchObject({
    refreshFailure: { kind: 'retryable' },
    result: { kind: 'ready', program: view },
    target: { stepId: 'second' },
  })
  window.setOutlineOpen('overlay', false)
  window.setOutlineOpen('overlay', true)
  expect(getProgram).toHaveBeenCalledTimes(2)
  window.retryProgram()
  expect(getProgram.mock.calls[2]?.[0]).toEqual({ courseId: 'course-a' })
  expect(snapshot().program).toMatchObject({ pending: true, refreshFailure: { kind: 'retryable' } })
  window.selectStep('first')
  await answer(2, ready({ ...view, title: 'Older tree', changeNumber: 7 }))
  expect(snapshot().program).toMatchObject({
    pending: false,
    refreshFailure: { kind: 'retryable' },
    result: { kind: 'ready', program: view },
    target: { stepId: 'second' },
  })
  window.retryProgram()
  await answer(3, ready({ ...view, title: 'Current tree' }))
  expect(snapshot().program?.refreshFailure).toBeUndefined()
  expect(snapshot().program?.course.title).toBe('Current tree')
  expect(snapshot().program?.target).toMatchObject({
    lesson: { lessonId: 'later-lesson' },
    stepId: 'second',
  })
})

// Failure changes library/window.ts: a program-page failure does not reset its version floor.
test('a program retry rejects an older response after failure and accepts the current version', async () => {
  const { window, snapshot, answer, getProgram } = fixture()
  window.openProgram(course)
  await answer(0, ready())
  window.onChange({ kind: 'preparation', courseId: 'course-a' })
  await answer(1, refusal('dsh-learn/storage-unavailable'))
  window.retryProgram()
  window.retryProgram()
  expect(getProgram).toHaveBeenCalledTimes(3)
  expect(snapshot().program).toMatchObject({ pending: true, refreshFailure: { kind: 'retryable' } })
  await answer(2, ready({ ...view, title: 'Older tree', changeNumber: 7 }))
  expect(snapshot().program).toMatchObject({
    course: { title: 'Concurrency' },
    result: { kind: 'ready', program: view },
    refreshFailure: { kind: 'retryable' },
    target: null,
  })
  window.retryProgram()
  expect(getProgram.mock.calls[3]?.[0]).toEqual({ courseId: 'course-a' })
  await answer(3, ready({ ...view, title: 'Current tree' }))
  expect(snapshot().program?.result).toMatchObject({
    kind: 'ready',
    program: { title: 'Current tree', changeNumber: 8 },
  })
})

// Failure changes library/window.ts: unrecoverable outline errors do not acquire a retry.
test.each([
  ['dsh-learn/content-unavailable', 'unreadable'],
  ['gateway/internal', 'failed'],
  ['dsh-learn/invalid-input', 'failed'],
])('an outline failure %s is local and is refreshed by a later event', async (code, state) => {
  const { window, snapshot, answer, getProgram } = fixture()
  window.openProgram(course)
  await answer(0, ready())
  window.selectLesson('later-module', 'later-lesson')
  window.onChange({ kind: 'preparation', courseId: 'course-a' })
  await answer(1, refusal(code))
  expect(snapshot().program).toMatchObject({
    refreshFailure: { kind: state },
    target: { stepId: 'first' },
  })
  window.retryProgram()
  window.onChange({ kind: 'opened', resumed: true })
  expect(getProgram).toHaveBeenCalledTimes(2)
  window.onChange({ kind: 'opened', resumed: false })
  await answer(2, ready())
  expect(snapshot().program?.refreshFailure).toBeUndefined()
})

// Failure changes library/window.ts: reconcile identities against the latest tree, not ordinal numbers.
test('reorder updates the open marker ordinals and vanished targets never replace it', async () => {
  const { window, snapshot, answer, getProgram } = fixture()
  window.openProgram(course)
  await answer(0, ready())
  window.selectLesson('later-module', 'later-lesson')
  window.selectStep('second')
  window.onChange({ kind: 'preparation', courseId: 'course-a' })
  const reordered = {
    ...lesson,
    number: '1.1',
    steps: [
      { ...secondStep, position: 1 },
      { ...firstStep, position: 2 },
    ],
  }
  await answer(
    1,
    ready({ ...view, changeNumber: 9, modules: [{ ...laterModule, lessons: [reordered] }] }),
  )
  expect(snapshot().program?.target).toMatchObject({
    stepId: 'second',
    lesson: {
      number: '1.1',
      steps: [
        { stepId: 'second', position: 1 },
        { stepId: 'first', position: 2 },
      ],
    },
  })
  window.onChange({ kind: 'invalidated', courseId: 'course-a' })
  const removed = { ...view, changeNumber: 10, modules: [] }
  await answer(2, ready(removed))
  expect(snapshot().program?.target?.stepId).toBe('second')
  expect(snapshot().programNotice).toBe('target-unavailable')
  window.selectStep('first')
  expect(snapshot().program?.target?.stepId).toBe('second')
  window.selectLesson('later-module', 'later-lesson')
  expect(snapshot().programNotice).toBe('target-unavailable')
  await answer(3, ready(removed))
  expect(getProgram).toHaveBeenCalledTimes(5)
  await answer(4, ready({ ...view, changeNumber: 11 }))
  window.selectStep('first')
  expect(snapshot().program?.target?.stepId).toBe('first')
  expect(snapshot().programNotice).toBeUndefined()
})

// Failure changes library/window.ts: a click on the previous tree waits for the current response.
test.each(['lesson', 'marker'] as const)(
  'a stale %s clicked during refresh never replaces the reading step',
  async (kind) => {
    const { window, snapshot, answer, getProgram } = fixture()
    const otherLesson = { ...lesson, lessonId: 'other', steps: [{ ...firstStep, stepId: 'other' }] }
    const before = { ...view, modules: [{ ...laterModule, lessons: [lesson, otherLesson] }] }
    const surviving = { ...lesson, steps: [firstStep], totalSteps: 1 }
    const after = {
      ...view,
      changeNumber: 9,
      modules: [{ ...laterModule, lessons: [surviving] }],
    }
    window.openProgram(course)
    await answer(0, ready(before))
    window.selectLesson('later-module', 'later-lesson')
    window.onChange({ kind: 'preparation', courseId: 'course-a' })
    if (kind === 'lesson') window.selectLesson('later-module', 'other')
    else window.selectStep('second')
    expect(snapshot().program?.target?.stepId).toBe('first')
    expect(snapshot().programNotice).toBeUndefined()
    await answer(1, ready(after))
    expect(snapshot().program?.target?.stepId).toBe('first')
    expect(snapshot().programNotice).toBe('target-unavailable')
    expect(getProgram).toHaveBeenCalledTimes(3)
    await answer(2, ready(after))
    expect(snapshot().program?.target?.stepId).toBe('first')
    expect(getProgram).toHaveBeenCalledTimes(3)
  },
)

// Failure changes library/window.ts: a failed invalidation leaves visible targets unverified.
test.each([
  { kind: 'marker', survives: false, code: 'dsh-learn/storage-unavailable' },
  { kind: 'lesson', survives: true, code: 'gateway/internal' },
])(
  'a different $kind waits for verification after a failed invalidation',
  async ({ kind, survives, code }) => {
    const { window, snapshot, answer, getProgram } = fixture()
    const otherLesson = { ...lesson, lessonId: 'other', steps: [{ ...firstStep, stepId: 'other' }] }
    const before = { ...view, modules: [{ ...laterModule, lessons: [lesson, otherLesson] }] }
    window.openProgram(course)
    await answer(0, ready(before))
    window.selectLesson('later-module', 'later-lesson')
    window.onChange({ kind: 'preparation', courseId: 'course-a' })
    await answer(1, refusal(code))

    window.selectStep('first')
    expect(getProgram).toHaveBeenCalledTimes(2)
    if (kind === 'lesson') window.selectLesson('later-module', 'other')
    else window.selectStep('second')
    expect(snapshot().program).toMatchObject({ pending: true, target: { stepId: 'first' } })
    expect(getProgram.mock.calls[2]?.[0]).toEqual({ courseId: 'course-a' })
    const surviving = { ...lesson, steps: [firstStep], totalSteps: 1 }
    const after = { ...view, changeNumber: 9, modules: [{ ...laterModule, lessons: [surviving] }] }
    await answer(2, ready(survives ? before : after))
    expect(snapshot().program?.target?.stepId).toBe(survives ? 'other' : 'first')
    expect(snapshot().programNotice).toBe(survives ? undefined : 'target-unavailable')
    expect(getProgram).toHaveBeenCalledTimes(3)
  },
)

// Failure changes library/window.ts: close refused or removed courses and refresh the selected list.
test.each([
  ['course-not-found', 'missing'],
  ['course-deleting', 'deleting'],
  ['removed-event', 'missing'],
])(
  'a current %s returns to the refreshed library without an obsolete error',
  async (cause, notice) => {
    const { window, snapshot, answer, getProgram, listCourses } = fixture()
    window.attachCopy({})
    window.setView('all')
    window.setSearch('concurrency')
    window.onChange({ kind: 'opened', resumed: false })
    await vi.waitFor(() => {
      expect(snapshot().result.kind).toBe('ready')
    })
    window.openProgram(course)
    await answer(0, ready())
    window.selectLesson('later-module', 'later-lesson')
    window.onChange({ kind: 'preparation', courseId: 'course-a' })
    if (cause === 'removed-event') {
      window.onChange({ kind: 'invalidated', removed: 'course-a' })
      expect(getProgram.mock.calls[1]?.[1].aborted).toBe(true)
      await answer(1, refusal('dsh-learn/course-deleting'))
    } else {
      await answer(1, refusal(`dsh-learn/${cause}`))
    }
    expect(snapshot()).toMatchObject({
      program: null,
      programNotice: notice,
      selection: { courseId: null },
    })
    expect(listCourses.mock.calls.map(([request]) => request)).toEqual([
      { search: 'concurrency', offset: 0 },
      { search: 'concurrency', offset: 0 },
    ])
    window.openProgram({ ...course, courseId: 'course-b' })
    expect(snapshot().programNotice).toBeUndefined()
  },
)

// Failure changes library/window.ts: a local list fault must not mask removal of an open program.
test('a fatal library read does not silence program activity or removal', async () => {
  const { window, snapshot, answer, getProgram, listCourses } = fixture(true)
  window.attachCopy({})
  window.openProgram(course)
  window.onChange({ kind: 'opened', resumed: false })
  await answer(1, ready())
  await vi.waitFor(() => {
    expect(snapshot().result.kind).toBe('fatal')
  })
  window.onChange({ kind: 'opened', resumed: false })
  await answer(2, ready())
  window.onChange({ kind: 'preparation', courseId: 'course-a' })
  window.onChange({ kind: 'invalidated', removed: 'course-a' })
  expect(getProgram.mock.calls[3]?.[1].aborted).toBe(true)
  expect(snapshot()).toMatchObject({ program: null, programNotice: 'missing' })
  expect(listCourses).toHaveBeenCalledTimes(1)
})

// Failure changes the shared read or panel.tsx: the late diagnostic is shown only in the initiating copy without moving Chat focus.
test('one mounted stream delivers selected-course preparation and diagnostic changes to both copies', async () => {
  const held = Promise.withResolvers<ProgramReply>()
  const diagnostic = { ...view, awaitingDiagnostic: true, changeNumber: 9 }
  const updated = { ...view, changeNumber: 10 }
  const program = vi
    .fn<ProgramRead>()
    .mockReturnValueOnce(ready())
    .mockReturnValueOnce(held.promise)
    .mockReturnValueOnce(ready(updated))
  const mounted = await mountPlugin(apply, { language: 'en', program })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const first = within(
    render(
      <>
        <button>Chat</button>
        <Copy visible />
      </>,
    ).container,
  )
  const second = within(render(<Copy visible />).container)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  fireEvent.click(first.getByRole('button', { name: 'Concurrency in Python' }))
  await act(() => {
    fireEvent.click(first.getByRole('button', { name: 'Content' }))
    return Promise.resolve()
  })
  await act(() => {
    mounted.open({
      topic: 'preparation',
      cursor: { epoch: 'one', sequence: 1 },
      courseId: 'course-a',
    })
    return Promise.resolve()
  })
  const lesson = first.getByRole('button', { name: programLessonName })
  lesson.focus()
  fireEvent.click(lesson, { detail: 0 })
  expect(first.getByRole('heading', { name: 'Course program' })).toBeDefined()
  const chat = first.getByRole('button', { name: 'Chat' })
  chat.focus()
  await act(() => {
    held.resolve(ready(diagnostic))
    return held.promise
  })
  const instruction =
    'To open the lessons, answer a few short questions in DSH chat. “I don’t know” is an answer too. Write to the agent: “Continue the diagnosis for the course Concurrency”'
  expect(first.getByText(instruction).closest('li')).toBe(lesson.closest('li'))
  expect(second.queryByText(instruction)).toBeNull()
  expect(document.activeElement).toBe(chat)
  await act(() => {
    mounted.open({
      topic: 'preparation',
      cursor: { epoch: 'one', sequence: 2 },
      courseId: 'another-course',
    })
    mounted.open({
      topic: 'lessons-opened',
      cursor: { epoch: 'one', sequence: 3 },
      courseId: 'course-a',
    })
    return Promise.resolve()
  })
  fireEvent.click(second.getByRole('button', { name: programLessonName }))
  expect(first.getByRole('heading', { name: /Later lesson/ })).toBeDefined()
  expect(second.getByRole('heading', { name: /Later lesson/ })).toBeDefined()
  expect(mounted.rawRequests).toEqual([{ after: null }])
  expect(mounted.programRequests).toEqual([
    { courseId: 'course-a' },
    { courseId: 'course-a' },
    { courseId: 'course-a' },
  ])
  expect(mounted.calls).toEqual([
    'accept',
    'list',
    'list',
    'program',
    'program',
    'program',
    'list',
    'list',
  ])
})

// Failure changes index.ts or library/window.ts: opening a marker affects only that window's copies.
test('open steps are shared by copies of one window but independent between windows', async () => {
  const left = await mountPlugin(apply, { language: 'en', program: () => ready() })
  disposals.push(left.dispose)
  const right = await mountPlugin(apply, { language: 'en', program: () => ready() })
  disposals.push(right.dispose)
  const Left = left.tab.component
  const Right = right.tab.component
  const first = within(render(<Left visible />).container)
  const copy = within(render(<Left visible />).container)
  const other = within(render(<Right visible />).container)
  await act(() => {
    left.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    right.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  fireEvent.click(first.getByRole('button', { name: 'Concurrency in Python' }))
  fireEvent.click(other.getByRole('button', { name: 'Concurrency in Python' }))
  await act(() => {
    fireEvent.click(first.getByRole('button', { name: 'Content' }))
    fireEvent.click(other.getByRole('button', { name: 'Content' }))
    return Promise.resolve()
  })
  fireEvent.click(first.getByRole('button', { name: programLessonName }))
  fireEvent.click(other.getByRole('button', { name: programLessonName }))
  const firstPane = first.getByRole('region', { name: 'Courses' })
  const copyPane = copy.getByRole('region', { name: 'Courses' })
  firstPane.scrollTop = 137
  copyPane.scrollTop = 64
  fireEvent.click(copy.getByRole('button', { name: 'Step 2 of 2, text, not completed' }))
  expect(firstPane.scrollTop).toBe(0)
  expect(copyPane.scrollTop).toBe(0)
  const second = 'Step 2 of 2, text, current, not completed'
  expect(first.getByRole('button', { name: second }).getAttribute('aria-current')).toBe('step')
  expect(copy.getByRole('button', { name: second }).getAttribute('aria-current')).toBe('step')
  const otherMarker = other.getByRole('button', {
    name: 'Step 1 of 2, text, current, not completed',
  })
  expect(otherMarker.getAttribute('aria-current')).toBe('step')
  for (const window of [left, right]) {
    expect(window.rawRequests).toEqual([{ after: null }])
    expect(window.programRequests).toEqual([{ courseId: 'course-a' }])
  }
})

// Failure changes watch-changes.ts, library/window.ts or reading/outline.tsx: the mounted retry recovers read-only.
test('a streamed outline failure retries the same course and recovers the current lesson and marker', async () => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1440)
  const retryReply = Promise.withResolvers<ProgramReply>()
  const program = vi
    .fn<ProgramRead>()
    .mockReturnValueOnce(ready())
    .mockReturnValueOnce(refusal('dsh-learn/storage-unavailable'))
    .mockReturnValueOnce(retryReply.promise)
  const mounted = await mountPlugin(apply, { language: 'en', program })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const pane = within(render(<Copy visible />).container)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  fireEvent.click(pane.getByRole('button', { name: 'Concurrency in Python' }))
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: 'Content' }))
    return Promise.resolve()
  })
  fireEvent.click(pane.getByRole('button', { name: programLessonName }))
  fireEvent.click(pane.getByRole('button', { name: 'Step 2 of 2, text, not completed' }))
  const markerName = 'Step 2 of 2, text, current, not completed'
  const marker = pane.getByRole('button', { name: markerName })
  const frameHeading = pane.getByRole('heading', { name: 'Later lesson' })
  const outlineNavigation = pane.getByRole('navigation', { name: 'Course outline' })
  const outline = within(outlineNavigation)
  const currentLesson = () => outline.getByRole('button', { name: '3.1 Later lesson' })
  expect(currentLesson().getAttribute('aria-current')).toBe('page')

  await act(() => {
    mounted.open({
      topic: 'preparation',
      cursor: { epoch: 'one', sequence: 1 },
      courseId: 'course-a',
    })
    return Promise.resolve()
  })
  expect(outline.getByRole('heading', { name: 'Could not load lessons' })).toBeDefined()
  expect(outline.queryByRole('button', { name: '3.1 Later lesson' })).toBeNull()
  expect(pane.getByRole('heading', { name: 'Later lesson' })).toBe(frameHeading)
  expect(pane.getByRole('button', { name: markerName })).toBe(marker)

  const retry = outline.getByRole('button', { name: 'Retry loading' })
  expect(retry).toHaveProperty('disabled', false)
  retry.focus()
  expect(document.activeElement).toBe(retry)
  fireEvent.click(retry)
  expect(document.activeElement).toBe(outlineNavigation)
  marker.focus()
  expect(outline.getByRole('button', { name: 'Retry loading' })).toBe(retry)
  expect(retry).toHaveProperty('disabled', true)
  expect(pane.queryByText('Loading lessons…')).toBeNull()
  expect(outline.getByRole('heading', { name: 'Could not load lessons' })).toBeDefined()
  expect(pane.getByRole('button', { name: markerName })).toBe(marker)
  await act(async () => {
    fireEvent.click(retry)
    await Promise.resolve()
  })
  expect(mounted.calls).toEqual(['accept', 'list', 'list', 'program', 'program', 'program'])
  expect(document.activeElement).toBe(marker)
  const scrollport = pane.getByRole('region', { name: 'Courses' })
  scrollport.scrollTop = 129
  await act(() => {
    retryReply.resolve(ready({ ...view, title: 'Concurrency recovered', changeNumber: 9 }))
    return retryReply.promise
  })
  expect(outline.getByText('Concurrency recovered')).toBeDefined()
  expect(outline.queryByRole('button', { name: 'Retry loading' })).toBeNull()
  expect(pane.queryByRole('status')).toBeNull()
  expect(currentLesson().getAttribute('aria-current')).toBe('page')
  expect(pane.getByRole('heading', { name: 'Later lesson' })).toBe(frameHeading)
  expect(pane.getByRole('button', { name: markerName })).toBe(marker)
  expect(marker.getAttribute('aria-current')).toBe('step')
  expect(document.activeElement).toBe(marker)
  expect(scrollport.scrollTop).toBe(129)
  expect(mounted.rawRequests).toEqual([{ after: null }])
  expect(mounted.programRequests).toEqual([
    { courseId: 'course-a' },
    { courseId: 'course-a' },
    { courseId: 'course-a' },
  ])
  expect(mounted.calls).toEqual(['accept', 'list', 'list', 'program', 'program', 'program'])
})

// Failure changes the standalone Program paint projection in panel.tsx, not revision acceptance.
test('only the changed retained Program error and its accepted recovery paint', async () => {
  const stale = Promise.withResolvers<ProgramReply>()
  const program = vi
    .fn<ProgramRead>()
    .mockReturnValueOnce(ready())
    .mockReturnValueOnce({
      ok: false,
      error: {
        code: 'dsh-learn/content-unavailable',
        details: { entity: 'course', id: 'course-a', reason: 'record-newer' },
      },
    })
    .mockReturnValueOnce(refusal('dsh-learn/storage-unavailable'))
    .mockReturnValueOnce(stale.promise)
    .mockReturnValueOnce(ready())
  const mounted = await mountPlugin(apply, { language: 'en', program })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const pane = within(render(<Copy visible />).container)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  fireEvent.click(pane.getByRole('button', { name: 'Concurrency in Python' }))
  fireEvent.click(pane.getByRole('button', { name: 'Content' }))
  const row = await pane.findByRole('button', { name: programLessonName })
  const structure = row.closest('.dsh-learn-program-structure')
  expect(structure).not.toBeNull()
  for (const sequence of [1, 2]) {
    await act(() => {
      mounted.open({
        topic: 'preparation',
        cursor: { epoch: 'one', sequence },
        courseId: 'course-a',
      })
      return Promise.resolve()
    })
    expect(pane.getByRole('alert').closest('[data-dsh-learn-arrival]')).toBe(structure)
  }
  fireEvent.click(pane.getByRole('button', { name: 'Retry loading' }))
  await act(() => {
    stale.resolve(ready({ ...view, title: 'Older tree', changeNumber: 7 }))
    return stale.promise
  })
  expect(structure?.hasAttribute('data-dsh-learn-arrival')).toBe(false)
  expect(pane.getByRole('alert')).toBeDefined()
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: 'Retry loading' }))
    return Promise.resolve()
  })
  expect(pane.queryByRole('alert')).toBeNull()
  expect(pane.getByRole('button', { name: programLessonName })).toBe(row)
  expect(row.closest('[data-dsh-learn-arrival]')).toBe(structure)
})

// Failure changes panel.tsx or the reading views: the local refusal paints without replacing known structure.
test('refresh and retry retain confirmed structure without a loading status', async () => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.closest('[data-narrow]') ? 300 : 1440
  })
  const programReply = Promise.withResolvers<ProgramReply>()
  const retryReply = Promise.withResolvers<ProgramReply>()
  const outlineReply = Promise.withResolvers<ProgramReply>()
  const getProgram = vi
    .fn<ProgramRead>()
    .mockReturnValueOnce(ready())
    .mockReturnValueOnce(programReply.promise)
    .mockReturnValueOnce(retryReply.promise)
    .mockReturnValueOnce(outlineReply.promise)
  const mounted = await mountPlugin(apply, { language: 'en', program: getProgram })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const primary = render(
    <div data-narrow="">
      <Copy visible />
    </div>,
  )
  const narrow = within(primary.container)
  const wide = within(render(<Copy visible />).container)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  fireEvent.click(narrow.getByRole('button', { name: 'Concurrency in Python' }))
  await act(() => {
    fireEvent.click(narrow.getByRole('button', { name: 'Content' }))
    return Promise.resolve()
  })
  function invalidate(sequence: number) {
    return act(() => {
      mounted.open({
        topic: 'preparation',
        cursor: { epoch: 'one', sequence },
        courseId: 'course-a',
      })
      return Promise.resolve()
    })
  }
  const row = narrow.getByRole('button', { name: programLessonName })
  const structure = row.closest('.dsh-learn-program-structure')
  vi.useFakeTimers()
  await invalidate(1)
  await act(() => vi.advanceTimersByTimeAsync(180))
  expect(narrow.queryByRole('status')).toBeNull()
  expect(wide.queryByRole('status')).toBeNull()
  expect(narrow.getByRole('button', { name: programLessonName })).toBe(row)
  await act(() => {
    programReply.resolve(refusal('dsh-learn/storage-unavailable'))
    return programReply.promise
  })
  expect(
    within(narrow.getByRole('alert')).getByText(
      'The course program could not be refreshed. The last loaded lesson structure is still shown.',
    ),
  ).toBeDefined()
  expect(structure).not.toBeNull()
  expect(narrow.getByRole('alert').closest('[data-dsh-learn-arrival]')).toBe(structure)
  act(() => {
    mounted.switchTo('ru')
  })
  expect(
    within(narrow.getByRole('alert')).getByText(
      'Не удалось обновить программу курса. На экране осталась последняя загруженная структура уроков.',
    ),
  ).toBeDefined()
  act(() => {
    mounted.switchTo('en')
  })
  expect(narrow.getByRole('button', { name: programLessonName })).toBe(row)
  fireEvent.click(narrow.getByRole('button', { name: 'Retry loading' }))
  await act(() => vi.advanceTimersByTimeAsync(180))
  expect(narrow.getByRole('button', { name: 'Retry loading' })).toHaveProperty('disabled', true)
  expect(narrow.queryByRole('status')).toBeNull()
  expect(structure?.hasAttribute('data-dsh-learn-arrival')).toBe(false)
  fireEvent.click(wide.getByRole('button', { name: programLessonName }))
  expect(wide.getByRole('heading', { name: 'Course program' })).toBeDefined()
  await act(() => {
    retryReply.resolve(ready())
    return retryReply.promise
  })
  expect(structure?.hasAttribute('data-dsh-learn-arrival')).toBe(false)
  expect(document.activeElement).toBe(wide.getByRole('heading', { name: 'Later lesson' }))
  const menu = narrow.getByRole('button', { name: 'Course outline' })
  fireEvent.click(menu)
  fireEvent.click(narrow.getByRole('button', { name: '3. Later module' }))
  fireEvent.click(menu)
  expect(narrow.queryByRole('navigation', { name: 'Course outline' })).toBeNull()
  expect(narrow.queryByRole('status')).toBeNull()
  expect(getProgram).toHaveBeenCalledTimes(3)

  await invalidate(2)
  await act(() => vi.advanceTimersByTimeAsync(180))
  expect(narrow.queryByRole('status')).toBeNull()
  expect(wide.queryByRole('status')).toBeNull()
  expect(wide.getByRole('button', { name: '3.1 Later lesson' }).getAttribute('aria-current')).toBe(
    'page',
  )
  primary.unmount()
  expect(wide.queryByRole('status')).toBeNull()
  await act(() => {
    outlineReply.resolve(ready())
    return outlineReply.promise
  })
  expect(wide.queryByRole('status')).toBeNull()
  expect(getProgram).toHaveBeenCalledTimes(4)
})
