import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'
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
const getDraft = (value: string, revision: number, variantId: string | null = null) => ({
  stepVersion: 1,
  variantId,
  answer: { kind: 'text', value } as const,
  revision,
  updatedAt: '2026-01-02T03:04:05.000Z',
})
const exerciseWithDraft = (draft: DraftSlot) => ({
  ...exerciseView,
  exercise: { ...exerciseView.exercise, draft },
})

afterEach(async () => {
  cleanup()
  for (const dispose of disposals.splice(0)) await dispose()
  vi.useRealTimers()
})

function observeClipboard() {
  const browser = window.navigator
  const clipboard = Object.getOwnPropertyDescriptor(browser, 'clipboard')
  const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
  Object.defineProperty(browser, 'clipboard', { configurable: true, value: { writeText } })
  disposals.push(() => {
    if (clipboard) Object.defineProperty(browser, 'clipboard', clipboard)
    else Reflect.deleteProperty(browser, 'clipboard')
    return Promise.resolve()
  })
  return writeText
}

/**
 * @param saveDraft One optional-reply seam for all visible copies of the mounted plugin.
 * @param draft The authoritative slot when the exercise is first read.
 * @param presentationRevision The starting presentation of that semantic edition.
 * @returns Mounted exercise, visibility controls and the observing step-read seam.
 */
async function openDraft(
  saveDraft: DraftRemote['saveDraft'],
  draft: DraftSlot = { state: 'none' },
  presentationRevision = exerciseView.presentationRevision,
) {
  const fixtureLesson = {
    ...lesson,
    steps: [{ ...first, kind: 'exercise', exerciseType: 'text' } as const, second],
  }
  const exercise = { ...exerciseWithDraft(draft), presentationRevision }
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

const commit = (action: () => void) =>
  act(() => {
    action()
    return Promise.resolve()
  })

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

test.for(['latest', ''])(
  'replays a committed save with a lost reply before saving %j',
  async (value) => {
    type Reply = Awaited<ReturnType<DraftRemote['saveDraft']>>
    const firstDelivery = Promise.withResolvers<Reply>()
    const replayDelivery = Promise.withResolvers<null>()
    const writes: string[] = []
    let saved = getDraft('', 0)
    const save = vi.fn<DraftRemote['saveDraft']>(async ({ answer, revision }) => {
      if (answer.kind !== 'text') throw new Error('Expected the mounted text draft')
      if (answer.value === saved.answer.value) {
        await replayDelivery.promise
        return ready(saved)
      }
      if (revision !== saved.revision) {
        return {
          ok: false,
          error: { code: 'dsh-learn/draft-conflict', details: { current: saved } },
        }
      }
      writes.push(answer.value)
      saved = getDraft(answer.value, revision + 1)
      return revision === 0 ? firstDelivery.promise : ready(saved)
    })
    const { pane, input, wrap } = await openDraft(save)
    const other = within(render(wrap()).container).getByRole<HTMLInputElement>('textbox', {
      name: 'Answer',
    })
    enter(input, 'committed')
    await tick(1_000)
    expect(writes).toEqual(['committed'])
    enter(other, 'queued')
    enter(other, value)
    expect(input.value).toBe(value)
    await act(() => {
      firstDelivery.reject(new Error('Reply lost after commit'))
      return Promise.resolve()
    })
    const firstRequest = {
      courseId: 'course-a',
      stepId: 'first',
      stepVersion: 1,
      revision: 0,
      variantId: null,
      answer: { kind: 'text', value: 'committed' },
    }
    expect(save.mock.calls.map(([request]) => request)).toEqual([firstRequest, firstRequest])
    expect(writes).toEqual(['committed'])
    expect(pane.getByRole('alert').textContent).toContain('Could not save the draft')
    expect(other.value).toBe(value)
    await act(() => {
      fireEvent.click(pane.getByRole('button', { name: 'Next step' }))
      return Promise.resolve()
    })
    expect(pane.getByText('Theory · 0 points')).toBeDefined()
    expect(save).toHaveBeenCalledTimes(2)
    await act(() => {
      replayDelivery.resolve(null)
      return Promise.resolve()
    })
    expect(save.mock.calls.map(([request]) => request)).toEqual([
      firstRequest,
      firstRequest,
      { ...firstRequest, revision: 1, answer: { kind: 'text', value } },
    ])
    expect(writes).toEqual(['committed', value])
    await act(() => {
      fireEvent.click(pane.getByRole('button', { name: /^Step 1 of 2/u }))
      return Promise.resolve()
    })
    expect(pane.getByRole<HTMLInputElement>('textbox', { name: 'Answer' }).value).toBe(value)
    expect(pane.queryByRole('alert')).toBeNull()
    await tick(10_000)
    expect(save).toHaveBeenCalledTimes(3)
  },
)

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
    answer: { kind: 'text', value: 'lost' },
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

test('reopening a clean draft replaces an unreadable saved value without writing the placeholder', async () => {
  const save = vi.fn<DraftRemote['saveDraft']>()
  const { pane, input, getStep, mounted } = await openDraft(save, {
    state: 'loaded',
    draft: getDraft('previously readable', 4),
  })
  expect(input.value).toBe('previously readable')
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: 'Next step' }))
    return Promise.resolve()
  })
  getStep.mockResolvedValueOnce(ready(exerciseWithDraft({ state: 'failed' })))
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: /^Step 1 of 2/u }))
    mounted.switchTo('ru')
    return Promise.resolve()
  })
  expect(pane.getByRole<HTMLInputElement>('textbox', { name: 'Ответ' }).value).toBe('')
  expect(pane.getByRole('alert').textContent.trim()).toBe('Сохранённый ответ не читается')
  await tick(5_000)
  expect(save).not.toHaveBeenCalled()
})

test.for(['version', 'record-newer'] as const)(
  'keeps a clean unreadable draft empty across a presentation reread and a %s fence',
  async (fence) => {
    const save = vi.fn<DraftRemote['saveDraft']>()
    const { pane, input, getStep, mounted } = await openDraft(save, {
      state: 'loaded',
      draft: getDraft('previously readable', 4),
    })
    expect(input.value).toBe('previously readable')
    getStep.mockResolvedValueOnce(
      ready({
        ...exerciseWithDraft({ state: 'failed' }),
        presentationRevision: 2,
        blocks: [
          {
            kind: 'text',
            blockId: 'material',
            markdown: 'Updated material.',
            modelSupplement: false,
            sources: [],
          },
        ],
      }),
    )
    await act(() => {
      mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
      return Promise.resolve()
    })
    expect(input.value).toBe('')
    expect(pane.getByText('The saved answer cannot be read')).toBeDefined()
    expect(pane.getByText('First material.')).toBeDefined()
    expect(pane.queryByText('Updated material.')).toBeNull()
    getStep.mockResolvedValueOnce(
      fence === 'version'
        ? ready({ ...exerciseView, stepVersion: 2 })
        : {
            ok: false,
            error: { code: 'dsh-learn/content-unavailable', details: { reason: 'record-newer' } },
          },
    )
    await act(() => {
      mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 2 }, courseId: 'course-a' })
      return Promise.resolve()
    })
    expect(input.value).toBe('')
    expect(input.readOnly).toBe(true)
    expect(
      pane.getByText(
        fence === 'version' ? 'A new version of this step is available.' : /Update the plugin\./u,
      ),
    ).toBeDefined()
    expect(pane.getByText('First material.')).toBeDefined()
    await tick(5_000)
    expect(save).not.toHaveBeenCalled()
  },
)

test.for(['before', 'during'] as const)(
  'ignores an unreadable reread over edits and a stale read started %s a save',
  async (timing) => {
    const pendingWrite = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
    const pendingRead = Promise.withResolvers<Awaited<ReturnType<StepRemote['getStep']>>>()
    const save = vi.fn<DraftRemote['saveDraft']>().mockReturnValue(pendingWrite.promise)
    const { pane, input, getStep, mounted } = await openDraft(save, {
      state: 'loaded',
      draft: getDraft('old saved', 4),
    })
    const failed = ready({ ...exerciseWithDraft({ state: 'failed' }), presentationRevision: 2 })
    enter(input, 'keep new input')
    getStep.mockResolvedValueOnce(failed)
    await act(() => {
      mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
      return Promise.resolve()
    })
    expect(input.value).toBe('keep new input')
    expect(pane.queryByRole('alert')).toBeNull()
    if (timing === 'during') await tick(1_000)
    getStep.mockReturnValueOnce(pendingRead.promise)
    await act(() => {
      mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 2 }, courseId: 'course-a' })
      return Promise.resolve()
    })
    expect(getStep).toHaveBeenCalledTimes(3)
    if (timing === 'before') await tick(1_000)
    await act(() => {
      pendingWrite.resolve(ready(getDraft('keep new input', 5)))
      return Promise.resolve()
    })
    await act(() => {
      pendingRead.resolve(failed)
      return Promise.resolve()
    })
    expect(input.value).toBe('keep new input')
    expect(pane.queryByRole('alert')).toBeNull()
    await tick(5_000)
    expect(save).toHaveBeenCalledTimes(1)
  },
)

test('keeps edits on a presentation correction but fences them after a semantic change', async () => {
  const save = vi.fn<DraftRemote['saveDraft']>()
  const { pane, input, getStep, mounted } = await openDraft(save)
  enter(input, 'only for version one')
  getStep.mockResolvedValueOnce(ready({ ...exerciseView, presentationRevision: 2 }))
  await act(() => {
    mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
    return Promise.resolve()
  })
  expect(input.value).toBe('only for version one')
  expect(input.readOnly).toBe(false)
  getStep.mockResolvedValueOnce(ready({ ...exerciseView, stepVersion: 2 }))
  await act(() => {
    mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 2 }, courseId: 'course-a' })
    return Promise.resolve()
  })
  expect(input.value).toBe('only for version one')
  expect(input.readOnly).toBe(true)
  expect(pane.queryByRole('dialog')).toBeNull()
  await tick(5_000)
  expect(save).not.toHaveBeenCalled()
})

test('ordinary navigation to a new edition fences queued old input before its late acknowledgement', async () => {
  const pending = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
  const save = vi
    .fn<DraftRemote['saveDraft']>()
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValue(ready({ ...getDraft('new edition input', 1), stepVersion: 2 }))
  const { pane, input, getStep } = await openDraft(save)
  enter(input, 'dispatched on version one')
  await tick(1_000)
  enter(input, 'queued on version one')
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: 'Next step' }))
    return Promise.resolve()
  })
  expect(pane.getByText('Theory · 0 points')).toBeDefined()
  getStep.mockResolvedValueOnce(ready({ ...exerciseView, stepVersion: 2 }))
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: /^Step 1 of 2/u }))
    return Promise.resolve()
  })
  const current = pane.getByRole<HTMLInputElement>('textbox', { name: 'Answer' })
  expect(current.value).toBe('')
  expect(current.readOnly).toBe(false)
  expect(pane.queryByText('queued on version one')).toBeNull()
  enter(current, 'new edition input')
  await tick(5_000)
  expect(save).toHaveBeenCalledTimes(1)
  await act(() => {
    pending.resolve(ready(getDraft('dispatched on version one', 1)))
    return Promise.resolve()
  })
  expect(save.mock.calls.map(([request]) => request)).toEqual([
    {
      courseId: 'course-a',
      stepId: 'first',
      stepVersion: 1,
      revision: 0,
      variantId: null,
      answer: { kind: 'text', value: 'dispatched on version one' },
    },
    {
      courseId: 'course-a',
      stepId: 'first',
      stepVersion: 2,
      revision: 0,
      variantId: null,
      answer: { kind: 'text', value: 'new edition input' },
    },
  ])
  expect(current.value).toBe('new edition input')
  expect(pane.queryByRole('alert')).toBeNull()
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
  ...[
    undefined,
    { current: null },
    ...[
      { stepVersion: 2 },
      { variantId: 7 },
      { revision: '4' },
      { revision: 1.5 },
      { revision: 0 },
      { updatedAt: null },
      { answer: undefined },
      { answer: { kind: 'numeric', value: '12' } },
      { answer: { kind: 'text', value: 12 } },
      { answer: { kind: 'text', value: 'Two\nlines' } },
      { answer: { kind: 'text', value: 'a'.repeat(2_001) } },
    ].map((patch) => ({ current: { ...getDraft('Unusable alternative', 4), ...patch } })),
  ].map((details) => ({
    code: 'dsh-learn/draft-conflict',
    details,
    copy: 'Could not save the draft',
  })),
  ...[
    undefined,
    { stepId: 'second', requestedVersion: 1, currentVersion: 2 },
    { stepId: 'first', requestedVersion: 2, currentVersion: 3 },
    { stepId: 'first', requestedVersion: 1, currentVersion: 1 },
  ].map((details) => ({
    code: 'dsh-learn/step-version-outdated',
    details,
    copy: 'Could not save the draft',
  })),
  ...[undefined, { entity: 'step-version', id: 'first' }, { entity: 'step', id: 'second' }].map(
    (details) => ({
      code: 'dsh-learn/entity-not-found',
      details,
      copy: 'Could not save the draft',
    }),
  ),
])('does not retry a refused basis ($code, $details)', async ({ code, details, copy }) => {
  const save = vi
    .fn<DraftRemote['saveDraft']>()
    .mockResolvedValue({ ok: false, error: { code, details } })
  const { pane, input, mounted, getStep } = await openDraft(save)
  enter(input, 'retain in this window')
  await tick(1_000)
  expect(getStep).toHaveBeenCalledTimes(1)
  expect(mounted.programRequests).toHaveLength(1)
  expect(pane.queryByRole('button', { name: 'Keep my answer' })).toBeNull()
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

test('two windows resolve consecutive conflicts without silently choosing an answer', async () => {
  const saved = getDraft('Left original', 2, 'left-condition')
  const secondAnswer = '𐀀'.repeat(2_000)
  const rightSave = vi
    .fn<DraftRemote['saveDraft']>()
    .mockResolvedValueOnce(ready(getDraft('Right first', 3, 'right-condition')))
    .mockResolvedValueOnce(ready(getDraft(secondAnswer, 4, 'right-condition')))
  const conflict = (value: string, revision: number) =>
    ({
      ok: false,
      error: new RemoteError('dsh-learn/draft-conflict', 'Conflict', {
        current: getDraft(value, revision, 'right-condition'),
      }),
    }) as const
  const leftSave = vi
    .fn<DraftRemote['saveDraft']>()
    .mockResolvedValueOnce(conflict('Right first', 3))
    .mockResolvedValueOnce(conflict(secondAnswer, 4))
    .mockResolvedValueOnce(ready(getDraft('After choice', 5, 'right-condition')))
  const left = await openDraft(leftSave, { state: 'loaded', draft: saved })
  const copy = within(render(left.wrap()).container)
  vi.useRealTimers()
  const right = await openDraft(rightSave, {
    state: 'loaded',
    draft: getDraft('Right original', 2, 'right-condition'),
  })
  enter(left.input, 'Keep my wording')
  enter(right.input, 'Right first')
  await tick(1_000)
  expect(left.input.value).toBe('Keep my wording')
  expect(left.pane.getByText('Right first')).toBeDefined()
  expect(copy.getByText('Right first')).toBeDefined()
  expect(left.pane.queryByRole('dialog')).toBeNull()
  enter(right.input, secondAnswer)
  await tick(1_000)
  const own = copy.getByRole('button', { name: 'Keep my answer' })
  own.focus()
  await act(() => {
    fireEvent.click(own)
    fireEvent.click(left.pane.getByRole('button', { name: 'Keep saved answer' }))
    return Promise.resolve()
  })
  expect(document.activeElement).toBe(copy.getByRole('textbox', { name: 'Answer' }))
  expect(leftSave.mock.calls[1]?.[0]).toStrictEqual({
    courseId: 'course-a',
    stepId: 'first',
    stepVersion: 1,
    revision: 3,
    variantId: 'left-condition',
    answer: { kind: 'text', value: 'Keep my wording' },
  })
  expect(left.pane.getByText(secondAnswer)).toBeDefined()
  await tick(5_000)
  expect(leftSave).toHaveBeenCalledTimes(2)
  left.input.focus()
  await act(() => {
    fireEvent.click(copy.getByRole('button', { name: 'Keep saved answer' }))
    return Promise.resolve()
  })
  expect(document.activeElement).toBe(left.input)
  expect(left.input.value).toBe(secondAnswer)
  expect(copy.getByRole<HTMLInputElement>('textbox', { name: 'Answer' }).value).toBe(secondAnswer)
  expect(leftSave).toHaveBeenCalledTimes(2)
  enter(left.input, 'After choice')
  await tick(1_000)
  expect(leftSave.mock.calls[2]?.[0]).toStrictEqual({
    courseId: 'course-a',
    stepId: 'first',
    stepVersion: 1,
    revision: 4,
    variantId: 'right-condition',
    answer: { kind: 'text', value: 'After choice' },
  })
})

test('a version refusal exposes separate durable and unsaved old answers beside the new form', async () => {
  const save = vi.fn<DraftRemote['saveDraft']>().mockResolvedValue({
    ok: false,
    error: new RemoteError('dsh-learn/step-version-outdated', 'Version changed', {
      stepId: 'first',
      requestedVersion: 1,
      currentVersion: 2,
    }),
  })
  const { pane, input, getStep, mounted } = await openDraft(save, {
    state: 'loaded',
    draft: getDraft('Durable old answer', 2),
  })
  const writeText = observeClipboard()
  const refreshed = Promise.withResolvers<Awaited<ReturnType<StepRemote['getStep']>>>()
  getStep.mockReturnValueOnce(refreshed.promise)
  enter(input, '  Unsaved old answer  ')
  await tick(1_000)
  expect(getStep.mock.lastCall?.[0]).toStrictEqual({ courseId: 'course-a', stepId: 'first' })
  expect(getStep).toHaveBeenCalledTimes(2)
  expect(input.value).toBe('  Unsaved old answer  ')
  expect(input.readOnly).toBe(true)
  pane.getByRole('button', { name: 'Copy' }).focus()
  await act(() => {
    refreshed.resolve(ready(exerciseView))
    return Promise.resolve()
  })
  expect(input.value).toBe('  Unsaved old answer  ')
  async function publication(sequence: number) {
    await act(() => {
      mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence }, courseId: 'course-a' })
      return Promise.resolve()
    })
  }
  getStep.mockResolvedValueOnce(ready({ ...exerciseView, stepVersion: 4, isCurrentVersion: false }))
  await publication(1)
  expect(input.value).toBe('  Unsaved old answer  ')
  expect(input.readOnly).toBe(true)
  const current = {
    ...exerciseView,
    stepVersion: 3,
    exercise: {
      ...exerciseView.exercise,
      previousAnswer: {
        stepVersion: 1,
        shownForm: { kind: 'text' } as const,
        variant: null,
        answer: { kind: 'text', value: 'Durable old answer' } as const,
        updatedAt: '2026-01-02T03:04:05.000Z',
      },
    },
  }
  getStep.mockResolvedValueOnce(ready(current))
  await publication(2)
  expect(input.value).toBe('')
  expect(input.readOnly).toBe(false)
  expect(pane.getByText('Durable old answer')).toBeDefined()
  expect(pane.getByText('Unsaved old answer')).toBeDefined()
  expect(document.activeElement).toBe(pane.getByRole('heading', { name: 'The lesson' }))
  for (const button of pane.getAllByRole('button', { name: 'Copy' })) {
    await act(() => {
      fireEvent.click(button)
      return Promise.resolve()
    })
  }
  expect(writeText.mock.calls).toEqual([['Durable old answer'], ['  Unsaved old answer  ']])
  await tick(5_000)
  expect(save).toHaveBeenCalledTimes(1)
  await publication(3)
  expect(input.value).toBe('')
  expect(pane.getByText('Unsaved old answer')).toBeDefined()
  const condition = pane.getByRole('button', { name: 'Show original condition' })
  getStep.mockResolvedValueOnce(ready(current))
  await commit(() => fireEvent.click(condition))
  expect(pane.getByRole('alert').textContent).toContain('Could not load')
  await commit(() => fireEvent.click(condition))
  const canceled = Promise.withResolvers<Awaited<ReturnType<StepRemote['getStep']>>>()
  getStep.mockReturnValueOnce(canceled.promise)
  await commit(() => fireEvent.click(condition))
  await commit(() => fireEvent.click(condition))
  expect(getStep.mock.lastCall?.[1]?.aborted).toBe(true)
  await commit(() => {
    canceled.resolve(ready(current))
  })
  expect(pane.queryByRole('alert')).toBeNull()
  getStep.mockResolvedValueOnce(
    ready({
      ...exerciseView,
      isCurrentVersion: false,
      blocks: [
        {
          kind: 'text',
          blockId: 'original-condition',
          markdown: 'Original version one question.',
          modelSupplement: false,
          sources: [],
        },
      ],
    }),
  )
  await commit(() => fireEvent.click(condition))
  expect(getStep.mock.lastCall?.[0]).toStrictEqual({
    courseId: 'course-a',
    stepId: 'first',
    stepVersion: 1,
  })
  expect(pane.getByText('Original version one question.')).toBeDefined()
  expect(pane.getByRole('textbox', { name: 'Answer' })).toBe(input)
  expect(input.value).toBe('')
  await commit(() => fireEvent.click(pane.getByRole('button', { name: 'Hide original condition' })))
  expect(pane.queryByText('Original version one question.')).toBeNull()
  expect(pane.getByText('Durable old answer')).toBeDefined()
  expect(pane.getByText('Unsaved old answer')).toBeDefined()
  expect(save).toHaveBeenCalledTimes(1)
})

const outdated = (currentVersion = 2) => ({
  ok: false as const,
  error: new RemoteError('dsh-learn/step-version-outdated', 'Version changed', {
    stepId: 'first',
    requestedVersion: 1,
    currentVersion,
  }),
})

test.for(['saved', 'unknown', 'returned'])(
  'an old acknowledgement only retires input it confirmed in the open step (%s)',
  async (outcome) => {
    const pending = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
    const save = vi.fn<DraftRemote['saveDraft']>().mockReturnValueOnce(pending.promise)
    const { pane, input, getStep, mounted } = await openDraft(save)
    enter(input, 'Only in version one')
    await tick(1_000)
    const current = ready({ ...exerciseView, stepVersion: 2 })
    getStep.mockResolvedValueOnce(current).mockResolvedValueOnce(current)
    await commit(() => {
      mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
    })
    await commit(() => fireEvent.click(pane.getByRole('button', { name: 'Show updated step' })))
    expect(pane.getByText('Only in version one')).toBeDefined()
    if (outcome === 'returned') {
      await commit(() => fireEvent.click(pane.getByRole('button', { name: 'Next step' })))
      getStep.mockResolvedValueOnce(current)
      await commit(() => fireEvent.click(pane.getByRole('button', { name: /^Step 1 of 2/u })))
      expect(pane.queryByText('Only in version one')).toBeNull()
    }
    await commit(() => {
      if (outcome === 'unknown') pending.reject(new Error('Lost acknowledgement'))
      else pending.resolve(ready(getDraft('Only in version one', 1)))
    })
    expect(pane.queryByText('Only in version one') !== null).toBe(outcome === 'unknown')
    expect(pane.getByRole<HTMLInputElement>('textbox', { name: 'Answer' }).value).toBe('')
    await tick(5_000)
    expect(save).toHaveBeenCalledTimes(1)
  },
)

// Draft autosave and the ordinary read must reconcile either order through the mounted surface.
test.for(['automatic', 'manual before reply', 'manual during reply'])(
  'keeps the newest old input after a course notice and %s edition acceptance',
  async (order) => {
    const pending = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
    const readback = Promise.withResolvers<Awaited<ReturnType<StepRemote['getStep']>>>()
    const save = vi.fn<DraftRemote['saveDraft']>().mockReturnValueOnce(pending.promise)
    const { pane, input, getStep, mounted, wrap } = await openDraft(save)
    const updated = ready({ ...exerciseView, stepVersion: 2, title: 'Updated exercise' })
    const current = order === 'automatic' ? ready({ ...updated.value, stepVersion: 3 }) : updated
    const copyText = observeClipboard()
    enter(input, 'Sent in version one')
    await tick(1_000)
    enter(input, 'Newest in version one')
    getStep.mockResolvedValueOnce(current)
    await act(() => {
      mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
      return Promise.resolve()
    })
    expect(input.readOnly).toBe(true)
    await commit(() => {
      mounted.open({
        topic: 'draft',
        cursor: { epoch: 'one', sequence: 2 },
        courseId: 'course-a',
        stepId: 'first',
        revision: 3,
      })
    })
    expect(getStep).toHaveBeenCalledTimes(2)
    getStep.mockReturnValue(readback.promise)
    if (order !== 'automatic')
      fireEvent.click(pane.getByRole('button', { name: 'Show updated step' }))
    const resolveCurrent = () => {
      readback.resolve(current)
    }
    if (order === 'manual before reply') await commit(resolveCurrent)
    await commit(() => {
      pending.resolve(outdated())
    })
    expect(getStep).toHaveBeenCalledTimes(3)
    if (order === 'automatic') {
      await commit(() => {
        readback.resolve(updated)
      })
      expect(input.value).toBe('Newest in version one')
      const other = within(render(wrap()).container).getByRole('textbox', { name: 'Answer' })
      other.focus()
      getStep.mockResolvedValueOnce(current)
      await commit(() => {
        mounted.open({
          topic: 'course',
          cursor: { epoch: 'one', sequence: 3 },
          courseId: 'course-a',
        })
      })
      expect(document.activeElement).toBe(other)
    } else await commit(resolveCurrent)
    expect(pane.getByRole<HTMLInputElement>('textbox', { name: 'Answer' }).value).toBe('')
    expect(pane.getByText('Newest in version one')).toBeDefined()
    await commit(() => fireEvent.click(pane.getByRole('button', { name: 'Copy' })))
    expect(copyText).toHaveBeenCalledExactlyOnceWith('Newest in version one')
    await tick(10_000)
    expect(save).toHaveBeenCalledTimes(1)
  },
)

test('a refused replay preserves the latest old input even when it equals the pre-replay draft', async () => {
  type DraftReply = Awaited<ReturnType<DraftRemote['saveDraft']>>
  const replay = Promise.withResolvers<DraftReply>()
  const reread = Promise.withResolvers<Awaited<ReturnType<StepRemote['getStep']>>>()
  const save = vi
    .fn<DraftRemote['saveDraft']>()
    .mockRejectedValueOnce(new Error('Reply lost after commit'))
    .mockReturnValueOnce(replay.promise)
  const { pane, input, getStep, mounted } = await openDraft(save, {
    state: 'loaded',
    draft: getDraft('Answer A', 1),
  })
  const current = {
    ...exerciseView,
    stepVersion: 2,
    exercise: {
      ...exerciseView.exercise,
      previousAnswer: {
        stepVersion: 1,
        shownForm: { kind: 'text' } as const,
        variant: null,
        answer: { kind: 'text', value: 'Answer B' } as const,
        updatedAt: '2026-01-02T03:04:05.000Z',
      },
    },
  }
  const copyText = observeClipboard()
  enter(input, 'Answer B')
  await tick(1_000)
  enter(input, 'Answer A')
  expect(save.mock.calls.map(([request]) => request.answer)).toEqual([
    { kind: 'text', value: 'Answer B' },
    { kind: 'text', value: 'Answer B' },
  ])
  getStep.mockResolvedValueOnce(ready(current)).mockReturnValueOnce(reread.promise)
  await commit(() => {
    mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
  })
  expect(input.readOnly).toBe(true)
  await commit(() => {
    replay.resolve(outdated())
  })
  await commit(() => {
    mounted.open({
      topic: 'preparation',
      cursor: { epoch: 'one', sequence: 2 },
      courseId: 'course-a',
    })
  })
  expect(mounted.programRequests).toHaveLength(3)
  expect(input.value).toBe('Answer A')
  expect(pane.getByRole('button', { name: 'Copy' })).toBeDefined()
  await commit(() => {
    reread.resolve(ready(current))
  })
  expect(pane.getByRole<HTMLInputElement>('textbox', { name: 'Answer' }).value).toBe('')
  expect(pane.getByText('Answer A')).toBeDefined()
  for (const button of pane.getAllByRole('button', { name: 'Copy' })) {
    await commit(() => fireEvent.click(button))
  }
  expect(copyText.mock.calls).toEqual([['Answer B'], ['Answer A']])
  await tick(10_000)
  expect(save).toHaveBeenCalledTimes(2)
})

test('a late version floor supersedes an explicit same-step opening of a lower edition', async () => {
  const saveReply = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
  const oldRead = Promise.withResolvers<Awaited<ReturnType<StepRemote['getStep']>>>()
  const currentRead = Promise.withResolvers<Awaited<ReturnType<StepRemote['getStep']>>>()
  const save = vi.fn<DraftRemote['saveDraft']>().mockReturnValueOnce(saveReply.promise)
  const { pane, input, getStep, mounted } = await openDraft(save)
  enter(input, 'Copy from version one')
  await tick(1_000)
  const second = ready({ ...exerciseView, stepVersion: 2 })
  getStep.mockResolvedValueOnce(second).mockReturnValueOnce(oldRead.promise)
  await commit(() => {
    mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
  })
  await commit(() => fireEvent.click(pane.getByRole('button', { name: 'Show updated step' })))
  const oldSignal = getStep.mock.lastCall?.[1]
  getStep.mockReturnValueOnce(currentRead.promise)
  await commit(() => {
    saveReply.resolve(outdated(3))
  })
  await commit(() => {
    oldRead.resolve(second)
  })
  expect(oldSignal?.aborted).toBe(true)
  expect(pane.queryByRole('button', { name: 'Retry' })).toBeNull()
  const latest = getDraft('Already saved on version three', 7)
  await commit(() => {
    const material = exerciseWithDraft({ state: 'loaded', draft: { ...latest, stepVersion: 3 } })
    currentRead.resolve(ready({ ...material, stepVersion: 3 }))
  })
  expect(pane.getByRole<HTMLInputElement>('textbox', { name: 'Answer' }).value).toBe(
    latest.answer.value,
  )
  expect(pane.getByText('Copy from version one')).toBeDefined()
  expect(getStep.mock.calls.map(([address]) => address)).toEqual(
    Array.from({ length: 4 }, () => ({ courseId: 'course-a', stepId: 'first' })),
  )
  await tick(10_000)
  expect(save).toHaveBeenCalledTimes(1)
})

test.for(['readable', 'record-newer'])(
  'a version refusal does not let an intermediate %s edition dispatch a queued answer',
  async (state) => {
    const pending = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
    const save = vi.fn<DraftRemote['saveDraft']>().mockReturnValueOnce(pending.promise)
    const { pane, input, getStep, mounted } = await openDraft(save)
    enter(input, 'First edition')
    await tick(1_000)
    const second = ready({ ...exerciseView, stepVersion: 2 })
    getStep.mockResolvedValueOnce(second).mockResolvedValueOnce(second)
    const publication = (sequence: number) =>
      commit(() => {
        mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence }, courseId: 'course-a' })
      })
    await publication(1)
    await commit(() => fireEvent.click(pane.getByRole('button', { name: 'Show updated step' })))
    const answer = pane.getByRole<HTMLInputElement>('textbox', { name: 'Answer' })
    enter(answer, 'Intermediate edition')
    if (state === 'record-newer') {
      getStep.mockResolvedValueOnce({
        ok: false,
        error: {
          code: 'dsh-learn/content-unavailable',
          details: { reason: 'record-newer' },
        },
      })
      await publication(2)
    } else getStep.mockResolvedValueOnce(ready({ ...exerciseView, stepVersion: 3 }))
    await commit(() => {
      pending.resolve(outdated(3))
    })
    expect(getStep).toHaveBeenCalledTimes(4)
    if (state === 'record-newer') {
      expect(pane.getByRole('alert').textContent).toContain('Update the plugin.')
      expect(answer.value).toBe('Intermediate edition')
    } else {
      expect(answer.value).toBe('')
      expect(pane.getByText('First edition')).toBeDefined()
      expect(pane.getByText('Intermediate edition')).toBeDefined()
    }
    await tick(5_000)
    expect(save).toHaveBeenCalledTimes(1)
  },
)

test.for(['version', 'removed'])(
  'a late %s refusal cannot reopen the departed step or replace the saved new edition',
  async (reason) => {
    const pending = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
    const save = vi.fn<DraftRemote['saveDraft']>().mockReturnValueOnce(pending.promise)
    const { pane, input, getStep } = await openDraft(save)
    enter(input, 'Only for departed edition')
    await tick(1_000)
    await act(() => {
      fireEvent.click(pane.getByRole('button', { name: 'Next step' }))
      return Promise.resolve()
    })
    await act(() => {
      pending.resolve(
        reason === 'version'
          ? outdated()
          : {
              ok: false,
              error: new RemoteError('dsh-learn/entity-not-found', 'Removed', {
                entity: 'step',
                id: 'first',
              }),
            },
      )
      return Promise.resolve()
    })
    expect(getStep.mock.calls.map(([request]) => request.stepId)).toEqual(['first', 'second'])
    expect(pane.getByText('Theory · 0 points')).toBeDefined()
    const draft = { ...getDraft('Already saved on version two', 8), stepVersion: 2 }
    getStep.mockResolvedValueOnce(
      ready({ ...exerciseWithDraft({ state: 'loaded', draft }), stepVersion: 2 }),
    )
    await act(() => {
      fireEvent.click(pane.getByRole('button', { name: /^Step 1 of 2/u }))
      return Promise.resolve()
    })
    const current = pane.getByRole<HTMLInputElement>('textbox', { name: 'Answer' })
    expect(current.value).toBe('Already saved on version two')
    expect(current.readOnly).toBe(false)
    expect(pane.queryByText('Only for departed edition')).toBeNull()
    expect(save).toHaveBeenCalledTimes(1)
  },
)

test('a removed exercise keeps its input copyable and rereads the existing program', async () => {
  const save = vi.fn<DraftRemote['saveDraft']>().mockResolvedValue({
    ok: false,
    error: new RemoteError('dsh-learn/entity-not-found', 'Removed', {
      entity: 'step',
      id: 'first',
    }),
  })
  const { pane, input, mounted, getStep } = await openDraft(save)
  const writeText = observeClipboard()
  input.focus()
  enter(input, 'Copy before leaving')
  await tick(1_000)
  expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
  expect(getStep).toHaveBeenCalledTimes(1)
  expect(input.value).toBe('Copy before leaving')
  expect(input.readOnly).toBe(true)
  expect(document.activeElement).toBe(input)
  await act(() => {
    fireEvent.click(pane.getByRole('button', { name: 'Copy' }))
    return Promise.resolve()
  })
  expect(writeText).toHaveBeenCalledExactlyOnceWith('Copy before leaving')
  await tick(10_000)
  expect(save).toHaveBeenCalledTimes(1)
})

test.for([
  {
    code: 'dsh-learn/content-unavailable',
    details: { reason: 'record-newer' },
    notice: 'Update the plugin.',
  },
  {
    code: 'dsh-learn/entity-not-found',
    details: { entity: 'step', id: 'first' },
    notice: 'That lesson or step is no longer available.',
  },
])(
  'version-reread refusal $code retains copyable input even if a later read returns material',
  async ({ code, details, notice }) => {
    const save = vi.fn<DraftRemote['saveDraft']>().mockResolvedValue({
      ok: false,
      error: new RemoteError('dsh-learn/step-version-outdated', 'Version changed', {
        stepId: 'first',
        requestedVersion: 1,
        currentVersion: 2,
      }),
    })
    const { pane, input, getStep, mounted } = await openDraft(save)
    getStep.mockResolvedValueOnce({ ok: false, error: { code, details } })
    enter(input, 'Must stay on refusal')
    await tick(1_000)
    expect(input.readOnly).toBe(true)
    expect(pane.getByRole('alert').textContent).toContain(notice)
    getStep.mockResolvedValueOnce(ready({ ...exerciseView, stepVersion: 2 }))
    await act(() => {
      mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
      return Promise.resolve()
    })
    expect(input.value).toBe('Must stay on refusal')
    expect(input.readOnly).toBe(true)
    expect(pane.getByRole('alert').textContent).toContain(notice)
    expect(pane.getByRole('button', { name: 'Copy' })).toBeDefined()
    expect(save).toHaveBeenCalledTimes(1)
  },
)

test('only rereads the visible clean exercise for an ordered and matching draft invalidation', async () => {
  const pending = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
  const save = vi.fn<DraftRemote['saveDraft']>().mockReturnValue(pending.promise)
  const { pane, input, getStep, mounted, tab, wrap } = await openDraft(save)
  async function event(sequence: number, patch: Record<string, unknown> = {}) {
    await act(() => {
      mounted.open({
        topic: 'draft',
        cursor: { epoch: 'one', sequence },
        courseId: 'course-a',
        stepId: 'first',
        revision: 1,
        ...patch,
      })
      return Promise.resolve()
    })
  }
  await event(1, { stepId: 'second' })
  await event(2, { courseId: 'foreign' })
  await event(3, { revision: '1' })
  await event(4, { courseId: undefined })
  await event(5, { stepId: null })
  await event(6, { revision: 12.5 })
  await event(7, { revision: 0 })
  expect(getStep).toHaveBeenCalledTimes(1)
  function reply(value: string, revision: number) {
    const other = {
      ...exerciseView,
      exercise: {
        ...exerciseView.exercise,
        draft: { state: 'loaded', draft: getDraft(value, revision) } as const,
      },
    }
    return ready(other)
  }
  tab.rerender(wrap(false))
  await event(8)
  await event(9, { revision: 2 })
  expect(getStep).toHaveBeenCalledTimes(1)
  getStep.mockResolvedValueOnce(reply('initial confirmed', 2))
  await commit(() => {
    tab.rerender(wrap())
  })
  expect(input.value).toBe('initial confirmed')
  const stale = Promise.withResolvers<Awaited<ReturnType<StepRemote['getStep']>>>()
  getStep.mockReturnValueOnce(stale.promise)
  await event(10, { revision: 3 })
  enter(input, 'editing')
  await event(11, { revision: 4 })
  await act(() => {
    stale.resolve(reply('do not adopt while dirty', 2))
    return Promise.resolve()
  })
  expect(input.value).toBe('editing')
  await tick(1_000)
  enter(input, 'initial confirmed')
  await event(12, { revision: 5 })
  expect(getStep).toHaveBeenCalledTimes(3)
  expect(input.value).toBe('initial confirmed')
  await act(() => {
    pending.resolve({ ok: false, error: { code: 'dsh-learn/write-failed' } })
    return Promise.resolve()
  })
  expect(pane.queryByRole('alert')).toBeNull()
  getStep.mockResolvedValueOnce(reply('baseline from the new stream', 3))
  await act(() => {
    mounted.interrupt()
    mounted.reopen({ topic: 'opened', cursor: { epoch: 'two', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  expect(input.value).toBe('baseline from the new stream')
  expect(getStep).toHaveBeenCalledTimes(4)
  await event(13)
  expect(getStep).toHaveBeenCalledTimes(4)
  await tick(10_000)
  expect(save).toHaveBeenCalledTimes(1)
})

test.for(['draft', 'fresh baseline'])('defers a %s behind the narrow outline', async (topic) => {
  const save = vi.fn<DraftRemote['saveDraft']>()
  const { pane, getStep, mounted } = await openDraft(save)
  const outline = pane.getByRole('button', { name: 'Course outline' })
  fireEvent.click(outline)
  expect(pane.queryByRole('textbox', { name: 'Answer' })).toBeNull()
  getStep.mockResolvedValueOnce(
    ready(
      exerciseWithDraft({
        state: 'loaded',
        draft: getDraft('Refreshed after outline', 3),
      }),
    ),
  )
  await act(() => {
    if (topic === 'draft') {
      mounted.open({
        topic,
        cursor: { epoch: 'one', sequence: 1 },
        courseId: 'course-a',
        stepId: 'first',
        revision: 3,
      })
    } else {
      mounted.interrupt()
      mounted.reopen({ topic: 'opened', cursor: { epoch: 'two', sequence: 0 }, resumed: false })
      mounted.open({
        topic: 'draft',
        cursor: { epoch: 'two', sequence: 1 },
        courseId: 'course-a',
        stepId: 'first',
        revision: 3,
      })
    }
    return Promise.resolve()
  })
  expect(getStep).toHaveBeenCalledTimes(1)
  await commit(() => fireEvent.click(outline))
  expect(pane.getByRole<HTMLInputElement>('textbox', { name: 'Answer' }).value).toBe(
    'Refreshed after outline',
  )
  expect(getStep).toHaveBeenCalledTimes(2)
  expect(save).not.toHaveBeenCalled()
})

test('an acknowledgement cannot identify a hidden draft event at the same revision', async () => {
  const pending = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
  const save = vi.fn<DraftRemote['saveDraft']>().mockReturnValueOnce(pending.promise)
  const { getStep, input, mounted, tab, wrap } = await openDraft(save)
  enter(input, 'Own confirmed answer')
  tab.rerender(wrap(false))
  await commit(() => {
    mounted.open({
      topic: 'draft',
      cursor: { epoch: 'one', sequence: 1 },
      courseId: 'course-a',
      stepId: 'first',
      revision: 1,
    })
  })
  await commit(() => {
    pending.resolve(ready(getDraft('Own confirmed answer', 1)))
  })
  getStep.mockResolvedValueOnce(
    ready(
      exerciseWithDraft({
        state: 'loaded',
        draft: getDraft('Already replaced at revision one', 1),
      }),
    ),
  )
  await commit(() => {
    tab.rerender(wrap())
  })
  expect(getStep).toHaveBeenCalledTimes(2)
  expect(input.value).toBe('Already replaced at revision one')
  expect(save).toHaveBeenCalledTimes(1)
})

test.for(['clean', 'edited', 'failed hidden', 'failed after reveal'])(
  'an ordinary read supersedes a queued draft invalidation only on a compatible %s basis',
  async (basis) => {
    const save = vi.fn<DraftRemote['saveDraft']>()
    const { pane, getStep, mounted, input } = await openDraft(save)
    if (basis === 'edited') enter(input, 'Still typed on version one')
    const outline = pane.getByRole('button', { name: 'Course outline' })
    fireEvent.click(outline)
    await commit(() => {
      mounted.open({
        topic: 'draft',
        cursor: { epoch: 'one', sequence: 1 },
        courseId: 'course-a',
        stepId: 'first',
        revision: 3,
      })
    })
    expect(getStep).toHaveBeenCalledTimes(1)
    const refreshed = exerciseWithDraft({
      state: 'loaded',
      draft: getDraft('Refreshed by course', 3),
    })
    const failure = { ok: false, error: { code: 'gateway/internal' } } as const
    const lateRead = Promise.withResolvers<Awaited<ReturnType<StepRemote['getStep']>>>()
    if (basis === 'failed hidden' || basis === 'failed after reveal') {
      if (basis === 'failed hidden') getStep.mockResolvedValueOnce(failure)
      else getStep.mockReturnValueOnce(lateRead.promise)
      getStep.mockResolvedValueOnce(ready(refreshed))
    } else
      getStep.mockResolvedValueOnce(
        ready(basis === 'edited' ? { ...refreshed, stepVersion: 2 } : refreshed),
      )
    await commit(() => {
      mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 2 }, courseId: 'course-a' })
    })
    expect(getStep).toHaveBeenCalledTimes(2)
    await commit(() => fireEvent.click(outline))
    if (basis === 'failed after reveal') {
      expect(getStep).toHaveBeenCalledTimes(2)
      await commit(() => {
        lateRead.resolve(failure)
      })
    }
    const shown = pane.getByRole<HTMLInputElement>('textbox', { name: 'Answer' })
    expect(shown.value).toBe(
      basis === 'edited' ? 'Still typed on version one' : 'Refreshed by course',
    )
    expect(getStep).toHaveBeenCalledTimes(basis.startsWith('failed') ? 3 : 2)
    expect(save).not.toHaveBeenCalled()
  },
)

test('an invalidated clean draft adopts revision one without accepting a pre-event reply', async () => {
  const stale = Promise.withResolvers<Awaited<ReturnType<StepRemote['getStep']>>>()
  const save = vi.fn<DraftRemote['saveDraft']>()
  const { input, getStep, mounted } = await openDraft(save, {
    state: 'loaded',
    draft: getDraft('Cached revision eight', 8),
  })
  getStep.mockReturnValueOnce(stale.promise)
  await commit(() => {
    mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
  })
  expect(input.value).toBe('Cached revision eight')
  getStep.mockResolvedValueOnce(
    ready(
      exerciseWithDraft({
        state: 'loaded',
        draft: getDraft('Durable replacement at revision one', 1),
      }),
    ),
  )
  await commit(() => {
    mounted.open({
      topic: 'draft',
      cursor: { epoch: 'one', sequence: 2 },
      courseId: 'course-a',
      stepId: 'first',
      revision: 1,
    })
  })
  expect(input.value).toBe('Durable replacement at revision one')
  await commit(() => {
    stale.resolve(
      ready(
        exerciseWithDraft({
          state: 'loaded',
          draft: getDraft('Old snapshot from before the event', 8),
        }),
      ),
    )
  })
  expect(input.value).toBe('Durable replacement at revision one')
  expect(getStep).toHaveBeenCalledTimes(3)
  expect(save).not.toHaveBeenCalled()
})

// Reopening authority is conditional on the same local write and edit fences as a retained read.
test.for(['clean retained entry', 'write still running', 'unconfirmed local input'] as const)(
  'an addressed event during reopening preserves the causal basis with %s',
  async (basis) => {
    const pending = Promise.withResolvers<Awaited<ReturnType<DraftRemote['saveDraft']>>>()
    const stale = Promise.withResolvers<Awaited<ReturnType<StepRemote['getStep']>>>()
    const save = vi.fn<DraftRemote['saveDraft']>().mockReturnValueOnce(pending.promise)
    const { pane, input, getStep, mounted } = await openDraft(save, {
      state: 'loaded',
      draft: getDraft('Retained draft before repair', 8),
    })
    if (basis !== 'clean retained entry') enter(input, 'Still my local input')
    await commit(() => fireEvent.click(pane.getByRole('button', { name: /Step 2 of 2/u })))
    expect(pane.getByRole('button', { name: /Step 2 of 2, text, current/u })).toBeDefined()
    if (basis === 'unconfirmed local input') {
      await commit(() => {
        pending.resolve({ ok: false, error: { code: 'gateway/internal' } })
      })
    }
    getStep
      .mockReturnValueOnce(stale.promise)
      .mockResolvedValueOnce(
        ready(exerciseWithDraft({ state: 'loaded', draft: getDraft('Repaired answer', 1) })),
      )
    await commit(() => fireEvent.click(pane.getByRole('button', { name: /Step 1 of 2/u })))
    await commit(() => {
      mounted.open({
        topic: 'draft',
        cursor: { epoch: 'one', sequence: 1 },
        courseId: 'course-a',
        stepId: 'first',
        revision: 1,
      })
    })
    expect(getStep).toHaveBeenCalledTimes(3)
    await commit(() => {
      stale.resolve(
        ready(exerciseWithDraft({ state: 'loaded', draft: getDraft('Pre-event answer', 9) })),
      )
    })
    const reopened = pane.getByRole('textbox', { name: 'Answer' })
    const clean = basis === 'clean retained entry'
    expect(reopened).toHaveProperty('value', clean ? 'Repaired answer' : 'Still my local input')
    expect(getStep).toHaveBeenCalledTimes(clean ? 4 : 3)
    expect(save).toHaveBeenCalledTimes(clean ? 0 : 1)
  },
)

test.for([
  {
    timing: 'none',
    before: false,
    during: false,
    foregroundDraft: getDraft('Answer X', 9),
    revision: 9,
    finalAnswer: 'Answer X',
    readCount: 3,
  },
  {
    timing: 'before',
    before: true,
    during: false,
    foregroundDraft: getDraft('Answer B', 1),
    revision: 1,
    finalAnswer: 'Answer B',
    readCount: 4,
  },
  {
    timing: 'during',
    before: false,
    during: true,
    foregroundDraft: getDraft('Answer X', 9),
    revision: 1,
    finalAnswer: 'Answer B',
    readCount: 4,
  },
  {
    timing: 'both',
    before: true,
    during: true,
    foregroundDraft: null,
    revision: 2,
    finalAnswer: 'Answer C',
    readCount: 5,
  },
])(
  'explicit presentation replacement settles only the current same-edition invalidation ($timing)',
  async ({ before, during, foregroundDraft, revision, finalAnswer, readCount }) => {
    const held = Promise.withResolvers<Awaited<ReturnType<StepRemote['getStep']>>>()
    const foreground = Promise.withResolvers<Awaited<ReturnType<StepRemote['getStep']>>>()
    const freshest = Promise.withResolvers<Awaited<ReturnType<StepRemote['getStep']>>>()
    const save = vi
      .fn<DraftRemote['saveDraft']>()
      .mockResolvedValue(ready(getDraft('New edit', revision + 1)))
    const { pane, getStep, mounted } = await openDraft(
      save,
      {
        state: 'loaded',
        draft: getDraft('Answer A', 8),
      },
      1,
    )
    const presented = ready({
      ...exerciseWithDraft({ state: 'loaded', draft: getDraft('Answer A', 8) }),
      presentationRevision: 2,
    })
    getStep.mockResolvedValueOnce(presented)
    await commit(() => {
      mounted.open({ topic: 'course', cursor: { epoch: 'one', sequence: 1 }, courseId: 'course-a' })
    })
    const showUpdated = pane.getByRole('button', { name: 'Show updated step' })
    if (before) {
      getStep.mockReturnValueOnce(held.promise)
      await commit(() => {
        mounted.open({
          topic: 'draft',
          cursor: { epoch: 'one', sequence: 2 },
          courseId: 'course-a',
          stepId: 'first',
          revision: 1,
        })
      })
    }
    const heldSignal = getStep.mock.lastCall?.[1]
    const foregroundSlot: DraftSlot = foregroundDraft
      ? { state: 'loaded', draft: foregroundDraft }
      : { state: 'failed' }
    const captured = ready({ ...exerciseWithDraft(foregroundSlot), presentationRevision: 2 })
    getStep.mockReturnValueOnce(foreground.promise)
    await commit(() => fireEvent.click(showUpdated))
    if (before) expect(heldSignal?.aborted).toBe(true)
    if (during) {
      getStep.mockReturnValueOnce(freshest.promise)
      await commit(() => {
        mounted.open({
          topic: 'draft',
          cursor: { epoch: 'one', sequence: before ? 3 : 2 },
          courseId: 'course-a',
          stepId: 'first',
          revision,
        })
      })
      expect(getStep).toHaveBeenCalledTimes(3 + Number(before))
    }
    await commit(() => {
      foreground.resolve(captured)
    })
    const input = pane.getByRole<HTMLInputElement>('textbox', { name: 'Answer' })
    if (during) {
      expect(pane.queryByRole('button', { name: 'Show updated step' })).toBeNull()
      expect(input.value).toBe('Answer A')
      expect(getStep).toHaveBeenCalledTimes(readCount)
      await commit(() => {
        freshest.resolve(
          ready({
            ...exerciseWithDraft({ state: 'loaded', draft: getDraft(finalAnswer, revision) }),
            presentationRevision: 2,
          }),
        )
      })
    }
    if (before) {
      await commit(() => {
        held.resolve(
          ready({
            ...exerciseWithDraft({ state: 'loaded', draft: getDraft('Late canceled answer', 8) }),
            presentationRevision: 2,
          }),
        )
      })
    }
    expect(input.value).toBe(finalAnswer)
    expect(getStep).toHaveBeenCalledTimes(readCount)
    expect(save).not.toHaveBeenCalled()
    enter(input, 'New edit')
    await tick(1_000)
    expect(save).toHaveBeenCalledExactlyOnceWith(
      {
        courseId: 'course-a',
        stepId: 'first',
        stepVersion: 1,
        revision,
        variantId: null,
        answer: { kind: 'text', value: 'New edit' },
      },
      expect.any(AbortSignal),
    )
    expect(getStep).toHaveBeenCalledTimes(readCount)
  },
)
