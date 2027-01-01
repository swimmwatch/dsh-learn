import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'

import type { DraftRemote, StepRemote } from '../../packages/learn/src/client/host-types.ts'
import { apply } from '../../packages/learn/src/client/index.ts'
import type { DraftSlot } from '../../packages/learn/src/host/types.ts'
import { mountPlugin } from './mounted-panel.ts'
import {
  course,
  exerciseView,
  first,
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

const disposals: (() => Promise<void>)[] = []
const ready = <T,>(value: T) => ({ ok: true, value }) as const
const getDraft = (value: string, revision: number) => ({
  stepVersion: 1,
  variantId: null,
  answer: { kind: 'text', value } as const,
  revision,
  updatedAt: '2026-01-02T03:04:05.000Z',
})

afterEach(async () => {
  cleanup()
  for (const dispose of disposals.splice(0)) await dispose()
  vi.useRealTimers()
})

/**
 * @param saveDraft One optional-reply seam for all visible copies of the mounted plugin.
 * @param draft The authoritative slot when the exercise is first read.
 * @returns Mounted exercise, visibility controls and the observing step-read seam.
 */
async function openDraft(
  saveDraft: DraftRemote['saveDraft'],
  draft: DraftSlot = { state: 'none' },
) {
  const fixtureLesson = {
    ...lesson,
    steps: [{ ...first, kind: 'exercise', exerciseType: 'text' } as const, second],
  }
  const exercise = { ...exerciseView, exercise: { ...exerciseView.exercise, draft } }
  const getStep = vi.fn<StepRemote['getStep']>(({ stepId }) =>
    Promise.resolve(ready(stepId === 'first' ? exercise : secondView)),
  )
  const mounted = await mountPlugin(apply, {
    language: 'en',
    saveDraft,
    step: getStep,
    program: () => ready({ ...program, modules: [{ ...module, lessons: [fixtureLesson] }] }),
  })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const wrap = (visible = true) => (
    <StrictMode>
      <Copy visible={visible} />
    </StrictMode>
  )
  const tab = render(wrap())
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  const pane = within(tab.container)
  fireEvent.click(pane.getByRole('button', { name: course.title }))
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: 'Content' }))
    return Promise.resolve()
  })
  fireEvent.click(pane.getByRole('button', { name: /^1\.1 The lesson(?: |$)/u }))
  const input = await pane.findByRole<HTMLInputElement>('textbox', { name: 'Answer' })
  vi.useFakeTimers()
  return { tab, pane, input, wrap, mounted, getStep }
}

const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
const enter = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } })

test('shares the one-second save and latest in-flight edit without moving input focus', async () => {
  const pending = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
  const save = vi
    .fn<DraftRemote['saveDraft']>()
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(ready(getDraft('latest', 2)))
  const { pane, input, wrap } = await openDraft(save)
  const other = within(render(wrap()).container).getByRole<HTMLInputElement>('textbox', {
    name: 'Answer',
  })
  input.focus()
  expect(input.type).toBe('text')
  expect(input.placeholder).toBe('Enter an answer')
  expect(input.value).toBe('')
  expect(pane.getByText('First material.')).toBeDefined()
  enter(input, 'partial')
  expect(other.value).toBe('partial')
  await tick(999)
  expect(save).not.toHaveBeenCalled()
  await tick(1)
  expect(save).toHaveBeenCalledExactlyOnceWith(
    {
      courseId: 'course-a',
      stepId: 'first',
      stepVersion: 1,
      revision: 0,
      variantId: null,
      answer: { kind: 'text', value: 'partial' },
    },
    expect.any(AbortSignal),
  )
  enter(other, 'latest')
  await tick(5_000)
  expect(save).toHaveBeenCalledTimes(1)
  await act(() => {
    pending.resolve(ready(getDraft('partial', 1)))
    return Promise.resolve()
  })
  expect(input.value).toBe('latest')
  expect(document.activeElement).toBe(input)
  expect(save.mock.calls[1]?.[0]).toMatchObject({
    revision: 1,
    answer: { kind: 'text', value: 'latest' },
  })
  await tick(10_000)
  expect(save).toHaveBeenCalledTimes(2)
})

test('attempts at five seconds of continuous input but never sends an untouched or reverted field', async () => {
  const save = vi.fn<DraftRemote['saveDraft']>().mockResolvedValue(ready(getDraft('edit 7', 1)))
  const { input } = await openDraft(save)
  await tick(5_000)
  expect(save).not.toHaveBeenCalled()
  enter(input, 'reverted')
  enter(input, '')
  await tick(1_000)
  expect(save).not.toHaveBeenCalled()
  for (let count = 0; count < 7; count++) {
    enter(input, `edit ${String(count)}`)
    await tick(700)
  }
  enter(input, 'edit 7')
  expect(save).toHaveBeenCalledTimes(0)
  await tick(100)
  expect(save).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ answer: { kind: 'text', value: 'edit 7' } }),
    expect.any(AbortSignal),
  )
})

test('preserves failed text across step exit, offers local Retry and reuses the last admitted revision', async () => {
  const pending = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
  const save = vi
    .fn<DraftRemote['saveDraft']>()
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(ready(getDraft('unsaved', 1)))
  const { pane, input, mounted } = await openDraft(save)
  act(() => {
    mounted.switchTo('ru')
  })
  enter(input, 'unsaved')
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: 'Следующий шаг' }))
    return Promise.resolve()
  })
  expect(pane.getByText('Теория · 0 баллов')).toBeDefined()
  expect(save).toHaveBeenCalledTimes(1)
  await act(() => {
    pending.resolve({
      ok: false,
      error: { code: 'dsh-learn/write-failed', details: { reason: 'disk-full' } },
    })
    return Promise.resolve()
  })
  expect(pane.queryByText('Не удалось сохранить черновик')).toBeNull()
  act(() => {
    window.dispatchEvent(new Event('pagehide'))
  })
  expect(save).toHaveBeenCalledTimes(1)
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: /^Шаг 1 из 2, задание/u }))
    return Promise.resolve()
  })
  const answer = pane.getByRole<HTMLInputElement>('textbox', { name: 'Ответ' })
  expect(answer.value).toBe('unsaved')
  const notice = pane.getByText('Не удалось сохранить черновик')
  expect(notice.closest('[role="alert"]')).toBe(pane.getByRole('alert'))
  const retry = pane.getByRole('button', { name: 'Повторить сохранение' })
  expect(pane.queryByRole('dialog')).toBeNull()
  await act(() => {
    fireEvent.click(retry)
    return Promise.resolve()
  })
  expect(save.mock.calls[1]?.[0]).toMatchObject({
    revision: 0,
    answer: { kind: 'text', value: 'unsaved' },
  })
  expect(pane.queryByRole('alert')).toBeNull()
})

test('retries a missing reply at five seconds and a known failure on the next change', async () => {
  const save = vi
    .fn<DraftRemote['saveDraft']>()
    .mockResolvedValueOnce({ ok: false, error: { code: 'gateway/internal' } })
    .mockRejectedValueOnce(new Error('Carrier closed'))
    .mockResolvedValueOnce({ ok: false, error: { code: 'dsh-learn/write-failed' } })
    .mockResolvedValueOnce(ready(getDraft('replacement', 1)))
  const { pane, input } = await openDraft(save)
  enter(input, 'lost')
  await tick(1_000)
  expect(pane.getByRole('alert').textContent).toContain('Could not save the draft')
  await tick(4_999)
  expect(save).toHaveBeenCalledTimes(1)
  await tick(1)
  expect(save.mock.calls[1]?.[0]).toMatchObject({
    revision: 0,
    answer: { kind: 'text', value: 'lost' },
  })
  await act(() => {
    enter(input, 'latest')
    return Promise.resolve()
  })
  expect(save.mock.calls[2]?.[0]).toMatchObject({
    revision: 0,
    answer: { kind: 'text', value: 'latest' },
  })
  await act(() => {
    enter(input, 'replacement')
    return Promise.resolve()
  })
  expect(save.mock.calls[3]?.[0]).toMatchObject({
    revision: 0,
    answer: { kind: 'text', value: 'replacement' },
  })
  expect(pane.queryByRole('alert')).toBeNull()
})

test.for(['copy hidden', 'document hidden', 'page close', 'window disposal'] as const)(
  'attempts the pending draft immediately on %s without awaiting it',
  async (event) => {
    const pending = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
    const save = vi.fn<DraftRemote['saveDraft']>().mockReturnValue(pending.promise)
    const { input, tab, wrap, mounted } = await openDraft(save)
    enter(input, 'exit now')
    await act(async () => {
      switch (event) {
        case 'copy hidden':
          tab.rerender(wrap(false))
          break
        case 'document hidden': {
          const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
          try {
            document.dispatchEvent(new Event('visibilitychange'))
          } finally {
            hidden.mockRestore()
          }
          break
        }
        case 'page close':
          window.dispatchEvent(new Event('pagehide'))
          break
        case 'window disposal':
          await mounted.dispose()
          break
      }
    })
    expect(save).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ answer: { kind: 'text', value: 'exit now' } }),
      expect.any(AbortSignal),
    )
    await act(() => {
      pending.resolve(ready(getDraft('exit now', 1)))
      return Promise.resolve()
    })
    await tick(10_000)
    expect(save).toHaveBeenCalledTimes(1)
  },
)

test('retains the editable damaged placeholder until learner input, then fences a late acknowledgement after a newer refusal', async () => {
  const pending = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
  const save = vi.fn<DraftRemote['saveDraft']>().mockReturnValue(pending.promise)
  const { pane, input, getStep, mounted } = await openDraft(save, { state: 'failed' })
  expect(pane.getByRole('alert').textContent).toContain('The saved answer cannot be read')
  await tick(6_000)
  expect(input.value).toBe('')
  expect(save).not.toHaveBeenCalled()
  enter(input, 'typed')
  await tick(1_000)
  enter(input, 'retain this')
  getStep.mockResolvedValueOnce({
    ok: false,
    error: { code: 'dsh-learn/content-unavailable', details: { reason: 'record-newer' } },
  })
  await act(() => {
    mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
    return Promise.resolve()
  })
  expect(input.readOnly).toBe(true)
  expect(pane.getByRole('alert').textContent).toContain('Update the plugin.')
  await act(() => {
    pending.resolve(ready(getDraft('typed', 1)))
    return Promise.resolve()
  })
  expect(input.value).toBe('retain this')
  expect(pane.getByRole('alert').textContent).toContain('Update the plugin.')
  await tick(10_000)
  expect(save).toHaveBeenCalledTimes(1)
})

test('does not send an edit for the old semantic version after an ordinary reread proves a new one', async () => {
  const save = vi.fn<DraftRemote['saveDraft']>()
  const { pane, input, getStep, mounted } = await openDraft(save)
  enter(input, 'only for version one')
  getStep.mockResolvedValueOnce(ready({ ...exerciseView, stepVersion: 2 }))
  await act(() => {
    mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
    return Promise.resolve()
  })
  expect(input.value).toBe('only for version one')
  expect(input.readOnly).toBe(true)
  expect(pane.queryByRole('dialog')).toBeNull()
  await tick(5_000)
  expect(save).not.toHaveBeenCalled()
})

test('holds the newest edit across unavailable carrier readiness and resumes only after a real opening', async () => {
  const save = vi.fn<DraftRemote['saveDraft']>().mockResolvedValue(ready(getDraft('after', 1)))
  const { input, mounted } = await openDraft(save)
  act(() => {
    mounted.interrupt()
  })
  enter(input, 'before')
  await tick(1_000)
  enter(input, 'after')
  await tick(10_000)
  expect(save).not.toHaveBeenCalled()
  await act(() => {
    mounted.reopen({ topic: 'opened', cursor: { epoch: 'two', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  expect(save).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ answer: { kind: 'text', value: 'after' } }),
    expect.any(AbortSignal),
  )
})

test('does not retry the same invalid input, but admits a corrected latest edit', async () => {
  const firstRefusal = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
  const denied = { ok: false, error: { code: 'dsh-learn/invalid-input' } } as const
  const save = vi
    .fn<DraftRemote['saveDraft']>()
    .mockReturnValueOnce(firstRefusal.promise)
    .mockResolvedValueOnce(denied)
    .mockResolvedValueOnce(ready(getDraft('valid again', 1)))
  const { pane, tab, input, wrap } = await openDraft(save)
  enter(input, 'invalid')
  await tick(1_000)
  enter(input, 'latest invalid')
  await act(() => {
    firstRefusal.resolve(denied)
    return Promise.resolve()
  })
  expect(save).toHaveBeenCalledTimes(2)
  expect(pane.queryByRole('button', { name: 'Retry saving' })).toBeNull()
  expect(input.value).toBe('latest invalid')
  tab.rerender(wrap(false))
  await tick(5_000)
  expect(save).toHaveBeenCalledTimes(2)
  tab.rerender(wrap())
  enter(input, 'valid again')
  await tick(1_000)
  expect(save).toHaveBeenCalledTimes(3)
  expect(pane.queryByRole('alert')).toBeNull()
})

test.for([
  {
    code: 'dsh-learn/content-unavailable',
    details: { reason: 'record-newer' },
    copy: 'Update the plugin.',
  },
  {
    code: 'dsh-learn/content-unavailable',
    details: { reason: 'record-damaged' },
    copy: 'Could not save the draft',
  },
  {
    code: 'dsh-learn/storage-unavailable',
    details: { reason: 'read-failed' },
    copy: 'Could not save the draft',
  },
  {
    code: 'dsh-learn/draft-conflict',
    details: { current: getDraft('other window', 4) },
    copy: 'Could not save the draft',
  },
])('does not retry a refused basis ($code, $details)', async ({ code, details, copy }) => {
  const save = vi
    .fn<DraftRemote['saveDraft']>()
    .mockResolvedValue({ ok: false, error: { code, details } })
  const { pane, input, mounted, getStep } = await openDraft(save)
  enter(input, 'retain in this window')
  await tick(1_000)
  const other = {
    ...exerciseView,
    exercise: {
      ...exerciseView.exercise,
      draft: { state: 'loaded', draft: getDraft('do not adopt', 5) } as const,
    },
  }
  getStep.mockResolvedValueOnce(ready(other))
  await act(() => {
    mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
    return Promise.resolve()
  })
  expect(input.value).toBe('retain in this window')
  expect(input.readOnly).toBe(true)
  expect(pane.getByRole('alert').textContent).toContain(copy)
  expect(pane.queryByRole('button', { name: 'Retry saving' })).toBeNull()
  expect(pane.queryByRole('dialog')).toBeNull()
  await tick(10_000)
  expect(save).toHaveBeenCalledTimes(1)
})

test('adopts a confirmed reread only while clean and does not restore a refused revert', async () => {
  const pending = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
  const save = vi.fn<DraftRemote['saveDraft']>().mockReturnValue(pending.promise)
  const { pane, input, getStep, mounted } = await openDraft(save)
  async function reread(value: string, revision: number) {
    const other = {
      ...exerciseView,
      exercise: {
        ...exerciseView.exercise,
        draft: { state: 'loaded', draft: getDraft(value, revision) } as const,
      },
    }
    getStep.mockResolvedValueOnce(ready(other))
    await act(() => {
      mounted.open({
        topic: 'course',
        cursor: { epoch: 'one', sequence: revision },
        courseId: 'course-a',
      })
      return Promise.resolve()
    })
  }
  await reread('initial confirmed', 1)
  expect(input.value).toBe('initial confirmed')
  enter(input, 'editing')
  await reread('do not adopt while dirty', 2)
  expect(input.value).toBe('editing')
  await tick(1_000)
  enter(input, 'initial confirmed')
  await reread('do not adopt while in flight', 3)
  expect(input.value).toBe('initial confirmed')
  await act(() => {
    pending.resolve({ ok: false, error: { code: 'dsh-learn/write-failed' } })
    return Promise.resolve()
  })
  expect(pane.queryByRole('alert')).toBeNull()
  await tick(10_000)
  expect(save).toHaveBeenCalledTimes(1)
})
