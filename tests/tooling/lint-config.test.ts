import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { ESLint } from 'eslint'
import { getFileInfo } from 'prettier'
import tseslint from 'typescript-eslint'
import { test } from 'vitest'

// Virtual files are outside both TypeScript projects, so lint them without type information;
// every ban below is syntactic.
const root = fileURLToPath(new URL('../../', import.meta.url))
const eslint = new ESLint({
  cwd: root,
  overrideConfig: tseslint.configs.disableTypeChecked,
})

async function rulesFor(filePath: string, code: string): Promise<(string | null)[]> {
  const [result] = await eslint.lintText(code, { filePath })
  assert.ok(result, filePath)
  return result.messages.map((message) => message.ruleId)
}

const bans: [string, string, string, string][] = [
  [
    'a focused test',
    'tests/a.test.ts',
    `import { test } from 'vitest'\ntest.only('a', () => undefined)\n`,
    'vitest/no-focused-tests',
  ],
  [
    'a test without assertions',
    'tests/a.test.ts',
    `import { test } from 'vitest'\ntest('a', () => undefined)\n`,
    'vitest/expect-expect',
  ],
  [
    'exec',
    'scripts/a.ts',
    `import { exec } from 'node:child_process'\nexec('ls')\n`,
    'no-restricted-imports',
  ],
  [
    'shell option',
    'scripts/a.ts',
    `import { spawn } from 'node:child_process'\nspawn('ls', [], { shell: true })\n`,
    'no-restricted-syntax',
  ],
  [
    'path flavour import',
    'scripts/a.ts',
    `import { win32 } from 'node:path'\nwin32.join('a')\n`,
    'no-restricted-imports',
  ],
  [
    'path flavour property',
    'tests/a.ts',
    `import path from 'node:path'\npath.posix.join('a')\n`,
    'no-restricted-properties',
  ],
  [
    'chmod import',
    'scripts/a.ts',
    `import { chmod } from 'node:fs/promises'\nawait chmod('a', 0o600)\n`,
    'no-restricted-imports',
  ],
  [
    'chmod property',
    'packages/learn/src/host/a.ts',
    `import fs from 'node:fs'\nfs.chmodSync('a', 0o600)\n`,
    'no-restricted-properties',
  ],
  [
    'file URL pathname',
    'scripts/a.ts',
    `export const dir = new URL('.', import.meta.url).pathname\n`,
    'no-restricted-syntax',
  ],
  [
    'path concatenation',
    'scripts/a.ts',
    `export const file = import.meta.dirname + '/a.txt'\n`,
    'n/no-path-concat',
  ],
  ['unportable signal', 'scripts/a.ts', `process.kill(1, 'SIGUSR1')\n`, 'no-restricted-syntax'],
  [
    'Math.random',
    'packages/learn/src/host/a.ts',
    `export const id = Math.random()\n`,
    'no-restricted-properties',
  ],
  [
    'TLS option',
    'packages/learn/src/host/a.ts',
    `export const agent = { rejectUnauthorized: false }\n`,
    'no-restricted-syntax',
  ],
  [
    'TLS variable',
    'scripts/a.ts',
    // eslint-disable-next-line no-secrets/no-secrets -- the banned variable name is the input.
    `process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0'\n`,
    'no-restricted-syntax',
  ],
  [
    'eval',
    'packages/learn/src/host/a.ts',
    `export const run = (code: string): unknown => eval(code)\n`,
    'no-eval',
  ],
  [
    'Function constructor',
    'packages/learn/src/host/a.ts',
    `export const run = new Function('return 1')\n`,
    'no-new-func',
  ],
  [
    'raw React HTML',
    'packages/learn/src/client/a.tsx',
    `export const A = ({ s }: { s: string }) => <p dangerouslySetInnerHTML={{ __html: s }} />\n`,
    'no-restricted-syntax',
  ],
  [
    'innerHTML',
    'packages/learn/src/client/a.ts',
    `export const set = (e: Element, s: string): void => {\n  e.innerHTML = s\n}\n`,
    'no-unsanitized/property',
  ],
  [
    'insertAdjacentHTML',
    'packages/learn/src/client/a.ts',
    `export const add = (e: Element, s: string): void => {\n  e.insertAdjacentHTML('beforeend', s)\n}\n`,
    'no-unsanitized/method',
  ],
  [
    'randomUUID in the browser',
    'packages/learn/src/client/a.ts',
    `export const id = crypto.randomUUID()\n`,
    'no-restricted-properties',
  ],
  [
    'fetch in the browser',
    'packages/learn/src/client/a.ts',
    `export const get = () => fetch('/x')\n`,
    'no-restricted-globals',
  ],
  [
    'window.fetch in the browser',
    'packages/learn/src/client/a.ts',
    `export const get = () => window.fetch('/x')\n`,
    'no-restricted-globals',
  ],
  [
    'globalThis.fetch in the browser',
    'packages/learn/src/client/a.ts',
    `export const get = () => globalThis.fetch('/x')\n`,
    'no-restricted-globals',
  ],
  [
    'process in the browser',
    'packages/learn/src/client/a.ts',
    `export const mode = process.env.MODE\n`,
    'no-restricted-globals',
  ],
  [
    'Node import in the browser',
    'packages/learn/src/client/a.ts',
    `export { readFileSync } from 'node:fs'\n`,
    'no-restricted-imports',
  ],
  [
    'conditional hook',
    'packages/learn/src/client/a.tsx',
    `import { useState } from 'react'\nexport function A({ on }: { on: boolean }) {\n  if (on) useState(0)\n  return null\n}\n`,
    'react-hooks/rules-of-hooks',
  ],
  [
    'missing effect dependency',
    'packages/learn/src/client/a.tsx',
    `import { useEffect } from 'react'\nexport function A({ v }: { v: string }) {\n  useEffect(() => {\n    document.title = v\n  }, [])\n  return null\n}\n`,
    'react-hooks/exhaustive-deps',
  ],
]

for (const [name, filePath, code, rule] of bans) {
  test(`ESLint refuses ${name} in ${filePath}`, async () => {
    assert.ok((await rulesFor(filePath, code)).includes(rule), rule)
  })
}

test('the portable forms of the banned patterns pass', async () => {
  const code = [
    `import { spawn } from 'node:child_process'`,
    `import { join } from 'node:path'`,
    `import { fileURLToPath } from 'node:url'`,
    `spawn('ls', [], { shell: false })`,
    `process.kill(1, 'SIGTERM')`,
    `export const dir = join(fileURLToPath(new URL('.', import.meta.url)), 'a')`,
    '',
  ].join('\n')
  assert.deepEqual(await rulesFor('scripts/a.ts', code), [])
})

test('an unused disable directive is an error', async () => {
  const [result] = await eslint.lintText(
    '// eslint-disable-next-line no-console\nexport const a = 1\n',
    {
      filePath: 'packages/learn/src/host/a.ts',
    },
  )
  assert.equal(result?.errorCount, 1)
})

test('private state, generated output and installed skills are not linted', async () => {
  for (const path of [
    '.local/a.ts',
    'lib/client.js',
    'packages/learn/lib/client.js',
    'coverage/a.js',
    '.agents/skills/a.ts',
    '.scratch/a.ts',
  ]) {
    assert.ok(await eslint.isPathIgnored(path), path)
  }
  assert.equal(await eslint.isPathIgnored('scripts/a.ts'), false)
})

test('ESLint ignores the generated protocol declarations but not maintained code', async () => {
  assert.ok(await eslint.isPathIgnored('packages/protocol-build-only/lib/types/index.d.ts'))
  for (const path of [
    'scripts/prepare-rpc-protocol.ts',
    'packages/learn/src/host/a.ts',
    'packages/protocol-build-only-source/index.ts',
    'packages/learn/src/protocol-build-only/index.ts',
  ]) {
    assert.equal(await eslint.isPathIgnored(path), false, path)
  }
})

test('Prettier ignores the generated protocol metadata but not maintained files', async () => {
  const options = { ignorePath: resolve(root, '.prettierignore'), resolveConfig: false }
  for (const path of [
    'packages/protocol-build-only/package.json',
    'packages/protocol-build-only/tsconfig.json',
  ]) {
    assert.ok((await getFileInfo(resolve(root, path), options)).ignored, path)
  }
  for (const path of [
    'scripts/prepare-rpc-protocol.ts',
    'packages/learn/package.json',
    'packages/protocol-build-only-source/package.json',
    'packages/learn/src/protocol-build-only/package.json',
  ]) {
    assert.equal((await getFileInfo(resolve(root, path), options)).ignored, false, path)
  }
})
