/// <reference lib="dom" />
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'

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
  RUSSIAN_DESIGN_BATCH,
  RUSSIAN_READING_PORT,
  russianDesignListenerPid,
  type RussianDesignOverridePort,
  russianReadingPort,
} from '../../scripts/stand/browser-safety.ts'
import {
  NATIVE_MATERIAL_ONLY,
  nativeReadingWitness,
  RUSSIAN_READING_SAMPLE,
  SOURCE_REREAD_SAMPLE,
  STAND_PROFILE,
  standLayout,
} from '../../scripts/stand/layout.ts'
import { sampleCourseArguments, standWebArguments } from '../../scripts/stand/sample-course.ts'
import { ownsSampleProcess, readSampleState } from '../../scripts/stand/sample-course-command.ts'
import { selectFixtureOrigin } from '../fixtures/rpc/packages/rpc-fixture/src/client/stand-origin.ts'
import {
  nativeReadingChats,
  readingCourseKeys,
  readingCourseSlot,
  readingLessonSlot,
  readingModuleSlot,
  readingRecordId,
} from '../fixtures/sample-course/russian-reading-data.ts'
import { longText, sampleCourse } from '../fixtures/sample-course/sample.ts'
import {
  auditAbout,
  auditBaseLightLauncher,
  auditGruvboxReadyList,
  auditNamedPaging,
  auditNativeSidebar,
  auditPaging,
  auditProgram,
  auditProgramMetrics,
  auditSavedLink,
  auditStudy,
  auditWidth,
} from './dsl86-g1-audit.ts'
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
import { confirmSampleChange, restartNativeReadingStand } from './library-fixture-change.ts'
import { captureAboutProgramDesign, isAboutProgramDesign } from './russian-design-about-program.ts'
import { designCapture, type DesignCell, type DesignContext } from './russian-design-batch.ts'
import { NARROW_OUTLINE_RECOVERY, russianDesignSupplementCells } from './russian-design-cells.ts'
import {
  captureLibraryErrorDesign,
  captureLibraryPendingDesign,
} from './russian-design-library-pending.ts'
import {
  captureReadingDesign,
  LEGACY_IMAGE_WITNESS,
  NATIVE_CHOICE_WITNESS,
  observeRetainedReading,
  POPULATED_OUTLINE_ONLY,
  witnessLibraryTrackUpdate,
  witnessMissingReadingInterruptions,
  witnessNativeChoice,
  witnessNativeChoiceLoss,
  witnessNativeChoiceTransition,
  witnessNativeDraft,
} from './russian-design-reading.ts'
import { captureReadyDesign } from './russian-design-ready.ts'
import {
  armRussianDesignRead,
  controlNextRead,
  exactRussianReadAddress,
  NATIVE_CHOICE_LOSS_WITNESS,
  nativeRows,
  projectRussianLibrary,
  responseField,
  type retainedUnexpectedCategory,
  RUSSIAN_COMPLETED_BADGE,
  unaryAddress,
} from './russian-reading-route.ts'
import { proveNativeSourceReread } from './russian-source-reread.ts'
import {
  checkLessonStrip,
  checkTextStepAppearance,
  openReadingSample,
} from './text-step-appearance.ts'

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
const DSL12_APPEARANCE = 'dsl12-retained-appearance'
type SignInTarget = boolean | 'product-2' | typeof DSL83_OBSERVATION | typeof RUSSIAN_DESIGN_BATCH

function readStandLaunchUrl(observeDsl83: boolean): URL {
  const path = join(stand, 'run', 'launch-url')
  const stat = lstatSync(path)
  if (!stat.isFile() || stat.nlink !== 1 || realpathSync(path) !== path)
    throw new Error('Launch file must be a canonical private regular file')
  const raw = readFileSync(path, 'utf8').trim()
  if (observeDsl83 && !URL.canParse(raw)) throw new Error('Invalid private launch URL')
  return new URL(raw)
}

function standLaunchUrl(taskPort: SignInTarget): URL {
  const url = readStandLaunchUrl(taskPort === DSL83_OBSERVATION)
  const allowed =
    taskPort === RUSSIAN_DESIGN_BATCH
      ? url.origin === `http://127.0.0.1:${String(russianReadingPort(process.env))}`
      : taskPort === 'product-2'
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
async function signIn(page: Page, taskPort: SignInTarget, requiredPort?: string): Promise<void> {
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
  const scoped =
    nativeReadingWitness(process.env) ||
    nativeChoiceLoss ||
    process.env.DSH_LEARN_STEP6_CONTINUE_READING === DSL12_APPEARANCE
  page.on('pageerror', (error) => {
    pageErrors.push(scoped ? 'Native reading page error' : browserErrorDetail(error, privateValues))
  })
  page.on('console', (message) => {
    if (message.type() !== 'error') return
    const { lineNumber: line, columnNumber: column } = message.location()
    const text = scoped
      ? 'Native reading browser error'
      : redactBrowserDetail(message.text(), privateValues)
    consoleErrors.push({ line, column, text })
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

async function clickIfVisible(scope: Page | Locator, name: string | RegExp): Promise<void> {
  const button = scope.getByRole('button', { name, exact: true })
  const shown = await button.waitFor({ timeout: 2500 }).then(
    () => true,
    () => false,
  )
  if (shown) await button.click()
}

const workspacePicker = (page: Page) =>
  page.getByRole('button', {
    name: /^(Choose workspace|Выберите рабочее пространство|Выбрать рабочее пространство)$/u,
  })

async function selectWorkspace(page: Page, name: string) {
  await workspacePicker(page).click()
  await page.getByRole('menuitem', { name, exact: true }).click()
  await expect(workspacePicker(page)).toHaveText(name)
}

/**
 * Open the exact disposable workspace through the actual native directory picker.
 * @param page - The authenticated stand page.
 * @param folder - Canonical task-local workspace directory.
 * @param title - Expected workspace label.
 * @param options - Selection policy.
 * @param options.reuse - Reuse the registered workspace when continuing a read-only case.
 * @param options.russianLabels - Accept exact Russian native labels as well as English fallback.
 */
async function addWorkspace(
  page: Page,
  folder: string,
  title: string,
  { reuse, russianLabels }: { reuse?: boolean; russianLabels?: boolean } = {},
) {
  const pick = workspacePicker(page)
  if (reuse) {
    const current = await pick.textContent()
    if (current?.trim() === title) return
  }
  const labels = russianLabels
    ? {
        add: /^(Add workspace…|Добавить рабочее пространство…)$/u,
        loading: /^(Loading workspaces…|Загрузка рабочих областей…)$/u,
        dialog: /^(Select Workspace Directory|Выбрать рабочую папку)$/u,
        edit: /^(Edit path|Изменить путь)$/u,
        open: /^(Open|Открыть)$/u,
      }
    : {
        add: 'Add workspace…',
        loading: 'Loading workspaces…',
        dialog: 'Select Workspace Directory',
        edit: 'Edit path',
        open: 'Open',
      }
  const add = page.getByRole('menuitem', { name: labels.add, exact: true })
  const existing = page.getByRole('menuitem', { name: title, exact: true })
  const loading = page.getByText(labels.loading, { exact: true })
  const dialog = page.getByRole('dialog', { name: labels.dialog, exact: true })
  await pick.click()
  // On an empty Workspace list the directory dialog opens without a menu selection.
  await expect
    .poll(
      async () =>
        (await dialog.isVisible()) || ((await add.isVisible()) && !(await loading.isVisible())),
    )
    .toBe(true)
  if (reuse && (await existing.isVisible())) {
    await existing.click()
    await expect(pick).toHaveText(title)
    return
  }
  if (!(await dialog.isVisible())) await add.click()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: labels.edit, exact: true }).click()
  const path = dialog.getByRole('textbox', { name: labels.edit, exact: true })
  await path.fill(folder)
  await path.press('Enter')
  await dialog.getByRole('button', { name: labels.open, exact: true }).click()
  await expect(pick).toHaveText(title)
}

async function openLibrary(page: Page) {
  const panel = page.locator(`${panelSelector}:visible`)
  if (await panel.isVisible()) return
  await clickIfVisible(page, /^(Open right sidebar|Открыть правую боковую панель)$/u)
  const entry = page.getByRole('button', { name: /^DSH Learn/ })
  await expect.poll(async () => (await panel.isVisible()) || (await entry.isVisible())).toBe(true)
  if (!(await panel.isVisible())) await entry.click()
}

/**
 * Prove the sample runner and its listener child before allowing private sign-in.
 * @param port - Fixed product port unless explicitly selected by the Russian design batch.
 * @param exactRussianSample - Also prove the exact launch arguments for the loss trial.
 */
function assertProduct2Stand(
  port: ReturnType<typeof russianReadingPort> = RUSSIAN_READING_PORT,
  exactRussianSample = false,
) {
  const run = join(stand, 'run')
  const strictBinding = port !== RUSSIAN_READING_PORT || exactRussianSample
  const state = readSampleState(run, join(run, 'state.json'), strictBinding ? port : undefined)
  if (!state?.sampleRun) throw new Error('The disposable sample runner is not recorded')
  const runner = resolve('scripts/stand/serve.ts')
  const ownership = { pid: state.pid, runner, root: stand, sampleRun: state.sampleRun }
  const target = strictBinding
    ? { ...ownership, webArguments: designStandArguments(port) }
    : ownership
  if (!ownsSampleProcess(target))
    throw new Error('The sample runner is not the owned disposable process')
  assertProductListenerChild(productListenerPid(port, strictBinding), state.pid, strictBinding)
}

function assertProductListenerChild(pid: number, runner: number, strictBinding: boolean) {
  const status = readFileSync(`/proc/${String(pid)}/status`, 'utf8')
  const parent = Number(/^PPid:\s*(\d+)$/m.exec(status)?.[1])
  const workspace = join(stand, 'workspace')
  const listenerWorkspace = realpathSync(`/proc/${String(pid)}/cwd`)
  const expectedWorkspace = realpathSync(workspace)
  if (strictBinding && expectedWorkspace !== workspace)
    throw new Error('The design workspace is not canonical')
  if (parent !== runner || listenerWorkspace !== expectedWorkspace)
    throw new Error('The listener is not the owned runner child in the disposable workspace')
}

function designStandArguments(port: RussianDesignOverridePort | typeof RUSSIAN_READING_PORT) {
  const option = `--with-sample-course=${RUSSIAN_READING_SAMPLE}`
  const sample = sampleCourseArguments(resolve('.'), 'start', [option], true)
  if (sample?.variant !== RUSSIAN_READING_SAMPLE) throw new Error('Expected the Russian sample')
  return standWebArguments(port, sample)
}

function productListenerPid(
  port: ReturnType<typeof russianReadingPort>,
  strictBinding = port !== RUSSIAN_READING_PORT,
) {
  const listener = execFileSync(
    'ss',
    [strictBinding ? '-Hltnp' : '-ltnp', `sport = :${String(port)}`],
    {
      encoding: 'utf8',
    },
  )
  if (strictBinding) return russianDesignListenerPid(listener, port)
  const pids = [...listener.matchAll(/pid=(\d+)/g)].map((match) => Number(match[1]))
  const [pid] = pids
  if (pids.length !== 1 || pid === undefined)
    throw new Error('Expected exactly one identified listener on the task port')
  return pid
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

function observeLearnActivity(page: Page, namedPagingStartup = false) {
  const activity = { programReads: 0, materialReads: 0, unexpectedOperations: 0 }
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (request.method() !== 'POST' || !pathname.startsWith('/api/dsh-learn/')) return
    if (isLearnRead(request.url(), request.method(), 'getProgram')) activity.programReads++
    const operation = pathname.split('/').at(-1) ?? ''
    if (operation === 'getStep' || operation === 'getSource') activity.materialReads++
    if (namedPagingStartup && unaryAddress(request, 'getPanelPreferences', 43186)) return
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
    await panel.getByRole('button', { name: /^1\.1 Ориентирование карты(?: |$)/u }).press('Enter')
    await expect(panel.getByText(updatedSampleText, { exact: true })).toBeVisible()
    await panel.getByRole('button', { name: 'My Learning', exact: true }).press('Enter')
    await allCourses.click()
  })
}

async function checkSourceDialogAxe(dialog: Locator, assert = expect) {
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
  await checkAxe(dialog, { assert })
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
const transitionClaude = 'dsl85-transition-claude'
const auditDsl86Mode = process.env.DSH_LEARN_DESIGN_READING_WITNESS
const auditDsl86Unresolved = auditDsl86Mode === 'dsl86-g1-unresolved'
const auditDsl86NamedPaging = auditDsl86Mode === 'dsl86-g1-named-paging'
const auditDsl86BaseLightLauncher = auditDsl86Mode === 'dsl86-g1-base-light-320-launcher'
const auditGruvbox = auditDsl86Mode === 'dsl86-gruvbox-dark-medium'
const auditDsl86 = [
  auditDsl86Mode === 'dsl86-g1-operational',
  auditDsl86Unresolved,
  auditDsl86NamedPaging,
].some(Boolean)
const completeDsl85Step6 = process.env.DSH_LEARN_DSL85_STEP6_COMPLETION === '1'
if (auditDsl86NamedPaging && completeDsl85Step6)
  throw new Error('Named DSL86 paging cannot run with the DSL85 completion batch')
if (auditDsl86BaseLightLauncher && completeDsl85Step6)
  throw new Error('The single DSL86 launcher witness cannot run with the DSL85 completion batch')
const completionWidths = [300, 480, 1440] as const
const requestedCompletionCells = process.env.DSH_LEARN_DSL85_THEME_CELLS?.split(',')
const reducedCompletion = process.env.DSH_LEARN_DSL85_REDUCED_INTERRUPTION === '1'
const outlineGeometryRecheck = process.env.DSH_LEARN_DSL85_OUTLINE_GEOMETRY === '1'
const settledProgramRecheck = process.env.DSH_LEARN_DSL85_SETTLED_PROGRAM === '1'
const recheckCompletion = requestedCompletionCells !== undefined || reducedCompletion

function russianJourney(panel: Locator) {
  return {
    all: panel.getByRole('button', { name: 'All Courses', exact: true }),
    back: panel.getByRole('button', { name: 'Back to Courses', exact: true }),
    home: panel.getByRole('button', { name: 'My Learning', exact: true }),
    course: panel.getByRole('button', { name: russianTitle, exact: true }),
    sql: panel.getByRole('button', { name: sqlTitle, exact: true }),
    topics: panel.getByRole('heading', { name: 'Course Topics', exact: true }),
    program: panel.getByRole('button', { name: 'Content', exact: true }),
    lesson: panel.getByRole('button', { name: /^2\.1 Введение в асинхронность(?: |$)/u }),
    first: panel.getByRole('heading', { name: 'Зачем нужна асинхронность', exact: true }),
    second: panel.getByRole('heading', { name: 'Три независимых ожидания', exact: true }),
  }
}

/**
 * Record geometry in pane coordinates, independently of shared frame snapshots.
 * @param panel - The actual Learn scrollport in a library view.
 * @returns Control and row boxes, focus and scroll at one transition checkpoint.
 */
async function libraryGeometry(panel: Locator) {
  return panel.evaluate((pane) => {
    const origin = pane.getBoundingClientRect()
    const relativeBox = (node: Element | null) => {
      const bounds = node?.getBoundingClientRect()
      if (!bounds) return null
      return {
        x: bounds.x - origin.x,
        y: bounds.y - origin.y,
        width: bounds.width,
        height: bounds.height,
      }
    }
    const box = (selector: string) => relativeBox(pane.querySelector(selector))
    const active = document.activeElement
    return {
      width: origin.width,
      height: origin.height,
      scrollTop: pane.scrollTop,
      scrollLeft: pane.scrollLeft,
      focus: pane.contains(active) ? (active?.getAttribute('aria-label') ?? active?.tagName) : null,
      menu: box('.dsh-learn-view-nav'),
      views: Array.from(pane.querySelectorAll('.dsh-learn-view-nav button'), (button) => ({
        label: button.textContent.trim(),
        current: button.getAttribute('aria-current'),
        box: relativeBox(button),
      })),
      family: box('.dsh-learn-view-family'),
      heading: box('.dsh-learn-view-header h2'),
      count: box('.dsh-learn-result-count'),
      field: box('.dsh-learn-search input'),
      submit: box('.dsh-learn-search button'),
      activity: box('.dsh-learn-recent-area'),
      cards: Array.from(pane.querySelectorAll('.dsh-learn-course-cards > li'), relativeBox),
      learning: box('.dsh-learn-course-list-heading'),
      list: box('[data-dsh-learn-list]'),
      pager: box('.dsh-learn-pager'),
      firstRow: box('.dsh-learn-course-rows:not(.dsh-learn-course-unreadable) > li'),
    }
  })
}

type LibraryGeometry = Awaited<ReturnType<typeof libraryGeometry>>

/**
 * Compare surviving controls and the list start, not the result or rail extent.
 * @param before - Geometry of the confirmed page before the action.
 * @param after - Geometry of the same view at a later checkpoint.
 */
function expectStableLibraryControls(before: LibraryGeometry, after: LibraryGeometry) {
  for (const name of ['family', 'heading', 'count', 'field', 'submit'] as const) {
    expect(after[name], `${name} remains in place`).toEqual(before[name])
  }
  expect(after.menu).toMatchObject({
    x: before.menu?.x,
    y: before.menu?.y,
    width: before.menu?.width,
  })
  expect(after.list).toMatchObject({
    x: before.list?.x,
    y: before.list?.y,
    width: before.list?.width,
  })
  expect(after.scrollTop).toBe(before.scrollTop)
  expect(after.scrollLeft).toBe(before.scrollLeft)
}

/**
 * Use the existing capture-only route to compare one held and one refused native page.
 * @param panel - Ready My Learning after the existing pending capture cells.
 * @param info - Private destination for the independent transition measurements.
 */
async function witnessLibraryPageTransitions(panel: Locator, info: TestInfo) {
  const page = panel.page()
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  const view = panel.getByRole('button', { name: /^(All Courses|Все курсы)$/u })
  const pager = panel.locator('.dsh-learn-pager')
  const pageOne = pager.getByRole('button', { name: /^(Page|Страница) 1$/u })
  const pageTwo = pager.getByRole('button', { name: /^(Page|Страница) 2$/u })
  await view.click()
  await expect(pageOne).toHaveAttribute('aria-current', 'page')
  const family = panel.locator('.dsh-learn-view-family')
  expect(await resizePane(panel, splitter, 1440)).toBe(1440)
  await expect(family).toHaveCSS('font-size', '32px')
  expect(await resizePane(panel, splitter, 640)).toBe(640)
  await expect(family).toHaveCSS('font-size', '24px')
  const before = await libraryGeometry(panel)
  const matches = (input: unknown) => exactRussianReadAddress(input, { offset: 5 })
  const hold = await armRussianDesignRead(page, 'listCourses', matches, 'hold')
  let pending: LibraryGeometry
  try {
    await pageTwo.click()
    await expect.poll(hold.seen).toBe(true)
    await expect(pageOne).toHaveAttribute('aria-current', 'page')
    pending = await libraryGeometry(panel)
    expectStableLibraryControls(before, pending)
    expect(pending.pager).toEqual(before.pager)
    expect(pending.firstRow).toEqual(before.firstRow)
    await expect(pageTwo).toBeFocused()
  } finally {
    await hold.close()
  }
  await expect(pageTwo).toHaveAttribute('aria-current', 'page')
  const ready = await libraryGeometry(panel)
  expectStableLibraryControls(before, ready)
  expect(ready.pager).toEqual(before.pager)

  await pageOne.click()
  await expect(pageOne).toHaveAttribute('aria-current', 'page')
  const refusal = await armRussianDesignRead(page, 'listCourses', matches, 'refuse')
  try {
    await pageTwo.click()
    await expect.poll(refusal.seen).toBe(true)
    await expect(panel.getByRole('alert')).toContainText(
      /(?:Requested page 2|Запрошена страница 2)/u,
    )
  } finally {
    await refusal.close()
  }
  const failed = await libraryGeometry(panel)
  const refusalGeometry = info.outputPath('library-refusal-geometry.json')
  writeFileSync(refusalGeometry, JSON.stringify({ before, pending, ready, failed }), {
    mode: 0o600,
  })
  await info.attach('library-refusal-geometry', { path: refusalGeometry })
  expectStableLibraryControls(before, failed)
  expect(failed.pager).toBeNull()
  await expect(panel.locator('.dsh-learn-result-count')).toBeEmpty()
  const retry = panel.getByRole('button', { name: /^(Retry loading|Повторить загрузку)$/u })
  await observeDuring(
    page,
    'listCourses',
    () => retry.click(),
    (request) => matches(unaryAddress(request, 'listCourses')?.input),
  )
  await expect(pageTwo).toHaveAttribute('aria-current', 'page')
  const retried = await libraryGeometry(panel)
  expectStableLibraryControls(ready, retried)
  expect(retried.pager).toEqual(ready.pager)
  expect(retried.firstRow).toEqual(ready.firstRow)
  const transitionGeometry = info.outputPath('library-held-refused-retried-geometry.json')
  writeFileSync(transitionGeometry, JSON.stringify({ before, pending, ready, failed, retried }), {
    mode: 0o600,
  })
  await info.attach('library-held-refused-retried-geometry', {
    path: transitionGeometry,
  })
}

/**
 * Record transition evidence alongside the existing pending-board capture, never in the batch driver.
 * @param ctx - The library pending phase's existing capture context.
 */
async function capturePendingLibraryWithGeometry(ctx: DesignContext) {
  await captureLibraryPendingDesign(ctx)
  await witnessLibraryPageTransitions(ctx.panel, ctx.info)
}

/**
 * Compare the pager and first row across native pages, including the short last one.
 * @param panel - The pane after page authority changed to the returned offset.
 * @param frames - Samples for the native product witness; omit geometry on board-only readback.
 * @param measure - Whether the caller is collecting product evidence.
 */
async function recordNativeLibraryPage(
  panel: Locator,
  frames: LibraryGeometry[],
  measure: boolean,
) {
  if (!measure) return
  const frame = await libraryGeometry(panel)
  const { pager, firstRow } = frame
  if (!pager || !firstRow) throw new Error('Missing native pager or rows')
  expect(pager.y + pager.height).toBeLessThanOrEqual(firstRow.y)
  const first = frames[0]
  if (first) {
    expectStableLibraryControls(first, frame)
    expect(pager).toEqual(first.pager)
    expect(firstRow.y).toBe(first.firstRow?.y)
  }
  frames.push(frame)
}

/**
 * Read the three native All Courses pages before any routing; only their exact fixture rows can
 * later contribute to the separate visual projections.
 * @param panel - The authenticated Learn pane, starting at My Learning.
 * @param info - Private destination for the independent native readback.
 * @param captureLastPage - Keep the existing product receipt unless taking unrelated design frames.
 * @returns Observed rows in the Host's library order.
 */
async function observeRussianLibrary(panel: Locator, info: TestInfo, captureLastPage = true) {
  const all = panel.getByRole('button', { name: /^(All Courses|Все курсы)$/u })
  const pager = panel.getByRole('navigation', { name: /^(Course pages|Страницы курсов)$/u })
  const next = pager.getByRole('button', { name: /^(Next page|Следующая страница)$/u })
  const pageButton = (number: number) =>
    pager.getByRole('button', {
      name: new RegExp(`^(Page|Страница) ${String(number)}$`, 'u'),
    })
  const page = panel.page()
  const rows = []
  const pages = []
  const geometry: LibraryGeometry[] = []
  for (const offset of [0, 5, 10]) {
    const advance = offset === 0 ? all : next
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
    const hasMore = responseField(value, 'hasMore')
    pages.push({
      offset: numberField(value, 'offset'),
      limit: numberField(value, 'limit'),
      total: numberField(value, 'total'),
      count: items.length,
      hasMore: typeof hasMore === 'boolean' ? hasMore : null,
    })
    rows.push(...items)
    await expect(pageButton(offset / 5 + 1)).toHaveAttribute('aria-current', 'page')
    await recordNativeLibraryPage(panel, geometry, captureLastPage)
  }
  expect(pages).toEqual([
    { offset: 0, limit: 5, total: 13, count: 5, hasMore: true },
    { offset: 5, limit: 5, total: 13, count: 5, hasMore: true },
    { offset: 10, limit: 5, total: 13, count: 3, hasMore: false },
  ])
  expect(new Set(rows.map(({ courseId }) => courseId)).size).toBe(13)
  expect(
    rows.every((row) => {
      const metrics = row.metrics
      return (
        row.section === 'in-progress' &&
        row.lastActivityAt === null &&
        responseField(metrics, 'progressPercent') === 0 &&
        responseField(metrics, 'score') === 0 &&
        responseField(metrics, 'passed') === false
      )
    }),
    'All 13 distinct native rows have zero progress and score, no activity, and are not passed',
  ).toBe(true)
  expect(rows[0]?.courseId === russianCourseId, 'The first row is the known Python course').toBe(
    true,
  )
  expect(rows[0]?.title === russianTitle, 'The fixture title is unchanged').toBe(true)
  expect(numberField(rows[0]?.metrics, 'maxScore')).toBe(100)
  await info.attach('russian-native-library-readback', {
    contentType: 'application/json',
    body: JSON.stringify({
      pages,
      distinctRows: 13,
      nativeProgress: 0,
      nativeScore: 0,
      activity: null,
      passed: false,
      geometry,
    }),
  })
  await expect(next).toBeDisabled()
  if (captureLastPage) await transitionFrame(panel, info, 'russian-native-last-page-next-disabled')
  await pageButton(1).click()
  await expect(pageButton(1)).toHaveAttribute('aria-current', 'page')
  await expect(russianJourney(panel).course).toBeVisible()
  return rows
}

/**
 * Measure click-to-ready in the page, excluding Playwright actionability and assertion waits.
 * Count skeleton insertions independently so even a brief flash is observed.
 * @param program - The actual Program navigation control, before it is activated.
 * @param open - Native action, response and destination-ready checks.
 * @returns Observed UI elapsed time and skeleton insertion count during the ordinary read.
 */
async function observeOrdinaryRussianProgram(program: Locator, open: () => Promise<void>) {
  const watch = await program.evaluateHandle((button, selector) => {
    const panel = button.closest(selector)
    if (!panel) throw new Error('Cannot observe the ordinary Program transition without the pane')
    let start: number | undefined
    let elapsedMs: number | undefined
    let skeletonInsertions = 0
    const enter = () => {
      start = performance.now()
    }
    const collect = (records: MutationRecord[]) => {
      if (start === undefined) return
      for (const { addedNodes } of records) {
        for (const added of addedNodes) {
          if (!(added instanceof Element)) continue
          const skeleton = '[data-dsh-learn-skeleton="program"]'
          skeletonInsertions +=
            Number(added.matches(skeleton)) + added.querySelectorAll(skeleton).length
        }
      }
      if (elapsedMs === undefined && panel.querySelector('.dsh-learn-program-lesson'))
        elapsedMs = performance.now() - start
    }
    const observer = new MutationObserver(collect)
    observer.observe(panel, { childList: true, subtree: true })
    button.addEventListener('click', enter, { capture: true, once: true })
    return () => {
      collect(observer.takeRecords())
      observer.disconnect()
      button.removeEventListener('click', enter, true)
      return { elapsedMs: elapsedMs ?? null, skeletonInsertions }
    }
  }, panelSelector)
  let observed: { elapsedMs: number | null; skeletonInsertions: number }
  try {
    await open()
  } finally {
    // Disconnect before throwing a failed action so no observer survives the scoped check.
    observed = await watch.evaluate((stop) => stop())
    await watch.dispose()
  }
  return observed
}

/**
 * @param button - Native About action opening the selected Russian Program.
 * @param open - Native action and actual ready-lesson observation.
 * @param info - Private timing receipt for the focused Program capture.
 */
async function recordDesignProgramTiming(
  button: Locator,
  open: () => Promise<void>,
  info: TestInfo,
) {
  const timing = await observeOrdinaryRussianProgram(button, async () => {
    const reply = await observeDuring(button.page(), 'getProgram', open, (request) => {
      const address = unaryAddress(request, 'getProgram')
      return responseField(address?.input, 'courseId') === russianCourseId
    })
    expect(responseField(reply, 'courseId')).toBe(russianCourseId)
  })
  const observedBrief = timing.elapsedMs !== null && timing.elapsedMs < 170
  writeFileSync(
    info.outputPath('design-ordinary-program-timing.json'),
    JSON.stringify(
      {
        ...timing,
        nativeExactCourseReply: true,
        observedBrief,
        minimumDelayMs: 180,
      },
      null,
      2,
    ),
    { mode: 0o600, flag: 'wx' },
  )
  if (observedBrief) expect(timing.skeletonInsertions).toBe(0)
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
  const timing = await observeOrdinaryRussianProgram(program, async () => {
    const reply = await observeDuring(
      panel.page(),
      'getProgram',
      () => program.press('Enter'),
      (request) => {
        const input = unaryAddress(request, 'getProgram')?.input
        return responseField(input, 'courseId') === russianCourseId
      },
    )
    expect(
      responseField(reply, 'courseId') === russianCourseId,
      'Native Program reply for Python',
    ).toBe(true)
    await expect(lesson).toBeVisible()
  })
  // Keep a small margin below the 180 ms regional delay; a slow ordinary reply proves neither outcome.
  const clearlyBrief = timing.elapsedMs !== null && timing.elapsedMs < 170
  await info.attach('russian-native-program-timing', {
    contentType: 'application/json',
    body: JSON.stringify({
      ...timing,
      briefEvidence: clearlyBrief ? 'measured below 180 ms' : 'inconclusive',
    }),
  })
  expect(timing.elapsedMs, 'Program click-to-ready elapsed time was observed').not.toBeNull()
  if (clearlyBrief)
    expect(timing.skeletonInsertions, 'No flash during the measured brief read').toBe(0)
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
 * Compare the same lesson regions in pane content coordinates. Following Next is allowed to
 * reset the scrolled origin, but the pending material and error/retry must not move these edges.
 * @param frame - Actual geometry of one step state.
 * @returns Non-null header, lesson rail and content edges, independent of scrolling.
 */
function russianStepRegions(frame: Awaited<ReturnType<typeof transitionFrame>>) {
  return [frame.header, frame.rail, frame.content].map((region) => {
    if (!region) throw new Error('Expected the step header, lesson summary and material region')
    return { ...region, y: region.y + frame.scroll }
  })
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
  const previous = panel.getByRole('button', { name: /^Step 1 of 6, /u })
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
    await expect(previous).toHaveAttribute('aria-current', 'step')
    await next.scrollIntoViewIfNeeded()
    const before = await transitionFrame(panel, info, 'russian-controlled-next-before')
    const regions = russianStepRegions(before)
    await next.click()
    await expect.poll(() => control.state.held).toBe(1)
    await expect(panel.locator('[data-dsh-learn-skeleton]')).toHaveCount(1)
    await expect(skeleton).toBeVisible()
    await expect(skeleton.locator('span').first()).toHaveCSS('animation-name', 'none')
    await expect(current).toHaveAttribute('aria-current', 'step')
    await quiet()
    const pending = await transitionFrame(
      panel,
      info,
      'russian-controlled-next-pending-reduced-motion',
    )
    expect(russianStepRegions(pending)).toEqual(regions)
    expect(pending.scroll).toBe(0)
    await checkAxe(panel, { reading: true })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await expect(skeleton.locator('span').first()).not.toHaveCSS('animation-name', 'none')
    await transitionFrame(panel, info, 'russian-controlled-next-pending-shimmer')
    await home.press('Enter')
    await all.click()
    await sql.press('Enter')
    const switchedHeading = panel.getByRole('heading', { name: sqlTitle, exact: true })
    await expect(switchedHeading).toBeVisible()
    await expect(topics).toBeVisible()
    await expect(back).toBeFocused()
    const switched = await transitionFrame(
      panel,
      info,
      'russian-controlled-back-switch-before-release',
    )
    if (!switched.header || !switched.rail || !switched.content)
      throw new Error('Expected the switched About header, rail and content')
    await control.release()
    // Measure the rendered destination after browser settlement, not just after route.fulfill.
    await switchedHeading.evaluate(
      () =>
        new Promise<void>((resolve) => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              resolve()
            })
          })
        }),
    )
    await expect(switchedHeading).toBeVisible()
    await expect(topics).toBeVisible()
    await expect(back).toBeFocused()
    await expect(second).toHaveCount(0)
    const settled = await transitionFrame(
      panel,
      info,
      'russian-controlled-back-switch-after-release',
    )
    expect(settled).toEqual(switched)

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
    expect(russianStepRegions(failed)).toEqual(regions)
    expect(failed.scroll).toBe(pending.scroll)
    const contrastSupplement = await checkAxe(panel, { reading: true, refusalDetail: true })
    if (contrastSupplement) {
      await info.attach('russian-refusal-axe-incomplete-and-supplemental-contrast', {
        contentType: 'application/json',
        body: JSON.stringify(contrastSupplement),
      })
    }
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
    expect(
      responseField(reply, 'stepId') === russianNext.stepId,
      'Native Retry reply for Next',
    ).toBe(true)
    await expect(second).toBeVisible()
    await expect(current).toHaveAttribute('aria-current', 'step')
    const retried = await transitionFrame(panel, info, 'russian-controlled-next-native-retry')
    expect(russianStepRegions(retried)).toEqual(regions)
    expect(retried.scroll).toBe(failed.scroll)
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
 * The native track's fill is configured even at zero. Require a visible 16% fill with a real
 * box as well as readable metrics and measured paint contrast before saving a projection frame.
 * @param row - The Python row in the synthetic In Progress view, not a recent card.
 * @param info - Private destination for dimensions and contrast ratios.
 * @param width - Observed pane width for this frame.
 */
async function observeProjectedScale(row: Locator, info: TestInfo, width: number) {
  await expect(row.getByText('Materials: 16%', { exact: true })).toBeVisible()
  await expect(row.getByText('Points: 18 of 100', { exact: true })).toBeVisible()
  const scale = row.locator('.dsh-learn-course-progress')
  const fill = scale.locator(':scope > span')
  await scale.scrollIntoViewIfNeeded()
  await expect(fill).toBeInViewport()
  expect(
    await fill.evaluate((node) =>
      node.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
    ),
  ).toBe(true)
  const trackBox = await scale.boundingBox()
  const fillBox = await fill.boundingBox()
  if (!trackBox || !fillBox) throw new Error('Expected rendered track and fill boxes')
  expect(fillBox.width).toBeGreaterThan(0)
  expect(fillBox.height).toBeGreaterThan(0)
  expect(fillBox.width / trackBox.width).toBeCloseTo(0.16, 2)
  const contrast = await checkContrast(row, 'populated-progress')
  await info.attach(`russian-synthetic-scale-${String(width)}`, {
    contentType: 'application/json',
    body: JSON.stringify({
      width,
      materialsPercent: 16,
      points: 18,
      maximum: 100,
      track: { width: trackBox.width, height: trackBox.height },
      fill: { width: fillBox.width, height: fillBox.height },
      contrast,
    }),
  })
}

/**
 * Measure the cards themselves: a correctly reserved slot can still contain overlapping cards.
 * @param panel - My Learning with both projected activity cards visible.
 * @param info - Private destination for the geometry of the cards and following controls.
 * @param width - Observed pane width for this frame.
 */
async function observeProjectedLearning(panel: Locator, info: TestInfo, width: number) {
  const state = await libraryGeometry(panel)
  const { activity, cards, learning, pager, firstRow } = state
  if (!activity || !learning || !pager || !firstRow) throw new Error('Missing learning regions')
  expect(cards).toHaveLength(2)
  const [first, second] = cards
  if (!first || !second) throw new Error('Missing recent card boxes')
  for (const card of [first, second]) {
    expect(card.width).toBeGreaterThan(0)
    expect(card.height).toBeGreaterThan(0)
    expect(card.x).toBeGreaterThanOrEqual(activity.x)
    expect(card.x + card.width).toBeLessThanOrEqual(activity.x + activity.width)
    expect(card.y).toBeGreaterThanOrEqual(activity.y)
    expect(card.y + card.height).toBeLessThanOrEqual(activity.y + activity.height)
  }
  if (width === 1440) {
    expect(second.y).toBe(first.y)
    expect(second.x).toBeGreaterThanOrEqual(first.x + first.width)
  } else {
    expect(second.x).toBe(first.x)
    expect(second.width).toBe(first.width)
    expect(second.y).toBeGreaterThanOrEqual(first.y + first.height)
  }
  expect(activity.y + activity.height).toBeLessThanOrEqual(learning.y)
  expect(learning.y + learning.height).toBeLessThanOrEqual(pager.y)
  expect(pager.y + pager.height).toBeLessThanOrEqual(firstRow.y)
  expect(state.field).toBeNull()
  await info.attach(`russian-synthetic-learning-geometry-${String(width)}`, {
    contentType: 'application/json',
    body: JSON.stringify(state),
  })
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
  const page = panel.page()
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  const frames = async (
    label: string,
    measure?: (width: number) => Promise<void>,
    widths = [480, 1440],
  ) => {
    for (const width of widths) {
      expect(await resizePane(panel, splitter, width)).toBe(width)
      await measure?.(width)
      await transitionFrame(panel, info, `russian-synthetic-${label}-${String(width)}`)
    }
  }
  assertProduct2Stand()
  const { close, projected } = await projectRussianLibrary(page, rows)
  try {
    await home.click()
    const recent = panel.getByRole('list', { name: 'Recent courses' })
    await expect(recent.getByText('Materials: 16%', { exact: true })).toBeVisible()
    await expect(recent.getByText('Points: 18 of 100', { exact: true })).toBeVisible()
    await expect(
      recent.getByText('Completed 2 of 6 steps in the lesson', { exact: true }),
    ).toBeVisible()
    await frames(
      'recent-progress',
      (width) => observeProjectedLearning(panel, info, width),
      [300, 480, 640, 1440],
    )
    await panel.getByRole('button', { name: 'In Progress', exact: true }).click()
    const list = panel.getByRole('list', { name: 'Courses', exact: true })
    const python = list.getByRole('listitem').filter({
      has: page.getByRole('button', { name: russianTitle, exact: true }),
    })
    await expect(panel.getByText('Courses: 10', { exact: true })).toBeVisible()
    await frames('in-progress', (width) => observeProjectedScale(python, info, width))
    const pager = panel.getByRole('navigation', { name: 'Course pages' })
    const next = pager.getByRole('button', { name: 'Next page', exact: true })
    await next.click()
    await expect(pager.getByRole('button', { name: 'Page 2', exact: true })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(list.getByRole('listitem')).toHaveCount(5)
    await expect(python).toHaveCount(0)
    await expect(next).toBeDisabled()
    await panel.getByRole('button', { name: 'Completed', exact: true }).click()
    await expect(
      panel.getByRole('button', { name: 'Введение в Python: первые программы', exact: true }),
    ).toBeVisible()
    await expect(
      panel.getByRole('button', { name: 'Основы командной строки', exact: true }),
    ).toBeVisible()
    await expect(panel.getByText('Courses: 2', { exact: true })).toBeVisible()
    await expect(list.getByText('Formally passed', { exact: true })).toHaveCount(2)
    await expect(pager).toHaveCount(0)
    await frames('completed')
    expect(projected).toMatchObject({ recent: 1, completed: 1 })
    expect([...new Set(projected.inProgressOffsets)]).toEqual([0, 5])
    await info.attach('russian-synthetic-library-receipt', {
      contentType: 'application/json',
      body: JSON.stringify(projected),
    })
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
  // Enter on the pointer-focused marker activates it but does not transfer focus modality.
  // Leave and re-enter with Tab so the contrast check samples the actual keyboard ring.
  const keyboard = panel.page().keyboard
  await keyboard.press('Tab')
  await expect(marker).not.toBeFocused()
  await keyboard.press('Shift+Tab')
  await expect(marker).toBeFocused()
  await expect(panel.page().locator('html')).toHaveAttribute('data-input-modality', 'keyboard')
  await checkContrast(panel, 'marker')
  await transitionFrame(panel, info, 'russian-native-marker-keyboard-focus')
}

/**
 * Audit the outline's actual selected lesson and keyboard focus, then return to the reading pane.
 * @param panel - The narrow reading pane with its closed overlay.
 * @param info - Private destination for the focused-outline crop.
 * @param suffix - Theme, scheme and width of this appearance cell.
 */
async function checkRussianOutline(panel: Locator, info: TestInfo, suffix: string) {
  const menu = panel.getByRole('button', { name: 'Course outline', exact: true })
  const outline = panel.getByRole('navigation', { name: 'Course outline', exact: true })
  await expect(outline).toBeHidden()
  await menu.press('Enter')
  const selected = outline.getByRole('button', {
    name: '2.1 Введение в асинхронность',
    exact: true,
  })
  await expect(selected).toBeFocused()
  await expect(selected).toHaveAttribute('aria-current', 'page')
  await checkContrast(panel, 'outline')
  await transitionFrame(panel, info, `${suffix}-outline-keyboard`)
  await selected.press('Escape')
  await expect(menu).toBeFocused()
  await expect(outline).toBeHidden()
}

/**
 * Audit the connected route at one measured width; compare the shared wide content edge only
 * once. The fresh design comparison is independent of these geometry and accessibility checks.
 * @param panel - Actual Learn panel, on All Courses.
 * @param info - Private appearance evidence destination.
 * @param width - Observed pane width in CSS pixels.
 * @param suffix - Theme, scheme and width of this appearance cell.
 */
async function checkRussianAppearanceWidth(
  panel: Locator,
  info: TestInfo,
  width: number,
  suffix: string,
) {
  const { all, course, first, home, lesson, topics } = russianJourney(panel)
  const search = panel.getByRole('textbox', { name: 'Search by course title' })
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
    if (!library.content || !about.content || !program.content)
      throw new Error('Expected the three wide content edges')
    expect(about.content.x).toBe(library.content.x)
    expect(program.content.x).toBe(library.content.x)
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
  if (width === 640) await checkRussianOutline(panel, info, suffix)
  await home.press('Enter')
  await all.click()
  await expect(course).toBeVisible()
}

async function setRussianAppearanceScheme(page: Page, scheme: 'light' | 'dark') {
  await page.emulateMedia({ colorScheme: scheme })
  // The installed presenter updates the body marker and applies the palette in the same turn.
  await expect(page.locator('body[data-ds-dark-theme]'), `Installed ${scheme} scheme`).toHaveCount(
    scheme === 'dark' ? 1 : 0,
  )
}

/**
 * Record the same controls on either side of selection, then restore All Courses for the journey.
 * @param panel - The pane on the first page of All Courses.
 * @param info - Private destination for library-only measurements.
 * @param suffix - Theme, scheme and measured width.
 */
async function recordLibraryAppearance(panel: Locator, info: TestInfo, suffix: string) {
  const { all, course } = russianJourney(panel)
  const inProgress = panel.getByRole('button', { name: 'In Progress', exact: true })
  const pageOne = panel.locator('.dsh-learn-pager').getByRole('button', { name: 'Page 1' })
  await expect(pageOne).toHaveAttribute('aria-current', 'page')
  const before = await libraryGeometry(panel)
  await inProgress.click()
  await expect(inProgress).toHaveAttribute('aria-current', 'page')
  await expect(panel.locator('[data-dsh-learn-list]')).toHaveAttribute(
    'data-dsh-learn-list',
    'ready',
  )
  const selected = await libraryGeometry(panel)
  await all.click()
  await expect(all).toHaveAttribute('aria-current', 'page')
  await expect(course).toBeVisible()
  const restored = await libraryGeometry(panel)
  await info.attach(`${suffix}-library-controls`, {
    body: JSON.stringify({ before, selected, restored }),
    contentType: 'application/json',
  })
}

/**
 * Run the existing appearance driver only after observing effective scheme paint for each skin.
 * @param panel - Actual Learn panel, on All Courses.
 * @param info - Private appearance evidence destination.
 * @param theme - The verified installed skin, not an assumed theme name.
 */
async function checkRussianAppearance(panel: Locator, info: TestInfo, theme: 'base' | 'claude') {
  const page = panel.page()
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  const backdrop = () => panel.evaluate((node) => getComputedStyle(node).backgroundColor)
  let lightBackdrop: string | undefined
  for (const scheme of ['light', 'dark'] as const) {
    await setRussianAppearanceScheme(page, scheme)
    if (lightBackdrop === undefined) lightBackdrop = await backdrop()
    else
      await expect
        .poll(backdrop, `${theme}: the Learn backdrop changes in Dark`)
        .not.toBe(lightBackdrop)
    await info.attach(`russian-native-${theme}-${scheme}-backdrop`, {
      body: await backdrop(),
      contentType: 'text/plain',
    })
    for (const width of [300, 480, 640, 1440]) {
      const suffix = `russian-native-${theme}-${scheme}-${String(width)}`
      expect(await resizePane(panel, splitter, width)).toBe(width)
      await recordLibraryAppearance(panel, info, suffix)
      // Other routes keep their original appearance matrix.
      if (width === 640 || (theme === 'base' && scheme === 'light')) {
        await checkRussianAppearanceWidth(panel, info, width, suffix)
      }
    }
  }
}

/**
 * Cross the real 832 CSS-pixel reading-frame threshold through the installed splitter. The
 * active marker remains usable because the narrow overlay keeps its own closed preference.
 * @param panel - The pane on the retried Russian step.
 * @param splitter - The native resize control.
 * @param info - Private destination for geometry and the observed scrollbar mode.
 */
async function resizeRussianLesson(panel: Locator, splitter: Locator, info: TestInfo) {
  const reading = panel.locator('.dsh-learn-reading')
  const outline = panel.getByRole('navigation', { name: 'Course outline', exact: true })
  const marker = panel.getByRole('button', { name: /^Step 2 of 6, /u })
  const frameWidth = () => reading.evaluate((node) => node.clientWidth)
  expect(await resizePane(panel, splitter, 900)).toBe(900)
  await expect(reading).toHaveAttribute('data-beside', '')
  await expect(outline).toBeVisible()
  const besideWidth = await frameWidth()
  expect(besideWidth).toBeGreaterThanOrEqual(832)
  await marker.press('Enter')
  await expect(marker).toBeFocused()
  const beside = await transitionFrame(panel, info, 'russian-native-before-resize-beside')
  expect(await resizePane(panel, splitter, 480)).toBe(480)
  await expect(reading).not.toHaveAttribute('data-beside', '')
  await expect(outline).toBeHidden()
  const overlayWidth = await frameWidth()
  expect(overlayWidth).toBeLessThan(832)
  await expect(marker).toBeFocused()
  await expect(marker).toHaveAttribute('aria-current', 'step')
  await expect(russianJourney(panel).second).toBeVisible()
  const overlay = await transitionFrame(panel, info, 'russian-native-after-resize-overlay')
  expect(overlay.nativeScrollbarGutter).toBe(beside.nativeScrollbarGutter)
  const mode = beside.nativeScrollbarGutter > 0 ? 'classic' : 'overlay'
  await info.attach('russian-native-scrollbar-observation', {
    contentType: 'application/json',
    body: JSON.stringify({
      mode,
      limitation: `${mode === 'classic' ? 'overlay' : 'classic'} scrollbar mode was not observed`,
      nativeGutter: beside.nativeScrollbarGutter,
      beside: { readingWidth: besideWidth, paneGutter: beside.paneGutter },
      overlay: { readingWidth: overlayWidth, paneGutter: overlay.paneGutter },
    }),
  })
}

/**
 * Bind the explicit variant to the existing owned stand and complete native coverage before
 * registering the separate projection. Use the existing theme lifecycle, never install a skin.
 * @param page - The placeholder-selected Playwright page.
 * @param info - Private per-run evidence.
 * @param followup - Capture one exact read-only state without replaying the fixture edit.
 */
async function checkRussianReading(
  page: Page,
  info: TestInfo,
  followup?: 'badge' | 'all-page-two',
) {
  assertProduct2Stand()
  await signIn(page, 'product-2')
  await clickIfVisible(page, 'Continue')
  await clickIfVisible(page, 'Close')
  await addWorkspace(page, join(stand, 'workspace'), 'workspace', { reuse: followup !== undefined })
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
  await setRussianAppearanceScheme(page, 'light')
  await page.setViewportSize({ width: 2300, height: followup ? 938 : 640 })
  try {
    expect(await resizePane(panel, splitter, 640)).toBe(640)
    if (followup === 'all-page-two') {
      await captureRussianAllPageTwo(panel, info)
      expect(activity.unexpectedOperations).toBe(0)
      return
    }
    const rows = await test.step('Observe unmodified Russian library pages', () =>
      observeRussianLibrary(panel, info))
    if (followup === 'badge') {
      await checkRussianCompletedBadge(panel, info, rows)
      expect(activity.unexpectedOperations).toBe(0)
      return
    }
    await test.step('Read Russian course and restore scrolled Back with keyboard', () =>
      openRussianLesson(panel, info))
    await test.step('Hold an acknowledged Next read, switch, then refuse and retry exactly Next', () =>
      checkRussianNext(panel, info))
    await test.step('Keep the open Russian lesson after the real fixture change', () =>
      observeRussianChange(panel, info))
    await test.step('Retain the selected, focused marker across the outline threshold', () =>
      resizeRussianLesson(panel, splitter, info))
    await test.step('Project witnessed Russian rows for recent activity, In Progress and Completed', () =>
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
      { allowMissingPreinstalledSkin: true },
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

/**
 * Capture the native All Courses second page only, at the exact saved reference widths and heights.
 * @param panel - Isolated Learn library before opening All Courses.
 * @param info - Private destination for neutral pane crops.
 */
async function captureRussianAllPageTwo(panel: Locator, info: TestInfo) {
  const page = panel.page()
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  const pager = panel.getByRole('navigation', { name: 'Course pages' })
  const selected = pager.getByRole('button', { name: 'Page 2', exact: true })
  await russianJourney(panel).all.click()
  await expect(pager.getByRole('button', { name: 'Page 1', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await selected.click()
  await expect(selected).toHaveAttribute('aria-current', 'page')
  await expect(
    panel.getByRole('list', { name: 'Courses', exact: true }).getByRole('listitem'),
  ).toHaveCount(5)
  for (const [width, height] of [
    [300, 2485],
    [480, 2102],
    [640, 2102],
    [1440, 1552],
  ] as const) {
    await page.setViewportSize({ width: 2300, height: height + 38 })
    expect(await resizePane(panel, splitter, width)).toBe(width)
    await page.mouse.move(0, 0)
    await panel.evaluate((node) => {
      const active = node.ownerDocument.activeElement
      if (active instanceof HTMLElement && node.contains(active)) active.blur()
    })
    await expect(selected).toHaveAttribute('aria-current', 'page')
    await transitionFrame(panel, info, `russian-native-all-page-two-base-light-${String(width)}`)
  }
}

const RUSSIAN_ALL_PAGE_TWO = 'russian-all-page-two-captures'

/**
 * Read-only continuation after the one authorized fixture edit. Reuse acknowledged rows and the
 * same isolated projection; no GetStep, course edit, or synthetic data is saved to the Host.
 * @param panel - The visible isolated library pane.
 * @param info - Private destination for the two exact badge paints and captures.
 * @param rows - Previously observed, unmodified native course rows.
 */
async function checkRussianCompletedBadge(
  panel: Locator,
  info: TestInfo,
  rows: ReturnType<typeof nativeRows>,
) {
  const page = panel.page()
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  const { close, projected } = await projectRussianLibrary(page, rows)
  try {
    await panel.getByRole('button', { name: 'Completed', exact: true }).click()
    const badges = panel
      .getByRole('list', { name: 'Courses', exact: true })
      .getByText('Formally passed', { exact: true })
    await expect(badges).toHaveCount(2)
    expect(projected.completed).toBe(1)
    for (const [scheme, width, viewportHeight] of [
      ['light', 300, 950],
      ['light', 480, 938],
      ['light', 640, 938],
      ['light', 1440, 938],
      ['dark', 640, 938],
    ] as const) {
      await setRussianAppearanceScheme(page, scheme)
      // The 300 px original is 912 px high; the other Completed captures use a 900 px pane.
      await page.setViewportSize({ width: 2300, height: viewportHeight })
      expect(await resizePane(panel, splitter, width)).toBe(width)
      const capture = `russian-synthetic-completed-badge-base-${scheme}-${String(width)}`
      await page.mouse.move(0, 0)
      await panel.evaluate((node) => {
        const active = node.ownerDocument.activeElement
        if (active instanceof HTMLElement && node.contains(active)) active.blur()
      })
      await transitionFrame(panel, info, capture)
      const receipts = []
      for (const badge of await badges.all()) {
        await expect(badge).toBeVisible()
        const paint = await badge.evaluate((node) => {
          const css = getComputedStyle(node)
          const backgrounds: string[] = []
          for (let layer: Element | null = node; layer; layer = layer.parentElement)
            backgrounds.unshift(getComputedStyle(layer).backgroundColor)
          return { ink: css.color, backgrounds, fontSize: css.fontSize, fontWeight: css.fontWeight }
        })
        const contrast = await checkContrast(badge, 'completed-badge', expect.soft)
        receipts.push({ ...paint, contrast })
      }
      const body = JSON.stringify({ scheme, width, badges: receipts }, null, 2)
      writeFileSync(info.outputPath(`${capture}.json`), body, { mode: 0o600, flag: 'wx' })
      await info.attach(capture, { body, contentType: 'application/json' })
    }
  } finally {
    await close()
  }
}

/** @returns The existing browser phase selected by the operator's exact opt-in. */
function ordinaryMode() {
  const change = process.env.DSH_LEARN_STEP6_CHANGE_SAMPLE === '1'
  const phase = process.env.DSH_LEARN_STEP6_CONTINUE_READING
  const readOnly = [
    '1',
    'appearance',
    DSL83_OBSERVATION,
    DSL12_APPEARANCE,
    RUSSIAN_READING_SAMPLE,
    RUSSIAN_COMPLETED_BADGE,
    RUSSIAN_ALL_PAGE_TWO,
  ].includes(phase ?? '')
  if (change && readOnly) throw new Error('Choose either sample change or reading continuation')
  if (change) return 'change'
  if (phase === '1') return 'continue'
  if (phase === 'appearance') return 'appearance'
  const namedPhases = [
    DSL83_OBSERVATION,
    DSL12_APPEARANCE,
    RUSSIAN_READING_SAMPLE,
    RUSSIAN_COMPLETED_BADGE,
    RUSSIAN_ALL_PAGE_TWO,
  ] as const
  return namedPhases.find((name) => name === phase) ?? 'default'
}

async function checkInstalledAppearance(
  panel: Locator,
  info: TestInfo,
  theme: 'base' | 'claude',
  mode: ReturnType<typeof ordinaryMode>,
  probeCompact = false,
) {
  if (mode === 'default' || mode === 'change') {
    await checkLibraryAppearance(panel, info, theme, mode === 'change', probeCompact)
  }
  if (mode !== 'default') await checkTextStepAppearance(panel, info, theme, mode === 'appearance')
}

if (!auditDsl86NamedPaging && !auditDsl86BaseLightLauncher) {
  test('replaces the placeholder with the ready DSH Learn library', ({ page }, info) => {
    test.skip(
      auditDsl86 || auditGruvbox,
      'Only the opt-in DSL86 installed audit may access the stand',
    )
    if (process.env.DSH_LEARN_STEP6_CONTINUE_READING === SOURCE_REREAD_SAMPLE) {
      test.setTimeout(90_000)
      return checkSourceRecoveryFixture(page, info)
    }
    test.skip(
      process.env.DSH_LEARN_STEP6_CONTINUE_READING === RUSSIAN_DESIGN_BATCH,
      'Exact design captures only',
    )
    const mode = ordinaryMode()
    if (mode === DSL12_APPEARANCE) {
      test.setTimeout(360_000)
      return checkRetainedAppearance({
        page,
        panel: page.locator(`${panelSelector}:visible`),
        info,
      })
    }
    if (mode === RUSSIAN_ALL_PAGE_TWO) return checkRussianReading(page, info, 'all-page-two')
    if (mode === RUSSIAN_READING_SAMPLE || mode === RUSSIAN_COMPLETED_BADGE) {
      test.setTimeout(240_000)
      return checkRussianReading(page, info, mode === RUSSIAN_COMPLETED_BADGE ? 'badge' : undefined)
    }
    return mode === DSL83_OBSERVATION
      ? observeDsl83TabBoundary(page, info)
      : checkReadyLibrary(page, info, mode)
  })
}

/**
 * @param page - Browser for the explicitly selected one-course fixture.
 * @param info - Private scoped evidence destination.
 */
async function checkSourceRecoveryFixture(page: Page, info: TestInfo) {
  expect(process.env.DSH_LEARN_STEP6_CHANGE_SAMPLE).not.toBe('1')
  assertProduct2Stand()
  await signIn(page, 'product-2')
  await clickIfVisible(page, /^(Continue|Продолжить)$/u)
  await clickIfVisible(page, /^(Close|Закрыть)$/u)
  await addWorkspace(page, join(stand, 'workspace'), 'workspace', { reuse: true })
  await clickIfVisible(page, /^(Close|Закрыть)$/u)
  await openLibrary(page)
  const panel = page.locator(`${panelSelector}:visible`)
  const activity = observeLearnActivity(page)
  await proveNativeSourceReread({
    page,
    panel,
    info,
    privateValues: observations.get(page)?.privateValues ?? [],
  })
  expect(activity.unexpectedOperations).toBe(0)
}

/**
 * A fresh Russian profile can block the workspace picker with the native preview notice.
 * @param page - Authenticated disposable stand page.
 */
async function dismissRussianPreviewNotice(page: Page) {
  const previewNotice = page.getByRole('dialog', {
    name: 'Уведомление о предварительном просмотре',
    exact: true,
  })
  await clickIfVisible(previewNotice, 'Продолжить')
  await expect(previewNotice).toBeHidden()
}

/**
 * Register through the native picker when the selected witness can start on a fresh stand.
 * @param page - Authenticated disposable stand page.
 * @param options - Capture and stand conditions that permit workspace registration.
 * @param options.legacyWitness - The legacy English workspace witness is selected.
 * @param options.narrowRecovery - The exact narrow recovery boards are selected.
 * @param options.port - The verified disposable stand port.
 * @param options.libraryCapture - The phase captures library states on a fresh stand.
 */
async function selectDesignWorkspace(
  page: Page,
  {
    legacyWitness,
    narrowRecovery,
    port,
    libraryCapture,
  }: {
    legacyWitness: boolean
    narrowRecovery: boolean
    port: ReturnType<typeof russianReadingPort>
    libraryCapture: boolean
  },
) {
  if (legacyWitness || narrowRecovery || port !== RUSSIAN_READING_PORT || libraryCapture) {
    // On a fresh profile this prompt can cover the directory picker. Dismiss it without setup.
    const welcome = page.getByRole('dialog', { name: /^(Get started|Начать)$/u, exact: true })
    await clickIfVisible(welcome, /^(Close|Закрыть)$/u)
    await expect(welcome).toBeHidden()
    await addWorkspace(page, join(stand, 'workspace'), 'workspace', {
      reuse: true,
      russianLabels: !legacyWitness,
    })
    await clickIfVisible(page, /^(Close|Закрыть)$/u)
    return
  }
  const current = await workspacePicker(page).textContent()
  if (current?.trim() !== 'workspace') await selectWorkspace(page, 'workspace')
}

/**
 * Use the existing source-bearing lesson for the remaining control checks, without board captures.
 * @param ctx - The authenticated pane and private evidence context; board capture stays disabled.
 */
async function checkRemainingNativeControls(ctx: DesignContext) {
  const { panel, info, fullHeight } = ctx
  expect(fullHeight).toBe(false)
  const page = panel.page()
  const { selectOriginalChat } = await trackNativeChat(page)
  const activity = observeLearnActivity(page)
  const all = panel.getByRole('button', { name: 'All Courses', exact: true })
  const home = panel.getByRole('button', { name: 'My Learning', exact: true })
  const next = panel.getByRole('button', { name: 'Next step', exact: true })
  const marker = panel.getByRole('button', { name: /^Step 1 of 2, text, current, not completed$/u })
  const title = 'Полевые заметки: первая редакция'
  const chip = panel
    .getByRole('list', { name: 'Sources', exact: true })
    .filter({ hasText: 'Удалённая памятка' })
    .getByRole('button', { name: `${title} · Version 1 · Earlier version`, exact: true })
  const dialog = page.getByRole('dialog', { name: title, exact: true })
  const close = dialog.getByRole('button', { name: 'Close source', exact: true })
  const skin = page.locator('body[data-dsh-claude-style]')
  if (await skin.count()) {
    await page.getByRole('button', { name: 'Plugins', exact: true }).click()
    await page.locator('[data-plugin-package="dsh-claude-style"]').getByRole('switch').click()
    await expect(skin).toHaveCount(0)
    await selectOriginalChat()
    await openLibrary(page)
  }
  await page.addScriptTag({ content: axe.source })
  await all.click()
  await openReadingSample(panel)
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  expect(await resizePane(panel, splitter, 640)).toBe(640)
  for (const scheme of ['light', 'dark'] as const) {
    await test.step(`Base ${scheme}: source and reading controls`, () => appearance('base', scheme))
  }
  await test.step('Keep newer input and focus when a reduced-motion step reply arrives late', async () => {
    const control = await controlNextRead(page, {
      courseId: 'f5b0d12e-bc67-4a81-b800-000000000100',
      stepId: 'f5b0d12e-bc67-4a81-b800-000000000108',
    })
    const skeleton = panel.locator('[data-dsh-learn-skeleton="material"]')
    try {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await next.click()
      await expect.poll(() => control.state.held).toBe(1)
      await expect(skeleton).toBeVisible()
      await expect(skeleton.locator('span').first()).toHaveCSS('animation-name', 'none')
      await home.press('Enter')
      await all.click()
      await openReadingSample(panel)
      await marker.focus()
      await expect(marker).toBeFocused()
      const before = await transitionFrame(panel, info, 'controls-newer-before-release', false)
      await control.release()
      await marker.evaluate(
        () =>
          new Promise<void>((resolve) => {
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                resolve()
              })
            })
          }),
      )
      await expect(marker).toBeVisible()
      await expect(marker).toBeFocused()
      await expect(skeleton).toHaveCount(0)
      expect(await transitionFrame(panel, info, 'controls-newer-after-release', false)).toEqual(
        before,
      )
      await info.attach('controls-held-step-settlement', {
        contentType: 'application/json',
        body: JSON.stringify(control.state),
      })
    } finally {
      try {
        await control.close()
      } finally {
        await page.emulateMedia({ reducedMotion: null })
      }
    }
  })
  await withInstalledClaude(page, info, selectOriginalChat, async () => {
    await openLibrary(page)
    await expect(skin).toHaveCount(1)
    await home.press('Enter')
    await all.click()
    await openReadingSample(panel)
    expect(await resizePane(panel, splitter, 640)).toBe(640)
    for (const scheme of ['light', 'dark'] as const) {
      await test.step(`Claude ${scheme}: source and reading controls`, () =>
        appearance('claude', scheme))
    }
  })
  expect(activity.unexpectedOperations).toBe(0)

  /**
   * Capture contrast and verify source focus return for one effective appearance.
   * @param theme - The active native skin.
   * @param scheme - Light or Dark, confirmed before checking the controls.
   */
  async function appearance(theme: 'base' | 'claude', scheme: 'light' | 'dark') {
    await setRussianAppearanceScheme(page, scheme)
    await next.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await expect(next).toBeFocused()
    const contrast = await checkContrast(panel, 'reading', expect.soft)
    await chip.press('Enter')
    await expect(close).toBeFocused()
    await expect(dialog.getByRole('list', { name: 'Saved copy', exact: true })).toBeVisible()
    await checkSourceDialogAxe(dialog, expect.soft)
    if (scheme === 'light') await page.keyboard.press('Escape')
    else await close.click()
    await expect(dialog).toBeHidden()
    await expect(chip).toBeFocused()
    await expect(marker).toBeVisible()
    await info.attach(`controls-${theme}-${scheme}`, {
      contentType: 'application/json',
      body: JSON.stringify({
        contrast,
        sourceFocusRestored: true,
        sourceClose: scheme === 'light' ? 'Escape' : 'button',
      }),
    })
  }
}

/**
 * Sample the exact first painted outline frame before measuring the settled one.
 * @param ctx - The owned reading pane with its narrow outline closed.
 * @param ctx.panel - The installed Learn pane containing the outline.
 * @param ctx.info - The private output paths for this case.
 * @param name - Unique name for the current skin and color scheme.
 * @param beside - Whether closing uses the beside toggle instead of the overlay's Escape.
 */
async function checkOutlineArrivalContrast(
  { panel, info }: Pick<DesignContext, 'panel' | 'info'>,
  name: string,
  beside = false,
) {
  const outline = panel.getByRole('navigation', { name: 'Course outline', exact: true })
  const pane = panel.locator('.dsh-learn-outline-pane')
  const menu = panel.getByRole('button', { name: 'Course outline', exact: true })
  // Cropping a tall outline scrolls it into view in either layout. Keep the pane as the crop.
  const crop = panel
  const effect = await pane.evaluateHandle((node) => {
    let active: CSSAnimation | undefined
    const hold = (event: Event) => {
      if (!(event instanceof AnimationEvent) || !(event.target instanceof HTMLElement)) return
      if (active || !event.target.matches('nav.dsh-learn-outline')) return
      if (event.animationName !== 'dsh-learn-region-arrival') return
      active = event.target
        .getAnimations()
        .find(
          (animation): animation is CSSAnimation =>
            animation instanceof CSSAnimation && animation.animationName === event.animationName,
        )
      if (!active) return
      active.pause()
      active.currentTime = 0
    }
    node.addEventListener('animationstart', hold)
    return {
      held: () => active?.playState === 'paused',
      release() {
        node.removeEventListener('animationstart', hold)
        if (active?.playState === 'paused') active.play()
      },
    }
  })
  const sample = async () => ({
    paint: await outline.evaluate((node) => {
      const style = getComputedStyle(node)
      return { backdrop: style.backgroundColor, inset: style.boxShadow }
    }),
    contrast: await checkContrast(panel, 'outline', expect.soft),
    geometry: await outline.evaluate((node) => {
      const { x, y, width, height } = node.getBoundingClientRect()
      const pane = node.closest('[data-dsh-learn-panel]')
      if (!pane) throw new Error('Missing opening outline pane')
      const origin = pane.getBoundingClientRect()
      const selected = node.querySelector('[aria-current="page"]')?.getBoundingClientRect()
      return {
        x: x - origin.x,
        y: y - origin.y,
        width,
        height,
        scrollTop: node.scrollTop,
        paneScrollTop: pane.scrollTop,
        current: selected && { x: selected.x - x, y: selected.y - y, width: selected.width },
      }
    }),
  })

  try {
    await menu.press('Enter')
    const currentLesson = outline.locator('[aria-current="page"]')
    await expect(currentLesson).toContainText('Введение в асинхронность')
    await expect(currentLesson).toBeFocused()
    await expect(panel.locator('.dsh-learn-reading[data-beside]')).toHaveCount(beside ? 1 : 0)
    const material = panel.locator('.dsh-learn-step-material')
    if (beside) await expect(material).toBeVisible()
    else await expect(material).toBeHidden()
    await expect.poll(() => effect.evaluate((probe) => probe.held())).toBe(true)
    const opening = await sample()
    await crop.screenshot({ path: info.outputPath(`${name}-opening.png`), animations: 'allow' })
    await effect.evaluate((probe) => {
      probe.release()
    })
    await expect(outline).not.toHaveAttribute('data-dsh-learn-arrival', '')
    const settled = await sample()
    writeFileSync(info.outputPath(`${name}-contrast.json`), JSON.stringify({ opening, settled }), {
      flag: 'wx',
      mode: 0o600,
    })
    expect.soft(opening.paint.backdrop).toBe(settled.paint.backdrop)
    expect.soft(opening.paint.inset).toContain('inset')
    expect.soft(opening.paint.inset).not.toBe(settled.paint.inset)
    expect.soft(opening.geometry).toEqual(settled.geometry)
    await crop.screenshot({ path: info.outputPath(`${name}-settled.png`) })
    // The beside layout also exposes material audited independently on entry. Keep the
    // opening audit on the affected outline and diagnose the first whole-pane failure separately.
    await checkAxe(beside ? outline : panel, { assert: expect.soft })
    if (name === 'dsl85-base-light-1440') {
      const diagnosis = await checkAxe(panel, {
        reading: true,
        readingContrastDetail: true,
        assert: expect.soft,
      })
      writeFileSync(
        info.outputPath(`${name}-beside-pane-audit.json`),
        JSON.stringify({ nodeStyles: diagnosis?.nodeStyles ?? [] }),
        { flag: 'wx', mode: 0o600 },
      )
    }
    if (beside) await menu.press('Enter')
    else await currentLesson.press('Escape')
    await expect(outline).toHaveCount(0)
    await expect(menu).toBeFocused()
  } finally {
    await effect.evaluate((probe) => {
      probe.release()
    })
    await effect.dispose()
  }
}

type TransitionContext = Pick<DesignContext, 'page' | 'panel' | 'info'>
type ThemeSetup = (enabled: boolean, stage: string) => Promise<void>

/**
 * Use the native plugin switch, not a document skin override. The operation must leave the
 * initial switch and effective skin in place, even when the proof of a cell fails.
 * @param ctx - The authenticated page with its original native chat available.
 * @param receipt - Distinct lifecycle artifact for the witness that uses the switch.
 * @param run - The scoped native-skin operation; each selection returns to the original chat.
 */
async function withTransitionSkin(
  ctx: TransitionContext,
  receipt: string,
  run: (select: ThemeSetup, setStage: (stage: string) => void) => Promise<void>,
) {
  const { page, panel, info } = ctx
  const skin = page.locator('body[data-dsh-claude-style]')
  const toggle = page.locator('[data-plugin-package="dsh-claude-style"]').getByRole('switch')
  const privateValues = observations.get(page)?.privateValues ?? []
  const setup = {
    initial: null as boolean | null,
    stage: 'read native switch',
    primary: '',
    restoration: '',
    restored: false,
  }
  const showSwitch = async () => {
    if (!(await toggle.isVisible()))
      await page.getByRole('button', { name: /^(Plugins|Плагины)$/u }).click()
    await expect(toggle).toBeEnabled()
  }
  const applySkin = async (enabled: boolean) => {
    await showSwitch()
    if ((await toggle.isChecked()) !== enabled) await toggle.click()
    if (enabled) await expect(toggle).toBeChecked()
    else await expect(toggle).not.toBeChecked()
    await expect(skin).toHaveCount(enabled ? 1 : 0, { timeout: 10_000 })
  }

  const firstError = info.errors.length
  let failure: { error: unknown } | undefined
  try {
    const { selectOriginalChat, originalScope } = await trackNativeChat(page)
    await showSwitch()
    setup.initial = await toggle.isChecked()
    await run(
      async (enabled, stage) => {
        setup.stage = stage
        await applySkin(enabled)
        await selectOriginalChat()
        await openLibrary(page)
        expect(await originalScope(panel)).toBe(true)
      },
      (stage) => {
        setup.stage = stage
      },
    )
    setup.stage = 'complete'
  } catch (error) {
    setup.primary = redactStandEvidence(String(error), privateValues)
    failure = { error }
  }
  const softFailures = info.errors
    .slice(firstError)
    .map(({ message }) => redactStandEvidence(message ?? 'Scoped assertion failed', privateValues))
  setup.primary = [setup.primary, ...softFailures].filter(Boolean).join('\n')
  try {
    if (setup.initial !== null) {
      await applySkin(setup.initial)
      setup.restored = true
    }
  } catch (error) {
    setup.restoration = redactStandEvidence(String(error), privateValues)
    failure ??= { error }
  } finally {
    writeFileSync(info.outputPath(receipt), JSON.stringify(setup), {
      flag: 'wx',
      mode: 0o600,
    })
  }
  if (failure) throw failure.error
}

/**
 * Preserve the old 640 witness; the Step 6 continuation only runs the missing skin/width cells.
 * @param ctx - The authenticated fixture pane, rendered with the existing English selectors.
 * @param completion - Whether only the missing 300/480/1440 cases are selected.
 */
async function checkTransitionAppearance(ctx: TransitionContext, completion = false) {
  const { page, panel, info } = ctx
  const widths = completion ? completionWidths : [640]
  const cellFailures: { key: string; error: string }[] = []
  await withTransitionSkin(ctx, 'dsl85-theme-lifecycle.json', async (select, stage) => {
    await select(false, 'establish Base')
    if (completion || process.env.DSH_LEARN_DESIGN_READING_WITNESS !== transitionClaude)
      await inspect('base', stage)
    await select(true, 'enable Claude')
    await inspect('claude', stage)
  })
  if (completion)
    writeFileSync(
      info.outputPath('dsl85-appearance-cell-failures.json'),
      JSON.stringify(cellFailures),
      {
        flag: 'wx',
        mode: 0o600,
      },
    )
  expect(cellFailures, 'Requested appearance cells that could not be completed').toEqual([])

  /**
   * @param theme - The confirmed effective appearance after the native toggle.
   * @param stage - Keep the current cell separate from any restoration error.
   */
  async function inspect(theme: 'base' | 'claude', stage: (value: string) => void) {
    await page.addScriptTag({ content: axe.source })
    const { all, course, home, lesson, program } = russianJourney(panel)
    // Skin changes do not discard the course route in the original chat.
    await home.click()
    if (!completion && theme === 'base') {
      stage('ordinary Base Light/Dark library smoke')
      await checkInstalledAppearance(panel, info, 'base', 'default')
    }
    if (!completion) {
      await all.click()
      await course.click()
      await program.click()
      await lesson.click()
    }
    for (const scheme of ['light', 'dark'] as const) {
      await setRussianAppearanceScheme(page, scheme)
      for (const width of widths) {
        const key = `${theme}-${scheme}-${String(width)}`
        await inspectCell(key, width, theme === 'base', stage)
      }
    }
  }

  /**
   * @param key - Scheme, skin and width of the one browser cell.
   * @param width - The requested CSS-pixel width of the Learn pane.
   * @param base - Whether earlier wide Base records can be reused.
   * @param stage - Tracks the affected native route independently of restoration.
   */
  async function inspectCell(
    key: string,
    width: number,
    base: boolean,
    stage: (value: string) => void,
  ) {
    if (completion && requestedCompletionCells && !requestedCompletionCells.includes(key)) return
    try {
      await test.step(key, async () => {
        if (completion) {
          stage(`${key}: current course routes`)
          await auditCompletionAppearanceRoutes(ctx, width, key, base && width === 1440)
        }
        stage(`${key}: opening and settled outline`)
        if (!settledProgramRecheck && !(outlineGeometryRecheck && width === 1440))
          await checkTransitionOutlineWidth(ctx, width, key)
      })
    } catch (error) {
      if (!completion) throw error
      cellFailures.push({
        key,
        error: redactStandEvidence(String(error), observations.get(page)?.privateValues ?? []),
      })
    }
  }
}

/**
 * Audit representative Learn-owned route regions, not the native control suite or DSL-86.
 * Do not replay the prior wide Base About/Program audit; navigate through those regions unchanged.
 * @param ctx - The installed pane on the original authenticated chat.
 * @param width - The missing width in this theme/scheme.
 * @param key - Evidence key for exactly one theme/scheme/width.
 * @param reuseWideBase - Prior wide Base About and Program evidence covers those same regions.
 */
async function auditCompletionAppearanceRoutes(
  ctx: TransitionContext,
  width: number,
  key: string,
  reuseWideBase: boolean,
) {
  const { page, panel, info } = ctx
  const { all, course, first, home, lesson, topics } = russianJourney(panel)
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  const search = panel.getByRole('textbox', { name: 'Search by course title' })
  const program = panel.getByRole('button', { name: 'Course Content', exact: true })
  const menu = panel.getByRole('button', { name: 'Course outline', exact: true })
  const next = panel.getByRole('button', { name: 'Next step', exact: true })
  await home.click()
  expect(await resizePane(panel, splitter, width)).toBe(width)
  await all.click()
  await all.press('Tab')
  await expect(search).toBeFocused()
  await expect(course).toBeVisible()
  const library = outlineGeometryRecheck ? 'preserved' : await audit('library')
  await course.click()
  await expect(topics).toBeVisible()
  const about =
    reuseWideBase || outlineGeometryRecheck ? 'preserved' : await audit('about', program)
  await program.press('Enter')
  await expect(lesson).toBeVisible()
  const programSurface = await programEvidence()
  if (settledProgramRecheck) {
    writeFileSync(
      info.outputPath(`dsl85-${key}-settled-program.json`),
      JSON.stringify(programSurface),
      {
        flag: 'wx',
        mode: 0o600,
      },
    )
    return
  }
  await lesson.press('Enter')
  await expect(first).toBeVisible()
  if ((await menu.getAttribute('aria-expanded')) === 'true') await menu.press('Enter')
  // Sample the focus-visible paint after the real keyboard entry into the lesson. This audit
  // does not prescribe a tab sequence across native material widgets at every width.
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await next.focus()
  await expect(next).toBeFocused()
  expect(await next.evaluate((node) => node.matches(':focus-visible'))).toBe(true)
  const material = outlineGeometryRecheck ? 'preserved' : await audit('reading')
  const evidence = { width, library, about, programSurface, material }
  writeFileSync(info.outputPath(`dsl85-${key}-routes.json`), JSON.stringify(evidence, null, 2), {
    flag: 'wx',
    mode: 0o600,
  })

  /** @returns The ready Program audit or a bounded classification of its outstanding finding. */
  async function programEvidence() {
    if (!outlineGeometryRecheck)
      return reuseWideBase ? 'reused wide Base' : audit('program', lesson)
    if (!key.startsWith('claude-light-')) return 'preserved'
    await tabTo(panel, lesson)
    const body = panel.locator('.dsh-learn-program-structure')
    if (settledProgramRecheck) await expect(body).not.toHaveAttribute('data-dsh-learn-arrival', '')
    const arrival = (await body.getAttribute('data-dsh-learn-arrival')) !== null
    const result = await checkAxe(panel, {
      reading: true,
      readingContrastDetail: true,
      assert: expect.soft,
    })
    return { arrival, diagnosis: result?.nodeStyles ?? [] }
  }

  /**
   * @param view - Representative owned region whose focus, paint and geometry are inspected.
   * @param target - Focus this control via actual keyboard navigation, when not already focused.
   * @returns The measurements and the actual scoped axe result for this view.
   */
  async function audit(view: 'library' | 'about' | 'program' | 'reading', target?: Locator) {
    if (target) await tabTo(panel, target)
    const geometry = await transitionFrame(panel, info, `${key}-${view}`, false)
    expect(geometry.width).toBe(width)
    const contrast = await checkContrast(panel, view, expect.soft)
    const before = info.errors.length
    await checkAxe(panel, { reading: view === 'reading', assert: expect.soft })
    return { geometry, contrast, axeClean: info.errors.length === before }
  }
}

/**
 * Revalidate the chosen material after a native skin switch and before/after each outline arrival.
 * @param ctx - The live pane opened through the current skin's native reading route.
 * @param width - The exact selected pane width.
 * @param key - Theme, color scheme and width of this one scoped cell.
 */
async function checkTransitionOutlineWidth(ctx: TransitionContext, width: number, key: string) {
  const { page, panel } = ctx
  const splitter = page.locator('div[data-side="rightbar"]:visible')
  expect(await resizePane(panel, splitter, width)).toBe(width)
  const menu = panel.getByRole('button', { name: 'Course outline', exact: true })
  if ((await menu.getAttribute('aria-expanded')) === 'true') await menu.press('Enter')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  const { first } = russianJourney(panel)
  const marker = panel.getByRole('button', { name: /^Step 1 of 6, text, current, not completed$/u })
  await expect(first).toBeVisible()
  await expect(marker).toHaveAttribute('aria-current', 'step')
  await checkOutlineArrivalContrast(ctx, `dsl85-${key}`, width === 1440)
  await expect(first).toBeVisible()
  await expect(marker).toHaveAttribute('aria-current', 'step')
}

/**
 * Prove the selected owned listener before reading any launch data or injecting clocks.
 * @param page - The unopened browser page for this phase.
 * @param run - The selected existing capture or interaction witness.
 * @param narrowRecovery - Whether the batch resolves exact narrow recovery pairs.
 * @returns The verified port for the native workspace selection.
 */
async function prepareDesignBatch(
  page: Page,
  run: (ctx: DesignContext) => Promise<void>,
  narrowRecovery: boolean,
) {
  const port = russianReadingPort(process.env)
  if (run === checkRemainingNativeControls) expect(port).toBe(43186)
  if (run === checkTransitionAppearance || run === witnessLibraryTrackUpdate)
    expect(port).toBe(43188)
  if (narrowRecovery) expect(port).toBe(completeDsl85Step6 ? 43188 : RUSSIAN_READING_PORT)
  assertProduct2Stand(port)
  // Install before page scripts create timers; only the About arrival probe pauses it.
  if (run === captureAboutProgramDesign) await page.clock.install()
  return port
}

const completionOutlineBoards = russianDesignSupplementCells.filter(
  ([, group]) => group === NARROW_OUTLINE_RECOVERY,
)

/** Fail before any phase can access the stand if the missing-only selection is not exact. */
function assertCompletionSelection() {
  const ids = (process.env.DSH_LEARN_DESIGN_FULL_IDS ?? '').split(',')
  expect(process.env.DSH_LEARN_STEP6_CONTINUE_READING).toBe(RUSSIAN_DESIGN_BATCH)
  expect(russianReadingPort(process.env)).toBe(43188)
  expect(process.env.DSH_LEARN_DESIGN_READING_WITNESS).toBeFalsy()
  expect(process.env.DSH_LEARN_DESIGN_CAPTURED_IDS).toBeFalsy()
  expect(process.env.DSH_LEARN_STEP6_CHANGE_SAMPLE).not.toBe('1')
  expect(completionOutlineBoards).toHaveLength(12)
  expect(ids.toSorted()).toEqual(completionOutlineBoards.map(([id]) => id).toSorted())
  if (requestedCompletionCells) {
    expect(new Set(requestedCompletionCells).size).toBe(requestedCompletionCells.length)
    for (const cell of requestedCompletionCells)
      expect(cell).toMatch(/^(base|claude)-(light|dark)-(300|480|1440)$/u)
  }
  if (outlineGeometryRecheck) expect(requestedCompletionCells).toBeDefined()
  if (settledProgramRecheck) {
    expect(outlineGeometryRecheck).toBe(true)
    expect(requestedCompletionCells).toEqual(['claude-light-300'])
  }
}

/** @param ctx - The verified Russian pane already bound to the exact 12 board originals. */
async function captureCompletionOutline(ctx: DesignContext) {
  expect(ctx.narrowOutlineSelection).toBe('pairs')
  expect(ctx.cells).toHaveLength(12)
  const inventory = {
    outlineBoards: ctx.cells,
    nativeSourceReread: 'same step, same edition, retained confirmed material',
    interruptions: [
      'competing marker while Next is held',
      'resize and Back while material is held',
    ],
    appearance: ['base', 'claude'].flatMap((skin) =>
      ['light', 'dark'].flatMap((scheme) =>
        completionWidths.map((width) => ({ skin, scheme, width })),
      ),
    ),
    appearanceRegions: ['library', 'About', 'program', 'material', 'opening and settled outline'],
    reused: [
      '25 design pairs',
      '640 px theme cells',
      '1440 px Base About and Program',
      'library and outline fill interpolation',
    ],
  }
  writeFileSync(
    ctx.info.outputPath('dsl85-step6-inventory.json'),
    JSON.stringify(inventory, null, 2),
    {
      flag: 'wx',
      mode: 0o600,
    },
  )
  await withTransitionSkin(ctx, 'dsl85-outline-theme-lifecycle.json', async (select) => {
    await select(false, 'establish Base for the exact pairs')
    await setRussianAppearanceScheme(ctx.page, 'light')
    await ctx.panel.getByRole('button', { name: 'Моё обучение', exact: true }).click()
    await captureReadingDesign(ctx)
  })
}

/**
 * Sign in only after the fixed completion selection, runner and listener have been proved.
 * @param ctx - The unopened Playwright page and its scoped Learn pane and evidence location.
 * @returns The scoped native Learn activity observer for the authenticated page.
 */
async function prepareCompletionWitness(ctx: TransitionContext) {
  const { page, panel } = ctx
  assertCompletionSelection()
  const port = russianReadingPort(process.env)
  assertProduct2Stand(port)
  await signIn(page, RUSSIAN_DESIGN_BATCH)
  const activity = observeLearnActivity(page)
  await clickIfVisible(page, /^(Continue|Продолжить)$/u)
  await clickIfVisible(page, /^(Close|Закрыть)$/u)
  await selectDesignWorkspace(page, {
    legacyWitness: true,
    narrowRecovery: false,
    port,
    libraryCapture: false,
  })
  await openLibrary(page)
  await page.setViewportSize({ width: 2300, height: 900 })
  await russianJourney(panel).home.click()
  return activity
}

const nativeChatRows = '[role="treeitem"][data-row-key^="session:"]'
const activeNativeChat = '[data-conversation-variant="main"][data-conversation-session]:visible'

/** @returns Canonical profile of the proved no-sample runner, before reading its private sign-in handoff. */
function retainedAppearanceProfile() {
  const layout = standLayout(stand)
  const profile = join(layout.home, 'profiles', STAND_PROFILE)
  const state = readSampleState(layout.run, join(layout.run, 'state.json'), 43180)
  const canonical = realpathSync(profile) === profile
  if (!canonical || !state || state.sampleRun !== undefined)
    throw new Error('Expected the canonical retained profile on 43180 without a sample process')
  const workspace = join(layout.workspace, nativeReadingChats.retained.workspace)
  if (realpathSync(workspace) !== workspace)
    throw new Error('The retained synthetic workspace is not canonical')
  const owned = ownsSampleProcess({
    pid: state.pid,
    runner: resolve('scripts/stand/serve.ts'),
    root: stand,
    webArguments: standWebArguments(43180),
  })
  if (!owned) throw new Error('The retained profile does not have the ordinary owned runner')
  assertProductListenerChild(productListenerPid(43180), state.pid, true)
  return profile
}

/**
 * Verify the already installed approved release without changing the profile or reading credentials.
 * @param profile - The canonical owned disposable web profile.
 * @returns Whether exact package identity is available within that profile.
 */
function hasRetainedClaude(profile: string): boolean {
  try {
    const manifest = realpathSync(join(profile, 'node_modules', 'dsh-claude-style', 'package.json'))
    const local = relative(profile, manifest)
    if (isAbsolute(local) || local === '..' || local.startsWith(`..${sep}`)) return false
    const bytes = readFileSync(manifest)
    const digest = createHash('sha256').update(bytes).digest('hex')
    // The full approved archive and installed file inventory are checked by the coordinator.
    if (digest !== '93656707cf69b03de1a1444839a09f74d84dc21055c36a29ed1b7ac06d1f5b24') return false
    const value: unknown = JSON.parse(bytes.toString('utf8'))
    const name = responseField(value, 'name')
    return name === 'dsh-claude-style' && responseField(value, 'version') === '0.24.0'
  } catch {
    return false
  }
}

/**
 * Admit exactly the retained synthetic roster, including the previous Archive result.
 * @param page - Authenticated owned page; no opaque values leave its DOM.
 * @returns The existing native chat scope and a proof to recheck after theme/navigation.
 */
async function retainedAppearanceChat(page: Page) {
  await showNativeReadingRoster(page)
  const rows = page.locator(nativeChatRows)
  const row = (title: string) => rows.filter({ has: page.getByText(title, { exact: true }) })
  const linked = row(nativeReadingChats.linked.title)
  const retained = row(nativeReadingChats.retained.title)
  const assertActive = async () => {
    await expect(rows).toHaveCount(2)
    await expect(linked).toHaveAttribute(
      'aria-description',
      /^Archived sessions cannot be opened\./u,
    )
    await expect(retained).toHaveAttribute('aria-selected', 'true')
    const owns = await retained.evaluate((node) => {
      const current = document.querySelector(
        '[data-conversation-variant="main"][data-conversation-session]',
      )
      const id = current?.getAttribute('data-conversation-session')
      return Boolean(id) && node.getAttribute('data-row-key') === `session:${id ?? ''}`
    })
    expect(owns, 'The same retained synthetic conversation owns the panel').toBe(true)
  }
  await assertActive()
  return { ...(await trackNativeChat(page)), assertActive }
}

const retainedAppearanceWidths = [300, 480, 640, 1440] as const
type RetainedSurface =
  | 'my-learning'
  | 'all-courses'
  | 'about'
  | 'program'
  | 'reading'
  | 'outline'
  | 'about-pending'
  | 'about-refusal'
  | 'program-pending'
  | 'program-refusal'
type RetainedReading = ReturnType<typeof observeRetainedReading>
type RetainedAudit = (surface: RetainedSurface, check: () => Promise<void>) => Promise<void>

/**
 * Audit initial pending and initial refusal on separate native openings, never on a Retry.
 * @param panel - The admitted pane; no overlay changes the fixture's durable results.
 * @param surface - Named course region with pending and refusal boards.
 * @param enter - Existing native action for the same course.
 * @param confirm - Observe the same course acknowledgement when the native read succeeds.
 * @param reopenFrom - Return to the exact native opener after the initial pending reply settles.
 * @param ready - Only visible after the genuine ready reply is painted.
 * @param audit - Capture and audit only the reached scoped surface.
 * @param verify - Reprove the retained runner and owning pane before each route registration.
 */
async function retainedCourseFaults(
  panel: Locator,
  surface: 'about' | 'program',
  enter: () => Promise<void>,
  confirm: (action: () => Promise<void>) => Promise<void>,
  reopenFrom: () => Promise<void>,
  ready: Locator,
  audit: RetainedAudit,
  verify: () => Promise<void>,
) {
  const operation = surface === 'about' ? 'getCourse' : 'getProgram'
  const matches = (input: unknown) => exactRussianReadAddress(input, { courseId: russianCourseId })
  const region = panel.locator(
    surface === 'about' ? '.dsh-learn-about-read' : '.dsh-learn-program-structure',
  )
  const retryButton = region.getByRole('button', { name: 'Retry loading', exact: true })
  const held = await armRussianDesignRead(panel.page(), operation, matches, 'hold', verify)
  try {
    await confirm(async () => {
      try {
        await enter()
        await expect.poll(held.seen).toBe(true)
        await audit(`${surface}-pending`, async () => {
          await expect(region.locator(`[data-dsh-learn-skeleton="${surface}"]`)).toBeVisible()
          await expect(retryButton).toHaveCount(0)
        })
      } finally {
        held.release()
      }
    })
  } finally {
    await held.close()
  }
  await expect(ready).toBeVisible()
  await reopenFrom()
  const refusal = await armRussianDesignRead(panel.page(), operation, matches, 'refuse', verify)
  try {
    await enter()
    await expect.poll(refusal.seen).toBe(true)
    await audit(`${surface}-refusal`, async () => {
      await expect(region.getByRole('alert')).toBeVisible()
      await tabTo(panel, retryButton)
    })
  } finally {
    await refusal.close()
  }
  await confirm(() => retryButton.press('Enter'))
  await expect(ready).toBeVisible()
}

/** @param panel - The proved retained pane, on a named native route from this witness. */
async function enterRetainedLearning(panel: Locator) {
  const { home, back } = russianJourney(panel)
  const overlay = panel
    .locator('.dsh-learn-outline-pane')
    .getByRole('navigation', { name: 'Course outline' })
  const menu = panel.getByRole('button', { name: 'Course outline', exact: true })
  if (await overlay.isVisible()) {
    await expect(
      overlay.getByRole('button', { name: 'Unpin course outline', exact: true }),
    ).toHaveCount(0)
    await overlay.locator('[aria-current="page"]').press('Escape')
    await expect(menu).toBeFocused()
    await expect(overlay).toBeHidden()
  }
  const visibleBack = back.filter({ visible: true })
  if (await visibleBack.isVisible()) await visibleBack.press('Enter')
  const heading = panel.getByRole('heading', { name: 'My Learning', exact: true })
  if (!(await heading.isVisible())) await home.filter({ visible: true }).press('Enter')
  await expect(heading).toBeVisible()
  await expect(panel.locator('[data-dsh-learn-list="ready"]:visible')).toBeVisible()
}

/**
 * Match the existing neutral-capture convention without changing fixture state or viewport width.
 * @param panel - The proved Learn pane, with a named reached state already exposed.
 * @param path - The test-private Base Light crop, distinct from the focused capture.
 */
async function captureRetainedNeutral(panel: Locator, path: string) {
  await panel.page().mouse.move(0, 0)
  const neutral = await panel.evaluate((node) => {
    const active = node.ownerDocument.activeElement
    if (active instanceof HTMLElement && node.contains(active)) active.blur()
    const bounds = node.getBoundingClientRect()
    return (bounds.left > 0 || bounds.top > 0) && !node.contains(node.ownerDocument.activeElement)
  })
  expect(neutral, 'The neutral Base Light capture excludes pointer and keyboard focus').toBe(true)
  await panel.screenshot({ path, scale: 'css', animations: 'disabled' })
}

/**
 * Navigate only the affected settled surfaces; compare the genuine card/list projection and
 * open the already-saved exercise again, never an adjacent step or an unconfirmed draft.
 * @param panel - The pane on the retained synthetic conversation.
 * @param reading - Native read and same-place acknowledgement observer.
 * @param width - Exact measured pane width for this cell.
 * @param audit - Records each affected surface separately.
 * @param verify - The guard for each exact read override, after the native retained opening.
 */
async function retainedAppearanceSurfaces(
  panel: Locator,
  reading: RetainedReading,
  width: number,
  audit: RetainedAudit,
  verify: () => Promise<void>,
) {
  const { home, all, back, topics, lesson } = russianJourney(panel)
  const ready = panel.locator('[data-dsh-learn-list="ready"]')
  const recent = panel.getByRole('list', { name: 'Recent courses', exact: true })
  const rows = panel.getByRole('list', { name: 'Learning now', exact: true })
  const pager = panel.getByRole('navigation', { name: 'Course pages', exact: true })
  const title = { name: russianTitle, exact: true }
  const continuation = { name: `Continue ${russianTitle}`, exact: true }
  const search = panel.getByRole('textbox', { name: 'Search by course title' })
  const about = panel.getByRole('button', { name: 'Continue', exact: true })
  const program = panel.getByRole('button', { name: 'Course Content', exact: true })
  const outlineMenu = panel.getByRole('button', { name: 'Course outline', exact: true })
  await enterRetainedLearning(panel)
  await audit('my-learning', async () => {
    await expect(recent.getByText('2.1 Введение в асинхронность', { exact: true })).toBeVisible()
    await expect(
      recent.getByText('Completed 0 of 6 steps in the lesson', { exact: true }),
    ).toBeVisible()
    await expect(recent.getByRole('button', continuation)).toBeVisible()
    await expect(rows.getByRole('button', continuation)).toBeVisible()
    const positions = await libraryGeometry(panel)
    expect(positions.pager?.y).toBeLessThan(positions.firstRow?.y ?? 0)
    expect(positions.activity?.y).toBeLessThan(positions.pager?.y ?? 0)
    const compact = rows.getByRole('button', continuation)
    await compact.scrollIntoViewIfNeeded()
    await rows.getByRole('button', title).press('Tab')
    await expect(compact).toBeFocused()
    expect(await compact.evaluate((node) => node.matches(':focus-visible'))).toBe(true)
    await checkContrast(panel, 'retained-continue')
  })
  await all.click()
  await expect(ready).toBeVisible()
  const allRows = panel.getByRole('list', { name: 'Courses', exact: true })
  await audit('all-courses', async () => {
    await expect(allRows.getByRole('button', continuation)).toBeVisible()
    await expect(pager).toBeVisible()
    const positions = await libraryGeometry(panel)
    expect(positions.pager?.y).toBeLessThan(positions.firstRow?.y ?? 0)
    await tabTo(panel, search)
    await checkContrast(panel)
  })
  const openAbout = () => allRows.getByRole('button', title).press('Enter')
  const confirmAbout = (action: () => Promise<void>) => reading.about(action)
  const returnToAll = async () => {
    await back.press('Enter')
    await expect(allRows.getByRole('button', title)).toBeVisible()
  }
  await retainedCourseFaults(
    panel,
    'about',
    openAbout,
    confirmAbout,
    returnToAll,
    topics,
    audit,
    verify,
  )
  await expect(topics).toBeVisible()
  await audit('about', async () => {
    await tabTo(panel, about)
    await checkContrast(panel, 'retained-continue')
    await panel.page().keyboard.press('Tab')
    await expect(program).toBeFocused()
    await checkContrast(panel, 'about')
  })
  await retainedCourseFaults(
    panel,
    'program',
    () => program.press('Enter'),
    (action) => action(),
    async () => {
      await enterRetainedLearning(panel)
      await all.press('Enter')
      await expect(allRows.getByRole('button', title)).toBeVisible()
      await confirmAbout(openAbout)
      await expect(program).toBeVisible()
    },
    lesson,
    audit,
    verify,
  )
  await expect(lesson).toBeVisible()
  await audit('program', async () => {
    await tabTo(panel, lesson)
    await checkContrast(panel, 'program')
  })
  await home.click()
  await expect(ready).toBeVisible()
  await reading.reading(() => recent.getByRole('button', continuation).press('Enter'), false)
  await audit('reading', async () => {
    await expect(outlineMenu).toHaveAttribute('aria-expanded', 'false')
    await checkLessonStrip(panel, width, 6)
    const input = panel.getByRole('textbox', { name: 'Answer', exact: true })
    await expect.poll(async () => (await input.inputValue()) === 'event loop').toBe(true)
    await tabTo(panel, input)
    expect(await input.evaluate((node) => node.matches(':focus-visible'))).toBe(true)
    await checkContrast(panel, 'retained-draft')
    await tabTo(panel, panel.getByRole('button', { name: 'Next step', exact: true }))
    await checkContrast(panel, 'reading')
  })
  if (width === 1440) return // Opening the wide outline would persist a different preference.
  await outlineMenu.press('Enter')
  const outline = panel.getByRole('navigation', { name: 'Course outline', exact: true })
  const current = outline.locator('[aria-current="page"]')
  await audit('outline', async () => {
    await expect(current).toHaveAccessibleName(/^2\.1 Введение в асинхронность(?: |$)/u)
    await expect(current).toBeFocused()
    expect(await current.evaluate((node) => node.matches(':focus-visible'))).toBe(true)
    await checkContrast(panel, 'outline')
  })
  await current.press('Escape')
  await expect(outlineMenu).toBeFocused()
  await expect(outline).toBeHidden()
}

/**
 * Independently record each theme/scheme/width and its reached surfaces. Failures are not waivers;
 * keep other cells runnable and leave each unentered surface marked unrun.
 * @param ctx - The existing ordinary Playwright page, pane and artifact location.
 * @param ctx.page - Signed in through the existing exact-port handoff.
 * @param ctx.panel - The scoped installed Learn pane.
 * @param ctx.info - Private appearance receipts, without identifiers or user content.
 */
async function checkRetainedAppearance({ page, panel, info }: TransitionContext) {
  const profile = retainedAppearanceProfile()
  const claude = hasRetainedClaude(profile)
  const results: Record<
    string,
    { width: number | null; surfaces: Partial<Record<RetainedSurface, string>>; interrupted?: true }
  > = {}
  const surfaces: RetainedSurface[] = [
    'my-learning',
    'all-courses',
    'about',
    'about-pending',
    'about-refusal',
    'program',
    'program-pending',
    'program-refusal',
    'reading',
    'outline',
  ]
  const themes = ['base', 'claude'] as const
  const schemes = ['light', 'dark'] as const
  for (const theme of themes)
    for (const scheme of schemes)
      for (const width of retainedAppearanceWidths) {
        const reason =
          theme === 'claude' && !claude
            ? 'unrun: approved installed release unavailable'
            : 'unrun: not reached'
        results[`${theme}-${scheme}-${String(width)}`] = {
          width: null,
          surfaces: Object.fromEntries(surfaces.map((surface) => [surface, reason])),
        }
      }
  let stage = 'install retained startup guard'
  let primaryFailure: string | null = null
  let presentationCleanup: 'not-needed' | 'restored' | 'failed' = 'not-needed'
  let observerCleanup: 'settled' | 'unsettled' = 'settled'
  let pageCleanup: 'closed' | 'failed' = 'closed'
  const unexpected: Partial<
    Record<string, Partial<Record<ReturnType<typeof retainedUnexpectedCategory>, number>>>
  > = {}
  const reading = observeRetainedReading(page, (category) => {
    const counts = (unexpected[stage] ??= {})
    counts[category] = (counts[category] ?? 0) + 1
  })
  /** Keep cleanup evidence separate from the primary failure, even if the observer is unsettled. */
  async function closeRetainedPage() {
    stage = 'retained cleanup'
    reading.sealGuard()
    try {
      await page.context().close()
    } catch {
      pageCleanup = 'failed'
    }
    try {
      reading.close()
    } catch {
      observerCleanup = 'unsettled'
    }
  }
  /** Fail on a cleanup-only error without replacing an earlier native stage failure. */
  function verifyRetainedExit() {
    if (primaryFailure !== null) throw new Error(`Retained appearance stopped: ${primaryFailure}`)
    expect(observerCleanup, 'Retained observer cleanup').toBe('settled')
    expect(pageCleanup, 'Retained page cleanup').toBe('closed')
    expect(presentationCleanup, 'Retained viewport cleanup').toBe('restored')
  }
  try {
    await reading.installGuard()
    stage = 'native sign-in'
    await signIn(page, false, '43180')
    reading.verifySettled()
    stage = 'native retained roster'
    await clickIfVisible(page, 'Close')
    const chat = await retainedAppearanceChat(page)
    reading.admitFixture()
    stage = 'open retained Learn pane'
    await reading.reading(async () => {
      await openLibrary(page)
      stage = 'initial retained acknowledgement'
    }, true)
    expect(await chat.originalScope(panel)).toBe(true)
    const viewport = page.viewportSize()
    const original = await panel.boundingBox()
    if (!viewport || !original) throw new Error('Cannot observe the retained appearance pane')
    const splitter = page.locator('div[data-side="rightbar"]:visible')
    await page.setViewportSize({ width: 2300, height: viewport.height })
    try {
      stage = 'establish native theme'
      await checkThemes()
      reading.sealGuard()
      await chat.assertActive()
      await openLibrary(page)
      expect(await chat.originalScope(panel)).toBe(true)
    } finally {
      reading.sealGuard()
      try {
        await page.emulateMedia({ colorScheme: null })
        try {
          await openLibrary(page)
          expect(await resizePane(panel, splitter, original.width)).toBe(original.width)
        } finally {
          await page.setViewportSize(viewport)
        }
        presentationCleanup = 'restored'
      } catch {
        presentationCleanup = 'failed'
      }
    }

    /** Establish the original theme branch without changing native appearance checks. */
    async function checkThemes() {
      if (claude) {
        await withInstalledClaude(page, info, chat.selectOriginalChat, () => inspect('claude'), {
          checkBase: () => inspect('base'),
          beforeRestore: () => {
            reading.sealGuard()
          },
        })
      } else {
        await expect(page.locator('body[data-dsh-claude-style]')).toHaveCount(0)
        await inspect('base')
      }
    }

    /** @param theme - The proved native installed presentation for this portion of the matrix. */
    async function inspect(theme: 'base' | 'claude') {
      await openLibrary(page)
      expect(await chat.originalScope(panel)).toBe(true)
      await page.addScriptTag({ content: axe.source })
      const verify = async () => {
        retainedAppearanceProfile()
        reading.verifySettled()
        await chat.assertActive()
        expect(await chat.originalScope(panel)).toBe(true)
      }
      for (const scheme of schemes)
        for (const width of retainedAppearanceWidths) {
          const key = `${theme}-${scheme}-${String(width)}`
          const cell = results[key]
          if (!cell) throw new Error('Missing retained appearance cell')
          try {
            stage = `${key} retained ownership and settled observer`
            await verify()
            await enterRetainedLearning(panel)
            stage = `${key} exact width and native route`
            await setRussianAppearanceScheme(page, scheme)
            cell.width = await resizePane(panel, splitter, width)
            expect(cell.width).toBe(width)
            if (width === 1440)
              cell.surfaces.outline = 'unrun: would change saved outline preference'
            await retainedAppearanceSurfaces(
              panel,
              reading,
              width,
              async (surface, check) => {
                cell.surfaces[surface] = 'fail'
                const before = info.errors.length
                const passed = await check().then(
                  () => true,
                  () => false,
                )
                expect.soft(passed, `${key} ${surface} controls and geometry`).toBe(true)
                expect
                  .soft((await panel.boundingBox())?.width, `${key} ${surface} width`)
                  .toBe(width)
                await panel.screenshot({ path: info.outputPath(`dsl12-${key}-${surface}.png`) })
                await checkAxe(panel, {
                  reading: surface === 'reading' || surface === 'outline',
                  assert: expect.soft,
                })
                if (theme === 'base' && scheme === 'light') {
                  await captureRetainedNeutral(
                    panel,
                    info.outputPath(`dsl12-${key}-${surface}-neutral.png`),
                  )
                }
                if (info.errors.length === before) cell.surfaces[surface] = 'pass'
              },
              verify,
            )
            await chat.assertActive()
            stage = `${key} retained acknowledgements`
            reading.verifySettled()
          } finally {
            // Audit failures are soft and isolated. An ambiguous route or acknowledgement stops
            // the matrix rather than carrying a write allowance or unknown page into another cell.
            if (surfaces.some((surface) => cell.surfaces[surface] === 'unrun: not reached'))
              cell.interrupted = true
          }
        }
    }
  } catch {
    // Raw locator failures can include the signed navigation or opaque native state.
    primaryFailure = stage
  } finally {
    await closeRetainedPage()
    writeFileSync(
      info.outputPath('dsl12-retained-appearance.json'),
      JSON.stringify({
        use: 'surface observations; require separately reported Playwright outcome',
        claudeInstalled: claude,
        startupAdmission: 'No visual-only native create admission was proved',
        primaryFailure,
        unexpected,
        guard:
          'Context HTTP guard for owned Learn RPC and native session creation; service workers blocked',
        cleanup: {
          presentation: presentationCleanup,
          page: pageCleanup,
          observer: observerCleanup,
        },
        remaining: [
          'material pending/refusals and late recent anchors: no independently guaranteed read on the retained route',
          'empty or failed draft and wide outline shown: require changing retained state',
          'two recent cards and later outline lesson: would need another saved last place',
          'eligibility and other progress states: no matching native records',
        ],
        results,
      }),
      { flag: 'wx', mode: 0o600 },
    )
  }
  verifyRetainedExit()
}

/** @param page - Select an observable roster including the exact archived row after Archive. */
async function showNativeReadingRoster(page: Page) {
  await clickIfVisible(page, /^(Open sidebar|Открыть боковую панель)$/u)
  const options = page.getByRole('button', {
    name: /^(View options|Посмотреть варианты)$/u,
    exact: true,
  })
  for (const name of [
    /^(In one list|В одном списке)$/u,
    /^(All conversations \(show archived\)|Все разговоры \(показать в архиве\))$/u,
  ]) {
    await options.click()
    await page.getByText(name, { exact: true }).click()
  }
}

/**
 * Match only the native archive of the exact linked fixture row, and require its durable reply.
 * @param page - Owned page with the two verified native fixture chats.
 * @param row - Exact inactive synthetic course conversation, proved against its original identity.
 * @param linkedId - Opaque native identity kept in memory.
 */
async function archiveNativeReadingChat(page: Page, row: Locator, linkedId: string) {
  const acknowledgement = page
    .waitForResponse((response) => {
      const request = response.request()
      if (request.url() !== 'http://127.0.0.1:43180/api/workspace/archiveSession') return false
      if (request.method() !== 'POST' || request.redirectedFrom() !== null) return false
      if (request.serviceWorker() !== null || request.frame() !== page.mainFrame()) return false
      const body: unknown = request.postDataJSON()
      if (responseField(body, 'method') !== 'workspace/archiveSession') return false
      const args = responseField(responseField(body, 'payload'), 'args')
      return exactRussianReadAddress(responseField(args, 'request'), { sessionId: linkedId })
    })
    .catch(() => undefined)
  await row.click({ button: 'right' })
  await page
    .getByRole('menuitem', { name: /^(Archive session|Архив сеанса)$/u, exact: true })
    .click()
  const response = await acknowledgement
  if (!response?.ok()) throw new Error('The exact fixture Archive was not acknowledged')
  const reply: unknown = await response.json().catch(() => undefined)
  const result = responseField(reply, 'result')
  expect(responseField(result, 'ok')).toBe(true)
  const archive = responseField(responseField(result, 'value'), 'archivedSessionIds')
  const exact = Array.isArray(archive) && archive.length === 1 && archive[0] === linkedId
  expect(exact, 'Only the linked fixture chat was archived').toBe(true)
}

/** @param ctx - Existing board-free Russian witness on the reserved port, with no route overrides. */
async function checkNativeReadingDraft(ctx: TransitionContext) {
  const { page, panel } = ctx
  const rows = page.locator(nativeChatRows)
  const row = (title: string) => rows.filter({ has: page.getByText(title, { exact: true }) })
  const linked = row(nativeReadingChats.linked.title)
  const retained = row(nativeReadingChats.retained.title)
  const current = page.locator(activeNativeChat)
  const sessionId = async (item: Locator) =>
    (await item.getAttribute('data-row-key'))?.slice('session:'.length)
  const assertActive = async (item: Locator, id: string) => {
    await expect(item).toHaveAttribute('aria-selected', 'true')
    await expect
      .poll(async () => (await current.getAttribute('data-conversation-session')) === id)
      .toBe(true)
  }
  await showNativeReadingRoster(page)
  const linkedId = await sessionId(linked)
  const retainedId = await sessionId(retained)
  if (!linkedId || !retainedId || linkedId === retainedId)
    throw new Error('The two exact synthetic fixture chats could not be established')
  await linked.click()
  await assertActive(linked, linkedId)
  const verifyRoster = async (archived: boolean) => {
    await expect(rows).toHaveCount(2)
    expect((await sessionId(linked)) === linkedId).toBe(true)
    expect((await sessionId(retained)) === retainedId).toBe(true)
    await assertActive(archived ? retained : linked, archived ? retainedId : linkedId)
    await expect(retained).not.toHaveAttribute('aria-description', /.+/u)
    if (archived)
      await expect(linked).toHaveAttribute(
        'aria-description',
        /^(Archived sessions cannot be opened\.|Архивированные сеансы невозможно открыть\.)/u,
      )
    else await expect(linked).not.toHaveAttribute('aria-description', /.+/u)
  }
  await witnessNativeDraft({
    ...ctx,
    async open() {
      await openLibrary(page)
      await expect(panel).toBeVisible()
      expect(await resizePane(panel, page.locator('div[data-side="rightbar"]:visible'), 1440)).toBe(
        1440,
      )
    },
    async switchWhileEditing() {
      // The fixture registered the two rows in distinct, verified workspace directories.
      await retained.click()
      await assertActive(retained, retainedId)
      await openLibrary(page)
    },
    async archive() {
      await assertActive(retained, retainedId)
      await expect(linked).toHaveAttribute('aria-selected', 'false')
      expect((await sessionId(linked)) === linkedId).toBe(true)
      assertProduct2Stand(43180)
      await archiveNativeReadingChat(page, linked, linkedId)
    },
    verifyRoster,
    async restart() {
      assertProduct2Stand(43180)
      const statePath = join(stand, 'run', 'state.json')
      const run = join(stand, 'run')
      const before = readSampleState(run, statePath, 43180)
      const profile = join(standLayout(stand).home, 'profiles', STAND_PROFILE)
      if (realpathSync(profile) !== profile) throw new Error('The reading profile is not canonical')
      const fingerprint = () => {
        const { dev, ino, birthtimeNs } = lstatSync(profile, { bigint: true })
        return `${String(dev)}:${String(ino)}:${String(birthtimeNs)}`
      }
      const identity = fingerprint()
      // Ordinary `start` admits this same profile only after its namespace is retired.
      await page.goto('about:blank')
      const pid = await restartNativeReadingStand()
      const after = readSampleState(run, statePath, 43180)
      if (after?.pid !== pid || after.sampleRun !== undefined || before?.pid === pid)
        throw new Error('Could not prove the new ordinary process on the same stand')
      if (fingerprint() !== identity)
        throw new Error('The restarted profile is not the same directory')
      assertProductListenerChild(productListenerPid(43180), pid, true)
    },
    async reopen() {
      await signIn(page, RUSSIAN_DESIGN_BATCH)
      await clickIfVisible(page.getByRole('dialog'), /^(Close|Закрыть)$/u)
      await showNativeReadingRoster(page)
      await verifyRoster(true)
      await openLibrary(page)
    },
  })
}

if (completeDsl85Step6) assertCompletionSelection()

if (auditDsl86BaseLightLauncher) {
  test.describe('placeholder DSL86 G1/05 launcher', () => {
    test.use({ locale: 'ru-RU' })

    test('Base Light: closed sidebar launcher at 320 CSS px', async ({ page }, info) => {
      const port = russianReadingPort(process.env)
      expect(port).toBe(43186)
      assertProduct2Stand(port)
      await signIn(page, RUSSIAN_DESIGN_BATCH, String(port))
      await dismissRussianPreviewNotice(page)
      await selectDesignWorkspace(page, {
        legacyWitness: false,
        narrowRecovery: false,
        port,
        libraryCapture: false,
      })
      await page.setViewportSize({ width: 2300, height: 900 })
      await setRussianAppearanceScheme(page, 'light')
      await expect(page.locator('body[data-dsh-claude-style]')).toHaveCount(0)
      await openLibrary(page)
      const panel = page.locator(`${panelSelector}:visible`)
      await expect(panel).toBeVisible()
      await auditBaseLightLauncher({ page, panel, info })
    })
  })
}

if (auditGruvbox) {
  test('placeholder DSL86 Gruvbox Dark Medium: ready All Courses at 640 CSS px', async ({
    page,
  }, info) => {
    expect(process.env.DSH_LEARN_STEP6_CONTINUE_READING).toBe(RUSSIAN_DESIGN_BATCH)
    expect(russianReadingPort(process.env)).toBe(43186)
    expect(process.env.DSH_LEARN_STEP6_CHANGE_SAMPLE).not.toBe('1')
    assertProduct2Stand(43186)
    await signIn(page, RUSSIAN_DESIGN_BATCH, '43186')
    await closeDsl83GetStarted(page)
    // The retained fixture already has this workspace. Do not register another one.
    if ((await workspacePicker(page).textContent())?.trim() !== 'workspace')
      await selectWorkspace(page, 'workspace')
    await page.setViewportSize({ width: 2300, height: 900 })
    await openLibrary(page)
    const panel = page.locator(`${panelSelector}:visible`)
    await auditWidth(panel, 640)
    await auditGruvboxReadyList(panel, info, (offset, action) =>
      observeDuring(page, 'listCourses', action, (request) => {
        const read = unaryAddress(request, 'listCourses')
        return exactRussianReadAddress(read?.input, { offset })
      }),
    )
  })
}

if (auditDsl86) {
  test.describe('placeholder DSL86 G1 installed audit', () => {
    test.use({ locale: 'ru-RU' })

    // About and settled Program can persist the course preference; the named run is read-only.
    const named = [['01 native library paging on the named fixture', auditNamedPaging]] as const
    const unresolved = [
      ['03 Claude Light saved-link cascade', auditSavedLink],
      ['05 native launcher and selected tab', auditNativeSidebar],
    ] as const
    const operational = [
      ['01 native library paging and search', auditPaging],
      ['01 native About and exact Back', auditAbout],
      ['02 native Program and retained outline', auditProgram],
      ['02 Claude Light settled Program row metrics', auditProgramMetrics],
      ...unresolved,
      ['04 single native study mark and readback', auditStudy],
    ] as const
    const witnesses = auditDsl86NamedPaging
      ? named
      : auditDsl86Unresolved
        ? unresolved
        : operational

    // Keep default (independent) test semantics with the stock single worker and no retries.
    for (const [title, witness] of witnesses) {
      test(title, async ({ page }, info) => {
        test.setTimeout(180_000)
        const port = russianReadingPort(process.env)
        expect(process.env.DSH_LEARN_STEP6_CONTINUE_READING).toBe(RUSSIAN_DESIGN_BATCH)
        expect(port).toBe(43186)
        expect(process.env.DSH_LEARN_STEP6_CHANGE_SAMPLE).not.toBe('1')
        if (auditDsl86NamedPaging) {
          expect(process.env.DSH_LEARN_DESIGN_FULL_IDS).toBeFalsy()
          expect(process.env.DSH_LEARN_DESIGN_CAPTURED_IDS).toBeFalsy()
        }
        assertProduct2Stand(port)
        const activity = auditDsl86NamedPaging ? observeLearnActivity(page, true) : undefined
        await signIn(page, RUSSIAN_DESIGN_BATCH, String(port))
        await dismissRussianPreviewNotice(page)
        await selectDesignWorkspace(page, {
          legacyWitness: false,
          narrowRecovery: false,
          port,
          libraryCapture: false,
        })
        await page.setViewportSize({ width: 2300, height: 900 })
        await openLibrary(page)
        const panel = page.locator(`${panelSelector}:visible`)
        await auditWidth(panel, 640)
        const ctx = { page, panel, info }
        await withTransitionSkin(ctx, 'dsl86-theme-lifecycle.json', async (select) => {
          await witness({
            ...ctx,
            async theme(skin, scheme) {
              await select(skin === 'claude', `${skin}-${scheme}`)
              await setRussianAppearanceScheme(page, scheme)
            },
            read(operation, address, action) {
              return observeDuring(page, operation, action, (request) => {
                const read = unaryAddress(request, operation)
                return exactRussianReadAddress(read?.input, address)
              })
            },
            proveStudyTarget() {
              assertProduct2Stand(43186)
              const { origin, search, hash, username, password } = new URL(page.url())
              if (origin !== 'http://127.0.0.1:43186' || search || hash || username || password)
                throw new Error('The clean DSL86 study page is no longer owned')
            },
          })
        }).finally(() => {
          if (!activity) return
          expect.soft(activity.unexpectedOperations, 'No Learn writes').toBe(0)
          expect.soft(activity.materialReads, 'No Learn material opened').toBe(0)
        })
      })
    }
  })
}

/**
 * Drive the existing reading-only phase without a board, appearance fixture or routed response.
 * @param fixtures - The ordinary Playwright page fixture.
 * @param fixtures.page - Canonical disposable page, initially unopened.
 * @param info - Private destination for the allowlisted witness result.
 */
async function runNativeReadingPhase({ page }: { page: Page }, info: TestInfo) {
  test.setTimeout(240_000)
  const hasSampleChange = process.env.DSH_LEARN_STEP6_CHANGE_SAMPLE === '1'
  const hasBoardSelection =
    Boolean(process.env.DSH_LEARN_DESIGN_FULL_IDS) ||
    Boolean(process.env.DSH_LEARN_DESIGN_CAPTURED_IDS)
  expect(
    hasSampleChange || hasBoardSelection,
    'Native reading requires a board-free sample without changes',
  ).toBe(false)
  const completed = await (async () => {
    assertProduct2Stand(43180)
    await signIn(page, RUSSIAN_DESIGN_BATCH)
    await clickIfVisible(page, /^(Continue|Продолжить)$/u)
    await clickIfVisible(page, /^(Close|Закрыть)$/u)
    await page.setViewportSize({ width: 2300, height: 900 })
    await checkNativeReadingDraft({ page, panel: page.locator(`${panelSelector}:visible`), info })
  })().then(
    () => true,
    () => false,
  )
  // The raw error can include the launcher, archive address or chat markup.
  expect(completed, 'The native draft and archive witness did not complete').toBe(true)
}

function registerRussianPhase(
  name: string,
  capture: (fixtures: { page: Page }, info: TestInfo) => Promise<void>,
) {
  test(name, nativeReadingWitness(process.env) ? runNativeReadingPhase : capture)
}

const nativeChoiceWitness =
  process.env.DSH_LEARN_STEP6_CONTINUE_READING === RUSSIAN_DESIGN_BATCH &&
  process.env.DSH_LEARN_DESIGN_READING_WITNESS === NATIVE_CHOICE_WITNESS
const nativeChoiceLoss =
  process.env.DSH_LEARN_STEP6_CONTINUE_READING === RUSSIAN_DESIGN_BATCH &&
  process.env.DSH_LEARN_DESIGN_READING_WITNESS === NATIVE_CHOICE_LOSS_WITNESS
const nativeChoiceTransition =
  process.env.DSH_LEARN_DESIGN_READING_WITNESS === 'dsl21-choice-transition'

if (nativeChoiceTransition) {
  expect(process.env.DSH_LEARN_STEP6_CONTINUE_READING).toBe(RUSSIAN_DESIGN_BATCH)
  expect(process.env.DSH_LEARN_DESIGN_FULL_IDS).toBeFalsy()
  expect(process.env.DSH_LEARN_DESIGN_CAPTURED_IDS).toBeFalsy()
  expect(process.env.DSH_LEARN_STEP6_CHANGE_SAMPLE).not.toBe('1')
  expect(process.env.DSH_LEARN_RUSSIAN_DESIGN_PORT).toBeUndefined()
  expect(completeDsl85Step6).toBe(false)
}

if (nativeChoiceWitness || nativeChoiceLoss || nativeChoiceTransition) {
  test.describe('placeholder Russian native choice', () => {
    const strictChoice = nativeChoiceLoss || nativeChoiceTransition
    test.use({ locale: 'ru-RU', ...(strictChoice ? { serviceWorkers: 'block' } : {}) })
    const title = nativeChoiceTransition
      ? 'observe native choice task-fetch transitions at 640'
      : nativeChoiceLoss
        ? 'keep one real choice result after its native HTTP submit reply is lost'
        : 'grade the shared choice lesson through the actual Learn panel'
    test(title, async ({ page }, info) => {
      test.setTimeout(nativeChoiceTransition ? 150_000 : 90_000)
      expect(process.env.DSH_LEARN_STEP6_CHANGE_SAMPLE).not.toBe('1')
      expect(process.env.DSH_LEARN_DESIGN_FULL_IDS).toBeFalsy()
      expect(process.env.DSH_LEARN_DESIGN_CAPTURED_IDS).toBeFalsy()
      if (nativeChoiceLoss)
        expect(process.env.DSH_LEARN_RUSSIAN_DESIGN_PORT === undefined, 'No port override').toBe(
          true,
        )
      const port = russianReadingPort(process.env)
      assertProduct2Stand(port, strictChoice)
      await signIn(page, RUSSIAN_DESIGN_BATCH)
      await dismissRussianPreviewNotice(page)
      await selectDesignWorkspace(page, {
        legacyWitness: false,
        narrowRecovery: false,
        port,
        libraryCapture: true,
      })
      const panel = page.locator(`${panelSelector}:visible`)
      const verify = () => {
        assertProduct2Stand(port, strictChoice)
        expect(new URL(page.url()).origin === `http://127.0.0.1:${String(port)}`).toBe(true)
      }
      if (nativeChoiceLoss) {
        await witnessNativeChoiceLoss({ page, panel, info }, verify, () => openLibrary(page))
      } else {
        await openLibrary(page)
        if (nativeChoiceTransition)
          await witnessNativeChoiceTransition({ page, panel, info }, verify)
        else await witnessNativeChoice(panel, verify)
      }
    })
  })
}

if (
  process.env.DSH_LEARN_STEP6_CONTINUE_READING === RUSSIAN_DESIGN_BATCH &&
  !auditDsl86 &&
  !auditDsl86BaseLightLauncher &&
  !auditGruvbox &&
  !nativeChoiceWitness &&
  !nativeChoiceLoss &&
  !nativeChoiceTransition &&
  !(completeDsl85Step6 && recheckCompletion)
) {
  const readingWitness = process.env.DSH_LEARN_DESIGN_READING_WITNESS
  const controlsWitness = readingWitness === 'dsl84-native-controls'
  const transitionAppearance =
    readingWitness === 'dsl85-transition-appearance' || readingWitness === transitionClaude
  const libraryTrack = readingWitness === 'dsl85-library-track'
  const legacyWitness =
    readingWitness === LEGACY_IMAGE_WITNESS ||
    controlsWitness ||
    transitionAppearance ||
    libraryTrack
  const readingOnly =
    legacyWitness ||
    readingWitness === POPULATED_OUTLINE_ONLY ||
    readingWitness === NATIVE_MATERIAL_ONLY
  const phases = [
    { name: 'ready library', groups: ['LIB-LIST'], run: captureReadyDesign },
    { name: 'pending library', groups: ['LIB-LOAD'], run: capturePendingLibraryWithGeometry },
    { name: 'library refusal and Retry', groups: ['LIB-ERROR'], run: captureLibraryErrorDesign },
    {
      name: 'About and pending program',
      groups: ['LIB-ABOUT', 'NAV-LOAD', 'NAV-PROGRAM', 'NAV-ERROR'],
      accepts: (cell: DesignCell) =>
        cell.group === 'LIB-ABOUT' || cell.group === 'NAV-LOAD' || isAboutProgramDesign(cell.id),
      run: captureAboutProgramDesign,
    },
    {
      name: 'outline and material',
      groups: ['NAV-PROGRAM', 'TEXT-STEP', NARROW_OUTLINE_RECOVERY],
      accepts: (cell: DesignCell) => cell.group !== 'NAV-PROGRAM' || !isAboutProgramDesign(cell.id),
      run: captureReadingDesign,
    },
  ]
  test.describe('placeholder Russian design capture batch', () => {
    // The board-free legacy witness registers a fresh workspace through the exact English picker.
    test.use({ locale: legacyWitness ? 'en-US' : 'ru-RU' })
    for (const phase of phases) {
      if (completeDsl85Step6 && phase.run !== captureReadingDesign) continue
      if (readingOnly && phase.run !== captureReadingDesign) continue
      let run = phase.run
      if (controlsWitness) run = checkRemainingNativeControls
      if (transitionAppearance) run = checkTransitionAppearance
      if (libraryTrack) run = witnessLibraryTrackUpdate
      registerRussianPhase(phase.name, async ({ page }, info) => {
        test.setTimeout(240_000)
        const panel = page.locator(`${panelSelector}:visible`)
        const capture = designCapture(
          {
            page,
            panel,
            info,
            readRows: () => observeRussianLibrary(panel, info, false),
            observeOrdinaryProgram: (button, open) => recordDesignProgramTiming(button, open, info),
            reopenLibrary: async () => {
              // The native reload dialog can cover the splitter and navigation without hiding
              // their DOM. Dismiss its own Close action, not an arbitrary panel control.
              const dialog = page.getByRole('dialog')
              await clickIfVisible(dialog, /^(Close|Закрыть)$/u)
              await expect(dialog).toHaveCount(0)
              await openLibrary(page)
            },
          },
          readingOnly ? [] : phase.groups,
          phase.accepts,
        )
        test.skip(
          !readingOnly && capture.ctx.cells.length === 0,
          'Prior exact frames preserved for this family',
        )
        let unfinished = 'The phase did not obtain the exact fixture state'
        try {
          expect(process.env.DSH_LEARN_STEP6_CHANGE_SAMPLE).not.toBe('1')
          const narrowRecovery = capture.ctx.cells.some(
            (cell) => cell.group === NARROW_OUTLINE_RECOVERY,
          )
          const port = await prepareDesignBatch(page, run, narrowRecovery)
          await signIn(page, RUSSIAN_DESIGN_BATCH)
          await clickIfVisible(page, /^(Continue|Продолжить)$/u)
          await clickIfVisible(page, /^(Close|Закрыть)$/u)
          const libraryCapture = phase.groups.some((group) =>
            ['LIB-LIST', 'LIB-LOAD', 'LIB-ERROR'].includes(group),
          )
          await selectDesignWorkspace(page, { legacyWitness, narrowRecovery, port, libraryCapture })
          await openLibrary(page)
          await page.setViewportSize({ width: 2300, height: 900 })
          await setRussianAppearanceScheme(page, 'light')
          const nativeActivity = observeLearnActivity(page)
          await panel.getByRole('button', { name: /^(My Learning|Моё обучение)$/u }).click()
          if (capture.ctx.fullHeight && phase.name === 'ready library') {
            const viewportEvidence = await transitionFrame(
              panel,
              info,
              'design-observed-scrollbar',
              false,
            )
            writeFileSync(
              info.outputPath('design-observed-scrollbar.json'),
              JSON.stringify(
                {
                  nativeScrollbarGutter: viewportEvidence.nativeScrollbarGutter,
                  paneGutter: viewportEvidence.paneGutter,
                },
                null,
                2,
              ),
              { mode: 0o600, flag: 'wx' },
            )
          }
          if (completeDsl85Step6) await captureCompletionOutline(capture.ctx)
          else await run(capture.ctx)
          expect(nativeActivity.unexpectedOperations).toBe(0)
        } catch (error) {
          unfinished = browserErrorDetail(error, observations.get(page)?.privateValues ?? [])
          expect(unfinished, 'Design capture phase could not complete').toBe('')
        } finally {
          capture.finish(unfinished)
        }
      })
    }
  })
}

if (completeDsl85Step6) {
  test.describe('placeholder DSL85 missing Step 6 witnesses', () => {
    test('retain the same installed edition during native source recovery', async ({
      page,
    }, info) => {
      test.skip(recheckCompletion, 'The fixture source retirement already succeeded')
      const panel = page.locator(`${panelSelector}:visible`)
      const activity = await prepareCompletionWitness({ page, panel, info })
      await proveNativeSourceReread(
        { page, panel, info, privateValues: observations.get(page)?.privateValues ?? [] },
        'same-step',
      )
      expect(activity.unexpectedOperations).toBe(0)
    })
    test('keep only the latest reading route through competing input, resize and Back', async ({
      page,
    }, info) => {
      test.skip(recheckCompletion && !reducedCompletion, 'Only the requested pending theme cells')
      const ctx = { page, panel: page.locator(`${panelSelector}:visible`), info }
      const activity = await prepareCompletionWitness(ctx)
      await withTransitionSkin(ctx, 'dsl85-interruption-theme-lifecycle.json', async (select) => {
        await select(false, 'establish Base for interrupted reading')
        await setRussianAppearanceScheme(page, 'light')
        await russianJourney(ctx.panel).home.click()
        await witnessMissingReadingInterruptions(ctx, reducedCompletion ? 'reduced' : 'normal')
      })
      expect(activity.unexpectedOperations).toBe(0)
    })
    test('audit only missing Base and Claude Light and Dark widths', async ({ page }, info) => {
      test.skip(
        recheckCompletion && !requestedCompletionCells,
        'Only the missing reduced-motion reading path',
      )
      test.setTimeout(240_000)
      const ctx = { page, panel: page.locator(`${panelSelector}:visible`), info }
      const activity = await prepareCompletionWitness(ctx)
      await checkTransitionAppearance(ctx, true)
      expect(activity.unexpectedOperations).toBe(0)
    })
  })
}

/**
 * Opening the sidebar can restore the saved reading route rather than open the library.
 * @param panel - The default smoke test's visible Learn pane.
 * @param ready - The existing readiness marker for the library.
 */
async function enterDefaultLibrary(panel: Locator, ready: Locator) {
  const settledReading = panel.locator(
    '.dsh-learn-reading:has(.dsh-learn-step-material:not([data-unsettled]):visible)',
  )
  const returnToLearning = settledReading
    .locator('.dsh-learn-reading-return')
    .and(settledReading.getByRole('button', { name: 'My Learning', exact: true }))
    .filter({ visible: true })
  await expect(ready.filter({ visible: true }).or(returnToLearning)).toBeVisible()
  if (await returnToLearning.isVisible()) await returnToLearning.click()
}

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
    | typeof DSL83_OBSERVATION
    | typeof DSL12_APPEARANCE
    | typeof RUSSIAN_READING_SAMPLE
    | typeof RUSSIAN_COMPLETED_BADGE
    | typeof RUSSIAN_ALL_PAGE_TWO
  >,
) {
  const readOnly = ['continue', 'appearance'].includes(mode)
  const continuationActivity = readOnly ? observeLearnActivity(page) : undefined
  const otherWorkspace = 'library-second-chat'
  const plugins = page.getByRole('button', { name: 'Plugins', exact: true })
  const toggle = page.locator('[data-plugin-package="dsh-claude-style"]').getByRole('switch')
  const skin = page.locator('body[data-dsh-claude-style]')
  const requiredPort = readOnly ? '43180' : undefined
  const panel = page.locator(`${panelSelector}:visible`)
  const ready = panel.locator('[data-dsh-learn-list="ready"]')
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
    if (mode === 'default') await enterDefaultLibrary(panel, ready)
  })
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
  await checkInstalledAppearance(panel, info, 'base', mode, mode === 'default')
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
 * Use only a preinstalled theme and always restore the original state after checking it.
 * @param page - The authenticated disposable page.
 * @param info - Private destination for unrun cells or cleanup errors.
 * @param selectOriginalChat - Existing owned chat selector, with its identifiers kept in the page.
 * @param check - Appearance checks after the skin is confirmed loaded.
 * @param options - Policy for a missing approved skin.
 * @param options.allowMissingPreinstalledSkin - Record the unobserved matrix instead of failing.
 * @param options.checkBase - Only the retained appearance route establishes Base first, even if Claude was selected.
 * @param options.beforeRestore - Seal retained write admission before any native theme cleanup.
 */
async function withInstalledClaude(
  page: Page,
  info: TestInfo,
  selectOriginalChat: () => Promise<void>,
  check: () => Promise<void>,
  {
    allowMissingPreinstalledSkin = false,
    checkBase,
    beforeRestore,
  }: {
    allowMissingPreinstalledSkin?: boolean
    checkBase?: () => Promise<void>
    beforeRestore?: () => void
  } = {},
) {
  const plugins = page.getByRole('button', { name: 'Plugins', exact: true })
  const toggle = page.locator('[data-plugin-package="dsh-claude-style"]').getByRole('switch')
  const skin = page.locator('body[data-dsh-claude-style]')
  const shortWait = { timeout: 5000 }
  async function recordRestoreError(error: unknown) {
    const privateValues = observations.get(page)?.privateValues ?? []
    try {
      await info.attach('theme-restoration-error', {
        body: checkBase
          ? 'The retained theme could not be restored'
          : browserErrorDetail(error, privateValues),
        contentType: 'text/plain',
      })
    } catch {
      // Recording the secondary failure must not replace the original assertion.
    }
  }
  await test.step('Use the preinstalled theme in the same disposable profile, then restore it', async () => {
    await plugins.click(shortWait)
    const available = allowMissingPreinstalledSkin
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
    const initial = await toggle.isChecked(shortWait)
    if (!checkBase) expect(initial).toBe(false)
    const applyTheme = async (enabled: boolean) => {
      if (!(await toggle.isVisible())) await plugins.click(shortWait)
      await expect(toggle).toBeEnabled(shortWait)
      if ((await toggle.isChecked(shortWait)) !== enabled) await toggle.click(shortWait)
      if (enabled) await expect(toggle).toBeChecked(shortWait)
      else await expect(toggle).not.toBeChecked(shortWait)
      await expect(skin).toHaveCount(enabled ? 1 : 0, shortWait)
    }
    const restoreTheme = () => {
      beforeRestore?.()
      return test.step('Restore the original native theme', async () => {
        await applyTheme(initial)
        if (checkBase)
          await info.attach('retained-native-theme-restored', {
            body: initial ? 'restored: Claude Style' : 'restored: Base',
            contentType: 'text/plain',
          })
      })
    }
    try {
      if (checkBase) {
        await applyTheme(false)
        await selectOriginalChat()
        await checkBase()
      }
      await applyTheme(true)
      await selectOriginalChat()
      await check()
    } catch (error) {
      try {
        await restoreTheme()
      } catch (cleanupError) {
        await recordRestoreError(cleanupError)
      }
      throw error
    }
    await restoreTheme()
    if (checkBase) await selectOriginalChat()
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
