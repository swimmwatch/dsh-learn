import { expect, type Locator, type Page, type Request, type Route } from '@playwright/test'

import {
  readingCourseKeys,
  readingCourseSlot,
  readingLessonSlot,
  readingModuleSlot,
  readingRecordId,
} from '../fixtures/sample-course/russian-reading-data.ts'
import { checkContrast, resizePane } from './library-appearance.ts'
import type { DesignCell, DesignContext } from './russian-design-batch.ts'
import {
  armRussianDesignRead,
  exactRussianReadAddress,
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
const wrappingLesson = '2.5 Когда асинхронность не помогает'
const asyncModule = '2. Основы асинхронного программирования'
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
const theoryLabel = /^(Теория · 0 баллов|Theory · 0 points)$/u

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

function matchesIssuedImage(page: Page, issued: URL, request: Request) {
  return (
    request.url() === issued.href &&
    request.method() === 'GET' &&
    request.resourceType() === 'image' &&
    request.redirectedFrom() === null &&
    request.serviceWorker() === null &&
    ownsImageFixture(page) &&
    request.frame() === page.mainFrame()
  )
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
  const decisions = [first, retry]
  const active = new Set<Promise<void>>()
  let requests = 0
  let closing = false
  let failed = false

  async function deliver(route: Route) {
    const request = route.request()
    if (closing || !matchesIssuedImage(page, issued, request)) return route.fallback()
    const decision = decisions[requests++]
    if (!decision) {
      failed = true
      return route.abort()
    }
    const refused = await decision.promise
    if (refused || !matchesIssuedImage(page, issued, request)) return route.abort()
    await route.continue()
  }

  const handler = async (route: Route) => {
    const delivery = deliver(route).catch(() => {
      // Do not let Playwright report raw route diagnostics with session/page details.
      failed = true
    })
    active.add(delivery)
    try {
      await delivery
    } finally {
      active.delete(delivery)
    }
  }
  await page.route(issued.href, handler).catch(() => {
    throw new Error('Could not register the exact fixture image GET')
  })
  return {
    requests: () => requests,
    refuse() {
      first.resolve(true)
    },
    load() {
      retry.resolve(false)
    },
    async close() {
      // Stop acquiring holds before releasing both decisions, including an unseen Retry.
      closing = true
      first.resolve(false)
      retry.resolve(false)
      while (active.size > 0) await Promise.all(active)
      await page.unroute(issued.href, handler).catch(() => {
        throw new Error('Could not remove the exact fixture image GET handler')
      })
      if (failed)
        throw new Error('The exact fixture image GET did not follow its controlled delivery')
    },
  }
}

async function decodedImageSize(image: Locator) {
  await expect(image).toBeVisible()
  const size = await image.evaluate((img: HTMLImageElement) => ({
    width: img.naturalWidth,
    height: img.naturalHeight,
  }))
  expect(size.width).toBeGreaterThan(0)
  expect(size.height).toBeGreaterThan(0)
  return size
}

async function ordinaryImage(ctx: DesignContext) {
  // The unmodified fixture must load before any routing. Decoding only proves eventual dimensions.
  await setOutline(ctx, 640, 'closed')
  await retainedImageContext(ctx, true)
  const image = ctx.panel.getByRole('img', { name: imageAlt, exact: true })
  const decoded = await decodedImageSize(image)
  const src = await image.getAttribute('src')
  const prefix = `/dsh-learn/files/${courseAddress.courseId}/`
  const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/u
  if (!ownsImageFixture(ctx.page) || !src?.startsWith(prefix))
    throw new Error('Image scenario requires a file issued to the exact fixture course')
  if (!uuid.test(src.slice(prefix.length))) throw new Error('Unexpected issued fixture file ID')
  return { issued: new URL(src, imageOrigin), decoded, geometry: await imageGeometry(ctx.panel) }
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
      theory: box('.dsh-learn-step-theory'),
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
  await expect(material.getByText(theoryLabel)).toBeVisible()
  const next = material.getByRole('button', { name: /^(Следующий шаг|Next step)$/u })
  await expect(next).toBeVisible()
  await expect(next).toBeEnabled()
  await expect(stepFailure).toHaveCount(0)
}

/**
 * T12 is a runtime witness, not a new design-board state. Measure unknown-size displacement
 * against this pane. The native Russian step ends with the figure; only theory and Next follow it.
 * @param ctx - Owned Russian layout capture phase.
 * @param ordinary - The unmodified, already decoded image and its baseline.
 */
async function measureImageRetry(
  ctx: DesignContext,
  ordinary: Awaited<ReturnType<typeof ordinaryImage>>,
) {
  const { issued } = ordinary
  const { page, panel, info } = ctx
  if (!ownsImageFixture(page)) throw new Error('Image control requires the owned Russian fixture')
  const { bar, ready } = readingLocators(panel)
  await bar.getByRole('button', { name: /^(Моё обучение|My Learning)$/u }).click()
  const open = await openPythonProgram(panel)
  const image = await armIssuedImage(page, issued)
  try {
    await open.click()
    await expect.poll(image.requests).toBe(1)
    await setOutline(ctx, 640, 'closed')
    await retainedImageContext(ctx, false)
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
    const reply = page.waitForResponse(
      (response) => matchesIssuedImage(page, issued, response.request()),
      { timeout: 5000 },
    )
    image.load()
    const response = await reply.catch(() => {
      throw new Error('No native reply for the exact fixture image Retry')
    })
    expect(response.ok()).toBe(true)
    await retainedImageContext(ctx, true)
    await expect(pending).toHaveCount(0)
    const decoded = await decodedImageSize(figure.getByRole('img', { name: imageAlt, exact: true }))
    expect(decoded).toEqual(ordinary.decoded)
    const loaded = await imageGeometry(panel)
    await info.attach('russian-image-t12', {
      contentType: 'application/json',
      body: JSON.stringify({
        file: 'native decoded SVG; exact authorized image GET first refused, then loaded',
        context:
          'unmodified step; native theory and Next below the image; no source or following prose',
        dimensions: 'unknown before load; native known-size case not witnessed',
        ordinary: { decoded: ordinary.decoded, geometry: ordinary.geometry },
        reserved,
        before,
        failed,
        duringRetry,
        loaded,
        theoryDisplacement: loaded.theory.top - duringRetry.theory.top,
        nextDisplacement: loaded.next.top - duringRetry.next.top,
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
      for (const region of ['theory', 'next'] as const) {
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
 * @param outline - The open, unmodified Russian outline at the exact sampled width.
 * @returns Label, row and scale geometry independent of the panel's scroll offset.
 */
async function outlineGeometry(outline: Locator) {
  /**
   * @param nav - Visible Russian outline.
   * @param names - Expected published labels, not positions in the DOM.
   * @param names.moduleName - Name of the module whose indentation and wrapping are sampled.
   * @param names.lessonName - Name of its long wrapping lesson.
   * @returns Geometry of the named rows and visible scales.
   */
  function measure(nav: Element, names: { moduleName: string; lessonName: string }) {
    const origin = nav.getBoundingClientRect()
    function box(row: Element) {
      const { x, y, width, height } = row.getBoundingClientRect()
      return { x: x - origin.x, y: y - origin.y, width, height }
    }
    /**
     * Compare actual text fragments with both the row and its nested label when present.
     * @param row - Row containing the visible label.
     * @param label - Text container, separate from the module chevron.
     * @returns Text indentation, line count and worst clipping overhang in CSS pixels.
     */
    function text(row: Element, label = row) {
      const range = document.createRange()
      const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT)
      const rects: DOMRect[] = []
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        range.selectNodeContents(node)
        rects.push(...Array.from(range.getClientRects()).filter(({ width }) => width > 0))
      }
      const left = rects[0]?.left
      if (left === undefined) throw new Error('Expected rendered outline label')
      // Check the label and row client boxes, not only the number of Range fragments.
      const overhang = Math.max(
        0,
        ...[row, label].flatMap((element) => {
          const box = element.getBoundingClientRect()
          const x = box.left + element.clientLeft
          const y = box.top + element.clientTop
          return rects.flatMap((rect) => [
            x - rect.left,
            rect.right - (x + element.clientWidth),
            y - rect.top,
            rect.bottom - (y + element.clientHeight),
          ])
        }),
      )
      return { left, lines: new Set(rects.map(({ top }) => Math.round(top))).size, overhang }
    }
    function scales(selector: string, vertical: boolean) {
      return Array.from(nav.querySelectorAll(selector), (track) => {
        const fill = track.firstElementChild
        if (!fill) throw new Error('Missing outline scale fill')
        const { width, height } = track.getBoundingClientRect()
        const measuredFill = fill.getBoundingClientRect()
        return { width, height, filled: vertical ? measuredFill.height : measuredFill.width }
      })
    }
    const title = [...nav.querySelectorAll('.dsh-learn-module-title')].find(
      (label) => label.textContent.trim() === names.moduleName,
    )
    const module = title?.closest('.dsh-learn-outline-module')
    const moduleRow = module?.querySelector('.dsh-learn-module-toggle')
    const lessons = module?.querySelectorAll('.dsh-learn-outline-lesson')
    if (!moduleRow || !title || !lessons) throw new Error('Expected the published module 2 rows')
    const longLesson = [...lessons].find((row) => row.textContent.trim() === names.lessonName)
    if (!longLesson) throw new Error('Expected the long published lesson in module 2')
    return {
      overflow: nav.scrollWidth - nav.clientWidth,
      module: text(moduleRow, title),
      rows: Array.from(
        nav.querySelectorAll('.dsh-learn-module-toggle, .dsh-learn-outline-lesson'),
        box,
      ),
      lessons: Array.from(lessons, (row) => text(row)),
      longLesson: text(longLesson),
      courseScales: scales('.dsh-learn-outline-progress > span', false),
      moduleScales: scales('.dsh-learn-module-progress', true),
    }
  }
  return outline.evaluate(measure, { moduleName: asyncModule, lessonName: wrappingLesson })
}

/**
 * Record real zero geometry and track paint separately from the board's filled illustration.
 * @param ctx - Installed reading pane with the ordinary program projection.
 * @param cell - The matching ready board and width.
 * @param lesson - The only lesson that should be current in the outline.
 */
async function recordReadyOutline(ctx: DesignContext, cell: DesignCell, lesson: string) {
  const { outline, bar, lesson: material } = readingLocators(ctx.panel)
  const pane = ctx.panel.locator('.dsh-learn-outline-pane')
  const paint = (node: Locator) =>
    node.evaluate((element) => getComputedStyle(element).backgroundColor)
  const tones = {
    outline: await paint(pane),
    strip: await paint(bar),
    material: await paint(material),
  }
  expect(tones.outline).not.toBe(tones.material)
  const pin = outline.getByRole('button', { name: 'Открепить оглавление курса' })
  if (cell.width === wide) await expect(pin).toBeEnabled()
  else {
    await expect(pin).toHaveCount(0)
    await expect(outline.locator('.dsh-learn-outline-heading > svg[aria-hidden]')).toBeVisible()
  }
  await expect(outline.getByText('Прогресс по курсу: 0%', { exact: true })).toBeVisible()
  const meters = outline.getByRole('meter')
  await expect(meters).toHaveCount(7)
  await expect(
    outline.getByRole('meter', { name: 'Прогресс по курсу', exact: true }),
  ).toHaveAttribute('aria-valuenow', '0')
  const geometry = await outlineGeometry(outline)
  expect(geometry.overflow).toBeLessThanOrEqual(1)
  expect(geometry.module.overhang).toBeLessThanOrEqual(1)
  expect(geometry.lessons).toHaveLength(6)
  for (const { left, overhang } of geometry.lessons) {
    expect(left).toBeGreaterThan(geometry.module.left)
    expect(overhang).toBeLessThanOrEqual(1)
  }
  if (cell.width === 300 || cell.width === wide) {
    expect(geometry.module.lines).toBeGreaterThan(1)
    expect(geometry.longLesson.lines).toBeGreaterThan(1)
  }
  expect(geometry.courseScales).toHaveLength(6)
  for (const { width, height, filled } of geometry.courseScales) {
    expect(height).toBeGreaterThan(0)
    expect(width).toBeGreaterThan(height)
    expect(filled).toBe(0)
  }
  expect(geometry.moduleScales).toHaveLength(6)
  for (const { width, height, filled } of geometry.moduleScales) {
    expect(width).toBeGreaterThan(0)
    expect(height).toBeGreaterThan(width)
    expect(filled).toBe(0)
  }
  const selected = outline.getByRole('button', { name: lesson, exact: true })
  await selected.press('Tab')
  await ctx.page.keyboard.press('Shift+Tab')
  await expect(selected).toBeFocused()
  expect(await outlineGeometry(outline)).toEqual(geometry)
  const contrast = await checkContrast(ctx.panel, 'outline')
  await ctx.info.attach(`russian-outline-zero-${cell.id}`, {
    contentType: 'application/json',
    body: JSON.stringify({ geometry, tones, contrast }),
  })
}

/**
 * Measure the CSS paints on these flat rows, composited over their actual ancestors.
 * The shared outline contrast probe measures the current row and scales only and cannot sample
 * a different row or pointer state. Screenshot evidence remains separate from computed paint.
 * @param control - Module disclosure, peer lesson or current lesson.
 * @param state - The input state already produced with real pointer or keyboard events.
 * @returns Composited row color and ratios for the visible label and indicators.
 */
async function outlineRowPaint(
  control: Locator,
  state: 'rest' | 'hover' | 'active' | 'focus-visible',
) {
  const paint = await control.evaluate((row, input) => {
    const label = row.querySelector('.dsh-learn-module-title') ?? row
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const painter = canvas.getContext('2d')
    if (!painter) throw new Error('Cannot measure outline row paint')
    const context = painter

    function stack(node: Element | null): string[] {
      if (!node) return []
      const css = getComputedStyle(node)
      if (css.backgroundImage !== 'none' || css.opacity !== '1' || css.mixBlendMode !== 'normal')
        throw new Error('Expected flat outline row paint')
      return [...stack(node.parentElement), css.backgroundColor]
    }
    function swatch(colors: string[]) {
      context.clearRect(0, 0, 1, 1)
      for (const color of colors) {
        context.fillStyle = color
        context.fillRect(0, 0, 1, 1)
      }
      const { data } = context.getImageData(0, 0, 1, 1)
      const [r = 0, g = 0, b = 0, alpha] = data
      if (alpha !== 255) throw new Error('Outline row backdrop is not opaque')
      return [r, g, b] as const
    }
    function luminance([r, g, b]: ReturnType<typeof swatch>) {
      const channel = (value: number) => {
        const code = value / 255
        return code <= 0.04045 ? code / 12.92 : ((code + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
    }
    function contrast(ink: string, surface: string[]) {
      const foreground = luminance(swatch([...surface, ink]))
      const background = luminance(swatch(surface))
      return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)
    }

    const background = stack(row)
    const labelRatio = contrast(getComputedStyle(label).color, stack(label))
    const ratios = [{ role: 'label', ratio: labelRatio, min: 4.5 }]
    if (row.hasAttribute('aria-current')) {
      const indicator = getComputedStyle(row, '::after')
      if (indicator.content === 'none' || parseFloat(indicator.borderInlineEndWidth) <= 0)
        throw new Error('Expected a painted current lesson triangle')
      ratios.push({
        role: 'current indicator',
        ratio: contrast(indicator.borderInlineEndColor, background),
        min: 3,
      })
    }
    function focusColor(css: CSSStyleDeclaration) {
      if (
        css.outlineStyle !== 'solid' ||
        parseFloat(css.outlineWidth) <= 0 ||
        parseFloat(css.outlineOffset) < 0
      )
        throw new Error('Expected a visible outer outline focus ring')
      return css.outlineColor
    }
    if (input === 'focus-visible') {
      ratios.push({
        role: 'focus ring',
        ratio: contrast(focusColor(getComputedStyle(row)), stack(row.parentElement)),
        min: 3,
      })
    }
    const active = input === 'rest' ? !row.matches(':hover, :active') : row.matches(`:${input}`)
    return { active, background: swatch(background), ratios }
  }, state)
  expect(paint.active, `outline row ${state}`).toBe(true)
  for (const { role, ratio, min } of paint.ratios)
    expect(ratio, `${state} ${role}`).toBeGreaterThanOrEqual(min)
  return paint
}

/**
 * Sample real input without activation so the same rows can be compared before, during and after.
 * @param ctx - Installed Russian outline, with the first lesson current at 640 px.
 * @param outline - The open ready outline.
 * @param control - The row that receives the pointer and keyboard.
 * @param name - The observation's stable artifact label.
 */
async function recordOutlineRowInput(
  ctx: DesignContext,
  outline: Locator,
  control: Locator,
  name: string,
) {
  await ctx.page.mouse.move(0, 0)
  const geometry = async () => ({
    origin: await outline.boundingBox(),
    rows: await outlineGeometry(outline),
  })
  const neutral = await geometry()
  const rest = await outlineRowPaint(control, 'rest')
  const capture = async (state: string, scope = control) => {
    expect(await geometry(), `${name} ${state} geometry`).toEqual(neutral)
    await scope.screenshot({
      path: ctx.info.outputPath(`outline-${name}-${state}.png`),
      scale: 'css',
    })
  }
  await control.hover()
  const hover = await outlineRowPaint(control, 'hover')
  expect(hover.background).not.toEqual(rest.background)
  await capture('hover')
  await ctx.page.mouse.down()
  let pressed: Awaited<ReturnType<typeof outlineRowPaint>>
  try {
    pressed = await outlineRowPaint(control, 'active')
    expect(pressed.background).not.toEqual(hover.background)
    expect(pressed.background).not.toEqual(rest.background)
    expect(await control.evaluate((row) => row.matches(':focus-visible'))).toBe(false)
    await capture('pressed')
  } finally {
    // Do not select another lesson or fold the module while measuring paint.
    await ctx.page.mouse.move(0, 0)
    await ctx.page.mouse.up()
  }
  expect(await outlineRowPaint(control, 'rest')).toEqual(rest)
  expect(await geometry()).toEqual(neutral)

  await control.press('Tab')
  await ctx.page.keyboard.press('Shift+Tab')
  await expect(control).toBeFocused()
  const focus = await outlineRowPaint(control, 'focus-visible')
  await capture('keyboard', ctx.panel)
  await ctx.info.attach(`russian-outline-${name}-input`, {
    contentType: 'application/json',
    body: JSON.stringify({ rest, hover, pressed, focus, geometry: neutral }),
  })
}

async function checkOutlineInput(ctx: DesignContext) {
  const { outline } = readingLocators(ctx.panel)
  // The collapsed current module adds status text to the button, not to its title.
  const module = outline.locator('.dsh-learn-module-toggle[role="button"]').filter({
    has: ctx.page.getByText(asyncModule, { exact: true }),
  })
  const peer = outline.getByRole('button', { name: secondLesson, exact: true })
  const current = outline.getByRole('button', { name: firstLesson, exact: true })
  await recordOutlineRowInput(ctx, outline, module, 'module')
  await recordOutlineRowInput(ctx, outline, peer, 'lesson')
  await recordOutlineRowInput(ctx, outline, current, 'selected-lesson')
  const neutral = await outlineGeometry(outline)
  await module.click()
  await expect(module).toHaveAttribute('aria-expanded', 'false')
  await expect(peer).toHaveCount(0)
  expect(await module.evaluate((node) => node.matches(':focus-visible'))).toBe(false)
  await module.press('Space')
  await expect(module).toHaveAttribute('aria-expanded', 'true')
  await selectedOutlineLesson(outline, firstLesson)
  expect(await outlineGeometry(outline)).toEqual(neutral)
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

function wideMaterialGeometry(material: Locator) {
  return material.evaluate((node) => {
    const panel = node.closest('.dsh-learn-library')
    const title = node.parentElement?.querySelector('.dsh-learn-lesson-summary h2')
    if (!panel || !title) throw new Error('Expected the lesson title and material inside Learn')
    const pane = panel.getBoundingClientRect()
    const { x, y, width } = node.getBoundingClientRect()
    const css = getComputedStyle(node)
    return {
      paneWidth: pane.width,
      x: x - pane.x,
      y: y - pane.y + panel.scrollTop,
      width,
      insets: css.padding,
      materialStart: x + parseFloat(css.paddingInlineStart) - pane.x,
      lessonTitleStart: title.getBoundingClientRect().left - pane.x,
    }
  })
}

type MaterialState = 'held' | 'ready' | 'refused'
type MaterialLayout = 'beside' | 'closed'
type MaterialSample = {
  state: MaterialState
  geometry: Awaited<ReturnType<typeof wideMaterialGeometry>>
}

/**
 * Compare only existing 1440 board matches within each outline layout, before capture resizes.
 * The region may grow with ready content; only its position, width and insets must stay fixed.
 * @param ctx - Native reading pane and evidence output shared by the three capture phases.
 * @returns A recorder for the current matching cell without additional navigation or resizing.
 */
function compareWideMaterial(ctx: DesignContext) {
  const first = new Map<MaterialLayout, MaterialSample>()
  return async (cell: DesignCell, layout: MaterialLayout, state: MaterialState) => {
    if (cell.width !== wide) return
    const { material } = readingLocators(ctx.panel)
    await expect(material).toBeVisible()
    const geometry = await wideMaterialGeometry(material)
    expect(geometry.paneWidth).toBe(wide)
    if (layout === 'closed')
      expect(geometry.lessonTitleStart, `1440 hidden: ${state}`).toBeCloseTo(
        geometry.materialStart,
        0,
      )
    const former = first.get(layout)
    if (!former) first.set(layout, { state, geometry })
    await ctx.info.attach(`russian-material-geometry-${cell.id}`, {
      contentType: 'application/json',
      body: JSON.stringify({ state, layout, geometry }),
    })
    if (former)
      expect(geometry, `1440 ${layout}: ${state} vs ${former.state}`).toEqual(former.geometry)
  }
}

type CheckWideMaterial = ReturnType<typeof compareWideMaterial>

/**
 * One real acknowledged response supplies all pending states and then the original material.
 * Toggling the wide outline only changes the layout; it does not dispatch a substitute read.
 * @param ctx - Capture scope with the verified pending board originals.
 * @param cells - Actual closed, beside and hidden-outline pending boards.
 * @param select - The first published lesson control on the native Python program page.
 * @param checkMaterial - The matching ready/held/refused geometry recorder.
 */
async function capturePending(
  ctx: DesignContext,
  cells: readonly DesignCell[],
  select: Locator,
  checkMaterial: CheckWideMaterial,
) {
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
      const layout = beside ? 'beside' : 'closed'
      await setOutline(ctx, cell.width, layout)
      await firstStepSelected(panel)
      if (beside) await selectedOutlineLesson(outline, firstLesson)
      await expect(skeleton).toBeVisible()
      await expect(ready).toHaveCount(0)
      await expect(stepFailure).toHaveCount(0)
      await checkMaterial(cell, layout, 'held')
      await ctx.capture(cell, {
        state: `2.1 step 1 material pending, outline ${layout}`,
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
    await recordReadyOutline(ctx, cell, lesson)
    if (cell.width === 640 && lesson === firstLesson) await checkOutlineInput(ctx)
  }
}

/**
 * Capture the native ready material, with a separate current-marker hover sample at 640 px.
 * @param ctx - Owned reading pane and capture helpers.
 * @param cells - Selected boards of the already visible lesson and step.
 * @param checkMaterial - The matching ready/held/refused geometry recorder.
 */
async function captureReadySteps(
  ctx: DesignContext,
  cells: readonly DesignCell[],
  checkMaterial: CheckWideMaterial,
) {
  for (const cell of cells) {
    const layout = cell.name === wideBesideReady ? 'beside' : 'closed'
    await setOutline(ctx, cell.width, layout)
    await firstStepSelected(ctx.panel)
    await readyHeading(ctx.panel, firstMaterial)
    if (layout === 'beside')
      await selectedOutlineLesson(readingLocators(ctx.panel).outline, firstLesson)
    await checkMaterial(cell, layout, 'ready')
    await ctx.capture(cell, {
      state: `2.1 step 1 material ready, outline ${layout}`,
      source: 'native',
      qualifier: 'Exact published first step. Native step completions and score are unmodified.',
    })
    if (layout === 'beside') await recordReadyOutline(ctx, cell, firstLesson)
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
 * Check composition on the material surface, not the SDK's own control paint.
 * @param failure - The local material failure, independent of the outline.
 * @param width - Actual board width, including the 300 px multiline heading.
 */
async function checkStepError(failure: Locator, width: number) {
  const alert = failure.getByRole('alert')
  const heading = alert.getByRole('heading', { name: 'Не удалось загрузить шаг', exact: true })
  const hint = alert.getByText(
    'Материал пока недоступен. Повторите загрузку или вернитесь к программе. Подтверждённые результаты курса не изменились.',
    { exact: true },
  )
  const retry = failure.getByRole('button', { name: 'Повторить загрузку', exact: true })
  await expect(heading).toBeVisible()
  await expect(retry).toBeEnabled()
  await expect(
    failure.getByRole('button', { name: 'Вернуться к программе', exact: true }),
  ).toBeVisible()
  await expect(failure).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  const [headingBox, hintBox, retryBox] = await Promise.all([
    heading.boundingBox(),
    hint.boundingBox(),
    retry.boundingBox(),
  ])
  if (!headingBox || !hintBox || !retryBox) throw new Error('Missing material error geometry')
  expect(hintBox.x).toBeCloseTo(headingBox.x, 0)
  expect(retryBox.x).toBeCloseTo(hintBox.x, 0)
  expect(hintBox.y - headingBox.y - headingBox.height).toBeGreaterThanOrEqual(16)
  expect(retryBox.y - hintBox.y - hintBox.height).toBeGreaterThanOrEqual(16)
  const firstLineInset = await heading.locator('svg').evaluate((icon) => {
    const title = icon.nextElementSibling
    if (!title) throw new Error('Missing material error title text')
    const range = document.createRange()
    range.selectNodeContents(title)
    const { right } = icon.getBoundingClientRect()
    return [...range.getClientRects()]
      .filter(({ width }) => width > 0)
      .map(({ left }) => left - right)
  })
  const [first, ...wrapped] = firstLineInset
  if (first === undefined) throw new Error('Missing material error title line')
  expect(first).toBeGreaterThanOrEqual(8)
  if (width === 300) expect(wrapped.length).toBeGreaterThan(0)
  for (const inset of wrapped) expect(inset).toBeCloseTo(first, 0)
}

/**
 * Refuse the first step from a different selected lesson: a background reread of ready material
 * would retain that material and could not establish the foreground load-error board.
 * @param ctx - Capture scope with the verified load error originals.
 * @param cells - Narrow material errors and both wide outline variants.
 * @param select - The exact lesson 2.1 row in the open overlay of lesson 2.2.
 * @param checkMaterial - The matching ready/held/refused geometry recorder.
 */
async function captureStepError(
  ctx: DesignContext,
  cells: readonly DesignCell[],
  select: Locator,
  checkMaterial: CheckWideMaterial,
) {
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
      await checkStepError(stepFailure, cell.width)
      await expect(ready).toHaveCount(0)
      await expect(skeleton).toHaveCount(0)
      if (beside) await selectedOutlineLesson(outline, firstLesson)
      await checkMaterial(cell, layout, 'refused')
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
 * Keep the original material and Next while the exact successful outline reply is held.
 * @param ctx - Owned page on the captured wide outline-only error.
 */
async function retryOutline(ctx: DesignContext) {
  const { page, panel, info } = ctx
  const { material, outline } = readingLocators(panel)
  const failed = outline.locator('.dsh-learn-outline-failure')
  const retry = failed.getByRole('button', { name: retryName })
  const next = material.getByRole('button', { name: /^(Следующий шаг|Next step)$/u, exact: true })
  const completed = panel.getByText(/^Шаги: 0\/6$/u)
  const points = panel.getByText(/^Баллы: 0\/0$/u)
  const retained = await next.evaluateHandle((button) => {
    const body = button.closest('.dsh-learn-step-material')?.querySelector('.dsh-learn-step-blocks')
    if (!body) throw new Error('Expected the original material beside the outline failure')
    return (matched: Element) => matched === button && body.isConnected && body.checkVisibility()
  })
  const expectRetained = async () => {
    await expect(completed).toBeVisible()
    await expect(points).toBeVisible()
    await expect(next).toBeVisible()
    await expect(next).toBeEnabled()
    expect(await next.evaluate((node, retained) => retained(node), retained)).toBe(true)
  }
  try {
    const hold = await armRussianDesignRead(
      page,
      'getProgram',
      (input) => exactRussianReadAddress(input, courseAddress),
      'hold',
    )
    let programRequests = 0
    let stepRequests = 0
    const observeRead = (request: Request) => {
      if (unaryAddress(request, 'getProgram')) programRequests++
      if (unaryAddress(request, 'getStep')) stepRequests++
    }
    page.on('request', observeRead)
    try {
      await expectRetained()
      await retry.click()
      await expect.poll(hold.seen, { message: 'Native outline Retry response was held' }).toBe(true)
      await expect(retry).toBeDisabled()
      await firstStepSelected(panel)
      await expectRetained()
      hold.release()
      await expect(failed).toHaveCount(0)
      await selectedOutlineLesson(outline, firstLesson)
      await firstStepSelected(panel)
      await readyHeading(panel, firstMaterial)
      await expectRetained()
      expect(programRequests).toBe(1)
      expect(stepRequests).toBe(0)
      await info.attach('russian-design-outline-retry', {
        contentType: 'application/json',
        body: JSON.stringify({
          nativeProgramReply: true,
          programRequests,
          stepRequests,
          retainedMaterialVisible: true,
          retainedNextVisibleAndEnabled: true,
        }),
      })
    } finally {
      page.off('request', observeRead)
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
  const checkMaterial = compareWideMaterial(ctx)
  const selectFirst = await openPythonProgram(panel)
  await capturePending(ctx, pending, selectFirst, checkMaterial)
  await readyHeading(panel, firstMaterial)
  await captureReadySteps(ctx, readySteps, checkMaterial)
  const ordinary = readySteps.some((cell) => cell.width === 640)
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
      await captureStepError(ctx, stepError, returnFirst, checkMaterial)
      if (navigationError) await stepFailure.getByRole('button', { name: retryName }).click()
    } else if (navigationError) await returnFirst.click()
  }
  if (navigationError) await captureNavigationError(ctx, navigationError)
  if (ordinary) await measureImageRetry(ctx, ordinary)
}
