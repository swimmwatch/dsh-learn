import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { apply } from '../../packages/learn/src/client/index.ts'
import type { LibraryWindow } from '../../packages/learn/src/client/library/window.ts'
import type { ModuleView, ProgramView } from '../../packages/learn/src/host/types.ts'
import { accessibilityViolations } from './axe.ts'
import { mountPlugin, normalPage } from './mounted-panel.ts'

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
 * @returns The rendered copy and the window owner allocated by that mount.
 */
async function openLesson() {
  const mounted = await mountPlugin(apply, {
    language: 'en',
    program: () => ({
      ok: true,
      value: program,
    }),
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

// Test-only percentages enter through the mounted program read, not the native zero fixture.
test('outline progress displays the supplied filled and empty course segments and module scales', async () => {
  panelWidth(1440)
  await openLesson()
  const outline = within(screen.getByRole('navigation', { name: 'Course outline' }))
  expect(outline.getByText('Course progress: 23%')).toBeDefined()
  const courseScale = outline.getByRole('meter', { name: 'Course progress' })
  expect(courseScale.getAttribute('aria-valuenow')).toBe('23')
  const segments = courseScale.querySelectorAll<HTMLElement>(':scope > span > span')
  expect([...segments].map((segment) => segment.style.inlineSize)).toEqual(['33%', '0%'])
  const firstModule = outline.getByRole('meter', {
    name: 'Module progress: 1. Asynchronous programming fundamentals',
  })
  const secondModule = outline.getByRole('meter', { name: 'Module progress: 2. Projects' })
  expect(firstModule.getAttribute('aria-valuenow')).toBe('33')
  expect(secondModule.getAttribute('aria-valuenow')).toBe('0')
  expect(firstModule.querySelector('span')?.style.blockSize).toBe('33%')
  expect(secondModule.querySelector('span')?.style.blockSize).toBe('0%')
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
  await openLesson()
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

  fireEvent.click(menu)
  fireEvent.click(menu)
  const pinned = screen.getByRole('navigation', { name: 'Course outline' })
  expect(pinned.hasAttribute('data-dsh-learn-arrival')).toBe(true)
  const nextLesson = within(pinned).getByRole('button', { name: '1.1 Concurrency basics' })
  fireEvent.click(nextLesson)
  expect(pinned.hasAttribute('data-dsh-learn-arrival')).toBe(false)
  expect(nextLesson.getAttribute('aria-current')).toBe('page')
  expect(screen.getByRole('navigation', { name: 'Course outline' })).toBe(pinned)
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
