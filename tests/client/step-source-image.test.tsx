import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { apply } from '../../packages/learn/src/client/index.ts'
import type {
  GetSourceRequest,
  ProgramView,
  SourceChip,
  SourceView,
  StepView,
} from '../../packages/learn/src/host/types.ts'
import { accessibilityViolations } from './axe.ts'
import { mountPlugin, noRecentItems, normalPage } from './mounted-panel.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('./native-primitives.ts')
  return loadNativePrimitives(importActual)
})

const sample = normalPage.items[0]
if (!sample) throw new Error('Missing course fixture')
const course = { ...sample, courseId: '4c4a31e5-5f29-4209-bee3-bb8b2c4cd179' }
const file = (fileId: string, fileName: string, mediaType: string, downloadable = true) => ({
  fileId,
  fileName,
  mediaType,
  downloadable,
  byteSize: 64,
  url: `/dsh-learn/files/${course.courseId}/${fileId}`,
})
const first = {
  stepId: 'first',
  position: 1,
  kind: 'text',
  exerciseType: null,
  completed: false,
} as const
const second = { ...first, stepId: 'second', position: 2 }
const lesson = {
  lessonId: 'lesson',
  title: 'Source lesson',
  number: '1.1',
  completed: false,
  completedSteps: 0,
  totalSteps: 2,
  score: 0,
  maxPoints: 1,
  steps: [first, second],
}
const program: ProgramView = {
  courseId: course.courseId,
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
      maxPoints: 1,
      score: 0,
      weightPercent: 100,
      progressPercent: 0,
      lessons: [lesson],
    },
  ],
  awaitingDiagnostic: false,
  changeNumber: 1,
}
const used: SourceChip = {
  title: 'Field notes',
  available: true,
  olderVersion: true,
  ref: {
    materialId: 'notes',
    materialVersion: 2,
    resultNumber: 3,
    locator: { kind: 'page', label: 'Pages 7–8', start: 7, end: 8 },
    fragmentKind: 'verbatim',
  },
}
const other: SourceChip = {
  title: 'Site article',
  available: true,
  olderVersion: false,
  ref: {
    materialId: 'article',
    materialVersion: 1,
    resultNumber: 1,
    locator: { kind: 'section', label: 'Section 2', start: 2, end: 2 },
    fragmentKind: 'derived',
  },
}
const view: StepView = {
  courseId: course.courseId,
  courseTitle: course.title,
  stepId: 'first',
  kind: 'text',
  lesson: { ...lesson, moduleId: 'module' },
  position: 1,
  stepVersion: 4,
  presentationRevision: 2,
  isCurrentVersion: true,
  completed: false,
  video: null,
  studied: null,
  exercise: null,
  next: { kind: 'step', stepId: 'second', skippedModuleTitles: [] },
  blocks: [
    {
      kind: 'text',
      blockId: 'opening',
      markdown: 'A readable introduction.',
      modelSupplement: false,
      sources: [used],
    },
    {
      kind: 'text',
      blockId: 'ending',
      markdown: 'The next explanation.',
      modelSupplement: true,
      sources: [other],
    },
  ],
}
const unavailable: SourceView = {
  ref: used.ref,
  title: used.title,
  olderVersion: true,
  availability: 'unavailable',
  files: [],
  excerpt: null,
  originalUrl: null,
  readAt: '2026-03-01T10:20:30.000Z',
  noCopyReason: null,
}
const success = <T,>(value: T) => ({ ok: true, value }) as const
const disposals: (() => Promise<void>)[] = []

afterEach(async () => {
  cleanup()
  for (const dispose of disposals.splice(0)) await dispose()
})

type SourceRead = NonNullable<Parameters<typeof mountPlugin>[1]['source']>

/**
 * Start source assertions only once material is visible. Later fixture notices and visibility
 * changes use the same mounted copy so tests can see whether the source state survives.
 * @param source - Optional source lookup for the displayed pin.
 * @param current - Mutable fixture projection sampled on each step read.
 * @param onListRead - Optional observation of an unrelated library refresh.
 * @returns The mounted copy with notice and visibility controls.
 */
async function openLesson(
  source?: SourceRead,
  current: () => StepView = () => view,
  onListRead?: () => void,
) {
  const mounted = await mountPlugin(apply, {
    language: 'en',
    program: () => success(program),
    list: (request) => {
      onListRead?.()
      return request.hasActivity ? noRecentItems : success({ ...normalPage, items: [course] })
    },
    step: (request) => Promise.resolve(success({ ...current(), stepId: request.stepId })),
    ...(source ? { source } : {}),
  })
  disposals.push(mounted.dispose)
  const Copy = mounted.tab.component
  const { container, rerender } = render(<Copy visible />)
  const panel = within(container)
  async function notify(topic: string, sequence: number) {
    await act(() => {
      mounted.open({
        topic,
        cursor: { epoch: 'one', sequence },
        resumed: false,
        courseId: course.courseId,
      })
      return Promise.resolve()
    })
  }
  await notify('opened', 0)
  fireEvent.click(panel.getByRole('button', { name: course.title }))
  fireEvent.click(panel.getByRole('button', { name: 'Content' }))
  fireEvent.click(await panel.findByRole('button', { name: /^1\.1 Source lesson(?: |$)/u }))
  await panel.findByText('A readable introduction.')
  return {
    mounted,
    panel,
    container,
    notify,
    setVisible: (visible: boolean) => {
      rerender(<Copy visible={visible} />)
    },
  }
}

// Failure changes step-material.tsx or use-step-source.ts: the shown sources and exact read intent.
test('reads the exact pinned reference in material order and returns to the invoking chip', async () => {
  const read = vi.fn((request: GetSourceRequest) =>
    Promise.resolve(success({ ...unavailable, ref: request.ref })),
  )
  const { mounted, panel } = await openLesson(read)
  const chips = panel.getAllByRole('button', { name: /Field notes|Site article/ })
  expect(chips.map((chip) => chip.textContent)).toEqual([
    'Field notes · Version 2 · Earlier version',
    'Site article · Version 1',
  ])
  expect(read).not.toHaveBeenCalled()
  const chip = panel.getByRole('button', { name: 'Field notes · Version 2 · Earlier version' })
  chip.focus()
  fireEvent.click(chip)
  const dialog = screen.getByRole('dialog', { name: 'Field notes' })
  expect(await within(dialog).findByText('Source unavailable')).toBeTruthy()
  expect(read).toHaveBeenCalledExactlyOnceWith(
    {
      courseId: '4c4a31e5-5f29-4209-bee3-bb8b2c4cd179',
      stepId: 'first',
      ref: {
        materialId: 'notes',
        materialVersion: 2,
        resultNumber: 3,
        locator: { kind: 'page', label: 'Pages 7–8', start: 7, end: 8 },
        fragmentKind: 'verbatim',
      },
    },
    expect.any(AbortSignal),
  )
  expect(within(dialog).queryByRole('link')).toBeNull()
  const close = within(dialog).getByRole('button', { name: 'Close source' })
  expect(document.activeElement).toBe(close)
  fireEvent.keyDown(close, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(chip)
  expect(mounted.stepRequests).toEqual([
    { courseId: '4c4a31e5-5f29-4209-bee3-bb8b2c4cd179', stepId: 'first' },
  ])
  expect(mounted.rawRequests).toHaveLength(1)
})

// Failure changes step-source.tsx: the partial copy and the exact passage travel together.
test('lists surviving saved files before the pinned passage and offers PDF download only', async () => {
  const { panel } = await openLesson((request) =>
    Promise.resolve(
      success({
        ...unavailable,
        ref: request.ref,
        availability: 'copy',
        files: [
          file('25f6bbcb-06e3-48ca-849a-c6e9a5815450', 'Worksheet.pdf', 'application/pdf'),
          file('212943c9-c535-4d58-bf73-67c4cf65017f', 'Appendix.txt', 'text/plain'),
        ],
        noCopyReason: 'The index file is missing.',
        originalUrl: 'https://course-example.invalid/worksheet',
        excerpt: 'A **literal** <excerpt>.',
      }),
    ),
  )
  fireEvent.click(panel.getByRole('button', { name: /Field notes/ }))
  const dialog = screen.getByRole('dialog', { name: 'Field notes' })
  const detail = within(dialog)
  const saved = await detail.findByRole('list', { name: 'Saved copy' })
  const links = within(saved).getAllByRole('link')
  expect(links.map((link) => link.textContent)).toEqual([
    'Download: Worksheet.pdf',
    'Download: Appendix.txt',
  ])
  const download = detail.getByRole('link', { name: 'Download: Worksheet.pdf' })
  expect(download.getAttribute('href')).toBe(
    '/dsh-learn/files/4c4a31e5-5f29-4209-bee3-bb8b2c4cd179/25f6bbcb-06e3-48ca-849a-c6e9a5815450',
  )
  expect(download.getAttribute('download')).toBe('Worksheet.pdf')
  // Failure changes lesson-styles.ts: the base Light accent is not readable on the dialog card.
  dialog.style.setProperty('--dsw-alias-state-business-primary', '#4176e6')
  dialog.style.setProperty('--dsw-alias-label-primary', '#0f1115')
  const paint = getComputedStyle(download)
  expect(paint.color).toBe('rgb(15, 17, 21)')
  expect(paint.textDecorationLine).toBe('underline')
  expect(detail.getByText('The index file is missing.')).toBeTruthy()
  const place = detail.getByText('Pages 7–8')
  expect(saved.compareDocumentPosition(place)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  expect(detail.getByText('Excerpt')).toBeTruthy()
  expect(detail.getByText('A **literal** <excerpt>.')).toBeTruthy()
  expect(detail.queryByRole('link', { name: 'Open original' })).toBeNull()
  expect(dialog.querySelector('iframe, object, embed')).toBeNull()
  expect(await accessibilityViolations(dialog)).toEqual([])
})

// Failure changes step-source.tsx: the fallback must be explicit and distinguished from a copy.
test.each([
  ['https://course-example.invalid/article', true],
  ['http://course-example.invalid/article', true],
  ['mailto:reading@example.invalid', false],
  ['https://', false],
  [null, false],
])(
  'offers an original separately only when the projected address is eligible: %s',
  async (originalUrl, eligible) => {
    const { panel } = await openLesson((request) =>
      Promise.resolve(
        success({
          ...unavailable,
          ref: request.ref,
          title: other.title,
          olderVersion: false,
          availability: 'original-only',
          originalUrl,
          noCopyReason: eligible ? 'The edition has no saved file.' : null,
          excerpt: 'A downstream description.',
        }),
      ),
    )
    fireEvent.click(panel.getByRole('button', { name: /Site article/ }))
    const dialog = within(screen.getByRole('dialog', { name: 'Site article' }))
    expect(await dialog.findByText('Derived description')).toBeTruthy()
    expect(dialog.getByText('A downstream description.')).toBeTruthy()
    expect(dialog.getByText('Version 1')).toBeTruthy()
    expect(dialog.getByText('Section 2')).toBeTruthy()
    expect(dialog.getByText('2026-03-01T10:20:30.000Z').getAttribute('datetime')).toBe(
      '2026-03-01T10:20:30.000Z',
    )
    if (eligible) {
      const opening = dialog.getByRole('link', { name: 'Open original' })
      expect(opening.getAttribute('href')).toBe(originalUrl)
      expect(opening.getAttribute('target')).toBe('_blank')
      expect(opening.getAttribute('rel')).toBe('noopener noreferrer')
      expect(dialog.getByText('The edition has no saved file.')).toBeTruthy()
      expect(dialog.getByText('The original may have changed since it was read.')).toBeTruthy()
    } else {
      expect(dialog.getByText('Source unavailable')).toBeTruthy()
      expect(dialog.queryByRole('link')).toBeNull()
    }
    expect(dialog.queryByRole('list', { name: 'Saved copy' })).toBeNull()
    expect(panel.getByText('The next explanation.')).toBeTruthy()
  },
)

// Failure changes step-image.tsx or step-material.tsx: the failed image must not rerun the step.
test('retries one authorized image without dropping its alternative, caption, source or neighboring material', async () => {
  const firstFile = file('98ab6369-24f3-4485-aad1-832a70142108', 'Hill.png', 'image/png', false)
  const secondFile = file('c471c41c-a42a-4586-be0d-e7789c70c57f', 'Another.png', 'image/png', false)
  const firstImage = {
    kind: 'image',
    blockId: 'diagram',
    file: firstFile,
    altText: 'A green hill',
    caption: 'Figure one',
    sources: [other],
    modelSupplement: false,
  } as const
  const source = vi.fn<SourceRead>((request) =>
    Promise.resolve(success({ ...unavailable, ref: request.ref })),
  )
  const { mounted, panel, container } = await openLesson(source, () => ({
    ...view,
    blocks: [
      ...view.blocks,
      { ...firstImage, sources: [...firstImage.sources] },
      {
        kind: 'text',
        blockId: 'after-diagram',
        markdown: 'Compare the two hills.',
        modelSupplement: false,
        sources: [],
      },
      {
        ...firstImage,
        blockId: 'neighbor',
        file: secondFile,
        caption: null,
        altText: 'A second hill',
        sources: [],
      },
      {
        ...firstImage,
        blockId: 'missing',
        file: null,
        caption: 'Not transferred',
        altText: 'A river',
        sources: [],
        modelSupplement: true,
      },
      {
        ...firstImage,
        blockId: 'not-approved',
        file: { ...firstFile, url: 'https://course-example.invalid/image.png' },
        caption: 'Not an issued link',
        altText: 'A pond',
        sources: [],
      },
    ],
  }))
  const [before, neighbor] = container.querySelectorAll('img')
  if (!before || !neighbor) throw new Error('Missing structured images')
  expect(container.querySelectorAll('img')).toHaveLength(2)
  expect(before.getAttribute('src')).toBe(
    '/dsh-learn/files/4c4a31e5-5f29-4209-bee3-bb8b2c4cd179/98ab6369-24f3-4485-aad1-832a70142108',
  )
  const figure = before.closest('figure')
  const block = figure?.parentElement
  if (!figure || !block) throw new Error('Missing image block')
  const firstFigure = within(figure)
  const imageBlock = within(block)
  const imageSource = imageBlock.getByRole('button', { name: /Site article/ })
  const following = panel.getByText('Compare the two hills.', { exact: true })
  expect(figure.compareDocumentPosition(imageSource)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  expect(imageSource.compareDocumentPosition(following)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  const caption = firstFigure.getByText('Figure one')
  const alternative = firstFigure.getByText('A green hill')
  const mediaSlot = firstFigure.getByRole('status').parentElement
  // Verify the slot's reservation input here; its effect on layout needs a browser.
  expect(mediaSlot?.style.minBlockSize).toBe('6rem')
  expect(mediaSlot?.contains(caption)).toBe(false)
  expect(alternative.getAttribute('aria-hidden')).toBeNull()
  expect(panel.getAllByText('Loading image…')).toHaveLength(2)
  fireEvent.load(neighbor)
  expect(panel.getByRole('img', { name: 'A second hill' })).toBe(neighbor)
  fireEvent.error(before)
  expect(panel.getByRole('alert').textContent).toBe('Could not load the image')
  expect(firstFigure.getByRole('alert').parentElement).toBe(mediaSlot)
  expect(panel.getByText('A green hill')).toBeTruthy()
  expect(firstFigure.getByText('Figure one')).toBe(caption)
  expect(imageBlock.getByRole('button', { name: /Site article/ })).toBe(imageSource)
  expect(panel.getByText('Compare the two hills.', { exact: true })).toBe(following)
  expect(panel.getByText('Material was not passed on with the course.')).toBeTruthy()
  expect(panel.getByText('Image unavailable')).toBeTruthy()
  expect(panel.getByText('A river')).toBeTruthy()
  expect(panel.getByText('Not transferred')).toBeTruthy()
  expect(panel.getAllByText('From model knowledge')).toHaveLength(2)
  const retry = panel.getByRole('button', { name: 'Retry' })
  retry.focus()
  fireEvent.click(retry)
  const retried = container.querySelector('img[alt="A green hill"]')
  if (!retried) throw new Error('Missing retry image')
  expect(retried).not.toBe(before)
  expect(retried.getAttribute('src')).toBe(before.getAttribute('src'))
  expect(panel.getByText('Loading image…')).toBeTruthy()
  expect(document.activeElement).toBe(figure)
  expect(firstFigure.getByRole('status').parentElement).toBe(mediaSlot)
  expect(imageBlock.getByRole('button', { name: /Site article/ })).toBe(imageSource)
  expect(panel.getByText('Compare the two hills.', { exact: true })).toBe(following)
  expect(container.querySelector('img[alt="A second hill"]')).toBe(neighbor)
  fireEvent.load(retried)
  expect(panel.getByRole('img', { name: 'A green hill' })).toBe(retried)
  expect(firstFigure.getByText('Figure one')).toBe(caption)
  expect(firstFigure.getByText('A green hill')).toBe(alternative)
  expect(alternative.getAttribute('aria-hidden')).toBe('true')
  expect(panel.queryByText('Loading image…')).toBeNull()
  expect(panel.getByText('The next explanation.')).toBeTruthy()
  expect(panel.getByText('Compare the two hills.', { exact: true })).toBe(following)
  expect(panel.getAllByRole('button', { name: /Site article/ })).toHaveLength(2)
  expect(imageBlock.getByRole('button', { name: /Site article/ })).toBe(imageSource)
  expect(source).not.toHaveBeenCalled()
  fireEvent.error(retried)
  fireEvent.click(imageSource)
  expect(await within(screen.getByRole('dialog')).findByText('Source unavailable')).toBeTruthy()
  expect(source).toHaveBeenCalledTimes(1)
  expect(mounted.stepRequests).toHaveLength(1)
  expect(mounted.rawRequests).toHaveLength(1)
  expect(await accessibilityViolations(container)).toEqual([])
})

// Failure changes step-image.tsx: lack of a verifiable link is not a package omission.
test('shows an unavailable image without fetching or dropping its text and source', async () => {
  const source = vi.fn<SourceRead>((request) =>
    Promise.resolve(success({ ...unavailable, ref: request.ref })),
  )
  const { panel, container } = await openLesson(source, () => ({
    ...view,
    blocks: [
      ...view.blocks,
      {
        kind: 'image',
        blockId: 'unavailable-image',
        file: null,
        fileUnavailable: true,
        altText: 'A hill seen from the road',
        caption: 'The northern route',
        sources: [other],
        modelSupplement: false,
      },
    ],
  }))
  const figure = within(panel.getByRole('figure'))
  expect(figure.getByText('Image unavailable')).toBeTruthy()
  expect(figure.queryByText('Material was not passed on with the course.')).toBeNull()
  expect(figure.getByText('A hill seen from the road')).toBeTruthy()
  expect(figure.getByText('The northern route')).toBeTruthy()
  expect(figure.queryByRole('button', { name: 'Retry' })).toBeNull()
  expect(container.querySelector('img')).toBeNull()
  expect(panel.getAllByRole('button', { name: /Site article/ })).toHaveLength(2)
  expect(panel.getByText('The next explanation.')).toBeTruthy()
  expect(source).not.toHaveBeenCalled()
})

/**
 * Capture the real abort signal without settling a read on abort: a test can return a late reply
 * after its dialog has closed, or deliver an earlier reply after a retry is already pending.
 * @returns The source substitute and indexed request/reply controls.
 */
function pendingSources() {
  type Reply = Awaited<ReturnType<SourceRead>>
  const reads: {
    request: GetSourceRequest
    signal: AbortSignal
    pending: PromiseWithResolvers<Reply>
  }[] = []
  const source: SourceRead = (request, signal) => {
    const pending = Promise.withResolvers<Reply>()
    reads.push({ request, signal, pending })
    return pending.promise
  }
  function readAt(index: number) {
    const read = reads[index]
    if (!read) throw new Error('No matching source read')
    return read
  }
  async function answer(index: number, reply: Reply) {
    await act(async () => {
      const { pending } = readAt(index)
      pending.resolve(reply)
      await pending.promise
    })
  }
  return { source, readAt, answer }
}

// Failure changes use-step-source.ts, step-source.tsx or api.ts: local read retry and rejection.
test('discards a closed chip result and retries only the current exact pin after a read fails', async () => {
  const { source, readAt, answer } = pendingSources()
  const { mounted, panel } = await openLesson(source)
  fireEvent.click(panel.getByRole('button', { name: /Field notes/ }))
  fireEvent.click(screen.getByRole('button', { name: 'Close source' }))
  expect(readAt(0).signal.aborted).toBe(true)
  const chip = panel.getByRole('button', { name: /Site article/ })
  chip.focus()
  fireEvent.click(chip)
  const dialog = screen.getByRole('dialog', { name: 'Site article' })
  const detail = within(dialog)
  await answer(0, success({ ...unavailable, excerpt: 'Obsolete result.' }))
  expect(detail.getByRole('status').textContent).toBe('Loading source…')
  expect(screen.queryByText('Obsolete result.')).toBeNull()
  await answer(
    1,
    success({
      ...unavailable,
      ref: { ...other.ref, locator: { ...other.ref.locator, label: 'Other section' } },
      excerpt: 'Wrong locator.',
    }),
  )
  expect(detail.getByRole('alert').textContent).toBe('Could not load the source')
  expect(detail.queryByText('Wrong locator.')).toBeNull()
  const retry = detail.getByRole('button', { name: 'Retry loading' })
  retry.focus()
  fireEvent.click(retry)
  expect(detail.getByRole('status').textContent).toBe('Loading source…')
  const close = detail.getByRole('button', { name: 'Close source' })
  expect(document.activeElement).toBe(close)
  expect(close.tabIndex).toBe(0)
  expect(readAt(2).request).toEqual(readAt(1).request)
  expect(readAt(2).signal).not.toBe(readAt(1).signal)
  await answer(2, { ok: false, error: { code: 'gateway/internal' } })
  expect(detail.getByRole('alert').textContent).toBe('Could not load the source')
  fireEvent.click(detail.getByRole('button', { name: 'Retry loading' }))
  await act(async () => {
    const { pending } = readAt(3)
    pending.reject(new Error('Read interrupted'))
    await pending.promise.catch(() => undefined)
  })
  expect(detail.getByRole('alert').textContent).toBe('Could not load the source')
  fireEvent.click(detail.getByRole('button', { name: 'Retry loading' }))
  await answer(4, success({ ...unavailable, ref: other.ref, excerpt: 'Selected result only.' }))
  expect(detail.getByText('Selected result only.')).toBeTruthy()
  fireEvent.keyDown(close, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(chip)
  expect(mounted.stepRequests).toHaveLength(1)
  expect(mounted.rawRequests).toHaveLength(1)
})

// Failure changes api.ts, step-source.tsx or panel.tsx: the source refusal offers an explicit exit.
test.each([
  ['dsh-learn/course-not-found', 'The course was not found or has already been removed'],
  ['dsh-learn/course-deleting', 'The course is being removed'],
])('offers Return to library for %s without leaving until selected', async (code, message) => {
  const { source, answer } = pendingSources()
  const { mounted, panel } = await openLesson(source)
  const chip = panel.getByRole('button', { name: /Field notes/ })
  chip.focus()
  fireEvent.click(chip)
  const detail = within(screen.getByRole('dialog', { name: 'Field notes' }))
  await answer(0, { ok: false, error: { code, details: { courseId: course.courseId } } })
  expect(detail.getByRole('alert').textContent).toBe(message)
  expect(panel.getByText('A readable introduction.')).toBeTruthy()
  expect(detail.queryByRole('button', { name: 'Retry loading' })).toBeNull()
  const leave = detail.getByRole('button', { name: 'Return to library' })
  leave.focus()
  fireEvent.click(leave)
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(panel.queryByText('A readable introduction.')).toBeNull()
  expect(document.activeElement).toBe(panel.getByRole('heading', { name: 'My Learning' }))
  expect(mounted.stepRequests).toHaveLength(1)
  expect(mounted.rawRequests).toHaveLength(1)
})

// Failure changes api.ts or step-source.tsx: the known diagnosis refusal shows the LIB-56 copy.
test('explains diagnosis without reloading the source or changing the shown step', async () => {
  const { source, answer } = pendingSources()
  const { mounted, panel } = await openLesson(source)
  const chip = panel.getByRole('button', { name: /Field notes/ })
  chip.focus()
  fireEvent.click(chip)
  const detail = within(screen.getByRole('dialog', { name: 'Field notes' }))
  await answer(0, {
    ok: false,
    error: { code: 'dsh-learn/diagnostic-required', details: { courseId: course.courseId } },
  })
  const alert = detail.getByRole('alert')
  expect(alert.textContent).toContain('Waiting for diagnosis')
  expect(alert.textContent).toContain('Continue the diagnosis for the course Concurrency in Python')
  const close = detail.getByRole('button', { name: 'Close source' })
  expect(detail.getAllByRole('button')).toEqual([close])
  fireEvent.keyDown(close, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(chip)
  expect(panel.getByText('A readable introduction.')).toBeTruthy()
  expect(mounted.stepRequests).toHaveLength(1)
  expect(mounted.rawRequests).toHaveLength(1)
})

// Failure changes api.ts, step-source.tsx or window.ts: reread the shown address, not the refused entity.
test.each([
  ['step', { stepVersion: 5, presentationRevision: 0 }],
  ['material', { stepVersion: 4, presentationRevision: 3 }],
] as const)(
  'rereads only the shown step when the source reports a missing %s',
  async (entity, edition) => {
    const { source, answer } = pendingSources()
    let published = view
    const { mounted, panel } = await openLesson(source, () => published)
    const chip = panel.getByRole('button', { name: /Field notes/ })
    chip.focus()
    fireEvent.click(chip)
    const detail = within(screen.getByRole('dialog', { name: 'Field notes' }))
    published = {
      ...view,
      ...edition,
      blocks: [
        {
          kind: 'text',
          blockId: 'updated',
          markdown: 'Updated material.',
          modelSupplement: false,
          sources: [],
        },
      ],
    }
    await answer(0, {
      ok: false,
      error: { code: 'dsh-learn/entity-not-found', details: { entity, id: 'refused-address' } },
    })
    expect(detail.getByRole('alert').textContent).toBe(
      'This source is no longer available for the step',
    )
    expect(mounted.stepRequests).toHaveLength(1)
    expect(detail.queryByRole('button', { name: 'Retry loading' })).toBeNull()
    const reread = detail.getByRole('button', { name: 'Reread this step' })
    reread.focus()
    const calls = mounted.calls.length
    fireEvent.click(reread)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(await panel.findByRole('button', { name: 'Show updated step' })).toBeTruthy()
    expect(panel.getByText('A readable introduction.')).toBeTruthy()
    expect(panel.queryByText('Updated material.')).toBeNull()
    expect(document.activeElement).toBe(chip)
    expect(mounted.stepRequests).toEqual([
      { courseId: '4c4a31e5-5f29-4209-bee3-bb8b2c4cd179', stepId: 'first' },
      { courseId: '4c4a31e5-5f29-4209-bee3-bb8b2c4cd179', stepId: 'first' },
    ])
    expect(mounted.calls.slice(calls)).toEqual(['step'])
    expect(mounted.rawRequests).toHaveLength(1)
  },
)

// Failure changes window.ts: a stale recovery click cannot reopen a removed course.
test('ignores a reread intent overtaken by a course removal', async () => {
  const { source, answer } = pendingSources()
  let onRemovalRead: (() => void) | undefined
  const { mounted, panel } = await openLesson(source, undefined, () => {
    onRemovalRead?.()
  })
  fireEvent.click(panel.getByRole('button', { name: /Field notes/ }))
  const detail = within(screen.getByRole('dialog', { name: 'Field notes' }))
  await answer(0, { ok: false, error: { code: 'dsh-learn/entity-not-found' } })
  const reread = detail.getByRole('button', { name: 'Reread this step' })
  const invoked = Promise.withResolvers<boolean>()
  onRemovalRead = () => {
    onRemovalRead = undefined
    // The window has accepted the removal, but the rendered intent has not detached yet.
    const connected = reread.isConnected
    reread.click()
    invoked.resolve(connected)
  }
  await act(async () => {
    mounted.open({
      topic: 'course-removed',
      cursor: { epoch: 'one', sequence: 1 },
      courseId: course.courseId,
    })
    expect(await invoked.promise).toBe(true)
  })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(panel.queryByText('A readable introduction.')).toBeNull()
  expect(mounted.stepRequests).toHaveLength(1)
  expect(mounted.rawRequests).toHaveLength(1)
})

// Failure changes step-material.tsx or use-step-source.ts: the dialog follows the shown edition, not publication.
test.each(['step', 'presentation', 'version', 'hidden'])(
  'abandons pending detail on a %s switch',
  async (switchKind) => {
    const { source, readAt, answer } = pendingSources()
    let published = view
    const { panel, notify, setVisible } = await openLesson(source, () => published)
    fireEvent.click(panel.getByRole('button', { name: /Field notes/ }))
    expect(readAt(0).signal.aborted).toBe(false)
    if (switchKind === 'step') {
      fireEvent.click(panel.getByRole('button', { name: /Step 2 of 2/ }))
    } else if (switchKind === 'hidden') {
      setVisible(false)
    } else {
      published =
        switchKind === 'version'
          ? { ...view, stepVersion: 5 }
          : { ...view, presentationRevision: 3 }
      await notify('course', 1)
      expect(screen.getByRole('dialog', { name: 'Field notes' })).toBeTruthy()
      expect(readAt(0).signal.aborted).toBe(false)
      fireEvent.click(panel.getByRole('button', { name: 'Show updated step' }))
    }
    expect(readAt(0).signal.aborted).toBe(true)
    await answer(0, success({ ...unavailable, excerpt: 'Retired selection.' }))
    if (switchKind === 'hidden') setVisible(true)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.queryByText('Retired selection.')).toBeNull()
    fireEvent.click(await panel.findByRole('button', { name: /Field notes/ }))
    expect(readAt(1).request.stepId).toBe(switchKind === 'step' ? 'second' : 'first')
    expect(readAt(1).request.ref).toEqual(used.ref)
  },
)

// Failure changes step-source.tsx or step-file-link.ts: unavailable and unissued targets are inert.
test('keeps unavailable chips and non-actionable saved file names without inventing actions', async () => {
  const knownMissing = { ...other, title: 'Archived article', available: false }
  const unknownPlace: SourceChip = {
    ...used,
    ref: {
      ...used.ref,
      locator: { kind: 'unknown', label: 'No known place', start: null, end: null },
    },
  }
  const noDownload = file(
    '25f6bbcb-06e3-48ca-849a-c6e9a5815450',
    'Protected notes',
    'text/plain',
    false,
  )
  const foreign = {
    ...file('212943c9-c535-4d58-bf73-67c4cf65017f', 'Other course file', 'text/plain'),
    url: '/dsh-learn/files/c471c41c-a42a-4586-be0d-e7789c70c57f/212943c9-c535-4d58-bf73-67c4cf65017f',
  }
  const unissued = file('legacy-id', 'Legacy notes', 'text/plain')
  const source = vi.fn<SourceRead>((request) =>
    Promise.resolve(
      success({
        ...unavailable,
        ref: request.ref,
        availability: 'copy',
        files: [noDownload, foreign, unissued],
      }),
    ),
  )
  const { panel } = await openLesson(source, () => ({
    ...view,
    blocks: [
      {
        kind: 'text',
        blockId: 'body',
        markdown: 'A readable introduction.',
        modelSupplement: false,
        sources: [knownMissing, unknownPlace],
      },
    ],
  }))
  expect(panel.getByText('Archived article · Version 1')).toBeTruthy()
  expect(panel.getByText(/Source unavailable/)).toBeTruthy()
  expect(panel.queryByRole('button', { name: /Archived article/ })).toBeNull()
  expect(source).not.toHaveBeenCalled()
  fireEvent.click(panel.getByRole('button', { name: /Field notes/ }))
  const detail = within(screen.getByRole('dialog', { name: 'Field notes' }))
  expect(await detail.findByText('Protected notes')).toBeTruthy()
  expect(detail.getByText('Other course file')).toBeTruthy()
  expect(detail.getByText('Legacy notes')).toBeTruthy()
  expect(detail.queryByText('No known place')).toBeNull()
  expect(detail.queryByRole('link')).toBeNull()
})
