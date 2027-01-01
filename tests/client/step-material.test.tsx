import { act, cleanup, fireEvent, render, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type {
  ListReply,
  ProgramReply,
  StepReply,
} from '../../packages/learn/src/client/host-types.ts'
import { apply } from '../../packages/learn/src/client/index.ts'
import type { ProgramView, StepView } from '../../packages/learn/src/host/types.ts'
import { accessibilityViolations } from './axe.ts'
import { mountPlugin, noRecentItems, normalPage, type ProgramRead } from './mounted-panel.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('./native-primitives.ts')
  return loadNativePrimitives(importActual)
})

const course = normalPage.items[0]
if (!course) throw new Error('Missing course fixture')
const programLessonName = /^1\.1 Concurrency lesson(?: |$)/u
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
  vi.useRealTimers()
  vi.restoreAllMocks()
  for (const dispose of disposals.splice(0)) await dispose()
})

/**
 * Open the program with a deferred read for any lesson the test chooses. Tests can deliver
 * a frame independently, then settle the latest material request without relying on timers.
 * @param readProgram - Outline read seam, independent of the deferred material.
 * @param list - Independent list replies when a witness also exercises the return route.
 * @returns The panel with explicit frame and material reply controls.
 */
async function openProgram(
  readProgram: ProgramRead = () => success(program),
  list?: Parameters<typeof mountPlugin>[1]['list'],
) {
  const pending: PromiseWithResolvers<StepReply>[] = []
  const mounted = await mountPlugin(apply, {
    language: 'en',
    program: readProgram,
    ...(list === undefined ? {} : { list }),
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
  async function answer(reply: StepReply, index = pending.length - 1) {
    const read = pending[index]
    if (!read) throw new Error('No step read to answer')
    await act(async () => {
      read.resolve(reply)
      await read.promise
    })
  }
  await notify('opened', 0)
  fireEvent.click(panel.getByRole('button', { name: 'Concurrency in Python' }))
  fireEvent.click(panel.getByRole('button', { name: 'Content' }))
  return { mounted, Copy, container, panel, notify, answer }
}

async function openLesson(readProgram?: ProgramRead) {
  const opened = await openProgram(readProgram)
  fireEvent.click(await opened.panel.findByRole('button', { name: programLessonName }))
  return opened
}

// Failure changes the reading styles or the step area's composition of safe Markdown and attribution.
test('leads with centered material headings and preserves native reading and attribution', async () => {
  const { mounted, container, panel, answer } = await openLesson()
  const markdown = [
    '# Reading material',
    '## A short introduction',
    'A **primary idea** with an *example* and `sleep(1)`.',
    '- First item\n- Second item',
    '1. Read\n2. Compare',
    '> A small observation.',
    '| Term | Definition | Context | Notes |\n| --- | --- | --- | --- |\n| Task | Unit | Python | Example |',
    '```typescript\nconst name = "example"\n```',
    '```\n  A plain line\n```',
    '```examplelang\nA second plain line\n```',
    '[Handbook](https://example.invalid/guide) and [Mail](mailto:learner@example.invalid).',
    'A [local note](./intro.md) and literal <kbd>Enter</kbd>.',
    '![Illustration](https://example.invalid/illustration.png) and ![Diagram][image].',
    '[image]: https://example.invalid/diagram.png',
    '## Check your understanding',
    'Recall what the example demonstrates.',
  ].join('\n\n')
  await answer(
    success({
      ...firstView,
      blocks: [
        { kind: 'text', blockId: 'explanation', markdown, modelSupplement: false, sources: [] },
        {
          kind: 'image',
          blockId: 'diagram',
          file: null,
          altText: 'Later image',
          caption: 'Later caption',
          modelSupplement: false,
          sources: [],
        },
        {
          kind: 'text',
          blockId: 'supplement',
          markdown: 'A separate model explanation.',
          modelSupplement: true,
          sources: [],
        },
      ],
    }),
  )
  const title = panel.getByRole('heading', { name: 'Reading material', level: 1 })
  const subtitle = panel.getByRole('heading', { name: 'A short introduction', level: 2 })
  const section = panel.getByRole('heading', { name: 'Check your understanding', level: 2 })
  expect(getComputedStyle(title).textAlign).toBe('center')
  expect(getComputedStyle(subtitle).textAlign).toBe('center')
  expect(getComputedStyle(section).textAlign).not.toBe('center')
  expect(title.compareDocumentPosition(subtitle)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  expect(subtitle.compareDocumentPosition(section)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  expect(panel.getByText('primary idea').tagName).toBe('STRONG')
  expect(panel.getByText('example', { exact: true }).tagName).toBe('EM')
  expect(panel.getByText('sleep(1)').tagName).toBe('CODE')
  expect(panel.getAllByRole('listitem').map((item) => item.textContent.trim())).toEqual([
    'First item',
    'Second item',
    'Read',
    'Compare',
  ])
  const prose = panel.getByText('A small observation.')
  expect(prose.closest('blockquote')).not.toBeNull()
  expect(Number.parseFloat(getComputedStyle(prose).maxInlineSize)).toBeLessThan(800)
  expect(within(panel.getByRole('table')).getByRole('cell', { name: 'Python' })).toBeDefined()
  expect([...container.querySelectorAll('pre code')].map((code) => code.textContent)).toEqual([
    'const name = "example"',
    '  A plain line',
    'A second plain line',
  ])
  const codeViewport = container.querySelector('pre')
  if (!codeViewport) throw new Error('Missing lesson code viewport')
  expect(getComputedStyle(codeViewport).whiteSpace).toBe('pre')
  expect(getComputedStyle(codeViewport).wordBreak).toBe('normal')
  expect(panel.queryByRole('textbox')).toBeNull()
  expect(panel.queryByRole('button', { name: /Run/ })).toBeNull()
  expect(panel.getAllByRole('button', { name: 'Copy' })).toHaveLength(3)
  const link = panel.getByRole('link', { name: 'Handbook' })
  expect(link.getAttribute('href')).toBe('https://example.invalid/guide')
  expect(link.getAttribute('target')).toBe('_blank')
  expect(link.getAttribute('rel')).toBe('noopener noreferrer')
  link.focus()
  expect(document.activeElement).toBe(link)
  for (const name of ['Mail', 'local note']) {
    expect(container.textContent).toContain(name)
    expect(panel.queryByRole('link', { name })).toBeNull()
  }
  expect(container.textContent).toContain('<kbd>Enter</kbd>')
  expect(container.querySelector('kbd, img')).toBeNull()
  act(() => {
    mounted.switchTo('ru')
  })
  const credit = panel.getByText('Из знаний модели')
  expect(credit.previousElementSibling?.textContent).toContain('A separate model explanation.')
  const theory = panel.getByText('Теория · 0 баллов')
  const next = panel.getByRole('button', { name: 'Следующий шаг' })
  expect(credit.compareDocumentPosition(theory)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  expect(theory.compareDocumentPosition(next)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  const copyButtons = panel.getAllByRole('button', { name: 'Копировать' })
  expect(copyButtons).toHaveLength(3)
  const copy = copyButtons[1]
  if (!copy) throw new Error('Missing copy for the plain fence')
  const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined)
  const browser = window.navigator
  const clipboard = Object.getOwnPropertyDescriptor(browser, 'clipboard')
  Object.defineProperty(browser, 'clipboard', { configurable: true, value: { writeText } })
  try {
    fireEvent.click(copy)
    expect(await panel.findByRole('button', { name: 'Скопировано' })).toBe(copy)
    expect(writeText).toHaveBeenCalledExactlyOnceWith('  A plain line')
  } finally {
    if (clipboard) Object.defineProperty(browser, 'clipboard', clipboard)
    else Reflect.deleteProperty(browser, 'clipboard')
  }
  expect(await accessibilityViolations(container)).toEqual([])
  expect(mounted.stepRequests).toEqual([{ courseId: 'course-a', stepId: 'first' }])
})

// Failure changes material heading styles, not native Markdown heading levels.
test('centers a leading level-two title and its adjacent level-three subtitle', async () => {
  const { panel, answer } = await openLesson()
  await answer(
    success({
      ...firstView,
      blocks: [
        {
          kind: 'text',
          blockId: 'introduction',
          markdown: '## A map of the area\n\n### Reading the scale\n\nFind north first.',
          modelSupplement: false,
          sources: [],
        },
      ],
    }),
  )
  const title = panel.getByRole('heading', { name: 'A map of the area', level: 2 })
  const subtitle = panel.getByRole('heading', { name: 'Reading the scale', level: 3 })
  expect(getComputedStyle(title).textAlign).toBe('center')
  expect(getComputedStyle(subtitle).textAlign).toBe('center')
})

// Failure changes material heading styles: neither a body section nor a separate block opens it.
test('centers a title without a subtitle and leaves later heading pairs in the body flow', async () => {
  const { panel, answer } = await openLesson()
  await answer(
    success({
      ...firstView,
      blocks: [
        {
          kind: 'text',
          blockId: 'explanation',
          markdown: '## Orientation\n\nWalk to the river.\n\n## Landmarks\n\n### The bridge',
          modelSupplement: false,
          sources: [],
        },
        {
          kind: 'text',
          blockId: 'practice',
          markdown: '## Practice\n\n### A second route',
          modelSupplement: false,
          sources: [],
        },
      ],
    }),
  )
  const heading = (name: string, level: number) => panel.getByRole('heading', { name, level })
  expect(getComputedStyle(heading('Orientation', 2)).textAlign).toBe('center')
  expect(getComputedStyle(heading('Landmarks', 2)).textAlign).not.toBe('center')
  expect(getComputedStyle(heading('The bridge', 3)).textAlign).not.toBe('center')
  expect(getComputedStyle(heading('Practice', 2)).textAlign).not.toBe('center')
  expect(getComputedStyle(heading('A second route', 3)).textAlign).not.toBe('center')
})

// Failure changes the material's text measure, not the native code scrollport.
test('bounds compact list prose beside a wider fenced code item', async () => {
  const { panel, answer } = await openLesson()
  const markdown = '- Follow the river.\n- Record the route:\n  ```text\n  waypoint\n  ```'
  await answer(
    success({
      ...firstView,
      blocks: [{ kind: 'text', blockId: 'route', markdown, modelSupplement: false, sources: [] }],
    }),
  )
  const list = panel.getByRole('list')
  const proseItem = within(list).getByText('Follow the river.')
  const codeItem = within(list).getByText('Record the route:')
  const code = within(codeItem).getByText('waypoint')
  expect(proseItem.tagName).toBe('LI')
  expect(Number.parseFloat(getComputedStyle(proseItem).maxInlineSize)).toBeLessThan(800)
  expect(getComputedStyle(list).maxInlineSize).toBe('none')
  expect(getComputedStyle(codeItem).maxInlineSize).toBe('none')
  const viewport = code.closest('pre')
  if (!viewport) throw new Error('Missing native scrollport inside the list item')
  expect(getComputedStyle(viewport).whiteSpace).toBe('pre')
})

// Failure changes the material's text measure; a table must not be squeezed to that measure.
test('bounds loose list paragraphs without capping their table item', async () => {
  const { panel, answer } = await openLesson()
  const markdown = [
    '1. Follow the marked path.',
    '2. Check the distances in this table.',
    '   | Destination | Distance |\n   | --- | --- |\n   | Bridge | 2 km |',
  ].join('\n\n')
  await answer(
    success({
      ...firstView,
      blocks: [{ kind: 'text', blockId: 'stops', markdown, modelSupplement: false, sources: [] }],
    }),
  )
  const list = panel.getByRole('list')
  const prose = within(list).getByText('Check the distances in this table.')
  const item = prose.closest('li')
  if (!item) throw new Error('Missing list item for the distances table')
  const table = within(item).getByRole('table')
  expect(within(table).getByRole('cell', { name: '2 km' })).toBeDefined()
  expect(prose.tagName).toBe('P')
  expect(Number.parseFloat(getComputedStyle(prose).maxInlineSize)).toBeLessThan(800)
  expect(getComputedStyle(list).maxInlineSize).toBe('none')
  expect(getComputedStyle(item).maxInlineSize).toBe('none')
})

// Failure changes the outer material styles; the installed check measures the actual boxes.
test('keeps the centered material region while loading, refusing and recovering', async () => {
  const { container, panel, answer } = await openLesson()
  const region = container.querySelector('.dsh-learn-step-material')
  if (!region) throw new Error('Missing material region')
  const column = () => {
    expect(container.querySelector('.dsh-learn-step-material')).toBe(region)
    const { boxSizing, maxInlineSize, marginInline, padding } = getComputedStyle(region)
    return { boxSizing, maxInlineSize, marginInline, padding }
  }
  const pending = column()
  await answer({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
  expect(panel.getByRole('heading', { name: 'Could not load the step' })).toBeDefined()
  const refused = column()
  await act(() => {
    fireEvent.click(panel.getByRole('button', { name: 'Retry loading' }))
    return Promise.resolve()
  })
  await answer(success(firstView))
  expect(panel.getByText('Foundations.')).toBeDefined()
  const ready = column()
  expect(ready).toMatchObject({ boxSizing: 'border-box', marginInline: 'auto' })
  expect(pending).toEqual(ready)
  expect(refused).toEqual(ready)
})

// Failure changes panel.tsx, the program row or the step area, not the request lifecycle.
test('material loading preserves lesson controls; retry and Back keep the program origin', async () => {
  const { mounted, Copy, panel, answer, container } = await openProgram()
  const origin = await panel.findByRole('button', { name: programLessonName })
  const pane = panel.getByRole('region', { name: 'Courses' })
  pane.scrollTop = 137
  vi.spyOn(pane, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ y: 20 }))
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this === origin) return DOMRect.fromRect({ y: 55 })
    if (this.classList.contains('dsh-learn-program-lesson')) {
      return DOMRect.fromRect({ y: 244 - pane.scrollTop })
    }
    return DOMRect.fromRect()
  })
  origin.focus()
  fireEvent.click(origin, { detail: 0 })
  const lessonEntryScroll = pane.scrollTop
  const peer = within(render(<Copy visible />).container)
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
  const alert = within(panel.getByRole('alert'))
  const heading = alert.getByRole('heading', { name: 'Could not load the step' })
  expect(heading.querySelector('svg[aria-hidden="true"] use')?.getAttribute('href')).toBe(
    '#dsw-icon-warning-outline-medium',
  )
  expect(
    alert.getByText(
      'The material is unavailable. Retry loading or go back to the program. Confirmed course results have not changed.',
    ),
  ).toBeDefined()
  expect(panel.queryByRole('button', { name: 'Next step' })).toBeNull()
  expect(panel.getByText('2 of 3 points earned')).toBeDefined()
  expect(await accessibilityViolations(container)).toEqual([])
  const retry = panel.getByRole('button', { name: 'Retry loading' })
  retry.focus()
  await act(() => {
    fireEvent.click(retry)
    return Promise.resolve()
  })
  expect(document.activeElement).toBe(panel.getByRole('heading', { name: 'Concurrency lesson' }))
  await answer({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
  pane.scrollTop = 245
  fireEvent.scroll(pane)
  fireEvent.click(panel.getByRole('button', { name: 'Back to program' }), { detail: 0 })
  const returnedRow = panel.getByRole('button', { name: programLessonName })
  expect(returnedRow).not.toBe(origin)
  expect({
    lessonEntryScroll,
    programReturnScroll: pane.scrollTop,
    focusedOrigin: document.activeElement === returnedRow,
  }).toEqual({ lessonEntryScroll: 0, programReturnScroll: 189, focusedOrigin: true })
  expect(mounted.stepRequests).toEqual([
    { courseId: 'course-a', stepId: 'first' },
    { courseId: 'course-a', stepId: 'first' },
  ])
  expect(mounted.rawRequests).toEqual([{ after: null }])
})

// Failure changes panel.tsx: paint acknowledges a new destination, not a read or same-lesson Next.
test('paints Program and lesson arrivals, retires accepted reads and paints only cross-lesson Next', async () => {
  const read = Promise.withResolvers<ProgramReply>()
  const third = { ...first, stepId: 'third' }
  const nextLesson = {
    ...lesson,
    lessonId: 'next-lesson',
    title: 'Advanced concurrency',
    number: '1.2',
    steps: [third],
    totalSteps: 1,
  }
  const { panel, container, answer } = await openProgram(() => read.promise)
  const arriving = () => container.querySelector('[data-dsh-learn-arrival]')
  const structure = container.querySelector('.dsh-learn-program-structure')
  expect(structure).not.toBeNull()
  expect(arriving()).toBe(structure)
  await act(async () => {
    read.resolve(
      success({
        ...program,
        modules: program.modules.map((module) => ({ ...module, lessons: [lesson, nextLesson] })),
      }),
    )
    await read.promise
  })
  expect(arriving()).toBeNull()

  fireEvent.click(panel.getByRole('button', { name: programLessonName }))
  const material = container.querySelector('.dsh-learn-step-material')
  if (!material) throw new Error('Missing material region')
  expect(arriving()).toBe(material)
  await answer(success(firstView))
  expect(panel.getByText('Foundations.')).toBeDefined()
  expect(arriving()).toBeNull()

  await act(async () => {
    fireEvent.click(panel.getByRole('button', { name: 'Next step' }))
    await Promise.resolve()
  })
  expect(panel.getByRole('button', { name: /^Step 2 of 2/u, current: 'step' })).toBeDefined()
  expect(arriving()).toBeNull()
  await answer(
    success({
      ...firstView,
      stepId: 'second',
      position: 2,
      next: { kind: 'step', stepId: 'third', skippedModuleTitles: [] },
    }),
  )
  const pane = panel.getByRole('region', { name: 'Courses' })
  let paneWidth = 1440
  Object.defineProperty(pane, 'clientWidth', { get: () => paneWidth })
  Object.defineProperty(material, 'clientWidth', { value: 760 })
  // Deliver only the changed scrollport's notification; capped material has no width change.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      readonly callback: () => void

      constructor(callback: () => void) {
        this.callback = callback
      }
      observe(target: Element) {
        if (target === pane) pane.addEventListener('resize', this.callback)
      }
      disconnect() {
        pane.removeEventListener('resize', this.callback)
      }
    },
  )
  try {
    const next = panel.getByRole('button', { name: 'Next step' })
    next.focus()
    await act(async () => {
      fireEvent.click(next, { detail: 0 })
      await Promise.resolve()
    })
    const heading = panel.getByRole('heading', { name: 'Advanced concurrency' })
    expect(document.activeElement).toBe(heading)
    expect(arriving()).toBe(material)
    expect(panel.queryByText('Foundations.')).toBeNull()

    pane.scrollTop = 137
    fireEvent(pane, new Event('resize'))
    expect(arriving()).toBe(material)
    paneWidth = 1280
    fireEvent(pane, new Event('resize'))
    expect(arriving()).toBeNull()
    expect(document.activeElement).toBe(heading)
    expect(pane.scrollTop).toBe(137)
    await answer(
      success({
        ...firstView,
        stepId: 'third',
        lesson: { ...nextLesson, moduleId: 'module' },
        blocks: [
          {
            kind: 'text',
            blockId: 'intro',
            markdown: 'Concurrent queues.',
            modelSupplement: false,
            sources: [],
          },
        ],
        next: { kind: 'program' },
      }),
    )
    expect(panel.getByText('Concurrent queues.')).toBeDefined()
    expect(container.querySelector('.dsh-learn-step-material')).toBe(material)
    expect(arriving()).toBeNull()
    expect(document.activeElement).toBe(heading)
    expect(pane.scrollTop).toBe(137)
  } finally {
    vi.unstubAllGlobals()
  }
})

// Failure changes panel.tsx: only the current addressed material can settle with paint.
test('paints the current material after a held read and keeps Next immediate when replies compete', async () => {
  const rowsReply = Promise.withResolvers<ListReply>()
  const recentReply = Promise.withResolvers<ListReply>()
  let returning = false
  const { mounted, panel, container, notify, answer } = await openProgram(undefined, (request) => {
    if (returning) return request.hasActivity ? recentReply.promise : rowsReply.promise
    return request.hasActivity ? noRecentItems : success(normalPage)
  })
  const click = (button: HTMLElement) =>
    act(async () => {
      fireEvent.click(button, { detail: 0 })
      await Promise.resolve()
    })
  const painting = () => [...container.querySelectorAll('[data-dsh-learn-arrival]')]
  const skeleton = '[data-dsh-learn-skeleton="material"]'
  const secondReply = success<StepView>({
    ...firstView,
    stepId: 'second',
    position: 2,
    blocks: [
      {
        kind: 'text',
        blockId: 'second',
        markdown: 'Second step material.',
        modelSupplement: false,
        sources: [],
      },
    ],
    next: { kind: 'program' },
  })
  const lessonOpener = await panel.findByRole('button', { name: programLessonName })
  vi.useFakeTimers()
  await click(lessonOpener)
  const material = container.querySelector('.dsh-learn-step-material')
  if (!material) throw new Error('Missing material region')
  expect(material.querySelector(skeleton)).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(180))
  expect(material.querySelectorAll(skeleton)).toHaveLength(1)
  expect(painting()).toEqual([])
  await answer(success(firstView))
  expect(material.querySelector(skeleton)).toBeNull()
  expect(painting()).toEqual([material])
  await notify('preparation', 1)
  expect(mounted.programRequests).toEqual([{ courseId: 'course-a' }, { courseId: 'course-a' }])
  expect(painting()).toEqual([material])

  await click(panel.getByRole('button', { name: 'Next step' }))
  expect(panel.queryByText('Foundations.')).toBeNull()
  expect(panel.queryByRole('button', { name: 'Next step' })).toBeNull()
  await act(() => vi.advanceTimersByTimeAsync(180))
  expect(material.querySelectorAll(skeleton)).toHaveLength(1)

  const firstMarker = panel.getByRole('button', { name: /^Step 1 of 2/u })
  firstMarker.focus()
  await click(firstMarker)
  expect(material.querySelector(skeleton)).toBeNull()
  expect(painting()).toEqual([])
  await answer(success(firstView))
  expect(panel.getByText('Foundations.')).toBeDefined()
  expect(painting()).toEqual([material])
  await answer(secondReply, 1)
  expect(panel.getByText('Foundations.')).toBeDefined()
  expect(panel.queryByText('Second step material.')).toBeNull()
  expect(painting()).toEqual([material])
  expect(document.activeElement).toBe(firstMarker)

  await click(panel.getByRole('button', { name: 'Next step' }))
  expect(mounted.stepRequests.map(({ stepId }) => stepId)).toEqual([
    'first',
    'second',
    'first',
    'second',
  ])
  expect(painting()).toEqual([])
  const back = panel.getByRole('button', { name: 'My Learning' })
  back.focus()
  const beforeBack = mounted.requests.length
  returning = true
  fireEvent.click(back, { detail: 0 })
  const heading = panel.getByRole('heading', { name: 'My Learning' })
  const rows = panel.getByRole('list', { name: 'Learning now' })
  const afterBack = painting()
  expect(afterBack).not.toContain(material)
  expect(document.activeElement).toBe(heading)
  await answer(secondReply)
  expect(painting()).toEqual(afterBack)
  expect(panel.getByRole('list', { name: 'Learning now' })).toBe(rows)
  expect(document.activeElement).toBe(heading)
  expect(container.querySelector('.dsh-learn-step-material')).toBeNull()
  expect(panel.queryByText('Foundations.')).toBeNull()
  expect(panel.queryByText('Second step material.')).toBeNull()
  expect(mounted.requests.slice(beforeBack)).toEqual([{ section: 'in-progress', offset: 0 }])

  const returnedCourse = {
    ...course,
    title: 'Concurrency on return',
    lastActivityAt: '2026-01-02T03:04:05.000Z',
  }
  const returnedPage = { ...normalPage, items: [returnedCourse] }
  await act(() => {
    rowsReply.resolve(success(returnedPage))
    return rowsReply.promise
  })
  expect(within(rows).getByRole('button', { name: 'Concurrency on return' })).toBeDefined()
  expect(panel.queryByRole('list', { name: 'Recent courses' })).toBeNull()
  expect(mounted.requests.slice(beforeBack)).toEqual([
    { section: 'in-progress', offset: 0 },
    { section: 'in-progress', hasActivity: true, sort: '-lastActivityAt', limit: 2 },
  ])
  await act(() => {
    recentReply.resolve(success({ ...returnedPage, limit: 2 }))
    return recentReply.promise
  })
  const recent = panel.getByRole('list', { name: 'Recent courses' })
  expect(within(recent).getByRole('heading', { name: 'Concurrency on return' })).toBeDefined()
  expect(document.activeElement).toBe(heading)
  expect(painting()).toEqual([])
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
  vi.useFakeTimers()
  await act(() => {
    fireEvent.click(next)
    return Promise.resolve()
  })
  expect(panel.queryByText('Loading material…')).toBeNull()
  expect(panel.queryByText('Foundations.')).toBeNull()
  expect(panel.queryByRole('button', { name: 'Next step' })).toBeNull()
  expect(document.activeElement).toBe(panel.getByRole('heading', { name: 'Concurrency lesson' }))
  expect(mounted.stepRequests).toEqual([
    { courseId: 'course-a', stepId: 'first' },
    { courseId: 'course-a', stepId: 'first' },
    { courseId: 'course-a', stepId: 'second' },
  ])
  await answer(success({ ...firstView, stepId: 'second', position: 2, next: { kind: 'program' } }))
  expect(panel.queryByText(/Skipped unprepared modules:/)).toBeNull()
  await act(() => {
    fireEvent.click(panel.getByRole('button', { name: 'Next step' }))
    return Promise.resolve()
  })
  const origin = panel.getByRole('button', { name: programLessonName })
  expect(document.activeElement).toBe(origin)
  expect(mounted.stepRequests).toHaveLength(3)
})

// Failure changes which owner outcome the initiating copy uses for focus and action eligibility.
test.each([
  { agreed: true, focusLeft: false },
  { agreed: false, focusLeft: false },
  { agreed: true, focusLeft: true },
])(
  'Next respects the confirmed route and later focus (agreed: $agreed, left: $focusLeft)',
  async ({ agreed, focusLeft }) => {
    const checked = Promise.withResolvers<ProgramReply>()
    let reading: ReturnType<ProgramRead> = success(program)
    const { mounted, Copy, panel, notify, answer } = await openLesson(() => reading)
    const peer = within(
      render(
        <>
          <button type="button">Chat</button>
          <Copy visible />
        </>,
      ).container,
    )
    const chat = peer.getByRole('button', { name: 'Chat' })
    await answer(success(firstView))
    reading = checked.promise
    await notify('course', 1)
    const next = peer.getByRole('button', { name: 'Next step' })
    next.focus()
    fireEvent.click(next, { detail: 0 })
    expect(document.activeElement).toBe(next)
    await answer(
      success({
        ...firstView,
        stepVersion: 2,
        next: agreed ? { kind: 'program' } : firstView.next,
      }),
    )

    if (focusLeft) chat.focus()
    await act(async () => {
      checked.resolve(
        success({
          ...program,
          changeNumber: 2,
          modules: program.modules.map((module) => ({
            ...module,
            lessons: [{ ...lesson, totalSteps: 1, steps: [first] }],
          })),
        }),
      )
      await checked.promise
    })
    if (agreed) {
      const heading = peer.getByRole('heading', { name: 'Course program' })
      expect(panel.getByRole('heading', { name: 'Course program' })).not.toBe(heading)
      expect(document.activeElement).toBe(focusLeft ? chat : heading)
    } else {
      expect(peer.getByRole('alert').textContent).toBe(
        'That lesson or step is no longer available.',
      )
      expect(peer.getByText('Foundations.')).toBeDefined()
      expect(peer.getByRole('button', { name: 'Next step' })).toBe(next)
      expect(peer.getByRole('button', { name: 'Show updated step' })).toBeDefined()
      expect(document.activeElement).toBe(next)
    }
    expect(mounted.stepRequests).toEqual([
      { courseId: 'course-a', stepId: 'first' },
      { courseId: 'course-a', stepId: 'first' },
    ])
  },
)

// Failure changes the step area's freshness placement and the panel's replacement focus.
test.each([
  { edition: { presentationRevision: 1 }, notice: 'A new presentation of this step is available.' },
  { edition: { stepVersion: 2 }, notice: 'A new version of this step is available.' },
])('offers explicit replacement: $notice', async ({ edition, notice }) => {
  const { mounted, panel, container, notify, answer } = await openLesson()
  await answer(success(firstView))
  const shown = panel.getByText('Foundations.')
  const next = panel.getByRole('button', { name: 'Next step' })
  const liveNotice = container.querySelector('p[aria-live="polite"]')
  next.focus()
  vi.useFakeTimers()
  await notify('course', 1)
  await act(() => vi.advanceTimersByTimeAsync(180))
  expect(panel.queryByText('Loading material…')).toBeNull()
  expect(panel.getByText('Foundations.')).toBe(shown)
  expect(panel.getByRole('button', { name: 'Next step' })).toBe(next)
  expect(document.activeElement).toBe(next)
  const replacement: StepView = {
    ...firstView,
    ...edition,
    blocks: [
      {
        kind: 'text',
        blockId: 'intro',
        markdown: 'Updated material.',
        modelSupplement: false,
        sources: [],
      },
    ],
  }
  await answer(success(replacement))
  const offered = panel.getByText(notice)
  expect(shown.compareDocumentPosition(offered)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  expect(next.compareDocumentPosition(offered)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  expect(offered).toBe(liveNotice)
  expect(panel.getByText('Foundations.')).toBe(shown)
  expect(panel.getByRole('button', { name: 'Next step' })).toBe(next)
  expect(panel.queryByText('Updated material.')).toBeNull()
  expect(document.activeElement).toBe(next)
  expect(mounted.stepRequests).toHaveLength(2)

  const replace = panel.getByRole('button', { name: 'Show updated step', description: notice })
  expect(offered.compareDocumentPosition(replace)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  replace.focus()
  fireEvent.click(replace, { detail: 0 })
  expect(document.activeElement).toBe(panel.getByRole('heading', { name: 'Concurrency lesson' }))
  expect(panel.queryByText('Loading material…')).toBeNull()
  expect(panel.queryByRole('button', { name: 'Next step' })).toBeNull()
  expect(panel.queryByText('Foundations.')).toBeNull()
  expect(mounted.stepRequests.at(-1)).toEqual({ courseId: 'course-a', stepId: 'first' })
  expect(mounted.stepRequests).toHaveLength(3)
  await answer(success(replacement))
  expect(panel.queryByText(notice)).toBeNull()
  expect(panel.queryByRole('button', { name: 'Show updated step' })).toBeNull()
  expect(panel.getByRole('button', { name: 'Next step' })).toBeDefined()
  expect(panel.getByText('Updated material.')).toBeDefined()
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

// Failure changes the step refusal or panel.tsx's fallback for a withdrawn program row.
test('Back from a preparation refusal focuses the program heading if the origin disappears', async () => {
  let published = program
  const { mounted, panel, notify, answer } = await openProgram(() => success(published))
  const origin = await panel.findByRole('button', { name: programLessonName })
  const pane = panel.getByRole('region', { name: 'Courses' })
  pane.scrollTop = 137
  fireEvent.scroll(pane)
  fireEvent.click(origin)
  await answer({ ok: false, error: { code: 'dsh-learn/module-not-prepared' } })
  expect(panel.getByRole('heading', { name: 'Module not prepared' })).toBeDefined()
  expect(panel.getByText('Start preparing lessons in the DSH chat.')).toBeDefined()
  expect(panel.queryByRole('button', { name: 'Retry loading' })).toBeNull()
  expect(panel.queryByRole('button', { name: 'Next step' })).toBeNull()

  published = {
    ...program,
    changeNumber: 2,
    modules: program.modules.map((module) => ({
      ...module,
      readiness: 'not-prepared',
      caption: 'not-prepared',
      score: 0,
      lessons: [],
    })),
  }
  await notify('course', 1)
  await answer({ ok: false, error: { code: 'dsh-learn/module-not-prepared' } })
  expect(panel.getByText('That lesson or step is no longer available.')).toBeDefined()
  pane.scrollTop = 245
  fireEvent.scroll(pane)
  const back = panel.getByRole('button', { name: 'Back to program' })
  back.focus()
  fireEvent.click(back, { detail: 0 })
  expect(panel.queryByRole('button', { name: programLessonName })).toBeNull()
  expect(document.activeElement).toBe(panel.getByRole('heading', { name: 'Course program' }))
  expect(pane.scrollTop).toBe(0)
  expect(mounted.stepRequests).toHaveLength(2)
})

// Failure changes how the panel presents a retained read after removal.
test('shows only the shared removal notice and no replacement or Next on a removed step', async () => {
  const { panel, notify, answer } = await openLesson()
  await answer(success(firstView))
  panel.getByRole('button', { name: 'Next step' }).focus()
  await notify('course', 1)
  await answer({ ok: false, error: { code: 'dsh-learn/entity-not-found' } })
  expect(panel.getByRole('alert').textContent).toBe('That lesson or step is no longer available.')
  expect(panel.getByText('Foundations.')).toBeDefined()
  expect(panel.getByText('Theory · 0 points')).toBeDefined()
  expect(panel.queryByRole('button', { name: 'Show updated step' })).toBeNull()
  expect(panel.queryByRole('button', { name: 'Next step' })).toBeNull()
  expect(document.activeElement).toBe(panel.getByRole('heading', { name: 'Concurrency lesson' }))
})

// Failure changes the panel projection or focus of the retained material, not either read.
test.each(['Next step', 'Show updated step', 'outline'])(
  'program removal hides both material actions before getStep answers, with focus on %s',
  async (focused) => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1440)
    let published = program
    const { mounted, Copy, panel, notify, answer } = await openLesson(() => success(published))
    const peer = within(render(<Copy visible />).container)
    await answer(success(firstView))
    await notify('course', 1)
    await answer(success({ ...firstView, stepVersion: 2 }))
    const shown = panel.getByText('Foundations.')
    const peerShown = peer.getByText('Foundations.')
    const next = panel.getByRole('button', { name: 'Next step' })
    const replace = peer.getByRole('button', { name: 'Show updated step' })
    const outline = peer.getByRole('navigation', { name: 'Course outline' })
    const focusedCopy = focused === 'Next step' ? panel : peer
    next.focus()
    if (focused === 'Show updated step') replace.focus()
    if (focused === 'outline') outline.focus()

    published = { ...program, changeNumber: 2, modules: [] }
    await notify('course', 2)

    expect(mounted.stepRequests.at(-1)).toEqual({ courseId: 'course-a', stepId: 'first' })
    expect(mounted.stepRequests).toHaveLength(3)
    expect(panel.getByText('Foundations.')).toBe(shown)
    expect(peer.getByText('Foundations.')).toBe(peerShown)
    for (const copy of [panel, peer]) {
      expect(copy.getByRole('alert').textContent).toBe(
        'That lesson or step is no longer available.',
      )
      expect(copy.queryByRole('button', { name: 'Next step' })).toBeNull()
      expect(copy.queryByRole('button', { name: 'Show updated step' })).toBeNull()
      expect(copy.queryByText('A new version of this step is available.')).toBeNull()
    }
    const destination =
      focused === 'outline'
        ? outline
        : focusedCopy.getByRole('heading', { name: 'Concurrency lesson' })
    expect(document.activeElement).toBe(destination)

    await answer({ ok: false, error: { code: 'dsh-learn/entity-not-found' } })
    expect(panel.getByText('Foundations.')).toBe(shown)
    expect(document.activeElement).toBe(destination)
  },
)

// Failure changes the separation of outline and step controls in panel.tsx.
test('outline retry keeps the independent step body and controls', async () => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1440)
  let canReadOutline = true
  const { mounted, panel, notify, answer } = await openLesson(() =>
    canReadOutline
      ? success(program)
      : { ok: false, error: { code: 'dsh-learn/storage-unavailable' } },
  )
  await answer(success(firstView))
  const shown = panel.getByText('Foundations.')
  canReadOutline = false
  await notify('course', 1)
  await answer(success(firstView))
  const outline = within(panel.getByRole('navigation', { name: 'Course outline' }))
  expect(outline.getByRole('heading', { name: 'Could not load lessons' })).toBeDefined()
  expect(panel.getByText('Foundations.')).toBe(shown)
  const retry = outline.getByRole('button', { name: 'Retry loading' })
  canReadOutline = true
  await act(() => {
    fireEvent.click(retry)
    return Promise.resolve()
  })
  expect(panel.getByText('Foundations.')).toBe(shown)
  expect(panel.getByRole('button', { name: 'Next step' })).toBeDefined()
  expect(mounted.stepRequests).toHaveLength(2)
})

// Failure changes the panel's presentation of two independent foreground reads.
test('only the missing material waits while a confirmed outline is reread', async () => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.closest('[data-narrow]') ? 300 : 1440
  })
  const checked = Promise.withResolvers<ProgramReply>()
  let reading: ReturnType<ProgramRead> = success(program)
  const { mounted, Copy, container, panel, notify, answer } = await openProgram(() => reading)
  container.setAttribute('data-narrow', '')
  const origin = await panel.findByRole('button', { name: programLessonName })
  vi.useFakeTimers()
  fireEvent.click(origin)
  const outlineToggle = panel.getByRole('button', { name: 'Course outline' })
  fireEvent.click(outlineToggle)
  reading = checked.promise
  await notify('course', 1)

  await act(() => vi.advanceTimersByTimeAsync(180))
  const skeleton = '[data-dsh-learn-skeleton="material"]'
  expect(panel.queryByRole('heading', { name: 'Concurrency lesson' })).toBeNull()
  const peerView = render(<Copy visible />)
  const peer = within(peerView.container)
  expect(peer.getByRole('status').textContent).toBe('Loading material…')
  expect(peerView.container.querySelector(skeleton)).not.toBeNull()
  expect(container.querySelector(skeleton)).toBeNull()
  expect(panel.queryByText('Loading material…')).toBeNull()
  expect(panel.queryByText('Loading lessons…')).toBeNull()
  fireEvent.click(outlineToggle)
  expect(container.querySelector(skeleton)).not.toBeNull()
  expect(peerView.container.querySelector(skeleton)).toBeNull()
  expect(panel.getByRole('status').textContent).toBe('')
  expect(peer.getByRole('status').textContent).toBe('')
  expect(mounted.programRequests).toHaveLength(2)
  expect(mounted.stepRequests).toHaveLength(2)
  await answer(success(firstView))
  expect(panel.queryByRole('status')).toBeNull()
  expect(panel.getByText('Foundations.')).toBeDefined()
  await act(async () => {
    checked.resolve(success(program))
    await checked.promise
  })
  expect(panel.queryByRole('status')).toBeNull()
})

// Failure changes the step area's action eligibility, not the Host's classification of editions.
test('does not offer Next for a non-current edition', async () => {
  const { panel, answer } = await openLesson()
  await answer(success({ ...firstView, isCurrentVersion: false }))
  expect(panel.getByText('Foundations.')).toBeDefined()
  expect(panel.getByText('Theory · 0 points')).toBeDefined()
  expect(panel.queryByRole('button', { name: 'Next step' })).toBeNull()
})
