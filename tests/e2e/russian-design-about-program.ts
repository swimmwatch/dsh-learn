/// <reference lib="dom" />
import { writeFileSync } from 'node:fs'

import { expect, type Locator } from '@playwright/test'

import { resizePane, tabTo, transitionFrame } from './library-appearance.ts'
import type { DesignCell, DesignContext } from './russian-design-batch.ts'
import { armRussianDesignRead, responseField } from './russian-reading-route.ts'

const pythonId = 'f5b0d12e-bc67-4a81-b800-000000100000'
const pythonTitle = 'Python: от основ к практике'
const pythonShortDescription =
  'Практический курс Python: от небольших программ к асинхронным операциям.'
const learning = /^(?:Моё обучение|My Learning)$/u
const aboutName = /^(?:О курсе|About the Course)$/u
const aboutBack = /^(?:К курсам|Back to Courses)$/u
const aboutRetry = /^(?:Повторить загрузку|Retry loading)$/u
const programAction = /^(?:Содержание|Content)$/u
const courseTopics = /^(?:Темы курса|Course Topics)$/u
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
  {
    ids: [
      'cce83b1c-a731-8066-8008-f1042ed63d5e',
      '6355b972-e08b-8059-8008-f104ef87969f',
      // These exact addresses are not selectable until their live originals are verified.
      '6355b972-e08b-8059-8008-f1051e895cde',
      '56dfeee2-bda7-806c-8008-f105dc775049',
    ],
    operation: 'getProgram',
    mode: 'refuse',
    state: 'syllabus-load-error',
    qualifier: 'One typed getProgram refusal; the native Python title and 0% / 0 of 100 remain.',
    verify: verifyProgramError,
  },
  {
    ids: [
      'cce83b1c-a731-8066-8008-f1042ed81b2c',
      '6355b972-e08b-8059-8008-f104ef885052',
      '6355b972-e08b-8059-8008-f1051e8c6755',
      'f8154918-27cf-80ee-8008-f1980f3efcbe',
    ],
    operation: 'getCourse',
    mode: 'native',
    state: 'about-ready',
    qualifier: 'Native fixture summary, confirmed Python description and all six topics.',
    verify: verifyAboutReady,
  },
  {
    ids: [
      'cce83b1c-a731-8066-8008-f1042ed63cac',
      '6355b972-e08b-8059-8008-f104ef8795ed',
      '6355b972-e08b-8059-8008-f1051e895c2c',
      '56dfeee2-bda7-806c-8008-f105dc774f0a',
    ],
    operation: 'getProgram',
    mode: 'native',
    state: 'syllabus-ready',
    qualifier:
      'Native six modules and 18 lessons; genuine 0% / 0 of 100 points, not board progress.',
    verify: verifyProgramReady,
  },
] as const

type Family = (typeof families)[number]

/**
 * @param id - An indexed exact board ID, independent of its broader family label.
 * @returns Whether this capture branch owns the board.
 */
export function isAboutProgramDesign(id: string) {
  return families.some(({ ids }) => ids.some((candidate) => candidate === id))
}

function exactPythonAddress(input: unknown) {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return false
  if (Object.keys(input).length !== 1) return false
  return responseField(input, 'courseId') === pythonId
}

async function showLearning(panel: Locator) {
  const back = panel
    .getByRole('region', { name: aboutName })
    .getByRole('button', { name: aboutBack })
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
  await expect(reader.getByRole('button', { name: aboutRetry })).toBeEnabled(timeout)
  await expect(about.getByRole('button', { name: programAction })).toBeVisible(timeout)
  await expect(about.locator('[data-dsh-learn-skeleton="about"]')).toHaveCount(0, timeout)
  await expect(about.locator('[data-dsh-learn-about-details]')).toHaveCount(0, timeout)
}

async function verifyAboutReady(panel: Locator) {
  const about = await verifyAboutSummary(panel)
  const details = about.locator('[data-dsh-learn-about-details]')
  await expect(details.getByRole('heading', { name: courseTopics })).toBeVisible(timeout)
  await expect(details.getByRole('heading')).toHaveCount(6, timeout)
  await expect(details.locator('ol > li')).toHaveCount(6, timeout)
  await expect(details.getByText('Python 3.12', { exact: true })).toBeVisible(timeout)
  await expect(about.getByRole('alert')).toHaveCount(0, timeout)
  await expect(about.locator('[data-dsh-learn-skeleton="about"]')).toHaveCount(0, timeout)
}

async function verifyProgramSummary(panel: Locator) {
  const program = panel.locator('.dsh-learn-program')
  await expect(
    program.getByRole('heading', { name: /^(?:Программа курса|Course program)$/u }),
  ).toBeVisible(timeout)
  await expect(program.getByText(pythonTitle, { exact: true })).toBeVisible(timeout)
  await expect(
    program.getByText(/^(?:Материал 0% · Баллы|Materials 0% · Points) 0 \/ 100$/u),
  ).toBeVisible(timeout)
  return program
}

async function verifyProgramPending(panel: Locator) {
  const program = await verifyProgramSummary(panel)
  await expect(program.locator('[data-dsh-learn-skeleton="program"]')).toBeVisible(timeout)
  await expect(program.getByRole('status')).toHaveText(
    /^(?:Загрузка программы…|Loading course program…)$/u,
    timeout,
  )
  await expect(program.getByRole('alert')).toHaveCount(0, timeout)
  await expect(program.locator('.dsh-learn-program-modules')).toHaveCount(0, timeout)
}

async function verifyProgramError(panel: Locator) {
  const program = await verifyProgramSummary(panel)
  const structure = program.locator('.dsh-learn-program-structure')
  const alert = structure.getByRole('alert')
  await expect(
    alert.getByRole('heading', {
      name: /^(?:Не удалось загрузить программу|Could not load the course program)$/u,
    }),
  ).toBeVisible(timeout)
  await expect(alert).toContainText(
    /Это не означает, что программа пуста\.|This does not mean the program is empty\./u,
    timeout,
  )
  await expect(
    structure.getByRole('button', { name: /^(?:Повторить загрузку|Retry loading)$/u }),
  ).toBeEnabled(timeout)
  await expect(program.getByRole('button', { name: learning })).toBeVisible(timeout)
  await expect(structure.locator('[data-dsh-learn-skeleton="program"]')).toHaveCount(0, timeout)
  await expect(structure.locator('.dsh-learn-program-modules')).toHaveCount(0, timeout)
  await expect(structure.locator('.dsh-learn-program-empty')).toHaveCount(0, timeout)
}

async function verifyProgramReady(panel: Locator) {
  const program = await verifyProgramSummary(panel)
  await expect(program.locator('.dsh-learn-program-module')).toHaveCount(6, timeout)
  await expect(program.locator('.dsh-learn-program-lesson')).toHaveCount(18, timeout)
  await expect(
    program.getByRole('button', { name: '2.1 Введение в асинхронность', exact: true }),
  ).toBeVisible(timeout)
  await expect(program.getByRole('alert')).toHaveCount(0, timeout)
  await expect(program.locator('[data-dsh-learn-skeleton="program"]')).toHaveCount(0, timeout)
}

/**
 * Record geometry relative to the pane so viewport position cannot create a layout delta.
 * @param panel - The pane showing the exact course's About page at 300 px.
 * @returns Shared and local geometry, clipping, and actual Retry modality and paint.
 */
async function retryFrame(panel: Locator) {
  return panel.evaluate((pane) => {
    const paneRect = pane.getBoundingClientRect()
    const region = (node: Element) => {
      const { x, y, width, height } = node.getBoundingClientRect()
      return {
        x: x - paneRect.x,
        y: y - paneRect.y,
        width,
        height,
        scrollTop: node.scrollTop,
        overflowX: Math.max(0, node.scrollWidth - node.clientWidth),
        overflowY: Math.max(0, node.scrollHeight - node.clientHeight),
      }
    }
    const measure = (selector: string) => {
      const node = pane.querySelector(selector)
      return node ? region(node) : null
    }
    const button = pane.querySelector<HTMLButtonElement>('.dsh-learn-about-read button')
    const style = button ? getComputedStyle(button) : null
    return {
      stable: {
        pane: region(pane),
        header: measure('.dsh-learn-about-header'),
        navigation: measure('.dsh-learn-about-nav'),
        summary: measure('[data-dsh-learn-about-summary]'),
      },
      local: {
        reader: measure('.dsh-learn-about-read'),
        alert: measure('.dsh-learn-about-read [role="alert"]'),
        indicator: measure('[data-dsh-learn-skeleton="about"]'),
        retry: button ? region(button) : null,
      },
      interaction: button
        ? {
            hover: button.matches(':hover'),
            active: button.matches(':active'),
            focused: button === pane.ownerDocument.activeElement,
            focusVisible: button.matches(':focus-visible'),
            disabled: button.disabled || button.getAttribute('aria-disabled') === 'true',
          }
        : null,
      paint: style
        ? {
            background: style.backgroundColor,
            border: style.borderColor,
            color: style.color,
            outlineColor: style.outlineColor,
            outlineStyle: style.outlineStyle,
            outlineWidth: style.outlineWidth,
            boxShadow: style.boxShadow,
            opacity: style.opacity,
          }
        : null,
    }
  })
}

type RetryFrame = Awaited<ReturnType<typeof retryFrame>>

type RetryStill = 'hover' | 'pressed' | 'focus' | 'pending'

async function saveRetryStill(ctx: DesignContext, phase: RetryStill) {
  const file = `about-retry-300-${phase}.png`
  const png = await ctx.panel.screenshot({
    path: ctx.info.outputPath(file),
    scale: 'css',
    animations: 'disabled',
  })
  const frame = await retryFrame(ctx.panel)
  return { file, width: png.readUInt32BE(16), height: png.readUInt32BE(20), frame }
}

/**
 * Keep measured facts even when a modality or its expected geometry is not established.
 * @param ctx - The owned capture context and its private evidence directory.
 * @param neutral - The measurement after the neutral board frame was saved.
 * @returns A scoped receipt writer for this one Retry sequence.
 */
function beginRetryEvidence(ctx: DesignContext, neutral: RetryFrame) {
  const result: Record<string, unknown> = { neutral }
  return {
    async record(phase: RetryStill, action: () => Promise<void>) {
      try {
        await action()
      } catch {
        result[phase] = {
          observations: result[phase] ?? null,
          inconclusive: `Could not verify the native Retry ${phase} state or its scoped geometry`,
        }
      }
    },
    set(phase: string, value: unknown) {
      result[phase] = value
    },
    save() {
      writeFileSync(ctx.info.outputPath('about-retry-300.json'), JSON.stringify(result, null, 2), {
        mode: 0o600,
        flag: 'wx',
      })
    },
  }
}

type RetryEvidence = ReturnType<typeof beginRetryEvidence>

/**
 * Observe a single addressed retry and release the unchanged response even if its still failed.
 * @param ctx - The capture-only page that has already shown the typed refusal.
 * @param retry - The actual regional Retry button.
 * @param keyboard - Whether the immediately preceding Tab action reached the button.
 * @param neutral - The original About geometry for the stable regions.
 * @param evidence - Measured stills, observations and any inconclusive steps.
 */
async function retryAbout(
  ctx: DesignContext,
  retry: Locator,
  keyboard: boolean,
  neutral: RetryFrame,
  evidence: RetryEvidence,
) {
  const read = await armRussianDesignRead(ctx.page, 'getCourse', exactPythonAddress, 'hold')
  try {
    if (keyboard) await retry.press('Enter', timeout)
    else await retry.click(timeout)
    await expect.poll(read.seen, timeout).toBe(true)
    evidence.set('retry', {
      exactAddressAcknowledged: true,
      activatedBy: keyboard ? 'Enter' : 'click',
    })
    await evidence.record('pending', async () => {
      await verifyAboutPending(ctx.panel)
      const still = await saveRetryStill(ctx, 'pending')
      const retryState = still.frame.interaction
      const outcome = retryState?.disabled
        ? 'disabled'
        : retryState
          ? 'still-enabled'
          : 'replaced-by-pending'
      // The alert is replaced locally; only the position and size of the shared regions are stable.
      const { header, navigation, summary } = still.frame.stable
      const sharedUnchanged =
        JSON.stringify([header, navigation, summary]) ===
        JSON.stringify([neutral.stable.header, neutral.stable.navigation, neutral.stable.summary])
      evidence.set('pending', { ...still, outcome, sharedUnchanged })
      expect(sharedUnchanged).toBe(true)
      expect(outcome).not.toBe('still-enabled')
    })
  } catch {
    evidence.set('retry', {
      inconclusive: 'Could not establish the exact acknowledged native Retry',
    })
    return
  } finally {
    await read.close()
  }
  try {
    await verifyAboutReady(ctx.panel)
    evidence.set('recovery', { sameCourseDescriptionReady: true })
  } catch {
    evidence.set('recovery', {
      inconclusive: 'The exact native Retry did not establish the ready description',
    })
  }
}

/**
 * Observe ordinary hover and keyboard focus separately, keeping Retry evidence outside the board.
 * @param ctx - The capture context immediately after the neutral 300 px refusal still.
 */
async function captureAboutRetry(ctx: DesignContext) {
  const { page, panel } = ctx
  const about = panel.getByRole('region', { name: aboutName })
  const retry = about.getByRole('button', { name: aboutRetry })
  const neutral = await retryFrame(panel)
  const evidence = beginRetryEvidence(ctx, neutral)
  try {
    if (Math.round(neutral.stable.pane.width) !== 300 || neutral.stable.pane.overflowY > 1) {
      evidence.set('inconclusive', 'The neutral 300 px pane was not full height')
      return
    }
    await evidence.record('hover', async () => {
      await retry.hover(timeout)
      const still = await saveRetryStill(ctx, 'hover')
      const paintChanged = JSON.stringify(still.frame.paint) !== JSON.stringify(neutral.paint)
      evidence.set('hover', { ...still, paintChanged })
      expect(still.frame.interaction).toMatchObject({ hover: true, focusVisible: false })
      expect(still.frame.stable).toEqual(neutral.stable)
      expect(still.frame.local).toEqual(neutral.local)
      expect(paintChanged).toBe(true)
    })
    await evidence.record('pressed', async () => {
      await retry.hover(timeout)
      const hovered = await retryFrame(panel)
      await page.mouse.down()
      try {
        const still = await saveRetryStill(ctx, 'pressed')
        const paintChangedFromHover =
          JSON.stringify(still.frame.paint) !== JSON.stringify(hovered.paint)
        evidence.set('pressed', { ...still, paintChangedFromHover })
        expect(still.frame.interaction).toMatchObject({ active: true, focusVisible: false })
        expect(still.frame.stable).toEqual(neutral.stable)
        expect(still.frame.local).toEqual(neutral.local)
      } finally {
        // Release outside the control; only the deliberate exact Retry below should activate it.
        await page.mouse.move(0, 0)
        await page.mouse.up()
      }
    })
    await page.mouse.move(0, 0)
    await evidence.record('focus', async () => {
      await about.getByRole('button', { name: aboutBack }).focus(timeout)
      await tabTo(about, retry)
      const still = await saveRetryStill(ctx, 'focus')
      const { paint } = still.frame
      const newShadow = paint?.boxShadow !== neutral.paint?.boxShadow
      const visibleOutline =
        paint !== null && paint.outlineStyle !== 'none' && parseFloat(paint.outlineWidth) > 0
      evidence.set('focus', { ...still, newShadow, visibleOutline })
      expect(still.frame.interaction).toMatchObject({
        hover: false,
        focused: true,
        focusVisible: true,
      })
      expect(still.frame.stable).toEqual(neutral.stable)
      expect(still.frame.local).toEqual(neutral.local)
      expect(visibleOutline || newShadow).toBe(true)
    })
    const keyboard = await retry.evaluate((button) => button.matches(':focus-visible'))
    await retryAbout(ctx, retry, keyboard, neutral, evidence)
  } finally {
    evidence.save()
  }
}

async function captureCells(ctx: DesignContext, family: Family, cells: readonly DesignCell[]) {
  const ordered = family.mode === 'refuse' ? cells.toSorted((a, b) => b.width - a.width) : cells
  let aboutNarrowErrorAttempted = false
  for (const cell of ordered) {
    try {
      await ctx.capture(cell, {
        state: family.state,
        source: family.mode === 'native' ? 'native' : 'synthetic',
        qualifier: family.qualifier,
      })
      // The driver can record a blocked resize and return normally without a still.
      if (family.state === 'about-description-error' && cell.width === 300)
        aboutNarrowErrorAttempted = true
    } catch {
      ctx.block(cell, `Could not capture verified ${family.state} at ${String(cell.width)} px`)
    }
  }
  return aboutNarrowErrorAttempted
}

async function openNativeState(ctx: DesignContext, open: Locator, operation: Family['operation']) {
  if (operation === 'getCourse') {
    await open.click(timeout)
    return
  }
  await ctx.observeOrdinaryProgram(open, async () => {
    await open.click(timeout)
    await expect(ctx.panel.locator('.dsh-learn-program-lesson').first()).toBeVisible(timeout)
  })
}

/**
 * Measure the actual native scrollbar in the existing overflowing Program pane; a launch option
 * alone is not evidence that the browser allocated layout width for the scrollbar.
 * @param ctx - The visible native Program after all requested state frames.
 */
async function observeProgramScrollbar(ctx: DesignContext) {
  const { page, panel, info } = ctx
  await page.setViewportSize({ width: 2300, height: 640 })
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  expect(await resizePane(panel, splitter, 640)).toBe(640)
  await page.mouse.move(0, 0)
  await panel.evaluate((node) => {
    node.scrollTop = 0
  })
  const extent = await panel.evaluate((node) => ({
    viewport: node.clientHeight,
    content: node.scrollHeight,
  }))
  const before = await transitionFrame(panel, info, 'design-native-scrollbar-before', true)
  await panel.evaluate((node) => {
    node.scrollTop = 100
  })
  const after = await transitionFrame(panel, info, 'design-native-scrollbar-scrolled', true)
  const horizontal = (frame: typeof before) =>
    [frame.header, frame.rail, frame.content].map((region) => region && [region.x, region.width])
  const geometryObserved = horizontal(before).every((region) => region !== null)
  const fixedHorizontalEdges =
    JSON.stringify(horizontal(before)) === JSON.stringify(horizontal(after))
  const classicObserved =
    extent.content > extent.viewport &&
    before.nativeScrollbarGutter > 0 &&
    before.paneGutter > 0 &&
    after.scroll > 0
  writeFileSync(
    info.outputPath('design-native-scrollbar.json'),
    JSON.stringify(
      {
        extent,
        before,
        after,
        classicObserved,
        geometryObserved,
        fixedHorizontalEdges,
      },
      null,
      2,
    ),
    { mode: 0o600, flag: 'wx' },
  )
  if (classicObserved) {
    expect(geometryObserved).toBe(true)
    expect(fixedHorizontalEdges).toBe(true)
  }
  await panel.evaluate((node) => {
    node.scrollTop = 0
  })
}

/**
 * Check whether this exact native fixture offers the read-only recovery entry. Never invent a
 * source or inject a refusal just to make the reread action appear.
 * @param ctx - The unchanged native Python Program.
 */
async function observeSameStepTrigger(ctx: DesignContext) {
  const { panel, info } = ctx
  const firstLesson = panel.getByRole('button', {
    name: '2.1 Введение в асинхронность',
    exact: true,
  })
  await firstLesson.click(timeout)
  await expect(
    panel.locator('.dsh-learn-step-blocks').getByRole('heading', {
      name: 'Зачем нужна асинхронность',
      exact: true,
    }),
  ).toBeVisible(timeout)
  const sourceRows = await panel.locator('.dsh-learn-step-sources > li:visible').count()
  const recoveryButtons = await panel
    .getByRole('button', { name: /^(Перечитать этот шаг|Reread this step)$/u })
    .count()
  writeFileSync(
    info.outputPath('design-native-same-step-trigger.json'),
    JSON.stringify(
      {
        confirmedLesson: '2.1',
        confirmedMaterialVisible: true,
        sourceRows,
        recoveryButtons,
        rereadProven: false,
        reason:
          sourceRows === 0
            ? 'The native fixture has no source entry.'
            : 'No genuine recovery-triggering source refusal was observed.',
      },
      null,
      2,
    ),
    { mode: 0o600, flag: 'wx' },
  )
}

/**
 * @param ctx - The visible page after the requested neutral frames.
 * @param family - Its exact captured state.
 * @param aboutNarrowErrorAttempted - Whether the About 300 error capture returned without throwing;
 *   the Retry path checks its own width and full height independently of the still receipt.
 */
async function observeRequestedFollowup(
  ctx: DesignContext,
  family: Family,
  aboutNarrowErrorAttempted: boolean,
) {
  if (aboutNarrowErrorAttempted && ctx.fullHeight) await captureAboutRetry(ctx)
  if (family.state !== 'syllabus-ready') return
  if (process.env.DSH_LEARN_DESIGN_NATIVE_SCROLLBARS !== '1') return
  await observeProgramScrollbar(ctx)
  await observeSameStepTrigger(ctx)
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
  let aboutNarrowErrorAttempted = false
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
      await expect(about.getByRole('heading', { name: courseTopics })).toBeVisible(timeout)
      open = about.getByRole('button', { name: programAction })
    }
    stage = `Observe the exact native ${family.operation} address in ${family.mode} mode`
    if (family.mode === 'native') await openNativeState(ctx, open, family.operation)
    else {
      read = await armRussianDesignRead(page, family.operation, exactPythonAddress, family.mode)
      await open.click(timeout)
      await expect.poll(read.seen, timeout).toBe(true)
    }
    stage = `Verify ${family.state} with the genuine contextual summary`
    await family.verify(panel)
    aboutNarrowErrorAttempted = await captureCells(ctx, family, cells)
  } catch {
    for (const cell of cells) ctx.block(cell, `${stage}: could not establish the requested state`)
  } finally {
    read?.release()
    await read?.close()
  }
  await observeRequestedFollowup(ctx, family, aboutNarrowErrorAttempted)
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
