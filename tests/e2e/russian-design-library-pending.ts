import { expect, type Locator } from '@playwright/test'

import type { DesignCell, DesignContext } from './russian-design-batch.ts'
import { armRussianDesignRead, responseField } from './russian-reading-route.ts'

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
    // Close releases the gate and lets no route survive a failed action, check or screenshot.
    await hold?.close()
  }
  if (captured > 0) await readyPage(panel, view, page)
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
