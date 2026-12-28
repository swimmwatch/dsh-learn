/// <reference lib="dom" />
import { execFileSync } from 'node:child_process'
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { expect, type Locator, type Page, test, type TestInfo } from '@playwright/test'
import axe from 'axe-core'

import {
  browserErrorDetail,
  prepareDsl83Observation,
  redactBrowserDetail,
  redactStandEvidence,
} from '../../scripts/stand/browser-safety.ts'
import { ownsSampleProcess, readSampleState } from '../../scripts/stand/sample-course-command.ts'
import { selectFixtureOrigin } from '../fixtures/rpc/packages/rpc-fixture/src/client/stand-origin.ts'
import { longText, sampleCourse } from '../fixtures/sample-course/sample.ts'
import {
  checkAxe,
  checkLibraryAppearance,
  sampleCourseTitle,
  sampleReading,
} from './library-appearance.ts'
import { confirmSampleChange } from './library-fixture-change.ts'
import { checkTextStepAppearance, openReadingSample } from './text-step-appearance.ts'

const stand = resolve('.local', 'stand')
const fixtureOrigin = selectFixtureOrigin(process.env.DSH_LEARN_RPC_FIXTURE_PORT)
const fixture = 'dsh-learn-rpc-fixture'
const panelSelector = '[data-dsh-learn-panel]'
const HTTP_UNAUTHORIZED = 401
const updatedSampleText =
  'Сверьте направление по стрелке севера, затем найдите ближайший перекрёсток.'

interface Attempt {
  cursor: number
  generation: number
  breakRequested: boolean
  outcome: string
}

interface FixtureProbe {
  status(): {
    registered: boolean
    generation: number | null
    attempts: Attempt[]
    handled: number[]
  }
  unary(): Promise<object | null>
  startWatch(): boolean
  breakCarrier(): boolean
  withdrawal(): Promise<object | null>
}

interface BootGraph {
  entries: { id: string; url: string }[]
  batches: { entries: string[]; url: string }[]
}

interface SourceSection {
  offset: { line: number; column: number }
  map: { sources: string[]; sourcesContent: string[] }
}

declare global {
  interface Window {
    axe: typeof axe
    __dshLearnRpcFixture?: FixtureProbe
    __fixtureScriptLoads: Set<string>
    __DSH_BOOT__?: BootGraph
  }
}

const DSL83_OBSERVATION = 'dsl83-tab-boundary'

function readStandLaunchUrl(observeDsl83: boolean): URL {
  const path = join(stand, 'run', 'launch-url')
  const stat = lstatSync(path)
  if (!stat.isFile() || stat.nlink !== 1 || realpathSync(path) !== path)
    throw new Error('Launch file must be a canonical private regular file')
  const raw = readFileSync(path, 'utf8').trim()
  if (observeDsl83 && !URL.canParse(raw)) throw new Error('Invalid private launch URL')
  return new URL(raw)
}

function standLaunchUrl(taskPort: boolean | 'product-2' | typeof DSL83_OBSERVATION): URL {
  const url = readStandLaunchUrl(taskPort === DSL83_OBSERVATION)
  const allowed =
    taskPort === 'product-2'
      ? url.origin === 'http://127.0.0.1:43182'
      : taskPort === true
        ? url.origin === fixtureOrigin
        : /^http:\/\/127\.0\.0\.1:\d+$/.test(url.origin)
  if (!allowed || ['43181', '3080'].includes(url.port) || url.username || url.password)
    throw new Error('Launch file origin is not allowed')
  return url
}

/**
 * Keep the selected launch origin as the boundary for sign-in. Only an address at that same
 * origin with the search and fragment cleared is accepted for subsequent browser observation.
 * @param page - Browser copy being signed in to the selected disposable stand.
 * @param taskPort - Select the stand's saved launch record.
 * @param requiredPort - Additional continuation-port constraint, when supplied.
 */
async function signIn(
  page: Page,
  taskPort: boolean | 'product-2' | typeof DSL83_OBSERVATION,
  requiredPort?: string,
): Promise<void> {
  const diagnostics = observations.get(page)
  const observeDsl83 = taskPort === DSL83_OBSERVATION
  let stage = 'prove DSL-83 listener'
  let failure: string
  try {
    const verifyNavigation = observeDsl83 ? prepareDsl83Observation(stand) : undefined
    stage = 'read launch file'
    const url = standLaunchUrl(taskPort)
    if (requiredPort !== undefined && url.port !== requiredPort)
      throw new Error('The saved profile is not on the continuation port')
    diagnostics?.privateValues.push(...url.searchParams.values(), url.hash.slice(1))
    stage = 'verify navigation binding'
    verifyNavigation?.(url)
    stage = 'navigate'
    // The signed URL is a top-level navigation, not a document-initiated cross-site request.
    await page.goto(url.href, { waitUntil: 'load', timeout: 20_000 })
    stage = 'wait for clean origin'
    await page.waitForURL(
      (current) => current.origin === url.origin && !current.search && !current.hash,
      {
        waitUntil: 'load',
        timeout: 20_000,
      },
    )
    if (observeDsl83) return // Observe only public DOM after sign-in in this mode.
    stage = 'wait for boot graph'
    await page.waitForFunction(() => window.__DSH_BOOT__ !== undefined, undefined, {
      timeout: 12_000,
    })
    return
  } catch (error) {
    failure = browserErrorDetail(error, diagnostics?.privateValues ?? [])
    // Close before the runner can capture an error snapshot of the sign-in page.
    await page.close().catch(() => undefined)
  }
  throw new Error(`Disposable stand sign-in failed (${stage}): ${failure}`)
}

test.beforeAll(() => {
  if (!process.env.DSH_LEARN_CHROME || !process.env.DSH_LEARN_E2E_OUTPUT)
    throw new Error('Run through pnpm run stand:browser')
})

interface BrowserObservation {
  pageErrors: string[]
  consoleErrors: { line: number; column: number; text: string }[]
  privateValues: string[]
}

const observations = new WeakMap<Page, BrowserObservation>()

function observePage(page: Page, observation: BrowserObservation) {
  const { pageErrors, consoleErrors, privateValues } = observation
  page.on('pageerror', (error) => {
    pageErrors.push(browserErrorDetail(error, privateValues))
  })
  page.on('console', (message) => {
    if (message.type() !== 'error') return
    const { lineNumber: line, columnNumber: column } = message.location()
    consoleErrors.push({ line, column, text: redactBrowserDetail(message.text(), privateValues) })
  })
  observations.set(page, observation)
}

test.beforeEach(({ page }, info) => {
  observePage(page, { pageErrors: [], consoleErrors: [], privateValues: [] })
  info.attachments.push({
    name: 'browser-diagnostics',
    contentType: 'application/json',
    path: info.outputPath('browser-diagnostics.json'),
  })
})

test.afterEach(({ page }, info) => {
  const pageErrors = observations.get(page)?.pageErrors
  const consoleErrors = observations.get(page)?.consoleErrors
  writeFileSync(
    info.outputPath('browser-diagnostics.json'),
    JSON.stringify({ pageErrors, consoleErrors }),
    {
      mode: 0o600,
    },
  )
  expect(pageErrors, 'Uncaught page errors').toEqual([])
})

async function clickIfVisible(scope: Page | Locator, name: string): Promise<void> {
  const button = scope.getByRole('button', { name, exact: true })
  const shown = await button.waitFor({ timeout: 2500 }).then(
    () => true,
    () => false,
  )
  if (shown) await button.click()
}

const workspacePicker = (page: Page) =>
  page.getByRole('button', { name: 'Choose workspace', exact: true })

async function selectWorkspace(page: Page, name: string) {
  await workspacePicker(page).click()
  await page.getByRole('menuitem', { name, exact: true }).click()
  await expect(workspacePicker(page)).toHaveText(name)
}

async function addWorkspace(page: Page, folder: string, title: string) {
  const pick = workspacePicker(page)
  const add = page.getByRole('menuitem', { name: 'Add workspace…', exact: true })
  const loading = page.getByText('Loading workspaces…', { exact: true })
  const dialog = page.getByRole('dialog', { name: 'Select Workspace Directory', exact: true })
  await pick.click()
  // On an empty Workspace list the directory dialog opens without a menu selection.
  await expect
    .poll(
      async () =>
        (await dialog.isVisible()) || ((await add.isVisible()) && !(await loading.isVisible())),
    )
    .toBe(true)
  if (!(await dialog.isVisible())) await add.click()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Edit path', exact: true }).click()
  const path = dialog.getByRole('textbox', { name: 'Edit path', exact: true })
  await path.fill(folder)
  await path.press('Enter')
  await dialog.getByRole('button', { name: 'Open', exact: true }).click()
  await expect(pick).toHaveText(title)
}

async function openLibrary(page: Page) {
  const panel = page.locator(`${panelSelector}:visible`)
  if (await panel.isVisible()) return
  await clickIfVisible(page, 'Open right sidebar')
  const entry = page.getByRole('button', { name: /^DSH Learn/ })
  await expect.poll(async () => (await panel.isVisible()) || (await entry.isVisible())).toBe(true)
  if (!(await panel.isVisible())) await entry.click()
}

// Failure changes this test's stand binding or the stand launcher, not the Host.
function assertProduct2Stand() {
  const run = join(stand, 'run')
  const state = readSampleState(run, join(run, 'state.json'))
  if (!state?.sampleRun) throw new Error('The disposable sample runner is not recorded')
  const runner = resolve('scripts/stand/serve.ts')
  if (!ownsSampleProcess({ pid: state.pid, runner, root: stand, sampleRun: state.sampleRun }))
    throw new Error('The sample runner is not the owned disposable process')
  const listener = execFileSync('ss', ['-ltnp', 'sport = :43182'], { encoding: 'utf8' })
  const pids = [...listener.matchAll(/pid=(\d+)/g)].map((match) => Number(match[1]))
  if (pids.length !== 1)
    throw new Error('Expected exactly one identified listener on the task port')
  const pid = pids[0]
  const status = readFileSync(`/proc/${String(pid)}/status`, 'utf8')
  const parent = Number(/^PPid:\s*(\d+)$/m.exec(status)?.[1])
  const workspace = join(stand, 'workspace')
  const listenerWorkspace = realpathSync(`/proc/${String(pid)}/cwd`)
  const expectedWorkspace = realpathSync(workspace)
  if (parent !== state.pid || listenerWorkspace !== expectedWorkspace)
    throw new Error('The listener is not the owned runner child in the disposable workspace')
}

test('product-2 discovery through the native chat', async ({ page }) => {
  test.skip(process.env.DSH_LEARN_PRODUCT_2 !== '1', 'Run only with the explicit product-2 mode')
  test.setTimeout(240_000)
  assertProduct2Stand()
  await signIn(page, 'product-2')
  await clickIfVisible(page, 'Continue')
  await clickIfVisible(page, 'Close')
  await addWorkspace(page, join(stand, 'workspace'), 'workspace')
  await clickIfVisible(page, 'Close')
  const chat = page.locator('[data-conversation-variant="main"][data-conversation-session]:visible')
  const composer = chat.locator('[data-composer-input][role="textbox"]')
  await expect(composer).toBeVisible()
  const model = chat.getByRole('button', { name: /^Select model/ })
  await model.click()
  const modelPane = page.getByRole('menuitem', { name: /^Model/ })
  if (await modelPane.isVisible()) await modelPane.click()
  const desired = page.locator(
    '[role="menuitemradio"]:has([data-provider-id="dt-gateway"][data-model-id="gpt-6.1-terra"])',
  )
  await desired.click()
  await expect(
    model.locator('[data-provider-id="dt-gateway"][data-model-id="gpt-6.1-terra"]'),
  ).toBeVisible()

  const prompt =
    'Найди в моей библиотеке курс по части названия «Чтение», прочитай его программу и сообщи прогресс и баллы. Используй инструменты DSH Learn и загрузи навык управления курсами.'
  const receipt = chat.getByText(prompt, { exact: true })
  expect(await receipt.count()).toBe(0)
  await composer.fill(prompt)
  assertProduct2Stand()
  expect(new URL(page.url()).origin).toBe('http://127.0.0.1:43182')
  await expect(
    model.locator('[data-provider-id="dt-gateway"][data-model-id="gpt-6.1-terra"]'),
  ).toBeVisible()
  const retry = chat.getByRole('button', { name: 'Wait and retry', exact: true })
  await expect(retry).toHaveAttribute('aria-pressed', 'false')
  const fallback = chat.getByRole('button', { name: 'Switch to another model', exact: true })
  await expect(fallback).toHaveAttribute('aria-pressed', 'false')
  await composer.press('Enter')
  await expect(receipt).toHaveCount(1)
  await expect(chat.getByText('Чтение карты', { exact: false }).last()).toBeVisible({
    timeout: 180_000,
  })
})

/**
 * Keep partial native read results on failure, with run-specific values, IDs and paths masked.
 * @param page - Chat page whose trajectory contains the native course calls.
 * @param info - Private destination for the redacted receipt, including partial results.
 * @returns Sanitized evidence and any capture error without hiding earlier results.
 */
async function captureCourseResults(page: Page, info: TestInfo) {
  const capture: { results: string[]; error: string } = { results: [], error: '' }
  try {
    await page.getByRole('tab', { name: 'Trajectory', exact: true }).click()
    const expand = page.getByRole('button', { name: 'Expand calls', exact: true })
    if (await expand.isVisible()) await expand.click()
    const call = page.getByRole('row', { name: /^TOOL, learn_course_read\s/u })
    const count = await call.count()
    if (count === 0) throw new Error('No visible native course-read tool call')
    for (let index = 0; index < count; index++) {
      await call.nth(index).click()
      await page.getByRole('tab', { name: 'Result', exact: true }).click()
      const rendered = page.getByRole('region', { name: 'Rendered result', exact: true })
      await expect(rendered).toBeVisible()
      const text = redactStandEvidence(
        await rendered.innerText(),
        observations.get(page)?.privateValues ?? [],
      )
      capture.results.push(
        text
          .replaceAll(/\b[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}\b/giu, '<ID>')
          .replaceAll(/(?:\/[^\s"']+){2,}/gu, '<PATH>'),
      )
    }
  } catch (error) {
    capture.error = browserErrorDetail(error, observations.get(page)?.privateValues ?? [])
  }
  writeFileSync(info.outputPath('native-result.json'), JSON.stringify(capture), { mode: 0o600 })
  return capture
}

test('product-3 discovery through the native chat', async ({ page }, info) => {
  test.skip(process.env.DSH_LEARN_PRODUCT_3 !== '1', 'Run only with the explicit product-3 mode')
  test.skip(
    process.env.DSH_LEARN_DELETE === '1' || process.env.DSH_LEARN_DISABLE_ONLY === '1',
    'Run the other product case instead',
  )
  test.setTimeout(240_000)
  assertProduct2Stand()
  await signIn(page, 'product-2')
  await clickIfVisible(page, 'Continue')
  await clickIfVisible(page, 'Close')
  await addWorkspace(page, join(stand, 'workspace'), 'workspace')
  await clickIfVisible(page, 'Close')
  const chat = page.locator('[data-conversation-variant="main"][data-conversation-session]:visible')
  const composer = chat.locator('[data-composer-input][role="textbox"]')
  await expect(composer).toBeVisible()
  const model = chat.getByRole('button', { name: /^Select model/ })
  await model.click()
  const modelPane = page.getByRole('menuitem', { name: /^Model/ })
  if (await modelPane.isVisible()) await modelPane.click()
  const selected = model.locator('[data-provider-id="dt-gateway"][data-model-id="gpt-6.1-terra"]')
  await page
    .locator(
      '[role="menuitemradio"]:has([data-provider-id="dt-gateway"][data-model-id="gpt-6.1-terra"])',
    )
    .click()
  await expect(selected).toBeVisible()
  for (const name of ['Wait and retry', 'Switch to another model']) {
    const button = chat.getByRole('button', { name, exact: true })
    await expect(button).toHaveAttribute('aria-pressed', /^(true|false)$/)
    if ((await button.getAttribute('aria-pressed')) === 'true') await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'false')
  }
  const prompt =
    'Загрузи полностью навык dsh-learn-course-management. Найди в моих курсах названия, содержащие «Python», и перечисли совпадения. Используй инструмент DSH Learn для поиска.'
  const receipt = chat.getByText(prompt, { exact: true })
  expect(await receipt.count()).toBe(0)
  const outgoing = chat.locator('[data-message-bubble]')
  await expect(outgoing).toHaveCount(0)
  await composer.fill(prompt)
  assertProduct2Stand()
  expect(new URL(page.url()).origin).toBe('http://127.0.0.1:43182')
  await expect(selected).toBeVisible()
  for (const name of ['Wait and retry', 'Switch to another model'])
    await expect(chat.getByRole('button', { name, exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  await composer.press('Enter')
  let capture: Awaited<ReturnType<typeof captureCourseResults>>
  let response: string
  try {
    await expect(receipt).toHaveCount(1)
    await expect(outgoing).toHaveCount(1)
    await expect(chat.getByRole('status').filter({ hasText: 'Completed' })).toBeVisible({
      timeout: 180_000,
    })
    response = await chat.innerText()
  } finally {
    capture = await captureCourseResults(page, info)
  }
  expect(capture.error).toBe('')
  expect(
    capture.results.some(
      (result) =>
        result.includes('learn_course_read:list done.') &&
        result.includes('Python: потоки, процессы и асинхронность') &&
        result.includes('Python: наблюдаемость backend'),
    ),
  ).toBe(true)
  expect(response).toContain('Python: потоки, процессы и асинхронность')
  expect(response).toContain('Python: наблюдаемость backend')
})

/**
 * Retain redacted evidence even when a later tool result cannot be opened in the trajectory.
 * @param page - Chat page where the deletion tool was invoked.
 * @param info - Private destination for the deletion-specific receipt.
 * @returns Redacted results in trajectory order and any capture error.
 */
async function captureDiscardResult(page: Page, info: TestInfo) {
  const capture: { results: string[]; error: string } = { results: [], error: '' }
  try {
    await page.getByRole('tab', { name: 'Trajectory', exact: true }).click()
    const expand = page.getByRole('button', { name: 'Expand calls', exact: true })
    if (await expand.isVisible()) await expand.click()
    const calls = page.getByRole('row', { name: /^TOOL, learn_discard\s/u })
    for (let index = 0; index < (await calls.count()); index++) {
      await calls.nth(index).click()
      await page.getByRole('tab', { name: 'Result', exact: true }).click()
      const rendered = page.getByRole('region', { name: 'Rendered result', exact: true })
      await expect(rendered).toBeVisible()
      const text = redactStandEvidence(
        await rendered.innerText(),
        observations.get(page)?.privateValues ?? [],
      )
      capture.results.push(
        text
          .replaceAll(/\b[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}\b/giu, '<ID>')
          .replaceAll(/(?:\/[^\s"']+){2,}/gu, '<PATH>'),
      )
    }
  } catch (error) {
    capture.error = browserErrorDetail(error, observations.get(page)?.privateValues ?? [])
  }
  writeFileSync(info.outputPath('discard-result.json'), JSON.stringify(capture), { mode: 0o600 })
  return capture
}

async function selectDeletionModel(page: Page, chat: Locator) {
  const model = chat.getByRole('button', { name: /^Select model/ })
  await model.click()
  const modelPane = page.getByRole('menuitem', { name: /^Model/ })
  if (await modelPane.isVisible()) await modelPane.click()
  const selected = model.locator('[data-provider-id="dt-gateway"][data-model-id="gpt-6.1-terra"]')
  await page
    .locator(
      '[role="menuitemradio"]:has([data-provider-id="dt-gateway"][data-model-id="gpt-6.1-terra"])',
    )
    .click()
  for (const name of ['Wait and retry', 'Switch to another model']) {
    const button = chat.getByRole('button', { name, exact: true })
    if ((await button.getAttribute('aria-pressed')) === 'true') await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'false')
  }
  return selected
}

async function openDeletionWorkspace(page: Page) {
  if (process.env.DSH_LEARN_DELETE_REUSE !== '1') {
    await addWorkspace(page, join(stand, 'workspace'), 'workspace')
    return
  }
  const pick = workspacePicker(page)
  if ((await pick.textContent())?.trim() !== 'workspace') {
    await pick.click()
    await page.getByRole('menuitem', { name: 'workspace', exact: true }).click()
  }
  await expect(pick).toHaveText('workspace')
}

test('product-3 discovery native deletion on the owned sample', async ({ page }, info) => {
  test.skip(
    process.env.DSH_LEARN_PRODUCT_3 !== '1' || process.env.DSH_LEARN_DELETE !== '1',
    'Run only in the explicit product-3 deletion mode',
  )
  test.setTimeout(360_000)
  assertProduct2Stand()
  await signIn(page, 'product-2')
  await clickIfVisible(page, 'Continue')
  await clickIfVisible(page, 'Close')
  await openDeletionWorkspace(page)
  await clickIfVisible(page, 'Close')
  const row = page.getByRole('treeitem', { name: 'New Session', exact: true })
  await expect(row).toHaveAttribute('aria-selected', 'true')
  const chat = page.locator('[data-conversation-variant="main"][data-conversation-session]:visible')
  const sameSelectedSession = await chat.evaluate((node) => {
    const session = node.getAttribute('data-conversation-session')
    const selected = document.querySelector('[role="treeitem"][aria-selected="true"]')
    return session !== null && selected?.getAttribute('data-row-key') === `session:${session}`
  })
  expect(sameSelectedSession).toBe(true)
  const originalChat = await chat.getAttribute('data-conversation-session')
  await openLibrary(page)
  const panel = page.locator(`${panelSelector}:visible`)
  await panel.getByRole('button', { name: 'All Courses', exact: true }).click()
  const target = panel.getByRole('heading', {
    name: 'Python: потоки, процессы и асинхронность',
    exact: true,
  })
  const retained = panel.getByRole('heading', {
    name: 'Python: наблюдаемость backend',
    exact: true,
  })
  await expect(target).toBeVisible()
  await expect(retained).toBeVisible()
  const composer = chat.locator('[data-composer-input][role="textbox"]')
  const selected = await selectDeletionModel(page, chat)
  const prompt =
    'Загрузи навык dsh-learn-course-management и удали только мой учебный курс «Python: потоки, процессы и асинхронность», courseId f5b0d12e-bc67-4a81-b800-000000000031. Покажи вопрос DSH Learn для подтверждения.'
  const receipt = chat.getByText(prompt, { exact: true })
  await expect(receipt).toHaveCount(0)
  await composer.fill(prompt)
  assertProduct2Stand()
  expect(new URL(page.url()).origin).toBe('http://127.0.0.1:43182')
  expect(await chat.getAttribute('data-conversation-session')).toBe(originalChat)
  await expect(selected).toHaveCount(1)
  for (const name of ['Wait and retry', 'Switch to another model'])
    await expect(chat.getByRole('button', { name, exact: true })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  await composer.press('Enter')
  await expect(receipt).toHaveCount(1)
  const errors: string[] = []
  let applied: boolean
  try {
    await expect(
      page.getByRole('heading', { name: 'Удалить этот курс?', exact: true }),
    ).toBeVisible({
      timeout: 180_000,
    })
    const preview = page.locator('[data-question-scroll]')
    await expect(preview).toContainText('Python: потоки, процессы и асинхронность')
    await expect(preview).toContainText('Удаление необратимо')
    await expect(preview).toContainText('Будет удалено:')
    await expect(preview).toContainText('Останется:')
    const previewText = redactStandEvidence(
      await preview.innerText(),
      observations.get(page)?.privateValues ?? [],
    ).replaceAll(/\b[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}\b/giu, '<ID>')
    writeFileSync(info.outputPath('preview.txt'), previewText, { mode: 0o600 })
    await expect(target).toHaveCount(1)
    await expect(retained).toHaveCount(1)
    await expect(page.getByRole('heading', { name: 'Архивировать беседы' })).toHaveCount(0)
    const consent = page.getByRole('radio', { name: 'Удалить курс', exact: true })
    await expect(consent).toHaveAttribute('aria-checked', 'false')
    await consent.click()
    await expect(consent).toHaveAttribute('aria-checked', 'true')
    await page.getByRole('button', { name: 'Submit', exact: true }).click()
    try {
      await expect(target).toHaveCount(0, { timeout: 180_000 })
      await expect(retained).toBeVisible()
      expect(await chat.getAttribute('data-conversation-session')).toBe(originalChat)
      await expect(receipt).toHaveCount(1)
      await expect(chat.getByRole('status').filter({ hasText: 'Completed' })).toBeVisible({
        timeout: 180_000,
      })
    } catch (error) {
      errors.push(browserErrorDetail(error, observations.get(page)?.privateValues ?? []))
    }
  } finally {
    const capture = await captureDiscardResult(page, info)
    if (capture.error) errors.push(capture.error)
    applied = capture.results.some((result) => result.includes('"result":"applied"'))
    if (!applied) errors.push('The native discard result did not confirm an applied outcome')
  }
  expect(applied).toBe(true)
  await page.getByRole('button', { name: 'Plugins', exact: true }).click()
  const toggle = page.locator('[data-plugin-package="dsh-learn"]').getByRole('switch')
  await expect(toggle).toBeEnabled()
  await expect(toggle).toBeChecked()
  await toggle.click()
  await expect(toggle).not.toBeChecked()
  writeFileSync(info.outputPath('post-action.json'), JSON.stringify({ errors }), { mode: 0o600 })
  expect(errors).toEqual([])
})

test('product-3 discovery skill withdrawal without a model', async ({ page }) => {
  test.skip(
    process.env.DSH_LEARN_PRODUCT_3 !== '1' || process.env.DSH_LEARN_DISABLE_ONLY !== '1',
    'Run only in the explicit product-3 disable-only mode',
  )
  assertProduct2Stand()
  await signIn(page, 'product-2')
  await clickIfVisible(page, 'Continue')
  await clickIfVisible(page, 'Close')
  await addWorkspace(page, join(stand, 'workspace'), 'workspace')
  await clickIfVisible(page, 'Close')
  const chat = page.locator('[data-conversation-variant="main"][data-conversation-session]:visible')
  const composer = chat.locator('[data-composer-input][role="textbox"]')
  await openLibrary(page)
  const panel = page.locator(`${panelSelector}:visible`)
  await panel.getByRole('button', { name: 'All Courses', exact: true }).click()
  await expect(
    panel.getByRole('heading', { name: 'Python: наблюдаемость backend', exact: true }),
  ).toBeVisible()
  await composer.fill('/')
  const skill = page.getByRole('option', { name: /dsh-learn-course-management/ })
  await expect(skill).toBeVisible()
  await composer.fill('')
  await page.getByRole('button', { name: 'Plugins', exact: true }).click()
  const toggle = page.locator('[data-plugin-package="dsh-learn"]').getByRole('switch')
  await expect(toggle).toBeChecked()
  await toggle.click()
  await expect(toggle).not.toBeChecked()
  await page.getByRole('treeitem', { name: 'New Session', exact: true }).click()
  await composer.fill('/')
  const otherSkill = page.locator('[role="option"][id^="dsh-slash-option-skill-"]').filter({
    hasNotText: 'dsh-learn-course-management',
  })
  await expect(otherSkill.first()).toBeVisible()
  await expect(skill).toHaveCount(0)
  await expect(page.locator('[role="status"][data-source="skill"]')).toHaveCount(0)
})

type LearnRead = 'listCourses' | 'getCourse' | 'getProgram'

function observeLearnActivity(page: Page) {
  const activity = { programReads: 0, unexpectedOperations: 0 }
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (request.method() !== 'POST' || !pathname.startsWith('/api/dsh-learn/')) return
    if (isLearnRead(request.url(), request.method(), 'getProgram')) activity.programReads++
    const operation = pathname.split('/').at(-1) ?? ''
    const reads = ['listCourses', 'getCourse', 'getProgram', 'getStep', 'getSource', 'watchChanges']
    if (!reads.includes(operation)) {
      activity.unexpectedOperations++
    }
  })
  return activity
}

function isLearnRead(url: string, method: string, operation: LearnRead) {
  if (method !== 'POST') return false
  return new URL(url).pathname === `/api/dsh-learn/${operation}`
}

function responseField(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined
}

function numberField(value: unknown, key: string) {
  const field = responseField(value, key)
  return typeof field === 'number' ? field : null
}

/**
 * Match the original page origin and the operation so other replies cannot satisfy the watch.
 * Remove private values from observation failures before they reach the scenario report.
 * @param page - The native copy whose successful read is required.
 * @param operation - The exact read expected from that copy.
 * @param signal - Ends the observation when the owning scenario unwinds.
 * @returns The successful RPC value for the caller's independent assertions.
 */
async function observeLearnRead(page: Page, operation: LearnRead, signal: AbortSignal) {
  const origin = new URL(page.url()).origin
  const observed = await page
    .waitForResponse(
      (reply) => {
        const url = reply.url()
        if (!isLearnRead(url, reply.request().method(), operation)) return false
        return new URL(url).origin === origin
      },
      { signal },
    )
    .then(
      (response) => ({ response }),
      (error: unknown) => ({ error }),
    )
  if ('error' in observed) {
    const privateValues = observations.get(page)?.privateValues ?? []
    throw new Error(browserErrorDetail(observed.error, privateValues))
  }
  expect(observed.response.ok()).toBe(true)
  const body: unknown = await observed.response.json().catch(() => undefined)
  const result = responseField(body, 'result')
  expect(responseField(result, 'ok') === true).toBe(true)
  return responseField(result, 'value')
}

async function observeDuring(page: Page, operation: LearnRead, action: () => Promise<void>) {
  const observation = new AbortController()
  try {
    const [value] = await Promise.all([
      observeLearnRead(page, operation, observation.signal),
      action(),
    ])
    return value
  } finally {
    observation.abort()
  }
}

function sampleChangeNumber(value: unknown) {
  expect(responseField(value, 'courseId') === sampleCourse.courseId, 'Same fixture course').toBe(
    true,
  )
  return numberField(value, 'changeNumber')
}

function sampleProgramFacts(value: unknown) {
  const metrics = responseField(value, 'metrics')
  return {
    changeNumber: sampleChangeNumber(value),
    progress: numberField(metrics, 'progressPercent'),
    score: numberField(metrics, 'score'),
  }
}

async function openAboutWindow(page: Page) {
  // A separate browser window (same authenticated context) can stay visible beside the outline.
  const [peer] = await Promise.all([
    page.waitForEvent('popup'),
    page.evaluate(() => {
      window.open(location.origin, '_blank', 'popup')
    }),
  ])
  const observation = observations.get(page)
  if (observation) observePage(peer, observation)
  return peer
}

/**
 * Arm both copies' reads before the confirmed edit, with rejection already captured while
 * confirmation runs. Then prove About returns to the filtered title rather than resetting it.
 * @param page - Original reading copy kept visible alongside the About copy.
 * @param info - Evidence output for the fixture edit.
 */
async function checkAboutAndOutlineUpdate(page: Page, info: TestInfo) {
  const peer = await openAboutWindow(page)
  const activity = observeLearnActivity(peer)
  const watch = new AbortController()
  try {
    await openLibrary(peer)
    // The new window can show a native startup dialog over the already-open Learn tab.
    await clickIfVisible(peer.getByRole('dialog'), 'Close')
    const panel = peer.locator(`${panelSelector}:visible`)
    const allCourses = panel.getByRole('button', { name: 'All Courses', exact: true })
    await allCourses.click()
    const search = panel.getByRole('textbox', { name: 'Search by course title' })
    await search.fill('ЧТЕНИЕ')
    await search.press('Enter')
    await expect(panel.getByText('Courses: 1')).toBeVisible()
    const title = panel.getByRole('button', { name: sampleCourseTitle, exact: true })
    const initial = await observeDuring(peer, 'getCourse', () => title.press('Enter'))
    expect(sampleChangeNumber(initial)).toBe(1)
    const about = panel.getByRole('region', { name: 'About the Course', exact: true })
    await expect(about.getByRole('heading', { name: 'Course Topics' })).toBeVisible()
    await expect(about.getByRole('button', { name: 'Continue', exact: true })).toHaveCount(0)
    for (const windowPage of [page, peer]) {
      await expect.poll(() => windowPage.evaluate(() => document.visibilityState)).toBe('visible')
    }

    const privateValues = observations.get(page)?.privateValues ?? []
    const pending = Promise.all([
      observeLearnRead(peer, 'getCourse', watch.signal),
      observeLearnRead(page, 'getProgram', watch.signal),
      observeLearnRead(page, 'listCourses', watch.signal),
    ]).then(
      (replies) => ({ replies }),
      (error: unknown) => ({ error }),
    )
    await confirmSampleChange(info, privateValues)
    const observed = await pending
    if ('error' in observed) throw observed.error
    const [course, program, list] = observed.replies
    expect(sampleChangeNumber(course)).toBe(2)
    expect(sampleProgramFacts(program)).toEqual({ changeNumber: 2, progress: 0, score: 0 })
    expect(numberField(list, 'total')).toBe(1)
    await expect(about.getByRole('heading', { name: sampleCourseTitle, exact: true })).toBeVisible()
    await about.getByRole('button', { name: 'Back to Courses' }).press('Enter')
    await expect(title).toBeFocused()
    await expect(search).toHaveValue('ЧТЕНИЕ')
    await expect(panel.getByText('Courses: 1')).toBeVisible()

    const aboutEntry = panel.getByRole('button', {
      name: `About the Course: ${sampleCourseTitle}`,
      exact: true,
    })
    for (const name of ['Course Content', 'Detailed Program']) {
      await test.step(`Open the same course program using ${name}`, async () => {
        await aboutEntry.press('Enter')
        await expect(about.getByRole('heading', { name: 'Course Topics' })).toBeVisible()
        const action = about.getByRole('button', { name, exact: true })
        const destination = await observeDuring(peer, 'getProgram', () => action.press('Enter'))
        expect(sampleProgramFacts(destination)).toEqual(sampleProgramFacts(program))
        await expect(panel.getByRole('heading', { name: 'Course program' })).toBeFocused()
        await panel.getByRole('button', { name: 'My Learning', exact: true }).click()
        await allCourses.click()
        await expect(search).toHaveValue('ЧТЕНИЕ')
      })
    }
    expect(activity.unexpectedOperations).toBe(0)
  } finally {
    watch.abort()
    await peer.close()
  }
}

/**
 * Keep the opaque chat ID inside the page for both comparisons and native row selection.
 * @param page - Page with the original native chat visible before the scenario switches away.
 * @returns Chat and pane ownership probes plus a way to reselect the original row without exposing its key.
 */
async function trackNativeChat(page: Page) {
  const chat = page.locator('[data-conversation-variant="main"][data-conversation-session]:visible')
  const sessionRows = '[role="treeitem"][data-row-key^="session:"]'
  const first = await chat.evaluateHandle((node) => {
    const session = node.getAttribute('data-conversation-session')
    if (!session) throw new Error('The initial native chat did not open')
    return {
      relation(current: Element) {
        const id = current.getAttribute('data-conversation-session')
        return id ? (id === session ? 'original' : 'different') : 'missing'
      },
      owns(pane: Element) {
        return (
          pane.closest('[data-sidebar-right-panel]')?.getAttribute('data-sidebar-right-session') ===
          session
        )
      },
      selectRow(selector: string) {
        const row = [...document.querySelectorAll<HTMLElement>(selector)].find(
          (row) => row.getAttribute('data-row-key') === `session:${session}`,
        )
        if (!row?.checkVisibility()) return false
        // Keep the row's opaque key and DOM markup out of locator/action logs.
        row.click()
        return true
      },
    }
  })
  const currentChat = () => chat.evaluate((node, original) => original.relation(node), first)
  return {
    currentChat,
    originalScope: (panel: Locator) =>
      panel.evaluate((node, original) => original.owns(node), first),
    selectOriginalChat: async () => {
      await expect
        .poll(() =>
          first.evaluate((original, selector) => original.selectRow(selector), sessionRows),
        )
        .toBe(true)
      await expect.poll(currentChat).toBe('original')
    },
  }
}

/**
 * Count subsequent reads against the same filtered selection: changing the native chat or
 * visibility must not reread it, while a confirmed edit refreshes the list without replacing material.
 * @param page - The native copy that must retain the user's reading position.
 * @param info - Evidence output for the fixture scenario.
 * @param otherWorkspace - Distinct workspace used to exercise the scope change.
 * @returns A selector that restores the original native chat for later cases.
 */
async function checkSampleLibrary(page: Page, info: TestInfo, otherWorkspace: string) {
  const panel = page.locator(`${panelSelector}:visible`)
  const { currentChat, originalScope, selectOriginalChat } = await trackNativeChat(page)
  const search = panel.getByRole('textbox', { name: 'Search by course title' })
  const course = panel.getByRole('heading', { name: sampleCourseTitle, exact: true })
  const notes = panel.getByRole('heading', { name: 'Ведение полевых заметок', exact: true })
  const list = panel.locator('[data-dsh-learn-list="ready"]')
  const pager = panel.getByRole('navigation', { name: 'Course pages' })
  const select = (name: string) => panel.getByRole('button', { name, exact: true }).click()

  // Failure changes client/library/course-items.tsx or the opt-in sample fixture.
  await test.step('Browse real courses, submit a title by keyboard and keep the open chat', async () => {
    await expect(panel.getByRole('heading', { name: 'My Learning' })).toBeVisible()
    await expect(course).toBeVisible()
    await expect(notes).toBeVisible()
    await expect(panel.getByRole('list', { name: 'Recent courses' })).toHaveCount(0)
    await expect(search).toHaveCount(0)
    await select('Completed')
    await expect(panel.getByText('Courses: 0')).toBeVisible()
    await select('In Progress')
    await expect(panel.getByText('Courses: 3')).toBeVisible()
    await select('All Courses')
    await expect(panel.getByText('Courses: 3')).toBeVisible()
    await expect(course).toBeVisible()
    await expect(notes).toBeVisible()
    await expect(pager).toHaveCount(0)
    await panel.getByRole('button', { name: 'All Courses' }).press('Tab')
    await expect(search).toBeFocused()
    await search.fill('ЧТЕНИЕ')
    await search.press('Enter')
    await expect(notes).toHaveCount(0)
    await expect(panel.getByText('Courses: 1')).toBeVisible()
    await expect(course).toBeVisible()
    await expect.poll(currentChat).toBe('original')
    await expect(pager).toHaveCount(0)
    await expect(
      panel.locator('[data-conversation-region], textarea, [contenteditable=true]'),
    ).toHaveCount(0)
    await expect(panel.getByRole('link')).toHaveCount(0)
    await expect(
      panel.getByRole('button', { name: `About the Course: ${sampleCourseTitle}`, exact: true }),
    ).toBeVisible()
    await expect(panel.getByRole('button')).toHaveCount(7)
  })

  let listReads = 0
  page.on('request', (request) => {
    if (isLearnRead(request.url(), request.method(), 'listCourses')) listReads++
  })
  await test.step('Switch to a second native chat and back without changing or fetching the library selection', async () => {
    await addWorkspace(page, join(stand, 'workspace', otherWorkspace), otherWorkspace)
    await expect.poll(currentChat).toBe('different')
    await openLibrary(page)
    await expect(search).toHaveValue('ЧТЕНИЕ')
    await expect(course).toBeVisible()
    await selectWorkspace(page, 'workspace')
    await expect.poll(currentChat).toBe('original')
    await openLibrary(page)
    await expect(panel.getByRole('heading', { name: 'All Courses' })).toBeVisible()
    await expect(search).toHaveValue('ЧТЕНИЕ')
    await expect(course).toBeVisible()
    expect(listReads).toBe(0)
  })

  await test.step('Hide and show the actual Learn tab without changing scope, list or filter', async () => {
    await expect.poll(() => originalScope(panel)).toBe(true)
    await expect(panel).toBeInViewport()
    await page.getByRole('button', { name: 'Collapse right sidebar', exact: true }).click()
    await expect(panel).toBeHidden()
    await expect.poll(currentChat).toBe('original')
    expect(listReads).toBe(0)

    await page.getByRole('button', { name: 'Open right sidebar', exact: true }).click()
    await expect(panel).toBeInViewport()
    await expect.poll(() => originalScope(panel)).toBe(true)
    await expect.poll(currentChat).toBe('original')
    await expect(list).toBeVisible()
    await expect(panel.getByRole('heading', { name: 'All Courses' })).toBeVisible()
    await expect(search).toHaveValue('ЧТЕНИЕ')
    await expect(course).toBeVisible()
    await expect(notes).toHaveCount(0)
    expect(listReads).toBe(0)
  })

  const { lesson, marker, menu, outline, currentLesson } = sampleReading(panel)
  const activity = observeLearnActivity(page)
  await test.step('Take a later prepared lesson and select its marker without credit or a write', async () => {
    await course.getByRole('button', { name: sampleCourseTitle, exact: true }).press('Enter')
    const content = panel.getByRole('button', { name: 'Content', exact: true })
    const program = await observeDuring(page, 'getProgram', () => content.press('Enter'))
    expect(sampleProgramFacts(program)).toEqual({ changeNumber: 1, progress: 0, score: 0 })
    await expect(panel.getByText('0 / 1 steps · 0 / 0 points', { exact: true })).toHaveCount(2)
    await lesson.press('Enter')
    await expect(marker).toHaveAttribute('aria-current', 'step')
    await marker.press('Enter')
    await expect(marker).toBeFocused()
    if (!(await outline.isVisible())) await menu.press('Enter')
    await expect(currentLesson).toHaveAttribute('aria-current', 'page')
    await expect.poll(currentChat).toBe('original')
    expect(listReads).toBe(0)
    expect(activity.unexpectedOperations).toBe(0)
  })

  // Failure changes client/index.ts or client/library/window.ts: context switches cannot replace a step.
  await test.step('Keep the open step while switching the native workspace and chat', async () => {
    const heading = panel.getByRole('heading', { name: 'Выбор маршрута', exact: true })
    if (!(await marker.isVisible())) await menu.press('Escape')
    await selectWorkspace(page, otherWorkspace)
    await expect.poll(currentChat).toBe('different')
    await openLibrary(page)
    await expect(heading).toBeVisible()
    await expect(marker).toHaveAttribute('aria-current', 'step')
    await selectWorkspace(page, 'workspace')
    await expect.poll(currentChat).toBe('original')
    await openLibrary(page)
    await expect(heading).toBeVisible()
    await expect(marker).toHaveAttribute('aria-current', 'step')
    expect(activity.programReads).toBe(1)
    expect(listReads).toBe(0)
    if (!(await outline.isVisible())) await menu.press('Enter')
  })

  // Failure changes client/reading/step-read.ts or client/reading/step-material.tsx.
  await test.step('One confirmed edit refreshes About and the outline but keeps the displayed material', async () => {
    const firstLesson = outline.getByRole('button', {
      name: '1.1 Ориентирование карты',
      exact: true,
    })
    await firstLesson.press('Enter')
    const old = panel.getByText(
      'Север на карте помогает сопоставить направление улицы с направлением движения.',
      { exact: true },
    )
    const updated = panel.getByText(updatedSampleText, { exact: true })
    const replace = panel.getByRole('button', { name: 'Show updated step', exact: true })
    await expect(old).toBeVisible()
    await checkAboutAndOutlineUpdate(page, info)
    expect(listReads).toBe(1)
    await expect(replace).toBeVisible()
    await expect(old).toBeVisible()
    await expect(updated).toHaveCount(0)
    await replace.press('Enter')
    await expect(updated).toBeVisible()
    await expect(old).toHaveCount(0)
    await expect(replace).toHaveCount(0)
    await expect(
      panel.getByRole('heading', { name: 'Ориентирование карты', exact: true }),
    ).toBeFocused()
    await expect(marker).toHaveAttribute('aria-current', 'step')
    if (!(await outline.isVisible())) await menu.press('Enter')
    await expect(firstLesson).toHaveAttribute('aria-current', 'page')
    expect(activity.unexpectedOperations).toBe(0)
    await select('My Learning')
    await select('All Courses')
    await expect(list).toBeAttached()
    await expect(search).toHaveValue('ЧТЕНИЕ')
    await expect(course).toBeVisible()
    await search.fill('')
    await select('Search')
    await expect(notes).toBeVisible()
    await expect(panel.getByText('Courses: 3')).toBeVisible()
  })
  return selectOriginalChat
}

async function readPublishedSample(panel: Locator) {
  // Failure changes this readback path or product persistence, never the existing sample publication.
  await test.step('Read the already-published authored step without replacing it', async () => {
    const allCourses = panel.getByRole('button', { name: 'All Courses', exact: true })
    await allCourses.click()
    await panel.getByRole('button', { name: sampleCourseTitle, exact: true }).press('Enter')
    await panel.getByRole('button', { name: 'Content', exact: true }).press('Enter')
    await panel
      .getByRole('button', { name: '1.1 Ориентирование карты', exact: true })
      .press('Enter')
    await expect(panel.getByText(updatedSampleText, { exact: true })).toBeVisible()
    await panel.getByRole('button', { name: 'My Learning', exact: true }).press('Enter')
    await allCourses.click()
  })
}

async function checkSourceDialogAxe(dialog: Locator) {
  // Focus can arrive before the native portal finishes fading in the card and mask.
  await expect
    .poll(() =>
      dialog.evaluate((element) => {
        const mask = element.parentElement?.querySelector(':scope > [aria-hidden="true"]')
        return {
          dialog: getComputedStyle(element).opacity,
          mask: mask ? getComputedStyle(mask, '::after').opacity : null,
        }
      }),
    )
    .toEqual({ dialog: '1', mask: '1' })
  await checkAxe(dialog)
}

/**
 * Check policy on the same issued URL: the keyboard-initiated download exposes the artifact
 * but not its response headers. Attach the download observer before activating the link.
 * @param dialog - The retained source copy that issued the download link.
 */
async function checkSavedPdf(dialog: Locator) {
  const link = dialog.getByRole('link', { name: 'Download: field-notes.pdf', exact: true })
  await expect(link).toHaveAttribute('download', 'field-notes.pdf')
  const page = dialog.page()
  const href = await link.getAttribute('href')
  const origin = new URL(page.url()).origin
  const file = new URL(href ?? '', origin)
  expect(file.origin === origin).toBe(true)
  expect(file.pathname).toMatch(
    /^\/dsh-learn\/files\/f5b0d12e-bc67-4a81-b800-000000000100\/[\da-f-]+$/u,
  )
  expect(file.search + file.hash).toBe('')
  const response = await page.request.head(file.href, { maxRedirects: 0, timeout: 5000 })
  expect(response.ok()).toBe(true)
  expect(response.headers()['content-security-policy']).toBe(
    "sandbox; default-src 'none'; img-src data:; style-src 'unsafe-inline'",
  )
  const [download] = await Promise.all([
    page.waitForEvent('download', { predicate: (event) => event.url() === file.href }),
    link.press('Enter'),
  ])
  expect(download.suggestedFilename()).toBe('field-notes.pdf')
  const bytes = readFileSync(await download.path(), 'ascii')
  expect(bytes).toMatch(/^%PDF-1\.4\n/u)
  expect(bytes).toContain('(Start at the library and face north before taking the first turn.)')
  expect(bytes).toMatch(/%%EOF\n$/u)
}

/**
 * Follow the same copy through pinned-source closure and Next. Check focus at each boundary so
 * successfully rendering the destination cannot mask a lost keyboard position.
 * @param panel - The reading copy retained across source dialogs and navigation.
 */
async function checkReadingJourney(panel: Locator) {
  const page = panel.page()
  const activity = observeLearnActivity(page)
  const next = panel.getByRole('button', { name: 'Next step', exact: true })

  // Failure changes client/reading/step-material.tsx, step-source.tsx, step-image.tsx or the owned file handler.
  await test.step('Read the synthetic first step, check its pinned excerpt and obtain its saved PDF', async () => {
    await openReadingSample(panel)
    await expect(
      panel.getByText(
        'Найдите стрелку севера. Compare one street on the map with the street in front of you.',
        { exact: true },
      ),
    ).toBeVisible()
    await expect(
      panel.getByText('Дополнение модели: проверьте обходной путь.', { exact: true }),
    ).toBeVisible()
    await expect(panel.getByText('From model knowledge', { exact: true })).toBeVisible()
    const sources = panel
      .getByRole('list', { name: 'Sources', exact: true })
      .filter({ hasText: 'Удалённая памятка' })
    await expect(sources.getByRole('listitem')).toHaveText([
      'Полевые заметки: первая редакция · Version 1 · Earlier version',
      'Каталог ориентиров · Version 1',
      'Удалённая памятка · Version 1 · Source unavailable',
    ])
    await expect(sources.getByRole('button', { name: /Удалённая памятка/u })).toHaveCount(0)
    const pinned = sources.getByRole('button', {
      name: 'Полевые заметки: первая редакция · Version 1 · Earlier version',
      exact: true,
    })
    await pinned.press('Enter')
    const copy = page.getByRole('dialog', { name: 'Полевые заметки: первая редакция', exact: true })
    await expect(copy.getByRole('button', { name: 'Close source', exact: true })).toBeFocused()
    await expect(copy.getByRole('list', { name: 'Saved copy', exact: true })).toBeVisible()
    await expect(copy.getByText('Version 1 · Earlier version', { exact: true })).toBeVisible()
    await expect(copy.getByText('Страница 1', { exact: true })).toBeVisible()
    await expect(
      copy.getByText('Start at the library and face north before taking the first turn.', {
        exact: true,
      }),
    ).toBeVisible()
    await expect(copy.getByRole('link', { name: 'Open original', exact: true })).toHaveCount(0)
    await checkSourceDialogAxe(copy)
    await checkSavedPdf(copy)
    await page.keyboard.press('Escape')
    await expect(pinned).toBeFocused()

    const original = sources.getByRole('button', {
      name: 'Каталог ориентиров · Version 1',
      exact: true,
    })
    await page.keyboard.press('Tab')
    await expect(original).toBeFocused()
    await page.keyboard.press('Enter')
    const detail = page.getByRole('dialog', { name: 'Каталог ориентиров', exact: true })
    await expect(detail.getByText('Копия не включена.', { exact: true })).toBeVisible()
    await expect(detail.getByText('2026-01-03T00:00:00.000Z', { exact: true })).toBeVisible()
    const external = detail.getByRole('link', { name: 'Open original', exact: true })
    await expect(external).toHaveAccessibleDescription(
      'The original may have changed since it was read.',
    )
    await expect(external).toHaveAttribute('href', 'https://course-fixture.invalid/landmarks')
    await expect(external).toHaveAttribute('target', '_blank')
    await checkSourceDialogAxe(detail)
    await page.keyboard.press('Escape')
    await expect(original).toBeFocused()
  })

  // Failure changes client/reading/step-material.tsx or the reading and navigation owners.
  await test.step('Read the complete file-backed step and follow Next across lessons and modules', async () => {
    await next.press('Enter')
    await expect(
      panel.getByRole('button', { name: 'Step 2 of 2, text, current, not completed', exact: true }),
    ).toHaveAttribute('aria-current', 'step')
    await expect(panel.getByRole('heading', { name: 'Проверьте путь', exact: true })).toBeVisible()
    const tail = 'Финиш проверки: назовите один ориентир после последнего поворота.'
    await expect(panel.locator('.dsh-learn-step-blocks .dsh-learn-safe-markdown p')).toHaveText([
      ...longText.split('\n\n'),
      tail,
    ])
    const end = panel.getByText(tail, { exact: true })
    await end.scrollIntoViewIfNeeded()
    await expect(end).toBeInViewport()
    await expect(panel.getByText('0 of 2 steps completed', { exact: true })).toBeVisible()
    await next.press('Enter')
    await expect(panel.getByRole('heading', { name: 'Ориентиры', exact: true })).toBeFocused()
    await expect(
      panel.getByText('Назовите ориентир перед поворотом.', { exact: true }),
    ).toBeVisible()
    await expect(next).toHaveAccessibleDescription(
      'Skipped unprepared modules: Условные обозначения',
    )
    await next.press('Enter')
    await expect(panel.getByRole('heading', { name: 'Финиш', exact: true })).toBeFocused()
    await expect(
      panel.getByText('Конец маршрута. Вернитесь к программе.', { exact: true }),
    ).toBeVisible()
    await next.press('Enter')
    await expect(panel.getByRole('heading', { name: 'Course program', exact: true })).toBeFocused()
    await expect(panel.getByText('Materials 0% · Points 0 / 3', { exact: true })).toBeVisible()
    await expect(panel.getByText('Not prepared', { exact: true })).toBeVisible()
    expect(activity.unexpectedOperations).toBe(0)
    await panel.getByRole('button', { name: 'My Learning', exact: true }).press('Enter')
    await panel.getByRole('button', { name: 'All Courses', exact: true }).click()
  })
}

async function closeDsl83GetStarted(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Get started', exact: true })
  const shown = await dialog.waitFor({ timeout: 3500 }).then(
    () => true,
    () => false,
  )
  if (!shown) return
  await expect(
    dialog.getByText(
      'Sign in to your DeepSeek account or add an API Key to get started. Your projects and files are stored locally.',
      { exact: true },
    ),
    'Unexpected Get started dialog; it was not closed',
  ).toBeVisible()
  const close = dialog.getByRole('button', { name: 'Close', exact: true })
  await close.click()
  await expect(dialog).toBeHidden()
}

function dsl83WorkspaceDirectory(): string {
  const folder = join(stand, 'workspace')
  const info = lstatSync(folder)
  const uid = process.getuid?.()
  const ownPrivateDirectory = info.isDirectory() && info.uid === uid
  if (!ownPrivateDirectory || (info.mode & 0o077) !== 0)
    throw new Error('The exact owned DSL-83 workspace directory could not be verified')
  if (realpathSync(folder) !== folder)
    throw new Error('The exact owned DSL-83 workspace directory could not be verified')
  return folder
}

/**
 * Require the empty-list flow and read back its Open target before adding the owned directory;
 * a stale directory listing must not register another Workspace.
 * @param page - Browser already signed in to the owned disposable stand.
 * @param folder - Canonical, private stand directory verified by the caller.
 */
async function registerExistingDsl83Directory(page: Page, folder: string) {
  const picker = workspacePicker(page)
  await expect(picker, 'The disposable workspace picker is not available').toBeVisible()
  const directory = page.getByRole('dialog', { name: 'Select Workspace Directory', exact: true })
  await picker.click() // The native picker opens a directory dialog automatically for an empty list.
  await expect(
    directory,
    'Expected the empty-list picker; no existing entry was selected',
  ).toBeVisible()

  const editPath = directory.getByRole('button', { name: 'Edit path', exact: true })
  const input = directory.getByRole('textbox', { name: 'Edit path', exact: true })
  await editPath.click()
  await input.fill(folder)
  await input.press('Enter')
  await expect(input).toBeHidden()
  // The native editor seeds from the currently selected Open target, with a trailing slash.
  await editPath.click()
  await expect(input, 'The directory picker did not settle on the authorized path').toHaveValue(
    `${folder}/`,
  )
  await input.press('Escape')
  await expect(input).toBeHidden()
  await directory.getByRole('button', { name: 'Open', exact: true }).click()
  await expect(directory).toBeHidden()
  await expect(picker).toHaveText('workspace')
}

/**
 * Capture the native launcher before opening Learn and the selected chip afterward; panel
 * readiness alone would not prove the two distinct surfaces.
 * @param page - Browser for this Task's guarded disposable observation.
 * @param info - Private destination for the two evidence crops.
 */
async function observeDsl83TabBoundary(page: Page, info: TestInfo) {
  const folder = dsl83WorkspaceDirectory()
  await test.step('Sign in once to the verified DSL-83 stand', () =>
    signIn(page, DSL83_OBSERVATION))
  await test.step('Close only the approved Get started dialog without provider setup', () =>
    closeDsl83GetStarted(page))
  await test.step('Register only the exact existing DSL-83 directory', () =>
    registerExistingDsl83Directory(page, folder))
  const sidebar = page.locator('[data-sidebar-right-panel]:visible')
  const entry = sidebar.getByRole('button', { name: /^DSH Learn(?:$|\s)/u })
  const title = page.locator('[data-dockkit-tab-title]').filter({ hasText: /^DSH Learn$/u })
  const chip = sidebar.getByRole('tab').filter({ has: title })
  await test.step('Observe the native Learn launcher before opening its tab', async () => {
    try {
      const expand = page.getByRole('button', {
        name: /^(?:Open right sidebar|Открыть правую боковую панель)$/u,
      })
      const collapsed = await expand.waitFor({ timeout: 2500 }).then(
        () => true,
        () => false,
      )
      if (collapsed) await expand.click()
      await expect(chip).toHaveCount(0)
      await expect(entry).toBeVisible()
      await entry.screenshot({ path: info.outputPath('dsl83-launcher.png'), scale: 'css' })
    } catch {
      throw new Error('The native Learn launcher could not be observed with its tab closed')
    }
  })
  await test.step('Open Learn from its launcher and observe the native selected tab', async () => {
    try {
      await entry.click()
      await expect(chip).toBeVisible()
      await expect(chip).toHaveAttribute('aria-selected', 'true')
      await chip.screenshot({ path: info.outputPath('dsl83-open-tab.png'), scale: 'css' })
    } catch {
      throw new Error('The native Learn tab could not be observed as selected')
    }
  })
}

function ordinaryMode() {
  const change = process.env.DSH_LEARN_STEP6_CHANGE_SAMPLE === '1'
  const phase = process.env.DSH_LEARN_STEP6_CONTINUE_READING
  if (phase === DSL83_OBSERVATION) {
    if (change) throw new Error('Choose DSL-83 observation without sample change')
    return DSL83_OBSERVATION
  }
  const readOnly = phase === '1' || phase === 'appearance'
  if (change && readOnly) throw new Error('Choose either sample change or reading continuation')
  if (change) return 'change'
  if (phase === '1') return 'continue'
  if (phase === 'appearance') return 'appearance'
  return 'default'
}

async function checkInstalledAppearance(
  panel: Locator,
  info: TestInfo,
  theme: 'base' | 'claude',
  mode: ReturnType<typeof ordinaryMode>,
) {
  if (mode === 'default' || mode === 'change') {
    await checkLibraryAppearance(panel, info, theme, mode === 'change')
  }
  if (mode !== 'default') await checkTextStepAppearance(panel, info, theme, mode === 'appearance')
}

test('replaces the placeholder with the ready DSH Learn library', ({ page }, info) => {
  const mode = ordinaryMode()
  return mode === DSL83_OBSERVATION
    ? observeDsl83TabBoundary(page, info)
    : checkReadyLibrary(page, info, mode)
})

/**
 * Keep the established library scenario separate from the DSL-83 observation. Continuation modes
 * reuse the existing workspace and check that native navigation does not add Learn operations.
 * @param page - Browser for the ordinary disposable library scenario.
 * @param info - Private destination for the library scenario's evidence.
 * @param mode - Selects the normal flow, sample edit, or read-only continuation.
 */
async function checkReadyLibrary(
  page: Page,
  info: TestInfo,
  mode: Exclude<ReturnType<typeof ordinaryMode>, typeof DSL83_OBSERVATION>,
) {
  const readOnly = ['continue', 'appearance'].includes(mode)
  const continuationActivity = readOnly ? observeLearnActivity(page) : undefined
  const otherWorkspace = 'library-second-chat'
  const plugins = page.getByRole('button', { name: 'Plugins', exact: true })
  const toggle = page.locator('[data-plugin-package="dsh-claude-style"]').getByRole('switch')
  const skin = page.locator('body[data-dsh-claude-style]')
  const requiredPort = readOnly ? '43180' : undefined
  await test.step('Sign in to the disposable stand', () => signIn(page, false, requiredPort))
  await test.step('Open DSH Learn from the native sidebar', async () => {
    await clickIfVisible(page, 'Continue')
    await clickIfVisible(page, 'Close')
    if (mode === 'change') {
      await test.step('Establish the disabled theme baseline', async () => {
        await plugins.click()
        await expect(toggle).toBeEnabled()
        if (await toggle.isChecked()) await toggle.click()
        await expect(toggle).not.toBeChecked()
        await expect(skin).toHaveCount(0)
        // The sidebar brand shares this accessible name; use the labeled action instead.
        await page
          .getByRole('button', { name: 'New session', exact: true })
          .getByText('New Session', { exact: true })
          .click()
      })
    }
    if (readOnly) {
      const current = await workspacePicker(page).textContent()
      if (current?.trim() !== 'workspace') await selectWorkspace(page, 'workspace')
    } else await addWorkspace(page, join(stand, 'workspace'), 'workspace')
    await clickIfVisible(page, 'Close')
    await openLibrary(page)
  })
  const panel = page.locator(`${panelSelector}:visible`)
  const ready = panel.locator('[data-dsh-learn-list="ready"]')
  await expect(ready).toBeAttached()

  let restoreChat: (() => Promise<void>) | undefined
  if (mode === 'change') {
    mkdirSync(join(stand, 'workspace', otherWorkspace), { mode: 0o700 })
    restoreChat = await checkSampleLibrary(page, info, otherWorkspace)
  } else if (continuationActivity) {
    const { selectOriginalChat } = await trackNativeChat(page)
    restoreChat = selectOriginalChat
    if (mode === 'continue') await readPublishedSample(panel)
    else await panel.getByRole('button', { name: 'All Courses', exact: true }).click()
    expect(continuationActivity.unexpectedOperations).toBe(0)
  }
  await page.addScriptTag({ content: axe.source })
  await expect(skin).toHaveCount(0)
  if (mode === 'change' || mode === 'continue') await checkReadingJourney(panel)
  await checkInstalledAppearance(panel, info, 'base', mode)
  if (restoreChat !== undefined) {
    const selectOriginalChat = restoreChat
    await test.step('Use the preinstalled theme in the same disposable profile, then restore it', async () => {
      const shortWait = { timeout: 5000 }
      const restoreTheme = () =>
        test.step('Restore the disabled theme and remove the Claude skin', async () => {
          if (!(await toggle.isVisible())) await plugins.click(shortWait)
          await expect(toggle).toBeEnabled(shortWait)
          if (await toggle.isChecked(shortWait)) await toggle.click(shortWait)
          await expect(toggle).not.toBeChecked(shortWait)
          await expect(skin).toHaveCount(0, shortWait)
        })

      await test.step('Open Plugins and find the disabled Claude switch', async () => {
        await plugins.click(shortWait)
        await expect(toggle).toBeEnabled(shortWait)
        await expect(toggle).not.toBeChecked(shortWait)
      })
      try {
        await test.step('Enable Claude and confirm the native switch is checked', async () => {
          await toggle.click(shortWait)
          await expect(toggle).toBeChecked(shortWait)
        })
        await test.step('Confirm the actual Claude skin is applied', async () => {
          await expect(skin).toBeAttached(shortWait)
        })
        await test.step('Return to the original native chat', selectOriginalChat)
        await test.step('Reopen the original Learn panel and confirm its ready list', async () => {
          await openLibrary(page)
          await expect(panel.getByRole('heading', { name: 'All Courses' })).toBeVisible(shortWait)
          await expect(ready).toBeAttached(shortWait)
        })
        await checkInstalledAppearance(panel, info, 'claude', mode)
      } catch (error) {
        try {
          await restoreTheme()
        } catch (cleanupError) {
          const privateValues = observations.get(page)?.privateValues ?? []
          await info
            .attach('theme-restoration-error', {
              body: browserErrorDetail(cleanupError, privateValues),
              contentType: 'text/plain',
            })
            .catch(() => undefined)
        }
        throw error
      }
      await restoreTheme()
    })
  }
  if (continuationActivity) expect(continuationActivity.unexpectedOperations).toBe(0)
}

/**
 * An advertised entry alone proves nothing: map the script that loaded back to installed bytes.
 * @param page - Browser page with its script-load observer installed before navigation.
 * @returns Evidence that distinguishes missing metadata, missing loads and mismatched bundle bytes.
 */
async function loadedFixture(page: Page) {
  const expected = readFileSync(
    join(stand, 'dsh-home', 'profiles', 'web', 'node_modules', fixture, 'lib', 'client.js'),
    'utf8',
  )
  return await page.evaluate(
    async ({ id, expected }) => {
      const graph = window.__DSH_BOOT__
      if (!graph) return { advertised: false }
      const entry = graph.entries.find((row) => row.id === id)
      const batch = graph.batches.find((row) => row.entries.includes(id))
      const observed = (ref: string) => {
        const url = new URL(ref, document.baseURI)
        let loaded = window.__fixtureScriptLoads.has(url.href)
        if (!loaded) {
          const timings = performance.getEntriesByName(url.href)
          loaded = timings.some(
            (timing) => (timing as PerformanceResourceTiming).initiatorType === 'script',
          )
        }
        return url.origin === location.origin && loaded ? url : undefined
      }
      if (!entry) return { advertised: false }
      function selectedScript() {
        if (batch) {
          const combo = observed(batch.url)
          if (combo) return { script: combo, sectionIndex: batch.entries.indexOf(id) }
        }
        return { script: entry ? observed(entry.url) : undefined, sectionIndex: 0 }
      }
      const { script, sectionIndex } = selectedScript()
      if (!script) return { advertised: true, scriptLoaded: false }
      try {
        const fetchText = async (url: URL) => {
          if (url.origin !== location.origin) throw new Error()
          const response = await fetch(url, { redirect: 'error' })
          if (!response.ok) throw new Error()
          return await response.text()
        }
        const text = await fetchText(script)
        const trailer = '//# sourceMappingURL='
        const mapName = text.trimEnd().split('\n').at(-1)
        if (!mapName?.startsWith(trailer)) return { mapAdvertised: false }
        const map = JSON.parse(await fetchText(new URL(mapName.slice(trailer.length), script))) as {
          sections: SourceSection[]
        }
        const section = map.sections[sectionIndex]
        if (!section) return { indexedSection: false }
        const { line, column } = section.offset
        const content = text.split('\n').slice(line).join('\n').slice(column)
        return {
          advertised: true,
          scriptLoaded: true,
          sourceIdentity:
            section.map.sources.length === 1 &&
            section.map.sources[0] === `/plugins/${id}/client.js`,
          mappedBytes:
            section.map.sourcesContent.length === 1 && section.map.sourcesContent[0] === expected,
          servedBytes: content.startsWith(`${expected};\n`),
        }
      } catch {
        return { advertised: true, scriptLoaded: true, mapRead: false }
      }
    },
    { id: fixture, expected },
  )
}

test('exercises the native RPC fixture through two physical reconnects and withdrawal', async ({
  page,
  request,
}, info) => {
  const status = () => page.evaluate(() => window.__dshLearnRpcFixture?.status())
  const evidence: Record<string, unknown> = {}
  const record = (stage: string, value: unknown) => {
    evidence[stage] = value
    writeFileSync(info.outputPath('rpc-results.json'), JSON.stringify(evidence, null, 2), {
      mode: 0o600,
    })
  }
  await test.step('Anonymous request gets HTTP 401', async () => {
    const response = await request.get(`${fixtureOrigin}/api`, { maxRedirects: 0 })
    record('anonymousStatus', response.status())
    expect(response.status()).toBe(HTTP_UNAUTHORIZED)
  })

  await page.addInitScript(() => {
    window.__fixtureScriptLoads = new Set()
    document.addEventListener(
      'load',
      ({ target }) => {
        if (target instanceof HTMLScriptElement && target.src)
          window.__fixtureScriptLoads.add(target.src)
      },
      true,
    )
  })
  let opened = 0
  let closed = 0
  page.on('websocket', (socket) => {
    if (new URL(socket.url()).pathname !== '/api/remote.mux') return
    opened++
    socket.once('close', () => {
      closed++
    })
  })

  await test.step('Sign in and wait for native registration and readiness', async () => {
    await signIn(page, true)
    await expect.poll(status).toMatchObject({ registered: true, attempts: [], handled: [] })
    await expect.poll(async () => (await status())?.generation ?? 0).toBeGreaterThan(0)
    record('ready', await status())
  })
  await test.step('Verify the loaded graph and exact indexed fixture bytes', async () => {
    const artifact = await loadedFixture(page)
    record('artifact', artifact)
    expect(artifact).toEqual({
      advertised: true,
      scriptLoaded: true,
      sourceIdentity: true,
      mappedBytes: true,
      servedBytes: true,
    })
  })
  await test.step('Check typed unary success, typed details and malformed input', async () => {
    const unary = await page.evaluate(() => window.__dshLearnRpcFixture?.unary())
    record('unary', unary)
    expect(unary).toEqual({ echo: true, failure: true, malformed: true })
  })

  for (const cursor of [0, 1, 2]) {
    await test.step(`Consume from cursor ${String(cursor)}`, async () => {
      expect(await page.evaluate(() => window.__dshLearnRpcFixture?.startWatch())).toBe(true)
      const final = cursor === 2
      await expect
        .poll(status)
        .toMatchObject({ handled: final ? [1, 2, 3, 4] : [1, 2].slice(0, cursor + 1) })
      await expect
        .poll(async () => (await status())?.attempts.at(-1))
        .toMatchObject({
          cursor,
          outcome: final ? 'complete' : 'running',
          breakRequested: false,
        })
      record(`watch-${String(cursor)}`, await status())
    })
    if (cursor === 2) break
    await test.step(`Replace the physical carrier after item ${String(cursor + 1)}`, async () => {
      const generation = (await status())?.generation ?? 0
      const before = { opened, closed }
      expect(await page.evaluate(() => window.__dshLearnRpcFixture?.breakCarrier())).toBe(true)
      await expect
        .poll(async () => (await status())?.attempts.at(-1))
        .toEqual({
          cursor,
          generation,
          outcome: 'gateway/carrier-lost',
          breakRequested: true,
        })
      await expect.poll(async () => (await status())?.generation ?? 0).toBeGreaterThan(generation)
      await expect
        .poll(() => ({ opened, closed }))
        .toEqual({ opened: before.opened + 1, closed: before.closed + 1 })
      expect((await status())?.handled).toEqual([1, 2].slice(0, cursor + 1))
      record(`break-${String(cursor)}`, { before, opened, closed, status: await status() })
    })
  }
  const summary = await status()
  expect(summary?.attempts.map(({ cursor }) => cursor)).toEqual([0, 1, 2])
  expect(new Set(summary?.attempts.map(({ generation }) => generation)).size).toBe(3)
  expect(summary?.attempts.filter(({ breakRequested }) => breakRequested)).toHaveLength(2)

  await test.step('Disable only the fixture from Plugins without reloading', async () => {
    await clickIfVisible(page, 'Continue')
    await clickIfVisible(page, 'Close')
    await page.getByRole('button', { name: 'Plugins', exact: true }).click()
    const toggle = page.getByRole('switch', { name: `Enable ${fixture}`, exact: true })
    await expect(toggle).toBeChecked()
    await toggle.click()
    await expect(toggle).not.toBeChecked()
    await expect.poll(async () => (await status())?.registered).toBe(false)
    const withdrawal = await page.evaluate(() => window.__dshLearnRpcFixture?.withdrawal())
    record('withdrawal', withdrawal)
    expect(withdrawal).toEqual({ namespaceAbsent: true, client: true, host: true })
  })
})
