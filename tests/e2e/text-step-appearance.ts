import { expect, type Locator, test, type TestInfo } from '@playwright/test'

import { checkAxe, checkContrast, resizePane } from './library-appearance.ts'

/** @param panel - The installed Learn pane on the unfiltered All Courses list. */
export async function openReadingSample(panel: Locator) {
  await panel.getByRole('button', { name: 'Маршрут по кварталу', exact: true }).press('Enter')
  await panel.getByRole('button', { name: 'Content', exact: true }).press('Enter')
  await panel.getByRole('button', { name: '1.1 Чтение схемы', exact: true }).press('Enter')
  await expect(
    panel.getByRole('heading', { name: 'Start here: Север и масштаб', exact: true }),
  ).toBeVisible()
}

/**
 * Measure the installed content relative to its actual pane in both outline layouts.
 * @param panel - The installed reading view.
 * @param width - The current matrix width, not a responsive breakpoint.
 * @returns The occupied reading width for comparison with the adjacent outline.
 */
async function checkReadingColumn(panel: Locator, width: number) {
  const pane = panel.locator('.dsh-learn-lesson-pane')
  const title = pane.getByRole('heading', { name: 'Start here: Север и масштаб', level: 2 })
  const lesson = panel.getByRole('heading', { name: 'Чтение схемы', exact: true })
  const prose = pane.getByText(/^Найдите стрелку севера\./u)
  const code = pane.locator('pre').filter({ hasText: 'const distance = 3 * scale' })
  const theory = pane.getByText('Theory · 0 points', { exact: true })
  const next = pane.getByRole('button', { name: 'Next step', exact: true })
  const [paneBox, titleBox, proseBox, codeBox] = await Promise.all(
    [pane, title, prose, code].map((element) => element.boundingBox()),
  )
  if (!paneBox || !titleBox || !proseBox || !codeBox)
    throw new Error('Missing installed reading column bounds')
  const [theoryBox, nextBox] = await Promise.all([theory.boundingBox(), next.boundingBox()])
  if (!theoryBox || !nextBox) throw new Error('Missing installed lower action bounds')
  const paneCenter = paneBox.x + paneBox.width / 2
  expect(titleBox.x + titleBox.width / 2).toBeCloseTo(paneCenter, 0)
  expect(codeBox.x + codeBox.width / 2).toBeCloseTo(paneCenter, 0)
  expect(proseBox.x).toBeCloseTo(codeBox.x, 0)
  expect(nextBox.x).toBeCloseTo(proseBox.x, 0)
  expect(proseBox.y).toBeGreaterThanOrEqual(titleBox.y + titleBox.height)
  expect(theoryBox.y).toBeGreaterThan(codeBox.y + codeBox.height)
  expect(nextBox.y).toBeGreaterThan(theoryBox.y + theoryBox.height)
  if (width === 1440) {
    expect(proseBox.width).toBeLessThan(codeBox.width)
    expect(proseBox.width).toBeGreaterThan(codeBox.width / 2)
  }
  await expect(title).toHaveCSS('text-align', 'center')
  const textSize = (node: Locator) =>
    node.evaluate((element) => parseFloat(getComputedStyle(element).fontSize))
  const [titleSize, lessonSize, proseSize] = await Promise.all([
    textSize(title),
    textSize(lesson),
    textSize(prose),
  ])
  expect(titleSize).toBeGreaterThan(Math.max(lessonSize, proseSize))
  expect(proseSize).toBeGreaterThanOrEqual(16)
  expect(await textSize(code)).toBeGreaterThanOrEqual(14)
  return codeBox.width
}

/**
 * At the narrow size the sample fence fits by default; enlarge only the code text to prove
 * horizontal overflow stays inside the fence without changing the enclosing reading layout.
 * @param panel - Reading surface containing the code and image examples.
 * @param width - Observed pane width selecting the layout edge case.
 */
async function checkReadingLayout(panel: Locator, width: number) {
  const code = panel.locator('pre').filter({ hasText: 'const distance = 3 * scale' })
  await expect(panel.getByRole('button', { name: 'Copy', exact: true })).toHaveCount(2)
  await expect(code).toHaveText('const scale = 100\nconst distance = 3 * scale')
  await expect(panel.locator('pre').filter({ hasText: 'Library → bridge → park' })).toBeVisible()

  const image = panel.getByRole('img', { name: 'Схема пути с двумя поворотами', exact: true })
  await expect(image).toBeVisible()
  await expect(image).toHaveAttribute(
    'src',
    /^\/dsh-learn\/files\/f5b0d12e-bc67-4a81-b800-000000000100\/[\da-f-]+$/u,
  )
  expect(await image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(120)
  const omitted = panel.getByRole('figure').filter({ hasText: 'Эта схема не включена.' })
  await expect(omitted.getByRole('img')).toHaveCount(0)
  await expect(omitted.getByText('Недоступная схема квартала', { exact: true })).toBeVisible()
  await expect(
    omitted.getByText('Material was not passed on with the course.', { exact: true }),
  ).toBeVisible()
  for (const caption of ['От библиотеки к парку', 'Эта схема не включена.']) {
    const figure = panel.getByRole('figure').filter({ hasText: caption })
    await expect(figure.getByText(caption, { exact: true })).toBeVisible()
    expect(await figure.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  }

  expect(await panel.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  if (width === 300) {
    const overflow = await code.evaluate((pre) => {
      const example = pre.querySelector('code')
      const panel = pre.closest('[data-dsh-learn-panel]')
      const pane = pre.closest('.dsh-learn-lesson-pane')
      const prose = pane?.querySelector('.dsh-learn-step-blocks .dsh-learn-safe-markdown p')
      if (!example || !panel || !pane || !prose)
        throw new Error('Missing the reading code, prose or pane')
      const horizontalBounds = (node: Element) => {
        const { x, width } = node.getBoundingClientRect()
        return { x, width }
      }
      const frame = () => ({
        bounds: [panel, pane, prose, pre].map(horizontalBounds),
        offsets: [panel, pane].map(({ scrollLeft, scrollTop }) => ({ scrollLeft, scrollTop })),
      })
      const prior = example.getAttribute('style')
      const offset = pre.scrollLeft
      const before = frame()
      try {
        example.style.setProperty('font-size', '32px', 'important')
        pre.scrollLeft = pre.scrollWidth
        return {
          extraWidth: pre.scrollWidth - pre.clientWidth,
          scrollLeft: pre.scrollLeft,
          fits: [panel, pane].every((node) => node.scrollWidth <= node.clientWidth),
          before,
          after: frame(),
        }
      } finally {
        if (prior === null) example.removeAttribute('style')
        else example.setAttribute('style', prior)
        pre.scrollLeft = offset
      }
    })
    expect(overflow.extraWidth).toBeGreaterThan(0)
    expect(overflow.scrollLeft).toBeGreaterThan(0)
    expect(overflow.fits).toBe(true)
    expect(overflow.after).toEqual(overflow.before)
  }
}

/**
 * Verify the strip's relative geometry without treating Board widths as CSS breakpoints.
 * @param panel - Installed reading pane at the current matrix width.
 * @param width - Measured pane width.
 * @param markerCount - Independently expected number of published steps in the fixture.
 * @returns Recorded strip and summary geometry for the existing capture report.
 */
export async function checkLessonStrip(panel: Locator, width: number, markerCount = 2) {
  const geometry = await panel.evaluate((root) => {
    const sample = (selector: string) => {
      const node = root.querySelector(selector)
      if (!node) throw new Error(`Missing lesson strip geometry: ${selector}`)
      return node.getBoundingClientRect()
    }
    const current = root.querySelector('.dsh-learn-markers [aria-current="step"]')
    if (!current) throw new Error('Missing current marker')
    const cue = getComputedStyle(current, '::after')
    const { left, width } = sample('.dsh-learn-reading-bar')
    return {
      pane: { left: root.getBoundingClientRect().left, width: root.clientWidth },
      bar: { left, width },
      menu: sample('.dsh-learn-outline-menu').top,
      back: sample('.dsh-learn-reading-return').top,
      controlsBottom: Math.max(
        sample('.dsh-learn-outline-menu').bottom,
        sample('.dsh-learn-reading-return').bottom,
      ),
      markers: [...root.querySelectorAll('.dsh-learn-markers button')].map((node) => {
        const { left, right, top } = node.getBoundingClientRect()
        return { left, right, top }
      }),
      title: sample('.dsh-learn-lesson-summary h2').bottom,
      steps: sample('.dsh-learn-lesson-summary > span:nth-child(2)').top,
      points: sample('.dsh-learn-lesson-summary > span:nth-child(3)').top,
      triangle: [cue.borderLeftWidth, cue.borderRightWidth, cue.borderBottomWidth].map((side) =>
        parseFloat(side),
      ),
    }
  })
  const { pane, bar, menu, back, controlsBottom, markers, title, steps, points, triangle } =
    geometry
  expect(bar.left).toBeCloseTo(pane.left, 0)
  expect(bar.width).toBeCloseTo(pane.width, 0)
  expect(back).toBeCloseTo(menu, 0)
  expect(steps).toBeCloseTo(points, 0)
  expect(triangle.every((side) => side > 0)).toBe(true)
  expect(markers).toHaveLength(markerCount)
  if (width < 1440) {
    const [first] = markers
    if (!first) throw new Error('Missing the first rendered marker')
    let edge = bar.left
    for (const marker of markers) {
      expect(marker.top).toBeCloseTo(first.top, 0)
      expect(marker.top).toBeGreaterThanOrEqual(controlsBottom)
      expect(marker.left).toBeGreaterThanOrEqual(edge)
      edge = marker.right
    }
    expect(edge).toBeLessThanOrEqual(bar.left + bar.width)
    expect(steps).toBeGreaterThanOrEqual(title)
  } else {
    for (const marker of markers) expect(marker.top).toBeCloseTo(menu, 0)
    expect(steps).toBeLessThan(title)
  }
  return geometry
}

function markerOutline(marker: Locator) {
  return marker.evaluate((node) => {
    const { outlineStyle, outlineWidth, outlineColor, outlineOffset } = getComputedStyle(node)
    return { outlineStyle, outlineWidth, outlineColor, outlineOffset }
  })
}

/**
 * The adjacent buttons share an outside-ring backdrop, so reuse the verified current ring's
 * contrast only after comparing the actual peer paint. Leave the peer focused for capture.
 * @param panel - Installed pane containing the marker group.
 * @param current - Current marker and independent contrast reference.
 * @param peer - Next marker in the same row.
 */
export async function checkMarkerKeyboardFocus(panel: Locator, current: Locator, peer: Locator) {
  await peer.press('Shift+Tab')
  await expect(current).toBeFocused()
  await checkContrast(panel, 'marker')
  const reference = await markerOutline(current)
  expect(parseFloat(reference.outlineOffset)).toBeGreaterThanOrEqual(0)
  await current.press('Tab')
  await expect(peer).toBeFocused()
  expect(await peer.evaluate((node) => node.matches(':focus-visible'))).toBe(true)
  expect(await markerOutline(peer)).toEqual(reference)
}

/**
 * Observe a peer's response without activating it or starting a read for another step.
 * @param panel - Installed reading pane with the initial marker still selected.
 */
async function checkMarkerResponse(panel: Locator) {
  const group = panel.getByRole('group', { name: 'Lesson steps' })
  const current = group.locator('[aria-current="step"]')
  const peer = group.getByRole('button', { name: 'Step 2 of 2, text, not completed' })
  const page = panel.page()
  await expect(peer).toBeEnabled()
  await page.mouse.move(0, 0)
  const geometry = () => Promise.all([current.boundingBox(), peer.boundingBox()])
  const paint = () => peer.evaluate((node) => getComputedStyle(node).backgroundColor)
  const neutral = await geometry()
  const rest = await paint()
  await peer.hover()
  const hover = await paint()
  expect(hover).not.toBe(rest)
  expect(await geometry()).toEqual(neutral)
  await page.mouse.down()
  try {
    expect([rest, hover]).not.toContain(await paint())
    expect(await peer.evaluate((node) => node.matches(':active:not(:focus-visible)'))).toBe(true)
    expect((await markerOutline(peer)).outlineWidth).toBe('0px')
    expect(await geometry()).toEqual(neutral)
  } finally {
    await page.mouse.move(0, 0)
    await page.mouse.up()
  }
  await checkMarkerKeyboardFocus(panel, current, peer)
  expect(await geometry()).toEqual(neutral)
}

/**
 * @param panel - Actual installed DSH Learn pane.
 * @param info - Private per-run artifact destination.
 * @param theme - The native theme setting already applied by the caller.
 * @param collectMatrix - Record paint and axe failures without stopping at the first combination.
 */
export async function checkTextStepAppearance(
  panel: Locator,
  info: TestInfo,
  theme: 'base' | 'claude',
  collectMatrix: boolean,
) {
  const assert = collectMatrix ? expect.configure({ soft: true }) : expect
  const page = panel.page()
  const viewport = page.viewportSize()
  const original = await panel.boundingBox()
  if (!viewport || !original) throw new Error('Cannot size the installed reading pane')
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  await expect(splitter).toHaveCount(1)
  async function setPaneWidth(width: number) {
    expect(await resizePane(panel, splitter, width)).toBe(width)
  }
  const menu = panel.getByRole('button', { name: 'Course outline', exact: true })
  const next = panel.getByRole('button', { name: 'Next step', exact: true })
  await openReadingSample(panel)
  await page.setViewportSize({ width: 2300, height: viewport.height })
  try {
    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme })
      for (const width of [300, 480, 640, 1440]) {
        const suffix = `${theme}-${scheme}-${String(width)}px`
        // Failure changes client/reading/lesson-styles.ts, lesson-frame.tsx or step-image.tsx.
        await test.step(`Check installed text step: ${suffix}`, async () => {
          await setPaneWidth(width)
          if ((await menu.getAttribute('aria-expanded')) === 'true') await menu.press('Enter')
          await checkReadingLayout(panel, width)
          const readingWidth = await checkReadingColumn(panel, width)
          await panel.evaluate((node) => {
            node.scrollTop = 0
          })
          await checkLessonStrip(panel, width)
          await panel.screenshot({ path: info.outputPath(`text-step-${suffix}.png`) })
          if (width === 640) await checkMarkerResponse(panel)
          if (width === 1440) {
            await menu.press('Enter')
            await expect(panel.getByRole('navigation', { name: 'Course outline' })).toBeVisible()
            await expect(
              panel.getByRole('heading', { name: 'Чтение схемы', exact: true }),
            ).toBeVisible()
            await checkLessonStrip(panel, width)
            expect(await checkReadingColumn(panel, width)).toBeCloseTo(readingWidth, 0)
            await panel.screenshot({ path: info.outputPath(`text-step-outline-${suffix}.png`) })
          }
          const lastSource = panel
            .getByRole('button', { name: 'Каталог ориентиров · Version 1', exact: true })
            .last()
          await lastSource.press('Tab')
          await expect(next).toBeFocused()
          await checkContrast(panel, 'reading', assert)
          await checkAxe(panel, { reading: true, assert })
        })
      }
    }
  } finally {
    // Restore the physical pane width before shrinking the viewport back to its original bounds.
    try {
      await setPaneWidth(original.width)
    } finally {
      await page.setViewportSize(viewport)
    }
  }
  await panel.getByRole('button', { name: 'My Learning', exact: true }).press('Enter')
  await panel.getByRole('button', { name: 'All Courses', exact: true }).click()
}
