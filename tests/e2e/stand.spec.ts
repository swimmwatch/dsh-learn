/// <reference lib="dom" />
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { expect, type Page, test, type TestInfo } from '@playwright/test'
import axe from 'axe-core'

import { browserErrorDetail, redactBrowserDetail } from '../../scripts/stand/browser-safety.ts'
import { selectFixtureOrigin } from '../fixtures/rpc/packages/rpc-fixture/src/client/stand-origin.ts'
import { checkLibraryAppearance, sampleCourseTitle, sampleReading } from './library-appearance.ts'
import { confirmSampleChange } from './library-fixture-change.ts'

const stand = resolve('.local', 'stand')
const fixtureOrigin = selectFixtureOrigin(process.env.DSH_LEARN_RPC_FIXTURE_PORT)
const fixture = 'dsh-learn-rpc-fixture'
const panelSelector = '[data-dsh-learn-panel]'
const HTTP_UNAUTHORIZED = 401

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

function standLaunchUrl(taskPort: boolean): URL {
  const path = join(stand, 'run', 'launch-url')
  const stat = lstatSync(path)
  if (!stat.isFile() || stat.nlink !== 1 || realpathSync(path) !== path)
    throw new Error('Launch file must be a canonical private regular file')
  const url = new URL(readFileSync(path, 'utf8').trim())
  const allowed = taskPort
    ? url.origin === fixtureOrigin
    : /^http:\/\/127\.0\.0\.1:\d+$/.test(url.origin)
  if (!allowed || ['43181', '3080'].includes(url.port) || url.username || url.password)
    throw new Error('Launch file origin is not allowed')
  return url
}

async function signIn(page: Page, taskPort: boolean): Promise<void> {
  const diagnostics = observations.get(page)
  let stage = 'read launch file'
  let failure: string
  try {
    const url = standLaunchUrl(taskPort)
    diagnostics?.privateValues.push(...url.searchParams.values(), url.hash.slice(1))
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

test.beforeEach(({ page }, info) => {
  const pageErrors: string[] = []
  const consoleErrors: { line: number; column: number; text: string }[] = []
  const privateValues: string[] = []
  page.on('pageerror', (error) => {
    pageErrors.push(browserErrorDetail(error, privateValues))
  })
  page.on('console', (message) => {
    if (message.type() !== 'error') return
    const { lineNumber: line, columnNumber: column } = message.location()
    consoleErrors.push({ line, column, text: redactBrowserDetail(message.text(), privateValues) })
  })
  info.attachments.push({
    name: 'browser-diagnostics',
    contentType: 'application/json',
    path: info.outputPath('browser-diagnostics.json'),
  })
  observations.set(page, { pageErrors, consoleErrors, privateValues })
})

const observations = new WeakMap<
  Page,
  { pageErrors: string[]; consoleErrors: object[]; privateValues: string[] }
>()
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

async function clickIfVisible(page: Page, name: string): Promise<void> {
  const button = page.getByRole('button', { name, exact: true })
  const shown = await button.waitFor({ timeout: 2500 }).then(
    () => true,
    () => false,
  )
  if (shown) await button.click()
}

const workspacePicker = (page: Page) =>
  page.getByRole('button', { name: 'Choose workspace', exact: true })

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

function isLibraryRead(url: string, method: string) {
  if (method !== 'POST') return false
  const address = new URL(url)
  return address.pathname === '/api/dsh-learn/listCourses'
}

function isProgramRead(url: string, method: string) {
  if (method !== 'POST') return false
  const address = new URL(url)
  return address.pathname === '/api/dsh-learn/getProgram'
}

function responseField(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined
}

function isFilteredPage(body: unknown) {
  const result = responseField(body, 'result')
  if (responseField(result, 'ok') !== true) return false
  const page = responseField(result, 'value')
  return responseField(page, 'total') === 1
}

async function observeProgram(page: Page, action: () => Promise<void>) {
  const observation = new AbortController()
  const pending = page
    .waitForResponse((response) => isProgramRead(response.url(), response.request().method()), {
      signal: observation.signal,
    })
    .then(
      (response) => ({ response }),
      (error: unknown) => ({ error }),
    )
  try {
    await action()
    const observed = await pending
    if ('error' in observed) {
      const privateValues = observations.get(page)?.privateValues ?? []
      throw new Error(browserErrorDetail(observed.error, privateValues))
    }
    expect(observed.response.ok()).toBe(true)
    const decoded: unknown = await observed.response.json()
    const result = responseField(decoded, 'result')
    expect(responseField(result, 'ok')).toBe(true)
    const program = responseField(result, 'value')
    const metrics = responseField(program, 'metrics')
    return {
      changeNumber: responseField(program, 'changeNumber'),
      progress: responseField(metrics, 'progressPercent'),
      score: responseField(metrics, 'score'),
    }
  } finally {
    observation.abort()
  }
}

async function checkSampleLibrary(page: Page, info: TestInfo, otherWorkspace: string) {
  const panel = page.locator(`${panelSelector}:visible`)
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
  const originalScope = () => panel.evaluate((node, original) => original.owns(node), first)
  const search = panel.getByRole('textbox', { name: 'Search by course title' })
  const course = panel.getByRole('heading', { name: sampleCourseTitle, exact: true })
  const notes = panel.getByRole('heading', { name: 'Ведение полевых заметок', exact: true })
  const list = panel.locator('[data-dsh-learn-list="ready"]')
  const pager = panel.getByRole('navigation', { name: 'Course pages' })
  const select = (name: string) => panel.getByRole('button', { name, exact: true }).click()
  async function switchWorkspace(name: string) {
    await workspacePicker(page).click()
    await page.getByRole('menuitem', { name, exact: true }).click()
    await expect(workspacePicker(page)).toHaveText(name)
  }

  await test.step('Browse real courses, submit a title by keyboard and keep the open chat', async () => {
    await expect(panel.getByRole('heading', { name: 'My Learning' })).toBeVisible()
    await expect(course).toBeVisible()
    await expect(notes).toBeVisible()
    await expect(panel.getByRole('list', { name: 'Recent courses' })).toHaveCount(0)
    await expect(search).toHaveCount(0)
    await select('Completed')
    await expect(panel.getByText('Courses: 0')).toBeVisible()
    await select('In Progress')
    await expect(panel.getByText('Courses: 2')).toBeVisible()
    await select('All Courses')
    await expect(panel.getByText('Courses: 2')).toBeVisible()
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
    await expect(panel.getByRole('button')).toHaveCount(6)
  })

  let listReads = 0
  page.on('request', (request) => {
    if (isLibraryRead(request.url(), request.method())) listReads++
  })
  await test.step('Switch to a second native chat and back without changing or fetching the library selection', async () => {
    await addWorkspace(page, join(stand, 'workspace', otherWorkspace), otherWorkspace)
    await expect.poll(currentChat).toBe('different')
    await openLibrary(page)
    await expect(search).toHaveValue('ЧТЕНИЕ')
    await expect(course).toBeVisible()
    await switchWorkspace('workspace')
    await expect.poll(currentChat).toBe('original')
    await openLibrary(page)
    await expect(panel.getByRole('heading', { name: 'All Courses' })).toBeVisible()
    await expect(search).toHaveValue('ЧТЕНИЕ')
    await expect(course).toBeVisible()
    expect(listReads).toBe(0)
  })

  await test.step('Hide and show the actual Learn tab without changing scope, list or filter', async () => {
    await expect.poll(originalScope).toBe(true)
    await expect(panel).toBeInViewport()
    await page.getByRole('button', { name: 'Collapse right sidebar', exact: true }).click()
    await expect(panel).toBeHidden()
    await expect.poll(currentChat).toBe('original')
    expect(listReads).toBe(0)

    await page.getByRole('button', { name: 'Open right sidebar', exact: true }).click()
    await expect(panel).toBeInViewport()
    await expect.poll(originalScope).toBe(true)
    await expect.poll(currentChat).toBe('original')
    await expect(list).toBeVisible()
    await expect(panel.getByRole('heading', { name: 'All Courses' })).toBeVisible()
    await expect(search).toHaveValue('ЧТЕНИЕ')
    await expect(course).toBeVisible()
    await expect(notes).toHaveCount(0)
    expect(listReads).toBe(0)
  })

  const { lesson, marker, menu, outline, currentLesson } = sampleReading(panel)
  let programReads = 0
  let unexpectedOperations = 0
  page.on('request', (request) => {
    const { pathname } = new URL(request.url())
    if (request.method() !== 'POST' || !pathname.startsWith('/api/dsh-learn/')) return
    if (isProgramRead(request.url(), request.method())) programReads++
    if (
      !['listCourses', 'getCourse', 'getProgram', 'watchChanges'].includes(
        pathname.split('/').at(-1) ?? '',
      )
    ) {
      unexpectedOperations++
    }
  })
  await test.step('Take a later prepared lesson and select its marker without credit or a write', async () => {
    await course.getByRole('button', { name: sampleCourseTitle, exact: true }).press('Enter')
    const content = panel.getByRole('button', { name: 'Content', exact: true })
    const program = await observeProgram(page, () => content.press('Enter'))
    expect(program).toEqual({ changeNumber: 1, progress: 0, score: 0 })
    await expect(panel.getByText('0 / 1 steps · 0 / 0 points', { exact: true })).toHaveCount(2)
    await lesson.press('Enter')
    await expect(marker).toHaveAttribute('aria-current', 'step')
    await marker.press('Enter')
    await expect(marker).toBeFocused()
    if (!(await outline.isVisible())) await menu.press('Enter')
    await expect(currentLesson).toHaveAttribute('aria-current', 'page')
    await expect.poll(currentChat).toBe('original')
    expect(listReads).toBe(0)
    expect(unexpectedOperations).toBe(0)
  })

  // Failure changes client/index.ts or client/library/window.ts: context switches cannot replace a step.
  await test.step('Keep the open step while switching the native workspace and chat', async () => {
    const heading = panel.getByRole('heading', { name: 'Выбор маршрута', exact: true })
    if (!(await marker.isVisible())) await menu.press('Escape')
    await switchWorkspace(otherWorkspace)
    await expect.poll(currentChat).toBe('different')
    await openLibrary(page)
    await expect(heading).toBeVisible()
    await expect(marker).toHaveAttribute('aria-current', 'step')
    await switchWorkspace('workspace')
    await expect.poll(currentChat).toBe('original')
    await openLibrary(page)
    await expect(heading).toBeVisible()
    await expect(marker).toHaveAttribute('aria-current', 'step')
    expect(programReads).toBe(1)
    expect(listReads).toBe(0)
    if (!(await outline.isVisible())) await menu.press('Enter')
  })

  await test.step('Publish the existing edit with the outline open and preserve the current step', async () => {
    const observation = new AbortController()
    const refresh = page
      .waitForResponse((response) => isLibraryRead(response.url(), response.request().method()), {
        signal: observation.signal,
      })
      .then(
        (response) => ({ response }),
        (error: unknown) => ({ error }),
      )
    const privateValues = observations.get(page)?.privateValues ?? []
    try {
      const program = await observeProgram(page, () => confirmSampleChange(info, privateValues))
      expect(program).toEqual({ changeNumber: 2, progress: 0, score: 0 })
      const observed = await refresh
      if ('error' in observed) throw new Error(browserErrorDetail(observed.error, privateValues))
      expect(observed.response.ok()).toBe(true)
      // Report only the public page facts, not raw request metadata or course records.
      expect(isFilteredPage(await observed.response.json())).toBe(true)
    } finally {
      observation.abort()
    }
    expect(listReads).toBe(1)
    await expect(currentLesson).toHaveAttribute('aria-current', 'page')
    if (!(await marker.isVisible())) await menu.press('Enter')
    await expect(marker).toHaveAttribute('aria-current', 'step')
    expect(unexpectedOperations).toBe(0)
    await select('My Learning')
    await select('All Courses')
    await expect(list).toBeAttached()
    await expect(search).toHaveValue('ЧТЕНИЕ')
    await expect(course).toBeVisible()
    await search.fill('')
    await select('Search')
    await expect(notes).toBeVisible()
    await expect(panel.getByText('Courses: 2')).toBeVisible()
  })
  return async () => {
    await expect
      .poll(() => first.evaluate((original, selector) => original.selectRow(selector), sessionRows))
      .toBe(true)
    await expect.poll(currentChat).toBe('original')
  }
}

test('replaces the placeholder with the ready DSH Learn library', async ({ page }, info) => {
  const product = process.env.DSH_LEARN_STEP6_CHANGE_SAMPLE === '1'
  const otherWorkspace = 'library-second-chat'
  const plugins = page.getByRole('button', { name: 'Plugins', exact: true })
  const toggle = page.locator('[data-plugin-package="dsh-claude-style"]').getByRole('switch')
  const skin = page.locator('body[data-dsh-claude-style]')
  await test.step('Sign in to the disposable stand', () => signIn(page, false))
  await test.step('Open DSH Learn from the native sidebar', async () => {
    await clickIfVisible(page, 'Continue')
    await clickIfVisible(page, 'Close')
    if (product) {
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
    await addWorkspace(page, join(stand, 'workspace'), 'workspace')
    await clickIfVisible(page, 'Close')
    await openLibrary(page)
  })
  const panel = page.locator(`${panelSelector}:visible`)
  const ready = panel.locator('[data-dsh-learn-list="ready"]')
  await expect(ready).toBeAttached()

  let restoreChat: (() => Promise<void>) | undefined
  if (product) {
    mkdirSync(join(stand, 'workspace', otherWorkspace), { mode: 0o700 })
    restoreChat = await checkSampleLibrary(page, info, otherWorkspace)
  }
  await page.addScriptTag({ content: axe.source })
  await expect(skin).toHaveCount(0)
  await checkLibraryAppearance(panel, info, 'base', product)
  if (restoreChat !== undefined) {
    const selectOriginalChat = restoreChat
    await test.step('Use the preinstalled theme in the same disposable profile, then restore it', async () => {
      const returnToChat = async () => {
        await selectOriginalChat()
        await openLibrary(page)
        await expect(panel.getByRole('heading', { name: 'All Courses' })).toBeVisible()
        await expect(ready).toBeAttached()
      }
      await plugins.click()
      await expect(toggle).toBeEnabled()
      await expect(toggle).not.toBeChecked()
      try {
        await toggle.click()
        await expect(skin).toBeAttached()
        await returnToChat()
        await checkLibraryAppearance(panel, info, 'claude', true)
      } finally {
        if (!(await toggle.isVisible())) await plugins.click()
        if (await toggle.isChecked()) await toggle.click()
        await expect(toggle).not.toBeChecked()
        await expect(skin).toHaveCount(0)
      }
    })
  }
})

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
