import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { PreferencesRemote } from '../../packages/learn/src/client/host-types.ts'
import { apply } from '../../packages/learn/src/client/index.ts'
import type { LibraryWindow } from '../../packages/learn/src/client/library/window.ts'
import type { ModuleView, ProgramView } from '../../packages/learn/src/host/types.ts'
import { accessibilityViolations } from './axe.ts'
import { mountPlugin, normalPage, type ProgramRead } from './mounted-panel.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('./native-primitives.ts')
  return loadNativePrimitives(importActual)
})

type Snapshot = ReturnType<LibraryWindow['getSnapshot']>
const windows: LibraryWindow[] = []
let projectedSnapshot: Snapshot | undefined
vi.mock('../../packages/learn/src/client/library/window.ts', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../packages/learn/src/client/library/window.ts')>()
  class SnapshotWindow extends actual.LibraryWindow {
    constructor(...args: ConstructorParameters<typeof actual.LibraryWindow>) {
      super(...args)
      const getSnapshot = this.getSnapshot
      Object.defineProperty(this, 'getSnapshot', {
        value: () => projectedSnapshot ?? getSnapshot(),
      })
      windows.push(this)
    }
  }
  return { ...actual, LibraryWindow: SnapshotWindow }
})

let dispose: (() => Promise<void>) | undefined
afterEach(async () => {
  cleanup()
  await dispose?.()
  dispose = undefined
  projectedSnapshot = undefined
  windows.length = 0
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const lesson: ModuleView['lessons'][number] = {
  lessonId: 'lesson-one',
  number: '1.1',
  title: 'Concurrency basics',
  completedSteps: 1,
  totalSteps: 3,
  score: 2,
  maxPoints: 6,
  completed: false,
  steps: [
    { stepId: 'text-id', position: 1, kind: 'text', exerciseType: null, completed: false },
    { stepId: 'video-id', position: 2, kind: 'video', exerciseType: null, completed: true },
    {
      stepId: 'exercise-id',
      position: 3,
      kind: 'exercise',
      exerciseType: 'code',
      completed: false,
    },
  ],
}
const otherLesson = {
  ...lesson,
  lessonId: 'lesson-two',
  number: '1.2',
  title: 'Running tasks',
  steps: lesson.steps.map((step) => ({ ...step, stepId: `other-${step.stepId}` })),
}
const module: ModuleView = {
  moduleId: 'module-one',
  number: '1',
  title: 'Asynchronous programming fundamentals',
  readiness: 'prepared',
  caption: 'none',
  weightPercent: 70,
  maxPoints: 12,
  progressPercent: 33,
  score: 4,
  completed: false,
  lessons: [lesson, otherLesson],
}
const [libraryCourse] = normalPage.items
if (!libraryCourse) throw new Error('Expected the mounted library fixture to contain a course')
const course = libraryCourse
const program: ProgramView = {
  courseId: course.courseId,
  title: course.title,
  metrics: { ...course.metrics, progressPercent: 23 },
  modules: [
    module,
    {
      ...module,
      moduleId: 'module-two',
      number: '2',
      title: 'Projects',
      readiness: 'not-prepared',
      caption: 'not-prepared',
      weightPercent: 30,
      progressPercent: 0,
      lessons: [],
    },
  ],
  awaitingDiagnostic: false,
  changeNumber: 1,
}

/**
 * Accept the change stream before navigating so focus tests start from the real selection flow.
 * @param readProgram - Initial and subsequent confirmed replies for the open course.
 * @param preferences - Optional generated preference seam for the same mounted window.
 * @returns The rendered copy and the window owner allocated by that mount.
 */
async function openLesson(
  readProgram: ProgramRead = () => ({ ok: true, value: program }),
  preferences?: PreferencesRemote,
) {
  const mounted = await mountPlugin(apply, {
    language: 'en',
    program: readProgram,
    ...(preferences && { preferences }),
  })
  dispose = mounted.dispose
  const Copy = mounted.tab.component
  const view = render(<Copy visible />)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  fireEvent.click(screen.getByRole('button', { name: course.title }))
  await act(() => {
    fireEvent.click(screen.getByRole('button', { name: 'Content' }))
    return Promise.resolve()
  })
  fireEvent.click(screen.getByRole('button', { name: /^1\.1 Concurrency basics(?: |$)/u }))
  const windowOwner = windows.at(-1)
  if (!windowOwner) throw new Error('Expected the mounted panel to have a window owner')
  return { ...mounted, view, windowOwner }
}

/**
 * Deliver the same width change to the frame's layout and current paint observers.
 * @param initialWidth - The mounted pane width before the first gesture.
 * @returns A resize operation that preserves each observer's own lifetime.
 */
function panelWidth(initialWidth: number) {
  let width = initialWidth
  const measurements = new Set<() => void>()
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => width)
  vi.stubGlobal(
    'ResizeObserver',
    class {
      readonly #onResize: () => void
      constructor(onResize: () => void) {
        this.#onResize = onResize
      }
      observe() {
        measurements.add(this.#onResize)
      }
      disconnect() {
        measurements.delete(this.#onResize)
      }
    },
  )
  return (next: number) => {
    width = next
    act(() => {
      for (const measure of [...measurements]) measure()
    })
  }
}

// A failure changes reading/lesson-frame.tsx or reading/lesson-copy.ts: the markers expose the actual lesson and selection.
test('lesson results and SVG markers show kind, completion and the current step without a read or write', async () => {
  const { calls, switchTo } = await openLesson()
  const bar = within(screen.getByRole('group', { name: 'Lesson steps' }))
  const text = bar.getByRole('button', { name: 'Step 1 of 3, text, current, not completed' })
  const video = bar.getByRole('button', { name: 'Step 2 of 3, video, completed' })
  const exercise = bar.getByRole('button', { name: 'Step 3 of 3, exercise, not completed' })
  expect(screen.getByRole('heading', { name: 'Concurrency basics' })).toBeDefined()
  expect(screen.getByText('1 of 3 steps completed', { exact: true })).toBeDefined()
  expect(screen.getByText('2 of 6 points earned', { exact: true })).toBeDefined()
  expect(bar.getAllByRole('button')).toEqual([text, video, exercise])
  expect([text, video, exercise].every((marker) => marker.firstElementChild?.matches('svg'))).toBe(
    true,
  )
  expect(text.getAttribute('aria-current')).toBe('step')
  video.focus()
  fireEvent.click(video, { detail: 0 })
  expect(document.activeElement).toBe(video)
  expect(video.getAttribute('aria-label')).toBe('Step 2 of 3, video, current, completed')
  expect(video.getAttribute('aria-current')).toBe('step')
  fireEvent.click(exercise)
  expect(exercise.getAttribute('aria-current')).toBe('step')
  expect(text.getAttribute('aria-current')).toBeNull()
  expect(video.getAttribute('aria-current')).toBeNull()
  expect(calls).toEqual(['accept', 'list', 'list', 'program'])
  act(() => {
    switchTo('ru')
  })
  expect(screen.getByText('Шаги: 1/3', { exact: true })).toBeDefined()
  expect(screen.getByText('Баллы: 2/6', { exact: true })).toBeDefined()
})

// A failure changes reading/lesson-frame.tsx: the narrow strip presents Return before the markers.
test('the narrow lesson strip offers My Learning before the step markers and returns to the library', async () => {
  panelWidth(300)
  await openLesson()
  const menu = screen.getByRole('button', { name: 'Course outline' })
  const back = screen.getByRole('button', { name: 'My Learning' })
  const markers = screen.getByRole('group', { name: 'Lesson steps' })
  expect(menu.compareDocumentPosition(back)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  expect(back.compareDocumentPosition(markers)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)

  fireEvent.click(back, { detail: 0 })
  expect(screen.getByRole('heading', { name: 'My Learning' })).toBeDefined()
  expect(screen.queryByRole('group', { name: 'Lesson steps' })).toBeNull()
})

// Failure changes reading/outline.tsx (scales) or lesson-frame.tsx (retained summary and selection).
test('a same-change-number progress reread updates the lesson and outline without replacing the reading surface', async () => {
  panelWidth(1440)
  const sixStepLesson: typeof lesson = {
    ...lesson,
    completedSteps: 2,
    totalSteps: 6,
    score: 4,
    steps: [
      ...lesson.steps,
      { stepId: 'text-four', position: 4, kind: 'text', exerciseType: null, completed: true },
      { stepId: 'text-five', position: 5, kind: 'text', exerciseType: null, completed: false },
      { stepId: 'text-six', position: 6, kind: 'text', exerciseType: null, completed: false },
    ],
  }
  const partial = { ...module, weightPercent: 12, score: 4, lessons: [sixStepLesson] }
  const complete: ModuleView = {
    ...module,
    moduleId: 'module-three',
    number: '3',
    title: 'Review',
    weightPercent: 68,
    progressPercent: 100,
    maxPoints: 0,
    score: 0,
    completed: true,
    lessons: [
      {
        ...otherLesson,
        number: '3.1',
        completedSteps: 1,
        totalSteps: 1,
        score: 0,
        maxPoints: 0,
        completed: true,
        steps: [
          { stepId: 'review', position: 1, kind: 'text', exerciseType: null, completed: true },
        ],
      },
    ],
  }
  const projects = program.modules[1]
  if (!projects) throw new Error('Expected the mounted program to contain the unprepared module')
  const unprepared = { ...projects, weightPercent: 20, score: 0 }
  const before: ProgramView = {
    ...program,
    // The full module contributes 68; flooring the partial module first would display 71, not 72.
    metrics: { ...program.metrics, progressPercent: 72 },
    modules: [partial, unprepared, complete],
  }
  const refresh = Promise.withResolvers<{ ok: true; value: ProgramView }>()
  const readProgram = vi.fn<ProgramRead>(() => refresh.promise)
  readProgram.mockReturnValueOnce({ ok: true, value: before })
  const mounted = await openLesson(readProgram)
  const pane = screen.getByRole('region', { name: 'Courses' })
  const heading = screen.getByRole('heading', { name: 'Concurrency basics' })
  const markers = screen.getByRole('group', { name: 'Lesson steps' })
  const marker = within(markers).getByRole('button', {
    name: 'Step 1 of 6, text, current, not completed',
  })
  const nav = screen.getByRole('navigation', { name: 'Course outline' })
  const menu = screen.getByRole('button', { name: 'Course outline' })
  const outline = within(nav)
  const row = outline.getByRole('button', { name: '1.1 Concurrency basics', current: 'page' })
  const points = screen.getByText('4 of 6 points earned', { exact: true })
  expect(screen.getByText('2 of 6 steps completed', { exact: true })).toBeDefined()
  expect(outline.getByText('Course progress: 72%')).toBeDefined()
  const courseScale = outline.getByRole('meter', { name: 'Course progress' })
  const segments = courseScale.querySelectorAll<HTMLElement>(':scope > span > span')
  const moduleScales = [
    outline.getByRole('meter', {
      name: 'Module progress: 1. Asynchronous programming fundamentals',
    }),
    outline.getByRole('meter', { name: 'Module progress: 2. Projects' }),
    outline.getByRole('meter', { name: 'Module progress: 3. Review' }),
  ]
  function expectScales(coursePercent: string, modulePercents: string[]) {
    const fills = modulePercents.map((percent) => `${percent}%`)
    expect(courseScale.getAttribute('aria-valuenow')).toBe(coursePercent)
    expect([...segments].map((segment) => segment.style.inlineSize)).toEqual(fills)
    expect(moduleScales.map((scale) => scale.getAttribute('aria-valuenow'))).toEqual(modulePercents)
    expect(moduleScales.map((scale) => scale.querySelector('span')?.style.blockSize)).toEqual(fills)
  }
  expectScales('72', ['33', '0', '100'])

  pane.scrollTop = 137
  fireEvent.scroll(pane)
  row.focus()
  vi.useFakeTimers()
  await act(() => {
    mounted.open({
      topic: 'progress',
      cursor: { epoch: 'one', sequence: 1 },
      courseId: 'course-a',
      stepId: 'text-id',
    })
    return Promise.resolve()
  })
  expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
  await act(() => vi.advanceTimersByTimeAsync(200))
  expect(screen.getByText('2 of 6 steps completed', { exact: true })).toBeDefined()
  expect(outline.getByText('Course progress: 72%')).toBeDefined()
  expect(screen.queryByRole('status')).toBeNull()
  expect(document.activeElement).toBe(row)

  const updatedLesson = {
    ...sixStepLesson,
    completedSteps: 3,
    steps: sixStepLesson.steps.map((step) =>
      step.stepId === 'text-id' ? { ...step, completed: true } : step,
    ),
  }
  await act(async () => {
    refresh.resolve({
      ok: true,
      value: {
        ...before,
        metrics: { ...before.metrics, progressPercent: 74 },
        modules: [
          { ...partial, progressPercent: 50, lessons: [updatedLesson] },
          unprepared,
          complete,
        ],
      },
    })
    await refresh.promise
  })

  expect(screen.getByText('3 of 6 steps completed', { exact: true })).toBeDefined()
  expect(screen.getByText('4 of 6 points earned', { exact: true })).toBe(points)
  expect(
    within(markers).getByRole('button', {
      name: 'Step 1 of 6, text, current, completed',
      current: 'step',
    }),
  ).toBe(marker)
  expect(outline.getByText('Course progress: 74%')).toBeDefined()
  expectScales('74', ['50', '0', '100'])
  expect(screen.getByRole('region', { name: 'Courses' })).toBe(pane)
  expect(screen.getByRole('heading', { name: 'Concurrency basics' })).toBe(heading)
  expect(screen.getByRole('navigation', { name: 'Course outline' })).toBe(nav)
  expect(screen.getByRole('button', { name: 'Course outline', expanded: true })).toBe(menu)
  expect(outline.getByRole('button', { name: '1.1 Concurrency basics', current: 'page' })).toBe(row)
  expect(document.activeElement).toBe(row)
  expect(pane.scrollTop).toBe(137)
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.queryByRole('status')).toBeNull()
})

// A failure changes reading/outline.tsx or lesson-frame.tsx: the pinned outline exposes only modules and lessons.
test('the beside-step outline exposes its heading, preserves the current module when collapsed, and reopens expanded', async () => {
  panelWidth(1440)
  const { view, calls } = await openLesson()
  const menu = screen.getByRole('button', { name: 'Course outline' })
  const outline = within(screen.getByRole('navigation', { name: 'Course outline' }))
  expect(outline.getByRole('heading', { name: 'Concurrency in Python' })).toBeDefined()
  expect(outline.getByText('Module not prepared')).toBeDefined()
  expect(outline.queryByRole('button', { name: /Projects/u })).toBeNull()
  expect(outline.queryByRole('button', { name: /^Step /u })).toBeNull()
  expect(
    outline.getByRole('button', { name: '1.1 Concurrency basics' }).getAttribute('aria-current'),
  ).toBe('page')

  const disclosure = outline.getByRole('button', {
    name: '1. Asynchronous programming fundamentals',
  })
  const beforeDisclosure = [...calls]
  disclosure.focus()
  fireEvent.keyDown(disclosure, { key: 'Enter' })
  expect(disclosure.getAttribute('aria-expanded')).toBe('false')
  expect(outline.getByText('Contains the current lesson')).toBeDefined()
  expect(outline.queryByRole('button', { name: '1.1 Concurrency basics' })).toBeNull()
  expect(document.activeElement).toBe(disclosure)
  expect(calls).toEqual(beforeDisclosure)
  expect(await accessibilityViolations(view.container)).toEqual([])

  fireEvent.click(outline.getByRole('button', { name: 'Unpin course outline' }))
  expect(document.activeElement).toBe(menu)
  expect(menu.getAttribute('aria-expanded')).toBe('false')
  expect(screen.queryByRole('navigation')).toBeNull()
  fireEvent.click(menu, { detail: 0 })
  expect(menu.getAttribute('aria-expanded')).toBe('true')
  expect(screen.getByRole('button', { name: '1.1 Concurrency basics' })).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: '1.2 Running tasks' }))
  expect(menu.getAttribute('aria-expanded')).toBe('true')
  expect(
    screen.getByRole('button', { name: '1.2 Running tasks' }).getAttribute('aria-current'),
  ).toBe('page')
  const currentLesson = screen.getByRole('button', { name: '1.2 Running tasks' })
  currentLesson.focus()
  fireEvent.click(currentLesson, { detail: 0 })
  expect(document.activeElement).toBe(currentLesson)
})

// Failure changes reading/lesson-frame.tsx: only the current, explicitly opened outline paints.
test('opening the overlay, resizing and selecting another lesson preserve the reading context and pin preference', async () => {
  const resize = panelWidth(300)
  const savePanelPreferences = vi
    .fn<PreferencesRemote['savePanelPreferences']>()
    .mockResolvedValueOnce({ ok: true, value: { lastCourseId: 'course-a', outlineVisible: true } })
    .mockResolvedValueOnce({ ok: false, error: { code: 'dsh-learn/write-failed' } })
    .mockResolvedValue({
      ok: true,
      value: { lastCourseId: 'another-course', outlineVisible: true },
    })
  const getPanelPreferences = vi.fn<PreferencesRemote['getPanelPreferences']>().mockResolvedValue({
    ok: true,
    value: { lastCourseId: null, outlineVisible: true },
  })
  const mounted = await openLesson(undefined, {
    getPanelPreferences,
    savePanelPreferences,
  })
  expect(savePanelPreferences.mock.calls.map(([request]) => request)).toEqual([
    { lastCourseId: 'course-a' },
  ])
  const menu = screen.getByRole('button', { name: 'Course outline' })
  const video = screen.getByRole('button', { name: /^Step 2 of 3/u })
  fireEvent.click(video)
  expect(screen.queryByRole('navigation')).toBeNull()
  fireEvent.click(menu, { detail: 0 })
  const firstOutline = screen.getByRole('navigation', { name: 'Course outline' })
  expect(firstOutline.hasAttribute('data-dsh-learn-arrival')).toBe(true)
  fireEvent.click(menu, { detail: 0 })
  expect(screen.queryByRole('navigation')).toBeNull()
  expect(firstOutline.hasAttribute('data-dsh-learn-arrival')).toBe(false)
  expect(document.activeElement).toBe(menu)
  expect(video.getAttribute('aria-current')).toBe('step')
  fireEvent.click(menu, { detail: 0 })
  const navigation = screen.getByRole('navigation', { name: 'Course outline' })
  expect(navigation).not.toBe(firstOutline)
  expect(navigation.hasAttribute('data-dsh-learn-arrival')).toBe(true)
  expect(menu.hasAttribute('data-dsh-learn-arrival')).toBe(false)
  const decorativePin = within(navigation).getByText('Concurrency in Python').nextElementSibling
  expect(decorativePin?.tagName).toBe('svg')
  expect(decorativePin?.getAttribute('aria-hidden')).toBe('true')
  expect(within(navigation).queryByRole('button', { name: 'Unpin course outline' })).toBeNull()
  const current = within(navigation).getByRole('button', { name: '1.1 Concurrency basics' })
  expect(document.activeElement).toBe(current)
  expect(screen.queryByRole('group', { name: 'Lesson steps' })).toBeNull()

  resize(480)
  expect(navigation.hasAttribute('data-dsh-learn-arrival')).toBe(false)
  resize(1440)
  expect(navigation.hasAttribute('data-dsh-learn-arrival')).toBe(false)
  expect(document.activeElement).toBe(current)
  resize(1440)
  expect(document.activeElement).toBe(current)
  expect(video.getAttribute('aria-current')).toBe('step')
  expect(screen.getByRole('button', { name: 'My Learning' })).toBeDefined()
  resize(480)
  expect(document.activeElement).toBe(current)
  fireEvent.keyDown(current, { key: 'Escape' })
  expect(document.activeElement).toBe(menu)
  expect(video.getAttribute('aria-current')).toBe('step')
  expect(screen.queryByRole('navigation')).toBeNull()

  resize(1440)
  const beside = screen.getByRole('navigation', { name: 'Course outline' })
  expect(beside.hasAttribute('data-dsh-learn-arrival')).toBe(false)
  within(beside).getByRole('button', { name: '1.1 Concurrency basics' }).focus()
  resize(640)
  expect(screen.queryByRole('navigation')).toBeNull()
  expect(document.activeElement).toBe(menu)
  fireEvent.click(menu, { detail: 0 })
  fireEvent.click(screen.getByRole('button', { name: '1.2 Running tasks' }), { detail: 0 })
  expect(screen.queryByRole('navigation')).toBeNull()
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Running tasks' }))
  expect(screen.getByRole('button', { name: /^Step 1 of 3/u }).getAttribute('aria-current')).toBe(
    'step',
  )
  resize(1440)
  expect(
    screen.getByRole('button', { name: '1.2 Running tasks' }).getAttribute('aria-current'),
  ).toBe('page')

  expect(savePanelPreferences).toHaveBeenCalledTimes(1)
  const Copy = mounted.tab.component
  mounted.view.rerender(<Copy visible={false} />)
  fireEvent.click(menu)
  expect(savePanelPreferences).toHaveBeenCalledTimes(1)
  expect(menu.getAttribute('aria-expanded')).toBe('true')
  mounted.view.rerender(<Copy visible />)
  await act(() => {
    fireEvent.click(screen.getByRole('button', { name: 'Unpin course outline' }))
    return Promise.resolve()
  })
  expect(menu.getAttribute('aria-expanded')).toBe('false')
  expect(screen.getByText('Could not save your choice.')).toBeDefined()
  await act(() => {
    mounted.open({ topic: 'preferences', cursor: { epoch: 'one', sequence: 1 } })
    return Promise.resolve()
  })
  expect(getPanelPreferences).toHaveBeenCalledTimes(2)
  expect(menu.getAttribute('aria-expanded')).toBe('false')
  await act(() => {
    fireEvent.click(menu)
    return Promise.resolve()
  })
  expect(screen.queryByText('Could not save your choice.')).toBeNull()
  expect(savePanelPreferences.mock.calls.map(([request]) => request)).toEqual([
    { lastCourseId: 'course-a' },
    { outlineVisible: false },
    { outlineVisible: true },
  ])
  const pinned = screen.getByRole('navigation', { name: 'Course outline' })
  expect(pinned.hasAttribute('data-dsh-learn-arrival')).toBe(true)
  const nextLesson = within(pinned).getByRole('button', { name: '1.1 Concurrency basics' })
  fireEvent.click(nextLesson)
  expect(pinned.hasAttribute('data-dsh-learn-arrival')).toBe(false)
  expect(nextLesson.getAttribute('aria-current')).toBe('page')
  expect(screen.getByRole('navigation', { name: 'Course outline' })).toBe(pinned)

  const remoteVisibility = async (sequence: number, outlineVisible: boolean) => {
    getPanelPreferences.mockResolvedValueOnce({
      ok: true,
      value: { lastCourseId: 'another-course', outlineVisible },
    })
    await act(() => {
      mounted.open({ topic: 'preferences', cursor: { epoch: 'one', sequence } })
      return Promise.resolve()
    })
  }
  nextLesson.focus()
  await remoteVisibility(2, false)
  expect(screen.queryByRole('navigation')).toBeNull()
  expect(document.activeElement).toBe(menu)
  await remoteVisibility(3, true)
  screen.getByRole('button', { name: 'Unpin course outline' }).focus()
  await remoteVisibility(4, false)
  expect(document.activeElement).toBe(menu)
  await remoteVisibility(5, true)
  const outside = render(<button>Outside Learn</button>).getByRole('button', {
    name: 'Outside Learn',
  })
  screen.getByRole('button', { name: 'Unpin course outline' }).focus()
  outside.focus()
  await remoteVisibility(6, false)
  expect(document.activeElement).toBe(outside)
  resize(640)
  fireEvent.click(menu, { detail: 0 })
  const overlayLesson = screen.getByRole('button', { name: '1.1 Concurrency basics' })
  expect(document.activeElement).toBe(overlayLesson)
  await remoteVisibility(7, true)
  await remoteVisibility(8, false)
  expect(document.activeElement).toBe(overlayLesson)
  fireEvent.keyDown(overlayLesson, { key: 'Escape' })

  const held =
    Promise.withResolvers<Awaited<ReturnType<PreferencesRemote['getPanelPreferences']>>>()
  getPanelPreferences.mockReturnValueOnce(held.promise).mockResolvedValueOnce({
    ok: true,
    value: { lastCourseId: 'baseline-course', outlineVisible: true },
  })
  await act(() => {
    mounted.open({ topic: 'preferences', cursor: { epoch: 'one', sequence: 9 } })
    return Promise.resolve()
  })
  await act(() => {
    mounted.reopen({ topic: 'opened', cursor: { epoch: 'two', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  expect(getPanelPreferences).toHaveBeenCalledTimes(10)
  await act(() => {
    held.resolve({ ok: true, value: { lastCourseId: 'held-course', outlineVisible: false } })
    return Promise.resolve()
  })
  resize(1440)
  expect(menu.getAttribute('aria-expanded')).toBe('true')
  expect(mounted.windowOwner.getSnapshot().selection.courseId).toBe('course-a')
  expect(screen.getByRole('button', { name: /^Step 1 of 3/u }).getAttribute('aria-current')).toBe(
    'step',
  )
  expect(getPanelPreferences).toHaveBeenCalledTimes(11)
  expect(savePanelPreferences).toHaveBeenCalledTimes(3)
})

// Failure changes reading/lesson-frame.tsx: the read response paints only the failed or restored tree.
test('outline retry and recovery keep the selected marker without a separate pending indicator', async () => {
  panelWidth(1440)
  const { tab, view, windowOwner } = await openLesson()
  const Copy = tab.component
  const marker = screen.getByRole('button', { name: /^Step 2 of 3/u })
  fireEvent.click(marker)
  const ready = windowOwner.getSnapshot()
  const route = ready.program
  if (!route) throw new Error('Expected an open lesson')
  const retry = vi.spyOn(windowOwner, 'retryProgram')
  const show = (
    refreshFailure?: NonNullable<Snapshot['program']>['refreshFailure'],
    pending = false,
    visible = true,
  ) => {
    projectedSnapshot = {
      ...ready,
      program: refreshFailure ? { ...route, refreshFailure, pending } : route,
    }
    view.rerender(<Copy visible={visible} />)
  }

  const navigation = screen.getByRole('navigation', { name: 'Course outline' })
  const outline = within(navigation)
  expect(navigation.closest('[data-dsh-learn-arrival]')).toBeNull()
  outline.getByRole('button', { name: '1.2 Running tasks' }).focus()
  outline.getByRole('button', { name: '1.1 Concurrency basics' }).focus()
  show({ kind: 'retryable' })
  const alert = outline.getByRole('alert')
  expect(alert.textContent).toContain('Could not load lessons')
  const failedRegion = alert.closest('.dsh-learn-outline-failure')
  expect(alert.closest('[data-dsh-learn-arrival]')).toBe(failedRegion)
  expect(failedRegion).not.toBeNull()
  expect(navigation.closest('[data-dsh-learn-arrival]')).toBeNull()
  expect(outline.queryByRole('button', { name: '1.1 Concurrency basics' })).toBeNull()
  expect(document.activeElement).toBe(navigation)
  expect(marker.getAttribute('aria-current')).toBe('step')
  expect(screen.getByText('2 of 6 points earned', { exact: true })).toBeDefined()
  fireEvent.click(outline.getByRole('button', { name: 'Retry loading' }))
  expect(retry).toHaveBeenCalledOnce()

  const copy = render(<Copy visible />)
  show({ kind: 'retryable' }, true)
  copy.rerender(<Copy visible />)
  expect(screen.queryByRole('status')).toBeNull()
  expect(failedRegion?.hasAttribute('data-dsh-learn-arrival')).toBe(false)
  expect(outline.getByRole('button', { name: 'Retry loading' }).hasAttribute('disabled')).toBe(true)
  copy.unmount()
  show()
  expect(screen.queryByRole('status')).toBeNull()
  const selected = outline.getByRole('button', { name: '1.1 Concurrency basics' })
  expect(selected.getAttribute('aria-current')).toBe('page')
  expect(selected.closest('[data-dsh-learn-arrival]')?.matches('.dsh-learn-outline-modules')).toBe(
    true,
  )
  expect(navigation.closest('[data-dsh-learn-arrival]')).toBeNull()
  expect(document.activeElement).toBe(navigation)
  for (const failure of [{ kind: 'unreadable', reason: null }, { kind: 'failed' }] as const) {
    show(failure)
    expect(outline.getByRole('alert')).toBeDefined()
    expect(outline.queryByRole('button', { name: 'Retry loading' })).toBeNull()
    expect(marker.getAttribute('aria-current')).toBe('step')
  }
  expect(navigation.querySelector('[data-dsh-learn-arrival]')).not.toBeNull()
  show({ kind: 'failed' }, false, false)
  expect(navigation.querySelector('[data-dsh-learn-arrival]')).toBeNull()
  show(undefined, false, false)
  expect(navigation.querySelector('.dsh-learn-outline-modules')).not.toBeNull()
  expect(navigation.querySelector('[data-dsh-learn-arrival]')).toBeNull()
  show()
  expect(
    outline.getByRole('button', { name: '1.1 Concurrency basics' }).getAttribute('aria-current'),
  ).toBe('page')
  expect(navigation.querySelector('[data-dsh-learn-arrival]')).toBeNull()
})

// Failure changes reading/lesson-frame.tsx or outline.tsx: focus must not be stolen from the reading pane.
test('outline failure keeps focus on a surviving marker and reopening the failed tree focuses its region', async () => {
  const resize = panelWidth(1440)
  const { tab, view, switchTo, windowOwner } = await openLesson()
  const Copy = tab.component
  const menu = screen.getByRole('button', { name: 'Course outline' })
  const marker = screen.getByRole('button', { name: /^Step 1 of 3/u })
  const ready = windowOwner.getSnapshot()
  const errorRoute = ready.program
  if (!errorRoute) throw new Error('Expected an open lesson')
  const nav = screen.getByRole('navigation', { name: 'Course outline' })
  const oldRow = within(nav).getByRole('button', { name: '1.1 Concurrency basics' })
  const failed = { ...errorRoute, refreshFailure: { kind: 'retryable' as const } }

  // A stale focus event must not steal the active control from outside the outline.
  marker.focus()
  fireEvent.focusIn(oldRow)
  projectedSnapshot = { ...ready, program: failed }
  view.rerender(<Copy visible />)
  expect(document.activeElement).toBe(marker)

  fireEvent.click(menu, { detail: 0 })
  projectedSnapshot = { ...ready, program: failed, outline: { beside: false, overlay: false } }
  view.rerender(<Copy visible />)
  expect(document.activeElement).toBe(menu)
  expect(screen.queryByRole('navigation')).toBeNull()
  fireEvent.click(menu, { detail: 0 })
  projectedSnapshot = { ...ready, program: failed }
  view.rerender(<Copy visible />)
  expect(screen.getByRole('alert').textContent).toContain('Could not load lessons')
  expect(document.activeElement).toBe(screen.getByRole('navigation', { name: 'Course outline' }))

  expect(screen.getByRole('alert').textContent).not.toContain('You can close the menu')

  resize(300)
  projectedSnapshot = { ...ready, program: failed, outline: { beside: true, overlay: true } }
  view.rerender(<Copy visible />)
  const overlay = within(screen.getByRole('navigation', { name: 'Course outline' }))
  const title = overlay.getByText('Concurrency in Python', { exact: true })
  expect(title.tagName).toBe('STRONG')
  expect(title.nextElementSibling?.tagName).toBe('svg')
  expect(title.nextElementSibling?.getAttribute('aria-hidden')).toBe('true')
  const alert = within(overlay.getByRole('alert'))
  expect(
    alert.getByText(
      'The course outline is unavailable. Your current lesson and results have not changed. You can close the menu and return to the step.',
      { exact: true },
    ),
  ).toBeDefined()
  const heading = alert.getByRole('heading', { name: /^Could not load lessons$/u })
  expect(heading.querySelector('svg[aria-hidden="true"]')).not.toBeNull()

  act(() => {
    switchTo('ru')
  })
  expect(
    alert.getByText(
      'Оглавление курса пока недоступно. Текущий урок и прежние результаты не изменились. Меню можно закрыть и вернуться к шагу.',
      { exact: true },
    ),
  ).toBeDefined()
  const retry = overlay.getByRole('button', { name: /^Повторить загрузку$/u })
  expect(overlay.getAllByRole('button')).toEqual([retry])
  expect(retry.hasAttribute('disabled')).toBe(false)
  retry.focus()
  const setOutlineOpen = vi.spyOn(windowOwner, 'setOutlineOpen')
  fireEvent.keyDown(retry, { key: 'Escape' })
  expect(setOutlineOpen).toHaveBeenCalledWith('overlay', false)
  projectedSnapshot = { ...ready, program: failed, outline: { beside: true, overlay: false } }
  view.rerender(<Copy visible />)
  expect(document.activeElement).toBe(menu)
  expect(screen.queryByRole('navigation')).toBeNull()
  expect(marker.getAttribute('aria-current')).toBe('step')
})

// A failure changes panel.tsx or reading/lesson-copy.ts: safe refusal guidance belongs to the current pane.
test('window notices remain localized and report absent courses or a stale navigation choice without backend detail', async () => {
  panelWidth(300)
  const { tab, view, switchTo, windowOwner } = await openLesson()
  const Copy = tab.component
  const ready = windowOwner.getSnapshot()
  projectedSnapshot = { ...ready, programNotice: 'target-unavailable' }
  view.rerender(<Copy visible />)
  expect(screen.getByRole('alert').textContent).toBe('That lesson or step is no longer available.')
  expect(screen.getByRole('heading', { name: 'Concurrency basics' })).toBeDefined()
  act(() => {
    switchTo('ru')
  })
  expect(screen.getByRole('alert').textContent).toBe('Этот урок или шаг больше недоступен.')
  for (const [notice, message] of [
    ['missing', 'Курс не найден или уже удалён'],
    ['deleting', 'Курс удаляется'],
  ] as const) {
    projectedSnapshot = { ...ready, program: null, programNotice: notice }
    view.rerender(<Copy visible />)
    expect(screen.getByRole('heading', { name: 'Моё обучение' })).toBeDefined()
    expect(screen.getByRole('alert').textContent).toBe(message)
  }
})
