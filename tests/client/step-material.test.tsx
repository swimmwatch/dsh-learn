import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type { StepReply } from '../../packages/learn/src/client/host-types.ts'
import { apply } from '../../packages/learn/src/client/index.ts'
import type { ProgramView, StepView } from '../../packages/learn/src/host/types.ts'
import { accessibilityViolations } from './axe.ts'
import { mountPlugin, normalPage, type ProgramRead } from './mounted-panel.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('./native-primitives.ts')
  return loadNativePrimitives(importActual)
})

const course = normalPage.items[0]
if (!course) throw new Error('Missing course fixture')
const first = {
  stepId: 'first',
  position: 1,
  kind: 'text',
  exerciseType: null,
  completed: false,
} as const
const lesson = {
  lessonId: 'lesson',
  title: 'Concurrency lesson',
  number: '1.1',
  completed: false,
  completedSteps: 1,
  totalSteps: 2,
  score: 2,
  maxPoints: 3,
  steps: [first, { ...first, stepId: 'second', position: 2, completed: true }],
}
const program: ProgramView = {
  courseId: 'course-a',
  title: course.title,
  metrics: course.metrics,
  modules: [
    {
      moduleId: 'module',
      number: '1',
      title: 'Foundations',
      readiness: 'prepared',
      caption: 'none',
      completed: false,
      maxPoints: 3,
      score: 2,
      weightPercent: 100,
      progressPercent: 0,
      lessons: [lesson],
    },
  ],
  awaitingDiagnostic: false,
  changeNumber: 1,
}
const firstView: StepView = {
  courseId: 'course-a',
  courseTitle: course.title,
  stepId: 'first',
  kind: 'text',
  lesson: { ...lesson, moduleId: 'module' },
  position: 1,
  stepVersion: 1,
  presentationRevision: 0,
  isCurrentVersion: true,
  blocks: [
    {
      kind: 'text',
      blockId: 'intro',
      markdown: 'Foundations.',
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
const success = <T,>(value: T) => ({ ok: true, value }) as const
const disposals: (() => Promise<void>)[] = []

afterEach(async () => {
  cleanup()
  for (const dispose of disposals.splice(0)) await dispose()
})

async function openLesson(readProgram: ProgramRead = () => success(program)) {
  const pending: PromiseWithResolvers<StepReply>[] = []
  const mounted = await mountPlugin(apply, {
    language: 'en',
    program: readProgram,
    step: () => {
      const read = Promise.withResolvers<StepReply>()
      pending.push(read)
      return read.promise
    },
  })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const { container } = render(<Copy visible />)
  const panel = within(container)
  async function notify(topic: string, sequence: number) {
    await act(() => {
      mounted.open({
        topic,
        cursor: { epoch: 'one', sequence },
        resumed: false,
        courseId: 'course-a',
      })
      return Promise.resolve()
    })
  }
  async function answer(reply: StepReply) {
    const read = pending.at(-1)
    if (!read) throw new Error('No step read to answer')
    await act(async () => {
      read.resolve(reply)
      await read.promise
    })
  }
  await notify('opened', 0)
  fireEvent.click(panel.getByRole('button', { name: 'Concurrency in Python' }))
  fireEvent.click(panel.getByRole('button', { name: 'Content' }))
  fireEvent.click(await panel.findByRole('button', { name: '1.1 Concurrency lesson' }))
  return { mounted, Copy, container, panel, notify, answer }
}

// Failure changes panel.tsx or the step area, not the SDK or LibraryWindow's request lifecycle.
test('one material skeleton preserves lesson controls; retry reads the same target', async () => {
  const { mounted, Copy, panel, answer, container } = await openLesson()
  const peer = within(render(<Copy visible />).container)
  expect(panel.getByRole('status').textContent).toBe('Loading material…')
  expect(peer.queryByRole('status')).toBeNull()
  for (const copy of [panel, peer]) {
    expect(copy.getByRole('heading', { name: 'Concurrency lesson' })).toBeDefined()
    expect(copy.getByRole('button', { name: 'Course outline' })).toBeDefined()
    expect(copy.getByRole('button', { current: 'step' })).toBeDefined()
    expect(copy.getByText('2 of 3 points earned')).toBeDefined()
    expect(copy.queryByRole('button', { name: 'Next step' })).toBeNull()
  }
  expect(mounted.stepRequests).toEqual([{ courseId: 'course-a', stepId: 'first' }])
  expect(await accessibilityViolations(container)).toEqual([])

  await answer({ ok: false, error: { code: 'dsh-learn/content-unavailable' } })
  expect(panel.getByRole('heading', { name: 'Could not load the step' })).toBeDefined()
  expect(panel.queryByRole('button', { name: 'Next step' })).toBeNull()
  expect(panel.getByText('2 of 3 points earned')).toBeDefined()
  expect(await accessibilityViolations(container)).toEqual([])
  const retry = panel.getByRole('button', { name: 'Retry loading' })
  retry.focus()
  fireEvent.click(retry)
  expect(document.activeElement).toBe(panel.getByRole('heading', { name: 'Concurrency lesson' }))
  await panel.findByRole('status')
  await answer({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
  fireEvent.click(panel.getByRole('button', { name: 'Back to program' }))
  const programHeading = panel.getByRole('heading', { name: 'Course program' })
  expect(document.activeElement).toBe(programHeading)
  expect(mounted.stepRequests).toEqual([
    { courseId: 'course-a', stepId: 'first' },
    { courseId: 'course-a', stepId: 'first' },
  ])
  expect(mounted.rawRequests).toEqual([{ after: null }])
})

// Failure changes the step area's action and description, or the mounted panel's forwarded intent.
test('Next describes skips from the published navigation and returns to the program after the last step', async () => {
  const { mounted, panel, notify, answer, container } = await openLesson()
  await answer(
    success({
      ...firstView,
      next: { kind: 'step', stepId: 'second', skippedModuleTitles: ['Older title'] },
    }),
  )
  expect(panel.getByText('Theory · 0 points')).toBeDefined()
  expect(
    panel.getByRole('button', {
      name: 'Next step',
      description: 'Skipped unprepared modules: Older title',
    }),
  ).toBeDefined()

  await notify('course', 1)
  await answer(
    success({
      ...firstView,
      stepVersion: 2,
      next: { kind: 'step', stepId: 'second', skippedModuleTitles: ['Projects', 'Review'] },
    }),
  )
  const next = panel.getByRole('button', {
    name: 'Next step',
    description: 'Skipped unprepared modules: Projects, Review',
  })
  next.focus()
  expect(document.activeElement).toBe(next)
  expect(await accessibilityViolations(container)).toEqual([])
  fireEvent.click(next)
  expect(document.activeElement).toBe(panel.getByRole('heading', { name: 'Concurrency lesson' }))
  expect(await panel.findByRole('status', { name: '' })).toBeDefined()
  expect(mounted.stepRequests).toEqual([
    { courseId: 'course-a', stepId: 'first' },
    { courseId: 'course-a', stepId: 'first' },
    { courseId: 'course-a', stepId: 'second' },
  ])
  await answer(success({ ...firstView, stepId: 'second', position: 2, next: { kind: 'program' } }))
  expect(panel.queryByText(/Skipped unprepared modules:/)).toBeNull()
  fireEvent.click(panel.getByRole('button', { name: 'Next step' }))
  const heading = await panel.findByRole('heading', { name: 'Course program' })
  expect(document.activeElement).toBe(heading)
  expect(mounted.stepRequests).toHaveLength(3)
})

// Failure changes the step area's freshness notices and the panel's replacement action.
test.each([
  { edition: { presentationRevision: 1 }, notice: 'A new presentation of this step is available.' },
  { edition: { stepVersion: 2 }, notice: 'A new version of this step is available.' },
])('offers explicit replacement: $notice', async ({ edition, notice }) => {
  const { mounted, panel, notify, answer } = await openLesson()
  await answer(success(firstView))
  const next = panel.getByRole('button', { name: 'Next step' })
  next.focus()
  await notify('course', 1)
  const replacement = { ...firstView, ...edition }
  await answer(success(replacement))
  expect(panel.getByRole('status').textContent).toBe(notice)
  expect(document.activeElement).toBe(next)
  expect(mounted.stepRequests).toHaveLength(2)

  fireEvent.click(panel.getByRole('button', { name: 'Show updated step' }))
  expect(panel.getByRole('status').textContent).toBe('Loading material…')
  expect(panel.queryByRole('button', { name: 'Next step' })).toBeNull()
  expect(mounted.stepRequests.at(-1)).toEqual({ courseId: 'course-a', stepId: 'first' })
  expect(mounted.stepRequests).toHaveLength(3)
  await answer(success(replacement))
  expect(panel.queryByRole('status')).toBeNull()
  expect(panel.queryByRole('button', { name: 'Show updated step' })).toBeNull()
  expect(panel.getByRole('button', { name: 'Next step' })).toBeDefined()
})

// Failure changes the rendered step controls, not the Host's diagnosis gate or history reads.
test('diagnostic refusal uses the course explanation and has no retry or step action', async () => {
  const { panel, answer } = await openLesson()
  await answer({ ok: false, error: { code: 'dsh-learn/diagnostic-required' } })
  expect(panel.getByRole('heading', { name: 'Waiting for diagnosis' })).toBeDefined()
  expect(
    panel.getByText(/Continue the diagnosis for the course Concurrency in Python/),
  ).toBeDefined()
  expect(panel.queryByRole('button', { name: 'Retry loading' })).toBeNull()
  expect(panel.queryByRole('button', { name: 'Next step' })).toBeNull()
  expect(panel.getByRole('button', { name: 'Back to program' })).toBeDefined()
})

// Failure changes how the panel presents a retained read after removal.
test('shows only the shared removal notice and no replacement or Next on a removed step', async () => {
  const { panel, notify, answer } = await openLesson()
  await answer(success(firstView))
  await notify('course', 1)
  await answer({ ok: false, error: { code: 'dsh-learn/entity-not-found' } })
  expect(panel.getByRole('alert').textContent).toBe('That lesson or step is no longer available.')
  expect(panel.getByText('Theory · 0 points')).toBeDefined()
  expect(panel.queryByRole('button', { name: 'Show updated step' })).toBeNull()
  expect(panel.queryByRole('button', { name: 'Next step' })).toBeNull()
})

// Failure changes the separation of outline and step controls in panel.tsx.
test('outline retry keeps the independent step controls', async () => {
  let canReadOutline = true
  const { mounted, panel, notify, answer } = await openLesson(() =>
    canReadOutline
      ? success(program)
      : { ok: false, error: { code: 'dsh-learn/storage-unavailable' } },
  )
  await answer(success(firstView))
  canReadOutline = false
  await notify('course', 1)
  await answer(success(firstView))
  fireEvent.click(panel.getByRole('button', { name: 'Course outline' }))
  const outline = within(panel.getByRole('navigation', { name: 'Course outline' }))
  expect(outline.getByRole('heading', { name: 'Could not load lessons' })).toBeDefined()
  const retry = outline.getByRole('button', { name: 'Retry loading' })
  canReadOutline = true
  await act(() => {
    fireEvent.click(retry)
    return Promise.resolve()
  })
  fireEvent.click(panel.getByRole('button', { name: 'Course outline' }))
  expect(panel.getByRole('button', { name: 'Next step' })).toBeDefined()
  expect(mounted.stepRequests).toHaveLength(2)
})

// Failure changes the step area's action eligibility, not the Host's classification of editions.
test('does not offer Next for a non-current edition', async () => {
  const { panel, answer } = await openLesson()
  await answer(success({ ...firstView, isCurrentVersion: false }))
  expect(panel.getByText('Theory · 0 points')).toBeDefined()
  expect(panel.queryByRole('button', { name: 'Next step' })).toBeNull()
})
