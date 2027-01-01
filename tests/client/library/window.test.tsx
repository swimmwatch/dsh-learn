import { afterEach, expect, test, vi } from 'vitest'

import type {
  CourseReply,
  LibraryRemote,
  ListReply,
  PreferencesRemote,
  ProgramRemote,
  ResumeRemote,
  StepRemote,
} from '../../../packages/learn/src/client/host-types.ts'
import { LibraryWindow } from '../../../packages/learn/src/client/library/window.ts'
import type { CourseListPage, ListCoursesRequest } from '../../../packages/learn/src/host/types.ts'
import { normalPage } from '../mounted-panel.ts'

vi.mock('@deepseek-ai/dsh-client-ui-primitives/client', async (importActual) => {
  const { loadNativePrimitives } = await import('../native-primitives.ts')
  return loadNativePrimitives(importActual)
})

const chosen = normalPage.items[0]
if (!chosen) throw new Error('Missing course fixture')

const empty: CourseListPage = {
  items: [],
  total: 0,
  offset: 0,
  limit: 5,
  hasMore: false,
  unreadable: [],
}

// eslint-disable-next-line jsdoc-length/require-jsdoc -- One selected-course fixture literal; the title is its only input.
function coursePage(title: string): CourseListPage {
  return {
    ...empty,
    total: 1,
    items: [
      {
        courseId: 'selected-course',
        title,
        shortDescription: null,
        icon: null,
        section: 'in-progress',
        metrics: {
          score: 0,
          maxScore: 1,
          preparedMaxScore: 1,
          passThreshold: 1,
          progressPercent: 0,
          passed: false,
          thresholdReachable: true,
        },
        counts: { modules: 1, preparedModules: 1, preparedLessons: 1, preparedSteps: 1 },
        canContinue: true,
        awaitingDiagnostic: false,
        currentLesson: null,
        lastActivityAt: null,
        createdAt: '2026-01-02T03:04:05.000Z',
      },
    ],
  }
}

/**
 * Give each window its own document and controlled list replies so tests can deliver a response
 * after its cancellation, change visibility, or interleave it with watch notices.
 * @param getCourse - Independent About read for tests that control its completion order.
 * @param reading - Optional material, Continue, and profile preference ports.
 * @returns Window controls and captured list attempts, including their cancellation signals.
 */
function fixture(
  getCourse: LibraryRemote['getCourse'] = () =>
    Promise.resolve({ ok: false, error: { code: 'not-used' } }),
  reading?: ResumeRemote & StepRemote & Partial<PreferencesRemote & ProgramRemote>,
) {
  const requests: {
    request: ListCoursesRequest
    signal: AbortSignal
    reply: (value: ListReply) => void
    reject: (error: Error) => void
  }[] = []
  const page = document.implementation.createHTMLDocument()
  let hidden = false
  Object.defineProperty(page, 'hidden', { get: () => hidden })
  const library = new LibraryWindow(
    {
      getCourse,
      getProgram() {
        throw new Error('Unexpected program read')
      },
      ...reading,
      listCourses(request, signal) {
        const pending = Promise.withResolvers<ListReply>()
        requests.push({ request, signal, reply: pending.resolve, reject: pending.reject })
        return pending.promise
      },
    },
    page,
  )
  disposals.push(() => {
    library.dispose()
  })
  return {
    library,
    requests,
    showCopy: () => library.attachCopy({}),
    setPageHidden: (value: boolean) => {
      hidden = value
      page.dispatchEvent(new Event('visibilitychange'))
    },
    opened: (resumed = false) => {
      library.onChange({ kind: 'opened', resumed })
    },
    reply: (index: number, pageResult = empty) => {
      const request = requests[index]
      if (!request) throw new Error('No page requested')
      request.reply({ ok: true, value: pageResult })
    },
  }
}

const disposals: (() => void)[] = []
afterEach(() => {
  disposals.splice(0).forEach((dispose) => {
    dispose()
  })
})

// Failure changes library/window.ts: restore once from preferences through the ordinary Continue.
test('restores by Continue once, then applies remote visibility without changing the route', async () => {
  const calls: string[] = []
  const getPanelPreferences = vi
    .fn<PreferencesRemote['getPanelPreferences']>()
    .mockImplementationOnce(() => {
      calls.push('preferences')
      return Promise.resolve({
        ok: true,
        value: { lastCourseId: 'original', outlineVisible: false },
      })
    })
    .mockResolvedValue({
      ok: true,
      value: { lastCourseId: 'another-window', outlineVisible: true },
    })
  const savePanelPreferences = vi.fn<PreferencesRemote['savePanelPreferences']>()
  const { library, opened, showCopy, setPageHidden } = fixture(undefined, {
    getPanelPreferences,
    savePanelPreferences,
    getResumeTarget: ({ courseId }) => {
      calls.push(`resume:${courseId}`)
      return Promise.resolve({ ok: true, value: { kind: 'program', reason: 'nothing-prepared' } })
    },
    getStep: vi.fn<StepRemote['getStep']>(),
    getProgram: ({ courseId }) => {
      calls.push(`program:${courseId}`)
      return Promise.resolve({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
    },
  })
  opened()
  expect(calls).toEqual([])
  showCopy()
  showCopy()
  await vi.waitFor(() => {
    expect(calls).toEqual(['preferences', 'resume:original', 'program:original'])
    expect(library.getSnapshot().program?.pending).toBe(false)
  })
  expect(library.getSnapshot().outline).toEqual({ beside: false, overlay: false })
  opened(true)
  expect(getPanelPreferences).toHaveBeenCalledTimes(1)
  setPageHidden(true)
  library.onChange({ kind: 'preferences' })
  library.onChange({ kind: 'preferences' })
  expect(getPanelPreferences).toHaveBeenCalledTimes(1)
  setPageHidden(false)
  await vi.waitFor(() => {
    expect(library.getSnapshot().outline).toEqual({ beside: true, overlay: false })
  })
  expect(getPanelPreferences).toHaveBeenCalledTimes(2)
  expect(library.getSnapshot().selection.courseId).toBe('original')
  expect(savePanelPreferences).not.toHaveBeenCalled()
  opened(false)
  await vi.waitFor(() => {
    expect(getPanelPreferences).toHaveBeenCalledTimes(3)
  })
  expect(calls.filter((call) => call.startsWith('resume:'))).toEqual(['resume:original'])
})

// Failure changes library/window.ts: refusal and late bootstrap cannot seize the user's route.
test.for(['default', 'explicit-view'] as const)(
  'uses the %s library view without saving or restoring stale defaults',
  async (mode) => {
    const pending =
      Promise.withResolvers<Awaited<ReturnType<PreferencesRemote['getPanelPreferences']>>>()
    const getPanelPreferences = vi.fn<PreferencesRemote['getPanelPreferences']>(
      () => pending.promise,
    )
    const savePanelPreferences = vi
      .fn<PreferencesRemote['savePanelPreferences']>()
      .mockResolvedValue({
        ok: true,
        value: { lastCourseId: null, outlineVisible: false },
      })
    const getResumeTarget = vi.fn<ResumeRemote['getResumeTarget']>()
    const { library, opened, showCopy, requests } = fixture(undefined, {
      getPanelPreferences,
      savePanelPreferences,
      getResumeTarget,
      getStep: vi.fn<StepRemote['getStep']>(),
    })
    showCopy()
    opened()
    if (mode === 'explicit-view') {
      library.setView('all')
      library.setOutlineOpen('beside', false)
      pending.resolve({ ok: true, value: { lastCourseId: 'stale-course', outlineVisible: true } })
    } else {
      pending.resolve({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
    }
    await vi.waitFor(() => {
      expect(requests).toHaveLength(1)
    })
    expect(library.getSnapshot().selection.view).toBe(
      mode === 'explicit-view' ? 'all' : 'my-learning',
    )
    expect(library.getSnapshot().selection.courseId).toBeNull()
    expect(library.getSnapshot().outline.beside).toBe(mode === 'default')
    expect(getResumeTarget).not.toHaveBeenCalled()
    expect(savePanelPreferences.mock.calls.map(([request]) => request)).toEqual(
      mode === 'explicit-view' ? [{ outlineVisible: false }] : [],
    )
  },
)

// Failure changes library/window.ts: an invalidation can refresh visibility, not inherit bootstrap.
test.for(['preferences', 'baseline'] as const)('retires a held bootstrap on %s', async (notice) => {
  type PreferenceReply = Awaited<ReturnType<PreferencesRemote['getPanelPreferences']>>
  const first = Promise.withResolvers<PreferenceReply>()
  const replacement = Promise.withResolvers<PreferenceReply>()
  const getPanelPreferences = vi
    .fn<PreferencesRemote['getPanelPreferences']>()
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(replacement.promise)
  const savePanelPreferences = vi.fn<PreferencesRemote['savePanelPreferences']>()
  const getResumeTarget = vi.fn<ResumeRemote['getResumeTarget']>()
  const { library, opened, showCopy, requests } = fixture(undefined, {
    getPanelPreferences,
    savePanelPreferences,
    getResumeTarget,
    getStep: vi.fn<StepRemote['getStep']>(),
  })
  opened()
  showCopy()
  if (notice === 'preferences') library.onChange({ kind: 'preferences' })
  else opened(false)
  expect(getPanelPreferences).toHaveBeenCalledTimes(1)
  first.resolve({ ok: true, value: { lastCourseId: 'stale-course', outlineVisible: true } })
  await vi.waitFor(() => {
    expect(getPanelPreferences).toHaveBeenCalledTimes(2)
  })
  expect(getResumeTarget).not.toHaveBeenCalled()
  replacement.resolve({
    ok: true,
    value: { lastCourseId: 'another-window', outlineVisible: false },
  })
  await vi.waitFor(() => {
    expect(library.getSnapshot().outline.beside).toBe(false)
    expect(requests).toHaveLength(1)
  })
  expect(library.getSnapshot().selection).toMatchObject({ courseId: null, view: 'my-learning' })
  expect(library.getSnapshot().step).toBeNull()
  expect(getResumeTarget).not.toHaveBeenCalled()
  expect(getPanelPreferences).toHaveBeenCalledTimes(2)
  expect(savePanelPreferences).not.toHaveBeenCalled()
})

// Failure changes library/window.ts: refreshing the same initial course must not lose restoration.
test.for(['preferences', 'baseline'] as const)(
  'restores a held bootstrap confirmed after %s',
  async (notice) => {
    type PreferenceReply = Awaited<ReturnType<PreferencesRemote['getPanelPreferences']>>
    const first = Promise.withResolvers<PreferenceReply>()
    const replacement = Promise.withResolvers<PreferenceReply>()
    const getPanelPreferences = vi
      .fn<PreferencesRemote['getPanelPreferences']>()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(replacement.promise)
      .mockResolvedValue({
        ok: true,
        value: { lastCourseId: 'another-window', outlineVisible: true },
      })
    const savePanelPreferences = vi.fn<PreferencesRemote['savePanelPreferences']>()
    const getResumeTarget = vi.fn<ResumeRemote['getResumeTarget']>().mockResolvedValue({
      ok: true,
      value: { kind: 'program', reason: 'nothing-prepared' },
    })
    const getProgram = vi.fn<ProgramRemote['getProgram']>().mockResolvedValue({
      ok: false,
      error: { code: 'dsh-learn/storage-unavailable' },
    })
    const { library, opened, showCopy, requests } = fixture(undefined, {
      getPanelPreferences,
      savePanelPreferences,
      getResumeTarget,
      getProgram,
      getStep: vi.fn<StepRemote['getStep']>(),
    })
    opened()
    showCopy()
    if (notice === 'preferences') library.onChange({ kind: 'preferences' })
    else opened(false)
    first.resolve({ ok: true, value: { lastCourseId: 'original', outlineVisible: true } })
    await vi.waitFor(() => {
      expect(getPanelPreferences).toHaveBeenCalledTimes(2)
    })
    expect(requests).toHaveLength(0)
    expect(getResumeTarget).not.toHaveBeenCalled()
    replacement.resolve({ ok: true, value: { lastCourseId: 'original', outlineVisible: false } })
    await vi.waitFor(() => {
      expect(library.getSnapshot().program?.pending).toBe(false)
    })
    expect(getResumeTarget).toHaveBeenCalledExactlyOnceWith(
      { courseId: 'original' },
      expect.any(AbortSignal),
    )
    expect(getProgram).toHaveBeenCalledExactlyOnceWith(
      { courseId: 'original' },
      expect.any(AbortSignal),
    )
    expect(library.getSnapshot().outline).toEqual({ beside: false, overlay: false })
    library.onChange({ kind: 'preferences' })
    await vi.waitFor(() => {
      expect(library.getSnapshot().outline.beside).toBe(true)
    })
    expect(library.getSnapshot().selection.courseId).toBe('original')
    expect(getResumeTarget).toHaveBeenCalledTimes(1)
    expect(savePanelPreferences).not.toHaveBeenCalled()
  },
)

// Failure changes library/window.ts: repeated invalidations cannot substitute another selection.
test('a later superseded choice cannot create an initial selection where there was none', async () => {
  type PreferenceReply = Awaited<ReturnType<PreferencesRemote['getPanelPreferences']>>
  const first = Promise.withResolvers<PreferenceReply>()
  const second = Promise.withResolvers<PreferenceReply>()
  const getPanelPreferences = vi
    .fn<PreferencesRemote['getPanelPreferences']>()
    .mockReturnValueOnce(first.promise)
    .mockReturnValueOnce(second.promise)
    .mockResolvedValue({ ok: true, value: { lastCourseId: 'external', outlineVisible: false } })
  const getResumeTarget = vi.fn<ResumeRemote['getResumeTarget']>()
  const { library, opened, showCopy, requests } = fixture(undefined, {
    getPanelPreferences,
    getResumeTarget,
    getStep: vi.fn<StepRemote['getStep']>(),
  })
  showCopy()
  opened()
  library.onChange({ kind: 'preferences' })
  first.resolve({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
  await vi.waitFor(() => {
    expect(getPanelPreferences).toHaveBeenCalledTimes(2)
  })
  opened(false)
  second.resolve({ ok: true, value: { lastCourseId: 'external', outlineVisible: true } })
  await vi.waitFor(() => {
    expect(library.getSnapshot().outline.beside).toBe(false)
    expect(requests).toHaveLength(1)
  })
  expect(getResumeTarget).not.toHaveBeenCalled()
  expect(library.getSnapshot().selection).toMatchObject({ courseId: null, view: 'my-learning' })
})

// Failure changes library/window.ts: unload retires queued preference dispatch.
test('drops queued outline writes on unloading the window', async () => {
  type PreferenceReply = Awaited<ReturnType<PreferencesRemote['getPanelPreferences']>>
  const first = Promise.withResolvers<PreferenceReply>()
  const write = Promise.withResolvers<PreferenceReply>()
  const getPanelPreferences = vi.fn<PreferencesRemote['getPanelPreferences']>(() => first.promise)
  const savePanelPreferences = vi.fn<PreferencesRemote['savePanelPreferences']>(() => write.promise)
  const { library, opened, showCopy } = fixture(undefined, {
    getPanelPreferences,
    savePanelPreferences,
    getResumeTarget: vi.fn<ResumeRemote['getResumeTarget']>(),
    getStep: vi.fn<StepRemote['getStep']>(),
  })
  opened()
  showCopy()
  library.setOutlineOpen('beside', false)
  await vi.waitFor(() => {
    expect(savePanelPreferences).toHaveBeenCalledTimes(1)
  })
  library.setOutlineOpen('beside', true)
  library.dispose()
  first.resolve({ ok: true, value: { lastCourseId: null, outlineVisible: false } })
  write.reject(new Error('Carrier closed while saving the previous choice'))
  await Promise.resolve()
  expect(library.getSnapshot().outline.beside).toBe(true)
  expect(savePanelPreferences).toHaveBeenCalledTimes(1)
})

// Failure changes library/window.ts: eligibility must still hold when an intent reaches the owner.
test('Continue refuses a current row that is not eligible', async () => {
  const getResumeTarget = vi.fn<ResumeRemote['getResumeTarget']>()
  const { library, opened, reply, showCopy } = fixture(undefined, {
    getResumeTarget,
    getStep: vi.fn<StepRemote['getStep']>(),
  })
  showCopy()
  library.setView('all')
  opened()
  reply(0, normalPage)
  await vi.waitFor(() => {
    expect(library.getSnapshot().rowItems[0]).toBe(chosen)
  })
  const onArrival = vi.fn()
  expect(library.continueCourse(chosen, onArrival)).toBe(false)
  expect(getResumeTarget).not.toHaveBeenCalled()
  expect(onArrival).not.toHaveBeenCalled()
  expect(library.getSnapshot().program).toBeNull()
})

// Failure changes library/window.ts: a callback from a replaced row cannot navigate either surface.
test('a replaced row cannot start Continue from the list or a newer About selection', async () => {
  const getResumeTarget = vi.fn<ResumeRemote['getResumeTarget']>()
  const { library, opened, reply, showCopy } = fixture(undefined, {
    getResumeTarget,
    getStep: vi.fn<StepRemote['getStep']>(),
  })
  showCopy()
  library.setView('all')
  opened()
  const previous = coursePage('Previous title')
  const current = coursePage('Current title')
  const oldRow = previous.items[0]
  const newRow = current.items[0]
  if (!oldRow || !newRow) throw new Error('Missing course fixtures')
  reply(0, previous)
  await vi.waitFor(() => {
    expect(library.getSnapshot().rowItems[0]).toBe(oldRow)
  })
  opened()
  reply(1, current)
  await vi.waitFor(() => {
    expect(library.getSnapshot().rowItems[0]).toBe(newRow)
  })
  const onArrival = vi.fn()
  expect(library.continueCourse(oldRow, onArrival)).toBe(false)
  expect(library.openAbout(newRow)).toBe(true)
  expect(library.continueCourse(oldRow, onArrival)).toBe(false)
  expect(getResumeTarget).not.toHaveBeenCalled()
  expect(onArrival).not.toHaveBeenCalled()
  expect(library.getSnapshot().selection.about?.header.title).toBe('Current title')
})

// Failure changes library/window.ts: saved metadata, a dropped notice and the exact removed selection.
test('the existing window rereads acknowledged edits and keeps a removed selection closed', async () => {
  const { library, opened, reply, showCopy } = fixture()
  showCopy()
  library.setView('all')
  opened()
  reply(0, coursePage('Old title'))
  const expectTitle = (title: string) =>
    vi.waitFor(() => {
      expect(library.getSnapshot().result).toMatchObject({
        kind: 'ready',
        page: { items: [{ title }] },
      })
    })
  await expectTitle('Old title')
  library.onChange({ kind: 'invalidated', courseId: 'selected-course' })
  reply(1, coursePage('Saved title'))
  await expectTitle('Saved title')
  opened(false) // The next edit was durable, but its notice was never delivered to this window.
  reply(2, coursePage('Saved without notice'))
  await expectTitle('Saved without notice')
  library.setCourse('selected-course')
  library.onChange({ kind: 'invalidated', removed: 'selected-course' })
  reply(3)
  opened(false)
  reply(4)
  await vi.waitFor(() => {
    expect(library.getSnapshot()).toMatchObject({
      selection: { courseId: null },
      program: null,
      result: { kind: 'ready', page: { items: [] } },
    })
  })
})

// Failure changes library/api.ts or window.ts: leave a known header in place on read failure.
test.each(['rejection', 'error reply'])(
  'keeps a known header without a row and coalesces an equivalent selection (%s)',
  async (failure) => {
    const read = vi.fn<LibraryRemote['getCourse']>()
    if (failure === 'rejection') read.mockRejectedValue(new Error('Offline'))
    else read.mockResolvedValue({ ok: false, error: { code: 'dsh-learn/content-unavailable' } })
    const { library, requests, showCopy } = fixture(read)
    showCopy()
    const known = {
      courseId: 'known-course',
      title: 'Known course',
      icon: null,
      shortDescription: null,
    }
    library.openCourseAbout(known)
    library.openCourseAbout({ ...known })
    // Let the reply and adapter settle before checking that only the entry remains.
    await new Promise<void>((resolve) => setTimeout(resolve, 0))
    expect(read).toHaveBeenCalledExactlyOnceWith(
      { courseId: 'known-course' },
      expect.any(AbortSignal),
    )
    expect(requests).toStrictEqual([])
    expect(library.getSnapshot()).toMatchObject({
      selection: { about: { header: known, row: null } },
      courseView: null,
    })
    library.returnToLibrary()
    expect(library.getSnapshot()).toMatchObject({ selection: { about: null }, returnedAbout: null })
  },
)

// Failure changes library/window.ts: distinguish an empty section from an empty library.
test.each([
  { libraryPage: empty, libraryEmpty: true },
  { libraryPage: { ...empty, total: 1 }, libraryEmpty: false },
  {
    libraryPage: {
      ...empty,
      unreadable: [{ courseId: 'damaged', title: null, problem: 'damaged' as const }],
    },
    libraryEmpty: false,
  },
])(
  'classifies a searchless empty section via one visible unfiltered read: $libraryEmpty',
  async ({ libraryPage, libraryEmpty }) => {
    const { library, requests, opened, reply, showCopy } = fixture()
    showCopy()
    showCopy()
    library.setView('completed')
    opened()
    reply(0)
    await vi.waitFor(() => {
      expect(requests.map(({ request }) => request)).toEqual([
        { section: 'completed', offset: 0 },
        { limit: 1 },
      ])
    })
    reply(1, libraryPage)
    await vi.waitFor(() => {
      expect(library.getSnapshot()).toMatchObject({
        result: { kind: 'ready', page: { ...empty, unreadable: libraryPage.unreadable } },
        libraryEmpty,
      })
    })
  },
)

// Failure changes library/window.ts: stop hidden reads without losing the requested page.
test.each([false, true])(
  'defers empty-section classification while hidden (invalidated: %s)',
  async (invalidated) => {
    const { library, requests, opened, reply, showCopy, setPageHidden } = fixture()
    showCopy()
    opened()
    setPageHidden(true)
    reply(0)
    await Promise.resolve()
    await Promise.resolve()
    expect(requests).toHaveLength(1)
    if (invalidated) library.onChange({ kind: 'invalidated' })
    setPageHidden(false)
    await vi.waitFor(() => {
      expect(requests[1]?.request).toEqual(
        invalidated ? { section: 'in-progress', offset: 0 } : { limit: 1 },
      )
    })
    requests[1]?.reply({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
    await vi.waitFor(() => {
      expect(library.getSnapshot()).toMatchObject({
        libraryEmpty: false,
        result: { kind: 'failed' },
      })
    })
    library.retry()
    expect(requests[2]?.request).toEqual({ section: 'in-progress', offset: 0 })
  },
)

// Failure changes library/window.ts: visible copy/request joining and selection lifetime.
test('copies share a view, query, selected course, canonical offset and one in-flight request after remount', async () => {
  const { library, requests, opened, reply, showCopy } = fixture()
  const closeFirst = showCopy()
  const closeSecond = showCopy()
  library.setView('completed')
  library.setSearch('algebra')
  library.setOffset(10)
  opened()
  closeFirst()
  closeSecond()
  showCopy()
  expect(requests.map(({ request }) => request)).toEqual([
    { section: 'completed', search: 'algebra', offset: 10 },
  ])
  const completed = {
    ...chosen,
    section: 'completed' as const,
    metrics: { ...chosen.metrics, score: 20, maxScore: 20, passThreshold: 10, passed: true },
  }
  const page = { ...empty, items: [completed], total: 7, offset: 5 }
  reply(0, page)
  await vi.waitFor(() => {
    expect(library.getSnapshot()).toMatchObject({
      selection: { view: 'completed', search: 'algebra', offset: 5 },
      result: { kind: 'ready', page },
    })
  })
  expect(library.openAbout(completed)).toBe(true)
  expect(library.getSnapshot().selection.about?.row).toBe(completed)
  library.setOffset(5)
  library.setView('completed')
  library.setSearch('algebra')
  expect(requests).toHaveLength(1)
  library.setView('all')
  expect(requests[1]?.request).toEqual({ search: 'algebra', offset: 0 })
  library.returnToLibrary()
  library.returnToLibrary()
  expect(library.getSnapshot().returnedAbout).toBe(completed)
  // The pending return focus must also be dropped if the course disappears on the list.
  library.onChange({ kind: 'invalidated', removed: completed.courseId })
  expect(library.getSnapshot().returnedAbout).toBeNull()
})

// Failure changes library/window.ts and the shared title-query rule, not the Remote.
test.each([
  { form: 'Russian case, ё and spaces', first: 'Алгебрё', second: ' алгебре ' },
  { form: 'NFC and NFD', first: 'Café', second: 'cafe\u0301' },
  { form: 'empty and whitespace', first: '', second: ' \t ' },
  { form: 'valid trimmed boundary', first: 'ё'.repeat(200), second: ` ${'Е'.repeat(200)} ` },
])('joins equivalent searches at the existing offset: $form', async ({ first, second }) => {
  const { library, requests, opened, reply, showCopy } = fixture()
  showCopy()
  showCopy()
  library.setView('completed')
  library.setSearch(first)
  library.setOffset(5)
  opened()
  library.setSearch(second)

  expect(requests).toHaveLength(1)
  expect(requests[0]?.request).toEqual({
    section: 'completed',
    offset: 5,
    ...(first === '' ? {} : { search: first }),
  })
  expect(requests[0]?.signal.aborted).toBe(false)
  expect(library.getSnapshot().selection).toMatchObject({ search: second, offset: 5 })
  reply(0, { ...empty, total: 6, offset: 5 })
  await vi.waitFor(() => {
    expect(library.getSnapshot().result.kind).toBe('ready')
  })
  library.setSearch(first)
  expect(requests).toHaveLength(1)
})

test('does not coalesce an overlong decomposed submission with the valid composed query', () => {
  const { library, requests, opened, showCopy } = fixture()
  const valid = 'é'.repeat(101)
  const tooLong = ` ${'e\u0301'.repeat(101)} `
  showCopy()
  library.setView('all')
  library.setSearch(valid)
  opened()
  library.setSearch(tooLong)

  expect(requests.map(({ request }) => request)).toEqual([
    { search: valid, offset: 0 },
    { search: tooLong, offset: 0 },
  ])
  expect(requests[0]?.signal.aborted).toBe(true)
  library.setSearch(valid)
  expect(requests.at(-1)?.request).toEqual({ search: valid, offset: 0 })
  expect(requests[1]?.signal.aborted).toBe(true)
})

// Failure changes library/window.ts: the view gets the effective original spelling, not a fold.
test('exposes the trimmed submitted query only where search is active', () => {
  const { library, requests, opened, showCopy } = fixture()
  showCopy()
  library.setView('completed')
  library.setSearch('  Ё и Cafe\u0301  ')
  opened()
  expect(requests[0]?.request).toEqual({
    section: 'completed',
    search: '  Ё и Cafe\u0301  ',
    offset: 0,
  })
  expect(library.getSnapshot().effectiveQuery).toBe('Ё и Cafe\u0301')
  library.setView('my-learning')
  expect(requests[1]?.request).toEqual({ section: 'in-progress', offset: 0 })
  expect(library.getSnapshot().effectiveQuery).toBe('')
  library.setView('completed')
  expect(library.getSnapshot().effectiveQuery).toBe('Ё и Cafe\u0301')
  library.setSearch(' \t ')
  expect(requests[3]?.request).toEqual({ section: 'completed', search: ' \t ', offset: 0 })
  expect(library.getSnapshot().effectiveQuery).toBe('')
})

test('does not coalesce oversized raw whitespace with an omitted query', () => {
  const { library, requests, opened, showCopy } = fixture()
  const tooLarge = ' '.repeat(4 * 1024 * 1024)
  showCopy()
  library.setView('all')
  opened()
  library.setSearch(tooLarge)
  library.setSearch('')

  expect(requests).toHaveLength(3)
  expect(requests[1]?.request.search?.length).toBe(4 * 1024 * 1024)
  expect(requests[2]?.request).toEqual({ offset: 0 })
})

// Failure changes library/window.ts: stale read rejection, hidden dirty coalescing.
test('one visible copy reads; hiding everything retains the subscription and collapses stale reads on show', async () => {
  const { library, requests, opened, reply, setPageHidden, showCopy } = fixture()
  const firstCopy = {}
  const closeFirst = library.attachCopy(firstCopy)
  const closeSecond = showCopy()
  library.setCopyMaterialVisible(firstCopy, true)
  expect(library.getSnapshot().materialLoadingCopy).toBe(firstCopy)
  library.setView('in-progress')
  opened()
  const initial = { ...empty, items: [chosen], total: 7 }
  reply(0, initial)
  await vi.waitFor(() => {
    expect(library.getSnapshot().result.kind).toBe('ready')
  })
  closeFirst()
  // A stale layout report cannot make an already detached copy visible again.
  library.setCopyMaterialVisible(firstCopy, true)
  expect(library.getSnapshot().materialLoadingCopy).toBeUndefined()
  library.onChange({ kind: 'invalidated' })
  expect(requests).toHaveLength(2)
  setPageHidden(true)
  library.openAbout(chosen)
  library.onChange({ kind: 'invalidated', removed: 'other' })
  expect(library.getSnapshot().selection.about?.row).toBe(chosen)
  library.onChange({ kind: 'invalidated', removed: chosen.courseId })
  expect(library.getSnapshot().selection.about).toBeNull()
  reply(1, { ...empty, total: 8 })
  closeSecond()
  await Promise.resolve()
  expect(library.getSnapshot().result).toEqual({ kind: 'ready', page: initial })
  showCopy()
  expect(requests).toHaveLength(2)
  setPageHidden(false)
  await vi.waitFor(() => {
    expect(requests).toHaveLength(3)
  })
  library.onChange({ kind: 'invalidated' })
  reply(2, { ...empty, total: 9 })
  await vi.waitFor(() => {
    expect(requests).toHaveLength(4)
  })
  reply(3, { ...empty, total: 10 })
  await vi.waitFor(() => {
    expect(library.getSnapshot().result).toEqual({ kind: 'ready', page: { ...empty, total: 10 } })
  })
})

// Failure changes library/window.ts: physical readiness gate and in-memory state isolation.
test('windows keep independent selection and only a non-resumed opening refreshes an unchanged view', async () => {
  const left = fixture()
  const right = fixture()
  left.showCopy()
  right.showCopy()
  left.library.setView('all')
  right.library.setView('in-progress')
  left.opened()
  right.opened()
  left.reply(0)
  right.reply(0, { ...empty, total: 1 })
  await vi.waitFor(() => {
    expect(left.library.getSnapshot().result.kind).toBe('ready')
  })
  expect(left.requests[0]?.request).toEqual({ offset: 0 })
  expect(right.requests[0]?.request).toEqual({ section: 'in-progress', offset: 0 })
  left.library.onChange({ kind: 'waiting' })
  left.opened(true)
  expect(left.requests).toHaveLength(1)
  left.opened(false)
  expect(left.requests).toHaveLength(2)
  expect(right.requests).toHaveLength(1)
})

// Failure changes library/window.ts: opening only invalidates About when the stream is fresh.
test('a known header without a row follows accepted replay and refreshes on a fresh opening', async () => {
  const read = vi.fn<LibraryRemote['getCourse']>().mockResolvedValue({
    ok: false,
    error: { code: 'dsh-learn/storage-unavailable' },
  })
  const { library, opened, showCopy } = fixture(read)
  showCopy()
  opened()
  library.openCourseAbout({
    courseId: 'without-row',
    title: 'Known course',
    icon: null,
    shortDescription: null,
  })
  await vi.waitFor(() => {
    expect(library.getSnapshot().aboutError).toBe('retryable')
  })
  expect(library.getSnapshot().selection.about?.row).toBeNull()
  library.onChange({ kind: 'waiting' })
  opened(true)
  expect(read).toHaveBeenCalledTimes(1)
  library.onChange({ kind: 'invalidated', courseId: 'without-row' })
  await vi.waitFor(() => {
    expect(library.getSnapshot().aboutPending).toBe(false)
  })
  library.onChange({ kind: 'waiting' })
  opened()
  expect(read.mock.calls.map(([request]) => request)).toEqual([
    { courseId: 'without-row' },
    { courseId: 'without-row' },
    { courseId: 'without-row' },
  ])
})

// Failure changes library/window.ts: resumed readiness must finish an interrupted About read.
test.each(['reply-first', 'waiting-first', 'reopened-before-reply'] as const)(
  'correlates an About internal reply with the stream interruption (%s)',
  async (order) => {
    const first = Promise.withResolvers<CourseReply>()
    const second = Promise.withResolvers<CourseReply>()
    const read = vi.fn<LibraryRemote['getCourse']>()
    read.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const { library, opened, showCopy } = fixture(read)
    showCopy()
    opened()
    library.openCourseAbout(chosen)
    const fail = () => {
      first.resolve({ ok: false, error: { code: 'gateway/internal' } })
    }
    if (order === 'reply-first') {
      fail()
      await vi.waitFor(() => {
        expect(library.getSnapshot().aboutError).toBe('unavailable')
      })
    }
    library.onChange({ kind: 'waiting' })
    if (order === 'waiting-first') fail()
    if (order !== 'reopened-before-reply') {
      await vi.waitFor(() => {
        expect(library.getSnapshot().aboutError).toBe('retryable')
      })
    }
    expect(read).toHaveBeenCalledTimes(1)
    opened(true)
    if (order === 'reopened-before-reply') fail()
    await vi.waitFor(() => {
      expect(read.mock.calls.map(([request]) => request)).toEqual([
        { courseId: 'course-a' },
        { courseId: 'course-a' },
      ])
    })
    second.resolve({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
    await vi.waitFor(() => {
      expect(library.getSnapshot()).toMatchObject({ aboutError: 'retryable', aboutPending: false })
    })
    library.onChange({ kind: 'waiting' })
    opened(true)
    expect(read).toHaveBeenCalledTimes(2)
  },
)

// Failure changes library/window.ts: resumed readiness must finish an interrupted visible read.
test.each([
  { stage: 'list', resultFirst: false, terminal: true, hidden: true },
  { stage: 'list', resultFirst: true, terminal: false, hidden: false },
  { stage: 'probe', resultFirst: false, terminal: false, hidden: false },
  { stage: 'probe', resultFirst: true, terminal: true, hidden: false },
])(
  'resumes an interrupted $stage once (result first: $resultFirst, terminal: $terminal, hidden: $hidden)',
  async ({ stage, resultFirst, terminal, hidden }) => {
    const { library, requests, opened, reply, showCopy, setPageHidden } = fixture()
    showCopy()
    library.setView('completed')
    opened()
    if (stage === 'probe') {
      reply(0)
      await vi.waitFor(() => {
        expect(requests[1]?.request).toEqual({ limit: 1 })
      })
    }
    const count = requests.length
    const failRead = () => {
      requests[count - 1]?.reply({ ok: false, error: { code: 'gateway/internal' } })
    }
    if (resultFirst) {
      failRead()
      await vi.waitFor(() => {
        expect(library.getSnapshot().result).toEqual({ kind: 'failed', reason: 'unavailable' })
      })
    }
    library.onChange({ kind: 'waiting' })
    if (terminal) {
      library.onChange({ kind: 'failed' })
      expect(library.getSnapshot().result.kind).toBe('watch-failed')
    }
    if (!resultFirst) {
      failRead()
      await Promise.resolve()
      await Promise.resolve()
    }
    setPageHidden(hidden)
    expect(requests).toHaveLength(count)
    opened(true)
    if (hidden) expect(requests).toHaveLength(count)
    setPageHidden(false)
    expect(requests.slice(count).map(({ request }) => request)).toEqual([
      { section: 'completed', offset: 0 },
    ])
    const page = { ...empty, total: 3 }
    reply(count, page)
    await vi.waitFor(() => {
      expect(library.getSnapshot().result).toEqual({ kind: 'ready', page })
    })
    library.onChange({ kind: 'waiting' })
    opened(true)
    expect(requests).toHaveLength(count + 1)
  },
)

test.each([
  { resultFirst: false, code: 'dsh-learn/storage-unavailable', reason: 'storage-unavailable' },
  { resultFirst: true, code: 'dsh-learn/storage-unavailable', reason: 'storage-unavailable' },
  { resultFirst: true, code: 'dsh-learn/invalid-input', reason: 'unavailable' },
])(
  'a known failure is repeated only on intent ($code, result first: $resultFirst)',
  async ({ resultFirst, code, reason }) => {
    const { library, requests, opened, showCopy } = fixture()
    showCopy()
    library.setView('completed')
    opened()
    if (!resultFirst) library.onChange({ kind: 'waiting' })
    requests[0]?.reply({ ok: false, error: { code } })
    await vi.waitFor(() => {
      expect(library.getSnapshot().result).toEqual({ kind: 'failed', reason })
    })
    if (resultFirst) library.onChange({ kind: 'waiting' })
    opened(true)
    expect(requests).toHaveLength(1)
    expect(library.getSnapshot().result).toEqual({ kind: 'failed', reason })
    library.retry()
    expect(requests[1]?.request).toEqual({ section: 'completed', offset: 0 })
  },
)

test('a view intent during watch failure waits for acceptance and reads only the new view', async () => {
  const { library, requests, opened, reply, showCopy } = fixture()
  showCopy()
  library.setView('all')
  opened()
  const page = { ...empty, total: 3 }
  reply(0, page)
  await vi.waitFor(() => {
    expect(library.getSnapshot().result).toEqual({ kind: 'ready', page })
  })
  library.onChange({ kind: 'failed' })
  library.setView('completed')
  expect(library.getSnapshot().result.kind).toBe('watch-failed')
  expect(requests).toHaveLength(1)
  opened(true)
  expect(library.getSnapshot().result.kind).toBe('loading')
  expect(requests[1]?.request).toEqual({ section: 'completed', offset: 0 })
})

// Failure changes library/window.ts or api.ts: cancellation, error categories, retry identity.
test('a replaced empty section response cannot launch an unfiltered probe', async () => {
  const { library, requests, opened, reply, showCopy } = fixture()
  showCopy()
  opened()
  library.setView('all')
  reply(0)
  reply(1, { ...empty, total: 3 })
  await vi.waitFor(() => {
    expect(library.getSnapshot()).toMatchObject({
      selection: { view: 'all' },
      result: { kind: 'ready', page: { total: 3 } },
    })
  })
  expect(requests.map(({ request }) => request)).toEqual([
    { section: 'in-progress', offset: 0 },
    { offset: 0 },
  ])
})

// Failure changes library/window.ts: probe rejection must obey the classification revision.
test.each([
  { invalidated: false, kind: 'fatal', count: 2 },
  { invalidated: true, kind: 'loading', count: 3 },
])(
  'a rejected empty-section probe only fails its current read (invalidated: $invalidated)',
  async ({ invalidated, kind, count }) => {
    const { library, requests, opened, reply, showCopy } = fixture()
    showCopy()
    opened()
    reply(0)
    await vi.waitFor(() => {
      expect(requests[1]?.request).toEqual({ limit: 1 })
    })
    if (invalidated) library.onChange({ kind: 'invalidated' })
    requests[1]?.reject(new Error('Probe invocation rejected'))
    await vi.waitFor(() => {
      expect(library.getSnapshot().result.kind).toBe(kind)
      expect(requests).toHaveLength(count)
    })
  },
)

// Failure changes library/window.ts or api.ts: cancellation, error categories, retry identity.
test('a late reply cannot overwrite the latest page and a retry preserves its selection', async () => {
  const { library, requests, opened, reply, showCopy } = fixture()
  showCopy()
  opened()
  library.setView('in-progress')
  library.setSearch('new')
  library.setOffset(5)
  expect(requests[0]?.signal.aborted).toBe(true)
  const latest = requests.at(-1)
  if (!latest) throw new Error('No recent page requested')
  latest.reply({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
  await vi.waitFor(() => {
    expect(library.getSnapshot().result).toEqual({ kind: 'failed', reason: 'storage-unavailable' })
  })
  reply(0, { ...empty, total: 999 })
  library.retry()
  expect(latest.request).toEqual({ section: 'in-progress', search: 'new', offset: 5 })
  expect(requests.at(-1)?.request).toEqual(latest.request)
  requests.at(-1)?.reply({ ok: false, error: { code: 'gateway/internal' } })
  await vi.waitFor(() => {
    expect(library.getSnapshot().result).toEqual({ kind: 'failed', reason: 'unavailable' })
  })
  library.onChange({ kind: 'failed' })
  expect(library.getSnapshot().result.kind).toBe('watch-failed')
  library.retry()
  expect(requests).toHaveLength(4)
})

// Failure changes library/window.ts: paging back to page 1 is not an initial read.
test('returning to page one preserves page intent on failure and retry', async () => {
  const { library, requests, opened, reply, showCopy } = fixture()
  showCopy()
  library.setView('completed')
  library.setSearch('algebra')
  opened()
  library.setOffset(5)
  reply(1, { ...empty, total: 6, offset: 5 })
  await vi.waitFor(() => {
    expect(library.getSnapshot().result.kind).toBe('ready')
  })

  library.setOffset(0)
  expect(library.getSnapshot()).toMatchObject({
    result: { kind: 'loading' },
    readIntent: { kind: 'page', page: 1 },
  })
  requests[2]?.reply({ ok: false, error: { code: 'dsh-learn/storage-unavailable' } })
  await vi.waitFor(() => {
    expect(library.getSnapshot()).toMatchObject({
      result: { kind: 'failed' },
      readIntent: { kind: 'page', page: 1 },
    })
  })
  library.retry()
  expect(library.getSnapshot()).toMatchObject({
    result: { kind: 'loading' },
    readIntent: { kind: 'page', page: 1 },
  })
  expect(requests.slice(2).map(({ request }) => request)).toEqual([
    { section: 'completed', search: 'algebra', offset: 0 },
    { section: 'completed', search: 'algebra', offset: 0 },
  ])

  library.setView('all')
  expect(library.getSnapshot().readIntent).toEqual({ kind: 'initial' })
  library.setOffset(5)
  expect(library.getSnapshot().readIntent).toEqual({ kind: 'page', page: 2 })
  library.setSearch('geometry')
  expect(library.getSnapshot().readIntent).toEqual({ kind: 'initial' })
})

// Failure changes library/window.ts: only the current read can publish a fatal outcome.
test('a stale list rejection allows a new read whose current rejection remains fatal', async () => {
  const { library, requests, opened, reply, showCopy } = fixture()
  showCopy()
  library.setView('all')
  library.setOffset(5)
  opened()
  library.onChange({ kind: 'invalidated' })
  requests[0]?.reject(new Error('Superseded list invocation rejected'))
  await new Promise<void>((resolve) => setTimeout(resolve, 0))
  expect(requests.map(({ request }) => request)).toEqual([{ offset: 5 }, { offset: 5 }])
  expect(library.getSnapshot().result).toEqual({ kind: 'loading' })
  const page = { ...empty, offset: 5, total: 8 }
  reply(1, page)
  await vi.waitFor(() => {
    expect(library.getSnapshot().result).toEqual({ kind: 'ready', page })
  })
  library.onChange({ kind: 'invalidated' })
  requests[2]?.reject(new Error('Current list invocation rejected'))
  await vi.waitFor(() => {
    expect(library.getSnapshot().result).toEqual({ kind: 'fatal' })
  })
  expect(library.getSnapshot()).toMatchObject({
    selection: { view: 'all', offset: 5 },
    readIntent: { kind: 'page', page: 2 },
  })
  const requestTrace = [{ offset: 5 }, { offset: 5 }, { offset: 5 }]
  expect(requests.map(({ request }) => request)).toEqual(requestTrace)

  const nextIntents = [
    () => {
      library.setView('completed')
    },
    () => {
      library.onChange({ kind: 'failed' })
    },
    () => {
      library.onChange({ kind: 'invalidated' })
    },
    () => {
      opened()
    },
    () => {
      library.retry()
    },
  ]
  for (const applyIntent of nextIntents) {
    applyIntent()
    await new Promise<void>((resolve) => setTimeout(resolve, 0))
    const snapshot = library.getSnapshot()
    expect(snapshot).toMatchObject({ selection: { view: 'completed', offset: 0 } })
    expect(snapshot.readIntent).toEqual({ kind: 'initial' })
    expect(snapshot.result).toEqual({ kind: 'fatal' })
    expect(requests.map(({ request }) => request)).toEqual(requestTrace)
  }
})
