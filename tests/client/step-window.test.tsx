import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type {
  DraftRemote,
  ListReply,
  PlaceRemote,
  ProgramRemote,
  ResumeRemote,
  StepRemote,
  StepReply,
  StudyRemote,
} from '../../packages/learn/src/client/host-types.ts'
import { apply } from '../../packages/learn/src/client/index.ts'
import { LibraryWindow } from '../../packages/learn/src/client/library/window.ts'
import type {
  ProgramView,
  SaveLastPlaceRequest,
  StepView,
} from '../../packages/learn/src/host/types.ts'
import { mountPlugin, normalPage } from './mounted-panel.ts'
import {
  course,
  exerciseView,
  first,
  firstView,
  lesson,
  module,
  program,
  second,
  secondView,
} from './reading-fixture.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('./native-primitives.ts')
  return loadNativePrimitives(importActual)
})

const ready = <T,>(value: T) => ({ ok: true, value }) as const
const disposals: (() => Promise<void>)[] = []
const refusal = (code: string) => ({ ok: false, error: { code } }) as const

afterEach(async () => {
  cleanup()
  vi.useRealTimers()
  for (const dispose of disposals.splice(0)) await dispose()
})

/**
 * Confirm a program before starting the first deferred step read. Indexed settlement can then
 * deliver an obsolete success or failure after a newer target has taken over.
 * @param markStudied - Optional real Window study port for stale-intent tests.
 * @returns The real window and controls for ordering its remote replies.
 */
async function openStepWindow(markStudied?: StudyRemote['markStudied']) {
  const pending: PromiseWithResolvers<StepReply>[] = []
  const getStep = vi.fn<StepRemote['getStep']>(() => {
    const reply = Promise.withResolvers<StepReply>()
    pending.push(reply)
    return reply.promise
  })
  const getProgram = vi.fn<ProgramRemote['getProgram']>().mockResolvedValue(ready(program))
  const window = new LibraryWindow(
    {
      getCourse: () => Promise.resolve(refusal('dsh-learn/storage-unavailable')),
      listCourses: () => Promise.resolve(ready(normalPage)),
      getProgram,
      getStep,
      ...(markStudied ? { markStudied } : {}),
    },
    document,
  )
  disposals.push(() => {
    window.dispose()
    return Promise.resolve()
  })
  window.attachCopy({})
  window.openProgram(course)
  await vi.waitFor(() => {
    expect(window.getSnapshot().program?.result.kind).toBe('ready')
  })
  window.selectLesson('module', 'lesson')
  async function answer(reply: StepReply | Error, index = pending.length - 1) {
    const current = pending[index]
    if (!current) throw new Error('Expected a pending step read')
    if (reply instanceof Error) current.reject(reply)
    else current.resolve(reply)
    await Promise.allSettled([current.promise])
    await Promise.resolve()
  }
  return { window, getStep, getProgram, answer, snapshot: window.getSnapshot }
}

// Failure changes library/window.ts: retired feedback callbacks cannot act after navigation.
test('stale status and failure intents after Escape or leaving the step do not start a request', async () => {
  const mark = vi.fn<StudyRemote['markStudied']>().mockResolvedValue(refusal('gateway/internal'))
  const { window, snapshot, getStep, getProgram, answer } = await openStepWindow(mark)
  await answer(ready(firstView))
  const origin = document.createElement('button')
  const saving = window.markStep(snapshot().step, origin)
  window.nextStep()
  expect(getProgram).toHaveBeenCalledTimes(1)
  await vi.waitFor(() => {
    expect(getStep).toHaveBeenCalledTimes(2)
  })
  await answer(refusal('gateway/internal'))
  await saving
  expect(snapshot().study).toBe('status')
  expect(window.dismissStudyStatus()).toBe(origin)
  expect(window.dismissStudyStatus()).toBeUndefined()
  window.recheckStudy()
  window.returnToProgram()
  expect(window.dismissStudyStatus()).toBeUndefined()
  window.dismissStudyFailure()
  window.recheckStudy()
  expect(snapshot().step).toBeNull()
  expect(getStep).toHaveBeenCalledTimes(2)
  expect(mark).toHaveBeenCalledTimes(1)
})

// Failure changes library/window.ts: even a direct Next intent cannot bypass an edition notice.
test('Next stays fenced during a scoped check while a precheck read announces newer content', async () => {
  const pending = Promise.withResolvers<ReturnType<typeof refusal>>()
  const mark = vi.fn<StudyRemote['markStudied']>().mockReturnValueOnce(pending.promise)
  const { window, snapshot, getStep, getProgram, answer } = await openStepWindow(mark)
  await answer(ready(firstView))
  const saving = window.markStep(snapshot().step, document.createElement('button'))
  window.onChange({ kind: 'invalidated', courseId: 'course-a', step: 'selected' })
  pending.resolve(refusal('gateway/internal'))
  await vi.waitFor(() => {
    expect(getStep).toHaveBeenCalledTimes(3)
  })
  const revised = { ...firstView, stepVersion: 2 }
  await answer(ready(revised), 1)
  expect(snapshot().step).toMatchObject({ kind: 'ready', notice: 'version' })
  expect(snapshot().study).toBe('saving')
  const next = vi.fn()
  const reads = getProgram.mock.calls.length
  window.nextStep(next)
  expect(getProgram).toHaveBeenCalledTimes(reads)
  expect(next).not.toHaveBeenCalled()
  await answer(ready(revised), 2)
  await saving
  expect(snapshot().studyBusy).toBe(false)
  expect(mark).toHaveBeenCalledTimes(1)
})

// Failure changes library/window.ts: the selected step cannot fence the original step's check.
test('a late scoped confirmation refreshes progress without replacing another step', async () => {
  const mark = vi.fn<StudyRemote['markStudied']>().mockResolvedValue(refusal('gateway/internal'))
  const { window, snapshot, getStep, getProgram, answer } = await openStepWindow(mark)
  await answer(ready(firstView))
  const saving = window.markStep(snapshot().step, document.createElement('button'))
  await vi.waitFor(() => {
    expect(getStep).toHaveBeenCalledTimes(2)
  })
  window.selectStep('second')
  await answer(ready(secondView))
  const current = snapshot().step
  const studied = { stepVersion: 1, studiedAt: '2026-01-02T03:04:05.000Z' }
  await answer(ready({ ...firstView, completed: true, studied }), 1)
  await saving
  expect(getStep.mock.lastCall?.[0]).toEqual({ courseId: 'course-a', stepId: 'second' })
  expect(snapshot().step).toBe(current)
  expect(snapshot().study).toBe('idle')
  expect(getProgram).toHaveBeenCalledTimes(2)
  expect(mark).toHaveBeenCalledTimes(1)
})

// Failure changes library/window.ts: retaining a body does not retain a superseded durable mark.
test('a newer edition can prove mark absence without replacing the old material', async () => {
  const { window, snapshot, answer } = await openStepWindow()
  const studied = { stepVersion: 1, studiedAt: '2026-01-02T03:04:05.000Z' }
  await answer(ready({ ...firstView, completed: true, studied }))
  window.onChange({ kind: 'invalidated', courseId: 'course-a', step: 'selected' })
  await answer(ready({ ...firstView, stepVersion: 2 }))
  expect(snapshot().step).toMatchObject({
    kind: 'ready',
    notice: 'version',
    view: { stepVersion: 1, completed: false, studied: null, blocks: firstView.blocks },
  })
})

// Failure changes library/window.ts: rejecting older material also rejects its older mark facts.
test.each([
  { stepVersion: 2, presentationRevision: 0 },
  { stepVersion: 1, presentationRevision: 2 },
])('obsolete material cannot clear the shown mark (%o)', async (edition) => {
  const mark = vi.fn<StudyRemote['markStudied']>()
  const { window, snapshot, answer } = await openStepWindow(mark)
  const studied = { stepVersion: 1, studiedAt: '2026-01-02T03:04:05.000Z' }
  const current = { ...firstView, ...edition, completed: true, studied }
  await answer(ready(current))
  const shown = snapshot().step
  expect(snapshot().study).toBe('studied')
  window.onChange({ kind: 'invalidated', courseId: 'course-a', step: 'selected' })
  await answer(ready(firstView))
  expect(snapshot().step).toBe(shown)
  expect(snapshot().study).toBe('studied')

  window.onChange({ kind: 'invalidated', courseId: 'course-a', step: 'selected' })
  await answer(ready({ ...firstView, ...edition }))
  expect(snapshot().study).toBe('idle')
  expect(mark).not.toHaveBeenCalled()
})

// Failure changes library/window.ts: removal retires only the withdrawn course's private operation.
test('authoritative course removal cancels its pending save but keeps another course unresolved', async () => {
  const pending = Promise.withResolvers<ReturnType<typeof refusal>>()
  const mark = vi
    .fn<StudyRemote['markStudied']>()
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(refusal('gateway/internal'))
  const { window, snapshot, getStep, getProgram, answer } = await openStepWindow(mark)
  await answer(ready(firstView))
  const saving = window.markStep(snapshot().step, document.createElement('button'))
  const firstSignal = mark.mock.lastCall?.[1]

  const other = { courseId: 'course-b', title: 'The other course' }
  getProgram.mockResolvedValue(ready({ ...program, ...other }))
  window.openProgram(other)
  await vi.waitFor(() => {
    expect(snapshot().program?.result.kind).toBe('ready')
  })
  window.selectLesson('module', 'lesson')
  await answer(ready({ ...firstView, courseId: other.courseId }))
  const otherOrigin = document.createElement('button')
  const otherSaving = window.markStep(snapshot().step, otherOrigin)
  const otherSignal = mark.mock.lastCall?.[1]
  await vi.waitFor(() => {
    expect(getStep).toHaveBeenCalledTimes(3)
  })
  await answer(refusal('gateway/internal'))
  await otherSaving
  expect(snapshot().study).toBe('status')

  window.onChange({ kind: 'invalidated', courseId: 'course-a' })
  expect(firstSignal?.aborted).toBe(false)
  window.onChange({ kind: 'invalidated', removed: 'course-a' })
  expect(firstSignal?.aborted).toBe(true)
  expect(otherSignal?.aborted).toBe(false)
  expect(snapshot().study).toBe('status')
  expect(window.dismissStudyStatus()).toBe(otherOrigin)
  pending.resolve(refusal('gateway/internal'))
  await saving
  expect(getStep).toHaveBeenCalledTimes(3)
  expect(mark).toHaveBeenCalledTimes(2)
})

// Failure changes reading/step-read.ts and library/window.ts: freshness preserves the material being read.
test('refresh updates same-edition navigation, offers newer editions, and rereads only on explicit replacement', async () => {
  const { window, snapshot, getStep, answer } = await openStepWindow()
  await answer(ready(firstView))
  const refresh = () => {
    window.onChange({ kind: 'opened', resumed: false })
  }
  refresh()
  const moved = { ...firstView, position: 2, next: { kind: 'program' } } as const
  await answer(ready(moved))
  expect(snapshot().step).toMatchObject({ kind: 'ready', view: moved })
  refresh()
  const blocks = secondView.blocks.map((block) => ({ ...block, markdown: 'Revised material.' }))
  const revised = { ...firstView, presentationRevision: 1, position: 3, blocks }
  await answer(ready(revised))
  expect(snapshot().step).toMatchObject({
    kind: 'ready',
    notice: 'presentation',
    publishedNavigation: { stepVersion: 1, presentationRevision: 1, next: revised.next },
    view: {
      position: 3,
      presentationRevision: 0,
      blocks: firstView.blocks,
      next: { kind: 'step', stepId: 'second' },
    },
  })
  const shown = snapshot().step
  refresh()
  const changed = { ...moved, stepVersion: 2, blocks }
  await answer(ready(changed))
  expect(snapshot().step).toMatchObject({
    ...shown,
    notice: 'version',
    publishedNavigation: { stepVersion: 2, presentationRevision: 0, next: changed.next },
  })
  window.replaceStep()
  expect(snapshot().step?.kind).toBe('loading')
  expect(getStep.mock.lastCall?.[0]).toEqual({ courseId: 'course-a', stepId: 'first' })
  await answer(ready(changed))
  expect(snapshot().step).toMatchObject({ kind: 'ready', view: changed })
  expect(snapshot().step).not.toHaveProperty('notice')
})

// Failure changes reading/step-read.ts and library/window.ts: a published target can disappear before replacement.
test('a removed replacement keeps the exact shown material and disables further replacement and Next', async () => {
  const { window, snapshot, getProgram, getStep, answer } = await openStepWindow()
  await answer(ready(firstView))
  window.onChange({ kind: 'opened', resumed: false })
  await answer(ready({ ...firstView, stepVersion: 2 }))
  window.replaceStep()
  await answer(refusal('dsh-learn/entity-not-found'))
  expect(snapshot().step).toMatchObject({ kind: 'ready', notice: 'removed', view: firstView })
  expect(snapshot().programNotice).toBe('target-unavailable')
  expect(getProgram).toHaveBeenCalledTimes(3)
  window.replaceStep()
  window.nextStep()
  window.retryStep()
  expect(getStep).toHaveBeenCalledTimes(3)
  expect(getProgram).toHaveBeenCalledTimes(3)
})

// Failure changes library/window.ts and reading/step-read.ts: a missing marker must not erase the reader's previous material.
test.each([false, true])(
  'a vanished marker restores the previously shown step (previous target also removed: %s)',
  async (bothRemoved) => {
    const { window, snapshot, getProgram, answer } = await openStepWindow()
    await answer(ready(firstView))
    window.selectStep('second')
    expect(snapshot().step).toMatchObject({ kind: 'loading', address: { stepId: 'second' } })
    if (bothRemoved) {
      getProgram.mockResolvedValueOnce(ready({ ...program, changeNumber: 2, modules: [] }))
      window.onChange({ kind: 'invalidated', courseId: 'course-a', step: 'selected' })
      await vi.waitFor(() => {
        expect(snapshot().program?.pending).toBe(false)
      })
    }
    await answer(refusal('dsh-learn/entity-not-found'))
    expect(snapshot()).toMatchObject({
      step: { kind: 'ready', address: { stepId: 'first' }, view: firstView },
      program: { target: { stepId: 'first' } },
      programNotice: 'target-unavailable',
    })
    expect(getProgram).toHaveBeenCalledTimes(2)
  },
)

// Failure changes reading/step-read.ts and library/window.ts: current course refusals close the route.
test.each([
  ['dsh-learn/course-not-found', 'missing'],
  ['dsh-learn/course-deleting', 'deleting'],
])('a step read refused as %s returns to the library', async (code, notice) => {
  const { snapshot, answer } = await openStepWindow()
  await answer(refusal(code))
  expect(snapshot()).toMatchObject({ program: null, step: null, programNotice: notice })
})

// Failure changes reading/step-read.ts: the addressed failure never becomes material from a different target.
test.each([
  [new Error('Local read failed'), 'unavailable'],
  [ready(secondView), 'unavailable'],
  [refusal('dsh-learn/storage-unavailable'), 'unavailable'],
  [refusal('dsh-learn/module-not-prepared'), 'not-prepared'],
  [refusal('dsh-learn/diagnostic-required'), 'diagnostic-required'],
  [refusal('dsh-learn/entity-not-found'), 'removed'],
] as const)(
  'a refused or mismatched initial read leaves the same target in the error state (%#)',
  async (reply, reason) => {
    const { snapshot, answer } = await openStepWindow()
    await answer(reply)
    expect(snapshot().step).toMatchObject({
      kind: 'failed',
      reason,
      address: { courseId: 'course-a', stepId: 'first' },
    })
  },
)

// Failure changes library/window.ts: retry is tied to the requested step, not a stale ordinal.
test('Next revalidates published order, and a read failure retries that same destination', async () => {
  const { window, snapshot, getProgram, getStep, answer } = await openStepWindow()
  await answer(ready(firstView))
  const third = { ...second, stepId: 'third' }
  const ordered = (steps: typeof lesson.steps): ProgramView => ({
    ...program,
    changeNumber: 2,
    modules: [{ ...module, lessons: [{ ...lesson, steps }] }],
  })
  getProgram.mockResolvedValueOnce(ready(ordered([first, third, second])))
  window.nextStep()
  await vi.waitFor(() => {
    expect(snapshot().programNotice).toBe('target-unavailable')
  })
  expect(snapshot().step).toMatchObject({ kind: 'ready', view: firstView })
  expect(getStep.mock.lastCall?.[0]).toEqual({ courseId: 'course-a', stepId: 'first' })

  getProgram.mockResolvedValue(ready(ordered([first, second])))
  window.nextStep()
  await vi.waitFor(() => {
    expect(snapshot().step).toMatchObject({ kind: 'loading', address: { stepId: 'second' } })
  })
  await answer(refusal('dsh-learn/content-unavailable'))
  expect(snapshot().step).toMatchObject({
    kind: 'failed',
    reason: 'content-unavailable',
    address: { stepId: 'second' },
  })
  const checking = Promise.withResolvers<Awaited<ReturnType<ProgramRemote['getProgram']>>>()
  getProgram.mockReturnValueOnce(checking.promise)
  window.onChange({ kind: 'invalidated', courseId: 'course-a', step: 'selected' })
  const oldAttempt = getStep.mock.lastCall?.[1]
  expect(oldAttempt?.aborted).toBe(false)
  window.retryStep()
  window.retryStep()
  expect(oldAttempt?.aborted).toBe(true)
  await answer(ready(secondView))
  expect(snapshot().step).toMatchObject({ kind: 'failed', address: { stepId: 'second' } })
  checking.resolve(ready(ordered([first, second])))
  await vi.waitFor(() => {
    expect(snapshot().step?.kind).toBe('loading')
  })
  expect(getStep.mock.lastCall?.[0]).toEqual({ courseId: 'course-a', stepId: 'second' })
  await answer(ready(secondView))
  window.nextStep()
  await vi.waitFor(() => {
    expect(snapshot().program?.target).toBeNull()
  })
  window.returnToProgram()
  expect(snapshot().step).toBeNull()
  expect(getStep.mock.calls.map(([request]) => request.stepId)).toEqual([
    'first',
    'second',
    'second',
    'second',
  ])
})

// Failure changes library/window.ts and reading/step-read.ts: queued Next must use confirmed navigation.
test.each([1, 2])(
  'queued Next follows the new order while showing version 1 (refresh: version %i)',
  async (stepVersion) => {
    const { window, snapshot, getProgram, getStep, answer } = await openStepWindow()
    await answer(ready(firstView))
    const checked = Promise.withResolvers<Awaited<ReturnType<ProgramRemote['getProgram']>>>()
    getProgram.mockReturnValueOnce(checked.promise)
    window.onChange({ kind: 'invalidated', courseId: 'course-a', step: 'selected' })
    window.nextStep()
    const third = { ...second, stepId: 'third' }
    const changed: StepView = {
      ...firstView,
      stepVersion,
      position: 2,
      completed: stepVersion === 2,
      next: { kind: 'step', stepId: 'third', skippedModuleTitles: [] },
    }
    await answer(ready(changed))
    expect(snapshot().step).toMatchObject({
      kind: 'ready',
      view: stepVersion === 2 ? firstView : changed,
    })
    if (stepVersion === 2) expect(snapshot().step).toHaveProperty('notice', 'version')
    checked.resolve(
      ready({
        ...program,
        changeNumber: 2,
        modules: [
          {
            ...module,
            lessons: [
              {
                ...lesson,
                totalSteps: 3,
                steps: [
                  { ...second, position: 1 },
                  { ...first, position: 2 },
                  { ...third, position: 3 },
                ],
              },
            ],
          },
        ],
      }),
    )
    await vi.waitFor(() => {
      expect(snapshot().program?.pending).toBe(false)
    })
    expect(getStep.mock.calls.map(([request]) => request.stepId)).toEqual([
      'first',
      'first',
      'third',
    ])
    expect(snapshot()).toMatchObject({ program: { target: { stepId: 'third' } } })
    expect(snapshot().programNotice).toBeUndefined()
  },
)

// Failure changes library/window.ts: Next follows published lessons and skips unprepared modules.
test('Next crosses a lesson and an unprepared module using the published destination', async () => {
  const { window, snapshot, getProgram, getStep, answer } = await openStepWindow()
  const anotherLesson = { ...lesson, lessonId: 'another-lesson', steps: [second] }
  const nextModule = {
    ...module,
    moduleId: 'next-module',
    lessons: [
      { ...lesson, lessonId: 'next-module-lesson', steps: [{ ...second, stepId: 'third' }] },
    ],
  }
  getProgram.mockResolvedValue(
    ready({
      ...program,
      changeNumber: 2,
      modules: [
        { ...module, lessons: [{ ...lesson, steps: [first] }, anotherLesson] },
        {
          ...module,
          moduleId: 'unprepared',
          title: 'Not prepared',
          readiness: 'not-prepared',
          lessons: [],
        },
        nextModule,
      ],
    }),
  )
  await answer(ready(firstView))
  window.nextStep()
  await vi.waitFor(() => {
    expect(snapshot().program?.target?.lesson.lessonId).toBe('another-lesson')
  })
  await answer(
    ready({
      ...secondView,
      next: { kind: 'step', stepId: 'third', skippedModuleTitles: ['Not prepared'] },
    }),
  )
  expect(snapshot().step).toMatchObject({
    kind: 'ready',
    view: { next: { skippedModuleTitles: ['Not prepared'] } },
  })
  window.nextStep()
  await vi.waitFor(() => {
    expect(snapshot().program?.target?.moduleId).toBe('next-module')
  })
  expect(getStep.mock.calls.map(([request]) => request)).toEqual([
    { courseId: 'course-a', stepId: 'first' },
    { courseId: 'course-a', stepId: 'second' },
    { courseId: 'course-a', stepId: 'third' },
  ])
})

// Failure changes library/window.ts: refreshing the program can close admission before Next.
test('a current diagnostic gate prevents Next even when the advertised target is still published', async () => {
  const { window, snapshot, getProgram, getStep, answer } = await openStepWindow()
  await answer(ready(firstView))
  getProgram.mockResolvedValueOnce(ready({ ...program, awaitingDiagnostic: true }))
  window.nextStep()
  await vi.waitFor(() => {
    expect(snapshot().program?.pending).toBe(false)
  })
  expect(snapshot()).toMatchObject({
    step: { kind: 'ready', view: firstView },
    programNotice: 'target-unavailable',
  })
  expect(getStep).toHaveBeenCalledTimes(1)
})

// Failure changes library/window.ts: retry and Next do not use a vanished or superseded selection.
test('a removed current step blocks Next and a removed failed step blocks retry', async () => {
  const { window, snapshot, getProgram, getStep, answer } = await openStepWindow()
  await answer(ready(firstView))
  const unprepared: ProgramView['modules'][number] = {
    ...module,
    moduleId: 'future',
    readiness: 'not-prepared',
    caption: 'not-prepared',
    lessons: [],
  }
  const removed: ProgramView = {
    ...program,
    changeNumber: 2,
    modules: [unprepared, { ...module, lessons: [{ ...lesson, steps: [second] }] }],
  }
  getProgram.mockResolvedValueOnce(ready(removed))
  window.nextStep()
  await vi.waitFor(() => {
    expect(snapshot().program?.pending).toBe(false)
  })
  expect(snapshot().step).toMatchObject({ kind: 'ready', view: firstView })
  expect(snapshot().programNotice).toBe('target-unavailable')
  window.selectStep('second')
  await answer(refusal('dsh-learn/storage-unavailable'))
  getProgram.mockResolvedValueOnce(ready({ ...removed, modules: [unprepared] }))
  window.retryStep()
  await vi.waitFor(() => {
    expect(snapshot().program?.pending).toBe(false)
  })
  expect(snapshot().step).toMatchObject({ kind: 'failed', address: { stepId: 'second' } })
  expect(snapshot().programNotice).toBe('target-unavailable')
  expect(getStep).toHaveBeenCalledTimes(2)
})

// Failure changes library/window.ts or reading/step-read.ts: outline retry and diagnostic recovery are separate intents.
test('outline retry preserves material; a diagnostic refusal waits for the unlock event', async () => {
  const { window, snapshot, getProgram, getStep, answer } = await openStepWindow()
  await answer(ready(firstView))
  getProgram.mockResolvedValueOnce(refusal('dsh-learn/storage-unavailable'))
  window.onChange({ kind: 'preparation', courseId: 'course-a' })
  await vi.waitFor(() => {
    expect(snapshot().program?.refreshFailure).toMatchObject({ kind: 'retryable' })
  })
  window.retryProgram()
  expect(snapshot().step).toMatchObject({ kind: 'ready', view: firstView })
  expect(getStep).toHaveBeenCalledTimes(1)
  await vi.waitFor(() => {
    expect(snapshot().program?.pending).toBe(false)
  })
  window.selectStep('second')
  await answer(refusal('dsh-learn/diagnostic-required'))
  const unlocked = Promise.withResolvers<Awaited<ReturnType<ProgramRemote['getProgram']>>>()
  getProgram.mockReturnValueOnce(unlocked.promise)
  window.retryStep()
  expect(getProgram).toHaveBeenCalledTimes(3)
  expect(getStep).toHaveBeenCalledTimes(2)
  window.onChange({ kind: 'invalidated', courseId: 'course-a', step: 'selected' })
  await answer(ready(secondView))
  unlocked.resolve(ready(program))
  await vi.waitFor(() => {
    expect(snapshot().program?.pending).toBe(false)
  })
  expect(snapshot().step).toMatchObject({ kind: 'ready', view: secondView })
  expect(getStep).toHaveBeenCalledTimes(3)
})

// Failure changes reading/step-read.ts or library/window.ts: late observations cannot overwrite a reread edition.
test('an accepted replacement supersedes queued Next and older editions never roll it back', async () => {
  const { window, getStep, getProgram, snapshot, answer } = await openStepWindow()
  await answer(ready(firstView))
  window.onChange({ kind: 'opened', resumed: false })
  const newer = { ...firstView, stepVersion: 2, presentationRevision: 1 }
  await answer(ready(newer))
  const checked = Promise.withResolvers<Awaited<ReturnType<ProgramRemote['getProgram']>>>()
  getProgram.mockReturnValueOnce(checked.promise)
  window.nextStep()
  window.replaceStep()
  await answer(ready(newer))
  checked.resolve(ready(program))
  await vi.waitFor(() => {
    expect(snapshot().program?.pending).toBe(false)
  })
  for (const obsolete of [firstView, { ...newer, presentationRevision: 0 }]) {
    window.onChange({ kind: 'opened', resumed: false })
    await answer(ready(obsolete))
    expect(snapshot().step).toMatchObject({ kind: 'ready', view: newer })
  }
  window.onChange({ kind: 'opened', resumed: false })
  await answer(refusal('dsh-learn/storage-unavailable'))
  expect(snapshot().step).toMatchObject({ kind: 'ready', view: newer })
  window.onChange({ kind: 'opened', resumed: false })
  await answer(refusal('dsh-learn/diagnostic-required'))
  expect(snapshot().step).toMatchObject({ kind: 'failed', reason: 'diagnostic-required' })
  expect(snapshot().step).not.toHaveProperty('view')
  expect(snapshot().step).not.toHaveProperty('previous', newer)
  expect(getStep.mock.calls.every(([address]) => address.stepId === 'first')).toBe(true)
})

async function openMountedLesson(container: HTMLElement) {
  const pane = within(container)
  fireEvent.click(pane.getByRole('button', { name: course.title }))
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: 'Content' }))
    return Promise.resolve()
  })
  fireEvent.click(pane.getByRole('button', { name: /^1\.1 The lesson(?: |$)/u }))
}

const newerExercise: StepReply = {
  ok: false,
  error: { code: 'dsh-learn/content-unavailable', details: { reason: 'record-newer' } },
}

function focusBeforeNewerExercise(
  Copy: Awaited<ReturnType<typeof mountPlugin>>['tab']['component'],
  container: HTMLElement,
  input: HTMLElement,
  otherCopy: boolean,
): HTMLElement {
  const heading = within(container).getByRole('heading', { name: 'The lesson' })
  const focused = otherCopy
    ? within(render(<Copy visible />).container).getByRole('button', { name: 'Next step' })
    : input
  focused.focus()
  expect(document.activeElement).toBe(focused)
  return otherCopy ? focused : heading
}

test('a historical exercise stays read-only and ignores current draft events', async () => {
  const saveDraft = vi.fn<DraftRemote['saveDraft']>()
  const fixtureLesson = {
    ...lesson,
    steps: [{ ...first, kind: 'exercise', exerciseType: 'text' } as const, second],
  }
  const mounted = await mountPlugin(apply, {
    language: 'en',
    saveDraft,
    step: () => Promise.resolve(ready({ ...exerciseView, isCurrentVersion: false })),
    program: () => ready({ ...program, modules: [{ ...module, lessons: [fixtureLesson] }] }),
  })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const tab = render(<Copy visible />)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  await openMountedLesson(tab.container)
  const pane = within(tab.container)
  const input = await pane.findByRole<HTMLInputElement>('textbox', { name: 'Answer' })
  expect(input.readOnly).toBe(true)
  expect(pane.getByText('First material.')).toBeDefined()
  expect(pane.queryByRole('button', { name: 'Next step' })).toBeNull()
  fireEvent.change(input, { target: { value: 'Not an editable draft' } })
  await act(() => {
    mounted.open({
      topic: 'draft',
      cursor: { epoch: 'one', sequence: 1 },
      courseId: 'course-a',
      stepId: 'first',
      revision: 3,
    })
    return Promise.resolve()
  })
  expect(mounted.stepRequests).toEqual([{ courseId: 'course-a', stepId: 'first' }])
  expect(input.getAttribute('value')).toBe('')
  expect(pane.queryByRole('button', { name: 'Copy' })).toBeNull()
  expect(saveDraft).not.toHaveBeenCalled()
})

test.each(['loaded', 'none', 'failed', 'newer', 'newer-after-read', 'newer-other-copy'] as const)(
  'shows a %s fixture draft in the ordinary lesson shell',
  async (state) => {
    const draft =
      state === 'loaded'
        ? ({
            state,
            draft: {
              stepVersion: 1,
              variantId: null,
              revision: 3,
              answer: { kind: 'text', value: '  цикл событий 🧩  ' },
              updatedAt: '2026-01-02T03:04:05.000Z',
            },
          } as const)
        : ({ state: state === 'failed' ? 'failed' : 'none' } as const)
    const reply: StepReply =
      state === 'newer'
        ? newerExercise
        : ready({ ...exerciseView, exercise: { ...exerciseView.exercise, draft } })
    const step = vi.fn<StepRemote['getStep']>().mockResolvedValue(reply)
    const fixtureLesson = {
      ...lesson,
      steps: [{ ...first, kind: 'exercise', exerciseType: 'text' } as const, second],
    }
    const mounted = await mountPlugin(apply, {
      language: 'en',
      step,
      program: () => ready({ ...program, modules: [{ ...module, lessons: [fixtureLesson] }] }),
    })
    disposals.push(mounted.dispose)
    const Copy = mounted.tab.component
    const tab = render(<Copy visible />)
    await act(() => {
      mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
      return Promise.resolve()
    })
    await openMountedLesson(tab.container)
    const pane = within(tab.container)
    await pane.findByRole('heading', { name: 'The lesson' })
    expect(
      pane.getByRole('button', { name: 'Step 1 of 2, exercise, current, not completed' }),
    ).toBeDefined()
    expect(step.mock.calls.map(([address]) => address)).toStrictEqual([
      { courseId: 'course-a', stepId: 'first' },
    ])
    if (state === 'newer') {
      expect((await pane.findByRole('alert')).textContent).toContain('Update the plugin.')
      expect(pane.queryByRole('textbox', { name: 'Answer' })).toBeNull()
    } else {
      const input = await pane.findByRole('textbox', { name: 'Answer' })
      expect(input).toBeInstanceOf(HTMLInputElement)
      expect(input.getAttribute('type')).toBe('text')
      expect(input.getAttribute('value')).toBe(state === 'loaded' ? '  цикл событий 🧩  ' : '')
      expect(input.hasAttribute('readonly')).toBe(true)
      input.focus()
      expect(document.activeElement).toBe(input)
      expect(pane.getByText('First material.')).toBeDefined()
      expect(pane.getByRole('button', { name: 'Next step' })).toBeDefined()
      if (state.startsWith('newer-')) {
        const focusAfterRefusal = focusBeforeNewerExercise(
          Copy,
          tab.container,
          input,
          state.endsWith('other-copy'),
        )
        step.mockResolvedValueOnce(newerExercise)
        await act(() => {
          mounted.open({
            topic: 'course',
            cursor: { epoch: 'one', sequence: 1 },
            courseId: 'course-a',
          })
          return Promise.resolve()
        })
        expect((await pane.findByRole('alert')).textContent).toContain('Update the plugin.')
        expect(pane.getByText('First material.')).toBeDefined()
        expect(pane.queryByRole('textbox', { name: 'Answer' })).toBeNull()
        expect(document.activeElement).toBe(focusAfterRefusal)
      }
      if (state === 'loaded') {
        step.mockResolvedValueOnce(ready(secondView))
        fireEvent.click(pane.getByRole('button', { name: 'Next step' }))
        expect(await pane.findByText('Theory · 0 points')).toBeDefined()
        expect(pane.queryByRole('textbox', { name: 'Answer' })).toBeNull()
      }
      act(() => {
        mounted.switchTo('ru')
      })
      const notice = pane.queryByText('Сохранённый ответ не читается')
      if (state === 'failed')
        expect(notice?.closest('[role="alert"]')).toBe(pane.getByRole('alert'))
      else expect(notice).toBeNull()
    }
    expect(
      pane.queryByRole('button', {
        name: /Submit|Check answer|Mark as studied|Отправить|Проверить ответ|Отметить изученным/u,
      }),
    ).toBeNull()
  },
)

// Failure changes client/library/window.ts and client/reading/step-read.ts.
test('lesson and marker selection read exactly one request per window and abort an obsolete marker', async () => {
  const stalled = Promise.withResolvers<ReturnType<typeof ready<StepView>>>()
  const selected = Promise.withResolvers<StepReply>()
  const step = vi
    .fn<StepRemote['getStep']>()
    .mockReturnValueOnce(stalled.promise)
    .mockReturnValueOnce(selected.promise)
  const leftSave = vi.fn<PlaceRemote['saveLastPlace']>(confirmPlace)
  const rightSave = vi.fn<PlaceRemote['saveLastPlace']>(confirmPlace)
  const left = await mountPlugin(apply, {
    language: 'en',
    program: () => ready(program),
    step,
    savePlace: leftSave,
  })
  const right = await mountPlugin(apply, {
    language: 'en',
    program: () => ready(program),
    step: () => Promise.resolve(ready(firstView)),
    savePlace: rightSave,
  })
  disposals.push(left.dispose, right.dispose)
  const Left = left.tab.component
  const Right = right.tab.component
  const leftTab = render(<Left visible />)
  const a = within(leftTab.container)
  const copy = within(render(<Left visible />).container)
  const rightTab = render(<Right visible />).container
  await act(() => {
    for (const window of [left, right]) {
      window.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    }
    return Promise.resolve()
  })
  vi.useFakeTimers()
  for (const pane of [leftTab.container, rightTab]) await openMountedLesson(pane)
  await act(() => vi.advanceTimersByTimeAsync(100))
  const marker = copy.getByRole('button', { name: 'Step 2 of 2, text, not completed' })
  marker.focus()
  fireEvent.click(marker)
  const otherScope = {
    visible: true,
    scope: { sessionId: 'another-chat', cwd: 'another-workspace' },
  }
  leftTab.rerender(<Left {...otherScope} />)
  expect(left.stepRequests).toEqual([
    { courseId: 'course-a', stepId: 'first' },
    { courseId: 'course-a', stepId: 'second' },
  ])
  expect(right.stepRequests).toEqual([{ courseId: 'course-a', stepId: 'first' }])
  expect(left.rawRequests).toEqual([{ after: null }])
  expect(right.rawRequests).toEqual([{ after: null }])
  expect(step.mock.calls[0]?.[1]).toHaveProperty('aborted', true)
  await act(async () => {
    stalled.resolve(ready(firstView))
    await vi.advanceTimersByTimeAsync(80)
  })
  const markerName = 'Step 2 of 2, text, current, not completed'
  expect(a.getByRole('button', { name: markerName })).toHaveProperty('ariaCurrent', 'step')
  expect(copy.getByRole('button', { name: markerName })).toBe(marker)
  expect(a.queryByText('First material.')).toBeNull()
  expect(a.queryByText('Loading material…')).toBeNull()
  expect(leftSave).not.toHaveBeenCalled()
  await act(() => {
    selected.resolve(ready(secondView))
    return selected.promise
  })
  expect(a.getByRole('button', { name: markerName })).toHaveProperty('ariaCurrent', 'step')
  expect(document.activeElement).toBe(marker)
  expect(leftSave.mock.calls).toEqual([
    [{ courseId: 'course-a', stepId: 'second' }, expect.any(AbortSignal)],
  ])
  expect(rightSave.mock.calls).toEqual([
    [{ courseId: 'course-a', stepId: 'first' }, expect.any(AbortSignal)],
  ])
  expect(within(rightTab).getByText('First material.')).toBeDefined()
})

const confirmPlace = (place: SaveLastPlaceRequest) =>
  Promise.resolve(ready({ ...place, openedAt: '2026-01-02T03:04:05.000Z' }))

const withoutFirstStep = {
  ...program,
  changeNumber: 2,
  modules: [
    { ...module, lessons: [{ ...lesson, totalSteps: 1, steps: [{ ...second, position: 1 }] }] },
  ],
}
const movedLesson = { ...lesson, lessonId: 'moved', title: 'The moved lesson', steps: [first] }
const movedFirstStep = {
  ...withoutFirstStep,
  modules: [{ ...module, lessons: [movedLesson] }],
}
const continuePage = {
  ...normalPage,
  items: normalPage.items.map((item) => ({ ...item, canContinue: true })),
}
const continueList: NonNullable<Parameters<typeof mountPlugin>[1]['list']> = (request) =>
  ready(request.hasActivity ? { ...continuePage, items: [], total: 0 } : continuePage)

/**
 * @param options - Controlled replies for this specific mounted Continue transition.
 * @returns The real owner panel copy with a confirmed eligible row.
 */
async function mountContinue(options: Omit<Parameters<typeof mountPlugin>[1], 'language'>) {
  const mounted = await mountPlugin(apply, { language: 'en', list: continueList, ...options })
  disposals.push(mounted.dispose)
  const Tab = mounted.tab.component
  const copy = render(<Tab visible />)
  const pane = within(copy.container)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  return { mounted, pane, copy }
}

const continueName = 'Continue Concurrency in Python'

// Failure changes library/window.ts: a confirmed opening has no independent invalidation.
test('returning to warm My Learning rereads its rows and recent after a displayed place', async () => {
  const ack = Promise.withResolvers<Awaited<ReturnType<PlaceRemote['saveLastPlace']>>>()
  const savePlace = vi.fn<PlaceRemote['saveLastPlace']>().mockReturnValue(ack.promise)
  const activityPage = {
    ...continuePage,
    items: continuePage.items.map((item) => ({
      ...item,
      title: 'Concurrency after studying',
      lastActivityAt: '2026-01-02T03:04:05.000Z',
      currentLesson: {
        lesson: { moduleId: 'module', lessonId: 'lesson', number: '1.1', title: 'The lesson' },
        completedSteps: 0,
        totalSteps: 2,
        nextLessonTitle: null,
      },
    })),
  }
  const list = vi.fn<typeof continueList>()
  list.mockImplementationOnce(continueList).mockImplementationOnce(continueList)
  list.mockReturnValueOnce(ready(activityPage)).mockReturnValueOnce(ready(activityPage))
  const mounted = await mountPlugin(apply, {
    language: 'en',
    list,
    savePlace,
    resume: () => Promise.resolve(ready({ kind: 'step', reason: 'first-step', stepId: 'first' })),
    program: () => ready(program),
    step: () => Promise.resolve(ready(firstView)),
  })
  disposals.push(mounted.dispose)
  const Tab = mounted.tab.component
  const pane = within(render(<Tab visible />).container)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  expect(mounted.requests).toHaveLength(2)
  fireEvent.click(pane.getByRole('button', { name: continueName }))
  expect(await pane.findByText('First material.')).toBeDefined()
  expect(savePlace).toHaveBeenCalledExactlyOnceWith(
    { courseId: 'course-a', stepId: 'first' },
    expect.any(AbortSignal),
  )
  await act(() => {
    ack.resolve(
      ready({ courseId: 'course-a', stepId: 'first', openedAt: '2026-01-02T03:04:05.000Z' }),
    )
    return ack.promise
  })
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: 'My Learning' }))
    return Promise.resolve()
  })
  expect(mounted.requests).toEqual([
    { section: 'in-progress', offset: 0 },
    { section: 'in-progress', hasActivity: true, sort: '-lastActivityAt', limit: 2 },
    { section: 'in-progress', offset: 0 },
    { section: 'in-progress', hasActivity: true, sort: '-lastActivityAt', limit: 2 },
  ])
  const rows = within(pane.getByRole('list', { name: 'Learning now' }))
  const recent = within(pane.getByRole('list', { name: 'Recent courses' }))
  expect(rows.getByRole('button', { name: 'Concurrency after studying' })).toBeDefined()
  expect(recent.getByText('Completed 0 of 2 steps in the lesson')).toBeDefined()
  expect(document.activeElement).toBe(pane.getByRole('heading', { name: 'My Learning' }))
  expect(savePlace).toHaveBeenCalledTimes(1)
})

// Failure changes library/window.ts or the place acknowledgement adapter, not library layout.
test.for([
  { timing: 'returned and settled', readCount: 6, heldAt: 0 },
  { timing: 'older rows still pending', readCount: 5, heldAt: 3 },
  { timing: 'older cards still pending', readCount: 6, heldAt: 4 },
] as const)(
  'a late place acknowledgement refreshes only the current library ($timing)',
  async ({ readCount, heldAt }) => {
    const ack = Promise.withResolvers<Awaited<ReturnType<PlaceRemote['saveLastPlace']>>>()
    const savePlace = vi.fn<PlaceRemote['saveLastPlace']>().mockReturnValue(ack.promise)
    const old = Promise.withResolvers<ListReply>()
    const newRows = Promise.withResolvers<ListReply>()
    const list = vi.fn<typeof continueList>().mockImplementation((request) => {
      const count = list.mock.calls.length
      if (count === heldAt) return old.promise
      if (count === readCount - 1) return newRows.promise
      if (count === readCount) return ready(pageAfterPlace)
      return continueList(request)
    })
    const { mounted, pane } = await mountContinue({
      list,
      savePlace,
      resume: () => Promise.resolve(ready({ kind: 'step', reason: 'first-step', stepId: 'first' })),
      program: () => ready(program),
      step: () => Promise.resolve(ready(firstView)),
    })
    fireEvent.click(pane.getByRole('button', { name: continueName }))
    expect(await pane.findByText('First material.')).toBeDefined()
    await act(() => {
      fireEvent.click(pane.getByRole('button', { name: 'My Learning' }))
      return Promise.resolve()
    })
    const heading = pane.getByRole('heading', { name: 'My Learning' })
    expect(document.activeElement).toBe(heading)
    expect(mounted.requests).toHaveLength(heldAt === 3 ? 3 : 4)
    expect(pane.queryByText('Concurrency after acknowledgement')).toBeNull()
    await act(() => {
      ack.resolve(
        ready({ courseId: 'course-a', stepId: 'first', openedAt: '2026-01-02T03:04:05.000Z' }),
      )
      return ack.promise
    })
    await act(() => {
      old.resolve(ready(stalePlacePage))
      return old.promise
    })
    expect(pane.queryByText('Obsolete pre-acknowledgement snapshot')).toBeNull()
    expect(mounted.requests).toHaveLength(readCount - 1)
    await act(() => {
      newRows.resolve(ready(pageAfterPlace))
      return newRows.promise
    })
    expect(mounted.requests.slice(-2)).toEqual([
      { section: 'in-progress', offset: 0 },
      { section: 'in-progress', hasActivity: true, sort: '-lastActivityAt', limit: 2 },
    ])
    const rows = within(pane.getByRole('list', { name: 'Learning now' }))
    const cards = within(pane.getByRole('list', { name: 'Recent courses' }))
    expect(rows.getByRole('button', { name: 'Concurrency after acknowledgement' })).toBeDefined()
    expect(cards.getByRole('heading', { name: 'Concurrency after acknowledgement' })).toBeDefined()
    expect(document.activeElement).toBe(heading)
    expect(savePlace).toHaveBeenCalledExactlyOnceWith(
      { courseId: 'course-a', stepId: 'first' },
      expect.any(AbortSignal),
    )
  },
)

const labelledPlacePage = (title: string) => ({
  ...continuePage,
  items: continuePage.items.map((item) => ({
    ...item,
    title,
    lastActivityAt: '2026-01-02T03:04:05.000Z',
  })),
})
const pageAfterPlace = labelledPlacePage('Concurrency after acknowledgement')
const stalePlacePage = labelledPlacePage('Obsolete pre-acknowledgement snapshot')

// Non-authoritative replies cannot read or retry; an exact reply waits for a visible copy.
test.for(['lost reply', 'foreign course', 'foreign step', 'disposed', 'hidden copy'] as const)(
  'late place settlement respects the library boundary with %s',
  async (boundary) => {
    const ack = Promise.withResolvers<Awaited<ReturnType<PlaceRemote['saveLastPlace']>>>()
    const savePlace = vi.fn<PlaceRemote['saveLastPlace']>().mockReturnValue(ack.promise)
    const { mounted, pane, copy } = await mountContinue({
      savePlace,
      resume: () => Promise.resolve(ready({ kind: 'step', reason: 'first-step', stepId: 'first' })),
      program: () => ready(program),
      step: () => Promise.resolve(ready(firstView)),
    })
    fireEvent.click(pane.getByRole('button', { name: continueName }))
    expect(await pane.findByText('First material.')).toBeDefined()
    await act(() => {
      fireEvent.click(pane.getByRole('button', { name: 'My Learning' }))
      return Promise.resolve()
    })
    expect(mounted.requests).toHaveLength(4)
    const Tab = mounted.tab.component
    if (boundary === 'hidden copy') copy.rerender(<Tab visible={false} />)
    if (boundary === 'disposed') {
      await act(mounted.dispose)
      expect(savePlace.mock.calls[0]?.[1].aborted).toBe(true)
    }
    await act(() => {
      if (boundary === 'lost reply') ack.reject(new Error('No place acknowledgement'))
      else
        ack.resolve(
          ready({
            courseId: boundary === 'foreign course' ? 'course-b' : 'course-a',
            stepId: boundary === 'foreign step' ? 'second' : 'first',
            openedAt: '2026-01-02T03:04:05.000Z',
          }),
        )
      return Promise.allSettled([ack.promise])
    })
    expect(mounted.requests).toHaveLength(4)
    expect(savePlace).toHaveBeenCalledTimes(1)
    if (boundary === 'hidden copy') {
      await act(() => {
        copy.rerender(<Tab visible />)
        return Promise.resolve()
      })
      expect(mounted.requests.slice(4)).toEqual([
        { section: 'in-progress', offset: 0 },
        { section: 'in-progress', hasActivity: true, sort: '-lastActivityAt', limit: 2 },
      ])
    }
  },
)

const exerciseProgram = {
  ...program,
  modules: [
    {
      ...module,
      lessons: [
        {
          ...lesson,
          steps: [{ ...first, kind: 'exercise', exerciseType: 'text' } as const, second],
        },
      ],
    },
  ],
}

const draftStep = (value: string, revision: number): StepReply =>
  ready({
    ...exerciseView,
    exercise: {
      ...exerciseView.exercise,
      draft: {
        state: 'loaded',
        draft: {
          stepVersion: 1,
          revision,
          variantId: null,
          answer: { kind: 'text', value },
          updatedAt: '2026-01-02T03:04:05.000Z',
        },
      },
    },
  })

// Failure changes library/window.ts: the first pending addressed exercise owns its draft events.
test.for(['ordinary step', 'Continue step', 'Continue outline'] as const)(
  'an initial draft invalidation holds the same foreground wait during %s',
  async (lane) => {
    const material = Promise.withResolvers<StepReply>()
    const outline = Promise.withResolvers<Awaited<ReturnType<ProgramRemote['getProgram']>>>()
    const fresh = Promise.withResolvers<StepReply>()
    const step = vi.fn<StepRemote['getStep']>().mockReturnValueOnce(material.promise)
    step.mockReturnValueOnce(fresh.promise)
    const saveDraft = vi.fn<DraftRemote['saveDraft']>()
    const savePlace = vi.fn<PlaceRemote['saveLastPlace']>(confirmPlace)
    const resume = vi
      .fn<ResumeRemote['getResumeTarget']>()
      .mockResolvedValue(ready({ kind: 'step', reason: 'last-place', stepId: 'first' }))
    const { mounted, pane } = await mountContinue({
      saveDraft,
      savePlace,
      step,
      resume,
      program: () => (lane === 'Continue outline' ? outline.promise : ready(exerciseProgram)),
    })
    if (lane === 'ordinary step') {
      fireEvent.click(pane.getByRole('button', { name: course.title }))
      fireEvent.click(await pane.findByRole('button', { name: 'Content' }))
      const lessonButton = await pane.findByRole('button', { name: /^1\.1 The lesson(?: |$)/u })
      vi.useFakeTimers()
      fireEvent.click(lessonButton)
    } else {
      vi.useFakeTimers()
      fireEvent.click(pane.getByRole('button', { name: continueName }))
    }
    await act(() => vi.advanceTimersByTimeAsync(200))
    const wait = pane.getByRole('status')
    expect(mounted.stepRequests).toEqual([{ courseId: 'course-a', stepId: 'first' }])
    if (lane === 'Continue outline') {
      await act(() => {
        material.resolve(draftStep('Snapshot before repair', 8))
        return material.promise
      })
      expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }])
      expect(pane.getByRole('status')).toBe(wait)
    }
    await act(() => {
      mounted.open({
        topic: 'draft',
        cursor: { epoch: 'one', sequence: 1 },
        courseId: 'course-a',
        stepId: 'second',
        revision: 3,
      })
      mounted.open({
        topic: 'draft',
        cursor: { epoch: 'one', sequence: 2 },
        courseId: 'course-a',
        stepId: 'first',
        revision: 1,
      })
      return Promise.resolve()
    })
    expect(mounted.stepRequests).toHaveLength(1)
    await act(() => {
      material.resolve(draftStep('Snapshot before repair', 8))
      outline.resolve(ready(exerciseProgram))
      return Promise.all([material.promise, outline.promise])
    })
    expect(mounted.stepRequests).toEqual([
      { courseId: 'course-a', stepId: 'first' },
      { courseId: 'course-a', stepId: 'first' },
    ])
    expect(pane.queryByRole('textbox', { name: 'Answer' })).toBeNull()
    expect(pane.getByRole('status')).toBe(wait)
    expect(savePlace).not.toHaveBeenCalled()
    await act(() => {
      fresh.resolve(draftStep('The confirmed replacement', 1))
      return fresh.promise
    })
    expect(pane.getByRole('textbox', { name: 'Answer' })).toHaveProperty(
      'value',
      'The confirmed replacement',
    )
    expect(pane.queryByRole('status')).toBeNull()
    expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }])
    expect(saveDraft).not.toHaveBeenCalled()
    expect(savePlace).toHaveBeenCalledTimes(1)
  },
)

// A draft event cannot make a refused or non-exercise opening read another snapshot.
test.for([
  {
    address: 'first',
    reply: refusal('dsh-learn/storage-unavailable'),
    heading: 'Could not load the step',
  },
  { address: 'second', reply: ready(secondView), heading: 'The lesson' },
] as const)(
  'an initial draft event keeps the ordinary reply for $address without an eligible exercise',
  async ({ address, reply, heading }) => {
    const material = Promise.withResolvers<StepReply>()
    const step = vi.fn<StepRemote['getStep']>().mockReturnValueOnce(material.promise)
    const saveDraft = vi.fn<DraftRemote['saveDraft']>()
    const { mounted, pane } = await mountContinue({
      step,
      saveDraft,
      resume: () => Promise.resolve(ready({ kind: 'step', reason: 'last-place', stepId: address })),
      program: () => ready(exerciseProgram),
    })
    fireEvent.click(pane.getByRole('button', { name: continueName }))
    await vi.waitFor(() => {
      expect(mounted.stepRequests).toEqual([{ courseId: 'course-a', stepId: address }])
    })
    await act(() => {
      mounted.open({
        topic: 'draft',
        cursor: { epoch: 'one', sequence: 1 },
        courseId: 'course-a',
        stepId: address,
        revision: 1,
      })
      return Promise.resolve()
    })
    await act(() => {
      material.resolve(reply)
      return material.promise
    })
    expect(pane.getByRole('heading', { name: heading })).toBeDefined()
    expect(pane.queryByRole('textbox', { name: 'Answer' })).toBeNull()
    expect(step).toHaveBeenCalledTimes(1)
    expect(saveDraft).not.toHaveBeenCalled()
  },
)

test('Continue adopts the fresh draft for an already seen clean exercise', async () => {
  const saveDraft = vi.fn<DraftRemote['saveDraft']>()
  const step = vi.fn<StepRemote['getStep']>().mockResolvedValueOnce(ready(exerciseView))
  step.mockResolvedValueOnce(
    ready({
      ...exerciseView,
      exercise: {
        ...exerciseView.exercise,
        draft: {
          state: 'loaded',
          draft: {
            stepVersion: 1,
            revision: 6,
            variantId: null,
            answer: { kind: 'text', value: 'Saved since leaving' },
            updatedAt: '2026-01-02T03:04:05.000Z',
          },
        },
      },
    }),
  )
  const fixtureLesson = {
    ...lesson,
    steps: [{ ...first, kind: 'exercise', exerciseType: 'text' } as const, second],
  }
  const { pane, mounted } = await mountContinue({
    resume: () => Promise.resolve(ready({ kind: 'step', reason: 'last-place', stepId: 'first' })),
    program: () => ready({ ...program, modules: [{ ...module, lessons: [fixtureLesson] }] }),
    step,
    saveDraft,
  })
  fireEvent.click(pane.getByRole('button', { name: continueName }))
  expect((await pane.findByRole<HTMLInputElement>('textbox', { name: 'Answer' })).value).toBe('')
  fireEvent.click(pane.getByRole('button', { name: 'My Learning' }))
  fireEvent.click(await pane.findByRole('button', { name: continueName }))
  const input = await pane.findByRole<HTMLInputElement>('textbox', { name: 'Answer' })
  expect(input.value).toBe('Saved since leaving')
  expect(mounted.stepRequests).toEqual([
    { courseId: 'course-a', stepId: 'first' },
    { courseId: 'course-a', stepId: 'first' },
  ])
  expect(saveDraft).not.toHaveBeenCalled()
})

// Failure changes draft-autosave.ts or its window read authority, not the repair algorithm.
test.for(['ordinary navigation', 'Continue'] as const)(
  '%s reopens the durable repair at revision one without an inactive draft event',
  async (lane) => {
    const repaired = Promise.withResolvers<StepReply>()
    const step = vi
      .fn<StepRemote['getStep']>()
      .mockResolvedValueOnce(draftStep('Cached before damage', 8))
      .mockResolvedValueOnce(ready(secondView))
      .mockResolvedValueOnce(
        ready({
          ...exerciseView,
          exercise: { ...exerciseView.exercise, draft: { state: 'failed' } },
        }),
      )
      .mockReturnValueOnce(repaired.promise)
    const returnedSave = vi.fn<DraftRemote['saveDraft']>()
    const repairSave = vi.fn<DraftRemote['saveDraft']>().mockResolvedValue(
      ready({
        stepVersion: 1,
        revision: 1,
        variantId: null,
        answer: { kind: 'text', value: 'Durable after repair' },
        updatedAt: '2026-01-03T03:04:05.000Z',
      }),
    )
    const route = {
      step,
      program: () => ready(exerciseProgram),
      resume: vi
        .fn<ResumeRemote['getResumeTarget']>()
        .mockResolvedValue(ready({ kind: 'step', reason: 'last-place', stepId: 'first' })),
    }
    const left = await mountContinue({ ...route, saveDraft: returnedSave })
    fireEvent.click(left.pane.getByRole('button', { name: continueName }))
    const namedAnswer = { name: 'Answer' }
    expect(await left.pane.findByRole('textbox', namedAnswer)).toHaveProperty(
      'value',
      'Cached before damage',
    )
    fireEvent.click(left.pane.getByRole('button', { name: /Step 2 of 2/u }))
    expect(
      await left.pane.findByRole('button', { name: /Step 2 of 2, text, current/u }),
    ).toBeDefined()

    const right = await mountContinue({ ...route, saveDraft: repairSave })
    fireEvent.click(right.pane.getByRole('button', { name: continueName }))
    const repairForm = await right.pane.findByRole('textbox', namedAnswer)
    expect(repairForm).toHaveProperty('value', '')
    expect(right.pane.getByText('The saved answer cannot be read')).toBeDefined()
    vi.useFakeTimers()
    fireEvent.change(repairForm, { target: { value: 'Durable after repair' } })
    await act(() => vi.advanceTimersByTimeAsync(1_000))
    expect(repairSave).toHaveBeenCalledExactlyOnceWith(
      {
        courseId: 'course-a',
        stepId: 'first',
        stepVersion: 1,
        revision: 0,
        variantId: null,
        answer: { kind: 'text', value: 'Durable after repair' },
      },
      expect.any(AbortSignal),
    )

    if (lane === 'Continue') {
      await act(() => {
        fireEvent.click(left.pane.getByRole('button', { name: 'My Learning' }))
        return Promise.resolve()
      })
      fireEvent.click(left.pane.getByRole('button', { name: continueName }))
    } else fireEvent.click(left.pane.getByRole('button', { name: /Step 1 of 2/u }))
    await act(() => {
      repaired.resolve(draftStep('Durable after repair', 1))
      return repaired.promise
    })
    const input = left.pane.getByRole('textbox', namedAnswer)
    expect(input).toHaveProperty('value', 'Durable after repair')
    expect(left.mounted.stepRequests.map(({ stepId }) => stepId)).toEqual([
      'first',
      'second',
      'first',
    ])
    expect(right.mounted.stepRequests.map(({ stepId }) => stepId)).toEqual(['first'])
    expect(returnedSave).not.toHaveBeenCalled()
    fireEvent.change(input, { target: { value: 'Intentional next edit' } })
    await act(() => vi.advanceTimersByTimeAsync(1_000))
    expect(returnedSave).toHaveBeenCalledExactlyOnceWith(
      {
        courseId: 'course-a',
        stepId: 'first',
        stepVersion: 1,
        revision: 1,
        variantId: null,
        answer: { kind: 'text', value: 'Intentional next edit' },
      },
      expect.any(AbortSignal),
    )
  },
)

// Failure changes the outline refusal projection, which cannot replace readable material.
test('Continue shows a non-retryable outline refusal without losing its lesson', async () => {
  const { mounted, pane } = await mountContinue({
    resume: () => Promise.resolve(ready({ kind: 'step', reason: 'last-place', stepId: 'first' })),
    program: () => Promise.reject(new Error('Unclassified refusal')),
    step: () => Promise.resolve(ready(firstView)),
  })
  fireEvent.click(pane.getByRole('button', { name: continueName }))
  expect(await pane.findByText('First material.')).toBeDefined()
  fireEvent.click(pane.getByRole('button', { name: 'Course outline' }))
  const outline = within(pane.getByRole('navigation', { name: 'Course outline' }))
  expect(outline.getByRole('heading', { name: 'Could not load lessons' })).toBeDefined()
  expect(outline.queryByRole('button', { name: 'Retry loading' })).toBeNull()
  fireEvent.click(pane.getByRole('button', { name: 'Course outline' }))
  expect(pane.getByRole('heading', { name: 'The lesson' })).toBeDefined()
  expect(mounted.stepRequests).toEqual([{ courseId: 'course-a', stepId: 'first' }])
  expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }])
})

// Failure changes panel.tsx: the copy that called Continue may disappear while its window remains.
test('Continue arriving after its initiating copy unmounts does not move the other copy focus', async () => {
  const held = Promise.withResolvers<StepReply>()
  const { mounted, pane, copy } = await mountContinue({
    resume: () => Promise.resolve(ready({ kind: 'step', reason: 'last-place', stepId: 'first' })),
    program: () => ready(program),
    step: () => held.promise,
  })
  const Tab = mounted.tab.component
  const other = within(render(<Tab visible />).container)
  fireEvent.click(pane.getByRole('button', { name: continueName }))
  const otherFocus = other.getByRole('heading', { name: 'Course program' })
  otherFocus.focus()
  copy.unmount()
  await act(() => {
    held.resolve(ready(firstView))
    return held.promise
  })
  const settled = await other.findByRole('heading', { name: 'The lesson' })
  expect(document.activeElement).not.toBe(settled)
  expect(mounted.stepRequests).toEqual([{ courseId: 'course-a', stepId: 'first' }])
})

// Failure changes window.ts: renewed diagnosis blocks a read that was ready before the outline.
test('Continue keeps the existing diagnostic program when the companion read closes lessons', async () => {
  const resume = vi
    .fn<ResumeRemote['getResumeTarget']>()
    .mockResolvedValueOnce(ready({ kind: 'step', reason: 'last-place', stepId: 'first' }))
    .mockResolvedValueOnce(ready({ kind: 'program', reason: 'awaiting-diagnostic' }))
  const savePlace = vi.fn<PlaceRemote['saveLastPlace']>(confirmPlace)
  const { mounted, pane } = await mountContinue({
    resume,
    program: () => ready({ ...program, awaitingDiagnostic: true }),
    step: () => Promise.resolve(ready(firstView)),
    savePlace,
  })
  fireEvent.click(pane.getByRole('button', { name: continueName }))
  expect(await pane.findByRole('heading', { name: 'Course program' })).toBeDefined()
  expect(
    await pane.findByText(/Continue the diagnosis for the course Concurrency in Python/u),
  ).toBeDefined()
  expect(pane.queryByText('First material.')).toBeNull()
  expect(mounted.stepRequests).toEqual([{ courseId: 'course-a', stepId: 'first' }])
  expect(mounted.programRequests).toHaveLength(2)
  expect(resume).toHaveBeenCalledTimes(2)
  expect(savePlace).not.toHaveBeenCalled()
})

// Failure changes reading/api.ts or window.ts: lookup failure retries lookup, not a guessed step.
test('Continue retries a rejected lookup in the existing Program region', async () => {
  const resume = vi
    .fn<ResumeRemote['getResumeTarget']>()
    .mockRejectedValueOnce(new Error('Read interrupted'))
    .mockResolvedValueOnce(ready({ kind: 'program', reason: 'module-removed' }))
  const { mounted, pane } = await mountContinue({
    resume,
    program: () => ready(program),
    step: () => Promise.resolve(ready(firstView)),
  })
  fireEvent.click(pane.getByRole('button', { name: continueName }))
  const retry = await pane.findByRole('button', { name: 'Retry loading' })
  expect(mounted.stepRequests).toEqual([])
  expect(mounted.programRequests).toEqual([])
  fireEvent.click(retry)
  expect(await pane.findByText(/^The saved module was removed/u)).toBeDefined()
  expect(resume).toHaveBeenCalledTimes(2)
  expect(mounted.stepRequests).toEqual([])
  expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }])
})

// Failure changes reading/api.ts or window.ts: existing NAV-10 opens Program, not another step.
test('Continue explains that the saved module needs preparation without jumping to another module', async () => {
  const { mounted, pane } = await mountContinue({
    resume: () =>
      Promise.resolve({
        ok: false,
        error: {
          code: 'dsh-learn/module-not-prepared',
          details: { courseId: 'course-a', moduleId: 'unprepared' },
        },
      }),
    program: () => ready(program),
    step: () => Promise.resolve(ready(firstView)),
  })
  fireEvent.click(pane.getByRole('button', { name: continueName }))
  expect((await pane.findByRole('alert')).textContent).toBe(
    'Start preparing lessons in the DSH chat.',
  )
  expect(pane.getByRole('button', { name: /^1\.1 The lesson/u })).toBeDefined()
  expect(mounted.stepRequests).toEqual([])
  expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }])
})

// Failure changes window.ts and panel.tsx: the initiating copy owns withdrawal focus.
test.each([
  ['dsh-learn/course-not-found', 'lookup', false],
  ['dsh-learn/course-not-found', 'material', false],
  ['dsh-learn/course-deleting', 'material', true],
] as const)(
  'Continue restores library focus only from its own pending heading (%s during %s)',
  async (code, phase, movedFocus) => {
    const withdrawn = Promise.withResolvers<ReturnType<typeof refusal>>()
    const { mounted, pane } = await mountContinue({
      resume: () =>
        phase === 'lookup'
          ? withdrawn.promise
          : Promise.resolve(ready({ kind: 'step', reason: 'last-place', stepId: 'first' })),
      program: () => ready(program),
      step: () => withdrawn.promise,
    })
    const other = render(<button type="button">Another panel</button>)
    fireEvent.click(pane.getByRole('button', { name: continueName }))
    const pending = pane.getByRole('heading', { name: 'Course program' })
    expect(document.activeElement).toBe(pending)
    const outside = within(other.container).getByRole('button')
    if (movedFocus) outside.focus()
    const steps = phase === 'lookup' ? [] : [{ courseId: 'course-a', stepId: 'first' }]
    if (phase === 'material') {
      await vi.waitFor(() => {
        expect(mounted.stepRequests).toEqual(steps)
      })
    }
    await act(() => {
      withdrawn.resolve(refusal(code))
      return withdrawn.promise
    })
    expect(pane.queryByRole('heading', { name: 'Course program' })).toBeNull()
    expect(document.activeElement).toBe(
      movedFocus ? outside : pane.getByRole('heading', { name: 'My Learning' }),
    )
    expect(mounted.stepRequests).toEqual(steps)
    expect(mounted.programRequests).toEqual([])
  },
)

// Failure changes panel.tsx: the one material Retry transfers only its own pending focus.
test.each([false, true])(
  'Continue uses exact material Retry after both reads fail (focus moved: %s)',
  async (movedFocus) => {
    const retried = Promise.withResolvers<StepReply>()
    const step = vi
      .fn<StepRemote['getStep']>()
      .mockResolvedValueOnce(refusal('dsh-learn/storage-unavailable'))
      .mockReturnValueOnce(retried.promise)
    const savePlace = vi.fn<PlaceRemote['saveLastPlace']>(confirmPlace)
    const { mounted, pane } = await mountContinue({
      resume: () => Promise.resolve(ready({ kind: 'step', reason: 'last-place', stepId: 'first' })),
      program: () => refusal('dsh-learn/storage-unavailable'),
      step,
      savePlace,
    })
    fireEvent.click(pane.getByRole('button', { name: continueName }))
    expect(await pane.findByRole('heading', { name: 'Could not load the step' })).toBeDefined()
    expect(pane.queryByRole('button', { name: 'Course outline' })).toBeNull()
    expect(savePlace).not.toHaveBeenCalled()
    fireEvent.click(pane.getByRole('button', { name: 'Retry loading' }))
    expect(document.activeElement).toBe(pane.getByRole('heading', { name: 'Course program' }))
    const outside = within(
      render(<button type="button">Another panel</button>).container,
    ).getByRole('button')
    if (movedFocus) outside.focus()
    await act(() => {
      retried.resolve(ready(firstView))
      return retried.promise
    })
    expect(await pane.findByText('First material.')).toBeDefined()
    expect(document.activeElement).toBe(
      movedFocus ? outside : pane.getByRole('heading', { name: 'The lesson' }),
    )
    expect(mounted.stepRequests.map(({ stepId }) => stepId)).toEqual(['first', 'first'])
    expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }])
    expect(savePlace).toHaveBeenCalledExactlyOnceWith(
      { courseId: 'course-a', stepId: 'first' },
      expect.any(AbortSignal),
    )
  },
)

// Failure changes library/window.ts: scoped progress must outrank an in-flight Continue outline.
test('Continue suppresses old material and totals after published progress during its wait', async () => {
  const oldOutline = Promise.withResolvers<Awaited<ReturnType<ProgramRemote['getProgram']>>>()
  const freshOutline = Promise.withResolvers<Awaited<ReturnType<ProgramRemote['getProgram']>>>()
  const resume = vi
    .fn<ResumeRemote['getResumeTarget']>()
    .mockResolvedValue(ready({ kind: 'step', reason: 'last-place', stepId: 'first' }))
  const step = vi
    .fn<StepRemote['getStep']>()
    .mockResolvedValueOnce(ready(firstView))
    .mockResolvedValueOnce(
      ready({
        ...firstView,
        completed: true,
        studied: { stepVersion: 1, studiedAt: '2026-01-02T03:04:05.000Z' },
      }),
    )
  const outline = vi
    .fn<ProgramRemote['getProgram']>()
    .mockReturnValueOnce(oldOutline.promise)
    .mockReturnValueOnce(freshOutline.promise)
  const savePlace = vi.fn<PlaceRemote['saveLastPlace']>(confirmPlace)
  const mark = vi.fn<StudyRemote['markStudied']>()
  const { mounted, pane } = await mountContinue({ resume, program: outline, step, savePlace, mark })
  vi.useFakeTimers()
  fireEvent.click(pane.getByRole('button', { name: continueName }))
  await act(() => vi.advanceTimersByTimeAsync(200))
  const wait = pane.getByRole('status')
  expect(outline).toHaveBeenCalledTimes(1)

  await act(() => {
    mounted.open({
      topic: 'progress',
      cursor: { epoch: 'one', sequence: 1 },
      courseId: 'course-b',
      stepId: 'first',
    })
    return Promise.resolve()
  })
  expect(resume).toHaveBeenCalledTimes(1)
  await act(() => {
    mounted.open({
      topic: 'progress',
      cursor: { epoch: 'one', sequence: 2 },
      courseId: 'course-a',
      stepId: 'first',
    })
    return Promise.resolve()
  })
  await act(() => {
    oldOutline.resolve(ready(program))
    return oldOutline.promise
  })
  expect(pane.queryByText('First material.')).toBeNull()
  expect(pane.getByRole('status')).toBe(wait)
  expect(savePlace).not.toHaveBeenCalled()
  expect(outline.mock.calls[0]?.[1].aborted).toBe(true)
  const studiedLesson = {
    ...lesson,
    completedSteps: 1,
    steps: [{ ...first, completed: true }, second],
  }
  await act(() => {
    freshOutline.resolve(ready({ ...program, modules: [{ ...module, lessons: [studiedLesson] }] }))
    return freshOutline.promise
  })
  expect(pane.getByRole('button', { name: 'Studied' })).toHaveProperty('disabled', true)
  expect(pane.getByText('1 of 2 steps completed')).toBeDefined()
  expect(pane.queryByRole('status')).toBeNull()
  expect(mark).not.toHaveBeenCalled()
  expect(resume).toHaveBeenCalledTimes(2)
  expect(mounted.stepRequests.map(({ stepId }) => stepId)).toEqual(['first', 'first'])
  expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
  expect(savePlace).toHaveBeenCalledExactlyOnceWith(
    { courseId: 'course-a', stepId: 'first' },
    expect.any(AbortSignal),
  )
})

// Failure changes library/window.ts or the actual row action in course-items.tsx.
test('Continue keeps one wait from target lookup through the exact material read', async () => {
  const lookup =
    Promise.withResolvers<
      ReturnType<typeof ready<{ kind: 'step'; stepId: string; reason: 'last-place' }>>
    >()
  const material = Promise.withResolvers<StepReply>()
  const resume = vi.fn(() => lookup.promise)
  const saved = vi.fn<PlaceRemote['saveLastPlace']>(confirmPlace)
  const { mounted, pane } = await mountContinue({
    resume,
    program: () => ready(program),
    step: () => material.promise,
    savePlace: saved,
  })
  vi.useFakeTimers()
  const button = pane.getByRole('button', { name: continueName })
  button.focus()
  fireEvent.click(button)
  await act(() => vi.advanceTimersByTimeAsync(200))
  const wait = pane.getByRole('status')
  expect(saved).not.toHaveBeenCalled()
  await act(() => {
    lookup.resolve(ready({ kind: 'step', stepId: 'second', reason: 'last-place' }))
    return lookup.promise
  })
  expect(pane.getByRole('status')).toBe(wait)
  expect(mounted.stepRequests).toEqual([{ courseId: 'course-a', stepId: 'second' }])
  await act(() => {
    material.resolve(ready(secondView))
    return material.promise
  })
  expect(resume).toHaveBeenCalledExactlyOnceWith({ courseId: 'course-a' }, expect.any(AbortSignal))
  expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }])
  expect(pane.getByRole('heading', { name: 'The lesson' })).toBe(document.activeElement)
  expect(pane.queryByRole('status')).toBeNull()
  expect(saved).toHaveBeenCalledExactlyOnceWith(
    { courseId: 'course-a', stepId: 'second' },
    expect.any(AbortSignal),
  )
})

// The window owns admission throughout the held lookup, material and program reads.
// A new baseline replaces replay; no fixture relies on polling to refresh an admitted step.
test.each(['course', 'lessons-opened', 'opened'])(
  'Continue does not display or save a result invalidated by %s before arrival',
  async (topic) => {
    const oldTarget = Promise.withResolvers<Awaited<ReturnType<ResumeRemote['getResumeTarget']>>>()
    const oldMaterial = Promise.withResolvers<StepReply>()
    const oldOutline = Promise.withResolvers<Awaited<ReturnType<ProgramRemote['getProgram']>>>()
    const firstTarget = ready({ kind: 'step', reason: 'last-place', stepId: 'first' } as const)
    const resume = vi
      .fn<ResumeRemote['getResumeTarget']>()
      .mockImplementationOnce(() =>
        topic === 'course' ? oldTarget.promise : Promise.resolve(firstTarget),
      )
      .mockResolvedValueOnce(ready({ kind: 'step', reason: 'step-removed', stepId: 'second' }))
    const step = vi.fn<StepRemote['getStep']>(({ stepId }) => {
      if (stepId === 'second') return Promise.resolve(ready({ ...secondView, position: 1 }))
      return topic === 'lessons-opened' ? oldMaterial.promise : Promise.resolve(ready(firstView))
    })
    const readOutline = vi
      .fn<ProgramRemote['getProgram']>()
      .mockImplementationOnce(() =>
        topic === 'opened' ? oldOutline.promise : Promise.resolve(ready(withoutFirstStep)),
      )
      .mockResolvedValue(ready(withoutFirstStep))
    const savePlace = vi.fn<PlaceRemote['saveLastPlace']>(confirmPlace)
    const { mounted, pane } = await mountContinue({ resume, program: readOutline, step, savePlace })
    fireEvent.click(pane.getByRole('button', { name: continueName }))
    await vi.waitFor(() => {
      expect(resume).toHaveBeenCalledTimes(1)
      expect(step).toHaveBeenCalledTimes(topic === 'course' ? 0 : 1)
      expect(readOutline).toHaveBeenCalledTimes(topic === 'opened' ? 1 : 0)
    })
    await act(() => {
      if (topic === 'opened')
        mounted.reopen({ topic, cursor: { epoch: 'two', sequence: 0 }, resumed: false })
      else mounted.open({ topic, cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
      return Promise.resolve()
    })
    await act(() => {
      oldTarget.resolve(firstTarget)
      oldMaterial.resolve(ready(firstView))
      oldOutline.resolve(ready(program))
      return Promise.resolve()
    })
    expect(await pane.findByRole('button', { name: /Step 1 of 1, text, current/u })).toBeDefined()
    expect(resume).toHaveBeenCalledTimes(2)
    expect(mounted.stepRequests.map(({ stepId }) => stepId)).toEqual(
      topic === 'course' ? ['second'] : ['first', 'second'],
    )
    expect(readOutline).toHaveBeenCalledTimes(topic === 'opened' ? 2 : 1)
    expect(savePlace).toHaveBeenCalledExactlyOnceWith(
      { courseId: 'course-a', stepId: 'second' },
      expect.any(AbortSignal),
    )
  },
)

// Failure changes window.ts: a successful companion outline can contradict earlier readable material.
test.each(['moved', 'removed', 'still inconsistent'])(
  'Continue checks its current target again when the outline shows a %s placement',
  async (change) => {
    const replacement = change === 'removed' ? 'second' : 'first'
    const outline = change === 'removed' ? withoutFirstStep : movedFirstStep
    const currentLesson = change === 'removed' ? lesson : movedLesson
    const fresh = Promise.withResolvers<StepReply>()
    const resume = vi
      .fn<ResumeRemote['getResumeTarget']>()
      .mockResolvedValueOnce(ready({ kind: 'step', reason: 'last-place', stepId: 'first' }))
      .mockResolvedValueOnce(ready({ kind: 'step', reason: 'last-place', stepId: replacement }))
    const step = vi
      .fn<StepRemote['getStep']>()
      .mockResolvedValueOnce(ready(firstView))
      .mockReturnValueOnce(fresh.promise)
    const savePlace = vi.fn<PlaceRemote['saveLastPlace']>(confirmPlace)
    const { mounted, pane } = await mountContinue({
      resume,
      program: () => ready(outline),
      step,
      savePlace,
    })
    fireEvent.click(pane.getByRole('button', { name: continueName }))
    await vi.waitFor(() => {
      expect(mounted.stepRequests.map(({ stepId }) => stepId)).toEqual(['first', replacement])
    })
    expect(pane.queryByText('First material.')).toBeNull()
    expect(savePlace).not.toHaveBeenCalled()
    await act(() => {
      fresh.resolve(
        ready(
          change === 'still inconsistent'
            ? firstView
            : {
                ...firstView,
                stepId: replacement,
                lesson: { ...currentLesson, moduleId: 'module' },
                blocks: firstView.blocks.map((block) => ({
                  ...block,
                  markdown: 'Current material.',
                })),
              },
        ),
      )
      return fresh.promise
    })
    expect(pane.queryByText('First material.')).toBeNull()
    if (change === 'still inconsistent') {
      expect(pane.getByRole('alert').textContent).toBe(
        'That lesson or step is no longer available.',
      )
      expect(savePlace).not.toHaveBeenCalled()
    } else {
      expect(pane.getByRole('heading', { name: currentLesson.title })).toBeDefined()
      expect(pane.getByText('Current material.')).toBeDefined()
      expect(savePlace).toHaveBeenCalledExactlyOnceWith(
        { courseId: 'course-a', stepId: replacement },
        expect.any(AbortSignal),
      )
    }
    expect(resume).toHaveBeenCalledTimes(2)
    expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
  },
)

// Failure changes library/window.ts: only the current lookup can recover a vanished step.
test('Continue relooks after active removal and ordinary retry remains addressed', async () => {
  const resume = vi
    .fn<ResumeRemote['getResumeTarget']>()
    .mockResolvedValueOnce(ready({ kind: 'step', reason: 'last-place', stepId: 'first' }))
    .mockResolvedValueOnce(ready({ kind: 'step', reason: 'step-removed', stepId: 'second' }))
  const step = vi
    .fn<StepRemote['getStep']>()
    .mockResolvedValueOnce(refusal('dsh-learn/entity-not-found'))
    .mockResolvedValueOnce(refusal('dsh-learn/storage-unavailable'))
    .mockResolvedValueOnce(ready(secondView))
  const saved = vi.fn<PlaceRemote['saveLastPlace']>(confirmPlace)
  const { mounted, pane } = await mountContinue({
    resume,
    step,
    savePlace: saved,
    program: () => ready(program),
  })
  fireEvent.click(pane.getByRole('button', { name: continueName }))
  expect(await pane.findByRole('heading', { name: 'Could not load the step' })).toBeDefined()
  expect(pane.getByText(/^The saved step was removed/u)).toBeDefined()
  expect(saved).not.toHaveBeenCalled()
  fireEvent.click(pane.getByRole('button', { name: 'Retry loading' }))
  const marker = await pane.findByRole('button', { name: /Step 2 of 2, text, current/u })
  expect(marker).toHaveProperty('ariaCurrent', 'step')
  expect(mounted.stepRequests.map(({ stepId }) => stepId)).toEqual(['first', 'second', 'second'])
  expect(resume).toHaveBeenCalledTimes(2)
  expect(saved).toHaveBeenCalledExactlyOnceWith(
    { courseId: 'course-a', stepId: 'second' },
    expect.any(AbortSignal),
  )
})

// Failure changes the foreground admission in library/window.ts or the initiating copy's focus.
test('a late removed reply cannot relookup or replace a newer Continue', async () => {
  const old = Promise.withResolvers<StepReply>()
  const resume = vi
    .fn<ResumeRemote['getResumeTarget']>()
    .mockResolvedValueOnce(ready({ kind: 'step', reason: 'first-step', stepId: 'first' }))
    .mockResolvedValueOnce(ready({ kind: 'step', reason: 'last-place', stepId: 'second' }))
  const step = vi
    .fn<StepRemote['getStep']>()
    .mockReturnValueOnce(old.promise)
    .mockResolvedValueOnce(ready(secondView))
  const { mounted, pane } = await mountContinue({ resume, step, program: () => ready(program) })
  fireEvent.click(pane.getByRole('button', { name: continueName }))
  await vi.waitFor(() => {
    expect(mounted.stepRequests).toHaveLength(1)
  })
  fireEvent.click(pane.getByRole('button', { name: 'My Learning' }))
  fireEvent.click(pane.getByRole('button', { name: continueName }))
  const heading = await pane.findByRole('heading', { name: 'The lesson' })
  const marker = pane.getByRole('button', { name: /Step 2 of 2, text, current/u })
  marker.focus()
  await act(() => {
    old.resolve(refusal('dsh-learn/entity-not-found'))
    return old.promise
  })
  expect(pane.getByRole('heading', { name: 'The lesson' })).toBe(heading)
  expect(document.activeElement).toBe(marker)
  expect(step.mock.calls[0]?.[1].aborted).toBe(true)
  expect(mounted.stepRequests.map(({ stepId }) => stepId)).toEqual(['first', 'second'])
  expect(resume).toHaveBeenCalledTimes(2)
})

// Failure changes LessonFrame/Outline or the window's ordinary outline retry, not material fetch.
test.each(['same', 'moved', 'removed'])(
  'Continue outline retry admits a %s placement without saving another opening',
  async (placement) => {
    const resume = vi
      .fn<ResumeRemote['getResumeTarget']>()
      .mockResolvedValue(ready({ kind: 'step', reason: 'first-step', stepId: 'first' }))
    const readOutline = vi
      .fn<ProgramRemote['getProgram']>()
      .mockResolvedValueOnce(refusal('dsh-learn/storage-unavailable'))
      .mockResolvedValueOnce(
        ready(
          placement === 'removed'
            ? withoutFirstStep
            : placement === 'moved'
              ? movedFirstStep
              : program,
        ),
      )
    const savePlace = vi.fn<PlaceRemote['saveLastPlace']>(confirmPlace)
    const { mounted, pane } = await mountContinue({
      resume,
      program: readOutline,
      step: () => Promise.resolve(ready(firstView)),
      savePlace,
    })
    fireEvent.click(pane.getByRole('button', { name: continueName }))
    const material = await pane.findByText('First material.')
    expect(material.closest('[hidden]')).toBeNull()
    expect(pane.getByRole('heading', { name: 'The lesson' })).toBeDefined()
    expect(pane.queryByRole('group', { name: 'Lesson steps' })).toBeNull()
    expect(pane.queryByText('0 of 2 steps completed')).toBeNull()
    const menu = pane.getByRole('button', { name: 'Course outline' })
    fireEvent.click(menu)
    const outline = within(pane.getByRole('navigation', { name: 'Course outline' }))
    expect(outline.getByRole('alert').textContent).toContain('Could not load lessons')
    fireEvent.click(outline.getByRole('button', { name: 'Retry loading' }))
    const title = placement === 'moved' ? 'The moved lesson' : 'The lesson'
    expect(await outline.findByRole('button', { name: `1.1 ${title}` })).toBeDefined()
    expect(outline.queryByRole('button', { name: 'Retry loading' })).toBeNull()
    fireEvent.click(menu)
    expect(pane.getByText('First material.')).toBe(material)
    if (placement === 'removed') {
      expect(pane.getByText('That lesson or step is no longer available.')).toBeDefined()
      expect(pane.queryByRole('button', { name: 'Mark as studied' })).toBeNull()
    }
    expect(savePlace).toHaveBeenCalledTimes(1)
    expect(resume).toHaveBeenCalledTimes(1)
    expect(mounted.stepRequests).toEqual([{ courseId: 'course-a', stepId: 'first' }])
    expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
  },
)

// Failure changes panel.tsx: the native slot can still be active while an ancestor hides its DOM.
test('a ready step committed under a hidden slot ancestor does not save its place', async () => {
  const firstRead = Promise.withResolvers<StepReply>()
  const step = vi.fn<StepRemote['getStep']>().mockReturnValueOnce(firstRead.promise)
  step.mockResolvedValue(ready(secondView))
  const savePlace = vi.fn<PlaceRemote['saveLastPlace']>(confirmPlace)
  const mounted = await mountPlugin(apply, {
    language: 'en',
    program: () => ready(program),
    step,
    savePlace,
  })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const { container } = render(<Copy visible />)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  await openMountedLesson(container)
  container.hidden = true
  await act(() => {
    firstRead.resolve(ready(firstView))
    return firstRead.promise
  })
  const pane = within(container)
  expect(pane.getByText('First material.')).toBeDefined()
  expect(savePlace).not.toHaveBeenCalled()
  container.hidden = false
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: 'Step 2 of 2, text, not completed' }))
    return Promise.resolve()
  })
  expect(savePlace.mock.calls.map(([address]) => address)).toEqual([
    { courseId: 'course-a', stepId: 'second' },
  ])
})

// Failure changes window.ts: reconcile a save refusal at the matching read boundary without retrying.
test.each([
  {
    error: { code: 'dsh-learn/course-not-found', details: { courseId: 'course-a' } },
    explanation: 'Course not found or already deleted',
    reread: 'program',
  },
  {
    error: { code: 'dsh-learn/entity-not-found', details: { entity: 'step', id: 'first' } },
    explanation: 'That lesson or step is no longer available.',
    reread: 'program',
  },
  {
    error: { code: 'dsh-learn/diagnostic-required', details: { courseId: 'course-a' } },
    explanation: 'Waiting for diagnosis',
    reread: 'step',
  },
] as const)(
  'reconciles an open step after $error.code refuses its place',
  async ({ error, explanation, reread }) => {
    const ack = Promise.withResolvers<Awaited<ReturnType<PlaceRemote['saveLastPlace']>>>()
    const savePlace = vi.fn<PlaceRemote['saveLastPlace']>(() => ack.promise)
    const getProgram = vi.fn<ProgramRemote['getProgram']>().mockResolvedValueOnce(ready(program))
    getProgram.mockResolvedValueOnce(
      error.code === 'dsh-learn/course-not-found'
        ? refusal('dsh-learn/course-not-found')
        : ready(withoutFirstStep),
    )
    const step = vi.fn<StepRemote['getStep']>().mockResolvedValueOnce(ready(firstView))
    step.mockResolvedValueOnce(refusal('dsh-learn/diagnostic-required'))
    const mounted = await mountPlugin(apply, {
      language: 'en',
      program: getProgram,
      step,
      savePlace,
    })
    disposals.push(mounted.dispose)
    const Copy = mounted.tab.component
    const { container } = render(<Copy visible />)
    await act(() => {
      mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
      return Promise.resolve()
    })
    await openMountedLesson(container)
    const pane = within(container)
    await pane.findByText('First material.')
    expect(savePlace).toHaveBeenCalledTimes(1)
    await act(() => {
      ack.resolve({ ok: false, error })
      return ack.promise
    })
    const courseAddress = { courseId: 'course-a' }
    const placeAddress = { ...courseAddress, stepId: 'first' }
    expect(mounted.programRequests).toEqual(
      reread === 'program' ? [courseAddress, courseAddress] : [courseAddress],
    )
    expect(mounted.stepRequests).toEqual(
      reread === 'step' ? [placeAddress, placeAddress] : [placeAddress],
    )
    expect(pane.getByText(explanation)).toBeDefined()
    if (error.code === 'dsh-learn/entity-not-found')
      expect(pane.getByText('First material.')).toBeDefined()
    if (error.code === 'dsh-learn/course-not-found') {
      expect(pane.getByRole('heading', { name: 'My Learning' })).toBeDefined()
      expect(pane.queryByText('First material.')).toBeNull()
    }
    expect(savePlace).toHaveBeenCalledExactlyOnceWith(placeAddress, expect.any(AbortSignal))
  },
)

// Failure changes the window's save refusal and program reread, not the outline markup.
test('a refused place in an unprepared module explains chat preparation with the outline closed', async () => {
  const ack = Promise.withResolvers<Awaited<ReturnType<PlaceRemote['saveLastPlace']>>>()
  const savePlace = vi.fn<PlaceRemote['saveLastPlace']>(() => ack.promise)
  const readProgram = vi
    .fn<ProgramRemote['getProgram']>()
    .mockResolvedValueOnce(ready(program))
    .mockResolvedValueOnce(
      ready({
        ...program,
        changeNumber: 2,
        modules: [{ ...module, readiness: 'not-prepared', lessons: [] }],
      }),
    )
  const mounted = await mountPlugin(apply, {
    language: 'en',
    program: readProgram,
    step: () => Promise.resolve(ready(firstView)),
    savePlace,
  })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const { container } = render(<Copy visible />)
  const pane = within(container)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  await openMountedLesson(container)
  await pane.findByText('First material.')
  expect(savePlace).toHaveBeenCalledTimes(1)
  expect(pane.getByRole('button', { name: 'Course outline', expanded: false })).toBeDefined()
  await act(() => {
    ack.resolve({
      ok: false,
      error: {
        code: 'dsh-learn/module-not-prepared',
        details: { courseId: 'course-a', moduleId: 'module' },
      },
    })
    return ack.promise
  })
  expect(readProgram.mock.calls.map(([address]) => address)).toEqual([
    { courseId: 'course-a' },
    { courseId: 'course-a' },
  ])
  expect(savePlace).toHaveBeenCalledTimes(1)
  expect(pane.getByText('First material.')).toBeDefined()
  expect(pane.getByRole('alert').textContent).toBe('Start preparing lessons in the DSH chat.')
})

// Failure changes the window's retry eligibility when no replacement target has opened.
test.each(['hide', 'exit', 'program withdrawal'] as const)(
  'does not retry a known refusal after %s',
  async (departure) => {
    const ack = Promise.withResolvers<ReturnType<typeof refusal>>()
    const savePlace = vi
      .fn<PlaceRemote['saveLastPlace']>(confirmPlace)
      .mockReturnValueOnce(ack.promise)
    const getProgram = vi.fn<ProgramRemote['getProgram']>().mockResolvedValue(ready(program))
    const mounted = await mountPlugin(apply, {
      language: 'en',
      program: getProgram,
      step: () => Promise.resolve(ready(firstView)),
      savePlace,
    })
    disposals.push(mounted.dispose)
    const Copy = mounted.tab.component
    const tab = render(<Copy visible />)
    const pane = within(tab.container)
    await act(() => {
      mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
      return Promise.resolve()
    })
    await openMountedLesson(tab.container)
    await pane.findByText('First material.')
    expect(savePlace.mock.calls.map(([place]) => place.stepId)).toEqual(['first'])
    if (departure === 'hide') tab.rerender(<Copy visible={false} />)
    else if (departure === 'exit')
      fireEvent.click(pane.getByRole('button', { name: 'My Learning' }))
    else {
      getProgram.mockResolvedValueOnce(ready(withoutFirstStep))
      await act(() => {
        mounted.open({
          topic: 'course',
          cursor: { epoch: 'one', sequence: 1 },
          courseId: 'course-a',
        })
        return Promise.resolve()
      })
      expect(pane.getByRole('alert').textContent).toBe(
        'That lesson or step is no longer available.',
      )
    }
    await act(() => {
      ack.resolve(refusal('dsh-learn/write-failed'))
      return ack.promise
    })
    if (departure === 'hide') tab.rerender(<Copy visible />)
    if (departure === 'exit') expect(pane.queryByText('First material.')).toBeNull()
    else expect(pane.getByText('First material.')).toBeDefined()
    expect(savePlace.mock.calls.map(([place]) => place.stepId)).toEqual(['first'])
  },
)

// Failure changes the window's shown intent, not the stream, native transport or markup.
test.each([
  {
    error: { code: 'dsh-learn/write-failed', details: { reason: 'backend-error' } },
    expected: ['first', 'second', 'second'],
    updateRequired: false,
  },
  {
    error: { code: 'dsh-learn/storage-unavailable', details: { reason: 'read-failed' } },
    expected: ['first', 'second'],
    updateRequired: false,
  },
  {
    error: { code: 'dsh-learn/content-unavailable', details: { reason: 'record-newer' } },
    expected: ['first', 'second'],
    updateRequired: true,
  },
] as const)(
  'coalesces visible openings and handles $error.code without replaying old intents',
  async ({ error, expected, updateRequired }) => {
    const initial = Promise.withResolvers<StepReply>()
    const slow = Promise.withResolvers<Awaited<ReturnType<PlaceRemote['saveLastPlace']>>>()
    const latest = Promise.withResolvers<Awaited<ReturnType<PlaceRemote['saveLastPlace']>>>()
    const retry = Promise.withResolvers<ReturnType<typeof refusal>>()
    const savePlace = vi
      .fn<PlaceRemote['saveLastPlace']>(confirmPlace)
      .mockImplementationOnce(() => slow.promise)
      .mockImplementationOnce(() => latest.promise)
      .mockImplementationOnce(() => retry.promise)
    const step = vi
      .fn<StepRemote['getStep']>(({ stepId }) =>
        Promise.resolve(ready(stepId === 'first' ? firstView : secondView)),
      )
      .mockReturnValueOnce(initial.promise)
    const mounted = await mountPlugin(apply, {
      language: 'en',
      program: () => ready(program),
      step,
      savePlace,
    })
    disposals.push(mounted.dispose)
    const Copy = mounted.tab.component
    const tab = render(<Copy visible />)
    const pane = within(tab.container)
    await act(() => {
      mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
      return Promise.resolve()
    })
    await openMountedLesson(tab.container)
    const outline = pane.getByRole('button', { name: 'Course outline' })
    fireEvent.click(outline)
    tab.rerender(<Copy visible={false} />)
    await act(() => {
      initial.resolve(ready(firstView))
      return initial.promise
    })
    expect(savePlace).not.toHaveBeenCalled()
    tab.rerender(<Copy visible />)
    expect(savePlace).not.toHaveBeenCalled()
    fireEvent.click(outline)
    expect(savePlace.mock.calls.map(([place]) => place.stepId)).toEqual(['first'])
    const move = (position: number) =>
      act(() => {
        fireEvent.click(
          pane.getByRole('button', { name: `Step ${String(position)} of 2, text, not completed` }),
        )
        return Promise.resolve()
      })
    await move(2)
    await move(1)
    await move(2)
    expect(savePlace).toHaveBeenCalledTimes(1)
    await act(() => {
      slow.resolve(updateRequired ? { ok: false, error } : refusal('dsh-learn/write-failed'))
      return slow.promise
    })
    expect(savePlace.mock.calls.map(([place]) => place.stepId)).toEqual(['first', 'second'])
    const updateCopy = 'This course was changed by a newer version of DSH Learn. Update the plugin.'
    expect(pane.queryByText(updateCopy)).toBeNull()
    const reread = Promise.withResolvers<StepReply>()
    if (updateRequired) {
      step.mockReturnValueOnce(reread.promise)
      await act(() => {
        mounted.open({
          topic: 'course',
          cursor: { epoch: 'one', sequence: 1 },
          courseId: 'course-a',
        })
        return Promise.resolve()
      })
      expect(step.mock.lastCall?.[0]).toEqual({ courseId: 'course-a', stepId: 'second' })
      expect(step).toHaveBeenCalledTimes(5)
    }
    await act(() => {
      latest.resolve({ ok: false, error })
      return latest.promise
    })
    expect(savePlace.mock.calls.map(([place]) => place.stepId)).toEqual(expected)
    await act(() => {
      retry.resolve(refusal('dsh-learn/write-failed'))
      return retry.promise
    })
    expect(savePlace.mock.calls.map(([place]) => place.stepId)).toEqual(expected)
    expect(
      pane.getByRole('button', { name: 'Step 2 of 2, text, current, not completed' }),
    ).toBeDefined()
    expect(pane.getByText('First material.')).toBeDefined()
    const warning = pane.queryByText(updateCopy)
    if (updateRequired) {
      expect(warning?.getAttribute('role')).toBe('alert')
      expect(pane.queryByRole('button', { name: 'Mark as studied' })).toBeNull()
      await act(() => {
        reread.resolve(ready(secondView))
        return reread.promise
      })
      expect(pane.getByText(updateCopy).getAttribute('role')).toBe('alert')
      expect(pane.getByText('First material.')).toBeDefined()
      expect(pane.queryByRole('button', { name: 'Mark as studied' })).toBeNull()
      expect(savePlace.mock.calls.map(([place]) => place.stepId)).toEqual(expected)
    } else expect(warning).toBeNull()
  },
)

test('About and historic material do not save; a background reread does not make an opening', async () => {
  const savePlace = vi.fn<PlaceRemote['saveLastPlace']>(confirmPlace)
  const step = vi
    .fn<StepRemote['getStep']>()
    .mockResolvedValueOnce(ready({ ...firstView, isCurrentVersion: false }))
    .mockResolvedValue(ready({ ...firstView, stepVersion: 2 }))
  const mounted = await mountPlugin(apply, {
    language: 'en',
    program: () => ready(program),
    step,
    savePlace,
    mark: () => Promise.resolve(refusal('dsh-learn/step-version-outdated')),
  })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const { container } = render(<Copy visible />)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  await openMountedLesson(container)
  const pane = within(container)
  await pane.findByText('First material.')
  expect(savePlace).not.toHaveBeenCalled()
  await act(() => {
    mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
    return Promise.resolve()
  })
  expect(step).toHaveBeenCalledTimes(2)
  expect(savePlace).not.toHaveBeenCalled()
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: 'Show updated step' }))
    return Promise.resolve()
  })
  expect(savePlace.mock.calls.map(([place]) => place.stepId)).toEqual(['first'])
  step.mockResolvedValueOnce(ready({ ...firstView, stepVersion: 3 }))
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: 'Mark as studied' }))
    return Promise.resolve()
  })
  expect(step).toHaveBeenCalledTimes(4)
  expect(savePlace.mock.calls.map(([place]) => place.stepId)).toEqual(['first'])
})

// Failure changes panel.tsx, reading/step-material.tsx or the window's step recovery intent.
test('a failed marker selection keeps lesson navigation and recovers the requested material on retry', async () => {
  const selected = Promise.withResolvers<StepReply>()
  const retried = Promise.withResolvers<StepReply>()
  const step = vi
    .fn<StepRemote['getStep']>()
    .mockResolvedValueOnce(ready(firstView))
    .mockReturnValueOnce(selected.promise)
    .mockReturnValueOnce(retried.promise)
  const readProgram = vi.fn<ProgramRemote['getProgram']>().mockResolvedValue(ready(program))
  const savePlace = vi.fn<PlaceRemote['saveLastPlace']>(confirmPlace)
  const mounted = await mountPlugin(apply, {
    language: 'en',
    program: readProgram,
    step,
    savePlace,
  })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const { container } = render(<Copy visible />)
  const pane = within(container)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  await openMountedLesson(container)
  await pane.findByText('First material.')
  vi.useFakeTimers()
  const heading = pane.getByRole('heading', { name: 'The lesson' })
  const material = container.querySelector('.dsh-learn-step-material')
  if (!(material instanceof HTMLElement)) throw new Error('Missing material region')
  const region = within(material)
  const skeleton = '[data-dsh-learn-skeleton="material"]'
  const marker = pane.getByRole('button', { name: 'Step 2 of 2, text, not completed' })
  marker.focus()
  fireEvent.click(marker)
  const selectedName = 'Step 2 of 2, text, current, not completed'
  expect(container.querySelector('.dsh-learn-step-material')).toBe(material)
  expect(pane.getByRole('button', { name: selectedName })).toBe(marker)
  expect(pane.queryByText('First material.')).toBeNull()
  expect(region.queryByRole('button')).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(179))
  expect(pane.queryByText('Loading material…')).toBeNull()
  expect(material.querySelector(skeleton)).toBeNull()

  await act(() => {
    selected.resolve(refusal('dsh-learn/content-unavailable'))
    return selected.promise
  })
  const error = within(region.getByRole('alert'))
  expect(savePlace.mock.calls.map(([place]) => place.stepId)).toEqual(['first'])
  expect(error.getByRole('heading', { name: 'Could not load the step' })).toBeDefined()
  expect(pane.getByRole('button', { name: selectedName, current: 'step' })).toBe(marker)
  expect(document.activeElement).toBe(marker)
  const retry = region.getByRole('button', { name: 'Retry loading' })
  expect(region.getAllByRole('button')).toEqual([
    retry,
    region.getByRole('button', { name: 'Back to program' }),
  ])
  const checking = Promise.withResolvers<Awaited<ReturnType<ProgramRemote['getProgram']>>>()
  const latest = Promise.withResolvers<Awaited<ReturnType<ProgramRemote['getProgram']>>>()
  readProgram.mockReturnValueOnce(checking.promise).mockReturnValueOnce(latest.promise)
  retry.focus()
  fireEvent.click(retry)
  expect(retry).toHaveProperty('disabled', true)
  await act(() => {
    mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
    return Promise.resolve()
  })
  await act(() => {
    checking.resolve(ready(program))
    return checking.promise
  })
  await act(() => vi.advanceTimersByTimeAsync(180))
  expect(mounted.stepRequests).toHaveLength(2)
  expect(error.getByRole('heading', { name: 'Could not load the step' })).toBeDefined()
  expect(retry).toHaveProperty('disabled', true)
  expect(material.querySelector(skeleton)).toBeNull()
  await act(() => {
    latest.resolve(ready(program))
    return latest.promise
  })
  expect(document.activeElement).toBe(heading)
  expect(mounted.stepRequests.at(-1)).toEqual({ courseId: 'course-a', stepId: 'second' })
  const status = pane.getByRole('status')
  expect(status.textContent).toBe('')
  await act(() => vi.advanceTimersByTimeAsync(179))
  expect(material.querySelector(skeleton)).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(1))
  expect(pane.getByRole('status')).toBe(status)
  expect(status.textContent).toBe('Loading material…')
  expect(material.querySelector(skeleton)).not.toBeNull()
  expect(region.queryByRole('button')).toBeNull()

  const blocks = secondView.blocks.map((block) => ({ ...block, markdown: 'Second material.' }))
  await act(() => {
    retried.resolve(ready({ ...secondView, blocks }))
    return retried.promise
  })
  expect(region.getByText('Second material.')).toBeDefined()
  expect(savePlace.mock.calls.map(([place]) => place.stepId)).toEqual(['first', 'second'])
  expect(pane.queryByRole('alert')).toBeNull()
  expect(pane.queryByRole('status')).toBeNull()
  expect(pane.getByRole('button', { name: selectedName, current: 'step' })).toBe(marker)
  expect(document.activeElement).toBe(heading)
  expect(mounted.stepRequests).toEqual([
    { courseId: 'course-a', stepId: 'first' },
    { courseId: 'course-a', stepId: 'second' },
    { courseId: 'course-a', stepId: 'second' },
  ])
})

// Failure changes library/window.ts: retry consumes the latest accepted program without reading past a refusal.
test.each(['removed', 'diagnostic'] as const)(
  'a watch superseding marker retry applies the confirmed %s outcome',
  async (outcome) => {
    const checking = Promise.withResolvers<Awaited<ReturnType<ProgramRemote['getProgram']>>>()
    const latest = Promise.withResolvers<Awaited<ReturnType<ProgramRemote['getProgram']>>>()
    const getProgram = vi.fn<ProgramRemote['getProgram']>().mockResolvedValue(ready(program))
    const getStep = vi
      .fn<StepRemote['getStep']>()
      .mockResolvedValueOnce(ready(firstView))
      .mockResolvedValueOnce(refusal('dsh-learn/content-unavailable'))
    const mounted = await mountPlugin(apply, { language: 'en', program: getProgram, step: getStep })
    disposals.push(mounted.dispose)
    const Copy = mounted.tab.component
    const { container } = render(<Copy visible />)
    const pane = within(container)
    const epoch = 'one'
    await act(() => {
      mounted.open({ topic: 'opened', cursor: { epoch, sequence: 0 }, resumed: false })
      return Promise.resolve()
    })
    await openMountedLesson(container)
    await pane.findByText('First material.')
    fireEvent.click(pane.getByRole('button', { name: 'Step 2 of 2, text, not completed' }))
    const retry = await pane.findByRole('button', { name: 'Retry loading' })
    getProgram.mockReturnValueOnce(checking.promise).mockReturnValueOnce(latest.promise)
    fireEvent.click(retry)
    await act(() => {
      mounted.open({ topic: 'course', cursor: { epoch, sequence: 1 }, courseId: 'course-a' })
      return Promise.resolve()
    })
    await act(() => {
      checking.resolve(ready(program))
      return checking.promise
    })
    const initialReads = [
      { courseId: 'course-a', stepId: 'first' },
      { courseId: 'course-a', stepId: 'second' },
    ]
    expect(mounted.stepRequests).toEqual(initialReads)
    expect(retry).toHaveProperty('disabled', true)
    const confirmed: ProgramView = {
      ...program,
      changeNumber: 2,
      awaitingDiagnostic: outcome === 'diagnostic',
      modules:
        outcome === 'removed'
          ? [{ ...module, lessons: [{ ...lesson, totalSteps: 1, steps: [first] }] }]
          : [module],
    }
    await act(() => {
      latest.resolve(ready(confirmed))
      return latest.promise
    })
    expect(mounted.stepRequests).toEqual(initialReads)
    expect(mounted.programRequests).toHaveLength(3)
    expect(pane.queryByRole('button', { name: 'Retry loading' })).toBeNull()
    if (outcome === 'removed') {
      expect(pane.getByText('First material.')).toBeDefined()
      expect(
        pane.getByRole('button', { name: 'Step 1 of 1, text, current, not completed' }),
      ).toBeDefined()
      expect(pane.getByRole('alert').textContent).toBe(
        'That lesson or step is no longer available.',
      )
    } else {
      const alert = within(pane.getByRole('alert'))
      expect(alert.getByRole('heading', { name: 'Waiting for diagnosis' })).toBeDefined()
      expect(
        alert.getByText(/Continue the diagnosis for the course Concurrency in Python/u),
      ).toBeDefined()
      expect(pane.queryByText('First material.')).toBeNull()
      expect(pane.queryByRole('button', { name: /mark|quot(e|ing)/iu })).toBeNull()
      const blocks = secondView.blocks.map((block) => ({ ...block, markdown: 'Second material.' }))
      getProgram.mockResolvedValue(ready({ ...program, changeNumber: 3 }))
      getStep.mockResolvedValueOnce(ready({ ...secondView, blocks }))
      await act(() => {
        mounted.open({
          topic: 'lessons-opened',
          cursor: { epoch, sequence: 2 },
          courseId: 'course-a',
        })
        return Promise.resolve()
      })
      expect(pane.getByText('Second material.')).toBeDefined()
      expect(mounted.stepRequests).toEqual([
        ...initialReads,
        { courseId: 'course-a', stepId: 'second' },
      ])
      expect(mounted.programRequests).toHaveLength(4)
    }
  },
)

// Failure changes watch-changes.ts or library/window.ts: topics address the shared material, not each copy.
test('the mounted material ignores unrelated notices, resumes one hidden read, and closes on removal', async () => {
  const mounted = await mountPlugin(apply, {
    language: 'en',
    program: () => ready(program),
    step: () => Promise.resolve(ready(firstView)),
  })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const tab = render(<Copy visible />)
  const pane = within(tab.container)
  const epoch = 'one'
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch, sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  await openMountedLesson(tab.container)
  function change(topic: string, sequence: number, courseId = 'course-a', stepId?: string) {
    return act(() => {
      mounted.open({ topic, cursor: { epoch, sequence }, courseId, stepId })
      return Promise.resolve()
    })
  }
  await change('course', 1, 'other-course')
  await change('progress', 2, 'course-a', 'second')
  await change('progress', 3)
  await change('progress', 4, undefined, 'first')
  expect(mounted.stepRequests).toHaveLength(2)
  await change('preparation', 5)
  await change('sources', 6)
  await change('future-reading-topic', 7)
  expect(mounted.stepRequests).toHaveLength(2)
  tab.rerender(<Copy visible={false} />)
  await change('course', 8)
  await change('lessons-opened', 9)
  expect(mounted.stepRequests).toHaveLength(2)
  tab.rerender(<Copy visible />)
  expect(mounted.stepRequests).toEqual([
    { courseId: 'course-a', stepId: 'first' },
    { courseId: 'course-a', stepId: 'first' },
    { courseId: 'course-a', stepId: 'first' },
  ])
  await act(() => {
    mounted.open({ topic: 'progress', cursor: { epoch, sequence: 10 }, stepId: 'first' })
    return Promise.resolve()
  })
  expect(mounted.stepRequests).toHaveLength(3)
  await change('lessons-opened', 11)
  expect(mounted.stepRequests).toHaveLength(4)
  await change('course-removed', 12)
  expect(pane.queryByRole('heading', { name: 'The lesson' })).toBeNull()
  expect(mounted.stepRequests).toHaveLength(4)
  expect(mounted.rawRequests).toEqual([{ after: null }])
})
