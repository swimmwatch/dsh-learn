import { expect, type Locator } from '@playwright/test'

import type { DesignCell, DesignContext } from './russian-design-batch.ts'
import { armRussianDesignRead, responseField } from './russian-reading-route.ts'

const pythonId = 'f5b0d12e-bc67-4a81-b800-000000100000'
const pythonTitle = 'Python: от основ к практике'
const pythonShortDescription =
  'Практический курс Python: от небольших программ к асинхронным операциям.'
const learning = /^(?:Моё обучение|My Learning)$/u
const aboutName = /^(?:О курсе|About the Course)$/u
const programAction = /^(?:Содержание|Content)$/u
const timeout = { timeout: 5000 }

const families = [
  {
    ids: [
      'f66d7d1d-7e5f-802a-8008-f3095a3fd23a',
      'f66d7d1d-7e5f-802a-8008-f30a5755283b',
      'f66d7d1d-7e5f-802a-8008-f30b265b4dc2',
      'bb65c48f-7d07-8089-8008-f30e7f45a928',
    ],
    operation: 'getCourse',
    mode: 'hold',
    state: 'about-pending',
    qualifier:
      'Exact native getCourse success held; the genuine library-row summary stays visible.',
    verify: verifyAboutPending,
  },
  {
    ids: [
      'cce83b1c-a731-8066-8008-f1042ed81b6e',
      '6355b972-e08b-8059-8008-f104ef885094',
      '6355b972-e08b-8059-8008-f1051e8c6797',
      'f8154918-27cf-80ee-8008-f1980f3efd14',
    ],
    operation: 'getCourse',
    mode: 'refuse',
    state: 'about-description-error',
    qualifier:
      'One typed read refusal; the description alert is local and the native summary remains.',
    verify: verifyAboutError,
  },
  {
    ids: [
      'f66d7d1d-7e5f-802a-8008-f3092c1dc11d',
      'f66d7d1d-7e5f-802a-8008-f30a345d7c73',
      'f66d7d1d-7e5f-802a-8008-f30af4742a3a',
      'bb65c48f-7d07-8089-8008-f30e2987e6ec',
    ],
    operation: 'getProgram',
    mode: 'hold',
    state: 'syllabus-pending',
    qualifier:
      'Exact native getProgram success held; genuine Python title and 0% / 0 of 100 points.',
    verify: verifyProgramPending,
  },
] as const

type Family = (typeof families)[number]

function exactPythonAddress(input: unknown) {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return false
  if (Object.keys(input).length !== 1) return false
  return responseField(input, 'courseId') === pythonId
}

async function showLearning(panel: Locator) {
  const back = panel
    .getByRole('region', { name: aboutName })
    .getByRole('button', { name: /^(?:К курсам|Back to Courses)$/u })
  if (await back.isVisible()) await back.click(timeout)
  const heading = panel.getByRole('heading', { name: learning })
  if (!(await heading.isVisible()))
    await panel.getByRole('button', { name: learning }).click(timeout)
  await expect(heading).toBeVisible(timeout)
}

async function verifyAboutSummary(panel: Locator) {
  const about = panel.getByRole('region', { name: aboutName })
  await expect(about.getByRole('heading', { name: pythonTitle, exact: true })).toBeVisible(timeout)
  await expect(about.getByText(pythonShortDescription, { exact: true })).toBeVisible(timeout)
  const summary = about.locator('[data-dsh-learn-about-summary]')
  await expect(
    summary.getByRole('heading', { name: /^(?:В курс входят|The course includes)$/u }),
  ).toBeVisible(timeout)
  await expect(
    summary.getByText(/^(?:Подготовлено 4 из 6 модулей|Prepared 4 of 6 modules)$/u),
  ).toBeVisible(timeout)
  return about
}

async function verifyAboutPending(panel: Locator) {
  const about = await verifyAboutSummary(panel)
  await expect(about.locator('[data-dsh-learn-skeleton="about"]')).toBeVisible(timeout)
  await expect(panel.getByRole('status')).toHaveText(
    /^(?:Загрузка описания|Loading description)$/u,
    timeout,
  )
  await expect(about.getByRole('alert')).toHaveCount(0, timeout)
  await expect(about.locator('[data-dsh-learn-about-details]')).toHaveCount(0, timeout)
}

async function verifyAboutError(panel: Locator) {
  const about = await verifyAboutSummary(panel)
  const reader = about.locator('.dsh-learn-about-read')
  await expect(
    reader.getByRole('alert').getByRole('heading', {
      name: /^(?:Описание не загрузилось|The description did not load)$/u,
    }),
  ).toBeVisible(timeout)
  await expect(
    reader.getByRole('button', { name: /^(?:Повторить загрузку|Retry loading)$/u }),
  ).toBeEnabled(timeout)
  await expect(about.getByRole('button', { name: programAction })).toBeVisible(timeout)
  await expect(about.locator('[data-dsh-learn-skeleton="about"]')).toHaveCount(0, timeout)
  await expect(about.locator('[data-dsh-learn-about-details]')).toHaveCount(0, timeout)
}

async function verifyProgramPending(panel: Locator) {
  const program = panel.locator('.dsh-learn-program')
  await expect(
    program.getByRole('heading', { name: /^(?:Программа курса|Course program)$/u }),
  ).toBeVisible(timeout)
  await expect(program.getByText(pythonTitle, { exact: true })).toBeVisible(timeout)
  await expect(
    program.getByText(/^(?:Материал 0% · Баллы|Materials 0% · Points) 0 \/ 100$/u),
  ).toBeVisible(timeout)
  await expect(program.locator('[data-dsh-learn-skeleton="program"]')).toBeVisible(timeout)
  await expect(program.getByRole('status')).toHaveText(
    /^(?:Загрузка программы…|Loading course program…)$/u,
    timeout,
  )
  await expect(program.getByRole('alert')).toHaveCount(0, timeout)
  await expect(program.locator('.dsh-learn-program-modules')).toHaveCount(0, timeout)
}

/**
 * One scoped native read serves the four widths; resizing never needs another fixture response.
 * Unroute before the next family, and do not continue if cleanup itself failed.
 * @param ctx - Shared visual evidence operations for the disposable page.
 * @param family - Exact board identities and the corresponding regional read.
 * @param cells - This family's requested pictures.
 */
async function captureFamily(ctx: DesignContext, family: Family, cells: readonly DesignCell[]) {
  const { page, panel } = ctx
  let read: Awaited<ReturnType<typeof armRussianDesignRead>> | undefined
  let stage = 'Open the first native All Courses page from My Learning'
  try {
    await showLearning(panel)
    await panel.getByRole('button', { name: /^(?:Все курсы|All Courses)$/u }).click(timeout)
    const course = panel.getByRole('button', { name: pythonTitle, exact: true })
    let open = course
    if (family.operation === 'getProgram') {
      stage = 'Open the genuine Python About page before navigating to the program'
      await course.click(timeout)
      const about = panel.getByRole('region', { name: aboutName })
      await expect(
        about.getByRole('heading', { name: /^(?:Темы курса|Course Topics)$/u }),
      ).toBeVisible(timeout)
      open = about.getByRole('button', { name: programAction })
    }
    stage = `Observe the exact native ${family.operation} address in ${family.mode} mode`
    read = await armRussianDesignRead(page, family.operation, exactPythonAddress, family.mode)
    await open.click(timeout)
    await expect.poll(read.seen, timeout).toBe(true)
    stage = `Verify ${family.state} with the genuine contextual summary`
    await family.verify(panel)
    for (const cell of cells) {
      try {
        await ctx.capture(cell, {
          state: family.state,
          source: 'synthetic',
          qualifier: family.qualifier,
        })
      } catch {
        ctx.block(cell, `Could not capture verified ${family.state} at ${String(cell.width)} px`)
      }
    }
  } catch {
    for (const cell of cells) ctx.block(cell, `${stage}: could not establish the requested state`)
  } finally {
    read?.release()
    await read?.close()
  }
}

/**
 * Capture the independent About and syllabus states, using only the already published course.
 * @param ctx - Visual batch beginning at My Learning, with the authenticated disposable page.
 */
export async function captureAboutProgramDesign(ctx: DesignContext) {
  const batches = families.map((family) => ({
    family,
    cells: ctx.cells.filter((cell) => family.ids.some((id) => id === cell.id)),
  }))
  if (batches.every(({ cells }) => cells.length === 0)) return
  try {
    const rows = await ctx.readRows()
    expect(
      rows.filter(({ courseId, title }) => courseId === pythonId && title === pythonTitle),
    ).toHaveLength(1)
  } catch {
    for (const { cells } of batches)
      for (const cell of cells)
        ctx.block(cell, 'Expected one native Python course with the exact fixture identity')
    return
  }
  for (const { family, cells } of batches) {
    if (cells.length > 0) await captureFamily(ctx, family, cells)
  }
  await showLearning(ctx.panel)
}
