import { expect, type Locator } from '@playwright/test'

import type { DesignContext } from './russian-design-batch.ts'
import { projectRussianLibrary } from './russian-reading-route.ts'

const views = {
  'my-learning': {
    label: /^(?:My Learning|Моё обучение)$/u,
    list: /^(?:Learning now|Прохожу сейчас)$/u,
    qualifier:
      'Partial: My Learning uses separate materials and points facts before About, not the board’s Continue action followed by combined metrics; the recent cards also lack Continue.',
    1: ['cce83b1c-a731-8066-8008-f1042ed5ea7f', '6355b972-e08b-8059-8008-f1051e88aca7'],
    2: [
      '6694e711-09ae-8097-8008-f1aeeeb5a160',
      '6694e711-09ae-8097-8008-f1a9e3a2ed3e',
      '6694e711-09ae-8097-8008-f1a7cbc29649',
      '53b4c305-be1e-8076-8008-f1b318097208',
    ],
  },
  'in-progress': {
    label: /^(?:In Progress|Прохожу)$/u,
    list: /^(?:Courses|Курсы)$/u,
    qualifier:
      'Partial: In Progress uses the section name as its heading and a generic course count, rather than the board’s Courses heading and section/count line; rows lack the section label and Continue.',
    1: [
      'cce83b1c-a731-8066-8008-f1042ed7c17f',
      '6355b972-e08b-8059-8008-f1051e8c664c',
      'f8154918-27cf-80ee-8008-f1980f3efb7d',
    ],
    2: [
      '6694e711-09ae-8097-8008-f1af12b1f288',
      '6694e711-09ae-8097-8008-f1ab77f6a6d7',
      '6694e711-09ae-8097-8008-f1a97744a6a6',
      '53b4c305-be1e-8076-8008-f1b342e4be99',
    ],
  },
}

type View = keyof typeof views
type PageNumber = 1 | 2
type BoardRow = readonly [title: string, materials: number, points: number, maximum: number]

// Transcribed from the saved boards. These check the rendered projection; they never supply it.
const boardRows = [
  ['Python: от основ к практике', 16, 18, 100],
  ['SQL: выборка и анализ данных', 60, 24, 40],
  ['Основы композиции текста: от замысла до ясного изложения', 30, 6, 10],
  ['Kubernetes и Helm: развёртывание и сопровождение приложений', 45, 18, 44],
  ['Алгоритмы и структуры данных: решение практических задач', 20, 8, 50],
  ['Git: командная работа, ветвление и разбор конфликтов', 72, 29, 40],
  ['Английский для IT: документация и профессиональное общение', 35, 14, 40],
  ['Основы статистики: анализ данных и проверка гипотез', 50, 20, 40],
  ['Проектирование API: REST, контракты и обработка ошибок', 0, 0, 30],
  ['Linux: командная строка и автоматизация повседневных задач', 65, 26, 40],
] satisfies readonly BoardRow[]

function viewNavigation(panel: Locator) {
  return panel.getByRole('navigation', { name: /^(?:Library views|Виды библиотеки)$/u })
}

function viewEntry(panel: Locator, view: View) {
  return viewNavigation(panel).getByRole('button', { name: views[view].label })
}

function readyCells(ctx: DesignContext, view: View, number: PageNumber) {
  return ctx.cells.filter((cell) => views[view][number].includes(cell.id))
}

function blockReadyPage(ctx: DesignContext, view: View, number: PageNumber, reason: string) {
  for (const cell of readyCells(ctx, view, number))
    ctx.block(cell, `${view} ready p${String(number)}: ${reason}`)
}

function pagination(panel: Locator) {
  const pager = panel.getByRole('navigation', { name: /^(?:Course pages|Страницы курсов)$/u })
  return {
    pager,
    button: (number: PageNumber) =>
      pager.getByRole('button', { name: new RegExp(`^(?:Page|Страница) ${String(number)}$`, 'u') }),
  }
}

async function observeRows(list: Locator, rows: readonly BoardRow[]) {
  const items = list.getByRole('listitem')
  await expect(items).toHaveCount(rows.length)
  for (const [title, materials, points, maximum] of rows) {
    const heading = list.page().getByRole('heading', { name: title, exact: true })
    const item = items.filter({ has: heading })
    await expect(item).toBeVisible()
    const percent = new RegExp(`^(?:Materials|Материалы): ${String(materials)}%$`, 'u')
    const score = new RegExp(
      `^(?:Points|Баллы): ${String(points)} (?:of|из) ${String(maximum)}$`,
      'u',
    )
    await expect(item.getByText(percent)).toBeVisible()
    await expect(item.getByText(score)).toBeVisible()
  }
  const actual = await list.evaluate((node) =>
    Array.from(node.querySelectorAll('.dsh-learn-course-title'), (title) =>
      title.textContent.trim(),
    ),
  )
  return rows.every(([title], index) => title === actual[index])
}

async function observeRecent(list: Locator) {
  const correctOrder = await observeRows(list, boardRows.slice(0, 2))
  await expect(list.getByText('2.1 Введение в асинхронность', { exact: true })).toBeVisible()
  await expect(
    list.getByText(/^(?:Completed 2 of 6 steps in the lesson|Пройдено 2 из 6 шагов урока)$/u),
  ).toBeVisible()
  await expect(
    list.getByText('Группировка данных и агрегатные функции', { exact: true }),
  ).toBeVisible()
  await expect(
    list.getByText(/^(?:Next lesson|Следующий урок): объединение таблиц$/u),
  ).toBeVisible()
  return correctOrder
}

async function observePagination(panel: Locator, view: View, number: PageNumber) {
  const { pager, button } = pagination(panel)
  const current = button(number)
  // If My Learning cannot expose its pager, the already-verified first five rows still identify p1.
  const mayLackPager = view === 'my-learning' && number === 1
  if (mayLackPager && !(await current.isVisible())) return undefined
  await expect(current).toHaveAttribute('aria-current', 'page')
  if (mayLackPager) {
    const second = button(2)
    if (!(await second.isVisible())) return current
  }
  const caption =
    number === 1
      ? /^(?:1–5 of 10 · Page 1 of 2|1–5 из 10 · Страница 1 из 2)$/u
      : /^(?:6–10 of 10 · Page 2 of 2|6–10 из 10 · Страница 2 из 2)$/u
  await expect(pager.getByText(caption)).toBeVisible()
  const boundary =
    number === 1
      ? /^(?:Previous page|Предыдущая страница)$/u
      : /^(?:Next page|Следующая страница)$/u
  await expect(pager.getByRole('button', { name: boundary })).toBeDisabled()
  return current
}

/**
 * Record fixed, stage-specific mismatch reasons rather than including raw browser errors in a receipt.
 * @param ctx - Scoped capture context.
 * @param view - Requested ready section.
 * @param number - Requested page number.
 * @returns Observed content order and pager, or a gap for every exact affected original.
 */
async function observeReadyPage(ctx: DesignContext, view: View, number: PageNumber) {
  const { panel } = ctx
  const definition = views[view]
  let mismatch = 'the section heading, selection, or ready state did not match.'
  try {
    await expect(viewEntry(panel, view)).toHaveAttribute('aria-current', 'page')
    await expect(panel.getByRole('heading', { level: 2, name: definition.label })).toBeVisible()
    await expect(panel.locator('[data-dsh-learn-list]')).toHaveAttribute(
      'data-dsh-learn-list',
      'ready',
    )
    const start = number === 1 ? 0 : 5
    const list = panel.getByRole('list', { name: definition.list })
    mismatch = 'the five expected projected course titles or material/points facts did not match.'
    const listOrder = await observeRows(list, boardRows.slice(start, start + 5))
    let recentOrder = true
    if (view === 'my-learning') {
      const recent = panel.getByRole('list', { name: /^(?:Recent courses|Недавние курсы)$/u })
      mismatch = 'the Recent courses list was not visible in the ready My Learning view.'
      await expect(recent).toBeVisible()
      mismatch =
        'the two projected Recent cards, their metrics, or their lesson notes did not match.'
      recentOrder = await observeRecent(recent)
    } else {
      mismatch = 'the ready section did not show a count of 10 courses.'
      await expect(panel.getByText(/^(?:Courses|Курсов): 10$/u)).toBeVisible()
    }
    mismatch = 'the current page, 10-course range caption, or disabled edge control did not match.'
    const currentPage = await observePagination(panel, view, number)
    return { listOrder, recentOrder, currentPage }
  } catch {
    blockReadyPage(ctx, view, number, mismatch)
    return undefined
  }
}

/**
 * Capture only after verifying the state and every visible data row independently of dimensions.
 * @param ctx - Shared capture and exact original dimension inventory.
 * @param view - Selected ready section.
 * @param number - Confirmed page number, unchanged while individual widths are captured.
 */
async function captureReadyPage(ctx: DesignContext, view: View, number: PageNumber) {
  const { panel, capture } = ctx
  const observed = await observeReadyPage(ctx, view, number)
  if (!observed) return
  const { listOrder, recentOrder, currentPage } = observed
  const entry = viewEntry(panel, view)
  const qualifiers = [views[view].qualifier, 'Projected display facts only; not native progress.']
  if (!listOrder) qualifiers.push('Course rows differ from the original order.')
  if (!recentOrder) qualifiers.push('Recent cards differ from the original order.')
  if (!currentPage) qualifiers.push('The candidate did not render the My Learning pager.')
  for (const cell of readyCells(ctx, view, number)) {
    await capture(cell, {
      state: `${view}-ready-page-${String(number)}`,
      source: 'synthetic',
      qualifier: qualifiers.join(' '),
    })
    await expect(entry).toHaveAttribute('aria-current', 'page')
    if (currentPage) await expect(currentPage).toHaveAttribute('aria-current', 'page')
  }
}

/**
 * Use only the product pager; a missing second page gets per-board gaps, never a substitute p1.
 * @param ctx - Scoped capture context.
 * @param view - Live section whose p1 was already confirmed.
 * @returns Whether page 2 became current through that section's own control.
 */
async function openPageTwo(ctx: DesignContext, view: View) {
  const { button } = pagination(ctx.panel)
  const second = button(2)
  const gap = (reason: string) => {
    blockReadyPage(ctx, view, 2, reason)
    return false
  }
  if (!(await second.isVisible())) return gap('no visible Page 2 button in the ready section.')
  if ((await second.getAttribute('disabled')) !== null)
    return gap('the Page 2 button is disabled on page 1.')
  try {
    await second.click()
  } catch {
    return gap('the visible Page 2 button could not be activated.')
  }
  try {
    await expect(second).toHaveAttribute('aria-current', 'page')
  } catch {
    return gap('clicking the Page 2 button did not make it the current page.')
  }
  return true
}

/**
 * Capture the available ready-list cells using only witnessed native rows and
 * the shared page-local visual projection. Leaving the view between states resets its pager.
 * @param ctx - Authenticated My Learning pane, native readback and neutral capture helper.
 */
export async function captureReadyDesign(ctx: DesignContext) {
  const { page, panel, readRows } = ctx
  const rows = await readRows()
  const { close } = await projectRussianLibrary(page, rows)
  try {
    // The ordinary witness already cached the native empty Recent result. Start a new
    // document on the authenticated origin so that the first Recent read is projected.
    await page.reload({ waitUntil: 'load' })
    await ctx.reopenLibrary()
    for (const view of ['my-learning', 'in-progress'] as const) {
      const entry = viewEntry(panel, view)
      // Reopening may already place the learner in My Learning; the selected button is a no-op.
      try {
        const selected = await entry.getAttribute('aria-current')
        if (selected !== 'page') await entry.click()
        await expect(entry).toHaveAttribute('aria-current', 'page')
      } catch {
        const reason = 'the section navigation did not make this view current.'
        blockReadyPage(ctx, view, 1, reason)
        blockReadyPage(ctx, view, 2, reason)
        continue
      }
      await captureReadyPage(ctx, view, 1)
      if (await openPageTwo(ctx, view)) await captureReadyPage(ctx, view, 2)
    }
  } finally {
    await close()
  }
}
