/// <reference lib="dom" />
import { expect, type Locator, test, type TestInfo } from '@playwright/test'

async function checkContrast(panel: Locator) {
  const ratios = await panel.evaluate((element) => {
    const surface = getComputedStyle(element).backgroundColor
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Cannot measure theme colors')
    function luminance(color: string, background: string, painter: CanvasRenderingContext2D) {
      painter.clearRect(0, 0, 1, 1)
      painter.fillStyle = background
      painter.fillRect(0, 0, 1, 1)
      painter.fillStyle = color
      painter.fillRect(0, 0, 1, 1)
      const channels = [...painter.getImageData(0, 0, 1, 1).data].slice(0, 3).map((value) => {
        const channel = value / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      })
      const [red = 0, green = 0, blue = 0] = channels
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue
    }
    const backdrop = luminance(surface, surface, context)
    function style(selector: string) {
      const node = element.querySelector(selector)
      if (!node) throw new Error(`Missing contrast sample: ${selector}`)
      return getComputedStyle(node)
    }
    const field = style('.dsh-learn-search-input')
    const progress = style('.dsh-learn-course-progress')
    if (field.outlineStyle === 'none' || progress.outlineStyle === 'none')
      throw new Error('Expected rendered focus and progress outlines')
    const colors = {
      field: field.borderTopColor,
      selected: style('.dsh-learn-view-nav [aria-current="page"]').color,
      focus: field.outlineColor,
      scale: progress.outlineColor,
    }
    return Object.entries(colors).map(([role, color]) => {
      const ink = luminance(color, surface, context)
      return { role, ratio: (Math.max(ink, backdrop) + 0.05) / (Math.min(ink, backdrop) + 0.05) }
    })
  })
  for (const { role, ratio } of ratios) expect(ratio, role).toBeGreaterThanOrEqual(3)
}

async function checkScrollAndFocus(panel: Locator) {
  const page = panel.page()
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('The product scenario requires a fixed viewport')
  const nav = panel.getByRole('button', { name: 'All Courses' })
  const search = panel.getByRole('textbox', { name: 'Search by course title' })
  await nav.press('Tab')
  await expect(search).toBeFocused()
  await checkContrast(panel)
  await page.setViewportSize({ width: 1100, height: 360 })
  try {
    await expect(search).toBeFocused()
    await expect(nav).toHaveAttribute('aria-current', 'page')
    const last = panel.getByRole('list', { name: 'Courses' }).getByRole('listitem').last()
    await panel.press('End')
    await expect(last).toBeInViewport()
    const scroll = await panel.evaluate(({ scrollTop, scrollWidth, clientWidth }) => ({
      vertical: scrollTop,
      fits: scrollWidth <= clientWidth,
    }))
    expect(scroll.vertical).toBeGreaterThan(0)
    expect(scroll.fits).toBe(true)
  } finally {
    await page.setViewportSize(viewport)
    await panel.evaluate((element) => {
      element.scrollTop = 0
    })
  }
}

async function checkAxe(panel: Locator) {
  const accessibility = await panel.evaluate(async (element) => {
    // Transparent, click-through shell overlays obscure axe's contrast sample.
    const layers = [...document.querySelectorAll<HTMLElement>('body *')].filter((node) => {
      const css = getComputedStyle(node)
      return (
        ['fixed', 'absolute'].includes(css.position) &&
        css.pointerEvents === 'none' &&
        css.backgroundColor === 'rgba(0, 0, 0, 0)' &&
        !node.contains(element) &&
        !element.contains(node)
      )
    })
    const prior = layers.map(({ style }) => {
      const value = style.visibility
      const priority = style.getPropertyPriority('visibility')
      style.setProperty('visibility', 'hidden', 'important')
      return () => {
        style.setProperty('visibility', value, priority)
      }
    })
    try {
      const result = await window.axe.run(element)
      return {
        violations: result.violations.map(({ id }) => id),
        incomplete: result.incomplete.map(({ id }) => id),
      }
    } finally {
      for (const restore of prior) restore()
    }
  })
  expect(accessibility).toEqual({ violations: [], incomplete: [] })
}

/**
 * @param panel - Actual installed DSH Learn pane.
 * @param info - Private per-run artifact destination.
 * @param theme - The native theme setting already applied by the caller.
 * @param sample - Whether both real opt-in courses are present.
 */
export async function checkLibraryAppearance(
  panel: Locator,
  info: TestInfo,
  theme: 'base' | 'claude',
  sample: boolean,
) {
  let light: string | undefined
  for (const scheme of ['light', 'dark'] as const) {
    await test.step(`Check ${theme} ${scheme} appearance and accessibility`, async () => {
      await panel.page().emulateMedia({ colorScheme: scheme })
      await expect(
        panel.getByRole('heading', { name: sample ? 'All Courses' : 'My Learning' }),
      ).toBeVisible()
      await expect(panel.locator('[data-dsh-learn-list="ready"]')).toBeAttached()
      const color = () => panel.evaluate((element) => getComputedStyle(element).backgroundColor)
      if (light !== undefined) await expect.poll(color).not.toBe(light)
      else light = await color()
      if (sample) await checkScrollAndFocus(panel)
      await panel.screenshot({ path: info.outputPath(`panel-${theme}-${scheme}.png`) })
      await checkAxe(panel)
    })
  }
}
