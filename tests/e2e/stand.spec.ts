/// <reference lib="dom" />
import { spawnSync } from 'node:child_process'
import { lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { expect, type Page, test } from '@playwright/test'
import axe from 'axe-core'

import { browserErrorDetail, redactBrowserDetail } from '../../scripts/stand/browser-safety.ts'
import { selectFixtureOrigin } from '../fixtures/rpc/packages/rpc-fixture/src/client/stand-origin.ts'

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

test('renders the ready DSH Learn library in light and dark', async ({ page }, info) => {
  await test.step('Sign in to the disposable stand', () => signIn(page, false))
  await test.step('Open DSH Learn from the native sidebar', async () => {
    await clickIfVisible(page, 'Continue')
    await clickIfVisible(page, 'Close')
    await test.step('Select the disposable Workspace through the native picker', async () => {
      const pick = page.getByRole('button', { name: 'Choose workspace', exact: true })
      const add = page.getByRole('menuitem', { name: 'Add workspace…', exact: true })
      const loading = page.getByText('Loading workspaces…', { exact: true })
      const dialog = page.getByRole('dialog', { name: 'Select Workspace Directory', exact: true })
      await pick.click()
      // On an empty Workspace list the directory dialog opens without a menu selection.
      await expect
        .poll(async () => {
          if (await dialog.isVisible()) return true
          return (await add.isVisible()) && !(await loading.isVisible())
        })
        .toBe(true)
      if (!(await dialog.isVisible())) {
        await test.step('Open the directory dialog from Add workspace', () => add.click())
      }
      await expect(dialog).toBeVisible()
      await dialog.getByRole('button', { name: 'Edit path', exact: true }).click()
      const path = dialog.getByRole('textbox', { name: 'Edit path', exact: true })
      await path.fill(join(stand, 'workspace'))
      await path.press('Enter')
      await dialog.getByRole('button', { name: 'Open', exact: true }).click()
      await expect(pick).toHaveText('workspace')
    })
    await clickIfVisible(page, 'Close')
    await clickIfVisible(page, 'Open right sidebar')
    await page.getByRole('button', { name: /^DSH Learn/ }).click()
  })

  const panel = page.locator(panelSelector)
  if (process.env.DSH_LEARN_STEP6_CHANGE_SAMPLE === '1') {
    await test.step('Confirm one sample change while the library remains open', async () => {
      const result = spawnSync('pnpm', ['run', 'stand', 'change-sample'], {
        cwd: resolve('.'),
        encoding: 'utf8',
      })
      expect(result.status).toBe(0)
      expect(
        [
          'Sample course changed.',
          'Sample course was already changed; no write dispatched.',
        ].includes(result.stdout.trim()),
      ).toBe(true)
      await expect(panel.getByRole('heading', { name: 'Courses' })).toBeVisible()
    })
  }
  await page.addScriptTag({ content: axe.source })
  let light: string | undefined
  for (const scheme of ['light', 'dark'] as const) {
    await test.step(`Check ${scheme} text, theme and accessibility`, async () => {
      await page.emulateMedia({ colorScheme: scheme })
      await expect(panel.getByRole('heading', { name: 'Courses' })).toBeVisible()
      // A loaded empty state is also ready; it does not need an empty list element.
      await expect(panel.locator('[data-dsh-learn-list="ready"]')).toBeAttached()
      const colors = () => panel.evaluate((element) => getComputedStyle(element).backgroundColor)
      if (light !== undefined) await expect.poll(colors).not.toBe(light)
      else light = await colors()
      await panel.screenshot({ path: info.outputPath(`panel-${scheme}.png`) })
      const accessibility = await panel.evaluate(async (element) => {
        // Transparent, click-through shell overlays obscure axe's contrast sample.
        const layers = [...document.querySelectorAll<HTMLElement>('body *')].filter((node) => {
          const css = getComputedStyle(node)
          return (
            ['fixed', 'absolute'].includes(css.position) &&
            css.pointerEvents === 'none' &&
            css.backgroundColor === 'rgba(0, 0, 0, 0)' &&
            !node.contains(element) &&
            !element.contains(node)
          )
        })
        const prior = layers.map(({ style }) => {
          const value = style.visibility
          const priority = style.getPropertyPriority('visibility')
          style.setProperty('visibility', 'hidden', 'important')
          return () => {
            style.setProperty('visibility', value, priority)
          }
        })
        try {
          const result = await window.axe.run(element)
          return {
            violations: result.violations.map(({ id }) => id),
            incomplete: result.incomplete.map(({ id }) => id),
          }
        } finally {
          for (const restore of prior) restore()
        }
      })
      expect(accessibility).toEqual({ violations: [], incomplete: [] })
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
        const loaded =
          window.__fixtureScriptLoads.has(url.href) ||
          performance
            .getEntriesByName(url.href)
            .some((timing) => (timing as PerformanceResourceTiming).initiatorType === 'script')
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
