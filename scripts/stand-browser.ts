import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { assertLocalBrowserEnvironment } from './stand/browser-safety.ts'

assertLocalBrowserEnvironment(process.env)
const args = process.argv.slice(2)
const rpc = args[0] === '--rpc'
const product2 = args[0] === '--product-2'
const product3 = args[0] === '--product-3'
const mode = rpc || product2 || product3
const chrome = args[mode ? 1 : 0] ?? process.env.DSH_LEARN_CHROME
if (!chrome || chrome.startsWith('--') || args.length > (mode ? 2 : 1)) {
  throw new Error(
    'usage: pnpm run stand:browser [--rpc|--product-2|--product-3] <chrome executable>',
  )
}
const root = fileURLToPath(new URL('../', import.meta.url))
const evidence = join(root, '.local', 'stand', 'evidence')
mkdirSync(evidence, { recursive: true, mode: 0o700 })
if (realpathSync(evidence) !== evidence) throw new Error('Stand evidence path is not canonical')
const run = mkdtempSync(join(evidence, 'playwright-'))
const env = {
  ...process.env,
  DSH_LEARN_CHROME: realpathSync(chrome),
  DSH_LEARN_E2E_OUTPUT: run,
  DSH_LEARN_PRODUCT_2: product2 ? '1' : '0',
  DSH_LEARN_PRODUCT_3: product3 ? '1' : '0',
}
const childEnv = Object.fromEntries(
  Object.entries(env).filter(([key]) => !['DEBUG', 'NODE_DEBUG', 'PWDEBUG'].includes(key)),
)
console.log(`Playwright evidence: ${run}`)
const cli = createRequire(import.meta.url).resolve('@playwright/test/cli')
const selection = rpc
  ? []
  : ['--grep', product3 ? 'product-3 discovery' : product2 ? 'product-2 discovery' : 'placeholder']
const result = spawnSync(process.execPath, [cli, 'test', ...selection], {
  cwd: root,
  env: childEnv,
  stdio: 'inherit',
})
if (result.error) throw result.error
process.exitCode = result.status ?? 1
