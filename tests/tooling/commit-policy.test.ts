import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

import { test } from 'vitest'

const cli = fileURLToPath(new URL('cli.js', import.meta.resolve('@commitlint/cli/package.json')))
const cwd = new URL('../../', import.meta.url)

function lint(message: string) {
  return spawnSync(process.execPath, [cli], { cwd, encoding: 'utf8', input: message })
}

test.each([
  ['fix(panel): keep the last valid page', /scope/],
  ['fix(library,shared): keep the last valid page', /scope/],
  ['1.2.3', /type-empty/],
  [`fix: keep the last valid page\n\nSee https://example.com/${'a'.repeat(100)}`, /line length/],
])('commitlint rejects an invalid header or body: %s', (message, diagnostic) => {
  const { status, stdout, stderr } = lint(message)
  assert.equal(status, 1, stderr)
  assert.match(stdout, diagnostic)
})

test.each([
  'fix(library): keep the last valid page',
  'fix(shared): reuse paging limits',
  'chore: claim dsh-learn-roadmap-61',
  'docs: specify dsh-learn-roadmap-61',
  'docs: resolve dsh-learn-roadmap-61',
])('commitlint accepts the conventional header %s', (message) => {
  const { status, stdout, stderr } = lint(message)
  assert.equal(status, 0, stdout + stderr)
})
