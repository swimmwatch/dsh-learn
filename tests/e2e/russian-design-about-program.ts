/// <reference lib="dom" />
import { writeFileSync } from 'node:fs'

import { expect, type Locator, test } from '@playwright/test'
import axe from 'axe-core'

import { redactStandEvidence } from '../../scripts/stand/browser-safety.ts'
import {
  checkAxe,
  checkContrast,
  cssDurationMs,
  resizePane,
  tabTo,
  transitionFrame,
} from './library-appearance.ts'
import type { DesignCell, DesignContext } from './russian-design-batch.ts'
import { armRussianDesignRead, responseField } from './russian-reading-route.ts'

const pythonId = 'f5b0d12e-bc67-4a81-b800-000000100000'
const pythonTitle = 'Python: от основ к практике'
const pythonShortDescription =
  'Практический курс Python: от небольших программ к асинхронным операциям.'
const learning = /^(?:Моё обучение|My Learning)$/u
const aboutName = /^(?:О курсе|About the Course)$/u
const aboutBack = /^(?:К курсам|Back to Courses)$/u
const readRetry = /^(?:Повторить загрузку|Retry loading)$/u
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
  await expect(reader.getByRole('button', { name: readRetry })).toBeEnabled(timeout)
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
  await expect(alert.locator('p')).toHaveCSS('font-size', '16px', timeout)
  await expect(structure.getByRole('button', { name: readRetry })).toBeEnabled(timeout)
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
    program.getByRole('button', { name: /^2\.1 Введение в асинхронность(?: |$)/u }),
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
  const retry = about.getByRole('button', { name: readRetry })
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

/**
 * Activate Retry once after closing the refusal route and keep its geometry separate from the pairs.
 * @param ctx - The exact Program still open on its initial refusal.
 * @param width - The representative narrow error board just attempted.
 */
async function captureProgramRetry(ctx: DesignContext, width: 300 | 480) {
  const { page, panel, info } = ctx
  const label = `program-retry-${String(width)}`
  const assert = expect.configure({ soft: true })
  const frame = async (phase: string) => {
    const { width, header, rail, content, scroll } = await transitionFrame(
      panel,
      info,
      `${label}-${phase}`,
      false,
    )
    return { width, header, rail, content, scroll }
  }
  const refusal = await frame('refusal')
  const evidence: Record<string, unknown> = { refusal, exactAddressAcknowledged: false }
  try {
    assert(Math.round(refusal.width), 'Program refusal pane width').toBe(width)
    if (Math.round(refusal.width) !== width) return
    assert([refusal.header, refusal.rail, refusal.content]).not.toContain(null)
    const retry = panel
      .locator('.dsh-learn-program-structure')
      .getByRole('button', { name: readRetry })
    const read = await armRussianDesignRead(page, 'getProgram', exactPythonAddress, 'hold')
    try {
      await retry.click(timeout)
      await expect.poll(read.seen, timeout).toBe(true)
      evidence.exactAddressAcknowledged = true
      await verifyProgramPending(panel)
      if (await retry.isVisible()) await expect(retry).toBeDisabled(timeout)
      evidence.pending = await frame('pending')
      assert(evidence.pending, 'Program geometry during Retry').toEqual(refusal)
    } catch {
      assert(
        evidence.pending,
        'Observed the exact Program Retry and held pending state',
      ).toBeDefined()
    } finally {
      await read.close()
    }
    if (evidence.exactAddressAcknowledged !== true) return
    try {
      await verifyProgramReady(panel)
      evidence.ready = await frame('ready')
      assert(evidence.ready, 'Program geometry after Retry').toEqual(refusal)
    } catch {
      assert(
        evidence.ready,
        'Observed the original Program ready after releasing Retry',
      ).toBeDefined()
    }
  } finally {
    writeFileSync(info.outputPath(`${label}.json`), JSON.stringify(evidence, null, 2), {
      mode: 0o600,
      flag: 'wx',
    })
  }
}

/**
 * Measure the actual decorative box in the just-captured wide pane, before resizing for another cell.
 * @param ctx - The same scoped capture and unmodified pane.
 * @param cell - The exact wide board just captured.
 * @param family - The still-held or refused read.
 * @param railFailures - Geometry failures reported separately from the captured or blocked frame.
 */
async function observePaneRailTint(
  ctx: DesignContext,
  cell: DesignCell,
  family: Family,
  railFailures: string[],
) {
  if (!ctx.fullHeight || cell.width !== 1440 || family.mode === 'native') return
  const { panel, info } = ctx
  const about = family.operation === 'getCourse'
  const railSelector = about ? '.dsh-learn-about-rail' : '.dsh-learn-program-summary'
  const toneSelector = about ? '.dsh-learn-about-rail-tone' : '.dsh-learn-program-rail-tone'
  const tone = panel.locator(toneSelector)
  try {
    const pane = await panel.boundingBox(timeout)
    const rail = await panel.locator(railSelector).boundingBox(timeout)
    const surface = await tone.boundingBox(timeout)
    if (!pane || !rail || !surface) throw new Error('Missing wide rail backdrop geometry')
    const background = await tone.evaluate((node) => getComputedStyle(node).backgroundColor)
    await info.attach(`${cell.id}-rail-tint`, {
      body: JSON.stringify({ pane, rail, surface, background }),
      contentType: 'application/json',
    })
    expect(Math.round(pane.width)).toBe(cell.width)
    expect(surface).toMatchObject({ x: rail.x, y: rail.y, width: rail.width })
    expect(Math.abs(surface.y + surface.height - (pane.y + pane.height))).toBeLessThanOrEqual(1)
    expect(background).not.toBe('rgba(0, 0, 0, 0)')
  } catch (error) {
    railFailures.push(`${cell.id}: wide ${family.state} backdrop: ${String(error)}`)
  }
}

/**
 * @param ctx - The phase capturing its neutral board states.
 * @param family - The one read state held through every requested width.
 * @param cells - Selected exact boards for this family.
 * @param railFailures - Separate rail observations, never blocked board rows.
 * @returns The last attempted narrow refusal width for the single follow-up, if requested.
 */
async function captureCells(
  ctx: DesignContext,
  family: Family,
  cells: readonly DesignCell[],
  railFailures: string[],
) {
  const ordered = family.mode === 'refuse' ? cells.toSorted((a, b) => b.width - a.width) : cells
  let retryWidth: 300 | 480 | undefined
  for (const cell of ordered) {
    try {
      await ctx.capture(cell, {
        state: family.state,
        source: family.mode === 'native' ? 'native' : 'synthetic',
        qualifier: family.qualifier,
      })
      // The driver can record a blocked resize and return normally without a still.
      if (family.mode === 'refuse' && cell.width === 300) retryWidth = 300
      if (family.state === 'syllabus-load-error' && cell.width === 480) retryWidth = 480
    } catch {
      ctx.block(cell, `Could not capture verified ${family.state} at ${String(cell.width)} px`)
      continue
    }
    await observePaneRailTint(ctx, cell, family, railFailures)
  }
  return retryWidth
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
 * @param button - One of the course view's labelled return controls.
 * @returns The return button's actual input state and paint.
 */
function returnState(button: Locator) {
  return button.evaluate((node) => {
    const css = getComputedStyle(node)
    return {
      hover: node.matches(':hover'),
      pressed: node.matches(':active'),
      focused: node === node.ownerDocument.activeElement,
      keyboard: node.matches(':focus-visible'),
      outline: css.outlineStyle !== 'none' && parseFloat(css.outlineWidth) > 0,
      fill: css.backgroundColor,
    }
  })
}

async function returnFrame(
  ctx: DesignContext,
  button: Locator,
  neighbors: Locator[],
  label: string,
) {
  const { width, header, rail, content, scroll } = await transitionFrame(
    ctx.panel,
    ctx.info,
    label,
    false,
  )
  const boxes = await Promise.all([button, ...neighbors].map((node) => node.boundingBox(timeout)))
  const state = await returnState(button)
  await ctx.info.attach(`${label}-control`, {
    body: JSON.stringify({ state, boxes }),
    contentType: 'application/json',
  })
  await ctx.panel.screenshot({ path: ctx.info.outputPath(`${label}.png`), scale: 'css' })
  return { state, geometry: { width, header, rail, content, scroll, boxes } }
}

/**
 * Measure the actual states against a neutral frame; active may legitimately reuse hover paint.
 * @param ctx - The owned wide pane and private browser evidence directory.
 * @param button - The return button directly before the active control or heading.
 * @param neighbors - Actual regions around the return control, in receipt order.
 * @param label - Stable evidence label for this return route.
 */
async function observeReturn(
  ctx: DesignContext,
  button: Locator,
  neighbors: Locator[],
  label: string,
) {
  const { page } = ctx
  await page.mouse.move(0, 0)
  await button.scrollIntoViewIfNeeded(timeout)
  const sample = (state: string) => returnFrame(ctx, button, neighbors, `${label}-${state}`)
  const neutral = await sample('neutral')
  // From the action or heading directly after Return, go backwards in the real tab order.
  await page.keyboard.press('Shift+Tab')
  await expect(button).toBeFocused(timeout)
  const focus = await sample('focus')
  // The pointer sequence must not inherit focus from the previous keyboard sequence.
  await button.evaluate((node) => {
    node.blur()
  })
  await button.hover(timeout)
  const hover = await sample('hover')
  await page.mouse.down()
  try {
    const pressed = await sample('pressed')
    expect(neutral.geometry.boxes).not.toContain(null)
    for (const observed of [focus, hover, pressed])
      expect(observed.geometry).toEqual(neutral.geometry)
    expect(neutral.state).toMatchObject({ focused: false, hover: false, pressed: false })
    expect(focus.state).toMatchObject({
      keyboard: true,
      outline: true,
      hover: false,
      pressed: false,
    })
    expect(hover.state).toMatchObject({
      hover: true,
      pressed: false,
      keyboard: false,
      outline: false,
    })
    expect(pressed.state).toMatchObject({
      hover: true,
      pressed: true,
      keyboard: false,
      outline: false,
    })
    expect(hover.state.fill).not.toBe(neutral.state.fill)
    expect(pressed.state.fill).not.toBe(neutral.state.fill)
  } catch (error) {
    // An unsuccessful observation must release outside Return, not navigate on mouseup.
    await page.mouse.move(0, 0)
    await page.mouse.up()
    throw error
  }
  await page.mouse.up()
}

/**
 * @param ctx - The live comparison on the same wide pane.
 * @param label - The exact stable transition stage observed.
 * @returns The pane-relative common edges and the actual course rail's horizontal bounds.
 */
async function railFrame(ctx: DesignContext, label: string) {
  const { panel, info } = ctx
  const frame = await transitionFrame(panel, info, label, false)
  const rail = panel.locator('.dsh-learn-about-rail:visible, .dsh-learn-program-summary:visible')
  const box = await rail.boundingBox()
  const pane = await panel.boundingBox()
  if (!box || !pane || !frame.header || !frame.content) throw new Error('Missing course rail frame')
  const edges = { railStart: box.x - pane.x, railWidth: box.width, mainStart: frame.content.x }
  await info.attach(`${label}-edges`, {
    body: JSON.stringify(edges),
    contentType: 'application/json',
  })
  return { edges, header: frame.header, content: frame.content, scroll: frame.scroll }
}

async function sizeWideRailPane(ctx: DesignContext) {
  await ctx.page.setViewportSize({ width: 2300, height: 900 })
  const splitter = ctx.page.locator('div[data-side="rightbar"]:visible')
  expect(Math.round(await resizePane(ctx.panel, splitter, 1440))).toBe(1440)
  await ctx.page.mouse.move(0, 0)
}

/**
 * Give the wide rail less height than its navigation needs without reopening or changing the course.
 * @param ctx - The settled wide About route at the ordinary comparison viewport.
 * @param about - The same About region observed through the short-height variant.
 */
async function observeShortRailTint(ctx: DesignContext, about: Locator) {
  const { page, panel, info } = ctx
  const viewport = page.viewportSize()
  if (!viewport) throw new Error('Missing About viewport')
  try {
    await page.setViewportSize({ ...viewport, height: 280 })
    const pane = await panel.boundingBox()
    const rail = await about.locator('.dsh-learn-about-rail').boundingBox()
    const nav = await about.locator('nav').boundingBox()
    const tone = about.locator('.dsh-learn-about-rail-tone')
    const surface = await tone.boundingBox()
    if (!pane || !rail || !nav || !surface) throw new Error('Missing short About rail geometry')
    const background = await tone.evaluate((node) => getComputedStyle(node).backgroundColor)
    await info.attach('about-rail-short-tint', {
      body: JSON.stringify({ pane, rail, nav, surface, background }),
      contentType: 'application/json',
    })
    expect(Math.round(pane.width)).toBe(1440)
    expect(nav.y + nav.height).toBeGreaterThan(rail.y + rail.height)
    expect(surface).toMatchObject({ x: rail.x, y: rail.y, width: rail.width })
    expect(surface.y + surface.height).toBeGreaterThan(nav.y + nav.height)
    expect(background).not.toBe('rgba(0, 0, 0, 0)')
  } finally {
    await page.setViewportSize(viewport)
  }
}

/**
 * Record the visible reading place separately from the space the reordered regions take up.
 * @param ctx - The unchanged About route on the native splitter.
 * @param label - The resize point being observed.
 * @returns Actual pane geometry, focus and reading location.
 */
async function aboutReadPosition(ctx: DesignContext, label: string) {
  const { page, panel, info } = ctx
  const about = panel.getByRole('region', { name: aboutName })
  const anchor = about.getByRole('heading', {
    name: /^(?:Чему вы научитесь|What You Will Learn)$/u,
  })
  const action = about.getByRole('button', { name: programAction })
  const frame = await transitionFrame(panel, info, label, false)
  const pane = await panel.boundingBox()
  const box = await anchor.boundingBox()
  if (!pane || !box || !frame.header || !frame.rail || !frame.content)
    throw new Error('Missing About resize geometry')
  const relativeTop = box.y - pane.y
  const position = {
    viewport: page.viewportSize(),
    frame: { ...frame, header: frame.header, rail: frame.rail },
    anchor: { y: relativeTop, contentY: relativeTop + frame.scroll, height: box.height },
    anchorVisible: relativeTop >= 0 && relativeTop + box.height <= pane.height,
    focused: await action.evaluate((node) => node.ownerDocument.activeElement === node),
    sameCourse: await about.getByRole('heading', { name: pythonTitle, exact: true }).isVisible(),
    descriptionSelected: await about
      .locator('.dsh-learn-about-nav [aria-current="page"]')
      .textContent(timeout),
    railIcon: await about.locator('.dsh-learn-about-identity .dsh-learn-course-icon').isVisible(),
  }
  await info.attach(`${label}-reading-position`, {
    body: JSON.stringify(position),
    contentType: 'application/json',
  })
  return position
}

/**
 * Composite the two owned inks on the actual wide selection, not on its ancestor backgrounds alone.
 * @param about - The already visible wide About region.
 * @returns Paint inputs, composited samples and contrast against the selected surface.
 */
function wideSelectionContrast(about: Locator) {
  return about.evaluate((page) => {
    function verifyRailBackdrop(tone: Element, selected: Element) {
      const rail = tone.getBoundingClientRect()
      const label = selected.getBoundingClientRect()
      const containedInline = label.left >= rail.left && label.right <= rail.right
      const containedBlock = label.top >= rail.top && label.bottom <= rail.bottom
      if (
        !tone.checkVisibility() ||
        !selected.checkVisibility() ||
        !containedInline ||
        !containedBlock
      )
        throw new Error('The rendered selection is not backed by the rail')
      const aboutStyle = getComputedStyle(page)
      const toneStyle = getComputedStyle(tone)
      if (aboutStyle.isolation !== 'isolate' || !(Number(toneStyle.zIndex) < 0))
        throw new Error('The rail is not in the isolated backdrop stack')
    }
    const nav = page.querySelector(':scope > .dsh-learn-about-nav')
    const tone = page.querySelector(':scope > .dsh-learn-about-rail-tone')
    const selected = nav?.querySelector(':scope > [aria-current="page"]')
    if (!nav || !tone || !selected) throw new Error('Missing the wide About selection stack')
    verifyRailBackdrop(tone, selected)
    const selectedStyle = getComputedStyle(selected)
    const underline = selectedStyle.textDecorationLine.split(' ').includes('underline')
    if (!underline || !(parseFloat(selectedStyle.textDecorationThickness) > 0))
      throw new Error('Missing the rendered selection underline')

    const flatBackground = (node: Element) => {
      const style = getComputedStyle(node)
      if (
        style.backgroundImage !== 'none' ||
        style.opacity !== '1' ||
        style.mixBlendMode !== 'normal'
      )
        throw new Error('Cannot composite non-flat About paint from styles')
      return style.backgroundColor
    }
    const material: string[] = []
    for (let layer: Element | null = page; layer; layer = layer.parentElement)
      material.unshift(flatBackground(layer))
    // The isolated negative-z sibling paints between About's material and its positioned nav.
    const surrounding = [...material, flatBackground(tone), flatBackground(nav)]
    const selection = [...surrounding, flatBackground(selected)]
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 1
    const painter = canvas.getContext('2d')
    if (!painter) throw new Error('Cannot composite About selection colors')
    const paint = (layers: readonly string[]) => {
      painter.clearRect(0, 0, 1, 1)
      for (const layer of layers) {
        painter.fillStyle = layer
        painter.fillRect(0, 0, 1, 1)
      }
      const [red = 0, green = 0, blue = 0, alpha] = painter.getImageData(0, 0, 1, 1).data
      if (alpha !== 255) throw new Error('About paint did not resolve to an opaque color')
      const linear = (value: number) => {
        const channel = value / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      }
      const luminance = 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue)
      return { rgb: [red, green, blue], luminance }
    }
    const background = paint(selection)
    const ratios = [
      { role: 'selected label', ink: selectedStyle.color, minimum: 4.5 },
      { role: 'selection underline', ink: selectedStyle.textDecorationColor, minimum: 3 },
    ].map(({ role, ink, minimum }) => {
      const foreground = paint([...selection, ink])
      const light = Math.max(foreground.luminance, background.luminance)
      const dark = Math.min(foreground.luminance, background.luminance)
      return { role, ink, foreground, ratio: (light + 0.05) / (dark + 0.05), minimum }
    })
    return { selection, background, surrounding: paint(surrounding), ratios }
  })
}

/**
 * Check only the already opened route; restore base Light before further neutral captures.
 * @param ctx - The same scoped capture page after the route's Light board stills.
 * @param view - The owned ready view being observed.
 */
async function observeBaseAppearance(ctx: DesignContext, view: 'about' | 'program') {
  const { page, panel, info } = ctx
  const dark = page.locator('body[data-ds-dark-theme]')
  const assert = expect.configure({ soft: true })
  if (!(await page.evaluate(() => typeof window.axe !== 'undefined')))
    await page.addScriptTag({ content: axe.source })
  await expect(page.locator('body[data-dsh-claude-style]')).toHaveCount(0, timeout)
  let lightBackdrop: string | undefined
  try {
    for (const scheme of ['light', 'dark'] as const) {
      const label = `${view}-base-${scheme}-appearance`
      await test.step(label, async () => {
        await page.emulateMedia({ colorScheme: scheme })
        await expect(dark).toHaveCount(scheme === 'dark' ? 1 : 0, timeout)
        const backdrop = await panel.evaluate((node) => getComputedStyle(node).backgroundColor)
        if (scheme === 'light') lightBackdrop = backdrop
        else assert(backdrop, 'The pane paints a Dark backdrop').not.toBe(lightBackdrop)
        const contrast =
          view === 'about'
            ? await wideSelectionContrast(panel.getByRole('region', { name: aboutName }))
            : await checkContrast(panel, 'program', assert)
        writeFileSync(
          info.outputPath(`${label}.json`),
          JSON.stringify({ scheme, backdrop, contrast }, null, 2),
          { mode: 0o600, flag: 'wx' },
        )
        if ('ratios' in contrast)
          for (const { role, ratio, minimum } of contrast.ratios)
            assert(ratio, role).toBeGreaterThanOrEqual(minimum)
        // Request the existing sanitized contrast diagnostics, without the refusal exception.
        await checkAxe(panel, { assert, reading: view === 'about' })
      })
    }
  } finally {
    await page.emulateMedia({ colorScheme: 'light' })
    await expect(dark).toHaveCount(0, timeout)
  }
}

/**
 * Hold only the Learn arrival frames so a slow runner cannot miss an in-flight transition.
 * @param panel - The pane whose real route paints should be sampled.
 * @returns A scoped probe that must be released after the input sequence.
 */
async function holdRegionPaint(panel: Locator) {
  return panel.evaluateHandle((pane) => {
    const effects: Animation[] = []
    const hold = (event: Event) => {
      if (!(event instanceof AnimationEvent)) return
      const { target, animationName } = event
      if (animationName !== 'dsh-learn-region-arrival' || !(target instanceof HTMLElement)) return
      const effect = target
        .getAnimations()
        .find(
          (candidate) =>
            candidate instanceof CSSAnimation && candidate.animationName === animationName,
        )
      if (!effect) return
      // Sample a real painted frame and keep it in flight until the next trusted input.
      effect.pause()
      effect.currentTime = 0
      effects.push(effect)
    }
    pane.addEventListener('animationstart', hold)
    return {
      effects,
      release: () => {
        pane.removeEventListener('animationstart', hold)
        for (const effect of effects) if (effect.playState === 'paused') effect.play()
      },
    }
  })
}

/**
 * Use the original pointer Back, then a real Enter without finishing its arrival paint.
 * @param ctx - The installed wide Learn tab and its existing frame receipt.
 * @param opener - The library's addressed About opener before and after Back.
 * @param returnByPointer - The existing pointer return and control-state witness.
 * @returns Geometry of the restored library during and after its paint.
 */
async function observeArrivalReturn(
  ctx: DesignContext,
  opener: Locator,
  returnByPointer: () => Promise<void>,
) {
  const { panel, page, info } = ctx
  const held = await holdRegionPaint(panel)
  const states = () => held.evaluate(({ effects }) => effects.map((effect) => effect.playState))
  const region = panel.locator('[data-dsh-learn-list]')
  const about = panel.getByRole('region', { name: aboutName })
  const back = about.getByRole('button', { name: aboutBack })
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await returnByPointer()
    await expect(opener).toBeFocused(timeout)
    await expect(opener).toBeInViewport(timeout)
    expect(await opener.evaluate((node) => node.matches(':focus-visible'))).toBe(false)
    await expect.poll(states).toEqual(['paused'])
    const paint = await region.evaluate((node) => {
      const style = getComputedStyle(node)
      return {
        color: style.backgroundColor,
        duration: style.animationDuration,
        easing: style.animationTimingFunction,
        themeDuration: style.getPropertyValue('--ds-transition-duration'),
        themeEasing: style.getPropertyValue('--ds-ease-in-out'),
      }
    })
    await info.attach('about-return-arrival-paint', {
      body: JSON.stringify(paint),
      contentType: 'application/json',
    })
    const duration = cssDurationMs(paint.duration)
    expect(duration).toBeGreaterThan(0)
    expect(duration).toBe(cssDurationMs(paint.themeDuration))
    const normalizeCurve = (value: string) =>
      value.replaceAll(/\s+/gu, '').replaceAll(/(?<!\d)\.(?=\d)/gu, '0.')
    expect(normalizeCurve(paint.easing)).toBe(normalizeCurve(paint.themeEasing))
    expect(paint.color).not.toBe('rgba(0, 0, 0, 0)')
    const during = await transitionFrame(panel, info, 'about-rail-returning', true)
    // Neither the reply nor the delayed skeleton may retire the arrival before the preference.
    const read = await armRussianDesignRead(page, 'getCourse', exactPythonAddress, 'hold')
    try {
      await page.clock.pauseAt(Date.now() + 1000)
      await page.keyboard.press('Enter')
      await expect(back).toBeFocused(timeout)
      await expect.poll(read.seen, timeout).toBe(true)
      const scroll = () => panel.evaluate((node) => node.scrollTop)
      const arrivalTop = await scroll()

      await expect.poll(states).toEqual(['idle', 'paused'])
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect.poll(states).toEqual(['idle', 'idle'])
      await expect(back).toBeFocused(timeout)
      expect(await scroll()).toBe(arrivalTop)
      await page.emulateMedia({ reducedMotion: 'no-preference' })
      await expect(about.locator('.dsh-learn-about-body')).toHaveCSS(
        'animation-name',
        'none',
        timeout,
      )
      await expect(about.getByRole('heading', { name: pythonTitle, exact: true })).toBeVisible(
        timeout,
      )
      await expect(back).toBeFocused(timeout)
      expect(await scroll()).toBe(arrivalTop)
      expect(await states()).toEqual(['idle', 'idle'])
      // The held description may now qualify for settlement. Keep it reduced for the Back witness.
      await page.emulateMedia({ reducedMotion: 'reduce' })
    } finally {
      try {
        await read.close()
      } finally {
        await page.clock.resume()
      }
    }

    await verifyAboutReady(panel)
    await page.keyboard.press('Enter')
    await expect(opener).toBeFocused(timeout)
    expect(await opener.evaluate((node) => node.matches(':focus-visible'))).toBe(true)
    const settled = await transitionFrame(panel, info, 'about-rail-returned', false)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(region).toHaveCSS('animation-name', 'none', timeout)
    expect(await states()).toEqual(['idle', 'idle'])
    return { during, settled }
  } finally {
    await held.evaluate((probe) => {
      probe.release()
    })
    await held.dispose()
    await page.emulateMedia({ reducedMotion: null })
  }
}

/**
 * Preserve About's actual return and keyboard context while its rail reflows.
 * @param ctx - The confirmed About page reset to the original wide pane.
 * @param opener - The exact Python course button in the original library view.
 * @param origin - The measured library before the About transition.
 */
async function observeAboutBack(
  ctx: DesignContext,
  opener: Locator,
  origin: Awaited<ReturnType<typeof transitionFrame>>,
) {
  const { page, panel } = ctx
  const about = panel.getByRole('region', { name: aboutName })
  const action = about.getByRole('button', { name: programAction })
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  await observeShortRailTint(ctx, about)
  await action.focus(timeout)
  // Start below the top, then leave scroll and focus entirely to the native splitter and pane.
  await panel.evaluate((node) => {
    node.scrollTop = 128
  })
  const wide = await aboutReadPosition(ctx, 'about-rail-before-resize')
  let narrow: typeof wide
  let restored: typeof wide
  try {
    await resizePane(panel, splitter, 640)
    narrow = await aboutReadPosition(ctx, 'about-rail-narrow')
  } finally {
    await resizePane(panel, splitter, 1440)
    restored = await aboutReadPosition(ctx, 'about-rail-restored')
  }
  expect([wide.frame.width, narrow.frame.width, restored.frame.width].map(Math.round)).toEqual([
    1440, 640, 1440,
  ])
  for (const position of [wide, narrow, restored]) {
    expect(position).toMatchObject({
      viewport: wide.viewport,
      focused: true,
      sameCourse: true,
      anchorVisible: true,
      descriptionSelected: 'Описание',
    })
    expect(position.frame.scroll).toBeGreaterThan(0)
  }
  expect([wide.railIcon, narrow.railIcon, restored.railIcon]).toEqual([true, false, true])
  // The narrow nav and summary move into the prose stack; its readable anchor must not disappear.
  expect(wide.frame.rail.x).toBeLessThan(wide.frame.header.x)
  expect(narrow.frame.rail.x).toBe(narrow.frame.header.x)
  expect(narrow.frame.header.y).toBeLessThan(narrow.frame.rail.y)
  expect(narrow.anchor.contentY).toBeGreaterThan(wide.anchor.contentY)
  expect(Math.abs(restored.frame.scroll - wide.frame.scroll)).toBeLessThanOrEqual(1)
  expect(Math.abs(restored.anchor.y - wide.anchor.y)).toBeLessThanOrEqual(1)
  const returned = await observeArrivalReturn(ctx, opener, () =>
    observeReturn(
      ctx,
      about.getByRole('button', { name: aboutBack }),
      [
        about.locator('.dsh-learn-about-identity'),
        action,
        about.locator('[data-dsh-learn-about-summary]'),
      ],
      'about-return-input',
    ),
  )
  for (const frame of [returned.during, returned.settled]) {
    expect(frame).toMatchObject({
      width: origin.width,
      header: origin.header,
      content: origin.content,
      rail: origin.rail,
      scroll: origin.scroll,
    })
  }
}

async function settledLearningFrame(ctx: DesignContext, label: string) {
  const { panel, info } = ctx
  await expect(panel.locator('[data-dsh-learn-list="ready"]')).toBeVisible(timeout)
  const { width, header, rail, content, scroll } = await transitionFrame(panel, info, label, false)
  if (!header || !rail || !content) throw new Error('Missing settled My Learning geometry')
  return { width, header, rail, content, scroll }
}

/**
 * Use the existing held Program response; no second fault or fetch is needed to compare rails.
 * @param ctx - The same wide pane after the existing scoped observer released the native response.
 * @param about - The wide About frame before the read starts.
 * @param pending - The wide Program frame while the read was held.
 * @param learningOrigin - Settled My Learning before All Courses and About, if measured.
 */
async function observeProgramReturn(
  ctx: DesignContext,
  about: Awaited<ReturnType<typeof railFrame>>,
  pending: Awaited<ReturnType<typeof railFrame>>,
  learningOrigin: Awaited<ReturnType<typeof settledLearningFrame>> | undefined,
) {
  const program = await verifyProgramSummary(ctx.panel)
  await expect(program.locator('.dsh-learn-program-modules')).toBeVisible(timeout)
  const ready = await railFrame(ctx, 'program-rail-ready')
  expect(pending.edges).toEqual(about.edges)
  expect(ready).toEqual(pending)
  await program.getByRole('heading', { level: 2 }).focus(timeout)
  await observeReturn(
    ctx,
    program.getByRole('button', { name: learning }),
    [
      program.locator('.dsh-learn-program-book'),
      program.locator('.dsh-learn-program-course-title'),
      program.locator('.dsh-learn-program-summary .dsh-learn-program-metrics'),
    ],
    'program-return-input',
  )
  const heading = ctx.panel.getByRole('heading', { name: learning })
  const returned = await settledLearningFrame(ctx, 'program-rail-returned')
  await expect(heading).toBeFocused(timeout)
  expect(await heading.evaluate((node) => node.matches(':focus-visible'))).toBe(false)
  if (learningOrigin) expect(returned).toEqual(learningOrigin)
}

/**
 * Collect rail geometry only alongside the two explicitly requested wide captures. The Program
 * measurement brackets the capture's existing held read instead of replaying the state.
 * @param ctx - Scoped About and Program capture controls.
 * @param family - The state being captured.
 * @param cells - Selected boards for this family.
 * @param course - The existing opener for this exact course.
 * @param failures - Geometry failures reported once after all independent capture families.
 * @returns Observations at the existing route and read boundaries.
 */
function railJourney(
  ctx: DesignContext,
  family: Family,
  cells: readonly DesignCell[],
  course: Locator,
  failures: string[],
) {
  const wide = ctx.fullHeight && cells.some(({ width }) => width === 1440)
  const inspectBack = wide && family.state === 'about-ready'
  const inspectProgram = wide && family.state === 'syllabus-pending'
  let origin: Awaited<ReturnType<typeof transitionFrame>> | undefined
  let learningOrigin: Awaited<ReturnType<typeof settledLearningFrame>> | undefined
  let about: Awaited<ReturnType<typeof railFrame>> | undefined
  let pending: Awaited<ReturnType<typeof railFrame>> | undefined
  // These observations must not gate a neutral board or the owned read's release/unroute.
  const at = (stage: string, observe: () => Promise<void>) => async () => {
    try {
      await observe()
    } catch (error) {
      failures.push(`${family.state}: ${stage}: ${String(error)}`)
    }
  }
  return {
    beforeList: at('My Learning origin', async () => {
      if (!inspectProgram) return
      await sizeWideRailPane(ctx)
      learningOrigin = await settledLearningFrame(ctx, 'program-rail-learning-origin')
    }),
    beforeOpen: at('library origin', async () => {
      if (!inspectBack) return
      await sizeWideRailPane(ctx)
      await course.scrollIntoViewIfNeeded(timeout)
      origin = await transitionFrame(ctx.panel, ctx.info, 'about-rail-origin', false)
    }),
    inAbout: at('About before Program', async () => {
      if (inspectProgram) about = await railFrame(ctx, 'about-rail-before-program')
    }),
    afterCapture: at('held Program', async () => {
      if (!about) return
      await sizeWideRailPane(ctx)
      pending = await railFrame(ctx, 'program-rail-pending')
    }),
    aboutAppearance: at('wide About appearance', async () => {
      if (!inspectBack) return
      await sizeWideRailPane(ctx)
      await observeBaseAppearance(ctx, 'about')
    }),
    settled: at('settled rail, resize and Return', async () => {
      if (origin) {
        await sizeWideRailPane(ctx)
        await observeAboutBack(ctx, course, origin)
      }
      if (about && pending) await observeProgramReturn(ctx, about, pending, learningOrigin)
    }),
  }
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
  const firstLesson = panel.getByRole('button', { name: /^2\.1 Введение в асинхронность(?: |$)/u })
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
 * @param retryWidth - The narrow refusal board attempted; Retry independently checks its pane width.
 */
async function observeRequestedFollowup(
  ctx: DesignContext,
  family: Family,
  retryWidth: 300 | 480 | undefined,
) {
  if (retryWidth && ctx.fullHeight) {
    if (family.state === 'about-description-error') await captureAboutRetry(ctx)
    if (family.state === 'syllabus-load-error') await captureProgramRetry(ctx, retryWidth)
  }
  if (family.state !== 'syllabus-ready') return
  if (ctx.fullHeight) {
    const program = ctx.panel.locator('.dsh-learn-program')
    await program.getByRole('heading', { level: 2 }).focus(timeout)
    await tabTo(program, program.locator('.dsh-learn-program-lesson').first())
    await observeBaseAppearance(ctx, 'program')
  }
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
 * @param railFailures - Separate rail observations, never blocked board rows.
 */
async function captureFamily(
  ctx: DesignContext,
  family: Family,
  cells: readonly DesignCell[],
  railFailures: string[],
) {
  const { page, panel } = ctx
  let read: Awaited<ReturnType<typeof armRussianDesignRead>> | undefined
  let retryWidth: 300 | 480 | undefined
  let observed = false
  const course = panel.getByRole('button', { name: pythonTitle, exact: true })
  const geometry = railJourney(ctx, family, cells, course, railFailures)
  let stage = 'Open the first native All Courses page from My Learning'
  try {
    await showLearning(panel)
    await geometry.beforeList()
    await panel.getByRole('button', { name: /^(?:Все курсы|All Courses)$/u }).click(timeout)
    await geometry.beforeOpen()
    let open = course
    if (family.operation === 'getProgram') {
      stage = 'Open the genuine Python About page before navigating to the program'
      await course.click(timeout)
      const about = panel.getByRole('region', { name: aboutName })
      await expect(about.getByRole('heading', { name: courseTopics })).toBeVisible(timeout)
      open = about.getByRole('button', { name: programAction })
      await geometry.inAbout()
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
    retryWidth = await captureCells(ctx, family, cells, railFailures)
    observed = true
  } catch {
    for (const cell of cells) ctx.block(cell, `${stage}: could not establish the requested state`)
  } finally {
    try {
      if (observed) await geometry.afterCapture()
    } finally {
      read?.release()
      await read?.close()
    }
  }
  if (observed) {
    await geometry.aboutAppearance()
    await geometry.settled()
    await observeRequestedFollowup(ctx, family, retryWidth)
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
  const railFailures: string[] = []
  try {
    for (const { family, cells } of batches) {
      if (cells.length > 0) await captureFamily(ctx, family, cells, railFailures)
    }
    await showLearning(ctx.panel)
  } finally {
    if (railFailures.length > 0) {
      const failures = railFailures.map((failure) => redactStandEvidence(failure, []))
      // The list reporter does not persist inline attachments after this phase's final assertion.
      writeFileSync(
        ctx.info.outputPath('g2-rail-geometry-failures.json'),
        JSON.stringify(failures),
        { mode: 0o600, flag: 'wx' },
      )
      await ctx.info.attach('g2-rail-geometry-failures', {
        body: JSON.stringify(failures),
        contentType: 'application/json',
      })
    }
  }
  expect(railFailures, 'G2 rail geometry and return observations').toEqual([])
}
