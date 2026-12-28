/// <reference lib="dom" />
import { execFileSync } from 'node:child_process'
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import {
  expect,
  type Locator,
  type Page,
  type Request,
  test,
  type TestInfo,
} from '@playwright/test'
import axe from 'axe-core'

import {
  browserErrorDetail,
  prepareDsl83Observation,
  redactBrowserDetail,
  redactStandEvidence,
} from '../../scripts/stand/browser-safety.ts'
import { RUSSIAN_READING_SAMPLE } from '../../scripts/stand/layout.ts'
import { ownsSampleProcess, readSampleState } from '../../scripts/stand/sample-course-command.ts'
import { selectFixtureOrigin } from '../fixtures/rpc/packages/rpc-fixture/src/client/stand-origin.ts'
import {
  readingCourseKeys,
  readingCourseSlot,
  readingLessonSlot,
  readingModuleSlot,
  readingRecordId,
} from '../fixtures/sample-course/russian-reading-data.ts'
import { longText, sampleCourse } from '../fixtures/sample-course/sample.ts'
import {
  checkAxe,
  checkContrast,
  checkLibraryAppearance,
  resizePane,
  sampleCourseTitle,
  sampleReading,
  tabTo,
  transitionFrame,
} from './library-appearance.ts'
import { confirmSampleChange } from './library-fixture-change.ts'
import {
  controlNextRead,
  nativeRows,
  projectRussianLibrary,
  responseField,
  unaryAddress,
} from './russian-reading-route.ts'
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

type LearnRead = 'listCourses' | 'getCourse' | 'getProgram' | 'getStep'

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
 * @param matchRequest - Optional fixture-address condition for the selected operation.
 * @returns The successful RPC value for the caller's independent assertions.
 */
async function observeLearnRead(
  page: Page,
  operation: LearnRead,
  signal: AbortSignal,
  matchRequest: (request: Request) => boolean = () => true,
) {
  const origin = new URL(page.url()).origin
  const observed = await page
    .waitForResponse(
      (reply) => {
        const url = reply.url()
        const request = reply.request()
        if (!isLearnRead(url, request.method(), operation)) return false
        if (new URL(url).origin !== origin) return false
        return matchRequest(request)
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

async function observeDuring(
  page: Page,
  operation: LearnRead,
  action: () => Promise<void>,
  matchRequest?: (request: Request) => boolean,
) {
  const observation = new AbortController()
  try {
    const [value] = await Promise.all([
      observeLearnRead(page, operation, observation.signal, matchRequest),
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
 * @param page - Browser whose sign-in must bind to the verified isolated stand.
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

const russianCourseSlot = readingCourseSlot(readingCourseKeys.python)
const russianLessonSlot = readingLessonSlot(readingModuleSlot(russianCourseSlot, 2), 1)
const russianCourseId = readingRecordId(russianCourseSlot)
const russianNext = { courseId: russianCourseId, stepId: readingRecordId(russianLessonSlot + 2) }
const russianTitle = 'Python: от основ к практике'
const sqlTitle = 'SQL: выборка и анализ данных'

function russianJourney(panel: Locator) {
  return {
    all: panel.getByRole('button', { name: 'All Courses', exact: true }),
    back: panel.getByRole('button', { name: 'Back to Courses', exact: true }),
    home: panel.getByRole('button', { name: 'My Learning', exact: true }),
    course: panel.getByRole('button', { name: russianTitle, exact: true }),
    sql: panel.getByRole('button', { name: sqlTitle, exact: true }),
    topics: panel.getByRole('heading', { name: 'Course Topics', exact: true }),
    program: panel.getByRole('button', { name: 'Content', exact: true }),
    lesson: panel.getByRole('button', { name: '2.1 Введение в асинхронность', exact: true }),
    first: panel.getByRole('heading', { name: 'Зачем нужна асинхронность', exact: true }),
    second: panel.getByRole('heading', { name: 'Три независимых ожидания', exact: true }),
  }
}

/**
 * Read the three native All Courses pages before any routing; only their exact fixture rows can
 * later contribute to the separate visual projections.
 * @param panel - The authenticated Learn pane, starting at My Learning.
 * @param info - Private destination for the independent native readback.
 * @returns Observed rows in the Host's library order.
 */
async function observeRussianLibrary(panel: Locator, info: TestInfo) {
  const { all } = russianJourney(panel)
  const pager = panel.getByRole('navigation', { name: 'Course pages' })
  const page = panel.page()
  const rows = []
  const pages = []
  for (const offset of [0, 5, 10]) {
    const advance = offset === 0 ? all : pager.getByRole('button', { name: 'Next page' })
    const value = await observeDuring(
      page,
      'listCourses',
      () => advance.click(),
      (request) => {
        const input = unaryAddress(request, 'listCourses')?.input
        return (
          responseField(input, 'offset') === offset && responseField(input, 'section') === undefined
        )
      },
    )
    const items = nativeRows(value)
    pages.push({
      offset: responseField(value, 'offset'),
      total: responseField(value, 'total'),
      count: items.length,
    })
    rows.push(...items)
  }
  expect(pages).toEqual([
    { offset: 0, total: 13, count: 5 },
    { offset: 5, total: 13, count: 5 },
    { offset: 10, total: 13, count: 3 },
  ])
  expect(rows[0]).toMatchObject({
    title: 'Python: от основ к практике',
    courseId: russianCourseId,
    lastActivityAt: null,
    metrics: { progressPercent: 0, score: 0, maxScore: 100 },
  })
  await info.attach('russian-native-library-readback', {
    contentType: 'application/json',
    body: JSON.stringify({ pages, python: { progress: 0, score: 0, activity: null } }),
  })
  await expect(pager.getByRole('button', { name: 'Next page' })).toBeDisabled()
  await transitionFrame(panel, info, 'russian-native-last-page-next-disabled')
  await pager.getByRole('button', { name: 'Page 1', exact: true }).click()
  await expect(russianJourney(panel).course).toBeVisible()
  return rows
}

/**
 * Observe even a transient placeholder without using a sleep or altering the presentation clock.
 * @param panel - The current Learn pane.
 * @param open - Native action and destination-ready checks.
 * @returns Whether any skeleton was inserted during the ordinary read.
 */
async function sawRussianSkeleton(panel: Locator, open: () => Promise<void>) {
  const watch = await panel.evaluateHandle((node) => {
    let seen = false
    const collect = (records: MutationRecord[]) => {
      for (const { addedNodes } of records) {
        for (const added of addedNodes) {
          if (
            added instanceof Element &&
            (added.matches('[data-dsh-learn-skeleton]') ||
              added.querySelector('[data-dsh-learn-skeleton]'))
          )
            seen = true
        }
      }
    }
    const observer = new MutationObserver(collect)
    observer.observe(node, { childList: true, subtree: true })
    return () => {
      collect(observer.takeRecords())
      observer.disconnect()
      return seen
    }
  })
  let seen: boolean
  try {
    await open()
  } finally {
    // Disconnect before throwing a failed action so no observer survives the scoped check.
    seen = await watch.evaluate((stop) => stop())
    await watch.dispose()
  }
  return seen
}

/**
 * The ordinary native library-to-lesson chain also exercises scrolled Back with keyboard focus.
 * @param panel - The fixture's visible All Courses page on its first page.
 * @param info - Private transition frames and geometry.
 */
async function openRussianLesson(panel: Locator, info: TestInfo) {
  const { back, course, first, lesson, program, sql, topics } = russianJourney(panel)
  await sql.scrollIntoViewIfNeeded()
  // Deliberately start from a nonzero offset while the SQL row is still usable.
  await panel.evaluate((node) => {
    node.scrollTop = 120
  })
  const origin = await transitionFrame(panel, info, 'russian-native-scrolled-origin')
  expect(origin.scroll).toBeGreaterThan(0)
  await sql.press('Enter')
  await expect(panel.getByRole('heading', { name: sqlTitle, exact: true })).toBeVisible()
  await transitionFrame(panel, info, 'russian-native-about-keyboard')
  await back.press('Enter')
  await expect(sql).toBeFocused()
  await expect(sql).toHaveCSS('outline-style', 'solid')
  const returned = await transitionFrame(panel, info, 'russian-native-scrolled-return')
  expect(returned.scroll).toBeCloseTo(origin.scroll, 0)
  expect(returned.content).toEqual(origin.content)

  await course.click()
  await expect(topics).toBeVisible()
  const about = await transitionFrame(panel, info, 'russian-native-about-pointer')
  expect(about.focus.visible).toBe(false)
  const flashed = await sawRussianSkeleton(panel, async () => {
    await program.press('Enter')
    await expect(lesson).toBeVisible()
  })
  expect(flashed, 'The ordinary program read must not flash a placeholder').toBe(false)
  await transitionFrame(panel, info, 'russian-native-program')
  await lesson.press('Enter')
  await expect(first).toBeVisible()
  const menu = panel.getByRole('button', { name: 'Course outline', exact: true })
  const expanded = await menu.getAttribute('aria-expanded')
  await menu.dblclick()
  await expect(menu).toHaveAttribute('aria-expanded', expanded ?? 'false')
  await expect(first).toBeVisible()
  await checkRussianMarker(panel, info)
}

/**
 * For the delayed target, switch away before releasing the genuine native reply. Then address
 * exactly the same Next request with one typed refusal and verify the unmodified retry.
 * @param panel - Current Russian reading lesson, with the first step confirmed.
 * @param info - Evidence output for the controlled states, separate from ordinary native reads.
 */
async function checkRussianNext(panel: Locator, info: TestInfo) {
  const page = panel.page()
  const { all, back, course, first, home, lesson, program, second, sql, topics } =
    russianJourney(panel)
  const next = panel.getByRole('button', { name: 'Next step', exact: true })
  const skeleton = panel.locator('[data-dsh-learn-skeleton="material"]')
  const current = panel.getByRole('button', { name: /^Step 2 of 6, /u })
  const retry = panel.getByRole('button', { name: 'Retry loading', exact: true })
  const quiet = async () => {
    await expect(first).toHaveCount(0)
    await expect(next).toHaveCount(0)
    await expect(panel.getByRole('button', { name: /^(Mark|Quote)\b/u })).toHaveCount(0)
  }
  assertProduct2Stand()
  const control = await controlNextRead(page, russianNext)
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await transitionFrame(panel, info, 'russian-controlled-next-before')
    await next.click()
    await expect.poll(() => control.state.held).toBe(1)
    await expect(panel.locator('[data-dsh-learn-skeleton]')).toHaveCount(1)
    await expect(skeleton).toBeVisible()
    await expect(skeleton.locator('span').first()).toHaveCSS('animation-name', 'none')
    await quiet()
    const pending = await transitionFrame(
      panel,
      info,
      'russian-controlled-next-pending-reduced-motion',
    )
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(skeleton.locator('span').first()).not.toHaveCSS('animation-name', 'none')
    await transitionFrame(panel, info, 'russian-controlled-next-pending-shimmer')
    await home.press('Enter')
    await all.click()
    await sql.press('Enter')
    const switchedHeading = panel.getByRole('heading', { name: sqlTitle, exact: true })
    await expect(switchedHeading).toBeVisible()
    await expect(topics).toBeVisible()
    await control.release()
    await expect(switchedHeading).toBeVisible()
    await expect(second).toHaveCount(0)
    await transitionFrame(panel, info, 'russian-controlled-back-switch-after-release')

    await back.press('Enter')
    await course.press('Enter')
    await program.press('Enter')
    await lesson.press('Enter')
    await expect(first).toBeVisible()
    control.refuseNext()
    await next.press('Enter')
    await expect(panel.getByRole('alert')).toContainText('Could not load the step')
    await expect(current).toHaveAttribute('aria-current', 'step')
    await quiet()
    const failed = await transitionFrame(panel, info, 'russian-controlled-next-refused')
    expect(failed.content?.x).toBe(pending.content?.x)
    expect(failed.header?.width).toBe(pending.header?.width)
    const reply = await observeDuring(
      page,
      'getStep',
      () => retry.press('Enter'),
      (request) => {
        const input = unaryAddress(request, 'getStep')?.input
        return (
          responseField(input, 'courseId') === russianNext.courseId &&
          responseField(input, 'stepId') === russianNext.stepId
        )
      },
    )
    expect(responseField(reply, 'stepId')).toBe(russianNext.stepId)
    await expect(second).toBeVisible()
    await expect(current).toHaveAttribute('aria-current', 'step')
    await transitionFrame(panel, info, 'russian-controlled-next-native-retry')
    expect(control.state).toMatchObject({ held: 1, refused: 1, released: 1 })
    await info.attach('russian-controlled-next-receipt', {
      body: JSON.stringify(control.state),
      contentType: 'application/json',
    })
  } finally {
    await control.close()
  }
}

/**
 * Record a real invalidation while the Russian material remains open. The existing change
 * command edits only the legacy fixture and cannot be used to fake a mutation of this lesson.
 * @param panel - Russian lesson after the exact native retry.
 * @param info - Private destination for the existing fixture command's receipt.
 */
async function observeRussianChange(panel: Locator, info: TestInfo) {
  const page = panel.page()
  const privateValues = observations.get(page)?.privateValues ?? []
  const before = await transitionFrame(panel, info, 'russian-native-before-fixture-change')
  await observeDuring(page, 'listCourses', () => confirmSampleChange(info, privateValues))
  await expect(russianJourney(panel).second).toBeVisible()
  const after = await transitionFrame(panel, info, 'russian-native-after-fixture-change')
  expect(after).toEqual(before)
}

/**
 * Synthetic visuals use only previously observed fixture rows and leave the native evidence intact.
 * @param panel - The same page after the unmodified journey and real invalidation.
 * @param info - Private output for synthetic frames.
 * @param rows - Real library rows witnessed before interception.
 */
async function captureRussianProjection(
  panel: Locator,
  info: TestInfo,
  rows: ReturnType<typeof nativeRows>,
) {
  const { home, all } = russianJourney(panel)
  assertProduct2Stand()
  const { close, projected } = await projectRussianLibrary(panel.page(), rows)
  try {
    await home.click()
    const recent = panel.getByRole('list', { name: 'Recent courses' })
    await expect(recent.getByText('Materials: 16%', { exact: true })).toBeVisible()
    await expect(recent.getByText('Points: 18 of 100', { exact: true })).toBeVisible()
    await expect(
      recent.getByText('Completed 2 of 6 steps in the lesson', { exact: true }),
    ).toBeVisible()
    await transitionFrame(panel, info, 'russian-synthetic-recent-progress')
    await panel.getByRole('button', { name: 'Completed', exact: true }).click()
    await expect(
      panel.getByRole('button', { name: 'Введение в Python: первые программы', exact: true }),
    ).toBeVisible()
    await expect(
      panel.getByRole('button', { name: 'Основы командной строки', exact: true }),
    ).toBeVisible()
    await expect(panel.getByText('Courses: 2', { exact: true })).toBeVisible()
    await transitionFrame(panel, info, 'russian-synthetic-completed')
    expect(projected).toEqual({ recent: 1, completed: 1 })
    await all.click()
  } finally {
    await close()
  }
}

/**
 * Check the selected marker's paint with real pointer input; pressing the already-current marker
 * cannot leave the lesson or mutate progress. The keyboard frame is recorded separately.
 * @param panel - Current Russian reading pane.
 * @param info - Private destination for the two input-modality frames.
 */
async function checkRussianMarker(panel: Locator, info: TestInfo) {
  const marker = panel.getByRole('button', { name: /^Step 1 of 6, /u })
  const paint = () => marker.evaluate((node) => getComputedStyle(node).backgroundColor)
  await expect(marker).toHaveAttribute('aria-current', 'step')
  const rest = await paint()
  await marker.hover()
  await expect.poll(paint).not.toBe(rest)
  const hovered = await paint()
  const box = await marker.boundingBox()
  const mouse = panel.page().mouse
  await mouse.down()
  try {
    await expect.poll(paint).not.toBe(hovered)
    expect(await marker.boundingBox()).toEqual(box)
    await transitionFrame(panel, info, 'russian-native-marker-pointer-pressed')
  } finally {
    await mouse.up()
  }
  expect(await marker.evaluate((node) => node.matches(':focus-visible'))).toBe(false)
  await marker.press('Enter')
  await expect(marker).toBeFocused()
  await checkContrast(panel, 'marker')
  await transitionFrame(panel, info, 'russian-native-marker-keyboard-focus')
}

/**
 * Reuse the native width and accessibility drivers on the changed surfaces. Catch geometric
 * drift at 1440 separately from board comparison, which belongs to the design reviewer.
 * @param panel - Actual Learn panel, on All Courses.
 * @param info - Private appearance evidence destination.
 * @param theme - The verified installed skin, not an assumed theme name.
 */
async function checkRussianAppearance(panel: Locator, info: TestInfo, theme: 'base' | 'claude') {
  const { all, course, first, home, lesson, topics } = russianJourney(panel)
  const page = panel.page()
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  const search = panel.getByRole('textbox', { name: 'Search by course title' })
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    const widths = theme === 'base' && scheme === 'light' ? [300, 480, 640, 1440] : [640]
    for (const width of widths) {
      const suffix = `russian-native-${theme}-${scheme}-${String(width)}`
      expect(await resizePane(panel, splitter, width)).toBe(width)
      await all.press('Tab')
      await expect(search).toBeFocused()
      await checkContrast(panel)
      await checkAxe(panel)
      await search.blur()
      const library = await transitionFrame(panel, info, `${suffix}-library`)
      await course.press('Enter')
      await expect(topics).toBeVisible()
      const action = panel.getByRole('button', { name: 'Course Content', exact: true })
      const about = await transitionFrame(panel, info, `${suffix}-about`)
      await tabTo(panel, action)
      await checkContrast(panel, 'about')
      await checkAxe(panel)
      await action.press('Enter')
      await expect(lesson).toBeVisible()
      const program = await transitionFrame(panel, info, `${suffix}-program`)
      if (width === 1440) {
        expect(about.content?.x).toBe(library.content?.x)
        expect(program.content?.x).toBe(library.content?.x)
      }
      await tabTo(panel, lesson)
      await checkContrast(panel, 'program')
      await checkAxe(panel)
      await lesson.press('Enter')
      await expect(first).toBeVisible()
      await transitionFrame(panel, info, `${suffix}-lesson`)
      await tabTo(panel, panel.getByRole('button', { name: 'Next step', exact: true }))
      await checkContrast(panel, 'reading')
      await checkAxe(panel, { reading: true })
      await home.press('Enter')
      await all.click()
      await expect(course).toBeVisible()
    }
  }
}

/**
 * Bind the explicit variant to the existing owned stand and complete native coverage before
 * registering the separate projection. Use the existing theme lifecycle, never install a skin.
 * @param page - The placeholder-selected Playwright page.
 * @param info - Private per-run evidence.
 */
async function checkRussianReading(page: Page, info: TestInfo) {
  assertProduct2Stand()
  await signIn(page, 'product-2')
  await clickIfVisible(page, 'Continue')
  await clickIfVisible(page, 'Close')
  await addWorkspace(page, join(stand, 'workspace'), 'workspace')
  await clickIfVisible(page, 'Close')
  await openLibrary(page)
  const panel = page.locator(`${panelSelector}:visible`)
  const { selectOriginalChat } = await trackNativeChat(page)
  const activity = observeLearnActivity(page)
  const original = await panel.boundingBox()
  const viewport = page.viewportSize()
  if (!original || !viewport) throw new Error('Cannot measure the installed Learn pane')
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  await page.addScriptTag({ content: axe.source })
  await expect(page.locator('body[data-dsh-claude-style]')).toHaveCount(0)
  await page.emulateMedia({ colorScheme: 'light' })
  await page.setViewportSize({ width: 2300, height: 640 })
  try {
    expect(await resizePane(panel, splitter, 640)).toBe(640)
    const rows = await test.step('Observe unmodified Russian library pages', () =>
      observeRussianLibrary(panel, info))
    await test.step('Read Russian course and restore scrolled Back with keyboard', () =>
      openRussianLesson(panel, info))
    await test.step('Hold an acknowledged Next read, switch, then refuse and retry exactly Next', () =>
      checkRussianNext(panel, info))
    await test.step('Keep the open Russian lesson after the real fixture change', () =>
      observeRussianChange(panel, info))
    const marker = panel.getByRole('button', { name: /^Step 2 of 6, /u })
    await marker.press('Enter')
    await expect(marker).toBeFocused()
    const wide = await transitionFrame(panel, info, 'russian-native-before-resize')
    expect(await resizePane(panel, splitter, 480)).toBe(480)
    await expect(marker).toBeFocused()
    await expect(russianJourney(panel).second).toBeVisible()
    const narrow = await transitionFrame(panel, info, 'russian-native-after-resize')
    expect(narrow.width).toBeLessThan(wide.width)
    await test.step('Project witnessed Russian rows for recent progress and Completed only', () =>
      captureRussianProjection(panel, info, rows))
    await test.step('Check base appearance of the Russian reading surfaces', () =>
      checkRussianAppearance(panel, info, 'base'))
    await withInstalledClaude(
      page,
      info,
      selectOriginalChat,
      async () => {
        await openLibrary(page)
        await expect(russianJourney(panel).course).toBeVisible()
        await checkRussianAppearance(panel, info, 'claude')
      },
      true,
    )
    expect(activity.unexpectedOperations).toBe(0)
  } finally {
    await page.emulateMedia({ colorScheme: null, reducedMotion: null })
    try {
      await resizePane(panel, splitter, original.width)
    } finally {
      await page.setViewportSize(viewport)
    }
  }
}

function ordinaryMode() {
  const change = process.env.DSH_LEARN_STEP6_CHANGE_SAMPLE === '1'
  const phase = process.env.DSH_LEARN_STEP6_CONTINUE_READING
  const readOnly = ['1', 'appearance', DSL83_OBSERVATION, RUSSIAN_READING_SAMPLE].includes(
    phase ?? '',
  )
  if (change && readOnly) throw new Error('Choose either sample change or reading continuation')
  if (change) return 'change'
  if (phase === DSL83_OBSERVATION || phase === RUSSIAN_READING_SAMPLE) return phase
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
  if (mode === RUSSIAN_READING_SAMPLE) {
    test.setTimeout(240_000)
    return checkRussianReading(page, info)
  }
  return mode === DSL83_OBSERVATION
    ? observeDsl83TabBoundary(page, info)
    : checkReadyLibrary(page, info, mode)
})

/**
 * Continuation modes reuse the existing workspace and observe Learn operations from the start;
 * attaching the observer later could miss an unexpected call during native navigation.
 * @param page - Browser for the ordinary disposable library scenario.
 * @param info - Private destination for the library scenario's evidence.
 * @param mode - Selects the normal flow, sample edit, or read-only continuation.
 */
async function checkReadyLibrary(
  page: Page,
  info: TestInfo,
  mode: Exclude<
    ReturnType<typeof ordinaryMode>,
    typeof DSL83_OBSERVATION | typeof RUSSIAN_READING_SAMPLE
  >,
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
    await withInstalledClaude(page, info, restoreChat, async () => {
      await openLibrary(page)
      await expect(panel.getByRole('heading', { name: 'All Courses' })).toBeVisible({
        timeout: 5000,
      })
      await expect(ready).toBeAttached({ timeout: 5000 })
      await checkInstalledAppearance(panel, info, 'claude', mode)
    })
  }
  if (continuationActivity) expect(continuationActivity.unexpectedOperations).toBe(0)
}

/**
 * Use only a preinstalled disabled theme and always restore the original state after checking it.
 * @param page - The authenticated disposable page.
 * @param info - Private destination for unrun cells or cleanup errors.
 * @param selectOriginalChat - Existing owned chat selector, with its identifiers kept in the page.
 * @param check - Appearance checks after the skin is confirmed loaded.
 * @param optional - Whether a missing preinstalled skin is recorded rather than failing the flow.
 */
async function withInstalledClaude(
  page: Page,
  info: TestInfo,
  selectOriginalChat: () => Promise<void>,
  check: () => Promise<void>,
  optional = false,
) {
  const plugins = page.getByRole('button', { name: 'Plugins', exact: true })
  const toggle = page.locator('[data-plugin-package="dsh-claude-style"]').getByRole('switch')
  const skin = page.locator('body[data-dsh-claude-style]')
  const shortWait = { timeout: 5000 }
  await test.step('Use the preinstalled theme in the same disposable profile, then restore it', async () => {
    const restoreTheme = () =>
      test.step('Restore the disabled theme and remove the Claude skin', async () => {
        if (!(await toggle.isVisible())) await plugins.click(shortWait)
        await expect(toggle).toBeEnabled(shortWait)
        if (await toggle.isChecked(shortWait)) await toggle.click(shortWait)
        await expect(toggle).not.toBeChecked(shortWait)
        await expect(skin).toHaveCount(0, shortWait)
      })

    await plugins.click(shortWait)
    const available = optional
      ? await toggle.waitFor(shortWait).then(
          () => true,
          () => false,
        )
      : true
    if (!available) {
      await info.attach('claude-light-dark-not-run', {
        body: 'Approved preinstalled skin not observed',
        contentType: 'text/plain',
      })
      await selectOriginalChat()
      await openLibrary(page)
      return
    }
    await expect(toggle).toBeEnabled(shortWait)
    await expect(toggle).not.toBeChecked(shortWait)
    try {
      await toggle.click(shortWait)
      await expect(toggle).toBeChecked(shortWait)
      await expect(skin).toBeAttached(shortWait)
      await selectOriginalChat()
      await check()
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
