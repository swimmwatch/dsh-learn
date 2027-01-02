import { writeFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'

import {
  expect,
  type Locator,
  type Page,
  type Request,
  type Route,
  test,
  type TestInfo,
} from '@playwright/test'
import axe from 'axe-core'

import { RUSSIAN_DESIGN_BATCH, russianReadingPort } from '../../scripts/stand/browser-safety.ts'
import { NATIVE_MATERIAL_ONLY } from '../../scripts/stand/layout.ts'
import {
  asyncSingleChoiceHeading,
  asyncTextExercise,
  readingCourseKeys,
  readingCourseSlot,
  readingLessonSlot,
  readingModuleSlot,
  readingRecordId,
} from '../fixtures/sample-course/russian-reading-data.ts'
import {
  checkAxe,
  checkContrast,
  cssDurationMs,
  resizePane,
  transitionFrame,
} from './library-appearance.ts'
import type { DesignCell, DesignContext } from './russian-design-batch.ts'
import { NARROW_OUTLINE_RECOVERY } from './russian-design-cells.ts'
import {
  admitRetainedTraffic,
  armRussianChoiceLoss,
  armRussianDesignRead,
  controlNextRead,
  exactNativeReadingWrite,
  exactRussianReadAddress,
  finishRetainedAction,
  type NativeReadingWrite,
  projectRussianLibraryTrack,
  projectRussianOutline,
  readChoiceLossStep,
  responseField,
  retainedLearnReads,
  retainedTraffic,
  retainedUnexpectedCategory,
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
const synchronousCodeComment = '# Simulate a blocking network call'
const outlineName = /^(Оглавление курса|Course outline)$/u
const retryName = /^(Повторить загрузку|Retry loading)$/u
const wide = 1440
const wideBesideReady = '01 Normal / S3 — Текстовый шаг / Full content'
const wideHiddenReady = '01 Normal / S3 — Текстовый шаг — Программа скрыта / Full content'
const wideHiddenError = `02 Errors / Error / text / load / ${String(wide)} / program hidden / Full content`
const theoryLabel = /^(Теория · 0 баллов|Theory · 0 points)$/u
export const LEGACY_IMAGE_WITNESS = 'legacy-image'
export const POPULATED_OUTLINE_ONLY = 'populated-outline-only'
export const NATIVE_CHOICE_WITNESS = 'dsl21-native-choice'
const populatedOutlineWitness = 'populated-outline'
const russianImage = {
  course: 'Python: от основ к практике',
  ...courseAddress,
  lesson: firstLesson,
  heading: firstMaterial,
  alt: 'Три ожидания последовательно и одновременно',
  caption: 'Сверху — по очереди, снизу — с перекрытием.',
}
const legacyImage = {
  course: 'Маршрут по кварталу',
  courseId: 'f5b0d12e-bc67-4a81-b800-000000000100',
  lesson: '1.1 Чтение схемы',
  heading: 'Start here: Север и масштаб',
  alt: 'Схема пути с двумя поворотами',
  caption: 'От библиотеки к парку',
  source:
    /^Полевые заметки: первая редакция · (?:Версия 1 · Более ранняя версия|Version 1 · Earlier version)$/u,
  following: 'Дополнение модели: проверьте обходной путь.',
}
type FixtureImage = typeof russianImage & { source?: RegExp; following?: string }

async function readingReceipt(info: TestInfo, name: string, value: unknown) {
  const path = info.outputPath(`${name}.json`)
  writeFileSync(path, JSON.stringify(value, null, 2), { mode: 0o600, flag: 'wx' })
  await info.attach(name, { contentType: 'application/json', path })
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

async function openFixtureProgram(panel: Locator, fixture: FixtureImage = russianImage) {
  await panel.getByRole('button', { name: /^(Все курсы|All Courses)$/u }).click()
  await panel.getByRole('button', { name: fixture.course, exact: true }).click()
  if (fixture === russianImage) {
    await expect(
      panel.locator('[data-dsh-learn-about-details]').getByRole('heading', {
        name: /^(Темы курса|Course Topics)$/u,
      }),
    ).toBeVisible()
  }
  await panel
    .locator('.dsh-learn-about-nav')
    .getByRole('button', { name: /^(Содержание|Content)$/u })
    .click()
  const lessonName = fixture.lesson.replaceAll(/[.*+?^${}()|[\]\\]/gu, '\\$&')
  return panel
    .locator('.dsh-learn-program-lessons')
    .getByRole('button', { name: new RegExp(`^${lessonName}(?: |$)`, 'u') })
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

/** @returns The same validated loopback origin as the batch sign-in and unary reads. */
function imageOrigin() {
  return `http://127.0.0.1:${String(russianReadingPort(process.env))}`
}

function ownsImageFixture(page: Page) {
  const url = new URL(page.url())
  return (
    process.env.DSH_LEARN_STEP6_CONTINUE_READING === RUSSIAN_DESIGN_BATCH &&
    url.origin === imageOrigin() &&
    !url.username &&
    !url.password &&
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
 * @param src - The image source issued in the exact fixture's native document.
 * @param fixture - The expected course owner of the file.
 * @returns The exact same-origin course file address, if accepted.
 */
export function fixtureFile(src: string | null, fixture: Pick<FixtureImage, 'courseId'>) {
  if (!src) return undefined
  const origin = imageOrigin()
  const url = new URL(src, origin)
  if (url.origin !== origin || url.username || url.password || url.search || url.hash)
    return undefined
  const prefix = `/dsh-learn/files/${fixture.courseId}/`
  const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/u
  if (!url.pathname.startsWith(prefix)) return undefined
  if (uuid.test(url.pathname.slice(prefix.length))) return url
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

async function ordinaryImage(ctx: DesignContext, fixture: FixtureImage = russianImage) {
  // The unmodified fixture must load before any routing. Decoding only proves eventual dimensions.
  await setOutline(ctx, 640, 'closed')
  await retainedImageContext(ctx, fixture, true)
  const image = ctx.panel.getByRole('img', { name: fixture.alt, exact: true })
  const decoded = await decodedImageSize(image)
  const src = await image.getAttribute('src')
  const issued = fixtureFile(src, fixture)
  if (!ownsImageFixture(ctx.page) || !issued)
    throw new Error('Image scenario requires a file issued to the exact fixture course')
  return { issued, decoded, geometry: await imageGeometry(ctx.panel, fixture.following) }
}

/**
 * Measure content offsets in the scrollport without mistaking scroll anchoring for reflow.
 * @param panel - The same visible pane across all image states.
 * @param following - Exact following prose present in the rich fixture only.
 * @returns Content-relative edges plus the actual scroll offset.
 */
function imageGeometry(panel: Locator, following?: string) {
  return panel.evaluate((node, following) => {
    const pane = node.getBoundingClientRect()
    function box(region: Element | null | undefined) {
      if (!region?.checkVisibility()) throw new Error('Expected visible geometry region')
      const { x, y, width, height } = region.getBoundingClientRect()
      return { x: x - pane.x, top: y - pane.y + node.scrollTop, width, height }
    }
    const sample = (selector: string) => box(node.querySelector(selector))
    const figure = node.querySelector('.dsh-learn-step-image')
    const source = figure?.nextElementSibling
    const prose = [...node.querySelectorAll('.dsh-learn-step-blocks p')].find(
      (paragraph) => paragraph.textContent === following,
    )
    return {
      scrollTop: node.scrollTop,
      scrollLeft: node.scrollLeft,
      shared: {
        width: pane.width,
        bar: sample('.dsh-learn-reading-bar'),
        summary: sample('.dsh-learn-lesson-summary'),
        prose: sample('.dsh-learn-step-blocks :is(h1, h2, h3, h4, h5, h6)'),
      },
      figure: box(figure),
      following: following === null ? [] : [box(source), box(prose)],
      theory: sample('.dsh-learn-step-theory'),
      next: sample('.dsh-learn-step-next button'),
    }
  }, following ?? null)
}

function fixtureFigure(ready: Locator | Page, fixture: FixtureImage) {
  return ready.getByRole('figure').filter({ hasText: fixture.caption })
}

/**
 * Assert retained native material while the image itself cannot be rendered.
 * @param ctx - Owned pane with the selected reading copy.
 * @param fixture - Exact labels and optional context of this fixture's figure.
 * @param exposedImage - Whether the decoded image should participate in accessibility.
 */
async function retainedImageContext(
  ctx: DesignContext,
  fixture: FixtureImage,
  exposedImage: boolean,
) {
  const { ready, material, stepFailure } = readingLocators(ctx.panel)
  const figure = fixtureFigure(ready, fixture)
  await readyHeading(ctx.panel, fixture.heading)
  await expect(figure.getByText(fixture.caption, { exact: true })).toBeVisible()
  await expect(figure.getByText(fixture.alt, { exact: true })).toBeVisible()
  await expect(figure.getByRole('img', { name: fixture.alt, exact: true })).toHaveCount(
    exposedImage ? 1 : 0,
  )
  if (fixture.source) {
    const block = ready.locator(':scope > div').filter({ has: fixtureFigure(ctx.page, fixture) })
    const list = block.getByRole('list', { name: /^(Источники|Sources)$/u })
    const chip = list.getByRole('button', { name: fixture.source })
    await expect(chip).toBeVisible()
    await expect(chip).toBeEnabled()
  }
  if (fixture.following)
    await expect(ready.getByText(fixture.following, { exact: true })).toBeVisible()
  await expect(material.getByText(theoryLabel)).toBeVisible()
  const next = material.getByRole('button', { name: /^(Следующий шаг|Next step)$/u })
  await expect(next).toBeVisible()
  await expect(next).toBeEnabled()
  await expect(stepFailure).toHaveCount(0)
}

type ImageGeometry = Awaited<ReturnType<typeof imageGeometry>>

function belowImage(geometry: ImageGeometry) {
  return [...geometry.following, geometry.theory, geometry.next]
}

function expectRetainedImageGeometry(before: ImageGeometry, sample: ImageGeometry, growth: number) {
  const retained = belowImage(sample)
  for (const [index, original] of belowImage(before).entries()) {
    const region = retained[index]
    if (!region) throw new Error('Missing retained region below the image')
    expect(Math.abs(region.top - original.top - growth)).toBeLessThan(1)
    expect({ ...region, top: original.top }).toEqual(original)
  }
}

async function expectSameImage(figure: Locator, fixture: FixtureImage, issued: URL) {
  const image = figure.locator('img')
  await expect(image).toHaveAttribute('alt', fixture.alt)
  const src = fixtureFile(await image.getAttribute('src'), fixture)
  expect(src?.href === issued.href, 'The same native image URL and alt are retained').toBe(true)
}

/**
 * T12 is a runtime witness, not a new design-board state. Measure unknown-size displacement
 * against this pane; only the separately started legacy fixture has a source and following prose.
 * @param ctx - Owned Russian layout capture phase.
 * @param ordinary - The unmodified, already decoded image and its baseline.
 * @param fixture - The same fixture selected again from the native course list.
 */
async function measureImageRetry(
  ctx: DesignContext,
  ordinary: Awaited<ReturnType<typeof ordinaryImage>>,
  fixture: FixtureImage = russianImage,
) {
  const { issued } = ordinary
  const { page, panel } = ctx
  if (!ownsImageFixture(page)) throw new Error('Image control requires the owned Russian fixture')
  const { bar, ready } = readingLocators(panel)
  await bar.getByRole('button', { name: /^(Моё обучение|My Learning)$/u }).click()
  const open = await openFixtureProgram(panel, fixture)
  const image = await armIssuedImage(page, issued)
  try {
    await open.click()
    await expect.poll(image.requests).toBe(1)
    await setOutline(ctx, 640, 'closed')
    await retainedImageContext(ctx, fixture, false)
    const figure = fixtureFigure(ready, fixture)
    const pending = figure.getByRole('status')
    await expect(pending).toBeVisible()
    await expectSameImage(figure, fixture, issued)
    await figure.scrollIntoViewIfNeeded()
    const reserved = await pending.evaluate(
      (node) => node.parentElement?.getBoundingClientRect().height ?? 0,
    )
    expect(reserved).toBeGreaterThanOrEqual(48)
    expect(reserved).toBeLessThanOrEqual(160)
    const measure = () => imageGeometry(panel, fixture.following)
    const before = await measure()
    const [source, prose] = before.following
    if (fixture === legacyImage) {
      if (!source || !prose) throw new Error('Missing the legacy source and following prose')
      expect(source.top).toBeGreaterThanOrEqual(before.figure.top + before.figure.height)
      expect(prose.top).toBeGreaterThanOrEqual(source.top + source.height)
    }

    image.refuse()
    await expect(figure.getByRole('alert')).toBeVisible()
    await retainedImageContext(ctx, fixture, false)
    const retry = figure.getByRole('button', { name: /^(Повторить|Retry)$/u })
    await retry.focus()
    const failed = await measure()
    let rereads = 0
    const observeRead = (request: Request) => {
      if (
        unaryAddress(request, 'getStep') ||
        unaryAddress(request, 'getProgram') ||
        unaryAddress(request, 'getSource')
      )
        rereads++
    }
    page.on('request', observeRead)
    try {
      await finishImageRetry(ctx, fixture, retry, image, { ordinary, reserved, before, failed })
      expect(rereads, 'Local image Retry does not reread the outline, step, or source').toBe(0)
    } finally {
      page.off('request', observeRead)
    }
  } finally {
    await image.close()
  }
}

/**
 * Release the Retry only after recording the retained loading state. Compare content-relative
 * geometry so ordinary image growth does not mask unrelated movement in the reading pane.
 * @param ctx - Owned pane still on the same step after the controlled failure.
 * @param fixture - The exact fixture used to identify retained reading content.
 * @param retry - The local figure button receiving the keyboard action.
 * @param image - Exact same-page route and delivery controls.
 * @param baseline - Before and failed geometry plus the native decoded response dimensions.
 * @param baseline.ordinary - Decoded native dimensions and issued address before interception.
 * @param baseline.reserved - Vertical space reserved for the first pending image.
 * @param baseline.before - Layout with the first response held.
 * @param baseline.failed - Layout with the first response refused.
 */
async function finishImageRetry(
  ctx: DesignContext,
  fixture: FixtureImage,
  retry: Locator,
  image: Awaited<ReturnType<typeof armIssuedImage>>,
  baseline: {
    ordinary: Awaited<ReturnType<typeof ordinaryImage>>
    reserved: number
    before: ImageGeometry
    failed: ImageGeometry
  },
) {
  const { page, panel, info } = ctx
  const { ordinary, reserved, before, failed } = baseline
  const { issued } = ordinary
  const figure = fixtureFigure(readingLocators(panel).ready, fixture)
  const pending = figure.getByRole('status')
  await retry.press('Enter')
  await expect.poll(image.requests).toBe(2)
  await expect(figure).toBeFocused()
  await expect(pending).toBeVisible()
  await retainedImageContext(ctx, fixture, false)
  await expectSameImage(figure, fixture, issued)
  const duringRetry = await imageGeometry(panel, fixture.following)
  const reply = page.waitForResponse(
    (response) => matchesIssuedImage(page, issued, response.request()),
    { timeout: 5000 },
  )
  image.load()
  const response = await reply.catch(() => {
    throw new Error('No native reply for the exact fixture image Retry')
  })
  expect(response.ok()).toBe(true)
  await retainedImageContext(ctx, fixture, true)
  await expectSameImage(figure, fixture, issued)
  await expect(pending).toHaveCount(0)
  const decoded = await decodedImageSize(
    figure.getByRole('img', { name: fixture.alt, exact: true }),
  )
  expect(decoded).toEqual(ordinary.decoded)
  const loaded = await imageGeometry(panel, fixture.following)
  const rich = fixture === legacyImage
  await readingReceipt(info, rich ? 'legacy-image-t12' : 'russian-image-t12', {
    file: 'native decoded SVG; exact authorized image GET first refused, then loaded',
    context: rich
      ? 'unmodified legacy step; its exact native GET observed successful before control; image source, following prose, theory and Next retained'
      : 'unmodified step; native theory and Next below the image; no source or following prose',
    dimensions: 'unknown before load; native known-size case not witnessed',
    ordinary: { decoded: ordinary.decoded, geometry: ordinary.geometry },
    reserved,
    before,
    failed,
    duringRetry,
    loaded,
    theoryDisplacement: loaded.theory.top - duringRetry.theory.top,
    nextDisplacement: loaded.next.top - duringRetry.next.top,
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
    expectRetainedImageGeometry(before, sample, growth)
  }
  expect(duringRetry.scrollTop).toBe(failed.scrollTop)
  expect(image.requests()).toBe(2)
}

/**
 * The legacy fixture supplies an actual source on the image block and prose below it. Observe
 * the browser's own request and successful response before registering any image interception.
 * @param ctx - The existing owned reading phase on a separate unqualified sample start.
 */
async function witnessLegacyImage(ctx: DesignContext) {
  const { page, panel } = ctx
  if (!ownsImageFixture(page) || ctx.cells.length !== 0)
    throw new Error('Legacy evidence is separate from Russian design boards')
  const open = await openFixtureProgram(panel, legacyImage)
  const [response] = await Promise.all([
    page.waitForResponse(
      (response) => {
        const request = response.request()
        const url = fixtureFile(request.url(), legacyImage)
        return url !== undefined && matchesIssuedImage(page, url, request)
      },
      { timeout: 12_000 },
    ),
    open.click(),
  ]).catch(() => {
    throw new Error('The ordinary legacy lesson did not issue its native image GET')
  })
  expect(response.ok(), 'Ordinary legacy image GET succeeded before route control').toBe(true)
  const ordinary = await ordinaryImage(ctx, legacyImage)
  expect(response.url() === ordinary.issued.href, 'The GET and rendered legacy image match').toBe(
    true,
  )
  expect(ordinary.decoded).toEqual({ width: 120, height: 80 })
  await measureImageRetry(ctx, ordinary, legacyImage)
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
async function recordReadyOutline(
  ctx: DesignContext,
  cell: Pick<DesignCell, 'width' | 'id'>,
  lesson: string,
) {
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
  await readingReceipt(ctx.info, `russian-outline-zero-${cell.id}`, {
    source: 'native',
    geometry,
    tones,
    contrast,
  })
}

/**
 * Choose points inside the filled and empty parts of a single outline scale. Hit ownership
 * is diagnostic only: a transparent native splitter can own the event without owning the paint.
 * @param track - First horizontal or vertical progress track, already scrolled into view.
 * @param axis - The physical dimension along which this track should fill.
 * @returns Screen geometry, one small screenshot clip and the expected flat sRGB paints.
 */
function scaleSample(track: Locator, axis: 'width' | 'height') {
  return track.evaluate((node, axis) => {
    const fill = node.firstElementChild
    if (!fill?.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
      throw new Error('Expected a visible populated outline fill')
    const outer = node.getBoundingClientRect()
    const inner = fill.getBoundingClientRect()
    const x = Math.floor(outer.x)
    const y = Math.floor(outer.y)
    const clip = { x, y, width: Math.ceil(outer.right) - x, height: Math.ceil(outer.bottom) - y }
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const painter = canvas.getContext('2d')
    if (!painter) throw new Error('Cannot resolve outline colors in sRGB')
    const context = painter
    function paintLayers(element: Element | null): string[] {
      if (!element) return []
      return [...paintLayers(element.parentElement), getComputedStyle(element).backgroundColor]
    }
    function point(element: Element, screenX: number, screenY: number) {
      const pixel = { x: Math.floor(screenX), y: Math.floor(screenY) }
      const hit = document.elementFromPoint(pixel.x + 0.5, pixel.y + 0.5)
      const splitter = hit?.closest('div[data-side="rightbar"]')
      context.clearRect(0, 0, 1, 1)
      for (const layer of paintLayers(element)) {
        context.fillStyle = layer
        context.fillRect(0, 0, 1, 1)
      }
      const [red = 0, green = 0, blue = 0, alpha] = context.getImageData(0, 0, 1, 1).data
      if (alpha !== 255) throw new Error('Expected opaque composited outline paint')
      return {
        x: pixel.x - x,
        y: pixel.y - y,
        expected: [red, green, blue],
        hit: hit === element ? 'scale' : splitter ? 'native-splitter' : hit ? 'other' : 'none',
        pointerEvents: getComputedStyle(element).pointerEvents,
      }
    }
    const fillX = inner.x + inner.width / 2
    const fillY = inner.y + inner.height / 2
    const trackX = axis === 'width' ? outer.x + outer.width * 0.75 : fillX
    const trackY = axis === 'height' ? outer.y + outer.height * 0.75 : fillY
    return {
      clip,
      track: { width: outer.width, height: outer.height },
      fill: { width: inner.width, height: inner.height },
      points: [point(fill, fillX, fillY), point(node, trackX, trackY)],
    }
  }, axis)
}

/**
 * Decode the exact clipped compositor screenshot in the same page, with no DOM changes.
 * @param page - Owned browser page that made the screenshot.
 * @param png - Small PNG restricted to the track rectangle.
 * @param points - Coordinates relative to the integer screenshot clip.
 * @returns Pixel dimensions and sRGB color samples from the PNG bytes.
 */
function scalePixels(page: Page, png: Buffer, points: readonly { x: number; y: number }[]) {
  return page.evaluate(
    async ({ base64, points }) => {
      const bytes = Uint8Array.from(atob(base64), (byte) => byte.charCodeAt(0))
      const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
      try {
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
        const context = canvas.getContext('2d')
        if (!context) throw new Error('Cannot decode outline scale pixels')
        context.drawImage(bitmap, 0, 0)
        const colors = points.map(({ x, y }) => {
          if (x < 0 || y < 0 || x >= bitmap.width || y >= bitmap.height)
            throw new Error('Outline sample was clipped out of the viewport')
          return Array.from(context.getImageData(x, y, 1, 1).data)
        })
        return { width: bitmap.width, height: bitmap.height, colors }
      } finally {
        bitmap.close()
      }
    },
    { base64: png.toString('base64'), points },
  )
}

function scaleContrast(fill: readonly number[], track: readonly number[]) {
  const luminance = (pixel: readonly number[]) => {
    const [red = 0, green = 0, blue = 0] = pixel.slice(0, 3).map((value) => {
      const channel = value / 255
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue
  }
  const a = luminance(fill)
  const b = luminance(track)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

/**
 * Prove positive scale geometry and visible colors. A foreign event target alone cannot
 * pass or fail paint; foreground pixels must still be the computed fill and track colors.
 * @param ctx - Owned page and private evidence location.
 * @param track - Exact horizontal or vertical scale receiving the synthetic progress.
 * @param axis - The physical direction of the fill.
 * @returns Measured geometry, screenshot samples and their contrast ratio.
 */
async function populatedScale(ctx: DesignContext, track: Locator, axis: 'width' | 'height') {
  await track.scrollIntoViewIfNeeded()
  const measured = await scaleSample(track, axis)
  const across = axis === 'width' ? 'height' : 'width'
  const name = `russian-outline-${axis === 'width' ? 'horizontal' : 'vertical'}-paint`
  await readingReceipt(ctx.info, `${name}-geometry`, { source: 'synthetic', ...measured })
  expect(measured.track[axis]).toBeGreaterThan(measured.track[across])
  expect(measured.track[across]).toBeGreaterThan(0)
  expect(measured.fill[across]).toBeGreaterThan(0)
  expect(measured.fill[across]).toBeCloseTo(measured.track[across], 0)
  expect(measured.fill[axis]).toBeGreaterThan(0)
  expect(measured.fill[axis]).toBeCloseTo(measured.track[axis] / 2, 0)
  const { clip, points } = measured
  // Fail before capturing if a bad layout would turn this narrow crop into unrelated UI.
  expect(clip[axis]).toBeLessThanOrEqual(256)
  expect(clip[across]).toBeLessThanOrEqual(8)
  const path = ctx.info.outputPath(`${name}.png`)
  const png = await ctx.page.screenshot({ clip, scale: 'css' })
  writeFileSync(path, png, { mode: 0o600, flag: 'wx' })
  await ctx.info.attach(name, { contentType: 'image/png', path })
  const pixels = await scalePixels(ctx.page, png, points)
  const [fill, empty] = pixels.colors
  if (!fill || !empty) throw new Error('Missing raster samples for the outline fill and track')
  const ratio = scaleContrast(fill, empty)
  const result = { ...measured, pixels, ratio }
  await readingReceipt(ctx.info, name, { source: 'synthetic', ...result })
  expect(pixels.width).toBe(clip.width)
  expect(pixels.height).toBe(clip.height)
  for (const [index, color] of pixels.colors.entries()) {
    const sample = points[index]
    if (!sample) throw new Error('Missing expected outline paint sample')
    expect(color[3]).toBe(255)
    for (const [channel, expected] of sample.expected.entries()) {
      // The canvas and screenshot compositor can round a resolved CSS color differently.
      expect(
        Math.abs((color[channel] ?? -255) - expected),
        `${name} raster color channel`,
      ).toBeLessThanOrEqual(3)
    }
  }
  expect(ratio, `${name} raster fill against track`).toBeGreaterThanOrEqual(3)
  return result
}

async function reopenNativePythonStep(ctx: DesignContext) {
  const { panel } = ctx
  await readingLocators(panel)
    .bar.getByRole('button', { name: /^(Моё обучение|My Learning)$/u })
    .click()
  await selectNativePythonStep(panel)
}

async function selectNativePythonStep(panel: Locator) {
  const open = await openFixtureProgram(panel)
  await open.click()
  await readyHeading(panel, firstMaterial)
}

const exerciseAddress = {
  ...courseAddress,
  stepId: readingRecordId(readingLessonSlot(pythonModule, 1) + asyncTextExercise.index + 1),
}
type NativeRead = 'getProgram' | 'getStep' | 'getResumeTarget' | 'getPanelPreferences'

/**
 * @param page The owned Playwright page; observe requests and acknowledgements, never send them.
 * @param port The exact proved retained fixture port when using the appearance route.
 * @param onUnexpected Optional category-only observation for the retained appearance receipt.
 * @returns Scoped expectations for the next exact writes and readbacks on this page.
 */
function nativeReadingOperations(
  page: Page,
  port?: 43180,
  onUnexpected?: (category: ReturnType<typeof retainedUnexpectedCategory>) => void,
) {
  const expected: { operation: NativeReadingWrite; input: Record<string, unknown> }[] = []
  let unexpected = 0
  const reject = (path: string) => {
    unexpected++
    onUnexpected?.(retainedUnexpectedCategory(path))
  }
  const main = (request: Request) =>
    request.serviceWorker() === null && request.frame() === page.mainFrame()
  const consume = (request: Request, path: string) => {
    const index = expected.findIndex(({ operation: name, input }) => {
      if (path !== `/api/dsh-learn/${name}` || !main(request)) return false
      const address = unaryAddress(request, name, port)
      return address !== undefined && exactNativeReadingWrite(address.input, input)
    })
    if (index < 0) return false
    expected.splice(index, 1)
    return true
  }
  const observe = (request: Request) => {
    const { pathname } = new URL(request.url())
    if (pathname === '/api/session/create') {
      reject(pathname)
      return
    }
    const prefix = '/api/dsh-learn/'
    if (!pathname.startsWith(prefix)) return
    const operation = pathname.slice(prefix.length)
    if (retainedLearnReads.has(operation)) return
    if (!consume(request, pathname)) reject(pathname)
  }
  if (port === undefined) page.on('request', observe)
  let retainedAdmitted = false
  let revokedWrites = 0
  const revokeRetainedWrites = (seal: boolean) => {
    if (seal) retainedAdmitted = false
    revokedWrites += expected.length
    expected.length = 0
  }

  async function reply(
    operation: NativeRead | NativeReadingWrite,
    input?: Record<string, unknown>,
  ) {
    const response = await page
      .waitForResponse((response) => {
        const req = response.request()
        const address = unaryAddress(req, operation, port)
        if (!address || !main(req)) return false
        return input === undefined
          ? address.input === undefined
          : exactNativeReadingWrite(address.input, input)
      })
      .catch(() => undefined)
    if (!response?.ok()) throw new Error(`Missing native ${operation} acknowledgement`)
    const wire: unknown = await response.json().catch(() => undefined)
    const result = responseField(wire, 'result')
    if (responseField(result, 'ok') !== true) throw new Error(`Native ${operation} was refused`)
    return responseField(result, 'value')
  }
  const verifySettled = () => {
    expect(unexpected, 'No unplanned Learn operations in the native witness').toBe(0)
    expect(expected.length, 'All planned writes occurred at their exact address').toBe(0)
    expect(revokedWrites, 'No retained write expectation expired unconsumed').toBe(0)
  }
  return {
    reply,
    verifySettled,
    /** Intercept the owned HTTP routes before navigation, including the first request of a popup. */
    async installRetainedGuard() {
      if (port !== 43180) throw new Error('Expected the retained visual guard')
      await page.context().route(retainedTraffic, async (route) => {
        const request = route.request()
        const url = new URL(request.url())
        /** @returns Whether this request consumed the one pending exact write in the original frame. */
        const consumeRetained = () => {
          try {
            return consume(request, url.pathname)
          } catch {
            // A navigation request may not have a frame; it cannot consume a write allowance.
            return false
          }
        }
        const admit = admitRetainedTraffic(
          url,
          request.method(),
          request.redirectedFrom() !== null,
          retainedAdmitted ? consumeRetained : undefined,
        )
        if (!admit) reject(url.pathname)
        try {
          if (admit) await route.continue()
          else await route.abort()
        } catch {
          // A route that cannot be handled is not evidence of an admitted operation.
          if (admit) reject(url.pathname)
        }
      })
    },
    admitRetainedFixture() {
      verifySettled()
      retainedAdmitted = true
    },
    revokeRetainedWrites,
    write(operation: NativeReadingWrite, input: Record<string, unknown>) {
      if (port === 43180 && !retainedAdmitted) throw new Error('Retained write admission is sealed')
      expected.push({ operation, input })
      return reply(operation, input)
    },
    close() {
      if (port === undefined) page.off('request', observe)
      verifySettled()
    },
  }
}

/**
 * Read the retained synthetic exercise without editing it. Only normal UI navigation to the
 * same exercise/course may re-acknowledge the place and preference in this phase.
 * @param page - The authenticated owned retained profile on 43180.
 * @param onUnexpected - Receives only a fixed operation category, not the native request.
 * @returns The scoped observer and native read actions, never a request sender.
 */
export function observeRetainedReading(
  page: Page,
  onUnexpected: (category: ReturnType<typeof retainedUnexpectedCategory>) => void,
) {
  const ops = nativeReadingOperations(page, 43180, onUnexpected)
  let draftTime: string | undefined
  const settle = <T>(result: Promise<T>, pending: readonly Promise<unknown>[]) =>
    finishRetainedAction(result, pending, ops.verifySettled, ops.revokeRetainedWrites)
  /**
   * Bind native request and acknowledgement watchers before either form of navigation.
   * @param action - Only an existing open or Continue affordance; never changes the draft.
   * @param opening - Initial window restore reads the stored course instead of choosing it.
   * @returns The caller's action result once the exact storage boundary is confirmed.
   */
  const reading = async <T>(action: () => Promise<T>, opening: boolean) => {
    ops.verifySettled()
    const preference = opening
      ? ops.reply('getPanelPreferences')
      : ops.write('savePanelPreferences', { lastCourseId: courseAddress.courseId })
    const target = ops.reply('getResumeTarget', courseAddress)
    const step = ops.reply('getStep', exerciseAddress)
    const program = ops.reply('getProgram', courseAddress)
    const place = ops.write('saveLastPlace', exerciseAddress)
    const pending = [
      Promise.resolve().then(action),
      preference,
      target,
      step,
      program,
      place,
    ] as const
    const [opened, preferences, resume, material, outline, savedPlace] = await settle(
      Promise.all(pending),
      pending,
    )
    requirePreferences(preferences, false)
    expect(responseField(resume, 'reason')).toBe('last-place')
    expect(responseField(resume, 'stepId') === exerciseAddress.stepId).toBe(true)
    const slot = requireUnchangedStudy(material, outline)
    expect(responseField(slot, 'state')).toBe('loaded')
    const time = requireDraft(responseField(slot, 'draft'), 'event loop', 2)
    if (draftTime !== undefined) expect(time === draftTime, 'The same draft is retained').toBe(true)
    draftTime = time
    requirePlace(savedPlace, exerciseAddress)
    return opened
  }
  return {
    reading,
    installGuard: () => ops.installRetainedGuard(),
    admitFixture() {
      ops.admitRetainedFixture()
    },
    sealGuard() {
      ops.revokeRetainedWrites(true)
    },
    verifySettled: ops.verifySettled,
    async about(action: () => Promise<void>) {
      ops.verifySettled()
      const preference = ops.write('savePanelPreferences', { lastCourseId: courseAddress.courseId })
      const pending = [Promise.resolve().then(action), preference] as const
      const [, saved] = await settle(Promise.all(pending), pending)
      requirePreferences(saved, false)
    },
    close() {
      ops.close()
    },
  }
}

function requirePlace(value: unknown, address: typeof exerciseAddress) {
  expect(responseField(value, 'courseId') === address.courseId).toBe(true)
  expect(responseField(value, 'stepId') === address.stepId).toBe(true)
  expect(Number.isFinite(Date.parse(String(responseField(value, 'openedAt'))))).toBe(true)
}

function requirePreferences(value: unknown, visible: boolean) {
  expect(responseField(value, 'lastCourseId') === courseAddress.courseId).toBe(true)
  expect(responseField(value, 'outlineVisible')).toBe(visible)
}

function requireDraft(value: unknown, text: string, revision: number) {
  expect(responseField(value, 'stepVersion')).toBe(1)
  expect(responseField(value, 'variantId')).toBeNull()
  expect(responseField(value, 'revision')).toBe(revision)
  const answer = responseField(value, 'answer')
  expect(exactRussianReadAddress(answer, { kind: 'text', value: text })).toBe(true)
  const updatedAt = String(responseField(value, 'updatedAt'))
  expect(Number.isFinite(Date.parse(updatedAt))).toBe(true)
  return updatedAt
}

/**
 * @param step - Acknowledged exercise projection; no grading interaction is performed.
 * @param program - Acknowledged course summary from the same opening.
 * @returns The single exercise draft slot, kept in memory.
 */
function requireUnchangedStudy(step: unknown, program: unknown) {
  expect(responseField(program, 'courseId') === courseAddress.courseId).toBe(true)
  const metrics = responseField(program, 'metrics')
  const exercise = responseField(step, 'exercise')
  const budget = responseField(exercise, 'budget')
  const result = responseField(exercise, 'effective')
  expect({
    progress: responseField(metrics, 'progressPercent'),
    score: responseField(metrics, 'score'),
    mark: responseField(step, 'studied') === null,
    complete: responseField(step, 'completed'),
    points: responseField(result, 'points'),
    attempts: responseField(budget, 'used'),
    reserved: responseField(budget, 'reserved'),
    submission: responseField(exercise, 'lastSubmission') === null,
  }).toEqual({
    progress: 0,
    score: 0,
    mark: true,
    complete: false,
    points: 0,
    attempts: 0,
    reserved: 0,
    submission: true,
  })
  expect(responseField(step, 'stepId') === exerciseAddress.stepId).toBe(true)
  return responseField(exercise, 'draft')
}

type NativeOperations = ReturnType<typeof nativeReadingOperations>
type NativeDraftContext = Pick<DesignContext, 'page' | 'panel' | 'info'> & {
  open(): Promise<void>
  switchWhileEditing(): Promise<void>
  archive(): Promise<void>
  verifyRoster(archived: boolean): Promise<void>
  restart(): Promise<void>
  reopen: () => Promise<void>
}

/**
 * Prove each initial placement before another action can supersede it.
 * @param ctx - Owned pane with the initial published Russian course.
 * @param ops - Native observation used for independent acknowledgements.
 */
async function openDraftExercise(ctx: NativeDraftContext, ops: NativeOperations) {
  const programRead = ops.reply('getProgram', courseAddress)
  const courseSaved = ops.write('savePanelPreferences', { lastCourseId: courseAddress.courseId })
  const firstPlace = ops.write('saveLastPlace', firstStep)
  const open = await openFixtureProgram(ctx.panel)
  await open.press('Enter')
  await readyHeading(ctx.panel, firstMaterial)
  requirePlace(await firstPlace, firstStep)
  requirePreferences(await courseSaved, true)
  const { bar, menu } = readingLocators(ctx.panel)
  const outlineSaved = ops.write('savePanelPreferences', { outlineVisible: false })
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await menu.press('Enter')
  requirePreferences(await outlineSaved, false)
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  const read = ops.reply('getStep', exerciseAddress)
  const place = ops.write('saveLastPlace', exerciseAddress)
  await bar
    .getByRole('button', { name: /^(Шаг 5 из 6, задание|Step 5 of 6, exercise)/u })
    .press('Enter')
  const slot = requireUnchangedStudy(await read, await programRead)
  requirePlace(await place, exerciseAddress)
  expect(responseField(slot, 'state')).toBe('none')
}

function savedAnswer(ops: NativeOperations, text: string, revision: number) {
  return ops.write('saveDraft', {
    ...exerciseAddress,
    stepVersion: 1,
    variantId: null,
    revision,
    answer: { kind: 'text', value: text },
  })
}

function exerciseInput(panel: Locator) {
  return readingLocators(panel).material.getByRole('textbox', { name: /^(Ответ|Answer)$/u })
}

async function typeNativeDraft(ctx: NativeDraftContext, ops: NativeOperations) {
  const input = exerciseInput(ctx.panel)
  await expect.poll(async () => (await input.inputValue()) === '', 'Draft starts empty').toBe(true)
  const partial = 'event'
  const suffix = ' loop'
  const text = partial + suffix
  const firstSave = savedAnswer(ops, partial, 0)
  await input.pressSequentially(partial)
  await ctx.switchWhileEditing()
  await expect
    .poll(async () => (await input.inputValue()) === partial, 'Edit survives the switch')
    .toBe(true)
  requireDraft(await firstSave, partial, 1)
  // The new copy shares the text, not the original input's caret position.
  await input.press('End')
  const save = savedAnswer(ops, text, 1)
  await input.pressSequentially(suffix)
  const updatedAt = requireDraft(await save, text, 2)
  return { text, updatedAt }
}

/**
 * Both explicit Continue and initial window restore must read rather than manufacture the draft.
 * @param ctx - The same owned Playwright context and verified native roster.
 * @param ops - Observes exact native acknowledgements without interception.
 * @param saved - The last reply from actual keyboard input, held in memory.
 * @param action - Either the visible Continue control or entry in the restarted page.
 * @param reopened - Fresh-window restore reads preferences instead of choosing a course.
 */
async function verifyResumedDraft(
  ctx: NativeDraftContext,
  ops: NativeOperations,
  saved: Awaited<ReturnType<typeof typeNativeDraft>>,
  action: () => Promise<void>,
  reopened = false,
) {
  const preferences = reopened ? ops.reply('getPanelPreferences') : undefined
  const courseChoice = reopened
    ? undefined
    : ops.write('savePanelPreferences', { lastCourseId: courseAddress.courseId })
  const target = ops.reply('getResumeTarget', courseAddress)
  const step = ops.reply('getStep', exerciseAddress)
  const program = ops.reply('getProgram', courseAddress)
  const place = ops.write('saveLastPlace', exerciseAddress)
  await action()
  if (preferences) requirePreferences(await preferences, false)
  const address = await target
  expect(responseField(address, 'kind')).toBe('step')
  expect(responseField(address, 'reason')).toBe('last-place')
  expect(responseField(address, 'stepId') === exerciseAddress.stepId).toBe(true)
  const slot = requireUnchangedStudy(await step, await program)
  expect(responseField(slot, 'state')).toBe('loaded')
  const confirmed = requireDraft(responseField(slot, 'draft'), saved.text, 2)
  expect(confirmed === saved.updatedAt, 'Return reads the same acknowledged draft').toBe(true)
  requirePlace(await place, exerciseAddress)
  if (courseChoice) requirePreferences(await courseChoice, false)
  const { bar, menu } = readingLocators(ctx.panel)
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(bar.locator('[aria-current="step"]')).toHaveAccessibleName(
    /^(Шаг 5 из 6, задание|Step 5 of 6, exercise)/u,
  )
  await expect
    .poll(
      async () => (await exerciseInput(ctx.panel).inputValue()) === saved.text,
      'Restored field shows the acknowledged edit',
    )
    .toBe(true)
  await ctx.verifyRoster(true)
}

/** @param ctx - Bound native UI and lifecycle controls for the owned disposable sample. */
export async function witnessNativeDraft(ctx: NativeDraftContext) {
  const ops = nativeReadingOperations(ctx.page)
  try {
    await ctx.open()
    await ctx.verifyRoster(false)
    await openDraftExercise(ctx, ops)
    const saved = await typeNativeDraft(ctx, ops)
    await ctx.archive()
    await ctx.verifyRoster(true)
    const { panel } = ctx
    await readingLocators(panel)
      .bar.getByRole('button', { name: /^(Моё обучение|My Learning)$/u })
      .press('Enter')
    const recent = panel.getByRole('list', { name: /^(Недавние курсы|Recent courses)$/u })
    const card = recent.getByRole('listitem').filter({ hasText: russianImage.course })
    await expect(card.getByText(firstLesson, { exact: true })).toBeVisible()
    await expect(
      card.getByText(/^(Пройдено 0 из 6 шагов урока|Completed 0 of 6 steps in the lesson)$/u),
    ).toBeVisible()
    const resume = card.getByRole('button', {
      name: /^(Продолжить курс |Continue )Python: от основ к практике$/u,
      exact: true,
    })
    await verifyResumedDraft(ctx, ops, saved, () => resume.press('Enter'))
    await ctx.restart()
    await verifyResumedDraft(ctx, ops, saved, ctx.reopen, true)
  } finally {
    ops.close()
  }
  await readingReceipt(ctx.info, 'dsl12-native-reading', {
    use: 'test observations; valid only with Playwright exit 0',
    archive: 'exact linked synthetic chat archived and unavailable; deletion not tested',
    draft:
      'keyboard input before and after the workspace/chat switch, two native acknowledgements and exact readback',
    switchLimit: 'The first reply may already be acknowledged at the switch',
    activity: 'confirmed native last place, recent lesson and restored preference',
    unchanged: ['marks', 'points', 'progress', 'attempts', 'active retained chat', 'roster'],
    restart: 'positive native retirement and the same profile without fixture activation',
  })
}

/**
 * Sample the already-mounted fills on the accepted read, not on a remount or injected style.
 * @param outline - The open beside outline, where Next can refresh the same program.
 * @returns Geometry and the actual fill transitions on the next change of the course meter.
 */
async function observeOutlineFills(outline: Locator) {
  return await outline.evaluateHandle((nav) => {
    const course = nav.querySelector('.dsh-learn-outline-progress')
    const horizontal = nav.querySelector('.dsh-learn-outline-progress > span')
    const vertical = nav.querySelector('.dsh-learn-module-progress')
    const across = horizontal?.firstElementChild
    const down = vertical?.firstElementChild
    const copy = nav.querySelector('.dsh-learn-outline-progress-copy')
    const selected = nav.querySelector('[aria-current="page"]')
    if (!course || !horizontal || !vertical || !across || !down || !copy || !selected)
      throw new Error('Expected the mounted outline scales, label and current lesson')
    const stableNodes = [horizontal, vertical, copy, selected]
    const fills = [across, down]
    const trackedNodes = [course, ...stableNodes, ...fills]
    const activeFills = () => fills.flatMap((fill) => fill.getAnimations())
    const snapshot = () => {
      const { x, y } = nav.getBoundingClientRect()
      return {
        sameNodes: nav.isConnected && trackedNodes.every((node) => nav.contains(node)),
        stable: stableNodes.map((node) => {
          const box = node.getBoundingClientRect()
          return [box.x - x, box.y - y, box.width, box.height]
        }),
        trackPaint: [horizontal, vertical].map((node) => getComputedStyle(node).backgroundColor),
        ratios: [
          across.getBoundingClientRect().width / horizontal.getBoundingClientRect().width,
          down.getBoundingClientRect().height / vertical.getBoundingClientRect().height,
        ],
        values: [course.getAttribute('aria-valuenow'), vertical.getAttribute('aria-valuenow')],
        label: copy.textContent,
        reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
        active: activeFills().length,
      }
    }
    const before = snapshot()
    let midway: ReturnType<typeof snapshot> | undefined
    const observer = new MutationObserver(() => {
      if (course.getAttribute('aria-valuenow') === before.values[0]) return
      observer.disconnect()
      // Seek the real CSS transitions to a common sample time without changing their targets.
      for (const effect of activeFills()) {
        const duration = effect.effect?.getTiming().duration
        if (!(effect instanceof CSSTransition) || typeof duration !== 'number') continue
        effect.pause()
        effect.currentTime = duration / 2
      }
      midway = snapshot()
    })
    observer.observe(course, { attributes: true, attributeFilter: ['aria-valuenow'] })
    return {
      before,
      midway: () => midway,
      snapshot,
      stop() {
        observer.disconnect()
        for (const effect of activeFills()) {
          if (effect.playState === 'paused') effect.play()
        }
      },
    }
  })
}

/**
 * Keep the mounted tracks and label geometry fixed while Next verifies the program.
 * @param ctx - The owned page with the ready first step and its adjacent outline.
 * @param reduced - Switch motion off while the decrease is still in flight.
 * @returns The before, intermediate and current samples for the owned fill rule.
 */
async function witnessOutlineFillUpdate(ctx: DesignContext, reduced: boolean) {
  const { material, outline } = readingLocators(ctx.panel)
  const next = material.getByRole('button', { name: /^(Следующий шаг|Next step)$/u, exact: true })
  const expected = reduced
    ? { before: ['5', '50'], after: ['0', '0'], from: 0.5, to: 0, label: 'Прогресс по курсу: 0%' }
    : { before: ['0', '0'], after: ['5', '50'], from: 0, to: 0.5, label: 'Прогресс по курсу: 5%' }
  const observation = await observeOutlineFills(outline)
  try {
    const before = await observation.evaluate((sample) => sample.before)
    expect(before.active).toBe(0)
    expect(before.values).toEqual(expected.before)
    for (const ratio of before.ratios) expect(ratio).toBeCloseTo(expected.from, 2)
    await next.click()
    await expect.poll(() => observation.evaluate((sample) => sample.midway())).toBeDefined()
    const midway = await observation.evaluate((sample) => sample.midway())
    if (!midway) throw new Error('No accepted update reached the original outline fills')
    expect(midway.sameNodes).toBe(true)
    expect(midway.stable).toEqual(before.stable)
    expect(midway.trackPaint).toEqual(before.trackPaint)
    expect(midway.values).toEqual(expected.after)
    expect(midway.label).toBe(expected.label)
    for (const ratio of midway.ratios) {
      expect(ratio).toBeGreaterThan(0)
      expect(ratio).toBeLessThan(0.5)
    }
    if (reduced) await ctx.page.emulateMedia({ reducedMotion: 'reduce' })
    else {
      await observation.evaluate((sample) => {
        sample.stop()
      })
      const active = () => observation.evaluate((sample) => sample.snapshot().active)
      await expect.poll(active).toBe(0)
    }
    const after = await observation.evaluate((sample) => sample.snapshot())
    if (reduced) {
      await readingReceipt(ctx.info, 'russian-outline-reduced-motion-samples', {
        before,
        midway,
        after,
      })
      expect(after.reduced).toBe(true)
    }
    expect(after.sameNodes).toBe(true)
    expect(after.stable).toEqual(before.stable)
    expect(after.trackPaint).toEqual(before.trackPaint)
    expect(after.active).toBe(0)
    expect(after.values).toEqual(midway.values)
    for (const ratio of after.ratios) expect(ratio).toBeCloseTo(expected.to, 2)
    return { before, midway, after }
  } finally {
    try {
      await observation.evaluate((sample) => {
        sample.stop()
      })
    } finally {
      await observation.dispose()
    }
  }
}

/**
 * Read the native library fill's computed transition on the existing path to the populated outline.
 * @param ctx - The same authenticated phase, with no outline projection installed yet.
 * @param fromLibrary - Start directly on the native library in the board-free retry.
 */
async function witnessLibraryFillBinding(ctx: DesignContext, fromLibrary: boolean) {
  const { page, panel, info } = ctx
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const probe = await panel.evaluateHandle((pane, courseTitle) => {
    function measure() {
      const row = Array.from(pane.querySelectorAll('.dsh-learn-course-row--full')).find((card) => {
        const title = card.querySelector('.dsh-learn-course-title-action')
        return title?.textContent.trim() === courseTitle
      })
      const track = row?.querySelector('.dsh-learn-course-progress')
      const fill = track?.firstElementChild
      const labels = row?.querySelectorAll('.dsh-learn-course-facts > span')
      if (!track || !fill || !labels?.length) return
      const style = getComputedStyle(fill)
      return {
        property: style.transitionProperty,
        duration: style.transitionDuration,
        themeDuration: style.getPropertyValue('--ds-transition-duration').trim(),
        otherDurations: [track, ...labels].map((node) => getComputedStyle(node).transitionDuration),
        active: fill.getAnimations().length,
      }
    }
    let sample = measure()
    const observer = new MutationObserver(() => {
      sample ??= measure()
      if (sample) observer.disconnect()
    })
    if (!sample) observer.observe(pane, { childList: true, subtree: true })
    return {
      sample: () => sample,
      stop() {
        observer.disconnect()
      },
    }
  }, russianImage.course)
  try {
    if (fromLibrary) await selectNativePythonStep(panel)
    else await reopenNativePythonStep(ctx)
    const sample = await probe.evaluate((frame) => frame.sample())
    if (!sample) throw new Error('Expected to measure the native library fill before opening About')
    await readingReceipt(info, 'russian-library-fill-binding-native', sample)
    expect(sample.property).toBe('inline-size')
    const duration = cssDurationMs(sample.duration)
    expect(duration).toBeGreaterThan(0)
    expect(duration).toBe(cssDurationMs(sample.themeDuration))
    expect(sample.otherDurations.every((duration) => duration === '0s')).toBe(true)
    expect(sample.active).toBe(0)
  } finally {
    try {
      await probe.evaluate((frame) => {
        frame.stop()
      })
    } finally {
      await probe.dispose()
      await page.emulateMedia({ reducedMotion: null })
    }
  }
}

/**
 * Retain the actual list, row and fill. Seek only the CSS transitions created by an accepted
 * response so the runner cannot miss their midpoint; do not alter any styles or DOM targets.
 * @param list - The single native All Courses result, before installing projected metrics.
 * @returns Browser-local samples and controls for only the effects this probe paused.
 */
function observeLibraryTrack(list: Locator) {
  return list.evaluateHandle((node) => {
    function requireNode(parent: Element, selector: string) {
      const selected = parent.querySelector(selector)
      if (!selected) throw new Error('Expected the mounted library row and progress nodes')
      return selected
    }
    const pane = node.closest('[data-dsh-learn-panel]')
    if (!pane) throw new Error('Expected the mounted Learn pane')
    const row = requireNode(node, '.dsh-learn-course-row--full')
    const track = requireNode(row, '.dsh-learn-course-progress')
    const fill = track.firstElementChild
    if (!(fill instanceof HTMLElement)) throw new Error('Expected the mounted library fill')
    const facts = requireNode(row, '.dsh-learn-course-facts')
    const materials = requireNode(facts, '.dsh-learn-course-materials')
    const stable = [
      node,
      row,
      track,
      facts,
      ...row.querySelectorAll('h3, button, .dsh-learn-course-facts > span'),
    ]
    const retained = [...stable, fill]
    let target = fill.style.inlineSize
    let removed = false
    let held: CSSTransition | undefined
    /** @returns The original row's current geometry, text, and fill CSS before any later paint. */
    const snapshot = () => {
      const bounds = node.getBoundingClientRect()
      const paneBox = pane.getBoundingClientRect()
      const css = getComputedStyle(fill)
      const active = fill.getAnimations()
      const trackBox = track.getBoundingClientRect()
      const fillBox = fill.getBoundingClientRect()
      return {
        sameNodes:
          !removed && pane.isConnected && retained.every((element) => pane.contains(element)),
        listPosition: [
          bounds.x - paneBox.x + pane.scrollLeft,
          bounds.y - paneBox.y + pane.scrollTop,
        ],
        scroll: [pane.scrollLeft, pane.scrollTop],
        geometry: stable.map((element) => {
          const box = element.getBoundingClientRect()
          // The text's own intrinsic width may differ between 0% and 16%, not its baseline or row.
          return [
            box.x - bounds.x,
            box.y - bounds.y,
            element === materials ? null : box.width,
            box.height,
          ]
        }),
        labels: [...facts.querySelectorAll(':scope > span')].map((element) => element.textContent),
        labelsVisible: materials.checkVisibility({
          opacityProperty: true,
          visibilityProperty: true,
        }),
        trackPaint: getComputedStyle(track).backgroundColor,
        hiddenTrack: track.getAttribute('aria-hidden'),
        trackWidth: trackBox.width,
        fillWidth: fillBox.width,
        ratio: fillBox.width / trackBox.width,
        target: fill.style.inlineSize,
        property: css.transitionProperty,
        duration: css.transitionDuration,
        themeDuration: css.getPropertyValue('--ds-transition-duration').trim(),
        otherDurations: [node, row, track, facts, ...facts.children].map(
          (element) => getComputedStyle(element).transitionDuration,
        ),
        reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
        active: active.length,
        heldState: held?.playState,
      }
    }
    const before = snapshot()
    const updates: {
      frame: ReturnType<typeof snapshot>
      animating: string | null
      midpoint: number | null
      duration: number | null
    }[] = []
    /** Read actual timing on this commit, while the newest accepted CSS target is still fresh. */
    const captureUpdate = () => {
      const effect = fill.getAnimations().find((animation): animation is CSSTransition => {
        if (!(animation instanceof CSSTransition)) return false
        // Chromium can name the physical longhand of a logical property in this API.
        return ['inline-size', 'width'].includes(animation.transitionProperty)
      })
      const timing = effect?.effect?.getTiming().duration
      const duration = typeof timing === 'number' ? timing : null
      const midpoint = duration === null ? null : duration / 2
      if (effect && midpoint !== null) {
        held = effect
        held.pause()
        held.currentTime = midpoint
      }
      updates.push({
        frame: snapshot(),
        animating: effect?.transitionProperty ?? null,
        midpoint,
        duration,
      })
    }
    const observer = new MutationObserver((records) => {
      for (const { removedNodes } of records) {
        for (const gone of removedNodes) {
          if (retained.some((element) => gone.contains(element))) removed = true
        }
      }
      if (target === fill.style.inlineSize) return
      target = fill.style.inlineSize
      captureUpdate()
    })
    observer.observe(pane, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['style'],
    })
    const resume = () => {
      if (held?.playState === 'paused') held.play()
    }
    return {
      before,
      snapshot,
      updates,
      resume,
      stop() {
        observer.disconnect()
        resume()
      },
    }
  })
}

type LibraryTrackProbe = Awaited<ReturnType<typeof observeLibraryTrack>>
type LibraryTrackFrame = Awaited<ReturnType<LibraryTrackProbe['jsonValue']>>['before']

function expectLibraryTrackFrame(
  frame: LibraryTrackFrame,
  before: LibraryTrackFrame,
  value: 0 | 16,
) {
  expect(frame.sameNodes, 'The same mounted list, row, track, fill and label nodes').toBe(true)
  expect(frame.listPosition).toEqual(before.listPosition)
  expect(frame.scroll).toEqual(before.scroll)
  expect(frame.geometry).toEqual(before.geometry)
  expect(frame.trackPaint).toBe(before.trackPaint)
  expect(frame.hiddenTrack).toBe('true')
  expect(frame.labelsVisible).toBe(true)
  const [materials, points, section] = frame.labels
  expect(materials).toMatch(new RegExp(`^(Materials|Материалы): ${String(value)}%$`, 'u'))
  expect(points).toMatch(/^(Points: 0 of 100|Баллы: 0 из 100)$/u)
  expect(section).toMatch(/^(In progress|Прохожу)$/u)
  expect(frame.labels.slice(1)).toEqual(before.labels.slice(1))
  expect(frame.target).toBe(`${String(value)}%`)
  expect(frame.otherDurations.every((duration) => duration === '0s')).toBe(true)
}

/**
 * Submit same-view searches through the visible UI. Reverse an active transition with an accepted
 * reply, then cancel a separate in-flight decrease with reduced motion.
 * @param ctx - Board-free authenticated phase with no other library reply projection active.
 */
export async function witnessLibraryTrackUpdate(ctx: DesignContext) {
  const { page, panel, info } = ctx
  if (ctx.cells.length !== 0) throw new Error('Library track motion is separate from design boards')
  const all = panel.getByRole('button', { name: /^(All Courses|Все курсы)$/u, exact: true })
  const search = panel.getByRole('textbox', {
    name: /^(Search by course title|Поиск по названию курса)$/u,
  })
  await all.click()
  await expect(all).toHaveAttribute('aria-current', 'page')
  await expect(search).toHaveValue('')
  expect(await resizePane(panel, page.locator('div[data-side="rightbar"]:visible'), 640)).toBe(640)
  const result = panel.locator('[data-dsh-learn-list]')
  await expect(result).toHaveAttribute('data-dsh-learn-list', 'ready')
  const projection = await projectRussianLibraryTrack(page)
  const submit = async (value: string) => {
    await search.fill(value)
    await search.press('Enter')
  }
  let probe: LibraryTrackProbe | undefined
  let samples: Awaited<ReturnType<typeof measureLibraryTrackChanges>> | undefined
  let incomplete: unknown
  let failure: { error: unknown } | undefined
  let cleanupFailed = false
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await submit(projection.searches.baseline)
    await expect.poll(() => projection.native.map(({ stage }) => stage)).toEqual(['baseline'])
    await expect(result).toHaveAttribute('data-dsh-learn-list', 'ready')
    const list = result.locator('.dsh-learn-course-rows:has(> .dsh-learn-course-row--full)')
    const title = list.getByRole('button', { name: russianImage.course, exact: true })
    await expect(list.getByRole('listitem')).toHaveCount(1)
    await expect(title).toHaveAttribute(
      'data-dsh-learn-return-row',
      JSON.stringify([courseAddress.courseId, false, true]),
    )
    probe = await observeLibraryTrack(list)
    samples = await measureLibraryTrackChanges(page, probe, projection, submit)
  } catch (error) {
    failure = { error }
    incomplete = await probe
      ?.evaluate(({ before, updates, snapshot }) => ({ before, updates, last: snapshot() }))
      .catch(() => undefined)
  }
  try {
    try {
      await projection.close()
    } finally {
      try {
        await probe?.evaluate((sample) => {
          sample.stop()
        })
      } finally {
        await probe?.dispose()
        await page.emulateMedia({ reducedMotion: null })
      }
    }
  } catch (error) {
    cleanupFailed = true
    failure ??= { error }
  }
  await readingReceipt(info, 'russian-library-track-native', {
    source: 'native',
    acknowledged: projection.native,
    cleanupFailed,
  })
  await readingReceipt(info, 'russian-library-track-projected', {
    source: 'page-local reply projection only',
    projected: projection.projected,
    samples,
    incomplete,
    cleanupFailed,
  })
  if (failure) throw failure.error
  const stages = ['baseline', 'increase', 'decrease', 'competing', 'cancel', 'reduced']
  expect(projection.native).toEqual(
    stages.map((stage) => ({
      stage,
      courseId: courseAddress.courseId,
      offset: 0,
      total: 1,
      progress: 0,
    })),
  )
  expect(projection.projected).toEqual(
    ['increase', 'competing', 'reduced'].map((stage) => ({
      stage,
      courseId: courseAddress.courseId,
      progress: 16,
    })),
  )
}

/**
 * Compare the two complementary directions at the same timeline sample. This checks proportions
 * without assuming the installed theme's easing is linear or symmetric at half the duration.
 * @param page - Owned page supplying the actual reduced-motion preference.
 * @param probe - The original list and its real fill transitions.
 * @param projection - Acknowledged reads and the exact competing delivery gate.
 * @param submit - Real title search input and Enter.
 * @returns Measured frames from the native baseline through the reduced-motion acceptance.
 */
async function measureLibraryTrackChanges(
  page: Page,
  probe: LibraryTrackProbe,
  projection: Awaited<ReturnType<typeof projectRussianLibraryTrack>>,
  submit: (value: string) => Promise<void>,
) {
  const sample = () => probe.evaluate((state) => state.snapshot())
  const updates = () => probe.evaluate((state) => state.updates)
  const before = await probe.evaluate((state) => state.before)
  expectLibraryTrackFrame(before, before, 0)
  expect(before.reduced).toBe(false)
  expect(before.property).toBe('inline-size')
  const duration = cssDurationMs(before.duration)
  expect(duration).toBeGreaterThan(0)
  expect(duration).toBe(cssDurationMs(before.themeDuration))
  expect(before.trackWidth).toBeGreaterThan(0)
  expect(before.active).toBe(0)
  expect(before.ratio).toBe(0)

  await submit(projection.searches.increase)
  await expect.poll(updates).toHaveLength(1)
  const [increase] = await updates()
  if (!increase) throw new Error('Missing the motion sample of the accepted increase')
  expectLibraryTrackFrame(increase.frame, before, 16)
  expect(increase.duration).toBe(duration)
  expect(increase.midpoint).toBe(duration / 2)
  expect(increase.frame.property).toBe('inline-size')
  expect(increase.frame.active).toBe(1)
  expect(['inline-size', 'width']).toContain(increase.animating)
  expect(increase.frame.ratio).toBeGreaterThan(0)
  expect(increase.frame.ratio).toBeLessThan(0.16)
  await probe.evaluate((state) => {
    state.resume()
  })
  await expect.poll(async () => (await sample()).active).toBe(0)
  const settled = await sample()
  expectLibraryTrackFrame(settled, before, 16)
  expect(settled.fillWidth).toBeCloseTo(settled.trackWidth * 0.16, 1)

  await submit(projection.searches.decrease)
  await expect.poll(updates).toHaveLength(2)
  const [, decrease] = await updates()
  if (!decrease) throw new Error('Missing the motion sample of the accepted decrease')
  expectLibraryTrackFrame(decrease.frame, before, 0)
  expect(decrease.duration).toBe(duration)
  expect(decrease.midpoint).toBe(increase.midpoint)
  expect(decrease.animating).toBe(increase.animating)
  expect(decrease.frame.active).toBe(1)
  expect(decrease.frame.ratio).toBeGreaterThan(0)
  expect(decrease.frame.ratio).toBeLessThan(0.16)
  expect(increase.frame.ratio + decrease.frame.ratio).toBeCloseTo(0.16, 3)

  await submit(projection.searches.competing)
  await expect.poll(() => projection.native.at(-1)?.stage).toBe('competing')
  expect(projection.projected.map(({ stage }) => stage)).toEqual(['increase'])
  const pending = await sample()
  expectLibraryTrackFrame(pending, before, 0)
  expect(pending.active).toBe(1)
  expect(pending.ratio).toBe(decrease.frame.ratio)
  expect(pending.heldState).toBe('paused')

  projection.release()
  await expect.poll(updates).toHaveLength(3)
  const [, , competing] = await updates()
  if (!competing) throw new Error('Missing the accepted reversal before switching motion off')
  expectLibraryTrackFrame(competing.frame, before, 16)
  expect(competing.frame.reduced).toBe(false)
  expect(competing.animating).toBe(decrease.animating)
  expect(competing.frame.active).toBe(1)
  expect(competing.frame.ratio).toBeGreaterThan(pending.ratio)
  expect(competing.frame.ratio).toBeLessThan(0.16)
  await probe.evaluate((state) => {
    state.resume()
  })
  await expect.poll(async () => (await sample()).active).toBe(0)
  const latest = await sample()
  expectLibraryTrackFrame(latest, before, 16)
  expect(latest.fillWidth).toBeCloseTo(latest.trackWidth * 0.16, 1)

  await submit(projection.searches.cancel)
  await expect.poll(updates).toHaveLength(4)
  const [, , , inFlight] = await updates()
  if (!inFlight) throw new Error('Missing the in-flight fill to cancel')
  expectLibraryTrackFrame(inFlight.frame, before, 0)
  expect(inFlight.frame.active).toBe(1)
  expect(inFlight.frame.ratio).toBeGreaterThan(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const cancelled = await sample()
  expectLibraryTrackFrame(cancelled, before, 0)
  expect(cancelled.reduced).toBe(true)
  expect(cancelled.property).toBe('none')
  expect(cancelled.heldState).toBe('idle')
  expect(cancelled.active).toBe(0)
  expect(cancelled.ratio).toBe(0)

  await submit(projection.searches.reduced)
  await expect.poll(updates).toHaveLength(5)
  const reduced = (await updates()).at(-1)
  if (!reduced) throw new Error('Missing the first reply accepted in reduced motion')
  expectLibraryTrackFrame(reduced.frame, before, 16)
  expect(reduced.frame.reduced).toBe(true)
  expect(reduced.frame.active).toBe(0)
  expect(reduced.animating).toBeNull()
  expect(reduced.frame.fillWidth).toBeCloseTo(reduced.frame.trackWidth * 0.16, 1)
  const final = await sample()
  expectLibraryTrackFrame(final, before, 16)
  expect(final.active).toBe(0)
  expect(final.fillWidth).toBeCloseTo(final.trackWidth * 0.16, 1)
  return {
    before,
    increase,
    settled,
    decrease,
    pending,
    competing,
    latest,
    inFlight,
    cancelled,
    reduced,
    final,
  }
}

/**
 * Use a guarded projection on Next's same-course verification after the native zero capture.
 * Keep the existing 640 px raster and separate native/synthetic receipts.
 * @param ctx - Same authenticated reading phase that captured the normal 640 px outline.
 * @param fromLibrary - Start directly on the native library in the board-free retry.
 */
async function witnessPopulatedOutline(ctx: DesignContext, fromLibrary: boolean) {
  const { page, panel, info } = ctx
  const { outline } = readingLocators(panel)
  await witnessLibraryFillBinding(ctx, fromLibrary)
  await setOutline(ctx, 640, 'overlay')
  await selectedOutlineLesson(outline, firstLesson)
  await recordReadyOutline(ctx, { width: 640, id: 'witness-640' }, firstLesson)
  await setOutline(ctx, wide, 'beside')
  await readyHeading(panel, firstMaterial)
  const firstModuleId = readingRecordId(readingModuleSlot(pythonSlot, 1))
  const projection = await projectRussianOutline(page, courseAddress.courseId, firstModuleId)
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const increase = await witnessOutlineFillUpdate(ctx, false)
    await setOutline(ctx, 640, 'overlay')
    // Measure the neutral scale rather than the native splitter's hover after resizing.
    await page.mouse.move(0, 0)
    await selectedOutlineLesson(outline, firstLesson)
    await expect(outline.getByText('Прогресс по курсу: 5%', { exact: true })).toBeVisible()
    const course = outline.getByRole('meter', { name: 'Прогресс по курсу', exact: true })
    const module = outline.getByRole('meter', {
      name: 'Прогресс по модулю: 1. Начало',
      exact: true,
    })
    await expect(course).toHaveAttribute('aria-valuenow', '5')
    await expect(module).toHaveAttribute('aria-valuenow', '50')
    const selected = outline.getByRole('button', { name: firstLesson, exact: true })
    await selected.press('Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(selected).toBeFocused()
    const nativeZero = projection.nativeZero()
    expect(nativeZero).toEqual({ course: 0, modules: [0, 0, 0, 0, 0, 0] })
    await readingReceipt(info, 'russian-outline-projection-native-zero', {
      source: 'native',
      acknowledgedSameCourse: true,
      progress: nativeZero,
    })
    const horizontal = await populatedScale(ctx, course.locator(':scope > span').first(), 'width')
    const vertical = await populatedScale(ctx, module, 'height')
    const contrast = await checkContrast(panel, 'outline')
    await outline.screenshot({
      path: info.outputPath('russian-outline-populated-synthetic.png'),
      scale: 'css',
    })
    await readingReceipt(info, 'russian-outline-populated-synthetic', {
      source: 'synthetic',
      course: 5,
      firstModule: 50,
      horizontal,
      vertical,
      contrast,
      increase,
    })
  } finally {
    try {
      await projection.close()
    } finally {
      await page.emulateMedia({ reducedMotion: null })
    }
  }
  await setOutline(ctx, wide, 'beside')
  // Return to the same starting step without reloading the already accepted program.
  await outline.getByRole('button', { name: firstLesson, exact: true }).click()
  await readyHeading(panel, firstMaterial)
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const decrease = await witnessOutlineFillUpdate(ctx, true)
    await readingReceipt(info, 'russian-outline-native-zero-restored', {
      source: 'native',
      progress: decrease.after.values,
    })
    await readingReceipt(info, 'russian-outline-reduced-motion-decrease', {
      source: 'synthetic-to-native-zero',
      decrease,
    })
  } finally {
    await page.emulateMedia({ reducedMotion: null })
  }
}

/**
 * The native Russian code fence itself overflows at 300 px. Move its actual scroll position
 * without changing text, font, pane width or any containing scroll position.
 * @param ctx - Native Russian step, before applying any outline projection.
 */
async function witnessLocalCodeScroll(ctx: DesignContext) {
  await setOutline(ctx, 300, 'closed')
  const code = readingLocators(ctx.panel)
    .ready.locator('pre')
    .filter({ hasText: synchronousCodeComment })
  await expect(code, 'Only the synchronous Python fixture fence').toHaveCount(1)
  await expect(code).toBeVisible()
  const geometry = await code.evaluate((pre) => {
    const pane = pre.closest('.dsh-learn-lesson-pane')
    const panel = pre.closest('[data-dsh-learn-panel]')
    const prose = pane?.querySelector('.dsh-learn-step-blocks .dsh-learn-safe-markdown p')
    if (!pane || !panel || !prose)
      throw new Error('Expected the native pane containing code and prose')
    const extent = pre.scrollWidth - pre.clientWidth
    const original = pre.scrollLeft
    const frame = () =>
      [panel, pane, prose].map((node) => {
        const { x, width } = node.getBoundingClientRect()
        return {
          x,
          width,
          left: node.scrollLeft,
          top: node.scrollTop,
          overflow: node.scrollWidth - node.clientWidth,
        }
      })
    try {
      const before = frame()
      pre.scrollLeft = pre.scrollWidth
      return {
        extent,
        overflowMode: getComputedStyle(pre).overflowX,
        moved: pre.scrollLeft - original,
        before,
        after: frame(),
      }
    } finally {
      pre.scrollLeft = original
    }
  })
  await readingReceipt(ctx.info, 'russian-reading-local-code-scroll-300', geometry)
  expect(['auto', 'scroll']).toContain(geometry.overflowMode)
  expect(geometry.extent).toBeGreaterThan(0)
  expect(geometry.moved).toBeGreaterThan(0)
  for (const { overflow } of geometry.before) expect(overflow).toBeLessThanOrEqual(1)
  expect(geometry.after).toEqual(geometry.before)
}

/**
 * Keep horizontal layout and ancestor scroll separate from the vertical movement that occurs
 * naturally when the browser reveals a newly focused element.
 * @param code - The exact native synchronous fence's scrollport.
 * @returns Focus, outline and scroll measurements without material content.
 */
function keyboardCodeSample(code: Locator) {
  return code.evaluate((pre) => {
    const pane = pre.closest('.dsh-learn-lesson-pane')
    const prose = pane?.querySelector('.dsh-learn-step-blocks .dsh-learn-safe-markdown p')
    if (!prose) throw new Error('Expected the native prose beside the fence')
    const outer = [prose]
    for (let parent = pre.parentElement; parent; parent = parent.parentElement) outer.push(parent)
    const css = getComputedStyle(pre)
    return {
      focused: document.activeElement === pre,
      focusVisible: pre.matches(':focus-visible'),
      outline: {
        style: css.outlineStyle,
        color: css.outlineColor,
        width: Number.parseFloat(css.outlineWidth),
        offset: Number.parseFloat(css.outlineOffset),
      },
      scrollLeft: pre.scrollLeft,
      extent: pre.scrollWidth - pre.clientWidth,
      overflowMode: css.overflowX,
      outerLeft: outer.map((node) => node.scrollLeft),
      vertical: outer.map((node) => node.scrollTop),
      geometry: [pre, ...outer].map((node) => {
        const { x, width, height } = node.getBoundingClientRect()
        return { x, width, height, overflow: node.scrollWidth - node.clientWidth }
      }),
    }
  })
}

type KeyboardCodeSample = Awaited<ReturnType<typeof keyboardCodeSample>>

function observeCodeCopy(copy: Locator) {
  return copy.evaluateHandle((button) => {
    const listeners = new AbortController()
    const label = button.textContent
    let activations = 0
    let copyEvents = 0
    button.addEventListener('click', () => activations++, { signal: listeners.signal })
    document.addEventListener('copy', () => copyEvents++, {
      capture: true,
      signal: listeners.signal,
    })
    return () => {
      listeners.abort()
      return { activations, copyEvents, labelUnchanged: button.textContent === label }
    }
  })
}

/**
 * Start on the specific Copy action without activating it. Only page-level Tab and ArrowRight
 * may change focus and scroll after that. Save partial samples before reporting an input failure.
 * @param ctx - The unmodified Russian step in the board-free material run.
 */
async function witnessKeyboardCodeScroll(ctx: DesignContext) {
  const { page, panel, info } = ctx
  const { ready } = readingLocators(panel)
  const fence = (comment: string) =>
    ready
      .locator('.md-code-block')
      .filter({ has: page.locator('pre').filter({ hasText: comment }) })
  const copyIn = (block: Locator) =>
    block
      .locator('[data-code-block-banner]')
      .getByRole('button', { name: 'Копировать', exact: true })
  const block = fence(synchronousCodeComment)
  const code = block.locator('pre')
  const copy = copyIn(block)
  const nextCopy = copyIn(fence('# Yield while waiting'))
  const samples: Partial<Record<'rest' | 'entered' | 'afterArrow' | 'exited', KeyboardCodeSample>> =
    {}
  let stage = '300 px pane and exact fence'
  let copyEffects: { activations: number; copyEvents: number; labelUnchanged: boolean } | undefined
  try {
    await setOutline(ctx, 300, 'closed')
    await expect(code).toHaveCount(1)
    await expect(copy).toBeEnabled()
    await copy.focus()
    await expect(copy).toBeFocused()
    await expect.poll(() => code.locator('code .line span[style]').count()).toBeGreaterThan(0)
    samples.rest = await keyboardCodeSample(code)
    const watch = await observeCodeCopy(copy)
    try {
      stage = 'Tab from Copy into the fence'
      await page.keyboard.press('Tab')
      const entered = await keyboardCodeSample(code)
      samples.entered = entered
      expect(entered.focused).toBe(true)

      // Ignore the browser's reveal-on-focus; this sample alone is the ArrowRight baseline.
      stage = 'ArrowRight inside the focused fence'
      await page.keyboard.press('ArrowRight')
      await expect
        .poll(
          async () => {
            const sample = await keyboardCodeSample(code)
            samples.afterArrow = sample
            return sample.scrollLeft - entered.scrollLeft
          },
          { timeout: 2000 },
        )
        .toBeGreaterThan(0)

      stage = 'Tab out to the next native Copy action'
      await page.keyboard.press('Tab')
      samples.exited = await keyboardCodeSample(code)
      await expect(nextCopy).toBeFocused()
    } finally {
      try {
        copyEffects = await page.evaluate((finish) => finish(), watch)
      } finally {
        await watch.dispose()
      }
    }

    stage = 'isolated horizontal movement'
    const { rest, entered, afterArrow, exited } = samples
    if (!afterArrow) throw new Error('Missing ArrowRight sample')
    expect(['auto', 'scroll']).toContain(entered.overflowMode)
    expect(entered.extent).toBeGreaterThan(0)
    expect(afterArrow.outerLeft).toEqual(entered.outerLeft)
    expect(afterArrow.geometry).toEqual(entered.geometry)

    stage = 'no Copy action or clipboard event'
    expect(copyEffects).toEqual({ activations: 0, copyEvents: 0, labelUnchanged: true })

    stage = 'painted focus-visible outline until Tab leaves'
    expect(rest.focusVisible).toBe(false)
    expect(entered.focusVisible).toBe(true)
    expect(entered.outline.width).toBeGreaterThan(0)
    expect(['none', 'hidden']).not.toContain(entered.outline.style)
    expect(entered.outline.color).not.toMatch(/^(?:transparent|rgba\(.+, 0\))$/u)
    expect(entered.outline).not.toEqual(rest.outline)
    expect(afterArrow.focused).toBe(true)
    expect(afterArrow.focusVisible).toBe(true)
    expect(afterArrow.outline).toEqual(entered.outline)
    expect(exited.focused).toBe(false)
    expect(exited.focusVisible).toBe(false)
    expect(exited.outline).toEqual(rest.outline)
    stage = 'passed'
  } catch {
    // Raw locator diagnostics can contain markup. Report the exact failed phase and samples only.
    expect.soft(stage, 'Native code keyboard witness failed at the recorded stage').toBe('passed')
  } finally {
    await readingReceipt(info, 'russian-reading-keyboard-code-scroll-300', {
      stage,
      samples,
      copyEffects,
    })
  }
}

type ReadingAxeDetails = Extract<Awaited<ReturnType<typeof checkAxe>>, { nodeStyles: unknown }>

function opaqueContrastChannels(color: string | null) {
  if (!color) return null
  if (/^#[\da-f]{6}$/iu.test(color))
    return [1, 3, 5].map((offset) => Number.parseInt(color.slice(offset, offset + 2), 16))
  if (/^rgb\(\d{1,3}, \d{1,3}, \d{1,3}\)$/u.test(color))
    return color.slice(4, -1).split(', ').map(Number)
  return null
}

function assessReadingContrast(sample: ReadingAxeDetails['nodeStyles']['incomplete'][number]) {
  const foreground = opaqueContrastChannels(sample.foreground)
  const background = opaqueContrastChannels(sample.background)
  const ratio = foreground && background ? scaleContrast(foreground, background) : null
  const { fontSizePx, fontWeight } = sample
  if (ratio === null || fontSizePx === null || fontWeight === null)
    return { ...sample, ratio, outcome: 'unresolved' }
  // WCAG AA large text: 18 pt regular, or 14 pt bold (CSS pixels at 96 dpi).
  const large = fontSizePx >= (fontWeight >= 700 ? (14 * 96) / 72 : 24)
  return { ...sample, ratio, outcome: ratio >= (large ? 3 : 4.5) ? 'pass' : 'fail' }
}

/**
 * Audit Base on the existing authenticated Russian ready pane, once per effective color
 * scheme. Keep the comparison separate from the Base Light design pairs.
 * @param ctx - The same scoped reading phase, with no synthetic material or progress.
 * @param readingContrastDetail - Include the separate manual review of axe contrast findings.
 */
async function witnessBaseReading(ctx: DesignContext, readingContrastDetail = false) {
  const { page, panel, info } = ctx
  await setOutline(ctx, 640, 'closed')
  await expect(page.locator('body[data-dsh-claude-style]')).toHaveCount(0)
  await page.addScriptTag({ content: axe.source })
  const backdrop = () => panel.evaluate((node) => getComputedStyle(node).backgroundColor)
  const dark = page.locator('body[data-ds-dark-theme]')
  await expect(dark).toHaveCount(0)
  const next = readingLocators(panel).material.getByRole('button', {
    name: /^(Следующий шаг|Next step)$/u,
  })
  /**
   * Save findings before the separate focused Next contrast probe can fail.
   * @param scheme - The effective Base scheme already verified by the caller.
   * @returns The existing overall audit and focused Next contrast record.
   */
  const audit = async (scheme: 'light' | 'dark') => {
    const backdropPaint = await backdrop()
    const before = info.errors.length
    const result = await checkAxe(panel, {
      reading: true,
      assert: expect.soft,
      readingContrastDetail,
    })
    const clean = info.errors.length === before
    if (readingContrastDetail) {
      if (!result || !('nodeStyles' in result)) throw new Error('Missing reading contrast findings')
      const { violations, incomplete } = result.nodeStyles
      await readingReceipt(info, `russian-reading-base-${scheme}-contrast-640`, {
        violations: violations.map(assessReadingContrast),
        incomplete: incomplete.map(assessReadingContrast),
      })
    }
    await next.press('Tab')
    await page.keyboard.press('Shift+Tab')
    await expect(next).toBeFocused()
    try {
      const contrast = await checkContrast(panel, 'reading', expect.soft)
      return { backdrop: backdropPaint, clean, contrast }
    } finally {
      await next.evaluate((button: HTMLButtonElement) => {
        button.blur()
      })
    }
  }
  const light = await audit('light')
  await page.emulateMedia({ colorScheme: 'dark' })
  try {
    await expect(dark).toHaveCount(1)
    await expect.poll(backdrop).not.toBe(light.backdrop)
    await readingReceipt(info, 'russian-reading-base-axe-640', { light, dark: await audit('dark') })
  } finally {
    await page.emulateMedia({ colorScheme: 'light' })
    await expect(dark).toHaveCount(0)
  }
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
 * Record actual CSS starts before the test runner can miss a short frame.
 * @param panel - The pane containing the current lesson and outline.
 * @returns A scoped probe that must be released before leaving the lesson.
 */
function watchOutlinePaint(panel: Locator) {
  return panel.locator('.dsh-learn-outline-pane').evaluateHandle((pane) => {
    const targets: string[] = []
    const observe = (event: Event) => {
      const { target } = event
      if (!(event instanceof AnimationEvent) || !(target instanceof HTMLElement)) return
      if (event.animationName !== 'dsh-learn-region-arrival') return
      targets.push(target.className)
      if (target.matches('.dsh-learn-outline')) {
        // Hold the real frame until user input or resize interrupts it; local read paint settles.
        for (const effect of target.getAnimations()) {
          if (effect instanceof CSSAnimation && effect.animationName === event.animationName) {
            effect.pause()
          }
        }
      }
    }
    pane.addEventListener('animationstart', observe)
    return {
      targets,
      release: () => {
        pane.removeEventListener('animationstart', observe)
        for (const effect of pane.getAnimations({ subtree: true })) {
          if (!(effect instanceof CSSAnimation)) continue
          if (
            effect.animationName === 'dsh-learn-region-arrival' &&
            effect.playState === 'paused'
          ) {
            effect.play()
          }
        }
      },
    }
  })
}

/**
 * Hold only outline arrival frames so real keyboard input and resize can interrupt one.
 * @param ctx - Owned reading pane already showing the accepted first step.
 */
async function observeOutlineToggle(ctx: DesignContext) {
  const { page, panel, info } = ctx
  const { bar, lesson, material, menu, outline } = readingLocators(panel)
  const current = outline.getByRole('button', { name: firstLesson, exact: true })
  const painted = panel.locator('.dsh-learn-reading [data-dsh-learn-arrival]')
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  await setOutline(ctx, wide, 'beside')
  await expect(outline).not.toHaveAttribute('data-dsh-learn-arrival', '')
  await setOutline(ctx, 640, 'closed')
  const before = await wideMaterialGeometry(material)
  const strip = () =>
    bar.evaluate((node) => {
      const { x, y, width } = node.getBoundingClientRect()
      const controls = [...node.querySelectorAll(':scope > button')].map((control) => {
        const bounds = control.getBoundingClientRect()
        return { x: bounds.x - x, y: bounds.y - y, width: bounds.width, height: bounds.height }
      })
      return { width, controls }
    })
  const beforeStrip = await strip()
  const held = await watchOutlinePaint(panel)
  const observed = () => held.evaluate(({ targets }) => targets)
  const open = async () => {
    await menu.press('Enter')
    await expect(current).toBeFocused()
    await expect(current).toHaveAttribute('aria-current', 'page')
    await expect(lesson).toBeHidden()
    expect(await strip()).toEqual(beforeStrip)
  }
  const close = async () => {
    await current.press('Escape')
    await expect(menu).toBeFocused()
    await expect(outline).toHaveCount(0)
    await expect(painted).toHaveCount(0)
    await firstStepSelected(panel)
    await readyHeading(panel, firstMaterial)
    expect(await wideMaterialGeometry(material)).toEqual(before)
    expect(await strip()).toEqual(beforeStrip)
  }
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await open()
    const name = 'dsh-learn-region-arrival'
    await expect(outline).toHaveCSS('animation-name', name)
    await expect.poll(observed).toEqual(['dsh-learn-outline'])
    await expect(painted).toHaveCount(1)
    await close()
    await open()
    await expect.poll(observed).toEqual(['dsh-learn-outline', 'dsh-learn-outline'])
    expect(await resizePane(panel, splitter, wide)).toBe(wide)
    await expect(panel.locator('.dsh-learn-reading[data-beside]')).toHaveCount(1)
    await expect(painted).toHaveCount(0)
    await selectedOutlineLesson(outline, firstLesson)
    await firstStepSelected(panel)

    await setOutline(ctx, 640, 'closed')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await open()
    await expect(outline).toHaveCSS('animation-name', 'none')
    await expect(painted).toHaveCount(0)
    await close()
    expect(await observed()).toEqual(['dsh-learn-outline', 'dsh-learn-outline'])
    await readingReceipt(info, 'russian-design-outline-toggle-motion', {
      closedMaterialGeometry: before,
      stableStripControls: beforeStrip,
      openPaint: name,
      resizePaint: false,
      reducedMotionPaint: false,
    })
  } finally {
    await held.evaluate((probe) => {
      probe.release()
    })
    await held.dispose()
    await page.emulateMedia({ reducedMotion: null })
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
  const before = await wideMaterialGeometry(material)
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
    expect(await wideMaterialGeometry(material)).toEqual(before)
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
      await expect(outline).toBeFocused()
      await expect(outline.locator('[data-dsh-learn-arrival], [role="status"]')).toHaveCount(0)
      await firstStepSelected(panel)
      await expectRetained()
      hold.release()
      await expect(failed).toHaveCount(0)
      await selectedOutlineLesson(outline, firstLesson)
      await expect(outline).toBeFocused()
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
 * @param observed - The arrival targets observed in this run's outline.
 */
async function captureOutlineRefusal(
  ctx: DesignContext,
  cell: DesignCell,
  observed: () => Promise<string[]>,
) {
  const { panel, page } = ctx
  await readyHeading(panel, firstMaterial)
  const { material, outline, stepFailure } = readingLocators(panel)
  await selectedOutlineLesson(outline, firstLesson)
  const before = await wideMaterialGeometry(material)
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
    expect(await wideMaterialGeometry(material)).toEqual(before)
    await expect.poll(observed).toEqual(['dsh-learn-outline-failure'])
    await expect(failed).not.toHaveAttribute('data-dsh-learn-arrival', '')
    await ctx.capture(cell, {
      state: 'outline-only error beside retained 2.1 step 1 material',
      source: 'synthetic',
      qualifier:
        'Exact getProgram refresh refused before Next could advance. The existing native 2.1 step 1 material remains visible; no missing-step or material refusal.',
    })
  } finally {
    await refusal.close()
  }
}

/**
 * Extend the existing wide refusal scenario, without adding another fixture or capture phase.
 * @param ctx - The active outline and material design batch.
 * @param cell - The existing wide outline-only error capture.
 */
async function captureNavigationError(ctx: DesignContext, cell: DesignCell) {
  const { panel, page } = ctx
  await observeOutlineToggle(ctx)
  await setOutline(ctx, cell.width, 'beside')
  const paint = await watchOutlinePaint(panel)
  const observed = () => paint.evaluate(({ targets }) => targets)
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await captureOutlineRefusal(ctx, cell, observed)
    await retryOutline(ctx)
    await expect.poll(observed).toEqual(['dsh-learn-outline-failure', 'dsh-learn-outline-modules'])
    await readingReceipt(ctx.info, 'russian-design-outline-read-paint', await observed())
  } finally {
    await paint.evaluate((probe) => {
      probe.release()
    })
    await paint.dispose()
    await page.emulateMedia({ reducedMotion: null })
  }
}

function narrowOutlinePairs(ctx: DesignContext, program: 'program21' | 'program22') {
  return [300, 480, 640].map((width) => {
    const tail = ` / ${String(width)} / Full content`
    const errorName = `02 Errors / Error / ${program} / navigation${tail}`
    const error = ctx.cells.find((cell) => cell.width === width && cell.name === errorName)
    if (!error) throw new Error('Missing an exact narrow outline error board')
    if (ctx.narrowOutlineSelection === 'errors') return { error, restored: undefined }
    const restoredName = `03 Recovery / Recovery / ${program} / navigation-restored${tail}`
    const restored = ctx.cells.find((cell) => cell.width === width && cell.name === restoredName)
    if (!restored) throw new Error('Missing an exact narrow outline recovery board')
    return { error, restored }
  })
}

async function checkNarrowOutlineProgress(outline: Locator) {
  await expect(outline.getByText('Python: от основ к практике', { exact: true })).toBeVisible()
  await expect(outline.getByText('Прогресс по курсу: 0%', { exact: true })).toBeVisible()
  await expect(
    outline.getByRole('meter', { name: 'Прогресс по курсу', exact: true }),
  ).toHaveAttribute('aria-valuenow', '0')
}

async function refuseNarrowOutline(ctx: DesignContext, next: Locator) {
  const refusal = await armRussianDesignRead(
    ctx.page,
    'getProgram',
    (input) => exactRussianReadAddress(input, courseAddress),
    'refuse',
  )
  try {
    await next.click()
    await expect.poll(refusal.seen, { message: 'Typed refusal delivered for Next' }).toBe(true)
  } finally {
    await refusal.close()
  }
}

/**
 * Check the open message on the outline surface and the hanging title from the exact error boards.
 * @param outline - The open narrow outline with the retained course header.
 * @param width - The current board width; the heading wraps at 300.
 */
async function checkNarrowOutlineError(outline: Locator, width: number) {
  const failure = outline.locator('.dsh-learn-outline-failure')
  const alert = failure.getByRole('alert')
  const heading = alert.getByRole('heading', { name: 'Не удалось загрузить уроки', exact: true })
  const icon = heading.locator('svg[aria-hidden="true"]')
  const hint = alert.getByText(
    'Оглавление курса пока недоступно. Текущий урок и прежние результаты не изменились. Меню можно закрыть и вернуться к шагу.',
    { exact: true },
  )
  const retry = failure.getByRole('button', { name: 'Повторить загрузку', exact: true })
  await expect(icon).toBeVisible()
  await expect(hint).toBeVisible()
  await expect(retry).toBeEnabled()
  await expect(failure).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  const [headingBox, hintBox, retryBox] = await Promise.all([
    heading.boundingBox(),
    hint.boundingBox(),
    retry.boundingBox(),
  ])
  if (!headingBox || !hintBox || !retryBox) throw new Error('Missing narrow outline error geometry')
  expect(hintBox.x).toBeCloseTo(headingBox.x, 0)
  expect(retryBox.x).toBeCloseTo(hintBox.x, 0)
  expect(hintBox.y).toBeGreaterThan(headingBox.y + headingBox.height)
  expect(retryBox.y).toBeGreaterThan(hintBox.y + hintBox.height)

  const lines = await icon.evaluate((mark) => {
    const text = mark.nextElementSibling
    if (!text) throw new Error('Missing outline error title text')
    const range = document.createRange()
    range.selectNodeContents(text)
    const { right } = mark.getBoundingClientRect()
    return [...range.getClientRects()]
      .filter(({ width }) => width > 0)
      .map(({ left }) => left - right)
  })
  const [first, ...wrapped] = lines
  if (first === undefined) throw new Error('Missing outline error title line')
  expect(first).toBeGreaterThan(0)
  if (width === 300) expect(wrapped.length).toBeGreaterThan(0)
  for (const inset of wrapped) expect(inset).toBeCloseTo(first, 0)
}

/**
 * Retry only the failed outline. A held successful reply must not read or replace the step.
 * @param ctx - Owned page showing the narrow error overlay.
 * @param lesson - Exact lesson still selected behind the overlay.
 * @param checkRetained - Assertion against the original native material and first marker.
 */
async function restoreNarrowOutline(
  ctx: DesignContext,
  lesson: string,
  checkRetained: () => Promise<void>,
) {
  const { outline } = readingLocators(ctx.panel)
  const failed = outline.locator('.dsh-learn-outline-failure')
  const retry = failed.getByRole('button', { name: 'Повторить загрузку', exact: true })
  const hold = await armRussianDesignRead(
    ctx.page,
    'getProgram',
    (input) => exactRussianReadAddress(input, courseAddress),
    'hold',
  )
  try {
    await expect(retry).toBeEnabled()
    await retry.click()
    await expect.poll(hold.seen, { message: 'Native outline Retry reply was held' }).toBe(true)
    await expect(retry).toBeDisabled()
    await checkRetained()
    hold.release()
    await expect(failed).toHaveCount(0)
    await selectedOutlineLesson(outline, lesson)
    await checkNarrowOutlineProgress(outline)
    await checkRetained()
  } finally {
    await hold.close()
  }
}

/**
 * Next refreshes the outline before advancing, so a typed refusal must keep the original step.
 * Both selections verify native recovery; only the full selection records its restored PNGs.
 * @param ctx - Owned reading pane on the native lesson for this pair.
 * @param pair - The exact error original and, when selected, the restored original at its width.
 * @param pair.error - The typed navigation refusal original.
 * @param pair.restored - The same lesson's native recovery original in the full selection.
 * @param lesson - Exact selected lesson title, including its ordinal.
 * @param heading - Exact first-step material heading for this lesson.
 */
async function captureNarrowOutlinePair(
  ctx: DesignContext,
  { error, restored }: ReturnType<typeof narrowOutlinePairs>[number],
  lesson: string,
  heading: string,
) {
  const { page, panel } = ctx
  const { bar, lesson: lessonPane, material, outline, ready, stepFailure } = readingLocators(panel)
  const summary = lessonPane.locator('.dsh-learn-lesson-summary h2')
  const width = error.width
  await setOutline(ctx, width, 'closed')
  await readyHeading(panel, heading)
  const next = material.getByRole('button', { name: 'Следующий шаг', exact: true })
  const shown = await ready.evaluateHandle((body) => body)
  const checkRetained = async () => {
    await expect(summary).toHaveText(lesson)
    await expect(bar.locator('button[aria-current="step"]')).toHaveAttribute(
      'aria-label',
      'Шаг 1 из 6, текст, текущий, не пройден',
    )
    await expect(stepFailure).toHaveCount(0)
    expect(await ready.evaluate((body, original) => body === original, shown)).toBe(true)
  }
  const reads = { program: 0, step: 0 }
  const count = (request: Request) => {
    if (unaryAddress(request, 'getProgram')) reads.program++
    if (unaryAddress(request, 'getStep')) reads.step++
  }
  page.on('request', count)
  try {
    await checkRetained()
    await refuseNarrowOutline(ctx, next)
    await setOutline(ctx, width, 'overlay')
    await checkNarrowOutlineError(outline, width)
    await checkNarrowOutlineProgress(outline)
    await setOutline(ctx, width, 'closed')
    await readyHeading(panel, heading)
    await expect(next).toBeEnabled()
    await checkRetained()
    await setOutline(ctx, width, 'overlay')
    await expect(
      outline.getByRole('button', { name: 'Повторить загрузку', exact: true }),
    ).toBeEnabled()
    expect(reads).toEqual({ program: 1, step: 0 })
    await ctx.capture(error, {
      state: `Outline overlay error, exact lesson ${lesson}, step 1 retained`,
      source: 'synthetic',
      qualifier:
        'Only Next’s exact getProgram was refused (dsh-learn/storage-unavailable). The native step remains intact behind the overlay, with native progress 0%.',
    })
    await restoreNarrowOutline(ctx, lesson, checkRetained)
    expect(reads).toEqual({ program: 2, step: 0 })
    if (restored) {
      await ctx.capture(restored, {
        state: `Restored outline overlay, exact current lesson ${lesson}, step 1 retained`,
        source: 'native',
        qualifier:
          'One exact same-course getProgram Retry delivered the held native success; no step reread and no projected progress.',
      })
    }
    await setOutline(ctx, width, 'closed')
    await readyHeading(panel, heading)
    await expect(next).toBeEnabled()
    await checkRetained()
    expect(reads).toEqual({ program: 2, step: 0 })
  } finally {
    page.off('request', count)
    await shown.dispose()
  }
}

async function captureNarrowOutlineRecovery(ctx: DesignContext) {
  const first = narrowOutlinePairs(ctx, 'program21')
  const second = narrowOutlinePairs(ctx, 'program22')
  await selectNativePythonStep(ctx.panel)
  for (const pair of first) await captureNarrowOutlinePair(ctx, pair, firstLesson, firstMaterial)
  await setOutline(ctx, 640, 'overlay')
  const { outline } = readingLocators(ctx.panel)
  await outline.getByRole('button', { name: secondLesson, exact: true }).click()
  for (const pair of second) await captureNarrowOutlinePair(ctx, pair, secondLesson, secondMaterial)
}

type InterruptionContext = Pick<DesignContext, 'page' | 'panel' | 'info'>
type InterruptionMotion = 'normal' | 'reduced'
type InterruptionFrame = Awaited<ReturnType<typeof transitionFrame>>

function competingMarker(panel: Locator, ordinal: number) {
  const { bar } = readingLocators(panel)
  return bar.getByRole('button', { name: new RegExp(`^Step ${String(ordinal)} of 6, `, 'u') })
}

function addressedPythonStep(ordinal: number) {
  return { ...courseAddress, stepId: readingRecordId(readingLessonSlot(pythonModule, 1) + ordinal) }
}

/**
 * Report only comparisons: a malformed wire value must not spill into an assertion diff.
 * @param step - Correlated native step reply.
 * @param address - Fixed fixture address.
 * @param graded - Whether the independent expected fixture grade should already count.
 */
function verifyChoiceStep(
  step: unknown,
  address: ReturnType<typeof addressedPythonStep>,
  graded: boolean,
) {
  const exercise = responseField(step, 'exercise')
  const budget = responseField(exercise, 'budget')
  const effective = responseField(exercise, 'effective')
  expect(responseField(step, 'courseId') === address.courseId, 'Exact fixture course').toBe(true)
  expect(responseField(step, 'stepId') === address.stepId, 'Exact fixture step').toBe(true)
  expect(responseField(step, 'stepVersion') === 1, 'Expected semantic version').toBe(true)
  expect(responseField(step, 'presentationRevision') === 0, 'Expected presentation').toBe(true)
  expect(responseField(exercise, 'variant') === null, 'No variant').toBe(true)
  expect(responseField(exercise, 'unreadableCount') === 0, 'No unreadable submissions').toBe(true)
  expect(responseField(step, 'completed') === graded, 'Expected completion').toBe(true)
  expect(responseField(budget, 'reserved') === 0, 'No reserved attempts').toBe(true)
  expect(responseField(budget, 'used') === (graded ? 1 : 0), 'Expected used attempts').toBe(true)
  expect(responseField(effective, 'points') === (graded ? 2 : 0), 'Expected points').toBe(true)
  expect(
    responseField(effective, 'lastAttemptNumber') === (graded ? 1 : null),
    'Expected last attempt',
  ).toBe(true)
}

/**
 * One fresh choice, one deliberate send, then only ordinary read navigation. The visible grade
 * must already exist before readback; that read cannot turn a failed recovery into a visible pass.
 * @param ctx - The authenticated reading pane and private receipt destination.
 * @param verify - Re-prove the existing stand and page for the original send.
 * @param openLibrary - Existing native library entry, after its write guards are installed.
 */
export async function witnessNativeChoiceLoss(
  ctx: InterruptionContext,
  verify: () => void,
  openLibrary: () => Promise<void>,
) {
  const { page, panel, info } = ctx
  verify()
  const { bar, lesson } = readingLocators(panel)
  const marker = bar.getByRole('button', { name: /^Шаг 3 из 6, /u })
  const summary = lesson.locator('.dsh-learn-lesson-summary')
  const send = panel.getByRole('button', { name: 'Отправить на проверку', exact: true })
  const group = panel.getByRole('radiogroup', { name: 'Выберите один вариант из списка' })
  const option = group.getByRole('radio', { name: /^Одновременно получить ответы/u })
  const address = addressedPythonStep(3)
  const loss = await armRussianChoiceLoss(page, address, 'http', verify)
  let visibleResult = false
  let nativeReadback = false
  let observedRecovery = false
  try {
    await openLibrary()
    await selectNativePythonStep(panel)
    const before = await readChoiceLossStep(page, address, () => marker.press('Enter'))
    await readyHeading(panel, asyncSingleChoiceHeading)
    await expect(marker).toHaveAttribute('aria-current', 'step')
    verifyChoiceStep(before, address, false)
    const exercise = responseField(before, 'exercise')
    expect(responseField(exercise, 'lastSubmission') === null).toBe(true)
    const draft = responseField(exercise, 'draft')
    expect(responseField(draft, 'state') === 'none', 'No saved answer before the trial').toBe(true)
    await expect(summary.getByText('Шаги: 0/6', { exact: true })).toBeVisible()
    await expect(summary.getByText('Баллы: 0/5', { exact: true })).toBeVisible()
    await expect(send).toBeDisabled()
    await expect(option).not.toBeChecked()
    await option.press('Space')
    await expect(option).toBeChecked()
    await expect(send).toBeEnabled()
    verify()
    loss.arm()
    await send.click()
    await loss.waitForLoss()

    await expect(panel.getByText('Ответ верный', { exact: true })).toBeVisible()
    await expect(panel.getByText('Попытка 1: 2 из 2 баллов', { exact: true })).toBeVisible()
    await expect(send).toBeDisabled()
    await expect(summary.getByText('Шаги: 1/6', { exact: true })).toBeVisible()
    await expect(summary.getByText('Баллы: 2/5', { exact: true })).toBeVisible()
    visibleResult = true
    await loss.settleResolutions()
    const { resolveBeforeFailure, sameIdGradedAfterFailure } = loss.evidence
    observedRecovery = !resolveBeforeFailure && sameIdGradedAfterFailure

    const otherMarker = bar.getByRole('button', { name: /^Шаг 2 из 6, /u })
    await otherMarker.press('Enter')
    await expect(otherMarker).toHaveAttribute('aria-current', 'step')
    const after = await readChoiceLossStep(page, address, () => marker.press('Enter'))
    const last = responseField(responseField(after, 'exercise'), 'lastSubmission')
    expect(loss.matchesOutcome(last), 'The native result belongs to the original submission').toBe(
      true,
    )
    expect(responseField(last, 'status') === 'graded', 'Native outcome is graded').toBe(true)
    verifyChoiceStep(after, address, true)
    nativeReadback = true
  } finally {
    try {
      await loss.close()
    } finally {
      await readingReceipt(info, 'native-choice-reply-loss', {
        ...loss.evidence,
        visibleResult,
        nativeReadback,
        recovery: observedRecovery
          ? 'Same-ID graded status requested after browser failure, with visible result; stream not controlled'
          : 'Loss-triggered recovery unproved; a change-stream race is possible',
      })
    }
  }
  const { originals, forwards, accepted, aborted, browserReply } = loss.evidence
  expect({ originals, forwards, accepted, aborted, browserReply }).toEqual({
    originals: 1,
    forwards: 1,
    accepted: true,
    aborted: true,
    browserReply: false,
  })
}

/**
 * Drive the shared course by its real lesson markers, without a projected or fulfilled result.
 * @param panel - The Russian Learn pane in the verified disposable workspace.
 * @param verify - Re-prove the launcher child and page origin before the next learner action.
 */
export async function witnessNativeChoice(panel: Locator, verify: () => void) {
  verify()
  await selectNativePythonStep(panel)
  const { bar, lesson } = readingLocators(panel)
  const send = panel.getByRole('button', { name: 'Отправить на проверку', exact: true })
  const single = panel.getByRole('radiogroup', { name: 'Выберите один вариант из списка' })
  const multiple = panel.getByRole('group', { name: 'Выберите все подходящие ответы из списка' })
  const next = panel.getByRole('button', { name: 'Следующий шаг', exact: true })
  const summary = lesson.locator('.dsh-learn-lesson-summary')
  const open = async (position: number, form: Locator) => {
    verify()
    const marker = bar.getByRole('button', {
      name: new RegExp(`^Шаг ${String(position)} из 6, `, 'u'),
    })
    await marker.press('Enter')
    await expect(marker).toHaveAttribute('aria-current', 'step')
    await expect(form).toBeVisible()
  }
  const submit = async (title: string, attempt: string) => {
    verify()
    await send.click()
    await expect(panel.getByText(title, { exact: true })).toBeVisible()
    await expect(panel.getByText(attempt, { exact: true })).toBeVisible()
    await expect(send).toBeDisabled()
  }

  await open(3, single)
  await readyHeading(panel, asyncSingleChoiceHeading)
  await expect(send).toBeDisabled()
  const http = single.getByRole('radio', { name: /^Одновременно получить ответы/u })
  verify()
  await http.press('Space')
  await expect(http).toBeFocused()
  await expect(http).toBeChecked()
  await submit('Ответ верный', 'Попытка 1: 2 из 2 баллов')

  await open(4, multiple)
  await expect(next).toBeEnabled()
  const before = await summary.innerText()
  verify()
  await send.click()
  await expect(
    panel.getByText('Выберите хотя бы один вариант ответа.', { exact: true }),
  ).toBeVisible()
  await expect(summary).toHaveText(before, { useInnerText: true })
  await expect(next).toBeEnabled()

  const sleep = multiple.getByRole('checkbox', { name: /^await asyncio\.sleep/u })
  const asyncHttp = multiple.getByRole('checkbox', { name: /^await session\.get/u })
  const blocking = multiple.getByRole('checkbox', { name: /^time\.sleep/u })
  verify()
  await sleep.check()
  await submit('Ответ частично верный', 'Попытка 1: 1 из 2 баллов')
  await expect(sleep).toBeChecked()
  verify()
  await panel.getByRole('button', { name: 'Изменить ответ', exact: true }).click()
  await asyncHttp.check()
  await submit('Ответ верный', 'Попытка 2: 2 из 2 баллов')
  verify()
  await panel.getByRole('button', { name: 'Новая попытка', exact: true }).click()
  await expect(sleep).toBeChecked()
  await asyncHttp.uncheck()
  await blocking.check()
  await submit('Ответ неверный', 'Попытка 3: 0 из 2 баллов')
  await expect(panel.getByText('Лучший результат: 2 из 2 баллов', { exact: true })).toBeVisible()
  await expect(sleep).toBeChecked()
  await expect(blocking).toBeChecked()
  await expect(next).toBeEnabled()

  await open(6, single)
  verify()
  await single.getByRole('radio', { name: /^Вызвать await asyncio\.sleep/u }).check()
  await submit('Ответ верный', 'Попытка 1: 0 из 0 баллов')
  await expect(panel.getByText('Шаг завершён, баллы не начислены.', { exact: true })).toBeVisible()
}

const choiceDeliverySamples = [
  { position: 3, holdMs: 200 },
  { position: 4, holdMs: 2_000 },
] as const

/**
 * Diagnose delivery to the client after the Host has already answered. No form is edited.
 * @param ctx - Native fixed-width Learn pane and private diagnostic evidence location.
 * @param sample - Exact fixture marker and experimental client hold, not a latency threshold.
 * @param verify - Re-prove the existing strict listener and authenticated page before forwarding.
 */
async function observeChoiceDelivery(
  ctx: InterruptionContext,
  sample: (typeof choiceDeliverySamples)[number],
  verify: () => void,
) {
  const { page, panel, info } = ctx
  const { position, holdMs } = sample
  const { bar, skeleton, ready, stepFailure } = readingLocators(panel)
  const marker = bar.getByRole('button', {
    name: new RegExp(`^Шаг ${String(position)} из 6, `, 'u'),
  })
  const address = addressedPythonStep(position)
  const matches = (input: unknown) => exactRussianReadAddress(input, address)
  const label = `choice-task-fetch-diagnostic-step-${String(position)}`
  const before = await transitionFrame(panel, info, `${label}-before`, false)
  verify()
  const held = await armRussianDesignRead(
    page,
    'getStep',
    (input) => {
      if (!matches(input)) return false
      verify()
      return true
    },
    'hold',
  )
  let reads = 0
  const countRead = (request: Request) => {
    const read = unaryAddress(request, 'getStep')
    if (read && matches(read.input)) reads++
  }
  page.on('request', countRead)
  try {
    let observedHoldMs: number
    try {
      await marker.press('Enter')
      await expect
        .poll(held.seen, { timeout: 6_000, message: 'Native choice reply is held' })
        .toBe(true)
      const observedAt = performance.now()
      await delay(holdMs)
      await expect(marker).toHaveAttribute('aria-current', 'step')
      await expect(skeleton).toBeVisible()
      await expect(ready).toHaveCount(0)
      await expect(stepFailure).toHaveCount(0)
      const pending = await transitionFrame(panel, info, `${label}-held`, false)
      expectStablePendingFrame(before, pending, 640)
      observedHoldMs = Math.round(performance.now() - observedAt)
    } finally {
      held.release()
      await held.close()
    }
    await expect(marker).toHaveAttribute('aria-current', 'step')
    await expect(skeleton).toHaveCount(0)
    await expect(stepFailure).toHaveCount(0)
    const controls = await releasedChoiceControls(panel, position)
    const after = await transitionFrame(panel, info, `${label}-released`, false)
    expectStablePendingFrame(before, after, 640)
    expect(reads).toBe(1)
    await readingReceipt(info, label, { reads, holdMs, observedHoldMs, controls })
  } finally {
    page.off('request', countRead)
  }
}

/**
 * @param panel - The pane after releasing the real choice read.
 * @param position - Exact fixture marker determining the form kind.
 * @returns Geometry of the available unchecked choice and Next controls.
 */
async function releasedChoiceControls(panel: Locator, position: 3 | 4) {
  const single = position === 3
  const form = single
    ? panel.getByRole('radiogroup', { name: 'Выберите один вариант из списка', exact: true })
    : panel.getByRole('group', { name: 'Выберите все подходящие ответы из списка', exact: true })
  const role = single ? 'radio' : 'checkbox'
  const options = form.getByRole(role)
  const next = panel.getByRole('button', { name: 'Следующий шаг', exact: true })
  await expect(form).toBeVisible()
  await expect(options).toHaveCount(single ? 6 : 5)
  await expect(form.getByRole(role, { checked: true })).toHaveCount(0)
  await expect(options.first()).toBeEnabled()
  await expect(next).toBeEnabled()
  const firstOption = await options.first().boundingBox()
  const nextBox = await next.boundingBox()
  if (!firstOption || !nextBox) throw new Error('Missing native choice or Next geometry')
  expect(nextBox.y).toBeGreaterThan(firstOption.y)
  return { firstOption, next: nextBox }
}

/**
 * @param ctx - Existing authenticated Russian fixture pane.
 * @param verify - Existing strict stand and page binding check.
 */
export async function witnessNativeChoiceTransition(ctx: InterruptionContext, verify: () => void) {
  const { panel, page } = ctx
  verify()
  await selectNativePythonStep(panel)
  await page.setViewportSize({ width: 2300, height: 900 })
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  expect(await resizePane(panel, splitter, 640)).toBe(640)
  for (const sample of choiceDeliverySamples) await observeChoiceDelivery(ctx, sample, verify)
}

async function observeReleasedStep(
  panel: Locator,
  control: Awaited<ReturnType<typeof controlNextRead>>,
) {
  await control.release()
  await panel.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve()
          })
        })
      }),
  )
  expect(control.state).toMatchObject({ held: 1, refused: 0, released: 1 })
}

/**
 * Retain independently measured geometry and current CSS state at each reduced-motion checkpoint.
 * @param ctx - The visible Learn pane and its private evidence location.
 * @param label - The precise phase before or after a native action.
 * @param motion - The opt-in mode; the prior normal witness retains its original outputs.
 * @returns The frame used for within-width comparisons.
 */
async function interruptionFrame(
  ctx: InterruptionContext,
  label: string,
  motion: InterruptionMotion,
) {
  const { panel, info } = ctx
  if (motion === 'normal') return transitionFrame(panel, info, label)
  const name = `${label}-reduced`
  const frame = await transitionFrame(panel, info, name)
  const paint = await panel.evaluate((node) => ({
    reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
    arrivalMarkers: node.querySelectorAll('[data-dsh-learn-arrival]').length,
    animations: node.getAnimations({ subtree: true }).flatMap((effect) => {
      if (!(effect instanceof CSSAnimation)) return []
      const name = effect.animationName
      return name === 'dsh-learn-region-arrival' || name === 'dsh-learn-skeleton-shimmer'
        ? [name]
        : []
    }),
    shimmer: [...node.querySelectorAll('[data-dsh-learn-skeleton="material"] span')].map(
      (bar) => getComputedStyle(bar).animationName,
    ),
  }))
  await readingReceipt(info, `${name}-metrics`, { frame, paint })
  expect(paint).toMatchObject({ reduced: true, arrivalMarkers: 0, animations: [] })
  for (const name of paint.shimmer) expect(name).toBe('none')
  return frame
}

/**
 * New step selections deliberately return to the top. With both samples at that origin, the
 * geometry does not need scroll compensation; the skeleton itself can change body height.
 * @param initial - The previously ready lesson at its top.
 * @param pending - The held request at the same width, before starting the next action.
 * @param width - The exact width assigned to this witness.
 */
function expectStablePendingFrame(
  initial: InterruptionFrame,
  pending: InterruptionFrame,
  width = 480,
) {
  expect(initial.width).toBe(width)
  expect(initial.scroll).toBe(0)
  expect(pending).toMatchObject({ width: initial.width, scroll: initial.scroll })
  for (const region of ['header', 'rail', 'content'] as const) {
    expect(initial[region], `${region} in the ready lesson`).not.toBeNull()
    expect(pending[region], `${region} during the same-width read`).toEqual(initial[region])
  }
}

/**
 * A marker must be accepted while the preceding Next is still waiting, with no outgoing material
 * under the pending target and no replay after native browser settlement of the older carrier.
 * @param ctx - The installed English Learn pane with the native Python step 1 open.
 * @param motion - The explicit installed preference being witnessed.
 */
async function observeCompetingStep(ctx: InterruptionContext, motion: InterruptionMotion) {
  const { page, panel, info } = ctx
  const next = panel.getByRole('button', { name: 'Next step', exact: true })
  const { ready, skeleton, stepFailure } = readingLocators(panel)
  const second = competingMarker(panel, 2)
  const third = competingMarker(panel, 3)
  const control = await controlNextRead(page, addressedPythonStep(2))
  const label = 'dsl85-competing-step'
  try {
    const initial = await interruptionFrame(ctx, `${label}-initial`, motion)
    await next.click()
    await expect.poll(() => control.state.held).toBe(1)
    await expect(second).toHaveAttribute('aria-current', 'step')
    await expect(skeleton).toBeVisible()
    await expect(ready).toHaveCount(0)
    const pending = await interruptionFrame(ctx, `${label}-next-held`, motion)
    if (motion === 'reduced') expectStablePendingFrame(initial, pending)
    await third.press('Enter')
    await readyHeading(panel, asyncSingleChoiceHeading)
    await expect(third).toBeFocused()
    await expect(third).toHaveAttribute('aria-current', 'step')
    const accepted = await interruptionFrame(ctx, `${label}-new-target`, motion)
    await observeReleasedStep(panel, control)
    if (motion === 'reduced') {
      await readingReceipt(info, `${label}-settlement-reduced`, control.state)
      await expect(second).not.toHaveAttribute('aria-current', 'step')
    }
    await readyHeading(panel, asyncSingleChoiceHeading)
    await expect(third).toBeFocused()
    await expect(third).toHaveAttribute('aria-current', 'step')
    await expect(skeleton).toHaveCount(0)
    await expect(stepFailure).toHaveCount(0)
    expect(await interruptionFrame(ctx, `${label}-late-settled`, motion)).toEqual(accepted)
    if (motion === 'normal') await readingReceipt(info, `${label}-settlement`, control.state)
  } finally {
    await control.close()
  }
}

/**
 * Resize a still-pending material target rather than repeating the earlier outline-only resize.
 * Then leave through the actual lesson return and verify that the late reply never leaves My Learning.
 * @param ctx - The installed pane on the accepted step 3 at 480 CSS px.
 * @param motion - The explicit installed preference being witnessed.
 */
async function observePendingStepReturn(ctx: InterruptionContext, motion: InterruptionMotion) {
  const { page, panel, info } = ctx
  const { bar, outline, ready, skeleton } = readingLocators(panel)
  const back = bar.getByRole('button', { name: 'My Learning', exact: true })
  const home = panel.getByRole('heading', { name: 'My Learning', exact: true })
  const fourth = competingMarker(panel, 4)
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  const control = await controlNextRead(page, addressedPythonStep(4))
  const label = 'dsl85-pending-step-return'
  try {
    const initial =
      motion === 'reduced' ? await interruptionFrame(ctx, `${label}-initial`, motion) : undefined
    await fourth.press('Enter')
    await expect.poll(() => control.state.held).toBe(1)
    await expect(fourth).toBeFocused()
    await expect(fourth).toHaveAttribute('aria-current', 'step')
    await expect(skeleton).toBeVisible()
    await expect(outline).toBeHidden()
    const pending = await interruptionFrame(ctx, `${label}-pending-480`, motion)
    expect(pending.width).toBe(480)
    if (initial) expectStablePendingFrame(initial, pending)
    expect(await resizePane(panel, splitter, wide)).toBe(wide)
    await expect(panel.locator('.dsh-learn-reading[data-beside]')).toBeVisible()
    await expect(outline.getByRole('button', { name: firstLesson, exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(fourth).toBeFocused()
    await expect(fourth).toHaveAttribute('aria-current', 'step')
    await expect(skeleton).toBeVisible()
    await expect(ready).toHaveCount(0)
    const resized = await interruptionFrame(ctx, `${label}-pending-1440`, motion)
    if (motion === 'reduced') {
      // The beside outline changes the column edges and can reflow the strip; compare only the scroll origin across widths.
      expect(resized).toMatchObject({ width: wide, scroll: pending.scroll })
    }
    await back.press('Enter')
    await expect(home).toBeVisible()
    await expect(home).toBeFocused()
    await expect(panel.locator('[data-dsh-learn-list="ready"]')).toBeVisible()
    await expect(panel.locator('.dsh-learn-reading')).toHaveCount(0)
    const returned = await interruptionFrame(ctx, `${label}-back-before-release`, motion)
    await observeReleasedStep(panel, control)
    if (motion === 'reduced')
      await readingReceipt(info, `${label}-settlement-reduced`, control.state)
    await expect(home).toBeVisible()
    await expect(home).toBeFocused()
    await expect(panel.locator('.dsh-learn-reading')).toHaveCount(0)
    expect(await interruptionFrame(ctx, `${label}-back-after-release`, motion)).toEqual(returned)
    if (motion === 'normal') await readingReceipt(info, `${label}-settlement`, control.state)
  } finally {
    await control.close()
  }
}

/**
 * Catch brief region starts between screenshots without holding or modifying the actual CSS.
 * @param ctx - The installed pane, before opening the lesson.
 * @param run - The same interruption sequence, under the explicit reduced-motion preference.
 */
async function withReducedReadingMotion(ctx: InterruptionContext, run: () => Promise<void>) {
  const { page, panel, info } = ctx
  await page.emulateMedia({ reducedMotion: 'reduce' })
  try {
    const probe = await panel.evaluateHandle((node) => {
      const starts: string[] = []
      const observe = (event: Event) => {
        if (!(event instanceof AnimationEvent)) return
        const { animationName } = event
        if (
          animationName === 'dsh-learn-region-arrival' ||
          animationName === 'dsh-learn-skeleton-shimmer'
        ) {
          starts.push(animationName)
        }
      }
      node.addEventListener('animationstart', observe)
      return () => {
        node.removeEventListener('animationstart', observe)
        return starts
      }
    })
    let starts: string[]
    try {
      await run()
    } finally {
      try {
        starts = await probe.evaluate((stop) => stop())
        await readingReceipt(info, 'dsl85-reduced-reading-animation-starts', starts)
      } finally {
        await probe.dispose()
      }
    }
    expect(starts).toEqual([])
  } finally {
    await page.emulateMedia({ reducedMotion: null })
  }
}

/**
 * @param ctx - The authenticated DSL-85 completion pane on My Learning.
 * @param motion - Normal keeps the original witness; reduced also measures the matching frames.
 */
export async function witnessMissingReadingInterruptions(
  ctx: InterruptionContext,
  motion: InterruptionMotion = 'normal',
) {
  const { page, panel } = ctx
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  expect(await resizePane(panel, splitter, 480)).toBe(480)
  const run = async () => {
    await selectNativePythonStep(panel)
    await test.step('Accept a competing marker before the held Next settles', () =>
      observeCompetingStep(ctx, motion))
    await test.step('Resize during a held material read and return before the late reply', () =>
      observePendingStepReturn(ctx, motion))
  }
  if (motion === 'reduced') await withReducedReadingMotion(ctx, run)
  else await run()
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
async function captureReadingBoards(ctx: DesignContext) {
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
  const selectFirst = await openFixtureProgram(panel)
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

/**
 * Run the existing reading boards unchanged. Supplemental witnesses either use the same
 * Russian A/B run or the independent native legacy fixture, never a new board assignment.
 * @param ctx - Owned page and verified selection for the reading phase.
 */
export async function captureReadingDesign(ctx: DesignContext) {
  if (ctx.cells.some((cell) => cell.group === NARROW_OUTLINE_RECOVERY)) {
    await captureNarrowOutlineRecovery(ctx)
    return
  }
  const witness = process.env.DSH_LEARN_DESIGN_READING_WITNESS
  if (witness === LEGACY_IMAGE_WITNESS) {
    await witnessLegacyImage(ctx)
    return
  }
  const nativeMaterialOnly = witness === NATIVE_MATERIAL_ONLY
  const witnessOnly = nativeMaterialOnly || witness === POPULATED_OUTLINE_ONLY
  if (witnessOnly) {
    if (ctx.cells.length !== 0 || ctx.fullHeight)
      throw new Error('The board-free witness must run without a design board selection')
  } else {
    await captureReadingBoards(ctx)
    if (witness !== populatedOutlineWitness) return
    if (!ctx.fullHeight) throw new Error('Reading witnesses require an explicitly selected A/B run')
  }
  if (nativeMaterialOnly) {
    await selectNativePythonStep(ctx.panel)
    try {
      await witnessBaseReading(ctx, true)
    } finally {
      // Record input independently, even if a fixture or audit assertion fails early.
      await witnessKeyboardCodeScroll(ctx)
    }
    return
  }
  await witnessPopulatedOutline(ctx, witnessOnly)
  await reopenNativePythonStep(ctx)
  await witnessLocalCodeScroll(ctx)
  await witnessBaseReading(ctx)
}
