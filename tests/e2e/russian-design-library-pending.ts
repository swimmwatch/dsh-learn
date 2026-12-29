import { expect, type Locator } from '@playwright/test'

import type { DesignCell, DesignContext } from './russian-design-batch.ts'
import { armRussianDesignRead, responseField, unaryAddress } from './russian-reading-route.ts'

const views = {
  all: /^All Courses$|^Все курсы$/u,
  library: /^My Learning$|^Моё обучение$/u,
  completed: /^Completed$|^Завершены$/u,
  inProgress: /^In Progress$|^Прохожу$/u,
}
type View = keyof typeof views
type ListPage = 1 | 2
type Hold = Awaited<ReturnType<typeof armRussianDesignRead>>

const listSelector = '[data-dsh-learn-list]'
const skeletonSelector = '[data-dsh-learn-skeleton]'
const countSelector = '.dsh-learn-result-count'
const paintAttribute = 'data-dsh-learn-arrival'
const rowsSelector = '.dsh-learn-course-rows:not(.dsh-learn-course-unreadable) > li'
const offsetByPage = { 1: 0, 2: 5 } as const
const wait = { timeout: 5000 }

function viewButton(panel: Locator, view: View) {
  return panel.locator('.dsh-learn-view-nav').getByRole('button', { name: views[view] })
}

function pageButton(panel: Locator, number: ListPage) {
  const name = new RegExp(`^(?:Page|Страница) ${String(number)}$`, 'u')
  return panel.locator('.dsh-learn-pager').getByRole('button', { name })
}

function cellsFor(cells: readonly DesignCell[], view: View, page: ListPage) {
  return cells.filter((cell) => {
    if (cell.group !== 'LIB-LOAD') return false
    return cell.name === `Loading / ${view} / ${String(cell.width)} / page${String(page)}`
  })
}

function matchesPage(input: unknown, view: View, page: ListPage) {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return false
  const offset = offsetByPage[page]
  if (responseField(input, 'offset') !== offset) return false
  const fields = Object.keys(input)
  if (view === 'all') return fields.length === 1
  const section = view === 'completed' ? 'completed' : 'in-progress'
  return fields.length === 2 && responseField(input, 'section') === section
}

async function assertView(panel: Locator, view: View) {
  const header = panel.locator('.dsh-learn-view-header')
  await expect(viewButton(panel, view)).toHaveAttribute('aria-current', 'page', wait)
  await expect(viewButton(panel, view)).toBeEnabled(wait)
  await expect(header.getByRole('heading', { name: views[view] })).toBeVisible(wait)
  const field = header.getByRole('textbox', {
    name: /^(Search by course title|Поиск по названию курса)$/u,
  })
  if (view === 'library') {
    await expect(field).toHaveCount(0, wait)
    return
  }
  await expect(field).toHaveValue('', wait)
  await expect(header.getByRole('button', { name: /^(Search|Искать)$/u })).toBeEnabled(wait)
}

async function readyPage(panel: Locator, view: View, page: ListPage) {
  await assertView(panel, view)
  await expect(panel.locator('[data-dsh-learn-list="ready"]')).toBeVisible(wait)
  if (view !== 'completed') {
    await expect(pageButton(panel, page)).toHaveAttribute('aria-current', 'page', wait)
  }
}

async function readRetainedPage(panel: Locator) {
  const rows = await panel.locator(rowsSelector).allTextContents()
  expect(rows.length, 'Confirmed page has actual courses to retain').toBeGreaterThan(0)
  return {
    rows,
    count: (await panel.locator(countSelector).allTextContents())[0] ?? '',
    range: await panel.locator('.dsh-learn-pager > p').innerText(wait),
  }
}

type RetainedPage = Awaited<ReturnType<typeof readRetainedPage>>

/**
 * Distinguish a genuinely unsettled first read from LIB-24's retained confirmed page. The latter
 * has no visual loader, so the exact held read and the DOM's loading state must both be present.
 * @param panel - The pane selected on the same Page as the held read.
 * @param view - The requested library view, independent of the wire section.
 * @param retained - The confirmed first-page contents sampled before requesting page 2.
 */
async function assertPending(panel: Locator, view: View, retained?: RetainedPage) {
  await assertView(panel, view)
  const list = panel.locator(listSelector)
  await expect(list).toHaveAttribute('data-dsh-learn-list', 'loading', wait)
  await expect(list).toHaveAttribute('data-dsh-learn-list-unsettled', String(!retained), wait)
  await expect(list).not.toHaveAttribute(paintAttribute, '', wait)
  const skeleton = list.locator(skeletonSelector)
  if (retained) {
    await expect(skeleton).toHaveCount(0, wait)
    await expect(list.locator(rowsSelector)).toHaveText(retained.rows, wait)
    await expect(list.locator('.dsh-learn-pager > p')).toHaveText(retained.range, wait)
    await expect(pageButton(panel, 1)).toHaveAttribute('aria-current', 'page', wait)
    await expect(pageButton(panel, 2)).toBeEnabled(wait)
  } else {
    await expect(list.locator(rowsSelector)).toHaveCount(0, wait)
    await expect(skeleton).toHaveCount(1, wait)
    await expect(list.locator('[data-dsh-learn-skeleton="list"]')).toBeVisible(wait)
    await expect(list.locator('.dsh-learn-skeleton-label')).toHaveText(
      /^(Loading courses…|Загрузка курсов…)$/u,
      wait,
    )
  }
  if (view !== 'library')
    await expect(panel.locator(countSelector)).toHaveText(retained?.count ?? '', wait)
}

function qualifier(view: View, retained?: RetainedPage) {
  if (retained) {
    const count = view === 'library' ? '' : ` (“${retained.count}”)`
    const rowCount = String(retained.rows.length)
    return `LIB-24: exact offset 5 reply held. The confirmed page 1 keeps ${rowCount} native rows and pager “${retained.range}”${count}; no prototype page-2 skeleton or waiting caption.`
  }
  const count =
    view === 'library'
      ? ''
      : ' The board’s specimen count is not confirmed or shown while this view loads.'
  return `Exact offset 0 native reply held; list skeleton and native waiting caption, without prototype controls.${count}`
}

async function currentViewIs(panel: Locator, view: View) {
  return (await viewButton(panel, view).getAttribute('aria-current', wait)) === 'page'
}

async function prepareInitial(panel: Locator, view: View) {
  const sharedSection = view === 'library' || view === 'inProgress'
  const currentIsTarget = await currentViewIs(panel, view)
  const other = view === 'library' ? 'inProgress' : 'library'
  // With no search, direct navigation between those two views can deliberately share the read.
  const currentCanShareRead = sharedSection && (await currentViewIs(panel, other))
  if (!currentIsTarget && !currentCanShareRead) return
  const distinct = sharedSection ? 'all' : 'library'
  await viewButton(panel, distinct).click(wait)
  await readyPage(panel, distinct, 1)
}

/**
 * Measure the shared heading at one width after the existing pending captures, including the
 * first settlement frame even if the brief paint finishes before the next browser round trip.
 * @param ctx - The same panel and evidence sink used for the pending capture.
 * @param hold - The one acknowledged response still held at its exact request address.
 * @param view - The selected library view.
 * @param page - The expected ready page.
 */
async function assertHeldSettlement(ctx: DesignContext, hold: Hold, view: View, page: ListPage) {
  const { panel, info } = ctx
  const probe = await panel.evaluateHandle((pane, selector) => {
    const list = pane.querySelector(selector)
    const heading = pane.querySelector('.dsh-learn-view-header h2')
    if (!list || !heading) throw new Error('Missing library list or shared heading')
    const measure = () => {
      const { x, y, width, height } = heading.getBoundingClientRect()
      return { x, y, width, height, scrollTop: pane.scrollTop }
    }
    const pending = measure()
    const during: ReturnType<typeof measure>[] = []
    const observe = (event: Event) => {
      if (!(event instanceof AnimationEvent)) return
      if (event.target === list && event.animationName === 'dsh-learn-region-arrival') {
        during.push(measure())
      }
    }
    list.addEventListener('animationstart', observe)
    return {
      pending,
      during,
      measure,
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      stop: () => {
        list.removeEventListener('animationstart', observe)
      },
    }
  }, listSelector)
  try {
    hold.release()
    await readyPage(panel, view, page)
    const list = panel.locator(listSelector)
    await expect(list.locator(skeletonSelector)).toHaveCount(0, wait)
    const { pending, reduced } = await probe.evaluate(({ pending, reduced }) => ({
      pending,
      reduced,
    }))
    // assertPending witnessed a skeleton only on first-page reads. Retained rows settle quietly.
    const shouldPaint = page === 1 && !reduced
    const expected = shouldPaint ? [pending] : []
    if (shouldPaint) {
      await expect.poll(() => probe.evaluate(({ during }) => during), wait).toEqual(expected)
    }
    await expect(list).not.toHaveAttribute(paintAttribute, '', wait)
    const settled = await probe.evaluate(({ during, measure }) => ({ during, after: measure() }))
    expect(settled).toEqual({ during: expected, after: pending })
    await info.attach(`library-${view}-page${String(page)}-settlement`, {
      body: JSON.stringify({ pending, ...settled, reduced }),
      contentType: 'application/json',
    })
  } finally {
    await probe.evaluate(({ stop }) => {
      stop()
    })
    await probe.dispose()
  }
}

/**
 * One real navigation and one held response per address. The retained page is sampled before
 * the click so the page-2 screenshots can prove retention, not just an arbitrary list state.
 * @param ctx - The already authenticated disposable page and evidence sink.
 * @param cells - All available widths for this exact view and requested page.
 * @param view - The selected library view, even when two views share a wire address.
 * @param page - The expected first or second page at that address.
 */
async function captureHeldPage(
  ctx: DesignContext,
  cells: readonly DesignCell[],
  view: View,
  page: ListPage,
) {
  const { panel } = ctx
  let hold: Hold | undefined
  let captured = 0
  let stage = 'prepare a distinct unfiltered starting view'
  try {
    if (page === 1) await prepareInitial(panel, view)
    else {
      stage = 'confirm the selected view has a ready page 1'
      await readyPage(panel, view, 1)
    }
    const retained = page === 2 ? await readRetainedPage(panel) : undefined
    stage = 'arm one exact native listCourses reply'
    hold = await armRussianDesignRead(
      ctx.page,
      'listCourses',
      (input) => matchesPage(input, view, page),
      'hold',
    )
    const target = page === 1 ? viewButton(panel, view) : pageButton(panel, 2)
    stage = 'activate the exact library view or page'
    await target.click(wait)
    stage = `observe acknowledged listCourses (${view}, offset ${String(offsetByPage[page])}); an equal effective request does not reissue`
    await expect.poll(hold.seen, wait).toBe(true)
    for (const cell of cells) {
      stage = 'verify the selected view and matching pending list presentation'
      await assertPending(panel, view, retained)
      stage = 'capture the still-held native state at the board width'
      await ctx.capture(cell, {
        state: `library-pending-${view}-page${String(page)}`,
        source: 'native',
        qualifier: qualifier(view, retained),
      })
      captured++
    }
  } catch {
    for (const cell of cells.slice(captured)) ctx.block(cell, `Could not ${stage}.`)
  } finally {
    try {
      if (hold && captured > 0) await assertHeldSettlement(ctx, hold, view, page)
    } finally {
      // Close releases the gate and lets no route survive a failed action, check or screenshot.
      await hold?.close()
    }
  }
}

/**
 * Use the ordinary menu/pager on one page. No viewport, language, route or response data is
 * manufactured here; the shared capture owner applies each board's width to the same pane.
 * @param ctx - Fresh signed-in single Page, starting at My Learning in base Light.
 */
export async function captureLibraryPendingDesign(ctx: DesignContext) {
  const order: readonly View[] = ['all', 'library', 'completed', 'inProgress']
  for (const view of order) {
    const first = cellsFor(ctx.cells, view, 1)
    const second = cellsFor(ctx.cells, view, 2)
    if (first.length > 0) await captureHeldPage(ctx, first, view, 1)
    if (second.length === 0) continue
    if (first.length === 0) {
      try {
        if (!(await currentViewIs(ctx.panel, view))) await viewButton(ctx.panel, view).click(wait)
      } catch {
        for (const cell of second) ctx.block(cell, `Could not select ${view} to establish page 1.`)
        continue
      }
    }
    await captureHeldPage(ctx, second, view, 2)
  }
  if (!(await currentViewIs(ctx.panel, 'library')))
    await viewButton(ctx.panel, 'library').click(wait)
  // A page-2-only My Learning slice is already there, but not on the caller's initial page.
  if (await pageButton(ctx.panel, 2).isDisabled(wait)) await pageButton(ctx.panel, 1).click(wait)
  await readyPage(ctx.panel, 'library', 1)
}

function errorCellsFor(cells: readonly DesignCell[], view: View, page: ListPage) {
  return cells.filter((cell) => {
    if (cell.group !== 'LIB-ERROR') return false
    const width = String(cell.width)
    return (
      cell.name ===
      (page === 1
        ? `02 Errors / Error / ${view} / load / ${width} / Full content`
        : `Error / ${view} / requested page2 / ${width}`)
    )
  })
}

function listRetry(panel: Locator) {
  return panel.locator(listSelector).getByRole('button', {
    name: /^(Retry loading|Повторить загрузку)$/u,
  })
}

/**
 * Distinguish the retryable list error from a watch failure and from the other page intent.
 * @param panel - The pane that made the refused read.
 * @param view - The view still selected after the refusal.
 * @param page - Whether navigation or a page-2 click caused the refusal.
 */
async function assertRefusedPage(panel: Locator, view: View, page: ListPage) {
  await assertView(panel, view)
  const list = panel.locator('[data-dsh-learn-list="failed"]')
  const alert = list.getByRole('alert')
  await expect(alert).toBeVisible(wait)
  await expect(
    alert.getByRole('heading', {
      name: /^(Could not load courses\.|Не удалось загрузить курсы\.)$/u,
    }),
  ).toBeVisible(wait)
  const requestedPage = alert.getByText(/^(?:Requested page|Запрошена страница) \d+\./u)
  if (page === 1) await expect(requestedPage).toHaveCount(0, wait)
  else
    await expect(requestedPage).toHaveText(
      /^(Requested page 2\. Your search and filter have been kept\.|Запрошена страница 2\. Параметры поиска и фильтр сохранены\.)$/u,
      wait,
    )
  if (view === 'library') await expect(panel.locator(countSelector)).toHaveCount(0, wait)
  else await expect(panel.locator(countSelector)).toBeEmpty(wait)
  await expect(panel.locator('.dsh-learn-pager')).toHaveCount(0, wait)
  await expect(listRetry(panel)).toBeVisible(wait)
  await expect(listRetry(panel)).toBeEnabled(wait)
}

/**
 * Observe the exact successful native Retry after the one-shot refusal has closed.
 * @param ctx - The same disposable page that saw the error.
 * @param view - The selected view to recover.
 * @param page - The offset that must be retried, not reset.
 */
async function retryRefusedPage(ctx: DesignContext, view: View, page: ListPage) {
  const [response] = await Promise.all([
    ctx.page.waitForResponse((response) => {
      const read = unaryAddress(response.request(), 'listCourses')
      return read !== undefined && matchesPage(read.input, view, page)
    }, wait),
    listRetry(ctx.panel).click(wait),
  ])
  expect(response.ok()).toBe(true)
  const envelope: unknown = await response.json()
  const read = unaryAddress(response.request(), 'listCourses')
  expect(responseField(envelope, 'type')).toBe('server-response')
  expect(responseField(envelope, 'rpcId') === read?.rpcId).toBe(true)
  const result = responseField(envelope, 'result')
  expect(responseField(result, 'ok')).toBe(true)
  expect(responseField(responseField(result, 'value'), 'offset')).toBe(offsetByPage[page])
  await readyPage(ctx.panel, view, page)
}

/**
 * Keep one refused browser read alive as UI evidence for every selected width of an address.
 * @param ctx - The registered capture context; it alone owns exact width and screenshot.
 * @param cells - Selected originals for this view and page intent.
 * @param view - The library view to select or paginate.
 * @param page - Initial read or requested page 2.
 */
async function captureRefusedPage(
  ctx: DesignContext,
  cells: readonly DesignCell[],
  view: View,
  page: ListPage,
) {
  const { panel } = ctx
  let refusal: Hold | undefined
  let captured = 0
  let failed = false
  let stage = 'prepare a distinct unfiltered starting view'
  try {
    if (page === 1) await prepareInitial(panel, view)
    else {
      stage = `establish ready ${view} page 1 with an enabled page 2 on the stock fixture`
      if (!(await currentViewIs(panel, view))) await viewButton(panel, view).click(wait)
      await readyPage(panel, view, 1)
      await expect(pageButton(panel, 2)).toBeEnabled(wait)
    }
    const offset = offsetByPage[page]
    stage = `deliver the stock refusal to listCourses (${view}, offset ${String(offset)})`
    refusal = await armRussianDesignRead(
      ctx.page,
      'listCourses',
      (input) => matchesPage(input, view, page),
      'refuse',
    )
    const target = page === 1 ? viewButton(panel, view) : pageButton(panel, 2)
    await target.click(wait)
    await expect.poll(refusal.seen, wait).toBe(true)
    await expect(panel.locator('[data-dsh-learn-list="failed"]')).toBeVisible(wait)
    failed = true
    for (const cell of cells) {
      stage = 'verify the selected view and exact retryable error presentation'
      await assertRefusedPage(panel, view, page)
      stage = 'capture the same refused read at the board width'
      await ctx.capture(cell, {
        state: `library-error-${view}-page${String(page)}`,
        source: 'native',
        qualifier: `Exact native listCourses offset ${String(offset)} received the stock injected storage refusal; no projected library rows.`,
      })
      captured++
    }
  } catch {
    for (const cell of cells.slice(captured)) ctx.block(cell, `Could not ${stage}.`)
  } finally {
    await refusal?.close()
  }
  if (failed) await retryRefusedPage(ctx, view, page)
}

/**
 * Capture all selected ERR addresses through the ordinary view/pager controls and native Retry.
 * @param ctx - The signed-in disposable page starting in My Learning, in base Light.
 */
export async function captureLibraryErrorDesign(ctx: DesignContext) {
  const order: readonly View[] = ['all', 'library', 'completed', 'inProgress']
  await expect(ctx.panel.locator('[data-dsh-learn-list="ready"]')).toBeVisible(wait)
  for (const view of order) {
    for (const page of [1, 2] as const) {
      const cells = errorCellsFor(ctx.cells, view, page)
      if (cells.length > 0) await captureRefusedPage(ctx, cells, view, page)
    }
  }
}
