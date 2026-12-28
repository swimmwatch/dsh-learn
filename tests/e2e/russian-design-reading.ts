import { expect, type Locator, type Page, type Request, type Route } from '@playwright/test'

import type { ContentBlock, SourceChip } from '../../packages/learn/src/host/types.ts'
import {
  readingCourseKeys,
  readingCourseSlot,
  readingLessonSlot,
  readingModuleSlot,
  readingRecordId,
} from '../fixtures/sample-course/russian-reading-data.ts'
import { resizePane } from './library-appearance.ts'
import type { DesignCell, DesignContext } from './russian-design-batch.ts'
import {
  armRussianDesignRead,
  exactRussianReadAddress,
  responseField,
  RUSSIAN_DESIGN_BATCH,
  unaryAddress,
} from './russian-reading-route.ts'
import { checkLessonStrip, checkMarkerKeyboardFocus } from './text-step-appearance.ts'

const pythonSlot = readingCourseSlot(readingCourseKeys.python)
const pythonModule = readingModuleSlot(pythonSlot, 2)
const courseAddress = { courseId: readingRecordId(pythonSlot) }
const firstStep = {
  ...courseAddress,
  stepId: readingRecordId(readingLessonSlot(pythonModule, 1) + 1),
}
const firstLesson = '2.1 Введение в асинхронность'
const secondLesson = '2.2 Основные преимущества asyncio'
const firstMaterial = 'Зачем нужна асинхронность'
const secondMaterial = 'Основные преимущества asyncio'
const outlineName = /^(Оглавление курса|Course outline)$/u
const retryName = /^(Повторить загрузку|Retry loading)$/u
const wide = 1440
const wideBesideReady = '01 Normal / S3 — Текстовый шаг / Full content'
const wideHiddenReady = '01 Normal / S3 — Текстовый шаг — Программа скрыта / Full content'
const wideHiddenError = `02 Errors / Error / text / load / ${String(wide)} / program hidden / Full content`
const imageOrigin = 'http://127.0.0.1:43182'
const imageAlt = 'Три ожидания последовательно и одновременно'
const imageCaption = 'Сверху — по очереди, снизу — с перекрытием.'
const imageFollowing = 'Сравните длительность ожидания в двух примерах.'
const imageSource: SourceChip = {
  title: 'Проверочный источник схемы',
  available: false,
  olderVersion: false,
  ref: {
    materialId: 'diagram-display-only',
    materialVersion: 1,
    resultNumber: 1,
    locator: { kind: 'page', label: 'Страница 1', start: 1, end: 1 },
    fragmentKind: 'verbatim',
  },
}
const imageTail: ContentBlock = {
  kind: 'text',
  blockId: 'diagram-following-prose',
  markdown: imageFollowing,
  modelSupplement: false,
  sources: [],
}

function readingLocators(panel: Locator) {
  const bar = panel.locator('.dsh-learn-reading-bar')
  const outline = panel.locator('.dsh-learn-outline-pane')
  const lesson = panel.locator('.dsh-learn-lesson-pane')
  const material = lesson.locator('.dsh-learn-step-material')
  return {
    bar,
    lesson,
    material,
    menu: bar.getByRole('button', { name: outlineName }),
    outline: outline.getByRole('navigation', { name: outlineName }),
    summary: lesson.locator('.dsh-learn-lesson-summary').getByRole('heading', { level: 2 }),
    firstMarker: bar.getByRole('button', {
      name: /^(Шаг 1 из 6, текст, текущий, не пройден|Step 1 of 6, text, current, not completed)$/u,
    }),
    ready: material.locator('.dsh-learn-step-blocks'),
    skeleton: material.locator('[data-dsh-learn-skeleton="material"]'),
    stepFailure: material.locator('.dsh-learn-step-failure'),
  }
}

/**
 * Establish and prove the layout before sampling. The real UI remembers the overlay and
 * beside settings independently; a visible outline alone is not proof of either layout.
 * @param ctx - Owned page and Learn pane.
 * @param width - Target pane width before the shared capture sets the board height.
 * @param mode - Required outline presentation.
 */
async function setOutline(
  ctx: DesignContext,
  width: number,
  mode: 'overlay' | 'beside' | 'closed',
) {
  const splitter = ctx.page.locator('div[data-side="rightbar"]:visible')
  expect(await resizePane(ctx.panel, splitter, width)).toBe(width)
  const { lesson, menu, outline } = readingLocators(ctx.panel)
  const expanded = mode !== 'closed' ? 'true' : 'false'
  if ((await menu.getAttribute('aria-expanded')) !== expanded) await menu.click()
  await expect(menu).toHaveAttribute('aria-expanded', expanded)
  const beside = ctx.panel.locator('.dsh-learn-reading[data-beside]')
  await expect(beside).toHaveCount(mode === 'beside' ? 1 : 0)
  if (mode === 'closed') {
    await expect(ctx.panel.locator('.dsh-learn-outline-pane')).toHaveAttribute('hidden', '')
    await expect(outline).toBeHidden()
  } else await expect(outline).toBeVisible()
  if (mode === 'overlay') await expect(lesson).toBeHidden()
  else await expect(lesson).toBeVisible()
}

async function firstStepSelected(panel: Locator) {
  const { summary, firstMarker } = readingLocators(panel)
  await expect(summary).toHaveText(firstLesson)
  await expect(firstMarker).toBeVisible()
  await expect(firstMarker).toHaveAttribute('aria-current', 'step')
}

async function openPythonProgram(panel: Locator) {
  await panel.getByRole('button', { name: /^(Все курсы|All Courses)$/u }).click()
  await panel.getByRole('button', { name: 'Python: от основ к практике', exact: true }).click()
  await expect(
    panel.locator('[data-dsh-learn-about-details]').getByRole('heading', {
      name: /^(Темы курса|Course Topics)$/u,
    }),
  ).toBeVisible()
  await panel
    .locator('.dsh-learn-about-nav')
    .getByRole('button', { name: /^(Содержание|Content)$/u })
    .click()
  return panel
    .locator('.dsh-learn-program-lessons')
    .getByRole('button', { name: firstLesson, exact: true })
}

/**
 * Wait for accepted material, not just for the lesson frame's navigation.
 * @param panel - The pane on the actual lesson route.
 * @param name - Unique heading from the addressed material.
 */
async function readyHeading(panel: Locator, name: string) {
  await expect(
    readingLocators(panel).ready.getByRole('heading', { name, exact: true }),
  ).toBeVisible()
}

function ownsImageFixture(page: Page) {
  const url = new URL(page.url())
  return (
    process.env.DSH_LEARN_STEP6_CONTINUE_READING === RUSSIAN_DESIGN_BATCH &&
    url.origin === imageOrigin &&
    !url.search &&
    !url.hash
  )
}

function ownedImageFrame(page: Page, request: Request) {
  return (
    ownsImageFixture(page) &&
    request.redirectedFrom() === null &&
    request.serviceWorker() === null &&
    request.frame() === page.mainFrame()
  )
}

function imageRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function imagePresentationBlocks(blocks: unknown[], issued: URL) {
  const block = blocks.at(-1)
  if (!imageRecord(block) || block.kind !== 'image' || block.blockId !== 'diagram')
    throw new Error('Native image is not the final diagram block')
  const file = responseField(block, 'file')
  const fileId = issued.pathname.split('/').at(-1)
  if (responseField(file, 'url') !== issued.pathname || responseField(file, 'fileId') !== fileId)
    throw new Error('Native reply no longer contains the issued image file')
  return [...blocks.slice(0, -1), { ...block, sources: [imageSource] }, imageTail]
}

function imagePresentation(envelope: unknown, rpcId: string, issued: URL) {
  const result = responseField(envelope, 'result')
  if (!imageRecord(envelope) || envelope.type !== 'server-response' || envelope.rpcId !== rpcId)
    throw new Error('Image scenario requires a correlated native step reply')
  if (!imageRecord(result) || result.ok !== true) throw new Error('Native step was not accepted')
  const { value } = result
  if (
    !imageRecord(value) ||
    value.courseId !== firstStep.courseId ||
    value.stepId !== firstStep.stepId
  )
    throw new Error('Unexpected image step identity')
  if (!Array.isArray(value.blocks)) throw new Error('Native image step has no blocks')
  const blocks = imagePresentationBlocks(value.blocks, issued)
  return {
    ...envelope,
    result: { ...result, value: { ...value, blocks } },
  }
}

/**
 * Project one acknowledged fixture reply. The original seed lacks a source and following prose;
 * use a display-only source without changing the real issued file, content or native reads.
 * @param page - The authenticated disposable Russian design page, not another tab or frame.
 * @param issued - The exact path observed on the ordinary image before registering any control.
 * @returns Cleanup for this single page registration.
 */
async function armImagePresentation(page: Page, issued: URL) {
  const endpoint = `${imageOrigin}/api/dsh-learn/getStep`
  let matched = false
  const handler = async (route: Route) => {
    const request = route.request()
    const address = unaryAddress(request, 'getStep')
    if (matched || !address || !ownedImageFrame(page, request)) return route.fallback()
    if (!exactRussianReadAddress(address.input, firstStep)) return route.fallback()
    matched = true
    const native = await route.fetch({ maxRedirects: 0, timeout: 5000 }).catch(() => {
      throw new Error('Could not forward the exact native image step read')
    })
    try {
      if (!native.ok()) throw new Error('Native image step returned an HTTP error')
      const envelope: unknown = await native.json().catch(() => {
        throw new Error('Native image step did not return JSON')
      })
      await route.fulfill({
        status: native.status(),
        json: imagePresentation(envelope, address.rpcId, issued),
      })
    } finally {
      await native.dispose()
    }
  }
  await page.route(endpoint, handler)
  return () => page.unroute(endpoint, handler)
}

/**
 * Hold only two exact main-frame image GETs from this page: refuse the first and let the browser
 * load the second normally after local Retry. Always release any outstanding request before cleanup.
 * @param page - The authenticated disposable Russian design page.
 * @param issued - Same-origin file URL already used by the unmodified fixture.
 * @returns Observations, release controls and cleanup for this one route registration.
 */
async function armIssuedImage(page: Page, issued: URL) {
  const first = Promise.withResolvers<boolean>()
  const retry = Promise.withResolvers<boolean>()
  let requests = 0
  let delivery: Promise<void> | undefined
  const handler = async (route: Route) => {
    const request = route.request()
    if (request.url() !== issued.href || request.method() !== 'GET') return route.fallback()
    if (request.resourceType() !== 'image' || !ownedImageFrame(page, request))
      return route.fallback()
    if (requests >= 2) throw new Error('Unexpected repeat of the issued image GET')
    const decision = requests++ === 0 ? first : retry
    delivery = decision.promise.then((refused) => (refused ? route.abort() : route.continue()))
    await delivery
  }
  await page.route(issued.href, handler)
  return {
    requests: () => requests,
    refuse() {
      first.resolve(true)
    },
    load() {
      retry.resolve(false)
    },
    async close() {
      first.resolve(false)
      retry.resolve(false)
      try {
        await delivery
      } finally {
        await page.unroute(issued.href, handler)
      }
    },
  }
}

async function ordinaryImage(ctx: DesignContext) {
  // The unmodified fixture must load before any routing. Decoding only proves eventual dimensions.
  const image = ctx.panel.getByRole('img', { name: imageAlt, exact: true })
  await expect(image).toBeVisible()
  const src = await image.getAttribute('src')
  const prefix = `/dsh-learn/files/${courseAddress.courseId}/`
  const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/u
  if (!ownsImageFixture(ctx.page) || !src?.startsWith(prefix))
    throw new Error('Image scenario requires a file issued to the exact fixture course')
  if (!uuid.test(src.slice(prefix.length))) throw new Error('Unexpected issued fixture file ID')
  return new URL(src, imageOrigin)
}

/**
 * Measure content offsets in the scrollport without mistaking scroll anchoring for reflow.
 * @param panel - The same visible pane across all image states.
 * @returns Content-relative edges plus the actual scroll offset.
 */
function imageGeometry(panel: Locator) {
  return panel.evaluate((node) => {
    const pane = node.getBoundingClientRect()
    function box(selector: string) {
      const region = node.querySelector(selector)
      if (!region?.checkVisibility()) throw new Error('Expected visible geometry region')
      const { x, y, width, height } = region.getBoundingClientRect()
      return { x: x - pane.x, top: y - pane.y + node.scrollTop, width, height }
    }
    return {
      scrollTop: node.scrollTop,
      scrollLeft: node.scrollLeft,
      shared: {
        width: pane.width,
        bar: box('.dsh-learn-reading-bar'),
        summary: box('.dsh-learn-lesson-summary'),
        prose: box('.dsh-learn-step-blocks :is(h1, h2, h3, h4, h5, h6)'),
      },
      figure: box('.dsh-learn-step-image'),
      source: box('.dsh-learn-step-sources'),
      lower: box('.dsh-learn-step-blocks > div:last-child p'),
      next: box('.dsh-learn-step-next button'),
    }
  })
}

async function retainedImageContext(ctx: DesignContext, exposedImage: boolean) {
  const { ready, material, stepFailure } = readingLocators(ctx.panel)
  const figure = ready.getByRole('figure')
  await readyHeading(ctx.panel, firstMaterial)
  await expect(figure.getByText(imageCaption, { exact: true })).toBeVisible()
  await expect(figure.getByText(imageAlt, { exact: true })).toBeVisible()
  await expect(figure.getByRole('img', { name: imageAlt, exact: true })).toHaveCount(
    exposedImage ? 1 : 0,
  )
  const source = ready.locator('.dsh-learn-step-sources')
  await expect(source.getByText(/Проверочный источник схемы/u)).toBeVisible()
  await expect(source.getByText(/Источник недоступен|Source unavailable/u)).toBeVisible()
  await expect(ready.getByText(imageFollowing, { exact: true })).toBeVisible()
  await expect(material.getByRole('button', { name: /^(Следующий шаг|Next step)$/u })).toBeEnabled()
  await expect(stepFailure).toHaveCount(0)
}

/**
 * T12 is a runtime witness, not a new design-board state. Measure unknown-size displacement
 * against this pane, keeping the native file, synthetic context and browser geometry separate.
 * @param ctx - Owned Russian layout capture phase.
 * @param issued - URL used by the already decoded ordinary presentation.
 */
async function measureImageRetry(ctx: DesignContext, issued: URL) {
  const { page, panel, info } = ctx
  if (!ownsImageFixture(page)) throw new Error('Image control requires the owned Russian fixture')
  const { bar, ready } = readingLocators(panel)
  await bar.getByRole('button', { name: /^(Моё обучение|My Learning)$/u }).click()
  const open = await openPythonProgram(panel)
  const image = await armIssuedImage(page, issued)
  try {
    const closePresentation = await armImagePresentation(page, issued)
    try {
      await open.click()
      await expect.poll(image.requests).toBe(1)
      await retainedImageContext(ctx, false)
    } finally {
      await closePresentation()
    }
    await setOutline(ctx, 640, 'closed')
    const figure = ready.getByRole('figure')
    const pending = figure.getByRole('status')
    await expect(pending).toBeVisible()
    await figure.scrollIntoViewIfNeeded()
    const reserved = await pending.evaluate(
      (node) => node.parentElement?.getBoundingClientRect().height ?? 0,
    )
    expect(reserved).toBeGreaterThanOrEqual(48)
    expect(reserved).toBeLessThanOrEqual(160)
    const before = await imageGeometry(panel)

    image.refuse()
    await expect(figure.getByRole('alert')).toBeVisible()
    await retainedImageContext(ctx, false)
    const retry = figure.getByRole('button', { name: /^(Повторить|Retry)$/u })
    await retry.focus()
    const failed = await imageGeometry(panel)
    await retry.press('Enter')
    await expect.poll(image.requests).toBe(2)
    await expect(figure).toBeFocused()
    await expect(pending).toBeVisible()
    await retainedImageContext(ctx, false)
    const duringRetry = await imageGeometry(panel)
    const reply = page.waitForResponse(issued.href)
    image.load()
    expect((await reply).ok()).toBe(true)
    await retainedImageContext(ctx, true)
    await expect(pending).toHaveCount(0)
    const loaded = await imageGeometry(panel)
    await info.attach('russian-image-t12', {
      contentType: 'application/json',
      body: JSON.stringify({
        file: 'native decoded SVG; exact authorized image GET first refused, then loaded',
        context: 'synthetic following prose and display-only source',
        dimensions: 'unknown before load; native known-size case not witnessed',
        reserved,
        before,
        failed,
        duringRetry,
        loaded,
        lowerDisplacement: loaded.lower.top - duringRetry.lower.top,
      }),
    })
    for (const sample of [failed, duringRetry, loaded]) {
      expect(sample.shared).toEqual(before.shared)
      expect(sample.scrollLeft).toBe(before.scrollLeft)
      const { height, ...figureEdges } = sample.figure
      expect(figureEdges).toEqual({
        x: before.figure.x,
        top: before.figure.top,
        width: before.figure.width,
      })
      const growth = height - before.figure.height
      for (const region of ['source', 'lower', 'next'] as const) {
        expect(Math.abs(sample[region].top - before[region].top - growth)).toBeLessThan(1)
      }
    }
    expect(duringRetry.scrollTop).toBe(failed.scrollTop)
    expect(image.requests()).toBe(2)
  } finally {
    await image.close()
  }
}

async function selectedOutlineLesson(outline: Locator, lesson: string) {
  const selected = outline.getByRole('button', { name: lesson, exact: true })
  await expect(selected).toHaveAttribute('aria-current', 'page')
  await expect(outline.locator('button[aria-current="page"]')).toHaveCount(1)
}

/**
 * Report the six-marker layout for each real narrow fixture state without replacing its board pair.
 * @param ctx - Owned Russian layout capture phase.
 * @param cell - The already laid-out native reading cell.
 * @param state - Material state, independent of the preserved strip.
 */
async function recordNarrowStrip(ctx: DesignContext, cell: DesignCell, state: string) {
  if (cell.width === wide) return
  const geometry = await checkLessonStrip(ctx.panel, cell.width, 6)
  await ctx.info.attach(`russian-strip-${state}-${String(cell.width)}`, {
    contentType: 'application/json',
    body: JSON.stringify(geometry),
  })
}

/**
 * Keep keyboard paint separate from the neutral board pair and the pointer-hover observation.
 * @param ctx - Owned Russian layout capture phase with the six-marker step visible.
 * @param cell - The native ready board at its actual pane width.
 */
async function captureNarrowMarkerFocus(ctx: DesignContext, cell: DesignCell) {
  if (cell.width === wide) return
  const { bar, firstMarker } = readingLocators(ctx.panel)
  const peer = bar.locator('.dsh-learn-markers button').nth(1)
  const neutral = await checkLessonStrip(ctx.panel, cell.width, 6)
  try {
    await checkMarkerKeyboardFocus(ctx.panel, firstMarker, peer)
    expect(await checkLessonStrip(ctx.panel, cell.width, 6)).toEqual(neutral)
    await bar.screenshot({
      path: ctx.info.outputPath(`design-peer-keyboard-focus-${String(cell.width)}.png`),
      scale: 'css',
    })
  } finally {
    await peer.evaluate((node: HTMLElement) => {
      node.blur()
    })
  }
}

const pendingQualifier =
  'Exact 2.1 step 1 getStep acknowledged by the native Host; delivery held. Native fixture marks and scores are unmodified; no prototype links.'
const stepErrorQualifier =
  'Exact 2.1 step 1 getStep typed storage-unavailable refusal; not a missing or removed step. Native lesson facts are unmodified.'

/**
 * One real acknowledged response supplies all pending states and then the original material.
 * Toggling the wide outline only changes the layout; it does not dispatch a substitute read.
 * @param ctx - Capture scope with the verified pending board originals.
 * @param cells - Actual closed, beside and hidden-outline pending boards.
 * @param select - The first published lesson control on the native Python program page.
 */
async function capturePending(ctx: DesignContext, cells: readonly DesignCell[], select: Locator) {
  const { panel, page } = ctx
  if (cells.length === 0) {
    await select.click()
    return
  }
  const hold = await armRussianDesignRead(
    page,
    'getStep',
    (input) => exactRussianReadAddress(input, firstStep),
    'hold',
  )
  try {
    await select.click()
    await expect.poll(hold.seen, { message: 'Native 2.1 step 1 response was held' }).toBe(true)
    const { outline, skeleton, ready, stepFailure } = readingLocators(panel)
    for (const cell of cells) {
      const beside = cell.name === `Loading / text / ${String(wide)} / page1`
      await setOutline(ctx, cell.width, beside ? 'beside' : 'closed')
      await firstStepSelected(panel)
      if (beside) await selectedOutlineLesson(outline, firstLesson)
      await expect(skeleton).toBeVisible()
      await expect(ready).toHaveCount(0)
      await expect(stepFailure).toHaveCount(0)
      await ctx.capture(cell, {
        state: `2.1 step 1 material pending, outline ${beside ? 'beside' : 'closed'}`,
        source: 'native',
        qualifier: pendingQualifier,
      })
      await recordNarrowStrip(ctx, cell, 'pending')
    }
  } finally {
    // Let close drain the acknowledged delivery even if a screenshot or assertion fails.
    hold.release()
    await hold.close()
  }
}

async function captureOverlays(ctx: DesignContext, cells: readonly DesignCell[], lesson: string) {
  for (const cell of cells) {
    await setOutline(ctx, cell.width, 'overlay')
    const { outline, bar } = readingLocators(ctx.panel)
    await selectedOutlineLesson(outline, lesson)
    await expect(bar.locator('.dsh-learn-markers')).toBeHidden()
    await ctx.capture(cell, {
      state: `open overlay, current lesson ${lesson}`,
      source: 'native',
      qualifier:
        'Exact published lesson selected; native zero progress and score, not the board’s completed activity.',
    })
  }
}

/**
 * Capture the native ready material, with a separate current-marker hover sample at 640 px.
 * @param ctx - Owned reading pane and capture helpers.
 * @param cells - Selected boards of the already visible lesson and step.
 */
async function captureReadySteps(ctx: DesignContext, cells: readonly DesignCell[]) {
  for (const cell of cells) {
    const layout = cell.name === wideBesideReady ? 'beside' : 'closed'
    await setOutline(ctx, cell.width, layout)
    await firstStepSelected(ctx.panel)
    await readyHeading(ctx.panel, firstMaterial)
    if (layout === 'beside')
      await selectedOutlineLesson(readingLocators(ctx.panel).outline, firstLesson)
    await ctx.capture(cell, {
      state: `2.1 step 1 material ready, outline ${layout}`,
      source: 'native',
      qualifier: 'Exact published first step. Native step completions and score are unmodified.',
    })
    await recordNarrowStrip(ctx, cell, 'ready')
    await captureNarrowMarkerFocus(ctx, cell)
    if (ctx.fullHeight && cell.width === 640) {
      const { bar, firstMarker } = readingLocators(ctx.panel)
      await firstMarker.hover()
      expect(await firstMarker.evaluate((node) => node.matches(':hover'))).toBe(true)
      await bar.screenshot({
        path: ctx.info.outputPath('design-current-marker-hover-640.png'),
        scale: 'css',
      })
      await ctx.page.mouse.move(0, 0)
    }
  }
}

/**
 * Refuse the first step from a different selected lesson: a background reread of ready material
 * would retain that material and could not establish the foreground load-error board.
 * @param ctx - Capture scope with the verified load error originals.
 * @param cells - Narrow cards and both wide outline variants.
 * @param select - The exact lesson 2.1 row in the open overlay of lesson 2.2.
 */
async function captureStepError(ctx: DesignContext, cells: readonly DesignCell[], select: Locator) {
  const { panel, page } = ctx
  const refusal = await armRussianDesignRead(
    page,
    'getStep',
    (input) => exactRussianReadAddress(input, firstStep),
    'refuse',
  )
  try {
    await select.click()
    await expect
      .poll(refusal.seen, { message: 'Typed refusal delivered for 2.1 step 1' })
      .toBe(true)
    const { outline, ready, skeleton, stepFailure } = readingLocators(panel)
    for (const cell of cells) {
      const hidden = cell.name === wideHiddenError
      const beside = cell.width === wide && !hidden
      const layout = beside ? 'beside' : 'closed'
      await setOutline(ctx, cell.width, layout)
      await firstStepSelected(panel)
      await expect(
        stepFailure.getByRole('heading', {
          name: /^(Не удалось загрузить шаг|Could not load the step)$/u,
        }),
      ).toBeVisible()
      await expect(stepFailure.getByRole('button', { name: retryName })).toBeEnabled()
      await expect(ready).toHaveCount(0)
      await expect(skeleton).toHaveCount(0)
      if (beside) await selectedOutlineLesson(outline, firstLesson)
      await ctx.capture(cell, {
        state: `2.1 step 1 material error, outline ${hidden ? 'hidden' : layout}`,
        source: 'synthetic',
        qualifier: stepErrorQualifier,
      })
      await recordNarrowStrip(ctx, cell, 'refusal')
    }
  } finally {
    await refusal.close()
  }
}

/**
 * Check the outline's own retry, not the failed material's retry or another Next action.
 * Keep the original material node in view while the exact successful outline reply is held.
 * @param ctx - Owned page on the captured wide outline-only error.
 */
async function retryOutline(ctx: DesignContext) {
  const { page, panel, info } = ctx
  const { outline, ready } = readingLocators(panel)
  const failed = outline.locator('.dsh-learn-outline-failure')
  const retry = failed.getByRole('button', { name: retryName })
  const retained = await ready.evaluateHandle(
    (node) => () => node.isConnected && node.checkVisibility(),
  )
  try {
    const hold = await armRussianDesignRead(
      page,
      'getProgram',
      (input) => exactRussianReadAddress(input, courseAddress),
      'hold',
    )
    let stepRequests = 0
    const observeStep = (request: Request) => {
      if (unaryAddress(request, 'getStep')) stepRequests++
    }
    page.on('request', observeStep)
    try {
      await retry.click()
      await expect.poll(hold.seen, { message: 'Native outline Retry response was held' }).toBe(true)
      await expect(retry).toBeDisabled()
      await firstStepSelected(panel)
      expect(await retained.evaluate((visible) => visible())).toBe(true)
      hold.release()
      await expect(failed).toHaveCount(0)
      await selectedOutlineLesson(outline, firstLesson)
      await firstStepSelected(panel)
      await readyHeading(panel, firstMaterial)
      expect(await retained.evaluate((visible) => visible())).toBe(true)
      expect(stepRequests).toBe(0)
      await info.attach('russian-design-outline-retry', {
        contentType: 'application/json',
        body: JSON.stringify({
          nativeProgramReply: true,
          stepRequests,
          retainedMaterialVisible: true,
        }),
      })
    } finally {
      page.off('request', observeStep)
      await hold.close()
    }
  } finally {
    await retained.dispose()
  }
}

/**
 * Next verifies the program before any step read. A refusal of that refresh must leave the
 * accepted step visible and fail only its adjacent outline, as on the navigation-only original.
 * @param ctx - Capture scope with the verified navigation-only original.
 * @param cell - The wide outline error board, not the initial program-load board.
 */
async function captureNavigationError(ctx: DesignContext, cell: DesignCell) {
  const { panel, page } = ctx
  await setOutline(ctx, cell.width, 'beside')
  await readyHeading(panel, firstMaterial)
  const { material, outline, stepFailure } = readingLocators(panel)
  await selectedOutlineLesson(outline, firstLesson)
  const refusal = await armRussianDesignRead(
    page,
    'getProgram',
    (input) => exactRussianReadAddress(input, courseAddress),
    'refuse',
  )
  try {
    await material.getByRole('button', { name: /^(Следующий шаг|Next step)$/u }).click()
    await expect
      .poll(refusal.seen, { message: 'Typed refusal delivered for the active outline refresh' })
      .toBe(true)
    const failed = outline.locator('.dsh-learn-outline-failure')
    await expect(
      failed.getByRole('heading', {
        name: /^(Не удалось загрузить уроки|Could not load lessons)$/u,
      }),
    ).toBeVisible()
    await expect(failed.getByRole('button', { name: retryName })).toBeEnabled()
    await expect(stepFailure).toHaveCount(0)
    await firstStepSelected(panel)
    await readyHeading(panel, firstMaterial)
    await ctx.capture(cell, {
      state: 'outline-only error beside retained 2.1 step 1 material',
      source: 'synthetic',
      qualifier:
        'Exact getProgram refresh refused before Next could advance. The existing native 2.1 step 1 material remains visible; no missing-step or material refusal.',
    })
  } finally {
    await refusal.close()
  }
  await retryOutline(ctx)
}

/**
 * Match exact board names, not merely a width or the number of runtime controls.
 * @param ctx - Batch cells whose independent originals have already been verified.
 * @returns Only the remaining reading boards with a separable UI state.
 */
function readingCells(ctx: DesignContext) {
  const owned = ctx.cells.filter(
    (cell) => cell.group === 'NAV-PROGRAM' || cell.group === 'TEXT-STEP',
  )
  const outlines = (lesson: string) =>
    owned.filter(
      (cell) =>
        cell.group === 'NAV-PROGRAM' &&
        cell.name ===
          `01 Normal / Sidebar ${String(cell.width)} / Program ${lesson} / Full content`,
    )
  const firstOutline = outlines('2.1')
  const secondOutline = outlines('2.2')
  const pending = owned.filter(
    (cell) =>
      cell.name === `Loading / text / ${String(cell.width)} / page1` ||
      cell.name === `Loading / text / ${String(wide)} / page1 / program hidden`,
  )
  const stepError = owned.filter(
    (cell) =>
      cell.name === `02 Errors / Error / text / load / ${String(cell.width)} / Full content` ||
      cell.name === wideHiddenError,
  )
  const readySteps = owned.filter((cell) =>
    cell.width === wide
      ? cell.name === wideHiddenReady || cell.name === wideBesideReady
      : cell.name === `01 Normal / Sidebar ${String(cell.width)} / 03 text / Full content`,
  )
  const navigationError = owned.find(
    (cell) =>
      cell.name === `02 Errors / Error / text / navigation-only / ${String(wide)} / Full content`,
  )
  const matched = new Set([
    ...firstOutline,
    ...secondOutline,
    ...pending,
    ...stepError,
    ...readySteps,
  ])
  if (navigationError) matched.add(navigationError)
  for (const cell of owned) {
    if (matched.has(cell)) continue
    ctx.block(
      cell,
      'No separable state mapped to this exact verified board; no other width or outline state substituted.',
    )
  }
  return {
    firstOutline,
    secondOutline,
    pending,
    stepError,
    readySteps,
    navigationError,
    hasTargets: matched.size > 0,
  }
}

/**
 * Collect only the outstanding reading boards through a single visit to the native program.
 * The wide hidden and beside boards each require their own layout. A typed material refusal is
 * not evidence that the underlying step is missing.
 * @param ctx - Owned Russian fixture capture page, starting in My Learning.
 */
export async function captureReadingDesign(ctx: DesignContext) {
  const { panel } = ctx
  const {
    firstOutline,
    secondOutline,
    pending,
    stepError,
    readySteps,
    navigationError,
    hasTargets,
  } = readingCells(ctx)
  if (!hasTargets) return
  const selectFirst = await openPythonProgram(panel)
  await capturePending(ctx, pending, selectFirst)
  await readyHeading(panel, firstMaterial)
  await captureReadySteps(ctx, readySteps)
  const issued = readySteps.some((cell) => cell.width === 640)
    ? await ordinaryImage(ctx)
    : undefined
  await captureOverlays(ctx, firstOutline, firstLesson)
  if (secondOutline.length > 0 || stepError.length > 0) {
    const { outline, stepFailure } = readingLocators(panel)
    await setOutline(ctx, 640, 'overlay')
    await outline.getByRole('button', { name: secondLesson, exact: true }).click()
    await readyHeading(panel, secondMaterial)
    await captureOverlays(ctx, secondOutline, secondLesson)
    await setOutline(ctx, 640, 'overlay')
    const returnFirst = outline.getByRole('button', { name: firstLesson, exact: true })
    if (stepError.length > 0) {
      await captureStepError(ctx, stepError, returnFirst)
      if (navigationError) await stepFailure.getByRole('button', { name: retryName }).click()
    } else if (navigationError) await returnFirst.click()
  }
  if (navigationError) await captureNavigationError(ctx, navigationError)
  if (issued) await measureImageRetry(ctx, issued)
}
