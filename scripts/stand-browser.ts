/**
 * Open the running stand in a headless Chromium with its own profile, open the DSH Learn
 * panel, save light and dark screenshots and run axe-core on the panel in both themes:
 * `node scripts/stand-browser.ts [--lasting] <chrome>`. Any accessibility violation fails the run.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'

import { standInstances, standLayout } from './stand/layout.ts'

interface Reply {
  id?: number
  method?: string
  error?: { message: string }
  result?: Record<string, unknown>
  params?: { exceptionDetails?: { text: string }; type?: string }
}

const axeSource = readFileSync(
  createRequire(import.meta.url).resolve('axe-core/axe.min.js'),
  'utf8',
)
const lasting = process.argv[2] === '--lasting'
const chrome = process.argv[lasting ? 3 : 2] ?? process.env.DSH_LEARN_CHROME
if (chrome === undefined)
  throw new Error('usage: node scripts/stand-browser.ts [--lasting] <chrome executable>')
const instances = standInstances(fileURLToPath(new URL('../', import.meta.url)), homedir())
const layout = standLayout((lasting ? instances.lasting : instances.disposable).root)
const launchUrl = readFileSync(join(layout.run, 'launch-url'), 'utf8').trim()
mkdirSync(layout.browser, { recursive: true, mode: 0o700 })
mkdirSync(layout.evidence, { recursive: true })

const portFile = join(layout.browser, 'DevToolsActivePort')
// A file left by an earlier browser would name a dead port.
rmSync(portFile, { force: true })
const browser = spawn(
  chrome,
  [
    '--headless=new',
    `--user-data-dir=${layout.browser}`,
    '--remote-debugging-port=0',
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ],
  { stdio: 'ignore' },
)
// Never leave the browser behind, even when a step below throws.
process.on('exit', () => {
  if (browser.exitCode === null) browser.kill('SIGKILL')
})
for (let i = 0; i < 100 && !existsSync(portFile); i += 1) await sleep(100)
const port = readFileSync(portFile, 'utf8').split('\n')[0] ?? ''
if (port === '9222') throw new Error('refusing the shared debugging port 9222')
const targets = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as {
  type: string
  webSocketDebuggerUrl: string
}[]
const page = targets.find((target) => target.type === 'page')
if (!page) throw new Error('no page target')
const socket = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((resolve) => {
  socket.addEventListener('open', resolve, { once: true })
})

let nextId = 0
const pending = new Map<number, (reply: Reply) => void>()
const pageErrors: string[] = []
socket.addEventListener('message', (event: MessageEvent) => {
  const reply = JSON.parse(String(event.data)) as Reply
  if (reply.id !== undefined) pending.get(reply.id)?.(reply)
  const text = reply.params?.exceptionDetails?.text
  if (reply.method === 'Runtime.exceptionThrown' && text !== undefined) pageErrors.push(text)
})

async function send(method: string, params: object = {}): Promise<Record<string, unknown>> {
  nextId += 1
  const id = nextId
  const reply = await new Promise<Reply>((resolve) => {
    pending.set(id, resolve)
    socket.send(JSON.stringify({ id, method, params }))
  })
  pending.delete(id)
  if (reply.error) throw new Error(`${method}: ${reply.error.message}`)
  return reply.result ?? {}
}

async function evaluate(expression: string): Promise<unknown> {
  const result = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  })
  return (result.result as { value?: unknown }).value
}

async function waitFor(expression: string, what: string, ms = 20_000): Promise<boolean> {
  for (let waited = 0; waited < ms; waited += 250) {
    if (await evaluate(expression)) return true
    await sleep(250)
  }
  if (what === '') return false
  throw new Error(`timed out waiting for ${what}`)
}

// A button or tab whose accessible name or text starts with the given label.
const control = (label: string): string =>
  `[...document.querySelectorAll('button,[role=tab]')].find((b) => ` +
  `(b.getAttribute('aria-label') ?? b.textContent.trim()).startsWith(${JSON.stringify(label)}))`

async function click(label: string): Promise<void> {
  await waitFor(`!!(${control(label)})`, label)
  await evaluate(`(${control(label)}).click()`)
  await sleep(500)
}

// First-run dialogs appear only in a fresh browser profile.
async function clickIfShown(label: string): Promise<void> {
  if (await waitFor(`!!(${control(label)})`, '', 3000)) await click(label)
}

async function colorScheme(value: 'light' | 'dark'): Promise<void> {
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] })
  await sleep(1000)
}

async function pressEnter(): Promise<void> {
  for (const type of ['keyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', { type, key: 'Enter', windowsVirtualKeyCode: 13 })
  }
}

try {
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  })
  await colorScheme('light')
  await send('Page.navigate', { url: launchUrl })
  await waitFor(`location.search === '' && document.readyState === 'complete'`, 'sign-in')
  await clickIfShown('Continue')
  await clickIfShown('Close')
  const workspaceShown =
    "[...document.querySelectorAll('[role=treeitem]')].some((t) => t.textContent.startsWith('workspace'))"
  if (!(await waitFor(workspaceShown, '', 3000))) {
    await click('Choose workspace')
    await click('Edit path')
    await evaluate(`document.querySelector('input[aria-label="Edit path"]').select()`)
    await send('Input.insertText', { text: layout.workspace })
    await pressEnter()
    await sleep(1000)
    await click('Open')
  }
  // The "Get started" dialog of a stand without a provider masks the whole page.
  await clickIfShown('Close')
  await clickIfShown('Open right sidebar')
  await click('DSH Learn')
  await waitFor(`!!document.querySelector('[data-dsh-learn-panel]')`, 'the DSH Learn panel')
  const report: Record<string, unknown> = { debugPort: port }
  await evaluate(axeSource)
  let violated = false
  for (const scheme of ['light', 'dark'] as const) {
    await colorScheme(scheme)
    // DSH stacks transparent, click-through layers over the sidebar. axe-core counts them as
    // overlapping text and leaves contrast undecided, so they are hidden while it runs.
    // An undecided check still fails, like a violation.
    const accessibility = await evaluate(
      `(() => { const panel = document.querySelector('[data-dsh-learn-panel]'); ` +
        `const layers = [...document.querySelectorAll('body *')].filter((e) => { ` +
        `const c = getComputedStyle(e); return ['fixed', 'absolute'].includes(c.position) && ` +
        `c.pointerEvents === 'none' && c.backgroundColor === 'rgba(0, 0, 0, 0)' && ` +
        `!e.contains(panel) && !panel.contains(e) }); ` +
        `for (const e of layers) e.style.setProperty('visibility', 'hidden', 'important'); ` +
        `return axe.run(panel).finally(() => { for (const e of layers) e.style.removeProperty('visibility') })` +
        `.then((r) => [['violation', r.violations], ['undecided', r.incomplete]].flatMap(([kind, list]) => ` +
        `list.map((v) => ({ kind, id: v.id, nodes: v.nodes.map((n) => ` +
        `[n.target.join(' '), n.any[0]?.data?.messageKey ?? n.failureSummary]) })))) })()`,
    )
    violated ||= JSON.stringify(accessibility) !== '[]'
    report[`${scheme}Accessibility`] = accessibility
    report[scheme] = await evaluate(
      `(() => { const p = document.querySelector('[data-dsh-learn-panel]'); return ` +
        `{ text: p.textContent, background: getComputedStyle(p).backgroundColor, ` +
        `ink: getComputedStyle(p.querySelector('h2')).color } })()`,
    )
    const { data } = (await send('Page.captureScreenshot', { format: 'png' })) as { data: string }
    writeFileSync(join(layout.evidence, `panel-${scheme}.png`), Buffer.from(data, 'base64'))
  }
  report.pageErrors = pageErrors
  console.log(JSON.stringify(report, undefined, 2))
  if (violated) {
    console.error('stand:browser: axe-core reported violations or undecided checks in the panel')
    process.exitCode = 1
  }
} finally {
  // Close through CDP; kill the process if the protocol is gone.
  const exited = new Promise((resolve) => {
    if (browser.exitCode === null) browser.once('exit', resolve)
    else resolve(undefined)
  })
  await Promise.race([send('Browser.close').catch(() => undefined), sleep(5000)])
  if (browser.exitCode === null && !(await Promise.race([exited.then(() => true), sleep(5000)]))) {
    browser.kill('SIGKILL')
  }
  await exited
}
