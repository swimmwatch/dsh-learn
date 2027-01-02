/// <reference lib="dom" />
import { writeFile } from 'node:fs/promises'

import {
  type CDPSession,
  expect,
  type Locator,
  type Page,
  type Request,
  type Response,
  test,
  type TestInfo,
} from '@playwright/test'
import axe from 'axe-core'

import {
  companionCourses,
  readingCourseKeys,
  readingCourseSlot,
  readingRecordId,
} from '../fixtures/sample-course/russian-reading-data.ts'
import { notesCourse, pythonCourses, sampleCourse } from '../fixtures/sample-course/sample.ts'
import { checkAxe, resizePane } from './library-appearance.ts'
import {
  armRussianDesignRead,
  exactRussianReadAddress,
  nativeRows,
  responseField,
  unaryAddress,
} from './russian-reading-route.ts'

type Operation = 'listCourses' | 'getCourse' | 'getProgram' | 'getStep'
type Address = Record<string, unknown>
type Audit = {
  page: Page
  panel: Locator
  info: TestInfo
  theme(skin: 'base' | 'claude', scheme: 'light' | 'dark'): Promise<void>
  read(operation: Operation, address: Address, action: () => Promise<void>): Promise<unknown>
  proveStudyTarget(): void
}

const pythonTitle = 'Python: от основ к практике'
const python = { courseId: 'f5b0d12e-bc67-4a81-b800-000000100000' }
const firstLesson = '2.1 Введение в асинхронность'
const firstStep = 'Зачем нужна асинхронность'
const wait = { timeout: 5000 }
const button = (scope: Page | Locator, name: string | RegExp) =>
  scope.getByRole('button', { name, exact: true })
const about = (panel: Locator) => panel.getByRole('region', { name: 'О курсе', exact: true })
const program = (panel: Locator) => panel.locator('.dsh-learn-program')
const lesson = (panel: Locator) => button(program(panel), /^2\.1 Введение в асинхронность(?: |$)/u)
const material = (panel: Locator) => panel.locator('.dsh-learn-lesson-pane:visible')
const retry = (scope: Locator) => button(scope, 'Повторить загрузку')
const home = (panel: Locator) => button(panel, 'Моё обучение')
const search = (panel: Locator) => panel.getByRole('textbox', { name: 'Поиск по названию курса' })

async function attach(info: TestInfo, name: string, value: unknown) {
  const path = info.outputPath(`${name}.json`)
  await writeFile(path, JSON.stringify(value, null, 2), { flag: 'wx', mode: 0o600 })
  info.attachments.push({ name, contentType: 'application/json', path })
}

/**
 * @param surface - A visible Learn pane or its native sidebar when Learn is closed.
 * @param width - The requested CSS-pixel width, verified after the real splitter gesture.
 */
export async function auditWidth(surface: Locator, width: number) {
  const splitter = surface.page().locator('div[data-side="rightbar"]:visible')
  expect(await resizePane(surface, splitter, width), 'Actual sidebar surface width').toBe(width)
}

async function submit(panel: Locator, query: string) {
  await search(panel).fill(query)
  await search(panel).press('Enter')
}

type CourseSearch = 'fresh' | 'mixed-fixture' | 'retained'

/**
 * Watch the action that actually changes the effective query. Going back into All Courses
 * restores a retained query; submitting that same query again would not issue another read.
 * @param ctx - The owned page and its native read observer.
 * @param title - Exact fixture title addressed by the search.
 * @param mode - Fresh empty search, mixed-fixture baseline, or return to an existing query.
 * @returns The single settled native result row.
 */
async function settledCourse(ctx: Audit, title: string, mode: CourseSearch = 'fresh') {
  const { panel } = ctx
  await home(panel).click()
  const open = () => button(panel, 'Все курсы').click()
  const address = { offset: 0, search: title }
  let result: unknown
  if (mode === 'retained') result = await ctx.read('listCourses', address, open)
  else {
    if (mode === 'mixed-fixture') {
      const catalogue = await ctx.read('listCourses', { offset: 0 }, open)
      expect(responseField(catalogue, 'total')).toBe(17)
    } else await open()
    await expect(search(panel)).toHaveValue('')
    result = await ctx.read('listCourses', address, () => submit(panel, title))
  }
  expect(responseField(result, 'total')).toBe(1)
  await expect(search(panel)).toHaveValue(title)
  const list = panel.locator('[data-dsh-learn-list="ready"]')
  await expect(
    list.locator('.dsh-learn-course-rows:not(.dsh-learn-course-unreadable) > li'),
  ).toHaveCount(1)
  return button(list, title)
}

async function selectCourse(ctx: Audit, title: string, mode?: CourseSearch) {
  const row = await settledCourse(ctx, title, mode)
  await row.press('Enter')
  const { panel } = ctx
  await expect(about(panel).getByRole('heading', { name: title, exact: true })).toBeVisible()
}

/**
 * Keep controlled read evidence separate from the genuine Retry response.
 * @param ctx - Owned page and evidence directory.
 * @param operation - The stock read to observe.
 * @param address - The exact selected read address.
 * @param mode - Hold a native success or deliver a local refusal.
 * @param action - Public action issuing the read.
 * @param verify - Assertions against the held or refused UI state.
 */
async function controlled(
  ctx: Audit,
  operation: Operation,
  address: Address,
  mode: 'hold' | 'refuse',
  action: Locator,
  verify: () => Promise<unknown>,
) {
  const { page, info } = ctx
  const control = await armRussianDesignRead(
    page,
    operation,
    (input) => exactRussianReadAddress(input, address),
    mode,
  )
  try {
    await action.press('Enter')
    await expect.poll(control.seen, wait).toBe(true)
    await attach(info, `${operation}-${mode}`, { operation, mode, evidence: await verify() })
  } finally {
    await control.close()
  }
}

function pagingControls(panel: Locator) {
  const all = button(panel, 'Все курсы')
  const list = panel.locator('[data-dsh-learn-list]')
  const pager = panel.getByRole('navigation', { name: 'Страницы курсов' })
  const next = button(pager, 'Следующая страница')
  const rows = list.locator('.dsh-learn-course-rows:not(.dsh-learn-course-unreadable) > li')
  return { all, list, pager, next, rows }
}

function holdInitialPage(ctx: Audit, { all, list, rows }: ReturnType<typeof pagingControls>) {
  return controlled(ctx, 'listCourses', { offset: 0 }, 'hold', all, async () => {
    await expect(list.locator('[data-dsh-learn-skeleton="list"]')).toBeVisible(wait)
    await expect(rows).toHaveCount(0, wait)
    return { target: 'All Courses', initialSkeleton: true }
  })
}

function refuseSecondPage(ctx: Audit, { list, next }: ReturnType<typeof pagingControls>) {
  return controlled(ctx, 'listCourses', { offset: 5 }, 'refuse', next, async () => {
    await expect(list.getByRole('alert')).toContainText('Запрошена страница 2.')
    return { offset: 5, requestedPage: 2, localRetry: await retry(list).isEnabled() }
  })
}

function pagingFacts(value: unknown, count: number) {
  return {
    offset: responseField(value, 'offset'),
    limit: responseField(value, 'limit'),
    total: responseField(value, 'total'),
    count,
    hasMore: responseField(value, 'hasMore'),
  }
}

/** @param ctx - Verified combined fixture on the owned native stand. */
export async function auditPaging(ctx: Audit) {
  const { panel, info } = ctx
  await ctx.theme('base', 'light')
  await home(panel).click()
  const controls = pagingControls(panel)
  const { list, pager, next, rows } = controls
  await holdInitialPage(ctx, controls)
  await expect(button(pager, 'Страница 1')).toHaveAttribute('aria-current', 'page')
  await expect(rows).toHaveCount(5)
  await refuseSecondPage(ctx, controls)
  const pages = []
  const actualIds: string[] = []
  for (const [offset, action, count] of [
    [5, retry(list), 5],
    [10, next, 5],
    [15, next, 2],
    [0, button(pager, 'Страница 1'), 5],
  ] as const) {
    const value = await ctx.read('listCourses', { offset }, () => action.press('Enter'))
    const items = nativeRows(value)
    const page = offset / 5 + 1
    await expect(button(pager, `Страница ${String(page)}`)).toHaveAttribute('aria-current', 'page')
    await expect(rows).toHaveCount(count)
    if (offset === 15) await expect(next).toBeDisabled()
    const facts = pagingFacts(value, items.length)
    expect(typeof facts.total === 'number' && facts.total === 17, 'Combined fixture total').toBe(
      true,
    )
    expect(facts).toMatchObject({ offset, limit: 5, count, hasMore: offset < 15 })
    actualIds.push(...items.map(({ courseId }) => courseId))
    pages.push(facts)
  }
  const authored = [sampleCourse, notesCourse, ...pythonCourses].map(({ courseId }) => courseId)
  const design = Object.values(readingCourseKeys).map((key) =>
    readingRecordId(readingCourseSlot(key)),
  )
  const fixtureIds = [...authored, ...design, 'f5b0d12e-bc67-4a81-b800-000000000100']
  expect(
    actualIds.toSorted().every((id, index) => id === fixtureIds.toSorted()[index]),
    'All native rows match the mixed fixture',
  ).toBe(true)
  const [pagerBox, rowBox] = await Promise.all([pager.boundingBox(), rows.first().boundingBox()])
  await attach(info, 'native-physical-pages', {
    width: 640,
    pages: pages.toSorted((a, b) => Number(a.offset) - Number(b.offset)),
    exactFixtureIdentities: true,
    pagerBox,
    rowBox,
    lastPageNextDisabled: true,
  })
  if (!pagerBox || !rowBox) throw new Error('Missing native pager geometry')
  expect.soft(pagerBox.y + pagerBox.height).toBeLessThanOrEqual(rowBox.y)

  await submit(panel, 'dsl86 no matching course')
  await expect(list.getByText('Ничего не найдено', { exact: true })).toBeVisible()
  await attach(info, 'native-empty-search', { empty: true })
}

// Keep the stock named-run identities independent of its seeder and the native response.
const namedPagingIds = [
  'f5b0d12e-bc67-4a81-b800-000000000001',
  'f5b0d12e-bc67-4a81-b800-000000100000',
  'f5b0d12e-bc67-4a81-b800-000000101000',
  'f5b0d12e-bc67-4a81-b800-000000102000',
  'f5b0d12e-bc67-4a81-b800-000000103000',
  'f5b0d12e-bc67-4a81-b800-000000104000',
  'f5b0d12e-bc67-4a81-b800-000000105000',
  'f5b0d12e-bc67-4a81-b800-000000106000',
  'f5b0d12e-bc67-4a81-b800-000000107000',
  'f5b0d12e-bc67-4a81-b800-000000108000',
  'f5b0d12e-bc67-4a81-b800-000000109000',
  'f5b0d12e-bc67-4a81-b800-000000110000',
  'f5b0d12e-bc67-4a81-b800-000000111000',
]

/** @param ctx - Stock named fixture before any material navigation. */
export async function auditNamedPaging(ctx: Audit) {
  const { panel, info } = ctx
  await ctx.theme('base', 'light')
  await home(panel).click()
  const controls = pagingControls(panel)
  const { list, pager, next } = controls
  const previous = button(pager, 'Предыдущая страница')
  const first = await ctx.read('listCourses', { offset: 0 }, () => holdInitialPage(ctx, controls))
  const firstIds = await namedPagingPage(ctx, controls, first, 1, 0, 5, true)
  await focusPagingControl(ctx, next, 'first-page-next')
  await refuseSecondPage(ctx, controls)
  const retryPage = retry(list)
  await focusPagingControl(ctx, retryPage, 'page-two-retry')
  const second = await ctx.read('listCourses', { offset: 5 }, () => retryPage.press('Enter'))
  const secondIds = await namedPagingPage(ctx, controls, second, 2, 5, 5, true)
  const third = await ctx.read('listCourses', { offset: 10 }, () => next.press('Enter'))
  const thirdIds = await namedPagingPage(ctx, controls, third, 3, 10, 3, false)
  await focusPagingControl(ctx, previous, 'terminal-page-previous')
  expect([...firstIds, ...secondIds, ...thirdIds].toSorted()).toEqual(namedPagingIds)
  await attach(info, 'native-named-fixture-identities', { exactIds: namedPagingIds })
}

/**
 * Read the pager and first row in the same settled list that consumed the exact native reply.
 * @param ctx - Owned pane and evidence destination.
 * @param controls - Live pager and rows shared with the mixed-fixture audit.
 * @param value - Observed native reply, not the synthetic refusal.
 * @param selected - The expected sole current page.
 * @param offset - Expected native offset.
 * @param count - Expected native and rendered row count.
 * @param hasMore - Expected native availability of a following page.
 * @returns Observed course identities on this page.
 */
async function namedPagingPage(
  ctx: Audit,
  controls: ReturnType<typeof pagingControls>,
  value: unknown,
  selected: number,
  offset: number,
  count: number,
  hasMore: boolean,
) {
  const { list, pager, next, rows } = controls
  const items = nativeRows(value)
  const facts = pagingFacts(value, items.length)
  await attach(ctx.info, `native-named-page-${String(selected)}-reply`, facts)
  expect(facts).toEqual({ offset, limit: 5, total: 13, count, hasMore })
  await expect(list).toHaveAttribute('data-dsh-learn-list', 'ready')
  const current = pager.locator('[aria-current="page"]')
  await expect(current).toHaveAccessibleName(`Страница ${String(selected)}`)
  const caption = `${String(offset + 1)}–${String(offset + count)} из 13 · Страница ${String(selected)} из 3`
  await expect(pager.getByText(caption, { exact: true })).toBeVisible()
  await expect(rows).toHaveCount(count)
  if (hasMore) await expect(next).toBeEnabled()
  else await expect(next).toBeDisabled()
  const [pagerBox, rowBox] = await Promise.all([pager.boundingBox(), rows.first().boundingBox()])
  await attach(ctx.info, `native-named-page-${String(selected)}`, {
    ...facts,
    caption,
    selected,
    width: 640,
    pagerBox,
    rowBox,
    nextDisabled: await next.isDisabled(),
  })
  if (!pagerBox || !rowBox) throw new Error('Missing native named pager geometry')
  expect.soft(pagerBox.y + pagerBox.height).toBeLessThanOrEqual(rowBox.y)
  return items.map(({ courseId }) => courseId)
}

/**
 * Return by keyboard to the control before sampling its actual focus-visible style.
 * @param ctx - Owned browser and evidence destination.
 * @param control - Enabled pager or Retry control being sampled.
 * @param label - Stable evidence name for this control and page state.
 */
async function focusPagingControl(ctx: Audit, control: Locator, label: string) {
  await expect(control).toBeEnabled()
  await control.press('Tab')
  await ctx.page.keyboard.press('Shift+Tab')
  await expect(control).toBeFocused()
  const focus = await paint(control, 'focus')
  await attach(ctx.info, `native-named-${label}-focus`, focus)
  expect.soft(focus.outline?.rendered, 'Visible keyboard focus').toBe(true)
  expect.soft(focus.ratio, 'Keyboard focus contrast is measurable').not.toBeNull()
  if (focus.ratio !== null)
    expect.soft(focus.ratio, 'Keyboard focus contrast').toBeGreaterThanOrEqual(3)
}

/** @param ctx - Same native catalogue, with independent About and Back evidence. */
export async function auditAbout(ctx: Audit) {
  const { panel, info } = ctx
  await ctx.theme('base', 'light')
  const row = await settledCourse(ctx, pythonTitle)
  await expect(row).toBeVisible()
  const scroll = () => panel.evaluate((node) => node.scrollTop)
  const priorScroll = await scroll()
  await controlled(ctx, 'getCourse', python, 'hold', row, async () => {
    await expect(about(panel).locator('[data-dsh-learn-skeleton="about"]')).toBeVisible(wait)
    await expect(about(panel).getByRole('heading', { name: pythonTitle })).toBeVisible()
    return { summaryRetained: true, descriptionPending: true }
  })
  const details = about(panel).locator('[data-dsh-learn-about-details]')
  await expect(details.getByText('Python 3.12', { exact: true })).toBeVisible()
  await expect(details.locator('ol > li')).toHaveCount(6)
  const back = button(about(panel), 'К курсам')
  await back.press('Enter')
  await expect(search(panel)).toHaveValue(pythonTitle)
  await expect(row).toBeFocused()
  await attach(info, 'native-about-back', {
    width: 640,
    topics: 6,
    searchRetained: true,
    focusedRow: true,
    priorScroll,
    returnedScroll: await scroll(),
  })
  await controlled(ctx, 'getCourse', python, 'refuse', row, async () => {
    await expect(about(panel).getByRole('alert')).toContainText('Описание не загрузилось')
    return { summaryRetained: await button(about(panel), 'Содержание').isVisible() }
  })
  await ctx.read('getCourse', python, () => retry(about(panel)).press('Enter'))
  await expect(details.getByRole('heading', { name: 'Темы курса' })).toBeVisible()
  await attach(info, 'native-about-retry', { exactCourse: true, detailsRestored: true })
}

/** @param ctx - Owned installed fixture with normal read routing available. */
export async function auditProgram(ctx: Audit) {
  const { panel, page, info } = ctx
  await ctx.theme('base', 'light')
  await selectCourse(ctx, pythonTitle)
  const open = button(about(panel), 'Содержание')
  await controlled(ctx, 'getProgram', python, 'refuse', open, async () => {
    await expect(program(panel).getByRole('alert')).toContainText('Не удалось загрузить программу')
    return { targetProgramRefusal: true }
  })
  await controlled(ctx, 'getProgram', python, 'hold', retry(program(panel)), async () => {
    await expect(program(panel).locator('[data-dsh-learn-skeleton="program"]')).toBeVisible(wait)
    return { exactNativeRetryHeld: true, targetSkeleton: true }
  })
  await expect(program(panel).locator('.dsh-learn-program-module')).toHaveCount(6)
  await expect(program(panel).locator('.dsh-learn-program-lesson')).toHaveCount(18)
  await expect(program(panel).getByText('Не подготовлен', { exact: true })).toHaveCount(2)
  await lesson(panel).press('Enter')
  const body = material(panel).locator('.dsh-learn-step-blocks')
  await expect(body.getByRole('heading', { name: firstStep, exact: true })).toBeVisible()
  const original = await body.elementHandle()
  const menu = button(panel, 'Оглавление курса')
  const outline = panel.getByRole('navigation', { name: 'Оглавление курса', exact: true })
  const next = button(material(panel), 'Следующий шаг')
  if ((await menu.getAttribute('aria-expanded')) === 'true') await menu.press('Enter')
  const heldStepReads: number[] = []
  const observeStep = (request: Parameters<typeof unaryAddress>[0]) => {
    if (unaryAddress(request, 'getStep')) heldStepReads.push(1)
  }
  page.on('request', observeStep)
  try {
    // Next first refreshes the outline. Its refusal must not load a different step.
    const refusal = await armRussianDesignRead(
      page,
      'getProgram',
      (input) => exactRussianReadAddress(input, python),
      'refuse',
    )
    try {
      await next.press('Enter')
      await expect.poll(refusal.seen, wait).toBe(true)
    } finally {
      await refusal.close()
    }
    await menu.press('Enter')
    await expect(outline.getByRole('alert')).toContainText('Не удалось загрузить уроки')
    await attach(info, 'outline-only-refusal', { width: 640, stepReads: heldStepReads.length })
    await ctx.read('getProgram', python, () => retry(outline).press('Enter'))
    await expect(button(outline, firstLesson)).toHaveAttribute('aria-current', 'page')
    await menu.press('Enter')
    expect(await body.evaluate((node, old) => node === old, original)).toBe(true)
    expect(heldStepReads).toHaveLength(0)
    await attach(info, 'native-program-and-outline-retry', {
      width: 640,
      modules: 6,
      lessons: 18,
      sameMaterialNode: true,
      stepReads: 0,
      selectedLesson: firstLesson,
    })
  } finally {
    page.off('request', observeStep)
    await original.dispose()
  }
}

/** @param ctx - Owned profile with a current, unmarked theory step; this test runs last. */
export async function auditStudy(ctx: Audit) {
  const { page, panel, info } = ctx
  await ctx.theme('base', 'light')
  await selectCourse(ctx, pythonTitle, 'mixed-fixture')
  const baseline = await ctx.read('getProgram', python, () =>
    button(about(panel), 'Содержание').press('Enter'),
  )
  expect(responseField(responseField(baseline, 'metrics'), 'progressPercent')).toBe(0)
  expect(responseField(responseField(baseline, 'metrics'), 'score')).toBe(0)
  const first = button(program(panel), /^1\.1 Введение(?: |$)/u)
  const address = { ...python, stepId: 'f5b0d12e-bc67-4a81-b800-000000100111' }
  const step = await ctx.read('getStep', address, () => first.press('Enter'))
  expect(responseField(step, 'stepId') === address.stepId).toBe(true)
  expect(responseField(step, 'isCurrentVersion')).toBe(true)
  expect(responseField(step, 'kind')).toBe('text')
  expect(responseField(step, 'stepVersion')).toBe(1)
  expect(responseField(step, 'studied')).toBeNull()
  const summary = material(panel).locator('.dsh-learn-lesson-summary')
  const mark = button(material(panel), 'Отметить изученным')
  await expect(mark).toBeEnabled()
  await expect(summary).toContainText('Шаги: 0/6')
  const points = summary.getByText(/^Баллы: 0\/\d+$/u)
  const beforePoints = await points.innerText()
  expect(/^Баллы: 0\/\d{1,3}$/u.test(beforePoints)).toBe(true)
  let writes = 0
  const count = (request: Request) => {
    if (isStudyPost(request)) writes++
  }
  page.on('request', count)
  const observation = new AbortController()
  try {
    const response = page
      .waitForResponse((response) => isStudyPost(response.request()), {
        signal: observation.signal,
        ...wait,
      })
      .catch(() => undefined)
    ctx.proveStudyTarget()
    await mark.press('Enter')
    const acknowledgement = await studyAcknowledgement(page, await response, address)
    await attach(info, 'native-study-transport', {
      attempts: writes,
      baseline: { courses: 17, progressPercent: 0, points: 0 },
      ...acknowledgement,
    })
    expect(acknowledgement).toMatchObject({
      exactRequest: true,
      correlated: true,
      acknowledged: true,
    })
    expect(writes).toBe(1)
    await expect(button(material(panel), 'Изучено')).toBeDisabled()
    await expect(material(panel).getByText('Отметка сохранена', { exact: true })).toBeVisible()
    await expect(summary).toContainText('Шаги: 1/6')
    await expect(points).toHaveText(beforePoints)
    await attach(info, 'native-study-ack', {
      writes,
      before: { steps: '0/6', points: beforePoints },
      after: { steps: '1/6', points: beforePoints },
    })
    await selectCourse(ctx, pythonTitle, 'retained')
    const value = await ctx.read('getProgram', python, () =>
      button(about(panel), 'Содержание').press('Enter'),
    )
    const metrics = responseField(value, 'metrics')
    expect(responseField(metrics, 'progressPercent')).toBe(1)
    expect(responseField(metrics, 'score')).toBe(0)
    const readback = await ctx.read('getStep', address, () => first.press('Enter'))
    expect(responseField(readback, 'stepId') === address.stepId).toBe(true)
    expect(responseField(readback, 'isCurrentVersion')).toBe(true)
    expect(responseField(responseField(readback, 'studied'), 'stepVersion')).toBe(1)
    await expect(button(material(panel), 'Изучено')).toBeDisabled()
    expect(writes).toBe(1)
    await attach(info, 'native-study-fresh-readback', {
      writes: 1,
      sameStep: true,
      edition: 1,
      progressPercent: responseField(metrics, 'progressPercent'),
      points: 0,
      lostAcknowledgement: 'Not run: no stock write-control seam',
    })
  } finally {
    observation.abort()
    page.off('request', count)
    await attach(info, 'native-study-attempts', { attemptedPosts: writes })
  }
}

const studyPath = '/api/dsh-learn/markStudied'

function isStudyPost(request: Request) {
  if (request.method() !== 'POST') return false
  return new URL(request.url()).pathname === studyPath
}

function studyCorrelation(page: Page, request: Request, address: Address) {
  if (request.url() !== `http://127.0.0.1:43186${studyPath}` || request.redirectedFrom()) return
  if (request.frame() !== page.mainFrame()) return
  const envelope: unknown = request.postDataJSON()
  if (responseField(envelope, 'type') !== 'client-request') return
  if (responseField(envelope, 'method') !== 'dsh-learn/markStudied') return
  const rpcId = responseField(envelope, 'rpcId')
  if (typeof rpcId !== 'string' || rpcId.length === 0) return
  const args = responseField(responseField(envelope, 'payload'), 'args')
  const input = responseField(args, 'request')
  // The durable mark is addressed by course, step and edition; markStudied has no operation ID.
  if (exactRussianReadAddress(input, { ...address, stepVersion: 1 })) return rpcId
}

/**
 * A real UI write can succeed even when a test fails later. Export only bounded checks, never
 * the envelope, operation address or correlation value.
 * @param page - The reverified signed-in copy owning the selected step.
 * @param response - First native mark POST response, if observed.
 * @param address - The exact fixture course and step selected by the UI before the write.
 * @returns Scoped proof of native dispatch, correlation and the acknowledged first mark.
 */
async function studyAcknowledgement(page: Page, response: Response | undefined, address: Address) {
  const flags = {
    exactRequest: false,
    correlated: false,
    acknowledged: false,
    status: response?.status() ?? null,
  }
  if (!response) return flags
  try {
    const rpcId = studyCorrelation(page, response.request(), address)
    if (!rpcId) return flags
    flags.exactRequest = true
    const envelope: unknown = await response.json()
    if (responseField(envelope, 'type') !== 'server-response') return flags
    if (responseField(envelope, 'rpcId') !== rpcId) return flags
    flags.correlated = true
    const result = responseField(envelope, 'result')
    if (!response.ok() || responseField(result, 'ok') !== true) return flags
    flags.acknowledged = exactStudyResult(responseField(result, 'value'))
  } catch {
    // Invalid request/response data is a failed proof; browser diagnostic text is not exported here.
  }
  return flags
}

function exactStudyResult(value: unknown) {
  const studied = responseField(value, 'studied')
  const lesson = responseField(value, 'lesson')
  const metrics = responseField(value, 'metrics')
  const timestamp = responseField(studied, 'studiedAt')
  if (typeof timestamp !== 'string') return false
  const validTimestamp = Number.isFinite(Date.parse(timestamp))
  return (
    validTimestamp &&
    responseField(studied, 'stepVersion') === 1 &&
    responseField(lesson, 'lessonId') === 'f5b0d12e-bc67-4a81-b800-000000100110' &&
    responseField(metrics, 'progressPercent') === 1 &&
    responseField(metrics, 'score') === 0
  )
}

/**
 * Use Chromium's color conversions without attaching or styling a node in the page.
 * @param target - The exact visible text or focus-control specimen.
 * @param kind - Sample text, a focus ring, or a visible SVG indicator stroke.
 * @returns Observed paint and an unrounded sRGB ratio for solid backgrounds.
 */
async function paint(target: Locator, kind: 'text' | 'focus' | 'stroke' = 'text') {
  return target.evaluate((node, kind) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Cannot measure native sRGB colors')
    const css = getComputedStyle(node)
    const { ancestors, solid } = backdrop(node, kind === 'focus')
    const sample = (colors: string[]) => {
      ctx.clearRect(0, 0, 1, 1)
      for (const color of colors) {
        ctx.fillStyle = color
        ctx.fillRect(0, 0, 1, 1)
      }
      const { data } = ctx.getImageData(0, 0, 1, 1)
      const [r = 0, g = 0, b = 0] = Array.from(data.subarray(0, 3), (byte) => {
        const c = byte / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      })
      return {
        rgb: [...data],
        luminance: data[3] === 255 ? 0.2126 * r + 0.7152 * g + 0.0722 * b : null,
      }
    }
    const outline = () => ({
      style: css.outlineStyle,
      width: css.outlineWidth,
      offset: css.outlineOffset,
      rendered:
        node.matches(':focus-visible') &&
        css.outlineStyle !== 'none' &&
        parseFloat(css.outlineWidth) > 0,
    })
    const ring = kind === 'focus' ? outline() : undefined
    const stroke = kind === 'stroke' ? indicatorStroke() : undefined
    const inks = {
      text: css.color,
      focus: css.outlineColor,
      stroke: css.stroke,
    }
    const ink = inks[kind]
    const bg = sample(ancestors)
    const fg = sample([...ancestors, ink])
    const measurable = [solid, ring?.rendered !== false, stroke?.rendered !== false].every(Boolean)
    const ratio = measurable ? contrast(bg.luminance, fg.luminance) : null
    return {
      ink: sample([ink]).rgb,
      background: bg.rgb,
      ratio,
      fontPx: parseFloat(css.fontSize),
      measurable,
      outline: ring,
      stroke,
    }

    function contrast(a: number | null, b: number | null) {
      if (a === null || b === null) return null
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    }

    function indicatorStroke() {
      return {
        width: css.strokeWidth,
        rendered:
          node instanceof SVGElement &&
          css.stroke !== 'none' &&
          css.strokeOpacity === '1' &&
          parseFloat(css.strokeWidth) > 0,
      }
    }

    function backdrop(element: Element, focus: boolean) {
      const ancestors: string[] = []
      let solid = true
      let obscured = false
      for (let layer: Element | null = element; layer; layer = layer.parentElement) {
        const css = getComputedStyle(layer)
        if (css.opacity !== '1') solid = false
        if (focus && layer === element) continue
        if (obscured) continue
        if (css.backgroundImage !== 'none') solid = false
        ancestors.unshift(css.backgroundColor)
        obscured = css.backgroundColor.startsWith('rgb(')
      }
      return { ancestors, solid }
    }
  }, kind)
}

type Sheet = { ordinal: number; ownerNode: number | undefined }

async function sheetIdentity(cdp: CDPSession, sheet: Sheet | undefined) {
  if (sheet?.ownerNode === undefined)
    return { ordinal: sheet?.ordinal ?? null, kind: 'no-owner', id: null }
  const { node } = await cdp.send('DOM.describeNode', { backendNodeId: sheet.ownerNode, depth: 0 })
  const attributes = node.attributes ?? []
  const claude = attributes.some(
    (value, i) => i % 2 === 0 && value === 'id' && attributes[i + 1] === 'dsh-claude-style-style',
  )
  return {
    ordinal: sheet.ordinal,
    kind: node.localName === 'style' ? 'style' : node.localName === 'link' ? 'link' : 'other',
    id: claude ? 'dsh-claude-style-style' : null,
  }
}

const aliases = [
  '--dsw-alias-link',
  '--dsw-alias-label-primary',
  '--dsw-alias-bg-layer-2',
  '--dsw-alias-label-secondary',
] as const
type PaintAlias = (typeof aliases)[number]

function color(value: string) {
  const hex = /^#([\da-f]{6})$/iu.exec(value)?.[1]
  if (hex) return [0, 2, 4].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))
  const rgb = /^rgb\(\s*(\d{1,3}),\s*(\d{1,3}),\s*(\d{1,3})\s*\)$/u.exec(value)
  if (rgb) {
    const channels = rgb.slice(1).map(Number)
    if (channels.every((channel) => channel <= 255)) return channels
  }
  return null
}

function paintAlias(value: string) {
  return aliases.find((alias) => value.trim() === `var(${alias})`)
}

function selectorShape(value: string | undefined) {
  if (!value) return null
  if (value === '.dsh-learn-source-content a') return 'learn-source-anchor'
  if (value === '.dsh-learn-program-metrics') return 'learn-program-metrics'
  if (/^\.[\w-]*dialog[\w-]*$/iu.test(value)) return 'native-dialog-class'
  const claude =
    /^body\[data-dsh-claude-style\](:not\(\[data-ds-dark-theme\]\))? a:not\((?:\.[\w-]+|\[data-[\w-]+(?:[~|^$*]?="[\w-]+")?\])\)$/u.exec(
      value,
    )
  if (claude) return claude[1] ? 'claude-light-plain-anchor' : 'claude-plain-anchor'
  return null
}

/**
 * Treat only the known unlayered author rules as attributable. An alias match without proof of
 * precedence and agreement with the settled computed property remains a candidate.
 * @param cdp - Passive inspection session attached to the authenticated page.
 * @param sheets - An ordinal and owner for each observed sheet; actual sheet IDs stay private.
 * @param specimen - A fixed CSS selector and the independently identified element index.
 * @param specimen.selector - Selector enumerating copies of the specimen.
 * @param specimen.index - The index of the actual measured copy.
 * @param property - The one enabled author paint property being checked.
 * @param observed - Parsed computed property/aliases and whether the specimen was settled.
 * @param observed.computed - Effective computed value for the exact element and property.
 * @param observed.aliases - Independently parsed values for the allowlisted aliases.
 * @param observed.settled - Whether static cascade attribution is applicable.
 * @returns Narrow matched author declarations and the supported winning candidate, if any.
 */
async function matchedPaint(
  cdp: CDPSession,
  sheets: ReadonlyMap<string, Sheet>,
  specimen: { selector: string; index: number },
  property: 'color' | 'background-color',
  observed: {
    computed: number[] | null
    aliases: Record<PaintAlias, number[] | null>
    settled: boolean
  },
) {
  const { root } = await cdp.send('DOM.getDocument', { depth: 0 })
  const { nodeIds } = await cdp.send('DOM.querySelectorAll', {
    nodeId: root.nodeId,
    selector: specimen.selector,
  })
  const nodeId = nodeIds[specimen.index]
  if (!nodeId) throw new Error('The exact installed paint specimen was not found')
  const styles = await cdp.send('CSS.getMatchedStylesForNode', { nodeId })
  const relevant = (name: string) =>
    name === property ||
    name === 'all' ||
    (property === 'background-color' && name === 'background')
  const inline = [styles.inlineStyle, styles.attributesStyle].some((style) =>
    style?.cssProperties.some(({ name }) => relevant(name)),
  )
  const candidates = (styles.matchedCSSRules ?? []).flatMap(({ rule, matchingSelectors }) => {
    const declarations = rule.style.cssProperties.filter(
      (declaration) =>
        relevant(declaration.name) && !declaration.disabled && declaration.parsedOk !== false,
    )
    const shapes = matchingSelectors.map((index) =>
      selectorShape(rule.selectorList.selectors[index]?.text),
    )
    // Blink appends CSSOM properties to the source records within this same rule. A range-less
    // property with no exact source or shorthand association still counts as a competitor.
    const properties = declarations.filter(
      (candidate) => !knownProjection(candidate, declarations, rule.style.shorthandEntries),
    )
    const projections = declarations.length - properties.length
    return properties.map((declaration) => ({ rule, shapes, declaration, projections }))
  })
  const relevantCandidates = candidates.filter(
    ({ rule, declaration }) => rule.origin !== 'user-agent' || declaration.important,
  )
  const records = await Promise.all(
    relevantCandidates.map(async ({ rule, shapes, declaration, projections }) => {
      const sheet = rule.styleSheetId ? sheets.get(rule.styleSheetId) : undefined
      const identity = await sheetIdentity(cdp, sheet)
      const alias = paintAlias(declaration.value)
      const resolved = alias ? observed.aliases[alias] : color(declaration.value)
      const { range } = declaration
      const supported = range !== undefined && plainPaintRule(rule, declaration)
      return {
        shapes,
        rank: paintRank(shapes[0]),
        recognized: supported && resolved !== null && recognizedPaint(shapes, alias, identity.id),
        property:
          declaration.name === 'all'
            ? 'all'
            : declaration.name === 'background'
              ? 'background'
              : property,
        projectionsInRule: projections,
        alias: alias ?? null,
        resolved,
        stylesheet: {
          ...identity,
          range: range
            ? [range.startLine, range.startColumn, range.endLine, range.endColumn]
            : null,
        },
      }
    }),
  )
  const [leading, competitor] = records.toSorted((a, b) => b.rank - a.rank)
  const uniquePrecedence = leading?.rank !== competitor?.rank
  const agrees = rgbEqual(leading?.resolved ?? null, observed.computed)
  const allKnown = records.every(({ recognized }) => recognized)
  return {
    settled: observed.settled,
    unsupportedCompetitor: inline || !allKnown,
    uniquePrecedence,
    computedAgreement: agrees,
    declarations: records,
    winner: [observed.settled, !inline, allKnown, agrees, uniquePrecedence].every(Boolean)
      ? leading
      : null,
  }
}

type PaintProperty = {
  name: string
  value: string
  important?: boolean
  range?: object
  longhandProperties?: PaintProperty[]
}

function sameProperty(a: PaintProperty, b: PaintProperty) {
  return (
    a.name === b.name &&
    a.value.trim() === b.value.trim() &&
    Boolean(a.important) === Boolean(b.important)
  )
}

/**
 * Source positions distinguish authored records from the CSSOM view emitted for the same rule.
 * @param candidate - A property from one Chromium RuleMatch, with no global cross-rule matching.
 * @param properties - The other relevant records from precisely that rule.
 * @param shorthands - Chromium's explicit CSSOM shorthand associations for the same rule.
 * @returns Whether source identity, a parsed longhand, or an exact known shorthand proves projection.
 */
function knownProjection(
  candidate: PaintProperty,
  properties: PaintProperty[],
  shorthands: PaintProperty[],
) {
  if (candidate.range) return false
  const authored = properties.filter(({ range }) => range !== undefined)
  if (authored.some((source) => sameProperty(source, candidate))) return true
  if (
    authored.some((source) =>
      source.longhandProperties?.some((part) => sameProperty(part, candidate)),
    )
  )
    return true
  return pendingBackgroundProjection(candidate, authored, shorthands)
}

function pendingBackgroundProjection(
  candidate: PaintProperty,
  authored: PaintProperty[],
  shorthands: PaintProperty[],
) {
  // CSSOM serializes a pending-substitution background-color longhand as the empty string.
  // Only fold it when Blink reports the exact sole authored background shorthand alongside it.
  if (candidate.name !== 'background-color' || candidate.value !== '' || authored.length !== 1)
    return false
  const [shorthand] = authored
  if (shorthand?.name !== 'background' || paintAlias(shorthand.value) !== '--dsw-alias-bg-layer-2')
    return false
  if (Boolean(candidate.important) !== Boolean(shorthand.important)) return false
  return shorthands.some((entry) => sameProperty(entry, shorthand))
}

function paintRank(shape: ReturnType<typeof selectorShape> | undefined) {
  // The added Light :not([attribute]) outranks the generic Claude anchor; both outrank Learn.
  if (shape === 'claude-light-plain-anchor') return 3
  if (shape === 'claude-plain-anchor') return 2
  return 1
}

function plainPaintRule(
  rule: { origin: string; ruleTypes?: string[]; layers?: unknown[] },
  declaration: { name: string; important?: boolean },
) {
  if (rule.origin !== 'regular' || declaration.important || declaration.name === 'all') return false
  const layered = (rule.layers?.length ?? 0) > 0
  if (layered) return false
  const conditional = rule.ruleTypes?.some((type) => type !== 'StyleRule') ?? false
  return !conditional
}

function recognizedPaint(
  shapes: ReturnType<typeof selectorShape>[],
  alias: PaintAlias | undefined,
  id: string | null,
) {
  if (shapes.length !== 1) return false
  switch (shapes[0]) {
    case 'learn-source-anchor':
      return alias === '--dsw-alias-label-primary'
    case 'learn-program-metrics':
      return alias === '--dsw-alias-label-secondary'
    case 'native-dialog-class':
      return alias === '--dsw-alias-bg-layer-2'
    case 'claude-light-plain-anchor':
    case 'claude-plain-anchor':
      return id === 'dsh-claude-style-style' && alias === '--dsw-alias-link'
    default:
      return false
  }
}

function rgbEqual(a: number[] | null, b: number[] | null) {
  return a !== null && b !== null && a.every((channel, i) => channel === b[i])
}

/**
 * Bind the passive CSS query to this page only and never export protocol node or sheet IDs.
 * @param page - The verified disposable page.
 * @param read - The scoped synchronous-state browser evidence to read.
 * @returns Only the caller's narrowed CSS evidence.
 */
async function withCss<T>(
  page: Page,
  read: (cdp: CDPSession, sheets: ReadonlyMap<string, Sheet>) => Promise<T>,
) {
  const cdp = await page.context().newCDPSession(page)
  const sheets = new Map<string, Sheet>()
  cdp.on('CSS.styleSheetAdded', ({ header }) => {
    sheets.set(header.styleSheetId, { ordinal: sheets.size + 1, ownerNode: header.ownerNode })
  })
  try {
    await cdp.send('DOM.enable')
    await cdp.send('CSS.enable')
    return await read(cdp, sheets)
  } finally {
    await cdp.detach()
  }
}

/** @param ctx - Exact one-cell runtime cascade witness, independent of prior source controls. */
export async function auditSavedLink(ctx: Audit) {
  const { panel, page } = ctx
  await ctx.theme('claude', 'light')
  await auditWidth(panel, 640)
  await selectCourse(ctx, 'Маршрут по кварталу')
  await button(about(panel), 'Содержание').press('Enter')
  await button(program(panel), /^1\.1 Чтение схемы(?: |$)/u).press('Enter')
  const outline = button(panel, 'Оглавление курса')
  if ((await outline.getAttribute('aria-expanded')) === 'true') await outline.press('Enter')
  const title = 'Полевые заметки: первая редакция'
  const sources = material(panel)
    .getByRole('list', { name: 'Источники' })
    .filter({ hasText: 'Удалённая памятка' })
  await button(sources, `${title} · Версия 1 · Более ранняя версия`).press('Enter')
  const dialog = page.getByRole('dialog', { name: title, exact: true })
  try {
    await savedLinkPaint(ctx, dialog)
  } finally {
    // Close only for native theme restoration; focus history was covered separately.
    if (await dialog.isVisible()) await button(dialog, 'Закрыть источник').press('Enter')
    await expect(dialog).toBeHidden()
  }
}

/**
 * @param ctx - Context for the single Claude Light 640 cell.
 * @param dialog - The exact older-version source's native modal.
 */
async function savedLinkPaint(ctx: Audit, dialog: Locator) {
  const { page, info } = ctx
  const card = '.dsh-learn-source-dialog'
  const linkSelector = `${card} a[download="field-notes.pdf"]`
  const link = dialog.getByRole('link', { name: 'Скачать: field-notes.pdf', exact: true })
  expect(await visibleWithin(link, 5000), 'Exact saved download link is visible').toBe(true)
  // Keep the pointer outside the portal and sample settled, non-hover paint only.
  await page.mouse.move(0, 0)
  await expect(dialog).toHaveCSS('opacity', '1')
  const [metric, foreground, background] = await Promise.all([
    paint(link),
    paintFacts(link, linkSelector),
    paintFacts(dialog, card),
  ])
  const firstPaintedIsCard = foreground.firstPaintedCard && foreground.transparent
  const opaqueCard =
    metric.background[3] === 255 && rgbEqual(background.background, metric.background)
  const cascade = await withCss(page, async (cdp, sheets) => ({
    foreground: await matchedPaint(cdp, sheets, foreground.specimen, 'color', {
      computed: foreground.color,
      aliases: foreground.aliases,
      settled: foreground.settled,
    }),
    background: await matchedPaint(cdp, sheets, background.specimen, 'background-color', {
      computed: background.background,
      aliases: background.aliases,
      settled: background.settled && firstPaintedIsCard && metric.measurable && opaqueCard,
    }),
  }))
  await attach(info, 'claude-light-640-saved-link', {
    width: 640,
    name: 'Скачать: field-notes.pdf',
    palette: { claude: foreground.claude, dark: foreground.dark, aliases: foreground.aliases },
    foreground: foreground.color,
    cardPaint: background.background,
    cardSheetOwner: 'unattributed; native dialog selector shape does not identify SDK provenance',
    linkTransparent: foreground.transparent,
    firstPaintedIsCard,
    opaqueCard,
    metric,
    cascade,
    minimum: 4.5,
  })
  expect
    .soft(cascade.foreground.winner, 'The computed link paint has an attributable rule')
    .not.toBeNull()
  expect
    .soft(cascade.background.winner, 'The computed card paint has an attributable rule')
    .not.toBeNull()
  expect(metric.ratio ?? 0, 'Saved download link contrast').toBeGreaterThanOrEqual(4.5)
}

/**
 * @param node - An independently located specimen.
 * @param selector - Fixed CSS selector enumerating copies of that specimen for CDP.
 * @returns Numeric paint, known palette state and the scoped CDP address kept only in memory.
 */
async function paintFacts(node: Locator, selector: string) {
  const facts = await node.evaluate(
    (element, { selector, aliases }) => {
      const style = getComputedStyle(element)
      let firstPainted: Element | null = element
      while (firstPainted) {
        const layer = getComputedStyle(firstPainted)
        if (layer.backgroundColor !== 'rgba(0, 0, 0, 0)' || layer.backgroundImage !== 'none') break
        firstPainted = firstPainted.parentElement
      }
      let settled = !element.matches(':hover')
      for (let layer: Element | null = element; layer; layer = layer.parentElement) {
        const { opacity } = getComputedStyle(layer)
        const activeAnimations = layer.getAnimations().length
        if (opacity !== '1' || activeAnimations > 0) settled = false
      }
      return {
        index: [...document.querySelectorAll(selector)].indexOf(element),
        color: style.color,
        background: style.backgroundColor,
        settled,
        transparent: style.backgroundColor === 'rgba(0, 0, 0, 0)',
        firstPaintedCard: firstPainted?.classList.contains('dsh-learn-source-dialog') === true,
        claude: document.body.getAttribute('data-dsh-claude-palette') === 'claude',
        dark: document.body.hasAttribute('data-ds-dark-theme'),
        values: aliases.map((alias) => style.getPropertyValue(alias).trim()),
      }
    },
    { selector, aliases },
  )
  if (facts.index < 0) throw new Error('The rendered paint specimen was not identified')
  return {
    specimen: { selector, index: facts.index },
    color: color(facts.color),
    background: color(facts.background),
    transparent: facts.transparent,
    firstPaintedCard: facts.firstPaintedCard,
    settled: facts.settled,
    claude: facts.claude,
    dark: facts.dark,
    aliases: {
      '--dsw-alias-link': color(facts.values[0] ?? ''),
      '--dsw-alias-label-primary': color(facts.values[1] ?? ''),
      '--dsw-alias-bg-layer-2': color(facts.values[2] ?? ''),
      '--dsw-alias-label-secondary': color(facts.values[3] ?? ''),
    },
  }
}

/** @param ctx - Settled Program rows, sampled without entering or replaying the reading route. */
export async function auditProgramMetrics(ctx: Audit) {
  const { page, panel, info } = ctx
  await ctx.theme('claude', 'light')
  await selectCourse(ctx, pythonTitle)
  await button(about(panel), 'Содержание').press('Enter')
  const selector = '.dsh-learn-program-lesson .dsh-learn-program-metrics'
  const metric = lesson(panel).locator('.dsh-learn-program-metrics')
  await expect(metric).toHaveText(/^0 \/ 6 шагов · 0 \/ \d{1,3} баллов$/u)
  for (const width of [300, 480, 1440]) {
    await test.step(`Claude Light settled Program row at ${String(width)} px`, async () => {
      await auditWidth(panel, width)
      await page.mouse.move(0, 0)
      await expect(metric).toBeVisible()
      await expect(
        panel.locator('.dsh-learn-program-structure[data-dsh-learn-arrival]'),
      ).toHaveCount(0)
      const facts = await paintFacts(metric, selector)
      const painted = facts.settled ? await paint(metric) : null
      const foreground = await withCss(page, (cdp, sheets) =>
        matchedPaint(cdp, sheets, facts.specimen, 'color', {
          computed: facts.color,
          aliases: facts.aliases,
          settled: facts.settled,
        }),
      )
      await attach(info, `claude-light-${String(width)}-program-row-metrics`, {
        width,
        lesson: firstLesson,
        region: await metric.boundingBox(),
        paint: painted,
        foreground,
        backgroundOwner: 'unattributed Program row backdrop',
        minimum: 4.5,
      })
      const ratio = painted?.ratio ?? null
      expect.soft(ratio, 'Settled Program lesson metric contrast is measurable').not.toBeNull()
      if (ratio !== null)
        expect.soft(ratio, 'Settled Program lesson metric contrast').toBeGreaterThanOrEqual(4.5)
    })
  }
}

const bookPath =
  'M8 4.65C6.45 3.32 4.44 3.08 2.45 3.7v8.25c2.03-.57 4.02-.25 5.55 1.08 1.53-1.33 3.52-1.65 5.55-1.08V3.7c-1.99-.62-4-.38-5.55.95v8.38'

/**
 * Read the scoped native label, glyph, axe and focus without preserving the accessibility tree.
 * @param ctx - The exact sidebar session and evidence destination.
 * @param control - Actual launcher or selected native tab.
 * @param label - Stable scope identifying skin, scheme, width and control.
 * @param strictRing - Whether the selected cell has a focus contrast obligation.
 */
async function sidebarSpecimen(ctx: Audit, control: Locator, label: string, strictRing: boolean) {
  const glyph = control.locator(`svg:has(path[d="${bookPath}"])`)
  const glyphBox = await glyph.boundingBox({ timeout: 2500 }).catch(() => null)
  const [firstLine] = (await control.ariaSnapshot()).split('\n')
  const observedName = /^- (?:button|tab) "([^"]*)"/u.exec(firstLine ?? '')?.[1]
  const name =
    [
      'DSH Learn',
      'DSH Learn Close',
      'DSH Learn Закрыть',
      'DSH Learn Course library and lessons',
      'DSH Learn Библиотека курсов и уроки',
    ].find((known) => known === observedName) ?? '<unrecognized>'
  const a11y = await control.evaluate(async (node) => {
    const result = await window.axe.run(node, {
      runOnly: ['color-contrast', 'label-content-name-mismatch', 'nested-interactive'],
    })
    const summarize = (rules: typeof result.violations) =>
      rules.map(({ id, nodes }) => ({ id, count: nodes.length }))
    return { violations: summarize(result.violations), incomplete: summarize(result.incomplete) }
  })
  // Following the target with Tab and reversing it asks the browser for actual keyboard focus.
  await control.press('Tab')
  await ctx.page.keyboard.press('Shift+Tab')
  const focus = await paint(control, 'focus')
  await attach(ctx.info, label, {
    label: 'DSH Learn',
    name,
    glyph: glyphBox ? { width: glyphBox.width, height: glyphBox.height } : null,
    focus,
    a11y,
  })
  expect.soft(glyphBox).toMatchObject({ width: 16, height: 16 })
  const expectedName = label.endsWith('selected-tab')
    ? name === 'DSH Learn'
    : name !== '<unrecognized>'
  expect.soft(expectedName, 'Recognized native accessible name').toBe(true)
  expect.soft(a11y, 'Scoped native axe rules').toEqual({ violations: [], incomplete: [] })
  if (strictRing) expect.soft(focus.ratio ?? 0, 'Visible keyboard focus').toBeGreaterThanOrEqual(3)
}

function visibleWithin(locator: Locator, timeout: number) {
  return locator.waitFor({ timeout }).then(
    () => true,
    () => false,
  )
}

const gruvboxPreset = 'gruvbox-dark'

async function openGruvboxSettings(page: Page) {
  const settings = page.locator('[data-shortcut-modal="settings"]')
  if (!(await settings.isVisible())) {
    await button(page, 'Account menu').click()
    await page.getByRole('menuitem', { name: 'Settings', exact: true }).click()
  }
  return settings
}

async function gruvboxPaint(page: Page) {
  const live = await page.evaluate(() => ({
    deviceDark: matchMedia('(prefers-color-scheme: dark)').matches,
    active: document.documentElement.hasAttribute('data-dsh-gruvbox'),
    variantMarker: document.documentElement.hasAttribute('data-dsh-gruvbox-variant'),
    medium: document.documentElement.matches('[data-dsh-gruvbox-variant="medium"]'),
    syntax: document.documentElement.hasAttribute('data-dsh-gruvbox-syntax'),
    dark: document.body.hasAttribute('data-ds-dark-theme'),
    base: getComputedStyle(document.body).getPropertyValue('--dsw-alias-bg-base').trim(),
    surface: getComputedStyle(document.body).backgroundColor,
  }))
  return { ...live, base: color(live.base) }
}

/**
 * Palette selection lives in this Playwright context, but still restore it through the real card.
 * Require System first so the native reset restores the exact original preference.
 * @param panel - The pane in the signed-in, fresh disposable browser context.
 * @param info - Private destination for the capture and bounded evidence.
 * @param readPage - Observer for exact native unfiltered list addresses.
 */
export async function auditGruvboxReadyList(
  panel: Locator,
  info: TestInfo,
  readPage: (offset: number, action: () => Promise<void>) => Promise<unknown>,
) {
  const page = panel.page()
  const settings = await openGruvboxSettings(page)
  await button(settings, 'General').click()
  await expect(button(settings, 'System')).toHaveAttribute('aria-pressed', 'true')
  const baseline = await gruvboxPaint(page)
  expect(baseline).toMatchObject({
    active: false,
    variantMarker: false,
    medium: false,
    syntax: false,
    dark: baseline.deviceDark,
  })
  await expect(page.locator('body[data-dsh-claude-style]')).toHaveCount(0)
  await button(settings, 'Gruvbox themes').click()
  const medium = button(settings, /^Medium Gruvbox Dark Medium(?: Current)?$/u)
  await expect(medium).toHaveAttribute('aria-pressed', 'false')
  let restored = false
  try {
    await medium.click()
    await expect(medium).toHaveAttribute('aria-pressed', 'true')
    const active = {
      deviceDark: baseline.deviceDark,
      active: true,
      variantMarker: true,
      medium: true,
      syntax: true,
      dark: true,
      base: [40, 40, 40],
    }
    await expect.poll(() => gruvboxPaint(page)).toMatchObject(active)
    await page.keyboard.press('Escape')
    await expect(settings).toBeHidden()
    await auditWidth(panel, 640)
    const live = await gruvboxPaint(page)
    expect(live).toMatchObject(active)
    await attach(info, 'gruvbox-active-preset', { preset: gruvboxPreset, ...live })
    await auditGruvboxPages(panel, info, readPage)
  } finally {
    try {
      await openGruvboxSettings(page)
      await button(settings, 'General').click()
      // Gruvbox only honors a native Appearance click during synchronous theme/change.
      // Its own reset calls setTheme before removing the stored selection, so do not use it.
      const system = button(settings, 'System')
      await system.click()
      await expect(system).toHaveAttribute('aria-pressed', 'true')
      await expect.poll(() => gruvboxPaint(page)).toEqual(baseline)
      await page.keyboard.press('Escape')
      await expect(settings).toBeHidden()
      restored = true
    } finally {
      await attach(info, 'gruvbox-appearance-restoration', { restored, baseline })
    }
  }
}

/**
 * An unchanged display range cannot satisfy the pager check without the exact native reply.
 * @param panel - Actual 640 px Learn panel in the active Gruvbox preset.
 * @param info - Private destination for geometry and paint observations.
 * @param readPage - Observer of the exact native offset, armed before the UI action.
 */
async function auditGruvboxPages(
  panel: Locator,
  info: TestInfo,
  readPage: Parameters<typeof auditGruvboxReadyList>[2],
) {
  const page = panel.page()
  const list = panel.locator('[data-dsh-learn-list="ready"]')
  const pager = list.getByRole('navigation', { name: 'Course pages', exact: true })
  const caption = pager.locator('p')
  const title = list.locator('.dsh-learn-course-title-action').first()
  const next = button(pager, 'Next page')
  const previous = button(pager, 'Previous page')
  const bounds = () =>
    Promise.all([
      panel.boundingBox(),
      panel.locator('.dsh-learn-view-header').boundingBox(),
      pager.boundingBox(),
      list.locator('.dsh-learn-course-row').first().boundingBox(),
    ])
  const ready = async (offset: number, heading: string, action: Locator) => {
    const reply = await readPage(offset, () => action.press('Enter'))
    expect(responseField(reply, 'offset')).toBe(offset)
    expect(responseField(reply, 'total')).toBe(17)
    expect(nativeRows(reply).length).toBe(5)
    await expect(caption).toHaveText(heading)
    await expect(button(pager, offset === 0 ? 'Page 1' : 'Page 2')).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(list.locator('.dsh-learn-course-row')).toHaveCount(5)
    await expect(panel.locator('[data-dsh-learn-arrival]')).toHaveCount(0)
  }
  await button(panel, 'My Learning').click()
  await ready(0, '1–5 of 17 · Page 1 of 4', button(panel, 'All Courses'))
  await expect(previous).toBeDisabled()
  const first = await bounds()
  await page.mouse.move(0, 0)
  await captureGruvboxList(panel, info)
  await next.press('Tab')
  await page.keyboard.press('Shift+Tab')
  const contrast = [
    { sample: 'course title', minimum: 4.5, ...(await paint(title)) },
    { sample: 'pager caption', minimum: 4.5, ...(await paint(caption)) },
    { sample: 'page number', minimum: 4.5, ...(await paint(button(pager, 'Page 2'))) },
    {
      sample: 'next page arrow stroke',
      minimum: 3,
      ...(await paint(next.locator('svg > path'), 'stroke')),
    },
    { sample: 'next page focus', minimum: 3, ...(await paint(next, 'focus')) },
  ]
  await attach(info, 'gruvbox-list-contrast', contrast)
  for (const { sample, minimum, ratio } of contrast) {
    expect.soft(ratio, `${sample}: measurable paint`).not.toBeNull()
    if (ratio !== null) expect.soft(ratio, sample).toBeGreaterThanOrEqual(minimum)
  }
  await page.addScriptTag({ content: axe.source })
  await checkAxe(list, { assert: expect.soft })
  await ready(5, '6–10 of 17 · Page 2 of 4', next)
  await expect(previous).toBeEnabled()
  const second = await bounds()
  await ready(0, '1–5 of 17 · Page 1 of 4', previous)
  const returned = await bounds()
  await attach(info, 'gruvbox-list-pagination', {
    captions: ['1–5 of 17 · Page 1 of 4', '6–10 of 17 · Page 2 of 4', '1–5 of 17 · Page 1 of 4'],
    regions: ['pane', 'heading and search', 'pager', 'first row'],
    first,
    second,
    returned,
  })
  expect.soft(second.slice(0, 3)).toEqual(first.slice(0, 3))
  expect(returned).toEqual(first)
}

/**
 * @param panel - The ready first page, to be captured only if the crop contains known fixture UI.
 * @param info - The owned Playwright evidence directory; no browser-wide artifact.
 */
async function captureGruvboxList(panel: Locator, info: TestInfo) {
  const fixture = [sampleCourse, notesCourse, ...pythonCourses].map(
    ({ plan }) => plan.courseTexts.title,
  )
  const allowed = [
    pythonTitle,
    'Маршрут по кварталу',
    ...fixture,
    ...companionCourses.map((course) => course[1]),
  ]
  /** @returns Whether only the expected local fixture can be seen in the crop. */
  const safe = () =>
    panel.evaluate((node, names) => {
      const rect = node.getBoundingClientRect()
      const inViewport = [
        rect.width === 640,
        rect.left >= 0,
        rect.top >= 0,
        rect.right <= innerWidth,
        rect.bottom <= innerHeight,
      ].every(Boolean)
      const crop = document.querySelectorAll('[data-dsh-learn-panel]')
      if (!inViewport || crop.length !== 1 || crop[0] !== node) return false
      const unsupported =
        'img, image, video, canvas, picture, iframe, object, embed, [data-avatar-status], [contenteditable], a[href], svg use, foreignObject, [popover], dialog'
      if (node.querySelector(unsupported)) return false
      if (!fixtureText(node, names)) return false
      // Outside sibling paint is hidden at capture time. Shell ancestors keep their geometry
      // and solid paint, but may not contribute unexamined text or images behind the pane.
      for (let ancestor = node.parentElement; ancestor; ancestor = ancestor.parentElement) {
        const directText = [...ancestor.childNodes].some((child) => {
          if (child.nodeType !== Node.TEXT_NODE) return false
          return Boolean(child.textContent?.trim())
        })
        const style = getComputedStyle(ancestor)
        if (directText || !imageFree(style)) return false
      }
      return [node, ...node.querySelectorAll('*')].every((element) => {
        if (element.localName.includes('-') || element.shadowRoot) return false
        return [null, '::before', '::after', '::marker', '::placeholder'].every((pseudo) => {
          const css = getComputedStyle(element, pseudo)
          return ['normal', 'none', '""', '"·"'].includes(css.content) && imageFree(css)
        })
      })

      function imageFree(css: CSSStyleDeclaration) {
        return [
          css.backgroundImage,
          css.borderImageSource,
          css.maskImage,
          css.listStyleImage,
        ].every((value) => value === 'none')
      }

      function searchFieldIsEmpty(root: Element) {
        const [search, ...other] = root.querySelectorAll('input')
        if (other.length !== 0 || search?.type !== 'text') return false
        return search.value === '' && search.placeholder === 'Search by course title'
      }

      /**
       * Compare on-page text without exporting labels or a DOM dump on failure.
       * @param root - The ready first-page Learn surface.
       * @param names - Titles of the allowed local fixture courses.
       * @returns Whether the visible strings belong to the fixture and the library UI.
       */
      function fixtureText(root: Element, names: string[]) {
        if (!searchFieldIsEmpty(root)) return false
        const labels = new Set([
          ...names,
          'Courses',
          'My Learning',
          'All Courses',
          'In Progress',
          'Completed',
          'Search',
          'In progress',
          'About the Course',
          'Courses: 17',
          '1–5 of 17 · Page 1 of 4',
        ])
        const texts = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
        for (let text = texts.nextNode(); text; text = texts.nextNode()) {
          const parent = text.parentElement
          if (!parent?.checkVisibility()) continue
          const value = text.textContent?.trim() ?? ''
          if (!value || labels.has(value)) continue
          if (!/^(?:[1-4]|Materials: \d{1,3}%|Points: \d{1,3} of \d{1,3})$/u.test(value))
            return false
        }
        return true
      }
    }, allowed)
  const png = await guardedGruvboxScreenshot(panel, safe)
  if (!png) return
  const name = 'gruvbox-dark-medium-640-ready-list'
  const path = info.outputPath(`${name}.png`)
  await writeFile(path, png, { flag: 'wx', mode: 0o600 })
  info.attachments.push({ name, contentType: 'image/png', path })
}

/**
 * Preserve measured layout while preventing any sibling portal or top-layer backdrop from painting
 * into the crop. Bracket screenshot capture with a same-pane check and a subtree mutation fence.
 * @param panel - The one independently identified Learn pane, verified by the supplied guard.
 * @param safe - Boolean privacy gate that never exports source DOM values.
 * @returns In-memory pixels only when the guard held, otherwise no persistable artifact.
 */
async function guardedGruvboxScreenshot(panel: Locator, safe: () => Promise<boolean>) {
  const watch = await panel.evaluateHandle((node) => {
    let changed = false
    const observer = new MutationObserver(() => {
      changed = true
    })
    observer.observe(node, {
      subtree: true,
      childList: true,
      attributes: true,
      characterData: true,
    })
    const pane = '[data-dsh-learn-panel]'
    const affectsCrop = (records: MutationRecord[]) =>
      records.some((record) => {
        if (record.type === 'attributes') return true
        return [...record.addedNodes, ...record.removedNodes].some((item) => {
          if (!(item instanceof Element)) return false
          return item.matches(pane) || item.querySelector(pane) !== null
        })
      })
    const outside = new MutationObserver((records) => {
      if (affectsCrop(records)) changed = true
    })
    outside.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ['data-dsh-learn-panel'],
    })
    return {
      stable() {
        const subtree = observer.takeRecords()
        const outsideChanged = affectsCrop(outside.takeRecords())
        return !changed && subtree.length === 0 && !outsideChanged
      },
      stop() {
        observer.disconnect()
        outside.disconnect()
      },
    }
  })
  try {
    const approved = await safe()
    expect.soft(approved, 'Only known fixture content is visible in the 640 px crop').toBe(true)
    if (!approved) return
    const png = await panel.screenshot({ scale: 'css', style: gruvboxCropStyle })
    const remainsApproved = await safe()
    const stable = await watch.evaluate((watch) => watch.stable())
    expect
      .soft(remainsApproved && stable, 'Captured content passed the isolated crop guard')
      .toBe(true)
    if (remainsApproved && stable) return png
  } finally {
    await watch.evaluate((watch) => {
      watch.stop()
    })
    await watch.dispose()
  }
}

const gruvboxCropStyle = `
  body :not([data-dsh-learn-panel], [data-dsh-learn-panel] *, :has([data-dsh-learn-panel])) {
    visibility: hidden !important;
    opacity: 0 !important;
    transition: none !important;
    animation: none !important;
  }
  :not([data-dsh-learn-panel], [data-dsh-learn-panel] *)::before,
  :not([data-dsh-learn-panel], [data-dsh-learn-panel] *)::after,
  :not([data-dsh-learn-panel], [data-dsh-learn-panel] *)::marker,
  :root::view-transition,
  ::backdrop { display: none !important; }
`

async function moreEntry(guideMore: Locator, entry: Locator) {
  if (!(await guideMore.isVisible())) return false
  await guideMore.press('Enter')
  return visibleWithin(entry, 5000)
}

async function reopenWide(
  sidebar: Locator,
  launcher: Locator,
  more: Locator,
  menuLauncher: Locator,
) {
  const page = sidebar.page()
  if (await page.getByRole('menu').isVisible()) await page.keyboard.press('Escape')
  await auditWidth(sidebar, 640)
  if (await visibleWithin(launcher, 2500)) await launcher.press('Enter')
  else if (await moreEntry(more, menuLauncher)) await menuLauncher.press('Enter')
}

function nativeSidebarControls(page: Page) {
  const sidebar = page.locator('[data-sidebar-right-panel]:visible')
  const title = page.locator('[data-dockkit-tab-title]').filter({ hasText: /^DSH Learn$/u })
  const chip = sidebar.getByRole('tab').filter({ has: title })
  const launcher = button(sidebar, /^DSH Learn(?:$|\s.*)/u)
  const more = button(sidebar, /^(Дополнительные инструменты|More tools)$/u)
  const menuLauncher = page.getByRole('menuitem', { name: 'DSH Learn', exact: true })
  return { sidebar, chip, launcher, more, menuLauncher }
}

/**
 * Measure the closed surface itself; opening the tab at 320 px alone does not prove reachability.
 * @param ctx - Base Light page with Learn initially selected in the native sidebar.
 */
export async function auditBaseLightLauncher(ctx: Pick<Audit, 'page' | 'panel' | 'info'>) {
  const { page, panel, info } = ctx
  const { sidebar, chip, launcher, more, menuLauncher } = nativeSidebarControls(page)
  const width = 320
  await expect(chip).toHaveAttribute('aria-selected', 'true')
  await chip.locator('[data-dockkit-tab-close]').click()
  await expect(chip).toHaveCount(0)
  await expect(panel).toBeHidden()
  const expand = button(page, /^(Открыть правую боковую панель|Open right sidebar)$/u)
  if (await visibleWithin(expand, 2500)) await expand.click()
  await expect(sidebar).toBeVisible()
  await auditWidth(sidebar, width)

  const direct = await visibleWithin(launcher, 2500)
  const viaMore = direct ? false : await moreEntry(more, menuLauncher)
  const closedWidth = await sidebar.evaluate((node) => node.getBoundingClientRect().width)
  const route = direct ? 'guide' : viaMore ? 'more' : null
  await attach(info, 'base-light-320-closed-tab', { closedWidth, route })
  expect(closedWidth).toBe(width)
  await expect(chip).toHaveCount(0)
  expect(route, 'Learn must be reachable through the actual closed Guide or More').not.toBeNull()

  const entry = direct ? launcher : menuLauncher
  if (direct) {
    // Sample the native keyboard focus state before Enter, not focus created by a click.
    await entry.press('Tab')
    await page.keyboard.press('Shift+Tab')
  } else await entry.focus() // More is already open from keyboard input; keep focus inside it.
  await expect(entry).toBeFocused()
  await attach(info, 'base-light-320-launcher-focus', { route, focus: await paint(entry, 'focus') })
  await entry.screenshot({ path: info.outputPath('base-light-320-launcher.png'), scale: 'css' })
  await page.keyboard.press('Enter')
  await expect(chip).toHaveAttribute('aria-selected', 'true')
  await expect(panel).toBeVisible()
  const openedWidth = await sidebar.evaluate((node) => node.getBoundingClientRect().width)
  await attach(info, 'base-light-320-native-reopen', { openedWidth, route, selected: true })
  expect(openedWidth).toBe(width)
  await chip.screenshot({ path: info.outputPath('base-light-320-selected-tab.png'), scale: 'css' })
}

/** @param ctx - Native right sidebar session; widths are panel CSS pixels, not viewport widths. */
export async function auditNativeSidebar(ctx: Audit) {
  const { page, panel, info } = ctx
  await page.addScriptTag({ content: axe.source })
  const { sidebar, chip, launcher, more, menuLauncher } = nativeSidebarControls(page)
  for (const skin of ['base', 'claude'] as const) {
    for (const scheme of ['light', 'dark'] as const) {
      await ctx.theme(skin, scheme)
      for (const width of [640, 320]) {
        const key = `${skin}-${scheme}-${String(width)}`
        const strictTabRing = skin === 'claude' && scheme === 'light'
        await test.step(`Native sidebar ${key}`, async () => {
          // A prior failed reopen does not authorize actions against a different native tab.
          const initiallySelected =
            (await chip.getAttribute('aria-selected', { timeout: 2500 }).catch(() => null)) ===
            'true'
          if (!initiallySelected) {
            await attach(info, `${key}-not-reached`, { reason: 'initial Learn tab not selected' })
            expect
              .soft(initiallySelected, 'Learn tab was not selected at entry to this cell')
              .toBe(true)
            return
          }
          await auditWidth(panel, width)
          await expect(chip).toHaveAttribute('aria-selected', 'true')
          await sidebarSpecimen(ctx, chip, `${key}-selected-tab`, strictTabRing)
          await chip.locator('[data-dockkit-tab-close]').click()
          await expect(chip).toHaveCount(0)
          const expand = button(page, /^(Открыть правую боковую панель|Open right sidebar)$/u)
          if (await expand.isVisible()) await expand.click()
          const closedWidth = await sidebar.evaluate((node) => node.getBoundingClientRect().width)
          const direct = await visibleWithin(launcher, 2500)
          const viaMore = direct ? false : await moreEntry(more, menuLauncher)
          const reachable = direct || viaMore
          await attach(info, `${key}-closed-tab`, {
            requestedWidth: width,
            closedWidth,
            direct,
            viaMore,
            reachable,
          })
          expect.soft(closedWidth).toBe(width)
          expect
            .soft(reachable, 'Launcher reachable through the visible Guide or More menu')
            .toBe(true)
          if (direct) {
            await sidebarSpecimen(ctx, launcher, `${key}-launcher`, width === 640)
            await launcher.press('Enter')
          } else if (viaMore) await menuLauncher.press('Enter')
          // Once both narrow paths are recorded, use the known baseline for the next cell.
          else await reopenWide(sidebar, launcher, more, menuLauncher)
          const reopened = await visibleWithin(chip, 5000)
          expect.soft(reopened, 'Native Learn tab reopened after observation').toBe(true)
          if (reopened) await expect(chip).toHaveAttribute('aria-selected', 'true')
          if (reachable && reopened) {
            const openedWidth = await panel.evaluate((node) => node.getBoundingClientRect().width)
            await attach(info, `${key}-native-reopen`, { openedWidth, viaMore, selected: true })
            expect.soft(openedWidth).toBe(width)
          }
        })
      }
    }
  }
}
