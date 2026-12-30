/// <reference lib="dom" />
import { writeFileSync } from 'node:fs'

import { expect, type Locator, type Page, type TestInfo } from '@playwright/test'

import { tabTo } from './library-appearance.ts'
import { confirmFixtureCommand } from './library-fixture-change.ts'
import {
  armRussianDesignRead,
  exactRussianReadAddress,
  responseField,
  unaryAddress,
} from './russian-reading-route.ts'

const address = {
  courseId: 'f5b0d12e-bc67-4a81-b800-000000790001',
  stepId: 'f5b0d12e-bc67-4a81-b800-000000790004',
}
const initialText = 'The confirmed reading fixture edition.'
const nextText = 'The newly published reading fixture edition.'
const sourceTitle = 'Reread fixture source'

type Context = { page: Page; panel: Locator; info: TestInfo; privateValues: readonly string[] }
type Read = 'getProgram' | 'getStep' | 'getSource'

/**
 * Observe the browser's own exact request and correlated native reply, without returning the
 * envelope, request ID or URL to the evidence report.
 * @param page - The authenticated disposable fixture tab.
 * @param operation - An observed Learn read.
 * @param matches - Address check for this one read.
 * @param action - Genuine UI action or confirmed fixture publication that triggers the read.
 * @returns The native result at the matched wire boundary.
 */
async function observeRead(
  page: Page,
  operation: Read,
  matches: (input: unknown) => boolean,
  action: () => Promise<void>,
) {
  const [response] = await Promise.all([
    page.waitForResponse((response) => {
      const request = unaryAddress(response.request(), operation)
      return request !== undefined && matches(request.input)
    }),
    action(),
  ])
  expect(response.ok()).toBe(true)
  const envelope: unknown = await response.json()
  const request = unaryAddress(response.request(), operation)
  expect(responseField(envelope, 'type')).toBe('server-response')
  expect(responseField(envelope, 'rpcId') === request?.rpcId).toBe(true)
  return responseField(envelope, 'result')
}

function exactStep(input: unknown) {
  return exactRussianReadAddress(input, address)
}

function sourceOfStep(input: unknown) {
  const ref = responseField(input, 'ref')
  return (
    exactRussianReadAddress(input, { ...address, ref }) &&
    responseField(ref, 'materialId') === 'f5b0d12e-bc67-4a81-b800-000000790005' &&
    responseField(ref, 'materialVersion') === 1
  )
}

function edition(result: unknown) {
  expect(responseField(result, 'ok')).toBe(true)
  const step = responseField(result, 'value')
  expect(responseField(step, 'courseId')).toBe(address.courseId)
  expect(responseField(step, 'stepId')).toBe(address.stepId)
  const version = responseField(step, 'stepVersion')
  expect(typeof version === 'number' && Number.isSafeInteger(version)).toBe(true)
  return Number(version)
}

/**
 * Measure existing content and its action in the same pane coordinate system.
 * @param panel - The visible pane before replacement of the confirmed edition.
 * @returns The real shared and material bounds and the pane's scroll offsets.
 */
function editionPlacement(panel: Locator) {
  return panel.evaluate((node) => {
    const pane = node.getBoundingClientRect()
    function locate(selector: string) {
      const target = node.querySelector(selector)
      if (!target || !target.checkVisibility())
        throw new Error('Edition placement region is missing')
      const box = target.getBoundingClientRect()
      return { x: box.x - pane.x, y: box.y - pane.y, width: box.width, height: box.height }
    }
    return {
      scrollTop: node.scrollTop,
      scrollLeft: node.scrollLeft,
      header: locate('.dsh-learn-reading-bar'),
      summary: locate('.dsh-learn-lesson-summary'),
      material: locate('.dsh-learn-step-blocks'),
      next: locate('.dsh-learn-step-next button'),
    }
  })
}

/**
 * Establish that the actual source is available, retire its fixture-owned row, then observe the
 * genuine Host rejection from the still confirmed chip. No response or event is substituted.
 * @param ctx - Owned fresh source-reread context and private artifacts.
 * @returns The native recovery control, not a Playwright-invented trigger.
 */
async function openMissingSource(ctx: Context) {
  const { page, panel, info, privateValues } = ctx
  const chip = panel.getByRole('button', { name: new RegExp(`^${sourceTitle} · `, 'u') })
  // The button includes the edition in its label; the native dialog is titled by source only.
  const dialog = page.getByRole('dialog', { name: sourceTitle, exact: true })
  const activate = () => chip.click()
  const original = await observeRead(page, 'getSource', sourceOfStep, activate)
  expect(responseField(original, 'ok')).toBe(true)
  expect(responseField(responseField(original, 'value'), 'availability')).toBe('original-only')
  await dialog.getByRole('button', { name: /^(Close source|Закрыть источник)$/u }).click()
  await expect(dialog).toHaveCount(0)
  await confirmFixtureCommand('retire-reread-source', 'Reread source retired.', info, privateValues)
  await expect(panel.getByText(initialText, { exact: true })).toBeVisible()
  const missing = await observeRead(page, 'getSource', sourceOfStep, activate)
  expect(responseField(missing, 'ok')).toBe(false)
  const error = responseField(missing, 'error')
  expect(responseField(error, 'code')).toBe('dsh-learn/entity-not-found')
  expect(responseField(responseField(error, 'details'), 'entity')).toBe('material')
  await dialog.screenshot({ path: info.outputPath('reread-native-entity-not-found.png') })
  return dialog.getByRole('button', { name: /^(Reread this step|Перечитать этот шаг)$/u })
}

/**
 * Hold a genuine native getStep on the current edition and independently inspect the same
 * published DOM node during both recovery and the later real publication.
 * @param ctx - The owned page, not another tab or profile.
 * @param action - The one native trigger for this read.
 * @param label - The phase name of the private retained-frame receipt.
 * @returns The actual returned step version and placement while its response was held.
 */
async function holdSameStep(ctx: Context, action: () => Promise<void>, label: string) {
  const { page, panel, info } = ctx
  const confirmed = panel.getByText(initialText, { exact: true })
  const shown = await confirmed.elementHandle()
  const read = await armRussianDesignRead(page, 'getStep', exactStep, 'hold')
  try {
    let placement: Awaited<ReturnType<typeof editionPlacement>> | undefined
    const result = await observeRead(page, 'getStep', exactStep, async () => {
      await action()
      await expect
        .poll(read.seen, { message: 'A real same-step getStep response is held' })
        .toBe(true)
      const state = await shown.evaluate((node) => ({
        attached: node.isConnected,
        visible: node.checkVisibility(),
      }))
      expect(state).toEqual({ attached: true, visible: true })
      await expect(confirmed).toBeVisible()
      await expect(panel.locator('[data-dsh-learn-skeleton="material"]')).toHaveCount(0)
      await expect(panel.getByText(nextText, { exact: true })).toHaveCount(0)
      placement = await editionPlacement(panel)
      await panel.screenshot({ path: info.outputPath(`${label}-held.png`) })
      read.release()
    })
    return { version: edition(result), placement }
  } finally {
    await read.close()
    await shown.dispose()
  }
}

/**
 * Use the one-source fixture's normal native UI through its positive source lookup, real missing
 * response, explicit reread, later authored publication, and separately accepted new edition.
 * @param ctx - The authenticated fresh fixture pane and private evidence directory.
 * @param scope - In the combined fixture, search for the course and verify only same-step recovery.
 */
export async function proveNativeSourceReread(
  ctx: Context,
  scope: 'same-step' | 'publication' = 'publication',
) {
  const { page, panel, info } = ctx
  const button = (name: string | RegExp) => panel.getByRole('button', { name })
  const material = (text: string) => panel.getByText(text, { exact: true })
  await button(/^(All Courses|Все курсы)$/u).click()
  if (scope === 'same-step') {
    const search = panel.getByRole('textbox', {
      name: /^(Search by course title|Поиск по названию курса)$/u,
    })
    await search.fill('Reread fixture course')
    await search.press('Enter')
  }
  await button(/^Reread fixture course$/u).click()
  await button(/^(Content|Содержание)$/u).click()
  const lesson = panel
    .locator('.dsh-learn-program-lesson')
    .filter({ hasText: 'Reread fixture lesson' })
  await expect(lesson).toHaveCount(1)
  const initial = edition(await observeRead(page, 'getStep', exactStep, () => lesson.click()))
  expect(initial).toBe(1)
  await expect(material(initialText)).toBeVisible()
  await panel.screenshot({ path: info.outputPath('reread-confirmed-before.png') })
  const recover = await openMissingSource(ctx)
  const { version: same, placement } = await holdSameStep(
    ctx,
    () => recover.click(),
    'native-source-recovery',
  )
  expect(same).toBe(initial)
  await expect(material(initialText)).toBeVisible()
  await expect(button(new RegExp(`^${sourceTitle} · `, 'u'))).toHaveCount(0)
  await panel.screenshot({ path: info.outputPath('reread-confirmed-after.png') })
  const recovered = {
    sourceInitiallyAvailable: true,
    nativeMissingCode: 'dsh-learn/entity-not-found',
    recoveryTriggeredSameStep: true,
    confirmedMaterialRetainedWhileHeld: true,
    initial,
    same,
  }
  if (scope === 'same-step') {
    await saveRereadEvidence(info, { ...recovered, heldPlacement: placement })
    return
  }
  await saveRereadEvidence(info, { ...recovered, ...(await proveNewEdition(ctx, same)) })
}

/**
 * Keep later publication and explicit replacement in the independent source-fixture test only.
 * @param ctx - The original one-course fixture context.
 * @param same - The version confirmed by the same-step reread.
 * @returns Evidence from the separate publication and explicit replacement.
 */
async function proveNewEdition(ctx: Context, same: number) {
  const { page, panel, info, privateValues } = ctx
  const material = (text: string) => panel.getByText(text, { exact: true })
  const button = (name: RegExp) => panel.getByRole('button', { name })
  const next = button(/^(Next step|Следующий шаг)$/u)
  await next.focus()
  const { version: offered, placement: heldPlacement } = await holdSameStep(
    ctx,
    () =>
      confirmFixtureCommand(
        'publish-reread-edition',
        'Reread edition published.',
        info,
        privateValues,
      ),
    'native-newer-edition',
  )
  expect(offered).toBeGreaterThan(same)
  const showUpdate = button(/^(Show updated step|Показать обновлённый шаг)$/u)
  await expect(showUpdate).toBeVisible()
  await expect(material(initialText)).toBeVisible()
  await expect(material(nextText)).toHaveCount(0)
  const offeredPlacement = await editionPlacement(panel)
  const placement = { before: heldPlacement, offered: offeredPlacement }
  writeFileSync(
    info.outputPath('native-edition-offer-geometry.json'),
    JSON.stringify(placement, null, 2),
    {
      flag: 'wx',
      mode: 0o600,
    },
  )
  await panel.screenshot({ path: info.outputPath('reread-new-edition-offered.png') })
  expect(offeredPlacement, 'The offer does not shift confirmed material, Next or scroll').toEqual(
    heldPlacement,
  )
  await expect(next, 'The offer must not steal focus from Next').toBeFocused()
  await tabTo(panel, showUpdate)
  expect(await showUpdate.evaluate((node) => node.matches(':focus-visible'))).toBe(true)
  const accepted = edition(
    await observeRead(page, 'getStep', exactStep, () => showUpdate.press('Enter')),
  )
  expect(accepted).toBe(offered)
  await expect(material(nextText)).toBeVisible()
  await expect(material(initialText)).toHaveCount(0)
  await panel.screenshot({ path: info.outputPath('reread-new-edition-accepted.png') })
  return {
    offered,
    accepted,
    replacedOnlyAfterExplicitAction: true,
    placementUnchanged: true,
    focusRetainedAndOfferReachableByKeyboard: true,
  }
}

async function saveRereadEvidence(info: TestInfo, value: unknown) {
  const body = JSON.stringify(value, null, 2)
  writeFileSync(info.outputPath('native-same-step-reread.json'), body, { flag: 'wx', mode: 0o600 })
  await info.attach('native-same-step-reread', { contentType: 'application/json', body })
}
