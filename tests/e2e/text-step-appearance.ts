import { expect, type Locator, test, type TestInfo } from '@playwright/test'

/** @param panel - The installed Learn pane on the unfiltered All Courses list. */
export async function openReadingSample(panel: Locator) {
  await panel.getByRole('button', { name: 'Маршрут по кварталу', exact: true }).press('Enter')
  await panel.getByRole('button', { name: 'Content', exact: true }).press('Enter')
  await panel.getByRole('button', { name: '1.1 Чтение схемы', exact: true }).press('Enter')
  await expect(
    panel.getByRole('heading', { name: 'Start here: Север и масштаб', exact: true }),
  ).toBeVisible()
}

async function setPaneWidth(panel: Locator, width: number) {
  const actual = () => panel.evaluate((node) => node.getBoundingClientRect().width)
  const distance = (await actual()) - width
  if (distance === 0) return
  const page = panel.page()
  const handle = await page.locator('div[data-side="rightbar"]:visible').boundingBox()
  if (!handle) throw new Error('Missing native sidebar resize handle')
  const x = handle.x + handle.width / 2
  const y = handle.y + handle.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  try {
    await page.mouse.move(x + distance, y)
  } finally {
    await page.mouse.up()
  }
  await expect.poll(actual).toBe(width)
}

async function checkReadingContrast(next: Locator) {
  const ratios = await next.evaluate((button) => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) throw new Error('Cannot sample effective control colors')
    function backgrounds(surface: Element | null) {
      const paints: string[] = []
      for (let node = surface; node !== null; node = node.parentElement) {
        paints.unshift(getComputedStyle(node).backgroundColor)
      }
      return paints
    }
    const luminance = (paints: string[]) => {
      context.clearRect(0, 0, 1, 1)
      for (const paint of paints) {
        context.fillStyle = paint
        context.fillRect(0, 0, 1, 1)
      }
      const { data } = context.getImageData(0, 0, 1, 1)
      if (data[3] !== 255) throw new Error('The reading surface has no opaque backing')
      function linear(value: number) {
        const channel = value / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      }
      return (
        0.2126 * linear(data[0] ?? 0) +
        0.7152 * linear(data[1] ?? 0) +
        0.0722 * linear(data[2] ?? 0)
      )
    }
    function contrast(surface: string[], color: string) {
      const background = luminance(surface)
      const paint = luminance([...surface, color])
      return (Math.max(paint, background) + 0.05) / (Math.min(paint, background) + 0.05)
    }
    const css = getComputedStyle(button)
    if (
      !button.matches(':focus-visible') ||
      css.outlineStyle === 'none' ||
      parseFloat(css.outlineWidth) <= 0
    ) {
      throw new Error('Next has no visible keyboard focus outline')
    }
    const marker = button.closest('.dsh-learn-reading')?.querySelector('[aria-current="step"]')
    if (!marker) throw new Error('Missing the current reading marker')
    const indicator = getComputedStyle(marker, '::after')
    if (indicator.borderBottomStyle === 'none' || parseFloat(indicator.borderBottomWidth) <= 0) {
      throw new Error('The active step marker has no visible state border')
    }
    const surface = backgrounds(button.parentElement)
    return {
      edge: contrast(surface, css.backgroundColor),
      focus: contrast(surface, css.outlineColor),
      marker: contrast(backgrounds(marker), indicator.borderBottomColor),
    }
  })
  expect(ratios.edge, 'Primary Next boundary against the reading surface').toBeGreaterThanOrEqual(3)
  expect(ratios.focus, 'Next focus ring against the reading surface').toBeGreaterThanOrEqual(3)
  expect(ratios.marker, 'Current step border against its control fill').toBeGreaterThanOrEqual(3)
}

async function checkReadingLayout(panel: Locator, width: number) {
  const prose = panel.getByText(/^Найдите стрелку севера\./u)
  const code = panel.locator('pre').filter({ hasText: 'const distance = 3 * scale' })
  await expect(panel.getByRole('button', { name: 'Copy', exact: true })).toHaveCount(2)
  await expect(code).toHaveText('const scale = 100\nconst distance = 3 * scale')
  await expect(panel.locator('pre').filter({ hasText: 'Library → bridge → park' })).toBeVisible()
  await expect(panel.getByText('Theory · 0 points', { exact: true })).toBeVisible()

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

  const staysWithinPanel = () => panel.evaluate((node) => node.scrollWidth <= node.clientWidth)
  expect(await staysWithinPanel()).toBe(true)
  if (width === 1440) {
    expect(
      await prose.evaluate((node) => node.clientWidth < (node.parentElement?.clientWidth ?? 0)),
    ).toBe(true)
  }
  if (width === 300) {
    // The sample's short fence fits at its default size. Increase only text size to exercise reading reflow.
    const { scrollLeft, fits } = await code.evaluate((pre) => {
      const example = pre.querySelector('code')
      const pane = pre.closest('[data-dsh-learn-panel]')
      if (!example || !pane) throw new Error('Missing the reading code or pane')
      const prior = example.getAttribute('style')
      const offset = pre.scrollLeft
      try {
        example.style.setProperty('font-size', '32px', 'important')
        pre.scrollLeft = pre.scrollWidth
        return { scrollLeft: pre.scrollLeft, fits: pane.scrollWidth <= pane.clientWidth }
      } finally {
        if (prior === null) example.removeAttribute('style')
        else example.setAttribute('style', prior)
        pre.scrollLeft = offset
      }
    })
    expect(scrollLeft).toBeGreaterThan(0)
    expect(fits).toBe(true)
  }
}

/** @param reading - The installed reading pane or its portaled source dialog. */
export async function checkReadingAxe(reading: Locator) {
  const violations = await reading.evaluate(async (node) => {
    const result = await window.axe.run(node)
    // Keep diagnostics scoped to rules; axe can include host markup and selectors.
    return result.violations.map(({ id }) => id)
  })
  expect(violations).toEqual([])
}

/**
 * @param panel - Actual installed DSH Learn pane.
 * @param info - Private per-run artifact destination.
 * @param theme - The native theme setting already applied by the caller.
 */
export async function checkTextStepAppearance(
  panel: Locator,
  info: TestInfo,
  theme: 'base' | 'claude',
) {
  const page = panel.page()
  const viewport = page.viewportSize()
  const original = await panel.boundingBox()
  if (!viewport || !original) throw new Error('Cannot size the installed reading pane')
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
          await setPaneWidth(panel, width)
          if ((await menu.getAttribute('aria-expanded')) === 'true') await menu.press('Enter')
          await checkReadingLayout(panel, width)
          await panel.evaluate((node) => {
            node.scrollTop = 0
          })
          await panel.screenshot({ path: info.outputPath(`text-step-${suffix}.png`) })
          if (width === 1440) {
            await menu.press('Enter')
            await expect(panel.getByRole('navigation', { name: 'Course outline' })).toBeVisible()
            await expect(
              panel.getByRole('heading', { name: 'Чтение схемы', exact: true }),
            ).toBeVisible()
            await panel.screenshot({ path: info.outputPath(`text-step-outline-${suffix}.png`) })
          }
          const lastSource = panel
            .getByRole('button', { name: 'Каталог ориентиров · Version 1', exact: true })
            .last()
          await lastSource.press('Tab')
          await expect(next).toBeFocused()
          await checkReadingContrast(next)
          await checkReadingAxe(panel)
        })
      }
    }
  } finally {
    // Restore the physical pane width before shrinking the viewport back to its original bounds.
    try {
      await setPaneWidth(panel, original.width)
    } finally {
      await page.setViewportSize(viewport)
    }
  }
  await panel.getByRole('button', { name: 'My Learning', exact: true }).press('Enter')
  await panel.getByRole('button', { name: 'All Courses', exact: true }).click()
}
