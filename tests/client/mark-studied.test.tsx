import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { apply } from '../../packages/learn/src/client/index.ts'
import type {
  ContentBlock,
  ProgramView,
  StepView,
  StudiedResult,
} from '../../packages/learn/src/host/types.ts'
import { accessibilityViolations } from './axe.ts'
import { mountPlugin, noRecentItems, normalPage } from './mounted-panel.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('./native-primitives.ts')
  return loadNativePrimitives(importActual)
})

const metrics = {
  score: 4,
  maxScore: 6,
  preparedMaxScore: 6,
  passThreshold: 5,
  passed: false,
  thresholdReachable: true,
  progressPercent: 36,
}
const first = {
  stepId: 'text-a',
  position: 1,
  kind: 'text',
  exerciseType: null,
  completed: false,
} as const
const second = { ...first, stepId: 'text-b', position: 2 }
const lesson = {
  lessonId: 'lesson',
  number: '1.1',
  title: 'Введение',
  completedSteps: 2,
  totalSteps: 6,
  score: 4,
  maxPoints: 6,
  completed: false,
  steps: [first, second],
}
const program: ProgramView = {
  courseId: 'course-a',
  title: 'Concurrency in Python',
  metrics,
  awaitingDiagnostic: false,
  changeNumber: 1,
  modules: [
    {
      moduleId: 'module',
      number: '1',
      title: 'Основы',
      readiness: 'prepared',
      caption: 'none',
      weightPercent: 100,
      maxPoints: 6,
      progressPercent: 33,
      score: 4,
      completed: false,
      lessons: [lesson],
    },
  ],
}
const body = {
  kind: 'text',
  blockId: 'body',
  markdown: '# Материал\n\nТеория.',
  modelSupplement: false,
  sources: [],
} satisfies ContentBlock
const view: StepView = {
  courseId: 'course-a',
  courseTitle: program.title,
  stepId: first.stepId,
  lesson: { ...lesson, moduleId: 'module' },
  position: 1,
  kind: 'text',
  stepVersion: 3,
  presentationRevision: 1,
  isCurrentVersion: true,
  blocks: [body],
  completed: false,
  studied: null,
  video: null,
  exercise: null,
  next: { kind: 'step', stepId: second.stepId, skippedModuleTitles: [] },
}
const result: StudiedResult = {
  studied: { stepVersion: 3, studiedAt: '2026-01-02T03:04:05.000Z' },
  lesson: { ...lesson, completedSteps: 3, steps: [{ ...first, completed: true }, second] },
  metrics: { ...metrics, progressPercent: 45 },
}
const ready = <T,>(value: T) => ({ ok: true, value }) as const
const refusal = (code: string, details?: unknown) =>
  ({ ok: false, error: { code, details } }) as const
const disposals: (() => Promise<void>)[] = []

afterEach(async () => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  for (const dispose of disposals.splice(0)) await dispose()
})

/**
 * @param options - Substitute the owned read/write calls without replacing the mounted UI.
 * @param expected - Material or initial failure shown after opening the addressed step.
 * @returns A real mounted lesson and its observable fake transport.
 */
async function openMaterial(
  options: Partial<Parameters<typeof mountPlugin>[1]>,
  expected = 'Теория.',
) {
  const mounted = await mountPlugin(apply, {
    language: 'ru',
    program: () => ready(program),
    step: () => Promise.resolve(ready(view)),
    ...options,
  })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const panel = render(<Copy visible />)
  await act(() => {
    mounted.open({ topic: 'opened', cursor: { epoch: 'one', sequence: 0 }, resumed: false })
    return Promise.resolve()
  })
  fireEvent.click(screen.getByRole('button', { name: 'Concurrency in Python' }))
  fireEvent.click(
    await screen.findByRole('button', {
      name: options.language === 'en' ? 'Content' : 'Содержание',
    }),
  )
  fireEvent.click(await screen.findByRole('button', { name: /^1\.1 Введение/u }))
  await screen.findByText(expected)
  return { ...mounted, Copy, panel, pane: within(panel.container) }
}

// Failure changes library/window.ts and reading/step-material.tsx, not the fake writer.
test('only an explicit text action saves and applies the supplied lesson, not optimistic points', async () => {
  const saving = Promise.withResolvers<ReturnType<typeof ready<StudiedResult>>>()
  const mark = vi.fn(() => saving.promise)
  const followup = Promise.withResolvers<ReturnType<typeof ready<ProgramView>>>()
  const readProgram = vi
    .fn()
    .mockReturnValueOnce(ready(program))
    .mockReturnValueOnce(followup.promise)
  const { pane, programRequests } = await openMaterial({ mark, program: readProgram })
  fireEvent.scroll(pane.getByText('Теория.'))
  expect(mark).not.toHaveBeenCalled()
  const action = pane.getByRole('button', { name: 'Отметить изученным' })
  const next = pane.getByRole('button', { name: 'Следующий шаг' })
  expect(action.compareDocumentPosition(next) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  fireEvent.click(action)
  fireEvent.click(action)
  expect(mark).toHaveBeenCalledExactlyOnceWith(
    { courseId: 'course-a', stepId: 'text-a', stepVersion: 3 },
    expect.any(AbortSignal),
  )
  expect(pane.getByRole('button', { name: 'Сохраняем…' })).toBe(action)
  expect(action.getAttribute('aria-disabled')).toBe('true')
  expect(next).toHaveProperty('disabled', true)
  expect(pane.getByText('Шаги: 2/6')).toBeTruthy()
  await act(() => {
    saving.resolve(ready(result))
    return saving.promise
  })
  expect(pane.getByRole('button', { name: 'Изучено' })).toHaveProperty('disabled', true)
  expect(pane.getByRole('button', { name: 'Следующий шаг' })).toBe(next)
  expect(next).toHaveProperty('disabled', false)
  expect(pane.getByText('Отметка сохранена')).toBeTruthy()
  expect(pane.getByText('Шаги: 3/6')).toBeTruthy()
  expect(pane.getByText('Баллы: 4/6')).toBeTruthy()
  expect(programRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
})

// Failure changes reading/step-material.tsx and window.ts: failure remains dismissible without a request.
test.each([true, false])(
  'known failure lets the learner focus the material (body heading: %s)',
  async (withHeading) => {
    const mark = vi
      .fn()
      .mockResolvedValueOnce(refusal('dsh-learn/write-failed'))
      .mockResolvedValueOnce(ready(result))
    const { pane, stepRequests } = await openMaterial({
      mark,
      step: () =>
        Promise.resolve(
          ready(
            withHeading
              ? view
              : {
                  ...view,
                  blocks: [{ ...body, markdown: 'Теория.' }],
                },
          ),
        ),
    })
    fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
    const failure = await pane.findByRole('heading', { name: 'Не удалось сохранить отметку' })
    if (withHeading) {
      const material = failure.closest('.dsh-learn-step-material')
      if (!(material instanceof HTMLElement)) throw new Error('Expected the mounted step material')
      expect({
        headingOrder: within(material)
          .getAllByRole('heading')
          .map((heading) => heading.tagName),
        skipsHeadingLevel: (await accessibilityViolations(material)).includes('heading-order'),
      }).toEqual({ headingOrder: ['H1', 'H2'], skipsHeadingLevel: false })
    }
    expect(
      pane.getByText(
        'Шаг пока не отмечен изученным. Материал остаётся доступен; подтверждённые результаты курса не изменились. Можно вернуться к чтению и повторить отметку.',
      ),
    ).toBeTruthy()
    expect(pane.getByText('Шаги: 2/6')).toBeTruthy()
    const readCount = stepRequests.length
    fireEvent.click(pane.getByRole('button', { name: 'К материалу' }))
    expect(pane.queryByText('Не удалось сохранить отметку')).toBeNull()
    expect(document.activeElement).toBe(
      pane.getByRole('heading', { name: withHeading ? 'Материал' : 'Введение' }),
    )
    expect(mark).toHaveBeenCalledTimes(1)
    expect(stepRequests).toHaveLength(readCount)
    fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
    expect(await pane.findByRole('button', { name: 'Изучено' })).toBeTruthy()
  },
)

const confirmedView = { ...view, studied: result.studied, completed: true }

// Failure changes reading/api.ts and window.ts: neither outcome of a successful scoped read needs a dialog.
test.each([true, false])(
  'uncertain save rechecks once without the original version (found: %s)',
  async (found) => {
    const check = Promise.withResolvers<ReturnType<typeof ready<StepView>>>()
    const step = vi.fn().mockResolvedValueOnce(ready(view)).mockReturnValueOnce(check.promise)
    const mark = vi.fn().mockResolvedValue(refusal('dsh-learn/storage-unavailable'))
    const { pane, stepRequests } = await openMaterial({ mark, step })
    fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
    await vi.waitFor(() => {
      expect(stepRequests).toEqual([
        { courseId: 'course-a', stepId: 'text-a' },
        { courseId: 'course-a', stepId: 'text-a' },
      ])
    })
    expect(pane.getByRole('button', { name: 'Сохраняем…' })).toBeTruthy()
    await act(() => {
      check.resolve(ready(found ? confirmedView : view))
      return check.promise
    })
    expect(mark).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(
      pane.getByRole('button', { name: found ? 'Изучено' : 'Отметить изученным' }),
    ).toHaveProperty('disabled', found)
    expect(Boolean(pane.queryByText('Отметка сохранена'))).toBe(found)
  },
)

// Failure changes window.ts and studied-status.tsx: the native overlay checks, rather than repeats, the exact operation.
test('a failed check opens the neutral status dialog; Escape retains the unknown outcome', async () => {
  const read = Promise.withResolvers<ReturnType<typeof refusal>>()
  const step = vi
    .fn()
    .mockResolvedValueOnce(ready(view))
    .mockResolvedValueOnce(refusal('gateway/internal'))
    .mockReturnValueOnce(read.promise)
  const mark = vi
    .fn()
    .mockRejectedValueOnce(new Error('interrupted'))
    .mockResolvedValueOnce(ready(result))
  const { Copy, pane, panel, stepRequests } = await openMaterial({ mark, step })
  const root = panel.container.querySelector('[data-dsh-learn-panel]')
  if (!root) throw new Error('Expected the mounted panel root')
  let width = 300
  let resized: () => void = () => {
    throw new Error('Expected the status card to observe its panel')
  }
  vi.spyOn(root, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 0, width, 640))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(notify: () => void) {
        resized = notify
      }
      observe = vi.fn()
      disconnect = vi.fn()
    },
  )
  const other = within(render(<Copy visible />).container)
  const action = other.getByRole('button', { name: 'Отметить изученным' })
  action.focus()
  fireEvent.click(action)
  pane.getByRole('button', { name: 'Шаг 1 из 6, текст, текущий, не пройден' }).focus()
  const dialog = await screen.findByRole('dialog', { name: 'Не удалось получить ответ' })
  const card = dialog.firstElementChild
  if (!(card instanceof HTMLElement)) throw new Error('Expected the mounted status content')
  expect(getComputedStyle(card).inlineSize).toBe('268px')
  for (const wide of [480, 640, 1440]) {
    width = wide
    act(() => {
      resized()
    })
    expect(getComputedStyle(card).inlineSize).toBe('440px')
  }
  expect(
    within(dialog).getByText(
      'Пока не удалось подтвердить, сохранена ли отметка. Проверьте статус этой же операции без повторной отправки.',
    ),
  ).toBeTruthy()
  const status = within(dialog).getByRole('button', { name: 'Проверить статус' })
  fireEvent.click(status)
  fireEvent.click(status)
  expect(stepRequests).toEqual(
    Array.from({ length: 3 }, () => ({ courseId: 'course-a', stepId: 'text-a' })),
  )
  await act(() => {
    read.resolve(refusal('gateway/internal'))
    return read.promise
  })
  expect(screen.getByRole('dialog')).toBe(dialog)
  fireEvent.keyDown(status, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(action)
  expect(mark).toHaveBeenCalledTimes(1)
  expect(stepRequests).toHaveLength(3)
  fireEvent.click(action)
  expect(await pane.findByRole('button', { name: 'Изучено' })).toBeTruthy()
  expect(mark).toHaveBeenCalledTimes(2)
})

// Failure changes window.ts and step-material.tsx: resolving a save does not require mark permission.
test.each([
  { stepVersion: 4, presentationRevision: 1 },
  { stepVersion: 3, presentationRevision: 2 },
])(
  'an announced edition leaves the unknown save checkable without enabling its former Mark (%o)',
  async (edition) => {
    const pending = Promise.withResolvers<ReturnType<typeof refusal>>()
    const mark = vi.fn(() => pending.promise)
    const updated = { ...view, ...edition, blocks: [{ ...body, markdown: '# Новое издание' }] }
    const step = vi
      .fn()
      .mockResolvedValueOnce(ready(view))
      .mockResolvedValueOnce(ready(updated))
      .mockResolvedValueOnce(refusal('gateway/internal'))
      .mockResolvedValueOnce(ready(view))
      .mockResolvedValueOnce(ready(updated))
    const { pane, open, stepRequests } = await openMaterial({ mark, step })
    const action = pane.getByRole('button', { name: 'Отметить изученным' })
    action.focus()
    fireEvent.click(action)
    await act(() => {
      open({ topic: 'course', courseId: 'course-a', cursor: { epoch: 'one', sequence: 1 } })
      return Promise.resolve()
    })
    const heading = pane.getByRole('heading', { name: 'Материал' })
    expect(pane.getByRole('button', { name: 'Показать обновлённый шаг' })).toBeTruthy()
    await act(() => {
      pending.resolve(refusal('gateway/internal'))
      return pending.promise
    })

    const dialog = screen.getByRole('dialog', { name: 'Не удалось получить ответ' })
    const check = within(dialog).getByRole('button', { name: 'Проверить статус' })
    await act(() => {
      fireEvent.click(check)
      return Promise.resolve()
    })
    expect(screen.getByRole('dialog')).toBe(dialog)
    expect(stepRequests).toEqual(
      Array.from({ length: 4 }, () => ({ courseId: 'course-a', stepId: 'text-a' })),
    )
    fireEvent.keyDown(check, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(action)
    expect(action.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(action)
    expect(mark).toHaveBeenCalledTimes(1)
    expect(pane.getByRole('heading', { name: 'Материал' })).toBe(heading)

    fireEvent.click(pane.getByRole('button', { name: 'Показать обновлённый шаг' }))
    expect(await pane.findByRole('heading', { name: 'Новое издание' })).toBeTruthy()
    expect(
      pane.getByRole('button', { name: 'Отметить изученным' }).hasAttribute('aria-disabled'),
    ).toBe(false)
    expect(mark).toHaveBeenCalledTimes(1)
  },
)

// Failure changes reading/step-material.tsx: the surviving visible copy is the fallback origin.
test('Escape restores the surviving mark action when the invoking copy has unmounted', async () => {
  const pending = Promise.withResolvers<ReturnType<typeof refusal>>()
  const mark = vi.fn(() => pending.promise)
  const step = vi
    .fn()
    .mockResolvedValueOnce(ready(view))
    .mockResolvedValueOnce(refusal('gateway/internal'))
  const { Copy, pane } = await openMaterial({ mark, step })
  const other = render(<Copy visible />)
  const original = within(other.container).getByRole('button', { name: 'Отметить изученным' })
  original.focus()
  fireEvent.click(original)
  other.unmount()
  pane.getByRole('button', { name: 'Шаг 1 из 6, текст, текущий, не пройден' }).focus()
  await act(() => {
    pending.resolve(refusal('gateway/internal'))
    return pending.promise
  })
  const status = await screen.findByRole('button', { name: 'Проверить статус' })
  fireEvent.keyDown(status, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(pane.getByRole('button', { name: 'Отметить изученным' }))
  expect(mark).toHaveBeenCalledTimes(1)
})

// Failure changes reading/api.ts and window.ts: neither refusal may resend or open REQ-STATUS.
test.each(['dsh-learn/step-version-outdated', 'dsh-learn/entity-not-found'])(
  'recovers the exact selected material after %s',
  async (code) => {
    const updated = { ...view, stepVersion: 4, blocks: [{ ...body, markdown: '# Новая версия' }] }
    const step = vi.fn().mockResolvedValueOnce(ready(view)).mockResolvedValueOnce(ready(updated))
    const mark = vi.fn().mockResolvedValue(refusal(code))
    const { pane, programRequests, stepRequests } = await openMaterial({ mark, step })
    fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
    if (code === 'dsh-learn/step-version-outdated') {
      expect(await pane.findByRole('heading', { name: 'Новая версия' })).toBeTruthy()
      expect(stepRequests).toEqual([
        { courseId: 'course-a', stepId: 'text-a' },
        { courseId: 'course-a', stepId: 'text-a' },
      ])
    } else {
      expect(await pane.findByText('Этот урок или шаг больше недоступен.')).toBeTruthy()
      expect(pane.getByRole('heading', { name: 'Материал' })).toBeTruthy()
      expect(pane.queryByRole('button', { name: 'Отметить изученным' })).toBeNull()
      expect(programRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
      expect(stepRequests).toEqual([{ courseId: 'course-a', stepId: 'text-a' }])
    }
    expect(mark).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
  },
)

const secondView: StepView = {
  ...view,
  stepId: 'text-b',
  position: 2,
  next: { kind: 'program' },
  blocks: [{ ...body, markdown: '# Второй материал' }],
}
const updatedProgram: ProgramView = {
  ...program,
  metrics: { ...metrics, progressPercent: 60 },
  modules: program.modules.map((module) => ({
    ...module,
    lessons: [{ ...result.lesson, completedSteps: 4 }],
  })),
}

// Failure changes window.ts: sharing an operation is not permission to replay a write or navigate on its answer.
test('a late acknowledgement survives copy replacement but cannot replace newer reads or selection', async () => {
  const pending = Promise.withResolvers<ReturnType<typeof ready<StudiedResult>>>()
  const mark = vi.fn(() => pending.promise)
  const step = vi
    .fn()
    .mockResolvedValueOnce(ready(view))
    .mockResolvedValueOnce(ready(secondView))
    .mockResolvedValueOnce(ready(confirmedView))
  let latest = program
  const { Copy, panel, pane, open, rawRequests } = await openMaterial({
    mark,
    step,
    program: () => ready(latest),
  })
  fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
  const other = render(<Copy visible />)
  const copy = within(other.container)
  const newChat = { visible: true, scope: { sessionId: 'another-chat' } }
  panel.rerender(<Copy {...newChat} />)
  expect(copy.getByRole('button', { name: 'Сохраняем…' })).toBeTruthy()
  expect(document.querySelectorAll('.dsh-learn-mark-studied [data-state="ongoing"]')).toHaveLength(
    1,
  )
  panel.unmount()
  fireEvent.click(copy.getByRole('button', { name: 'Сохраняем…' }))
  fireEvent.click(copy.getByRole('button', { name: 'Шаг 2 из 6, текст, не пройден' }))
  const secondHeading = await copy.findByRole('heading', { name: 'Второй материал' })
  latest = updatedProgram
  await act(() => {
    open({
      topic: 'progress',
      courseId: 'course-a',
      stepId: 'text-a',
      cursor: { epoch: 'one', sequence: 1 },
    })
    return Promise.resolve()
  })
  expect(copy.getByText('Шаги: 4/6')).toBeTruthy()
  await act(() => {
    pending.resolve(ready(result))
    return pending.promise
  })
  expect(copy.getByRole('heading', { name: 'Второй материал' })).toBe(secondHeading)
  expect(copy.getByText('Шаги: 4/6')).toBeTruthy()
  expect(copy.queryByText('Отметка сохранена')).toBeNull()
  fireEvent.click(copy.getByRole('button', { name: 'Шаг 1 из 6, текст, пройден' }))
  expect(await copy.findByRole('button', { name: 'Изучено' })).toHaveProperty('disabled', true)
  expect(copy.queryByText('Отметка сохранена')).toBeNull()
  expect(mark).toHaveBeenCalledTimes(1)
  expect(rawRequests).toEqual([{ after: null }])
})

// Failure changes window.ts: hidden applicable reads coalesce and refreshing progress preserves anchors.
test('an addressed progress event catches up once on show without refreshing unrelated materials', async () => {
  let latest = program
  let material = view
  const mark = vi.fn()
  const { Copy, panel, pane, open, stepRequests, programRequests, requests } = await openMaterial({
    mark,
    step: () => Promise.resolve(ready(material)),
    program: () => ready(latest),
  })
  const heading = pane.getByRole('heading', { name: 'Материал' })
  const libraryReads = requests.length
  const stepMarker = pane.getByRole('button', { name: 'Шаг 1 из 6, текст, текущий, не пройден' })
  stepMarker.focus()
  async function progress(sequence: number, courseId: string, stepId: string) {
    await act(() => {
      open({ topic: 'progress', courseId, stepId, cursor: { epoch: 'one', sequence } })
      return Promise.resolve()
    })
  }
  await progress(1, 'other-course', 'text-a')
  expect(stepRequests).toHaveLength(1)
  expect(programRequests).toHaveLength(1)
  panel.rerender(<Copy visible={false} />)
  latest = updatedProgram
  material = confirmedView
  await progress(2, 'course-a', 'text-a')
  await progress(3, 'course-a', 'text-a')
  expect(stepRequests).toHaveLength(1)
  expect(programRequests).toHaveLength(1)
  await act(() => {
    panel.rerender(<Copy visible />)
    return Promise.resolve()
  })
  expect(stepRequests).toHaveLength(2)
  expect(programRequests).toHaveLength(2)
  expect(pane.getByRole('heading', { name: 'Материал' })).toBe(heading)
  expect(pane.getByRole('button', { name: 'Шаг 1 из 6, текст, текущий, пройден' })).toBe(stepMarker)
  expect(document.activeElement).toBe(stepMarker)
  expect(pane.getByRole('button', { name: 'Изучено' })).toHaveProperty('disabled', true)
  expect(pane.queryByText('Отметка сохранена')).toBeNull()
  expect(mark).not.toHaveBeenCalled()
  expect(requests).toHaveLength(libraryReads)
  fireEvent.click(pane.getByRole('button', { name: 'Моё обучение' }))
  await vi.waitFor(() => {
    expect(requests.length).toBeGreaterThan(libraryReads)
  })
})

// Failure changes window.ts: neither an old presentation of the current version nor an exercise can mark.
test('ordinary Next and retained historical formatting never dispatch a mark', async () => {
  const practice = { ...second, kind: 'exercise', exerciseType: 'single-choice' } as const
  const withPractice = {
    ...program,
    modules: program.modules.map((module) => ({
      ...module,
      lessons: [{ ...lesson, steps: [first, practice] }],
    })),
  }
  const latest = {
    ...view,
    presentationRevision: 2,
    blocks: [{ ...body, markdown: '# Новое оформление' }],
  }
  const step = vi
    .fn()
    .mockResolvedValueOnce(ready(view))
    .mockResolvedValueOnce(ready(latest))
    .mockResolvedValueOnce(ready(secondView))
  const mark = vi.fn()
  const { pane, open } = await openMaterial({ mark, step, program: () => ready(withPractice) })
  await act(() => {
    open({ topic: 'course', courseId: 'course-a', cursor: { epoch: 'one', sequence: 1 } })
    return Promise.resolve()
  })
  expect(pane.getByRole('heading', { name: 'Материал' })).toBeTruthy()
  expect(pane.getByRole('button', { name: 'Показать обновлённый шаг' })).toBeTruthy()
  expect(pane.queryByRole('button', { name: 'Отметить изученным' })).toBeNull()
  fireEvent.click(pane.getByRole('button', { name: 'Следующий шаг' }))
  expect(await pane.findByRole('heading', { name: 'Второй материал' })).toBeTruthy()
  expect(pane.queryByRole('button', { name: 'Отметить изученным' })).toBeNull()
  expect(mark).not.toHaveBeenCalled()
})

// Failure changes reading/api.ts and window.ts: confirmed admission errors are neither save failures nor unknown outcomes.
test.each([
  ['dsh-learn/course-not-found', 'Concurrency in Python', 'button'],
  ['dsh-learn/diagnostic-required', 'Ждёт диагностики', 'heading'],
  ['dsh-learn/module-not-prepared', 'Модуль не подготовлен', 'heading'],
  ['dsh-learn/wrong-step-kind', 'Не удалось загрузить шаг', 'heading'],
] as const)('uses ordinary recovery after definite refusal %s', async (code, name, role) => {
  const mark = vi.fn().mockResolvedValue(refusal(code))
  const { pane, stepRequests } = await openMaterial({ mark })
  fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
  if (role === 'button') {
    await vi.waitFor(() => {
      expect(pane.queryByRole('heading', { name: 'Материал' })).toBeNull()
    })
  } else expect(await pane.findByRole(role, { name })).toBeTruthy()
  expect(pane.queryByRole('button', { name: 'Отметить изученным' })).toBeNull()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(stepRequests).toHaveLength(1)
  expect(mark).toHaveBeenCalledTimes(1)
})

// Failure changes reading/api.ts and window.ts: another step's successful DTO does not mark this one.
test('a success DTO for another step is checked against the original address', async () => {
  const mark = vi
    .fn()
    .mockResolvedValue(ready({ ...result, lesson: { ...lesson, steps: [second] } }))
  const { pane, stepRequests } = await openMaterial({ mark })
  const action = pane.getByRole('button', { name: 'Отметить изученным' })
  fireEvent.click(action)
  await vi.waitFor(() => {
    expect(pane.getByRole('button', { name: 'Отметить изученным' })).toBe(action)
    expect(stepRequests).toEqual([
      { courseId: 'course-a', stepId: 'text-a' },
      { courseId: 'course-a', stepId: 'text-a' },
    ])
  })
  expect(pane.queryByText('Отметка сохранена')).toBeNull()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(mark).toHaveBeenCalledTimes(1)
})

// Failure changes window.ts: manual checks settle the same write and end with the window lifetime.
test.each(['confirmed', 'ordinary', 'disposed'] as const)(
  'a pending manual check ends when %s',
  async (ending) => {
    const pending = Promise.withResolvers<ReturnType<typeof ready<StepView>>>()
    const step = vi
      .fn<NonNullable<Parameters<typeof mountPlugin>[1]['step']>>()
      .mockResolvedValueOnce(ready(view))
      .mockResolvedValueOnce(refusal('gateway/internal'))
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce(ready(confirmedView))
    const mark = vi.fn().mockResolvedValue(refusal('dsh-learn/storage-unavailable'))
    const { pane, panel, open, dispose, stepRequests, programRequests } = await openMaterial({
      mark,
      step,
    })
    fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Проверить статус' }))
    const signal = step.mock.lastCall?.[1]
    expect(signal?.aborted).toBe(false)
    if (ending === 'disposed') {
      panel.unmount()
      await dispose()
      disposals.splice(disposals.indexOf(dispose), 1)
      expect(signal?.aborted).toBe(true)
    } else if (ending === 'ordinary') {
      await act(() => {
        open({
          topic: 'progress',
          courseId: 'course-a',
          stepId: 'text-a',
          cursor: { epoch: 'one', sequence: 1 },
        })
        return Promise.resolve()
      })
      expect(pane.getByRole('button', { name: 'Изучено' })).toHaveProperty('disabled', true)
    }
    await act(() => {
      pending.resolve(ready(ending === 'ordinary' ? view : confirmedView))
      return pending.promise
    })
    expect(screen.queryByRole('dialog')).toBeNull()
    if (ending !== 'disposed') {
      expect(pane.getByRole('button', { name: 'Изучено' })).toHaveProperty('disabled', true)
      expect(pane.getByText('Отметка сохранена')).toBeTruthy()
    }
    expect(stepRequests).toEqual(
      Array.from({ length: ending === 'ordinary' ? 4 : 3 }, () => ({
        courseId: 'course-a',
        stepId: 'text-a',
      })),
    )
    expect(programRequests).toHaveLength(ending === 'disposed' ? 1 : 2)
    expect(mark).toHaveBeenCalledTimes(1)
  },
)

// Failure changes window.ts: pressing Escape did not discard the operation; an ordinary read can now settle it.
test('ordinary invalidation can confirm a save whose status dialog was dismissed', async () => {
  const mark = vi.fn().mockResolvedValue(refusal('gateway/cancelled'))
  const step = vi
    .fn()
    .mockResolvedValueOnce(ready(view))
    .mockResolvedValueOnce(refusal('gateway/internal'))
    .mockResolvedValueOnce(ready(confirmedView))
  const { pane, open } = await openMaterial({ mark, step })
  fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
  const status = await screen.findByRole('button', { name: 'Проверить статус' })
  fireEvent.keyDown(status, { key: 'Escape' })
  await act(() => {
    open({
      topic: 'progress',
      courseId: 'course-a',
      stepId: 'text-a',
      cursor: { epoch: 'one', sequence: 1 },
    })
    return Promise.resolve()
  })
  expect(pane.getByRole('button', { name: 'Изучено' })).toHaveProperty('disabled', true)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(mark).toHaveBeenCalledTimes(1)
})

// Failure changes window.ts: an authoritative read resolves a pending check before its obsolete reply.
test.each([true, false])(
  'an ordinary read settles an automatic check (found: %s)',
  async (found) => {
    const waiting = Promise.withResolvers<ReturnType<typeof refusal>>()
    const step = vi
      .fn()
      .mockResolvedValueOnce(ready(view))
      .mockReturnValueOnce(waiting.promise)
      .mockResolvedValueOnce(ready(found ? confirmedView : view))
    const mark = vi.fn().mockResolvedValue(refusal('gateway/internal'))
    const { pane, open } = await openMaterial({ mark, step })
    fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
    await vi.waitFor(() => {
      expect(step).toHaveBeenCalledTimes(2)
    })
    await act(() => {
      open({
        topic: 'progress',
        courseId: 'course-a',
        stepId: 'text-a',
        cursor: { epoch: 'one', sequence: 1 },
      })
      return Promise.resolve()
    })
    expect(step).toHaveBeenCalledTimes(3)
    const name = found ? 'Изучено' : 'Отметить изученным'
    expect(pane.getByRole('button', { name })).toHaveProperty('disabled', found)
    expect(Boolean(pane.queryByText('Отметка сохранена'))).toBe(found)
    await act(() => {
      waiting.resolve(refusal('gateway/internal'))
      return waiting.promise
    })
    expect(pane.getByRole('button', { name })).toHaveProperty('disabled', found)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(mark).toHaveBeenCalledTimes(1)
  },
)

// Failure changes window.ts: absence in a read that predates an uncertain write is not evidence about it.
test('a late ordinary absence does not dismiss an unresolved status dialog', async () => {
  const saving = Promise.withResolvers<ReturnType<typeof refusal>>()
  const older = Promise.withResolvers<ReturnType<typeof ready<StepView>>>()
  const mark = vi.fn(() => saving.promise)
  const step = vi
    .fn()
    .mockResolvedValueOnce(ready(view))
    .mockReturnValueOnce(older.promise)
    .mockResolvedValueOnce(refusal('gateway/internal'))
  const { pane, open } = await openMaterial({ mark, step })
  fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
  await act(() => {
    open({
      topic: 'progress',
      courseId: 'course-a',
      stepId: 'text-a',
      cursor: { epoch: 'one', sequence: 1 },
    })
    return Promise.resolve()
  })
  await act(() => {
    saving.resolve(refusal('gateway/internal'))
    return saving.promise
  })
  const dialog = await screen.findByRole('dialog', { name: 'Не удалось получить ответ' })
  await act(() => {
    older.resolve(ready(view))
    return older.promise
  })
  expect(screen.getByRole('dialog', { name: 'Не удалось получить ответ' })).toBe(dialog)
  expect(mark).toHaveBeenCalledTimes(1)
})

// Failure changes window.ts: a check reconciles older material reads without dropping a durable fact.
test.each([true, false])(
  'an ordinary read dispatched before the unknown reply can finish first (found: %s)',
  async (found) => {
    const saving = Promise.withResolvers<ReturnType<typeof refusal>>()
    const older = Promise.withResolvers<ReturnType<typeof ready<StepView>>>()
    const check = Promise.withResolvers<
      ReturnType<typeof ready<StepView>> | ReturnType<typeof refusal>
    >()
    const mark = vi.fn(() => saving.promise)
    const step = vi
      .fn()
      .mockResolvedValueOnce(ready(view))
      .mockReturnValueOnce(older.promise)
      .mockReturnValueOnce(check.promise)
    const { pane, open } = await openMaterial({ mark, step })
    const heading = pane.getByRole('heading', { name: 'Материал' })
    fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
    await act(() => {
      open({
        topic: 'progress',
        courseId: 'course-a',
        stepId: 'text-a',
        cursor: { epoch: 'one', sequence: 1 },
      })
      return Promise.resolve()
    })
    if (found)
      await act(() => {
        older.resolve(ready(confirmedView))
        return older.promise
      })
    await act(() => {
      saving.resolve(refusal('gateway/internal'))
      return saving.promise
    })
    if (!found)
      await act(() => {
        older.resolve(ready(view))
        return older.promise
      })
    await act(() => {
      check.resolve(found ? refusal('gateway/internal') : ready(confirmedView))
      return check.promise
    })
    expect(pane.getByRole('heading', { name: 'Материал' })).toBe(heading)
    expect(pane.getByRole('button', { name: 'Изучено' })).toHaveProperty('disabled', true)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(mark).toHaveBeenCalledTimes(1)
  },
)

// Failure changes window.ts: updated authority supersedes displayed refusal without a repeat write.
test('confirmed progress after a write refusal removes the failure for that step', async () => {
  const mark = vi.fn().mockResolvedValue(refusal('dsh-learn/write-failed'))
  const step = vi
    .fn()
    .mockResolvedValueOnce(ready(view))
    .mockResolvedValueOnce(ready(confirmedView))
  const { pane, open } = await openMaterial({ mark, step })
  fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
  expect(await pane.findByText('Не удалось сохранить отметку')).toBeTruthy()
  await act(() => {
    open({
      topic: 'progress',
      courseId: 'course-a',
      stepId: 'text-a',
      cursor: { epoch: 'one', sequence: 1 },
    })
    return Promise.resolve()
  })
  expect(pane.getByRole('button', { name: 'Изучено' })).toHaveProperty('disabled', true)
  expect(pane.queryByText('Не удалось сохранить отметку')).toBeNull()
  expect(mark).toHaveBeenCalledTimes(1)
})

// Failure changes window.ts: a read sent before acknowledgement cannot undo its stable mark fact.
test.each([2, 3])(
  'a late unmarked read of version %i cannot undo a confirmed mark',
  async (stepVersion) => {
    const pendingMark = Promise.withResolvers<ReturnType<typeof ready<StudiedResult>>>()
    const pendingRead = Promise.withResolvers<ReturnType<typeof ready<StepView>>>()
    const mark = vi.fn(() => pendingMark.promise)
    const step = vi.fn().mockResolvedValueOnce(ready(view)).mockReturnValueOnce(pendingRead.promise)
    const { pane, open } = await openMaterial({ mark, step })
    fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
    await act(() => {
      open({
        topic: 'progress',
        courseId: 'course-a',
        stepId: 'text-a',
        cursor: { epoch: 'one', sequence: 1 },
      })
      return Promise.resolve()
    })
    await act(() => {
      pendingMark.resolve(ready(result))
      return pendingMark.promise
    })
    await act(() => {
      pendingRead.resolve(ready({ ...view, stepVersion }))
      return pendingRead.promise
    })
    expect(pane.getByRole('button', { name: 'Изучено' })).toHaveProperty('disabled', true)
    expect(pane.getByText('Отметка сохранена')).toBeTruthy()
  },
)

// Failure changes window.ts: a read dispatched after acknowledgement can require an explicit repair.
test('a later unmarked read clears the old receipt and allows an explicit repair', async () => {
  const mark = vi.fn().mockResolvedValue(ready(result))
  const { pane, open, stepRequests } = await openMaterial({ mark })
  fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
  expect(await pane.findByText('Отметка сохранена')).toBeTruthy()
  await act(() => {
    open({
      topic: 'progress',
      courseId: 'course-a',
      stepId: 'text-a',
      cursor: { epoch: 'one', sequence: 1 },
    })
    return Promise.resolve()
  })
  expect(stepRequests).toHaveLength(2)
  expect(mark).toHaveBeenCalledTimes(1)
  expect(pane.queryByText('Отметка сохранена')).toBeNull()
  fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
  expect(await pane.findByText('Отметка сохранена')).toBeTruthy()
  expect(mark).toHaveBeenCalledTimes(2)
})

// Failure changes window.ts: a durable but delayed reply cannot resurrect a mark lost after commit.
test.each(['post-commit absence', 'precommit absence'] as const)(
  'a delayed successful reply respects %s before the reply arrives',
  async (ordering) => {
    const pending = Promise.withResolvers<ReturnType<typeof ready<StudiedResult>>>()
    let durable = view
    const reads: (StepView['studied'] | null)[] = []
    const mark = vi.fn().mockReturnValueOnce(pending.promise).mockResolvedValueOnce(ready(result))
    const step = vi.fn(() => {
      reads.push(durable.studied)
      return Promise.resolve(ready(durable))
    })
    const { pane, open } = await openMaterial({ mark, step })
    fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))

    let sequence = 0
    async function readAfterChange(topic: 'progress' | 'course') {
      await act(() => {
        const change = { courseId: 'course-a', cursor: { epoch: 'one', sequence: ++sequence } }
        if (topic === 'progress') open({ ...change, topic, stepId: 'text-a' })
        else open({ ...change, topic })
        return Promise.resolve()
      })
    }
    if (ordering === 'post-commit absence') {
      durable = confirmedView
      await readAfterChange('progress')
      expect(reads).toEqual([null, result.studied])
    }
    // The later successful reading sees the slot damaged (or still empty before the put).
    durable = view
    await readAfterChange('course')
    expect(reads.at(-1)).toBeNull()
    expect(pane.getByRole('button', { name: 'Сохраняем…' })).toBeTruthy()
    if (ordering === 'precommit absence') durable = confirmedView
    await act(() => {
      pending.resolve(ready(result))
      return pending.promise
    })

    // The transport can deliver a pre-damage reply after any of these reads. Read once after it.
    expect(mark).toHaveBeenCalledTimes(1)
    expect(step).toHaveBeenCalledTimes(ordering === 'post-commit absence' ? 4 : 3)
    if (ordering === 'precommit absence') {
      expect(pane.getByRole('button', { name: 'Изучено' })).toHaveProperty('disabled', true)
      expect(pane.getByText('Отметка сохранена')).toBeTruthy()
    } else {
      expect(pane.queryByText('Отметка сохранена')).toBeNull()
      const repair = pane.getByRole('button', { name: 'Отметить изученным' })
      expect(repair).toHaveProperty('disabled', false)
      fireEvent.click(repair)
      expect(await pane.findByText('Отметка сохранена')).toBeTruthy()
      expect(mark).toHaveBeenCalledTimes(2)
    }
  },
)

// Failure changes window.ts: disposing the window, unlike a tab remount, retires the captured write continuation.
test('disposing the window aborts its pending intent and ignores a late unknown acknowledgement', async () => {
  const pending = Promise.withResolvers<ReturnType<typeof refusal>>()
  const mark = vi.fn<NonNullable<Parameters<typeof mountPlugin>[1]['mark']>>(() => pending.promise)
  const { pane, panel, dispose, stepRequests } = await openMaterial({ mark })
  fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
  const signal = mark.mock.lastCall?.[1]
  expect(signal?.aborted).toBe(false)
  panel.unmount()
  await dispose()
  disposals.splice(disposals.indexOf(dispose), 1)
  expect(signal?.aborted).toBe(true)
  pending.resolve(refusal('gateway/cancelled'))
  await pending.promise
  expect(stepRequests).toHaveLength(1)
})

// Failure changes window.ts: a definite refusal still belongs to the material snapshot at dispatch.
test('a late refusal cannot replace newer accepted material at the same address', async () => {
  const pending = Promise.withResolvers<ReturnType<typeof refusal>>()
  const marker = vi.fn(() => pending.promise)
  const revised = {
    ...view,
    presentationRevision: 2,
    blocks: [{ ...body, markdown: '# Новое оформление' }],
  }
  const step = vi.fn().mockResolvedValueOnce(ready(view)).mockResolvedValueOnce(ready(revised))
  const { pane, open } = await openMaterial({ mark: marker, step })
  fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
  await act(() => {
    open({ topic: 'course', courseId: 'course-a', cursor: { epoch: 'one', sequence: 1 } })
    return Promise.resolve()
  })
  const replace = pane.getByRole('button', { name: 'Показать обновлённый шаг' })
  expect(pane.getByRole('button', { name: 'Следующий шаг' })).toHaveProperty('disabled', true)
  expect(pane.getByRole('button', { name: 'Сохраняем…' })).toBeTruthy()
  await act(() => {
    pending.resolve(refusal('dsh-learn/diagnostic-required'))
    return pending.promise
  })
  expect(pane.getByRole('heading', { name: 'Материал' })).toBeTruthy()
  expect(pane.getByRole('button', { name: 'Показать обновлённый шаг' })).toBe(replace)
})

// Failure changes window.ts: the outdated refusal replaces retained material even after a notice.
test.each(['version', 'presentation'])(
  'a late outdated refusal loads the current content after a %s notice',
  async (notice) => {
    const pending = Promise.withResolvers<ReturnType<typeof refusal>>()
    const mark = vi.fn(() => pending.promise)
    const revised = { ...view, stepVersion: 4, blocks: [{ ...body, markdown: '# Новая версия' }] }
    const announced = notice === 'version' ? revised : { ...view, presentationRevision: 2 }
    const step = vi
      .fn()
      .mockResolvedValueOnce(ready(view))
      .mockResolvedValueOnce(ready(announced))
      .mockResolvedValueOnce(ready(revised))
    const { pane, open, stepRequests } = await openMaterial({ mark, step })
    const action = pane.getByRole('button', { name: 'Отметить изученным' })
    fireEvent.click(action)
    await act(() => {
      open({ topic: 'course', courseId: 'course-a', cursor: { epoch: 'one', sequence: 1 } })
      return Promise.resolve()
    })
    expect(pane.getByRole('heading', { name: 'Материал' })).toBeTruthy()
    expect(pane.getByRole('button', { name: 'Показать обновлённый шаг' })).toBeTruthy()
    expect(pane.getByRole('button', { name: 'Сохраняем…' })).toBe(action)
    expect(pane.getByRole('button', { name: 'Следующий шаг' })).toHaveProperty('disabled', true)
    await act(() => {
      pending.resolve(
        refusal('dsh-learn/step-version-outdated', {
          stepId: 'text-a',
          requestedVersion: 3,
          currentVersion: 4,
        }),
      )
      return pending.promise
    })
    expect(pane.getByRole('heading', { name: 'Новая версия' })).toBeTruthy()
    expect(pane.getByRole('button', { name: 'Следующий шаг' })).toHaveProperty('disabled', false)
    expect(stepRequests).toEqual(Array(3).fill({ courseId: 'course-a', stepId: 'text-a' }))
    expect(mark).toHaveBeenCalledTimes(1)
  },
)

// Failure changes window.ts: a read of the same unmarked edition cannot supersede a refusal.
test.each(['dsh-learn/write-failed', 'dsh-learn/step-version-outdated'])(
  'an intervening same-edition read does not hide %s',
  async (code) => {
    const pending = Promise.withResolvers<ReturnType<typeof refusal>>()
    const mark = vi.fn(() => pending.promise)
    const updated = { ...view, stepVersion: 4, blocks: [{ ...body, markdown: '# Новая версия' }] }
    const step = vi.fn().mockResolvedValue(ready(view)).mockResolvedValueOnce(ready(view))
    step.mockResolvedValueOnce(ready(view)).mockResolvedValueOnce(ready(updated))
    const { pane, open } = await openMaterial({ mark, step })
    const heading = pane.getByRole('heading', { name: 'Материал' })
    fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
    await act(() => {
      open({ topic: 'course', courseId: 'course-a', cursor: { epoch: 'one', sequence: 1 } })
      return Promise.resolve()
    })
    expect(step).toHaveBeenCalledTimes(2)
    await act(() => {
      pending.resolve(refusal(code))
      return pending.promise
    })
    if (code === 'dsh-learn/write-failed') {
      expect(pane.getByRole('heading', { name: 'Не удалось сохранить отметку' })).toBeTruthy()
      expect(pane.getByRole('heading', { name: 'Материал' })).toBe(heading)
      expect(step).toHaveBeenCalledTimes(2)
    } else {
      expect(await pane.findByRole('heading', { name: 'Новая версия' })).toBeTruthy()
      expect(step).toHaveBeenCalledTimes(3)
    }
    expect(mark).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
  },
)

// Failure changes window.ts: the original durable acknowledgement outlives a pre-ack load on return.
test.each(['marker', 'Continue'])(
  'returning by %s while the step loads keeps a received mark without a progress event',
  async (route) => {
    const saving = Promise.withResolvers<ReturnType<typeof ready<StudiedResult>>>()
    const returning = Promise.withResolvers<ReturnType<typeof ready<StepView>>>()
    const mark = vi.fn(() => saving.promise)
    const step = vi
      .fn()
      .mockResolvedValueOnce(ready(view))
      .mockResolvedValueOnce(ready(secondView))
      .mockReturnValueOnce(returning.promise)
    const { pane, stepRequests } = await openMaterial({
      mark,
      step,
      list: (request) =>
        request.hasActivity
          ? noRecentItems
          : ready({
              ...normalPage,
              items: normalPage.items.map((row) => ({ ...row, canContinue: true })),
            }),
      resume: () =>
        Promise.resolve(ready({ kind: 'step', stepId: 'text-a', reason: 'last-place' })),
    })
    fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
    fireEvent.click(pane.getByRole('button', { name: 'Шаг 2 из 6, текст, не пройден' }))
    await pane.findByRole('heading', { name: 'Второй материал' })
    if (route === 'Continue') {
      fireEvent.click(pane.getByRole('button', { name: 'Моё обучение' }))
      fireEvent.click(
        await pane.findByRole('button', { name: 'Продолжить курс Concurrency in Python' }),
      )
    } else fireEvent.click(pane.getByRole('button', { name: 'Шаг 1 из 6, текст, не пройден' }))
    await vi.waitFor(() => {
      expect(stepRequests.map(({ stepId }) => stepId)).toEqual(['text-a', 'text-b', 'text-a'])
    })
    await act(() => {
      saving.resolve(ready(result))
      return saving.promise
    })
    await act(() => {
      returning.resolve(ready(view))
      return returning.promise
    })
    expect(pane.getByRole('heading', { name: 'Материал' })).toBeTruthy()
    expect(pane.getByRole('button', { name: 'Изучено' })).toHaveProperty('disabled', true)
    expect(pane.queryByText('Отметка сохранена')).toBeNull()
    expect(mark).toHaveBeenCalledTimes(1)
    expect(stepRequests).toHaveLength(3)
  },
)

// Failure changes window.ts: scoped recheck confirmation also invalidates stale program totals.
test('ordinary confirmation on return refreshes stale totals without a progress event', async () => {
  const check = Promise.withResolvers<ReturnType<typeof refusal>>()
  const mark = vi.fn().mockResolvedValue(refusal('gateway/internal'))
  const step = vi
    .fn()
    .mockResolvedValueOnce(ready(view))
    .mockReturnValueOnce(check.promise)
    .mockResolvedValueOnce(ready(secondView))
    .mockResolvedValueOnce(ready(confirmedView))
  const { pane, programRequests } = await openMaterial({
    mark,
    step,
    program: vi.fn().mockReturnValueOnce(ready(program)).mockReturnValueOnce(ready(updatedProgram)),
  })
  fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
  await vi.waitFor(() => {
    expect(step).toHaveBeenCalledTimes(2)
  })
  fireEvent.click(pane.getByRole('button', { name: 'Шаг 2 из 6, текст, не пройден' }))
  await pane.findByRole('heading', { name: 'Второй материал' })
  fireEvent.click(pane.getByRole('button', { name: 'Шаг 1 из 6, текст, не пройден' }))
  expect(await pane.findByRole('button', { name: 'Изучено' })).toHaveProperty('disabled', true)
  expect(await pane.findByText('Шаги: 4/6')).toBeTruthy()
  expect(programRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
  await act(() => {
    check.resolve(refusal('gateway/internal'))
    return check.promise
  })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(mark).toHaveBeenCalledTimes(1)
})

// Failure changes window.ts: a generic course event does not prove that its program read saw the mark.
test('ordinary confirmation after a generic course event still refreshes stale totals', async () => {
  const check = Promise.withResolvers<ReturnType<typeof refusal>>()
  const ordinary = Promise.withResolvers<ReturnType<typeof ready<StepView>>>()
  const mark = vi.fn().mockResolvedValue(refusal('gateway/internal'))
  const step = vi
    .fn()
    .mockResolvedValueOnce(ready(view))
    .mockReturnValueOnce(check.promise)
    .mockReturnValueOnce(ordinary.promise)
  const getProgram = vi
    .fn()
    .mockReturnValueOnce(ready(program))
    .mockReturnValueOnce(ready(program))
    .mockReturnValueOnce(ready(updatedProgram))
  const { pane, open } = await openMaterial({ mark, step, program: getProgram })
  fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
  await vi.waitFor(() => {
    expect(step).toHaveBeenCalledTimes(2)
  })
  await act(() => {
    open({ topic: 'course', courseId: 'course-a', cursor: { epoch: 'one', sequence: 1 } })
    return Promise.resolve()
  })
  expect(getProgram).toHaveBeenCalledTimes(2)
  expect(pane.getByText('Шаги: 2/6')).toBeTruthy()
  await act(() => {
    ordinary.resolve(ready(confirmedView))
    return ordinary.promise
  })
  expect(await pane.findByText('Шаги: 4/6')).toBeTruthy()
  await act(() => {
    check.resolve(refusal('gateway/internal'))
    return check.promise
  })
  expect(getProgram).toHaveBeenCalledTimes(3)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(mark).toHaveBeenCalledTimes(1)
})

// Failure changes window.ts: a compatible acknowledgement replaces just its lesson, not the current selection.
test('a late compatible acknowledgement updates only the lesson it marked', async () => {
  const third = { ...second, stepId: 'text-c' }
  const otherLesson = {
    ...lesson,
    lessonId: 'other',
    number: '1.2',
    title: 'Вторая тема',
    steps: [third],
  }
  const before = {
    ...program,
    modules: program.modules.flatMap((module) => [
      { ...module, lessons: [lesson, otherLesson] },
      { ...module, moduleId: 'other-module', number: '2', title: 'Дальше', lessons: [] },
    ]),
  }
  const fresh = Promise.withResolvers<ReturnType<typeof ready<ProgramView>>>()
  const saving = Promise.withResolvers<ReturnType<typeof ready<StudiedResult>>>()
  const mark = vi.fn(() => saving.promise)
  const otherView = {
    ...secondView,
    stepId: 'text-c',
    lesson: { ...otherLesson, moduleId: 'module' },
  }
  const { pane } = await openMaterial({
    mark,
    program: vi.fn().mockReturnValueOnce(ready(before)).mockReturnValueOnce(fresh.promise),
    step: vi.fn().mockResolvedValueOnce(ready(view)).mockResolvedValueOnce(ready(otherView)),
  })
  fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
  fireEvent.click(pane.getByRole('button', { name: 'Оглавление курса' }))
  fireEvent.click(pane.getByRole('button', { name: /^1\.2 Вторая тема/u }))
  const heading = await pane.findByRole('heading', { name: 'Второй материал' })
  await act(() => {
    saving.resolve(ready(result))
    return saving.promise
  })
  expect(pane.getByRole('heading', { name: 'Второй материал' })).toBe(heading)
  expect(pane.getByText('Шаги: 2/6')).toBeTruthy()
  expect(pane.getByRole('button', { name: 'Отметить изученным' })).toHaveProperty('disabled', false)
  fireEvent.click(pane.getByRole('button', { name: 'Оглавление курса' }))
  expect(pane.getByText('Прогресс по курсу: 45%')).toBeTruthy()
  expect(mark).toHaveBeenCalledTimes(1)
})

// Failure changes window.ts: a scoped event also refreshes the already-open About page.
test('progress invalidates the displayed About page only for its own course', async () => {
  const { pane, open, courseRequests } = await openMaterial({})
  fireEvent.click(pane.getByRole('button', { name: 'Моё обучение' }))
  fireEvent.click(await pane.findByRole('button', { name: 'О курсе: Concurrency in Python' }))
  await pane.findByRole('region', { name: 'О курсе' })
  const before = courseRequests.length
  await act(() => {
    open({
      topic: 'progress',
      courseId: 'course-a',
      stepId: 'text-a',
      cursor: { epoch: 'one', sequence: 1 },
    })
    return Promise.resolve()
  })
  expect(courseRequests.slice(before)).toEqual([{ courseId: 'course-a' }])
})

// Failure changes window.ts: a program that confirms removal immediately retires the action.
test('a removed program target has no mark action even while its step read is pending', async () => {
  const removed = {
    ...program,
    changeNumber: 2,
    modules: program.modules.map((module) => ({
      ...module,
      lessons: [{ ...lesson, steps: [second] }],
    })),
  }
  const read = Promise.withResolvers<ReturnType<typeof ready<StepView>>>()
  const mark = vi.fn()
  const { pane, open } = await openMaterial({
    mark,
    step: vi.fn().mockResolvedValueOnce(ready(view)).mockReturnValueOnce(read.promise),
    program: vi.fn().mockReturnValueOnce(ready(program)).mockReturnValueOnce(ready(removed)),
  })
  const heading = pane.getByRole('heading', { name: 'Материал' })
  await act(() => {
    open({
      topic: 'progress',
      courseId: 'course-a',
      stepId: 'text-a',
      cursor: { epoch: 'one', sequence: 1 },
    })
    return Promise.resolve()
  })
  expect(pane.getByRole('heading', { name: 'Материал' })).toBe(heading)
  expect(pane.getByText('Этот урок или шаг больше недоступен.')).toBeTruthy()
  expect(pane.queryByRole('button', { name: 'Отметить изученным' })).toBeNull()
  expect(mark).not.toHaveBeenCalled()
})

// Failure changes window.ts: write failure feedback is scoped to the visit, not durable state.
test('leaving a known failure drops its message on a later open', async () => {
  const mark = vi.fn().mockResolvedValue(refusal('dsh-learn/write-failed'))
  const step = vi
    .fn()
    .mockResolvedValueOnce(ready(view))
    .mockResolvedValueOnce(ready(secondView))
    .mockResolvedValueOnce(ready(view))
  const { pane } = await openMaterial({ mark, step })
  fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
  expect(await pane.findByText('Не удалось сохранить отметку')).toBeTruthy()
  fireEvent.click(pane.getByRole('button', { name: 'Шаг 2 из 6, текст, не пройден' }))
  await pane.findByRole('heading', { name: 'Второй материал' })
  fireEvent.click(pane.getByRole('button', { name: 'Шаг 1 из 6, текст, не пройден' }))
  await pane.findByRole('heading', { name: 'Материал' })
  expect(pane.getByRole('button', { name: 'Отметить изученным' })).toHaveProperty('disabled', false)
  expect(pane.queryByText('Не удалось сохранить отметку')).toBeNull()
  expect(mark).toHaveBeenCalledTimes(1)
})

// Failure changes window.ts: neither lesson of a moved step can be patched into the stale tree.
test('a late mark for a moved step defers its new lesson to the program read', async () => {
  const saving = Promise.withResolvers<ReturnType<typeof ready<StudiedResult>>>()
  const fresh = Promise.withResolvers<ReturnType<typeof ready<ProgramView>>>()
  const otherLesson = {
    ...lesson,
    lessonId: 'other',
    number: '1.2',
    title: 'Вторая тема',
    steps: [second],
  }
  const before = {
    ...program,
    modules: program.modules.map((module) => ({
      ...module,
      lessons: [{ ...lesson, steps: [first] }, otherLesson],
    })),
  }
  const moved = { ...otherLesson, completedSteps: 3, steps: result.lesson.steps }
  const mark = vi.fn(() => saving.promise)
  const { pane, programRequests } = await openMaterial({
    mark,
    program: vi.fn().mockReturnValueOnce(ready(before)).mockReturnValueOnce(fresh.promise),
    step: vi.fn().mockResolvedValueOnce(ready(view)).mockResolvedValueOnce(ready(secondView)),
  })
  fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
  fireEvent.click(pane.getByRole('button', { name: 'Оглавление курса' }))
  fireEvent.click(pane.getByRole('button', { name: /^1\.2 Вторая тема/u }))
  const heading = await pane.findByRole('heading', { name: 'Второй материал' })
  await act(() => {
    saving.resolve(ready({ ...result, lesson: moved }))
    return saving.promise
  })
  expect(pane.getByRole('heading', { name: 'Второй материал' })).toBe(heading)
  expect(pane.getByText('Шаги: 2/6')).toBeTruthy()
  expect(pane.queryByRole('button', { name: 'Шаг 1 из 6, текст, пройден' })).toBeNull()
  expect(programRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
  await act(() => {
    fresh.resolve(
      ready({
        ...before,
        changeNumber: 2,
        modules: before.modules.map((module) => ({
          ...module,
          lessons: [moved],
        })),
      }),
    )
    return fresh.promise
  })
  expect(pane.getByRole('heading', { name: 'Второй материал' })).toBe(heading)
  expect(pane.getByRole('button', { name: 'Шаг 1 из 6, текст, пройден' })).toBeTruthy()
  expect(pane.getByText('Шаги: 3/6')).toBeTruthy()
  expect(mark).toHaveBeenCalledTimes(1)
})

// Failure changes window.ts: even the same lesson ID cannot replace stale membership or marker order.
test.each(['membership', 'order', 'placement'] as const)(
  'a changed lesson %s waits for the full program',
  async (change) => {
    const third = { ...second, stepId: 'text-c', position: 3 }
    const otherLesson = {
      ...lesson,
      lessonId: 'other',
      number: '1.2',
      title: 'Вторая тема',
      steps: [third],
    }
    const before = {
      ...program,
      modules: program.modules.map((module) => ({ ...module, lessons: [lesson, otherLesson] })),
    }
    const lessonAfterEdit = {
      ...result.lesson,
      number: change === 'placement' ? '2.1' : result.lesson.number,
      steps:
        change === 'membership'
          ? [{ ...first, completed: true }, third]
          : change === 'order'
            ? [second, { ...first, completed: true }]
            : result.lesson.steps,
    }
    const fresh = Promise.withResolvers<ReturnType<typeof ready<ProgramView>>>()
    const mark = vi.fn().mockResolvedValue(ready({ ...result, lesson: lessonAfterEdit }))
    const { pane } = await openMaterial({
      mark,
      program: vi.fn().mockReturnValueOnce(ready(before)).mockReturnValueOnce(fresh.promise),
    })
    const heading = pane.getByRole('heading', { name: 'Материал' })
    const marker = pane.getByRole('button', { name: 'Шаг 2 из 6, текст, не пройден' })
    fireEvent.click(pane.getByRole('button', { name: 'Отметить изученным' }))
    expect(await pane.findByRole('button', { name: 'Изучено' })).toHaveProperty('disabled', true)
    expect(pane.getByText('Шаги: 2/6')).toBeTruthy()
    expect(pane.getByRole('button', { name: 'Шаг 2 из 6, текст, не пройден' })).toBe(marker)
    await act(() => {
      fresh.resolve(
        ready({
          ...before,
          changeNumber: 2,
          modules: before.modules.map((module) => ({
            ...module,
            lessons: [
              lessonAfterEdit,
              change === 'membership' ? { ...otherLesson, steps: [second] } : otherLesson,
            ],
          })),
        }),
      )
      return fresh.promise
    })
    expect(pane.getByRole('heading', { name: 'Материал' })).toBe(heading)
    expect(pane.getByText('Шаги: 3/6')).toBeTruthy()
    expect(mark).toHaveBeenCalledTimes(1)
  },
)

// Failure changes reading/api.ts and step-material.tsx: Course-103 needs an update, not retry.
test.each([
  [
    'ru',
    'Отметить изученным',
    'Повторить загрузку',
    'Курс изменён более новой версией DSH Learn. Обновите плагин.',
  ],
  [
    'en',
    'Mark as studied',
    'Retry loading',
    'This course was changed by a newer version of DSH Learn. Update the plugin.',
  ],
] as const)(
  'explains a newer course record in %s for the read and explicit mark',
  async (language, action, retry, copy) => {
    const newer = refusal('dsh-learn/content-unavailable', {
      entity: 'course',
      id: 'course-a',
      reason: 'record-newer',
    })
    const read = await openMaterial({ language, step: () => Promise.resolve(newer) }, copy)
    expect(read.pane.queryByRole('button', { name: retry })).toBeNull()
    read.panel.unmount()
    const mark = vi.fn().mockResolvedValue(newer)
    const { pane, open, stepRequests } = await openMaterial({ language, mark })
    const heading = pane.getByRole('heading', { name: 'Материал' })
    const next = pane.getByRole('button', {
      name: language === 'ru' ? 'Следующий шаг' : 'Next step',
    })
    fireEvent.click(pane.getByRole('button', { name: action }))
    expect(await pane.findByText(copy)).toBeTruthy()
    expect(pane.getByRole('heading', { name: 'Материал' })).toBe(heading)
    expect(next.isConnected).toBe(true)
    expect(pane.queryByRole('button', { name: action })).toBeNull()
    expect(pane.queryByRole('button', { name: retry })).toBeNull()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(stepRequests).toHaveLength(1)
    expect(mark).toHaveBeenCalledTimes(1)
    await act(() => {
      open({ topic: 'course', courseId: 'course-a', cursor: { epoch: 'one', sequence: 1 } })
      return Promise.resolve()
    })
    expect(stepRequests).toHaveLength(2)
    expect(pane.getByText(copy)).toBeTruthy()
    expect(pane.getByRole('heading', { name: 'Материал' })).toBe(heading)
    expect(pane.queryByRole('button', { name: action })).toBeNull()
  },
)

// Failure changes step-read.ts: a refreshed ready step cannot keep a writable action after Course-103.
test('a background record-newer read disallows marking without offering a false retry', async () => {
  const mark = vi.fn()
  const step = vi
    .fn()
    .mockResolvedValueOnce(ready(view))
    .mockResolvedValueOnce(
      refusal('dsh-learn/content-unavailable', {
        entity: 'course',
        id: 'course-a',
        reason: 'record-newer',
      }),
    )
  const { pane, open } = await openMaterial({ mark, step })
  const heading = pane.getByRole('heading', { name: 'Материал' })
  const next = pane.getByRole('button', { name: 'Следующий шаг' })
  await act(() => {
    open({ topic: 'course', courseId: 'course-a', cursor: { epoch: 'one', sequence: 1 } })
    return Promise.resolve()
  })
  expect(
    pane.getByText('Курс изменён более новой версией DSH Learn. Обновите плагин.'),
  ).toBeTruthy()
  expect(pane.getByRole('heading', { name: 'Материал' })).toBe(heading)
  expect(pane.getByRole('button', { name: 'Следующий шаг' })).toBe(next)
  expect(pane.queryByRole('button', { name: 'Отметить изученным' })).toBeNull()
  expect(pane.queryByRole('button', { name: 'Повторить загрузку' })).toBeNull()
  expect(mark).not.toHaveBeenCalled()
})
