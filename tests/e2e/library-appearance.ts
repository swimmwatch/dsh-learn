/// <reference lib="dom" />
import { writeFileSync } from 'node:fs'

import { expect, type Locator, test, type TestInfo } from '@playwright/test'
import type { NodeResult, Result } from 'axe-core'

/**
 * @param time - A single CSS duration from the current pane, in seconds or milliseconds.
 * @returns A unit-normalized duration for comparing computed CSS with its inherited token.
 */
export function cssDurationMs(time: string): number {
  const [, amount, unit] = /^(\d*\.\d+|\d+)(ms|s)$/u.exec(time.trim()) ?? []
  return Number(amount) * (unit === 's' ? 1000 : 1)
}

/**
 * @param panel - The installed pane containing the measured controls.
 * @param view - The surface whose paint is being checked.
 * @param assert - The matchers for the current appearance phase.
 * @returns Named ratios for the current appearance evidence.
 */
export async function checkContrast(
  panel: Locator,
  view:
    | 'library'
    | 'about'
    | 'program'
    | 'marker'
    | 'outline'
    | 'reading'
    | 'retained-continue'
    | 'retained-draft'
    | 'refusal-heading'
    | 'completed-badge'
    | 'populated-progress' = 'library',
  assert = expect,
) {
  const ratios = await panel.evaluate(function measureThemeContrast(element, view) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Cannot measure theme colors')
    function luminance(colors: readonly string[], painter: CanvasRenderingContext2D) {
      painter.clearRect(0, 0, 1, 1)
      for (const color of colors) {
        painter.fillStyle = color
        painter.fillRect(0, 0, 1, 1)
      }
      const { data } = painter.getImageData(0, 0, 1, 1)
      if (data[3] !== 255) throw new Error('Contrast backdrop is not opaque')
      const rgba = [...data]
      const rgb = rgba.slice(0, 3)
      const channels = rgb.map(function linearize(value) {
        const channel = value / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      })
      const [red = 0, green = 0, blue = 0] = channels
      return 0.2126 * red + 0.7152 * green + 0.0722 * blue
    }
    function sample(selector: string) {
      const node = element.querySelector(selector)
      if (!node) throw new Error(`Missing contrast sample: ${selector}`)
      return node
    }
    function backgrounds(node: Element | null): string[] {
      if (!node) return []
      const ancestorPaint = backgrounds(node.parentElement)
      const paint = getComputedStyle(node).backgroundColor
      return [...ancestorPaint, paint]
    }
    const contrast = (
      role: string,
      ink: readonly string[],
      adjacent: readonly string[],
      minimum = 3,
    ) => {
      const a = luminance(ink, context)
      const b = luminance(adjacent, context)
      return { role, ratio: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), minimum }
    }
    function outline(css: CSSStyleDeclaration) {
      if (css.outlineStyle === 'none' || parseFloat(css.outlineWidth) <= 0)
        throw new Error('Expected a rendered focus outline')
      return css.outlineColor
    }
    function text(role: string, node: Element) {
      const surface = backgrounds(node)
      const ink = getComputedStyle(node).color
      return contrast(role, [...surface, ink], surface, 4.5)
    }
    function focus(node: Element) {
      const surface = backgrounds(node.parentElement)
      const css = getComputedStyle(node)
      const ring = outline(css)
      return contrast('keyboard focus', [...surface, ring], surface)
    }
    function measureProgress(selector: string) {
      const progress = sample(selector)
      const fill = progress.querySelector(':scope > span')
      if (!fill) throw new Error(`Missing contrast sample: ${selector} > span`)
      const adjacent = backgrounds(progress.parentElement)
      const trackCss = getComputedStyle(progress)
      // Other contrast modes can check configured paint at zero; only the projected scale proves fill geometry.
      const fillCss = getComputedStyle(fill)
      if (trackCss.backgroundImage !== 'none' || fillCss.backgroundImage !== 'none')
        throw new Error(`Expected solid progress paint: ${selector}`)
      const track = [...adjacent, trackCss.backgroundColor]
      return [
        contrast(`${selector} track against surface`, track, adjacent),
        contrast(`${selector} fill against track`, [...track, fillCss.backgroundColor], track),
      ]
    }
    function measureReading() {
      const next = sample('.dsh-learn-step-next button:focus-visible')
      const background = backgrounds(next.parentElement)
      const css = getComputedStyle(next)
      const marker = sample('.dsh-learn-reading [aria-current="step"]')
      const indicator = getComputedStyle(marker, '::after')
      if (indicator.borderBottomStyle === 'none' || parseFloat(indicator.borderBottomWidth) <= 0)
        throw new Error('The active step marker has no visible state border')
      const markerSurface = backgrounds(marker)
      return [
        contrast('Primary Next boundary', [...background, css.backgroundColor], background),
        focus(next),
        contrast(
          'Current step border',
          [...markerSurface, indicator.borderBottomColor],
          markerSurface,
        ),
      ]
    }
    function refusalLine(heading: Element, cardBox: DOMRect) {
      const text = [...heading.childNodes].filter(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
      )
      const [label] = text
      if (text.length !== 1 || !label)
        throw new Error('Expected the single plain step failure heading')
      const range = document.createRange()
      range.selectNodeContents(label)
      const lines = [...range.getClientRects()]
      const [line] = lines
      if (
        lines.length !== 1 ||
        !line ||
        line.top < cardBox.top - 2 ||
        line.top >= cardBox.top ||
        line.left < cardBox.left ||
        line.right > cardBox.right ||
        line.bottom > cardBox.bottom
      )
        throw new Error('Expected only the measured top-edge overhang of the failure heading')
      return line
    }
    function verifyFlatPaint(heading: Element) {
      for (let layer: Element | null = heading; layer; layer = layer.parentElement) {
        const style = getComputedStyle(layer)
        if (
          style.backgroundImage !== 'none' ||
          style.opacity !== '1' ||
          style.mixBlendMode !== 'normal'
        )
          throw new Error('The step failure heading no longer has simple flat backgrounds')
      }
      if (getComputedStyle(heading).textShadow !== 'none')
        throw new Error('The step failure heading no longer uses plain ink')
    }
    function verifyLineExposure(heading: Element, card: Element, line: DOMRect, cardTop: number) {
      for (const fraction of [0.1, 0.5, 0.9]) {
        const x = line.left + line.width * fraction
        // The text box overhangs by a pixel. Test the exposed backing clear of the
        // fractional boundary, and the glyph area on the card, not the descent box edge.
        const outer = document.elementFromPoint(x, line.top - 1)
        const inner = document.elementFromPoint(x, (cardTop + line.bottom) / 2)
        const exposesOuter = outer?.contains(card) && outer !== card
        if (!exposesOuter || !heading.contains(inner))
          throw new Error('The step failure heading is outside the viewport or overlapped')
      }
    }
    /** @returns Text contrast on both sides of the measured refusal card's upper edge. */
    function measureRefusalHeading() {
      const card = sample('.dsh-learn-step-failure')
      const heading = sample('.dsh-learn-step-failure [role="alert"] > h3')
      const cardBox = card.getBoundingClientRect()
      const line = refusalLine(heading, cardBox)
      verifyFlatPaint(heading)
      verifyLineExposure(heading, card, line, cardBox.top)
      const outside = backgrounds(card.parentElement)
      const inside = backgrounds(heading)
      const { color } = getComputedStyle(heading)
      return [
        contrast('Step failure heading outside its card', [...outside, color], outside, 4.5),
        contrast('Step failure heading on its card', [...inside, color], inside, 4.5),
      ]
    }
    if (view === 'reading') return measureReading()
    const retained = measureRetainedControl()
    if (retained) return retained
    /** @returns Focus and text contrast for specifically affected, already focused native controls. */
    function measureRetainedControl() {
      if (view === 'retained-continue') {
        const active = sample(
          ':is(.dsh-learn-course-continue, .dsh-learn-about-summary-action):focus-visible',
        )
        return [text('Continue label', active), focus(active)]
      }
      if (view !== 'retained-draft') return
      const field = sample('.dsh-learn-step-material input:focus-visible')
      const wrap = field.parentElement
      if (!wrap) throw new Error('Expected the focused draft input surface')
      const outer = backgrounds(wrap.parentElement)
      const style = getComputedStyle(wrap)
      if (parseFloat(style.borderTopWidth) <= 0)
        throw new Error('Expected a rendered draft boundary')
      const boundary = [...backgrounds(wrap), style.borderTopColor]
      return [text('Saved draft text', field), contrast('Focused draft boundary', boundary, outer)]
    }
    if (view === 'refusal-heading') return measureRefusalHeading()
    /** @returns The About action and selected tab contrast on their actual paint stacks. */
    function measureAbout() {
      const action = sample('.dsh-learn-about-summary-action:focus-visible')
      const css = getComputedStyle(action)
      if (css.boxShadow === 'none') throw new Error('Expected the About action outline')
      const description = sample('.dsh-learn-about-nav [aria-current="page"]')
      const descriptionCss = getComputedStyle(description)
      const underline = descriptionCss.textDecorationLine.split(' ').includes('underline')
      const thickness = parseFloat(descriptionCss.textDecorationThickness)
      if (!underline || !(thickness > 0))
        throw new Error('Expected a rendered About selection underline')
      const descriptionSurface = backgrounds(description)
      return [
        text('description label', description),
        contrast(
          'description selection underline',
          [...descriptionSurface, descriptionCss.textDecorationColor],
          descriptionSurface,
        ),
        text('course content action', action),
        focus(action),
      ]
    }
    if (view === 'about') return measureAbout()
    if (view === 'program') {
      return [
        text('program metrics', sample('.dsh-learn-program-metrics')),
        text('lesson number', sample('.dsh-learn-program-number')),
        focus(sample('.dsh-learn-program-lesson:focus-visible')),
      ]
    }
    if (view === 'marker') {
      const current = sample('[aria-current="step"]:focus-visible')
      const css = getComputedStyle(current)
      const surface = backgrounds(current)
      return [focus(current), contrast('step marker icon', [...surface, css.color], surface)]
    }
    if (view === 'outline') {
      const current = sample('nav [aria-current="page"]:focus-visible')
      const selectedSurface = backgrounds(current.parentElement)
      const selectedPaint = getComputedStyle(current).backgroundColor
      const lessonText = text('current lesson', current)
      const keyboardFocus = focus(current)
      const highlight = contrast(
        'current lesson highlight',
        [...selectedSurface, selectedPaint],
        selectedSurface,
      )
      const tracks = ['.dsh-learn-outline-progress > span', '.dsh-learn-module-progress']
      const trackRatios = tracks.flatMap(measureProgress)
      return [lessonText, keyboardFocus, highlight, ...trackRatios]
    }

    /**
     * Compare the actual paint stacks, including the search border's backing surface.
     * @returns Named paint comparisons with their applicable contrast minima.
     */
    function measureLibrary() {
      if (view === 'populated-progress') return measureProgress('.dsh-learn-course-progress')
      if (view === 'completed-badge') return [text('Formally passed label', element)]
      const field = sample('.dsh-learn-search-input')
      const fieldCss = getComputedStyle(field)
      if (
        ['none', 'hidden'].includes(fieldCss.borderTopStyle) ||
        parseFloat(fieldCss.borderTopWidth) <= 0
      )
        throw new Error('Expected a rendered search border')
      const fieldSurround = backgrounds(field.parentElement)
      const fieldInside = [...fieldSurround, fieldCss.backgroundColor]
      const borderBacking = fieldCss.backgroundClip === 'border-box' ? fieldInside : fieldSurround
      const border = [...borderBacking, fieldCss.borderTopColor]
      const input = sample('.dsh-learn-search-input input:placeholder-shown')
      const placeholder = getComputedStyle(input, '::placeholder')
      if (placeholder.opacity !== '1') throw new Error('Expected an opaque search placeholder')
      const inputInside = backgrounds(input)
      const selected = sample('.dsh-learn-view-nav [aria-current="page"] .dsh-learn-nav-label')
      const selectedInside = backgrounds(selected)
      const selectedCss = getComputedStyle(selected)
      if (!selectedCss.textDecorationLine.split(' ').includes('underline'))
        throw new Error('Expected a rendered selection underline')

      return [
        text('course title action', sample('.dsh-learn-course-title-action')),
        contrast('search placeholder', [...inputInside, placeholder.color], inputInside, 4.5),
        contrast('search border against outer surface', border, fieldSurround),
        contrast('search border against field', border, fieldInside),
        contrast('selected label', [...selectedInside, selectedCss.color], selectedInside, 4.5),
        contrast(
          'selected underline against button',
          [...selectedInside, selectedCss.textDecorationColor],
          selectedInside,
        ),
        contrast('offset focus ring', [...fieldSurround, outline(fieldCss)], fieldSurround),
        ...measureProgress('.dsh-learn-course-progress'),
      ]
    }
    return measureLibrary()
  }, view)
  for (const { role, ratio, minimum } of ratios) assert(ratio, role).toBeGreaterThanOrEqual(minimum)
  return ratios
}

/**
 * Establish keyboard focus before shrinking the viewport so a layout change cannot hide a focus
 * reset. Restore the original viewport and reset the panel scroll to the top even if the
 * constrained check fails.
 * @param panel - The library copy whose bounds and internal scroll are under test.
 */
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

/**
 * Measure the actual CSS-pixel scroll client box, not the pane's outer border rectangle.
 * @param action - Exact native compact Continue button in the current library list.
 * @returns Bounded geometry and hit ownership without DOM, labels, or identifiers.
 */
function compactContinueFrame(action: Locator) {
  return action.evaluate((button) => {
    const pane = button.closest('[data-dsh-learn-panel]')
    const text = button.firstChild
    if (!(pane instanceof HTMLElement)) throw new Error('Expected an owned library scrollport')
    if (!(text instanceof Text) || text.nextSibling || text.data !== 'Continue →')
      throw new Error('Expected the original Continue copy and arrow in one visible text run')

    const outer = pane.getBoundingClientRect()
    const x = outer.left + pane.clientLeft
    const y = outer.top + pane.clientTop
    const client = new DOMRect(x, y, pane.clientWidth, pane.clientHeight)
    const viewport = new DOMRect(0, 0, innerWidth, innerHeight)
    const edges = (rect: DOMRect) => [rect.left, rect.top, rect.right, rect.bottom]
    const range = document.createRange()
    const textBox = (start: number, end: number) => {
      range.setStart(text, start)
      range.setEnd(text, end)
      return range.getBoundingClientRect()
    }
    const box = button.getBoundingClientRect()
    const style = getComputedStyle(button)
    const width = Number.parseFloat(style.outlineWidth)
    const offset = Number.parseFloat(style.outlineOffset)
    const outside = Math.max(0, width + offset)
    const outline = new DOMRect(
      box.left - outside,
      box.top - outside,
      box.width + 2 * outside,
      box.height + 2 * outside,
    )
    const contains = (container: DOMRect, rect: DOMRect) =>
      rect.left >= container.left &&
      rect.top >= container.top &&
      rect.right <= container.right &&
      rect.bottom <= container.bottom
    const part = (rect: DOMRect) => ({
      box: edges(rect),
      inside:
        rect.width > 0 && rect.height > 0 && contains(client, rect) && contains(viewport, rect),
      hit: button.contains(
        document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2),
      ),
    })
    const anchors = [
      '.dsh-learn-view-header',
      '.dsh-learn-recent-area',
      '.dsh-learn-pager',
      '.dsh-learn-course-rows',
    ].map((selector) => {
      const bounds = pane.querySelector(selector)?.getBoundingClientRect()
      if (!bounds) throw new Error('Expected the filled library anchors')
      // Express anchors in content coordinates so real scrolling is not a layout jump.
      return [
        bounds.x - x + pane.scrollLeft,
        bounds.y - y + pane.scrollTop,
        bounds.width,
        bounds.height,
      ].map(Math.round)
    })
    return {
      client: edges(client),
      viewport: edges(viewport),
      anchors,
      scrollTop: pane.scrollTop,
      maxScrollTop: pane.scrollHeight - pane.clientHeight,
      focused: button === document.activeElement && button.matches(':focus-visible'),
      renderedOutline: width > 0 && style.outlineStyle !== 'none',
      button: part(box),
      label: part(textBox(0, 'Continue'.length)),
      arrow: part(textBox('Continue '.length, text.length)),
      outline: part(outline),
    }
  })
}

/**
 * Focus the exact first fixture row reported by the prior audit; no clicks or exclusions.
 * @param panel - The default My Learning pane after its ordinary ready check.
 * @returns The focused action and its baseline, or no probe outside the filled fixture.
 */
async function focusFilledCompactContinue(panel: Locator) {
  const title = 'Python: от основ к практике'
  const titleButton = panel.page().getByRole('button', { name: title, exact: true })
  // Keep the ordinary empty/legacy profiles valid. The diagnostic run requires the exact receipt.
  if ((await panel.getByRole('button', { name: title, exact: true }).count()) === 0) return

  const list = panel.getByRole('list', { name: 'Learning now', exact: true })
  const rows = list.getByRole('listitem').and(list.locator('.dsh-learn-course-row--compact'))
  const row = rows.filter({ has: titleButton })
  await expect(row).toHaveCount(1)
  const first = rows.first().and(row)
  const action = first.getByRole('button', { name: `Continue ${title}`, exact: true })
  const before = await compactContinueFrame(action)
  await first.scrollIntoViewIfNeeded()
  await first.getByRole('button', { name: title, exact: true }).press('Tab')
  return { action, before }
}

/**
 * Resample the same action after the screenshot, immediately before the single panel audit.
 * @param probe - Exact focused fixture action and pre-scroll anchors.
 * @param probe.action - The first compact Continue that received keyboard focus.
 * @param probe.before - Native geometry sampled before scrolling or pressing Tab.
 * @param info - Private destination for geometry with no fixture text or identifiers.
 * @param scheme - Light or Dark as already selected by the ordinary audit.
 */
async function checkCompactContinueAtAudit(
  { action, before }: NonNullable<Awaited<ReturnType<typeof focusFilledCompactContinue>>>,
  info: TestInfo,
  scheme: 'light' | 'dark',
) {
  const after = await compactContinueFrame(action)
  const parts = (frame: typeof after) => [frame.button, frame.label, frame.arrow, frame.outline]
  const beforeClipped = parts(before).some((part) => !part.inside)
  const name = `my-learning-compact-${scheme}-1`
  const path = info.outputPath(`${name}.json`)
  writeFileSync(
    path,
    JSON.stringify({
      beforeClipped,
      beforeScrollTop: before.scrollTop,
      beforeArrow: before.arrow.box,
      beforeAnchors: before.anchors,
      after,
    }),
    { mode: 0o600, flag: 'wx' },
  )
  await info.attach(name, { contentType: 'application/json', path })
  if (beforeClipped)
    expect(after.scrollTop, 'Native panel scrolled from the clipped initial position').not.toBe(
      before.scrollTop,
    )
  expect(after.focused, 'Exact Continue retains visible keyboard focus at audit').toBe(true)
  expect(after.renderedOutline).toBe(true)
  expect(after.scrollTop).toBeGreaterThanOrEqual(0)
  expect(Math.round(after.scrollTop)).toBeLessThanOrEqual(after.maxScrollTop)
  expect(after.anchors, 'Header, recent area, pager and list retain their anchors').toEqual(
    before.anchors,
  )
  for (const part of parts(after))
    expect(
      part.inside,
      'The entire control and its focus paint fit the client box and viewport',
    ).toBe(true)
  for (const part of [after.button, after.label, after.arrow])
    expect(part.hit, 'Representative points belong to the native control').toBe(true)
}

/**
 * @param scope - The installed pane, or the separately audited portaled dialog.
 * @param options - Opt in to reading-pane diagnostics or appearance-phase matchers.
 * @param options.reading - Whether to report fixed reading-pane regions and contrast details.
 * @param options.assert - The matchers for the current appearance phase.
 * @param options.refusalDetail - Capture bounded geometry for an inconclusive step-error audit.
 * @param options.readingContrastDetail - Return bounded node styles for a separate manual review.
 * @returns Opt-in contrast evidence, without changing the audit assertions.
 */
export async function checkAxe(
  scope: Locator,
  { reading = false, assert = expect, refusalDetail = false, readingContrastDetail = false } = {},
) {
  const accessibility = await scope.evaluate(
    async function auditPane(element, options) {
      const { reading: readingPane, refusalDetail, readingContrastDetail } = options
      // Transparent, click-through shell overlays obscure axe's contrast sample.
      const shellNodes = document.querySelectorAll<HTMLElement>('body *')
      const layers = [...shellNodes].filter(function obscuresContrast(node) {
        const css = getComputedStyle(node)
        return (
          ['fixed', 'absolute'].includes(css.position) &&
          css.pointerEvents === 'none' &&
          css.backgroundColor === 'rgba(0, 0, 0, 0)' &&
          !node.contains(element) &&
          !element.contains(node)
        )
      })
      const prior = layers.map(function hideLayer({ style }) {
        const value = style.visibility
        const priority = style.getPropertyPriority('visibility')
        style.setProperty('visibility', 'hidden', 'important')
        return () => {
          style.setProperty('visibility', value, priority)
        }
      })
      try {
        const result = await window.axe.run(element, { elementRef: true })
        const source = '.dsh-learn-source-dialog'
        const sourceDialog = element.matches(source)
        const regions = [
          ['.dsh-learn-view-nav [aria-current="page"]', 'selected view'],
          ['.dsh-learn-view-nav', 'view navigation'],
          ['.dsh-learn-search-input', 'search input'],
          ['.dsh-learn-search', 'search form'],
          ['.dsh-learn-view-header', 'view header'],
          ['.dsh-learn-pager', 'pagination'],
          ['.dsh-learn-course-title-action', 'course title action'],
          ['[data-dsh-learn-list]', 'course list'],
        ] as const
        const sourceRegions = [
          ['h2', 'native modal title'],
          ['button[aria-label]', 'native close control'],
          ['ol a[download]', 'Learn saved file download'],
          ['strong:has(+ ol)', 'Learn saved copy label'],
          ['ol', 'Learn saved copy list'],
          ['a[target="_blank"]', 'Learn original link'],
          ['p:has(time)', 'Learn source read time'],
          ['strong:has(+ .dsh-learn-source-excerpt)', 'Learn excerpt label'],
          ['.dsh-learn-source-excerpt', 'Learn excerpt text'],
          ['p:first-child', 'Learn source version'],
          ['ol + p', 'Learn saved source page'],
          ['p[id]:has(+ a[target="_blank"])', 'Learn original link warning'],
          ['p', 'Learn source details'],
        ] as const
        const readingRegions = [
          ['.dsh-learn-step-failure h3', 'Learn step failure heading'],
          ['.dsh-learn-step-failure [role="alert"] p', 'Learn step failure explanation'],
          ['.dsh-learn-step-recovery button', 'Learn step recovery action'],
          ['.dsh-learn-step-failure [role="alert"]', 'Learn step failure alert'],
          ['.dsh-learn-step-failure', 'Learn step failure surface'],
          ['.dsh-learn-step-material', 'Learn step material surface'],
          ['.dsh-learn-step-sources li > :is(button, [title])', 'native source reference chip'],
          ['.dsh-learn-step-sources li > span', 'Learn source availability'],
          ['.dsh-learn-step-sources', 'Learn source list'],
          ['.dsh-learn-safe-markdown a[href]', 'native lesson body link'],
          ['.dsh-learn-safe-markdown button', 'native lesson body control'],
          ['.dsh-learn-safe-markdown :is(pre, code)', 'native lesson code'],
          ['.dsh-learn-safe-markdown', 'native lesson body'],
          ['.dsh-learn-step-credit', 'Learn model attribution'],
          ['.dsh-learn-step-image figcaption', 'Learn image caption'],
          ['.dsh-learn-step-image', 'Learn image or omission'],
          ['.dsh-learn-step-theory', 'Learn step metadata'],
          ['.dsh-learn-step-next button', 'native Next button'],
          ['.dsh-learn-step-next', 'Learn Next details'],
          ['.dsh-learn-markers [aria-current="step"]', 'native current step marker'],
          ['.dsh-learn-markers', 'Learn step markers'],
          ['.dsh-learn-lesson-summary h2', 'Learn lesson heading'],
          ['.dsh-learn-lesson-summary', 'Learn lesson metadata'],
          ['.dsh-learn-program-back', 'Learn Program return button'],
          ['.dsh-learn-program-lesson .dsh-learn-program-metrics', 'Learn Program lesson metrics'],
          ['.dsh-learn-program-lesson', 'Learn Program lesson action'],
          ['.dsh-learn-program-structure', 'Learn Program structure'],
          ['.dsh-learn-program-summary', 'Learn Program summary'],
          ['.dsh-learn-outline-lesson[aria-current="page"]', 'Learn current outline lesson'],
          ['.dsh-learn-outline-lesson', 'Learn outline lesson'],
          ['.dsh-learn-outline-pane', 'Learn outline chrome'],
          ['.dsh-learn-outline-menu', 'native outline toggle'],
          ['.dsh-learn-reading-return', 'native library return button'],
          ['.dsh-learn-reading-bar', 'Learn reading toolbar'],
        ] as const
        function auditedElement({ element: ref, target }: Pick<NodeResult, 'element' | 'target'>) {
          if (ref instanceof Element) return ref
          const [selector] = target
          if (target.length !== 1 || typeof selector !== 'string' || selector.length > 512)
            return null
          // A same-document target can locate a node when axe does not return a DOM reference.
          // Never send the selector (or a DOM exception containing it) out of the browser.
          try {
            const matches = document.querySelectorAll(selector)
            return matches.length === 1 ? matches.item(0) : null
          } catch {
            return null
          }
        }
        function sourceRegion(node: Element | null) {
          if (!node) return 'unresolved node'
          if (node === element) return 'native modal card'
          if (node === element.parentElement) return 'native modal portal'
          if (element.contains(node)) {
            return (
              sourceRegions.find(([selector]) => node.closest(selector))?.[1] ??
              'native modal chrome'
            )
          }
          if (node.parentElement === element.parentElement && node.matches('[aria-hidden="true"]'))
            return 'native modal backdrop'
          if (node.closest('[data-dsh-learn-panel]')) return 'Learn pane outside source dialog'
          return 'native page outside source dialog'
        }
        function readingRegion(node: Element | null) {
          if (!node) return 'unresolved node'
          if (node === element) return 'Learn pane surface'
          if (node.contains(element)) return 'native pane ancestor'
          if (!element.contains(node)) return 'native page outside Learn pane'
          return (
            readingRegions.find(([selector]) => node.closest(selector))?.[1] ?? 'Learn pane chrome'
          )
        }
        const contrastRegion = sourceDialog ? sourceRegion : readingRegion
        function paint(value: unknown) {
          if (typeof value !== 'string' || value.length > 55) return null
          if (/^#[\da-f]{6}(?:[\da-f]{2})?$/iu.test(value)) return value
          if (/^rgb\(\d{1,3}, \d{1,3}, \d{1,3}\)$/u.test(value)) return value
          if (/^rgba\(\d{1,3}, \d{1,3}, \d{1,3}, (?:0(?:\.\d{1,8})?|1)\)$/u.test(value))
            return value
          if (refusalDetail && /^color\(srgb [0-9. /-]+\)$/u.test(value)) return value
          return null
        }
        const contrastReasons = [
          'bgImage',
          'bgGradient',
          'imgNode',
          'bgOverlap',
          'complexTextShadows',
          'fgAlpha',
          'elmPartiallyObscured',
          'elmPartiallyObscuring',
          'outsideViewport',
          'equalRatio',
          'shortTextContent',
          'emptyValue',
          'nonBmp',
          'pseudoContent',
          'colorParse',
          'fgOnShadowColor',
          'shadowOnBgColor',
        ] as const
        function contrastData(data: unknown) {
          const read = (key: string): unknown =>
            data !== null && typeof data === 'object' ? Reflect.get(data, key) : undefined
          const ratio = read('contrastRatio')
          const key = read('messageKey')
          return {
            axeForeground: paint(read('fgColor')),
            axeBackground: paint(read('bgColor')),
            ratio: typeof ratio === 'number' && ratio >= 1 && ratio <= 21 ? ratio : null,
            reason: contrastReasons.find((reason) => reason === key) ?? 'not reported',
          }
        }
        const courseList = '[data-dsh-learn-list="ready"]'
        const compactAction = '.dsh-learn-course-row--compact button.dsh-learn-course-continue'
        const listRegions = [
          ['.dsh-learn-course-row--compact .dsh-learn-course-continue', 'compact row Continue'],
          ['.dsh-learn-course-row--full .dsh-learn-course-continue', 'full row Continue'],
          ['.dsh-learn-course-card .dsh-learn-course-continue', 'recent card Continue'],
          ['.dsh-learn-course-continue', 'course Continue action'],
          ['.dsh-learn-course-title-action', 'course title action'],
          ['.dsh-learn-course-materials', 'material progress label'],
          ['.dsh-learn-course-facts', 'course facts'],
          ['.dsh-learn-course-summary', 'course summary'],
          ['.dsh-learn-course-row', 'course row'],
        ] as const
        function listRegion(node: Element | null) {
          if (!node) return 'unresolved node'
          if (!element.contains(node)) return 'outside Learn pane'
          if (!node.closest(courseList)) return 'outside course list'
          return listRegions.find(([selector]) => node.closest(selector))?.[1] ?? 'course list'
        }
        /**
         * Diagnose both clipping boundaries without exporting a selector, DOM or text.
         * @param finding - Raw Axe finding, retained inside the browser.
         * @returns The scoped, bounded course-list summary for one finding.
         */
        function listContrastNode(finding: NodeResult) {
          const node = auditedElement(finding)
          const check = [...finding.any, ...finding.all, ...finding.none].find(
            ({ id }) => id === 'color-contrast',
          )
          const region = listRegion(node)
          if (!node?.closest(courseList) || !element.contains(node)) return { region }
          const { left, top, right, bottom } = node.getBoundingClientRect()
          const pane = element.getBoundingClientRect()
          const style = getComputedStyle(node)
          const ownArrow = node.matches(`${compactAction} > span[aria-hidden="true"]`)
          const compactNode = node.matches(compactAction)
            ? 'button'
            : ownArrow
              ? 'decorative-span'
              : undefined
          return {
            region,
            compactNode,
            focusedCompactAction: compactNode
              ? node.closest(compactAction) === document.activeElement
              : undefined,
            ...contrastData(check?.data),
            foreground: paint(style.color),
            ownBackground: paint(style.backgroundColor),
            related: check?.relatedNodes
              ?.slice(0, 3)
              .map((item) => listRegion(auditedElement(item))),
            viewportEdges: [left, top, right - innerWidth, bottom - innerHeight].map(Math.round),
            paneEdges: [
              left - pane.left,
              top - pane.top,
              right - pane.right,
              bottom - pane.bottom,
            ].map(Math.round),
          }
        }
        /**
         * Emit geometry and safe classifications only; never text, selectors, or markup.
         * @param node - Audited element or a related element supplied by axe.
         * @returns Paint and bounded viewport evidence, or null for an unresolved element.
         */
        function refusalGeometry(node: Element | null) {
          if (!node) return null
          const css = getComputedStyle(node)
          const round = (rect: DOMRect) =>
            [rect.left, rect.top, rect.right, rect.bottom].map(
              (value) => Math.round(value * 100) / 100,
            )
          const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT)
          const lines: DOMRect[] = []
          for (
            let child = walker.nextNode();
            child && lines.length < 6;
            child = walker.nextNode()
          ) {
            if (!child.textContent?.trim() || child.parentElement?.closest('[aria-hidden="true"]'))
              continue
            const range = document.createRange()
            range.selectNodeContents(child)
            lines.push(...Array.from(range.getClientRects()).slice(0, 6 - lines.length))
          }
          const ancestry: unknown[] = []
          for (
            let layer: Element | null = node;
            layer && ancestry.length < 12;
            layer = layer.parentElement
          ) {
            const style = getComputedStyle(layer)
            ancestry.push({
              region: contrastRegion(layer),
              paint: paint(style.backgroundColor),
              image: style.backgroundImage !== 'none',
              opacity: style.opacity,
            })
          }
          return {
            region: contrastRegion(node),
            tag: node.localName,
            box: round(node.getBoundingClientRect()),
            overflow: css.overflow,
            fontSize: css.fontSize,
            fontWeight: css.fontWeight,
            ancestry,
            textLines: lines.map((rect) => ({
              box: round(rect),
              hits: [0.1, 0.5, 0.9].map((at) => {
                const x = rect.left + rect.width * at
                const y = rect.top + rect.height / 2
                return document.elementsFromPoint(x, y).slice(0, 3).map(contrastRegion)
              }),
            })),
          }
        }
        function contrastNode(finding: NodeResult) {
          const node = auditedElement(finding)
          const css = node ? getComputedStyle(node) : undefined
          const check = [...finding.any, ...finding.all, ...finding.none].find(
            ({ id }) => id === 'color-contrast',
          )
          const related = check?.relatedNodes?.slice(0, 3).map(auditedElement) ?? []
          return {
            region: contrastRegion(node),
            foreground: paint(css?.color),
            ownBackground: paint(css?.backgroundColor),
            ...contrastData(check?.data),
            related: related.map(contrastRegion),
            ...(refusalDetail
              ? { geometry: refusalGeometry(node), relatedGeometry: related.map(refusalGeometry) }
              : {}),
          }
        }
        function readingNodeRole(node: Element | null) {
          const roles = [
            ['h1,h2,h3,h4,h5,h6,[role="heading"]', 'heading'],
            ['pre,code', 'code'],
            ['pre code *', 'code-token'],
            ['button,button *,[role="button"],[role="button"] *', 'button'],
            ['a[href],a[href] *', 'link'],
          ] as const
          if (!node) return 'unresolved'
          return roles.find(([selector]) => node.matches(selector))?.[1] ?? 'text'
        }
        // Unlike the compact error summary, keep each contrast finding for the manual WCAG check.
        function readingNodeStyles(findings: readonly Result[]) {
          const contrast = findings.find(({ id }) => id === 'color-contrast')
          return (contrast?.nodes ?? []).map((finding) => {
            const node = auditedElement(finding)
            const css = node ? getComputedStyle(node) : undefined
            const check = [...finding.any, ...finding.all, ...finding.none].find(
              ({ id }) => id === 'color-contrast',
            )
            const { axeForeground, axeBackground } = contrastData(check?.data)
            return {
              role: readingNodeRole(node),
              fontSizePx: css ? Number.parseFloat(css.fontSize) : null,
              fontWeight: css ? Number.parseFloat(css.fontWeight) : null,
              foreground: axeForeground ?? paint(css?.color),
              background: axeBackground,
            }
          })
        }
        function compactReadingContrast(nodes: readonly NodeResult[]) {
          const counts = new Map<string, number>()
          for (const node of nodes) {
            const detail = JSON.stringify(contrastNode(node))
            counts.set(detail, (counts.get(detail) ?? 0) + 1)
          }
          return [...counts].slice(0, 12).map(([detail, count]) => `${String(count)} × ${detail}`)
        }
        /**
         * Emit no raw messages, markup or selectors. Keep the rule and total for contrast even
         * when the per-node details are capped.
         * @param findings - Browser audit results that must stay inside the page in raw form.
         * @returns Diagnostic summaries safe to include in a failure report.
         */
        function summarize(findings: readonly Result[]) {
          const detailedRegion = sourceDialog || readingPane
          const hasCourseList = element.querySelector(courseList) !== null
          return findings.map(({ id, nodes }) => {
            if (detailedRegion && id === 'color-contrast') {
              const css = getComputedStyle(element)
              const scheme = ['light', 'dark', 'light dark', 'dark light', 'normal'].find(
                (scheme) => scheme === css.colorScheme,
              )
              return {
                id,
                theme: document.body.hasAttribute('data-dsh-claude-style') ? 'claude' : 'base',
                scheme: scheme ?? 'other',
                darkPreference: matchMedia('(prefers-color-scheme: dark)').matches,
                [sourceDialog ? 'dialogBackground' : 'paneBackground']: paint(css.backgroundColor),
                nodeCount: nodes.length,
                nodes: sourceDialog
                  ? nodes.slice(0, 12).map(contrastNode)
                  : compactReadingContrast(nodes),
              }
            }
            if (id === 'color-contrast' && hasCourseList) {
              return {
                id,
                nodeCount: nodes.length,
                nodes: nodes.slice(0, 12).map(listContrastNode),
              }
            }
            const names = detailedRegion
              ? nodes.map((node) => contrastRegion(auditedElement(node)))
              : nodes.map(
                  ({ element: node }) =>
                    regions.find(([selector]) => node?.closest(selector))?.[1] ?? 'other',
                )
            return { id, regions: names }
          })
        }
        function exactRefusalNode(finding: NodeResult) {
          const heading = auditedElement(finding)
          if (!heading?.matches('.dsh-learn-step-failure [role="alert"] > h3')) return false
          const check = [...finding.any, ...finding.all, ...finding.none].find(
            ({ id }) => id === 'color-contrast',
          )
          const related = check?.relatedNodes?.map(auditedElement) ?? []
          const exactSurface =
            related.length === 1 && related[0] === heading.closest('.dsh-learn-step-failure')
          const { reason } = contrastData(check?.data)
          return exactSurface && reason === 'elmPartiallyObscured'
        }
        /** @returns Whether only the observed heading and its own card need manual measurement. */
        function matchesObservedRefusal() {
          const [incomplete] = result.incomplete
          if (
            !refusalDetail ||
            result.incomplete.length !== 1 ||
            incomplete?.id !== 'color-contrast'
          )
            return false
          const [finding] = incomplete.nodes
          if (!finding || incomplete.nodes.length !== 1) return false
          return exactRefusalNode(finding)
        }
        return {
          violations: summarize(result.violations),
          incomplete: summarize(result.incomplete),
          matchesObservedRefusal: matchesObservedRefusal(),
          ...(readingContrastDetail
            ? {
                nodeStyles: {
                  violations: readingNodeStyles(result.violations),
                  incomplete: readingNodeStyles(result.incomplete),
                },
              }
            : {}),
        }
      } finally {
        for (const restore of prior) restore()
      }
    },
    { reading, refusalDetail, readingContrastDetail },
  )
  const { violations, incomplete, matchesObservedRefusal } = accessibility
  if (!matchesObservedRefusal) {
    assert({ violations, incomplete }).toEqual({ violations: [], incomplete: [] })
    return accessibility.nodeStyles ? { nodeStyles: accessibility.nodeStyles } : undefined
  }
  assert(violations).toEqual([])
  const ratios = await checkContrast(scope, 'refusal-heading', assert)
  return { incomplete, supplemental: ratios }
}

function measurePane(panel: Locator) {
  // The host updates the handle after a ResizeObserver notification and animation frame.
  return panel.evaluate(
    (element) =>
      new Promise<number>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve(element.getBoundingClientRect().width)
          })
        })
      }),
  )
}

/**
 * @param panel - The installed pane being resized.
 * @param splitter - The native resize handle.
 * @param width - The requested pane width in CSS pixels.
 * @returns The actual width after the native resize settles.
 */
export async function resizePane(panel: Locator, splitter: Locator, width: number) {
  const before = await measurePane(panel)
  const mouse = panel.page().mouse
  // Allow one new grab only if the first gesture left the pane unchanged.
  for (let attempt = 0; attempt < 2 && before !== width; attempt++) {
    const handle = await splitter.boundingBox()
    if (!handle) break
    const x = handle.x + handle.width / 2
    const y = handle.y + handle.height / 2
    await mouse.move(x, y)
    await mouse.down()
    try {
      await mouse.move(x + before - width, y)
    } finally {
      await mouse.up()
    }
    const actual = await measurePane(panel)
    if (actual !== before) return actual
  }
  return before
}

/**
 * Record positions relative to the pane, not the chat or the viewport. The temporary probe
 * measures the browser's scrollbar gutter separately from the Learn pane's reserved gutter.
 * @param panel - The owned, visible Learn pane.
 * @param info - Private browser evidence output.
 * @param label - Stable state and modality name, also used to label the cropped frame.
 * @param crop - Whether the measured state needs a visual frame.
 * @returns Measured geometry, scoped focus and scrollbar evidence for the current route.
 */
export async function transitionFrame(panel: Locator, info: TestInfo, label: string, crop = true) {
  const frame = await panel.evaluate((node) => {
    if (!(node instanceof HTMLElement)) throw new Error('Expected the Learn pane element')
    const pane = node.getBoundingClientRect()
    function locate(selector: string) {
      const region = [...node.querySelectorAll(selector)].find((element) =>
        element.checkVisibility(),
      )
      if (!region) return null
      const rect = region.getBoundingClientRect()
      return { x: rect.x - pane.x, y: rect.y - pane.y, width: rect.width }
    }
    const probe = document.createElement('div')
    probe.style.cssText = 'position:fixed;visibility:hidden;width:64px;height:64px;overflow:scroll'
    node.append(probe)
    const nativeScrollbarGutter = probe.offsetWidth - probe.clientWidth
    probe.remove()
    const active = document.activeElement
    const paneCss = getComputedStyle(node)
    return {
      width: pane.width,
      nativeScrollbarGutter,
      paneGutter:
        node.offsetWidth -
        node.clientWidth -
        parseFloat(paneCss.borderLeftWidth) -
        parseFloat(paneCss.borderRightWidth),
      scroll: node.scrollTop,
      header: locate(
        '.dsh-learn-view-header, .dsh-learn-about-header, .dsh-learn-program-main > h2, .dsh-learn-reading-bar',
      ),
      rail: locate(
        '.dsh-learn-view-nav, .dsh-learn-about-nav, .dsh-learn-program-summary, .dsh-learn-lesson-summary',
      ),
      outline: locate('.dsh-learn-outline-pane'),
      content: locate(
        '.dsh-learn-view-content, .dsh-learn-about-body, .dsh-learn-program-main, .dsh-learn-step-material',
      ),
      focus: {
        inside: node.contains(active),
        visible: node.contains(active) && active?.matches(':focus-visible') === true,
      },
    }
  })
  await info.attach(label, { body: JSON.stringify(frame), contentType: 'application/json' })
  if (crop) await panel.screenshot({ path: info.outputPath(`${label}.png`), scale: 'css' })
  return frame
}

/**
 * Run the layout assertions at the actual pane width, then fail unmatched targets separately
 * so a requested size cannot stand in for observed evidence. Restore the original geometry.
 * @param panel - The pane resized by the native splitter.
 * @param info - Output location for screenshots and width evidence.
 * @param mode - Appearance variant identifying the captures.
 */
async function capturePaneWidths(panel: Locator, info: TestInfo, mode: string) {
  const page = panel.page()
  const viewport = page.viewportSize()
  const original = await panel.boundingBox()
  if (!viewport || !original) throw new Error('Cannot measure the library pane before capture')
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  const targets = [300, 480, 640, 1440]
  const sizes: { target: number; actual: number; matched: boolean; image?: string }[] = []
  if ((await splitter.count()) === 1) {
    await page.setViewportSize({ width: 2300, height: viewport.height })
    try {
      for (const target of targets) {
        const actual = await resizePane(panel, splitter, target)
        const image = `panel-${mode}-target-${String(target)}-actual-${String(actual)}.png`
        await panel.screenshot({ path: info.outputPath(image) })
        sizes.push({ target, actual, matched: actual === target, image })
        await checkSampleProgramAppearance(
          panel,
          info,
          actual,
          `${mode}-target-${String(target)}-actual-${String(actual)}`,
        )
      }
    } finally {
      await resizePane(panel, splitter, original.width)
      await page.setViewportSize(viewport)
    }
  } else {
    for (const target of targets) sizes.push({ target, actual: original.width, matched: false })
  }
  await info.attach(`pane-widths-${mode}`, {
    body: JSON.stringify({ sizes }),
    contentType: 'application/json',
  })
  expect(sizes.map(({ actual }) => actual)).toEqual(targets)
}

export const sampleCourseTitle = 'Чтение карты'
const laterLesson = '3.1 Выбор маршрута'

/**
 * @param panel - The installed pane on either library or program route.
 * @returns Named controls and current-state surfaces of the installed map-reading sample.
 */
export function sampleReading(panel: Locator) {
  const outline = panel.getByRole('navigation', { name: 'Course outline' })
  return {
    outline,
    menu: panel.getByRole('button', { name: 'Course outline', exact: true }),
    lesson: panel.getByRole('button', {
      name: `${laterLesson} 0 / 1 steps · 0 / 0 points`,
      exact: true,
    }),
    currentLesson: outline.getByRole('button', { name: laterLesson, exact: true }),
    marker: panel.getByRole('button', { name: /^Step 1 of 1, /u }),
  }
}

/**
 * @param panel - The pane whose controls bound the keyboard search.
 * @param target - Control expected to be reachable by keyboard.
 */
export async function tabTo(panel: Locator, target: Locator) {
  const keyboard = panel.page().keyboard
  const controls = await panel.getByRole('button').count()
  for (let step = 0; step < controls; step++) {
    await keyboard.press('Tab')
    const focused = await target.evaluate((node) => node === node.ownerDocument.activeElement)
    if (focused) break
  }
  await expect(target).toBeFocused()
}

/**
 * Resize the already-open wide About surface to distinguish retained focus from focus on remount.
 * Restore the viewport before returning the keyboard journey to its Back control.
 * @param panel - The copy kept open across the layout change.
 * @param info - Output location for this comparison's evidence.
 * @param width - Baseline pane width for the layout assertions.
 * @param mode - Appearance variant identifying the screenshot.
 */
async function checkAboutAppearance(panel: Locator, info: TestInfo, width: number, mode: string) {
  const about = panel.getByRole('region', { name: 'About the Course', exact: true })
  const back = about.getByRole('button', { name: 'Back to Courses' })
  const action = about.getByRole('button', { name: 'Course Content', exact: true })
  await expect(about.getByRole('heading', { name: 'Course Topics' })).toBeVisible()
  await expect(back).toBeFocused()
  const nav = await about.getByRole('navigation', { name: 'About the Course' }).boundingBox()
  const body = await about.locator('.dsh-learn-about-body').boundingBox()
  const summary = await about.locator('[data-dsh-learn-about-summary]').boundingBox()
  if (!nav || !body || !summary) throw new Error('Missing About layout regions')
  if (width === 1440) {
    expect(nav.x + nav.width).toBeLessThan(body.x)
    expect(body.x + body.width).toBeLessThan(summary.x)
    expect(Math.abs(summary.y - body.y)).toBeLessThan(2)
  } else {
    expect([300, 480, 640]).toContain(width)
    expect(nav.y + nav.height).toBeLessThan(summary.y)
    expect(summary.y + summary.height).toBeLessThan(body.y)
  }
  expect(await panel.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  await tabTo(about, action)
  await checkContrast(panel, 'about')
  await checkAxe(panel)
  await panel.screenshot({ path: info.outputPath(`about-${mode}.png`) })
  if (width === 1440) {
    // A failure resizing the open sample points to About layout or panel composition.
    const page = panel.page()
    const viewport = page.viewportSize()
    if (!viewport) throw new Error('Cannot resize About without a fixed viewport')
    await page.setViewportSize({ width: 1100, height: viewport.height })
    try {
      await expect.poll(() => measurePane(panel)).toBeLessThan(width)
      await expect(
        about.getByRole('heading', { name: sampleCourseTitle, exact: true }),
      ).toBeVisible()
      await expect(about.getByRole('heading', { name: 'Course Topics' })).toBeVisible()
      await expect(action).toBeFocused()
    } finally {
      await page.setViewportSize(viewport)
    }
    await expect.poll(() => measurePane(panel)).toBe(width)
  }
  await tabTo(about, about.getByRole('button', { name: 'Detailed Program' }))
  await expect(about.getByRole('button', { name: 'Detailed Program' })).toBeInViewport()
  await back.focus()
}

/**
 * Carry the keyboard path from About into reading. A wide outline is already open; the narrow
 * outline must hand focus to the current lesson when opened before both layouts are compared.
 * @param panel - The same copy for About, Program and the reading outline.
 * @param info - Output location for the appearance evidence.
 * @param width - Pane width selecting the wide rail or narrow disclosure path.
 * @param mode - Appearance variant identifying the screenshots.
 */
async function checkSampleProgramAppearance(
  panel: Locator,
  info: TestInfo,
  width: number,
  mode: string,
) {
  const { outline, lesson, marker, menu, currentLesson } = sampleReading(panel)
  const keyboard = panel.page().keyboard
  await panel.getByRole('button', { name: sampleCourseTitle, exact: true }).press('Enter')
  await checkAboutAppearance(panel, info, width, mode)
  const content = panel.getByRole('button', { name: 'Content', exact: true })
  await tabTo(panel, content)
  await keyboard.press('Enter')
  await expect(panel.getByRole('heading', { name: 'Course program' })).toBeFocused()
  await expect(panel.getByText('Not prepared', { exact: true })).toBeVisible()
  await expect(panel.getByRole('button', { name: /Обозначения на карте/u })).toHaveCount(0)
  if (width === 1440) {
    // The wide rail keeps its summary at the top even when the surface is tall.
    await expect(panel.locator('.dsh-learn-program-summary')).toHaveCSS('align-content', 'start')
  }
  await tabTo(panel, lesson)
  await expect(lesson).toHaveCSS('white-space', 'normal')
  await checkContrast(panel, 'program')
  await checkAxe(panel)
  await panel.screenshot({ path: info.outputPath(`program-${mode}.png`) })

  await keyboard.press('Enter')
  await expect(marker).toHaveAttribute('aria-current', 'step')
  await expect(panel.getByRole('heading', { name: 'Выбор маршрута', exact: true })).toBeFocused()
  await keyboard.press('Shift+Tab')
  await expect(panel.getByRole('button', { name: 'My Learning', exact: true })).toBeFocused()
  await keyboard.press('Shift+Tab')
  await expect(marker).toBeFocused()
  await checkContrast(panel, 'marker')
  if (width === 1440) {
    await expect(outline).toBeVisible()
    await tabTo(panel, currentLesson)
  } else {
    expect([300, 480, 640]).toContain(width)
    await expect(outline).toBeHidden()
    await keyboard.press('Shift+Tab')
    await expect(menu).toBeFocused()
    await keyboard.press('Enter')
    await expect(currentLesson).toBeFocused()
    await keyboard.press('Shift+Tab')
    await expect(currentLesson).not.toBeFocused()
    await keyboard.press('Tab')
  }
  await expect(outline).toBeVisible()
  await expect(currentLesson).toBeFocused()
  await expect(currentLesson).toHaveAttribute('aria-current', 'page')
  await expect(currentLesson).toHaveCSS('white-space', 'normal')
  expect(await panel.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
  await checkContrast(panel, 'outline')
  await checkAxe(panel)
  await panel.screenshot({ path: info.outputPath(`outline-${mode}.png`) })
  await panel.getByRole('button', { name: 'My Learning', exact: true }).press('Enter')
  await panel.getByRole('button', { name: 'All Courses', exact: true }).click()
  await expect(panel.getByRole('heading', { name: 'All Courses', exact: true })).toBeVisible()
  await expect(panel.getByRole('button', { name: sampleCourseTitle, exact: true })).toBeVisible()
}

/**
 * @param panel - Actual installed DSH Learn pane.
 * @param info - Private per-run artifact destination.
 * @param theme - The native theme setting already applied by the caller.
 * @param sample - Whether both real opt-in courses are present.
 * @param probeCompact - Only the default ordinary path may probe the filled My Learning fixture.
 */
export async function checkLibraryAppearance(
  panel: Locator,
  info: TestInfo,
  theme: 'base' | 'claude',
  sample: boolean,
  probeCompact = false,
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
      const compact = probeCompact ? await focusFilledCompactContinue(panel) : undefined
      await panel.screenshot({ path: info.outputPath(`panel-${theme}-${scheme}.png`) })
      if (compact) await checkCompactContinueAtAudit(compact, info, scheme)
      await checkAxe(panel)
      if (sample) await capturePaneWidths(panel, info, `${theme}-${scheme}`)
    })
  }
}
