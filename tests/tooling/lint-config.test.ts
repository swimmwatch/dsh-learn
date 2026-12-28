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

const READABILITY_RULE_ID = 'readability/complex-logical-operand'

async function readabilityFindings(filePath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath })
  assert.ok(result, filePath)
  assert.equal(result.fatalErrorCount, 0, filePath)
  return result.messages.filter(({ ruleId }) => ruleId === READABILITY_RULE_ID)
}

test('reports the nested call operand without offering a rewrite', async () => {
  const [finding, ...others] = await readabilityFindings(
    'packages/learn/src/host/readability.ts',
    'if (ready && accepts(read())) proceed()',
  )
  assert.ok(finding)
  assert.deepEqual(others, [])
  assert.equal(
    finding.message,
    'Name the complex logical operand or its intermediate result without moving guarded work.',
  )
  assert.deepEqual([finding.line, finding.column, finding.endColumn], [1, 14, 29])
  assert.equal(finding.severity, 2)
  assert.equal(finding.fix, undefined)
  assert.equal(finding.suggestions, undefined)
})

test.each([
  'ready && (() => accepts(read()))()',
  'ready || !((function () { return accepts(read()) }) as () => boolean)?.()',
  'ready && new (function () { accepts(read()) })()',
  'ready && (async () => accepts(read()))()',
  'ready && (async () => { await accepts(read()) })()',
  'ready && (async () => { accepts(read()); await pending })()',
  'ready && (async () => { const entry = await accepts(read()); return entry })()',
  'ready && (function* (entry = accepts(read())) { yield entry })()',
])('reports work in the immediately invoked function in %s', async (code) => {
  const findings = await readabilityFindings('packages/learn/src/host/readability.ts', code)
  assert.deepEqual(
    findings.map(({ line, column }) => [line, column]),
    [[1, 10]],
  )
})

test.each([
  'ready && new class { constructor() { accepts(read()) } }()',
  'ready && new class { value = accepts(read()) }()',
  'ready && register(class { static value = accepts(read()) })',
  'ready && register(class { [read()]() {} })',
])('reports immediate work for a class literal in %s', async (code) => {
  const findings = await readabilityFindings('packages/learn/src/host/readability.ts', code)
  assert.deepEqual(
    findings.map(({ line, column }) => [line, column]),
    [[1, 10]],
  )
})

test.each([
  ['ready && read().status', 23],
  ['ready && rows[index]?.valid', 28],
  ['ready && read()[index]', 23],
  ['ready && (rows?.[index]).valid', 31],
  ['ready && rows[index]!.valid', 28],
])('reports the chained lookup in %s', async (code, endColumn) => {
  const findings = await readabilityFindings('packages/learn/src/shared/readability.ts', code)
  assert.deepEqual(
    findings.map(({ line, column, endColumn }) => [line, column, endColumn]),
    [[1, 10, endColumn]],
  )
})

test.each([
  ['scripts/readability.ts', 'const available = ready || !accepts(read())', 1, 28],
  [
    'tests/host/readability.test.ts',
    'function check() {\n  return ready && accepts(new Entry())\n}',
    2,
    19,
  ],
  ['eslint.config.js', 'new Entry(read()) || ready', 1, 1],
  [
    'packages/learn/src/client/readability.tsx',
    'const panel = <>{ready && accepts?.(read())}</>',
    1,
    27,
  ],
])('uses the registered scope and diagnostic in %s', async (filePath, code, line, column) => {
  const findings = await readabilityFindings(filePath, code)
  assert.deepEqual(
    findings.map(({ line, column }) => [line, column]),
    [[line, column]],
  )
})

test.each([
  'ready && !validator.isValid(value)',
  'session?.user && entries[index]',
  'if (accepts(read())) proceed()',
  'ready && register(() => accepts(read()))',
  'ready && (() => () => accepts(read()))()',
  'ready && (function* () { yield accepts(read()) })()',
  'ready && (async () => { await pending; return accepts(read()) })()',
  'ready && (async () => { await accepts(await pending) })()',
  'ready && (async () => { if (paused) await pending; accepts(read()) })()',
  'ready && (async () => { for await (const entry of pending) accepts(read(entry)) })()',
  'ready && (async () => { { await using resource = open() } return accepts(read()) })()',
  'ready && register(class { value = accepts(read()) })',
  'ready && register(class { constructor() { accepts(read()) } })',
  'cached ?? accepts(read())',
])('allows the readable guard %s', async (code) => {
  assert.deepEqual(await readabilityFindings('packages/learn/src/host/readability.ts', code), [])
})

test('allows a long logical operand with only dotted access', async () => {
  const code = `ready && status${'.detail'.repeat(100)}`
  assert.deepEqual(await readabilityFindings('packages/learn/src/host/readability.ts', code), [])
})

test.each([
  ['ready && register(() => active && accepts(read()))', 35],
  ['ready && accepts(read()) && enabled', 10],
])('reports only the innermost offending operand in %s', async (code, column) => {
  const findings = await readabilityFindings('packages/learn/src/host/readability.ts', code)
  assert.deepEqual(
    findings.map(({ line, column }) => [line, column]),
    [[1, column]],
  )
})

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
    'learn/import-boundaries',
  ],
  [
    'bare Node builtin in the browser',
    'packages/learn/src/client/a.ts',
    `import { basename } from 'path'\nexport { basename }\n`,
    'learn/import-boundaries',
  ],
  [
    'dynamic Node import in shared code',
    'packages/learn/src/shared/a.ts',
    `export const load = () => import('fs/promises')\n`,
    'learn/import-boundaries',
  ],
  [
    'a substitution-free dynamic Host import in shared code',
    'packages/learn/src/shared/a.ts',
    'export const load = () => import(`../host/types.ts`)\n',
    'learn/import-boundaries',
  ],
  [
    'Host source in the browser',
    'packages/learn/src/client/a.ts',
    `export type Limits = import('../host/../host/types.ts').RemoteErrorDetails\n`,
    'learn/import-boundaries',
  ],
  [
    'Host source in shared code',
    'packages/learn/src/shared/a.ts',
    `export type { RemoteErrorDetails } from '../host/types.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'the public Host entry in the browser',
    'packages/learn/src/client/a.ts',
    `export * from 'dsh-learn'\n`,
    'learn/import-boundaries',
  ],
  [
    'Client source in shared code',
    'packages/learn/src/shared/a.ts',
    `export { dictionaries } from '../client/locale.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'Client source in the Host',
    'packages/learn/src/host/a.ts',
    `export { dictionaries } from '../client/locale.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'Host environment in shared code',
    'packages/learn/src/shared/a.ts',
    `export const mode = globalThis.process.env.MODE\n`,
    'no-restricted-globals',
  ],
  [
    'a Client feature bypassing another feature public entry',
    'packages/learn/src/client/reading/a.ts',
    `export const load = () => import('../library/api.ts')\n`,
    'learn/import-boundaries',
  ],
  [
    'RPC bypassing a feature public entry',
    'packages/learn/src/host/rpc.ts',
    `export { listCourses } from './library/service.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'a Host feature importing the root RPC adapter',
    'packages/learn/src/host/library/service.ts',
    `export const load = () => import('../rpc.ts')\n`,
    'learn/import-boundaries',
  ],
  [
    'a Host feature importing the composition root',
    'packages/learn/src/host/library/index.ts',
    `export { apply } from '../index.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'a Host feature importing the composition root by package name',
    'packages/learn/src/host/library/index.ts',
    `export { apply } from 'dsh-learn'\n`,
    'learn/import-boundaries',
  ],
  [
    'a Client component bypassing its hook for the feature API',
    'packages/learn/src/client/library/course-list.tsx',
    `export { listCourses } from './api.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'a Client hook importing a presentation component',
    'packages/learn/src/client/library/use-course-list.ts',
    `export { CourseList } from './course-list.tsx'\n`,
    'learn/import-boundaries',
  ],
  [
    'storage calling its workflow',
    'packages/learn/src/host/library/storage/course-list.ts',
    `export { listCourses } from '../service.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'a workflow importing its concrete storage',
    'packages/learn/src/host/library/service.ts',
    `export { readSnapshot } from './storage/course-list.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'a workflow importing its transport',
    'packages/learn/src/host/library/service.ts',
    `export { handleList } from './http/course-list.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'a pure model importing its concrete storage',
    'packages/learn/src/host/library/model.ts',
    `export { readSnapshot } from './storage/course-list.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'a transport bypassing the workflow for concrete storage',
    'packages/learn/src/host/library/tools/course-list.ts',
    `export { readSnapshot } from '../storage/course-list.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'a split model importing a workflow implementation',
    'packages/learn/src/host/library/model/course-order.ts',
    `export { listCourses } from '../service/list-courses.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'a split workflow importing concrete feature storage',
    'packages/learn/src/host/library/service/list-courses.ts',
    `export { readSnapshot } from '../storage/course-list.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'feature storage calling a split workflow',
    'packages/learn/src/host/library/storage/course-list.ts',
    `export { listCourses } from '../service/list-courses.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'a workflow bypassing storage for the common store infrastructure',
    'packages/learn/src/host/library/service.ts',
    `export { readRecords } from '../storage/records.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'common recovery importing a feature workflow',
    'packages/learn/src/host/storage/recovery/startup.ts',
    `export { listCourses } from '../../library/index.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'a workflow bypassing the Host public types entry',
    'packages/learn/src/host/library/service.ts',
    `export type { ListCoursesRequest } from '../types/library.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'the public types entry re-exporting split declarations at runtime',
    'packages/learn/src/host/types.ts',
    `export { ListCoursesRequest } from './types/library.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'split public declarations depending on a feature implementation',
    'packages/learn/src/host/types/library.ts',
    `export type { CourseList } from '../library/index.ts'\n`,
    'learn/import-boundaries',
  ],
  [
    'coercing equality',
    'packages/learn/src/host/a.ts',
    `export const equal = (value: string | number) => value == 1\n`,
    'eqeqeq',
  ],
  [
    'coercing inequality even with null',
    'scripts/a.ts',
    `export const hasValue = (value: unknown) => value != null\n`,
    'eqeqeq',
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

test('only the public primitive subpath passes the Client Harness import restriction', async () => {
  const path = 'packages/learn/src/client/a.ts'
  for (const specifier of [
    '@deepseek-ai/dsh-client-ui-primitives',
    '@deepseek-ai/dsh-client-ui-primitives/src/client/index.ts',
    '@deepseek-ai/dsh-api-gateway/client',
  ]) {
    assert.ok((await rulesFor(path, `import '${specifier}'`)).includes('no-restricted-imports'))
  }
  assert.deepEqual(
    await rulesFor(path, `import '@deepseek-ai/dsh-client-ui-primitives/client'`),
    [],
  )
})

for (const [name, filePath, code, rule] of bans) {
  test(`ESLint refuses ${name} in ${filePath}`, async () => {
    assert.ok((await rulesFor(filePath, code)).includes(rule), rule)
  })
}

test('rejects a second production declaration of the Learn validation identity', async () => {
  const rules = await rulesFor(
    'packages/learn/src/host/validation-copy.ts',
    `export const LEARN_INVALID_INPUT_CODE = 'dsh-learn/invalid-input'\n`,
  )
  assert.deepEqual(rules, ['learn/canonical-validation-code'])
})

test('rejects Learn validation literals in Client types and outside the owning declaration', async () => {
  const copies = [
    [
      'packages/learn/src/client/validation-copy.ts',
      `export type Code = 'dsh-learn/invalid-input'`,
    ],
    ['packages/learn/src/shared/input-limits.ts', 'export const copy = `dsh-learn/invalid-input`'],
  ] as const
  for (const [file, code] of copies) {
    assert.deepEqual(await rulesFor(file, code), ['learn/canonical-validation-code'], file)
  }
})

test('allows the Learn owner, named use, native Gateway code and independent test assertion', async () => {
  const allowed = [
    [
      'packages/learn/src/shared/input-limits.ts',
      `export const LEARN_INVALID_INPUT_CODE = 'dsh-learn/invalid-input'`,
    ],
    [
      'packages/learn/src/host/validation-copy.ts',
      `import { LEARN_INVALID_INPUT_CODE } from '../shared/input-limits.ts'
export const validationCode = LEARN_INVALID_INPUT_CODE`,
    ],
    [
      'packages/learn/src/host/validation-copy.ts',
      `export const gatewayCode = 'gateway/input-invalid'`,
    ],
    [
      'tests/tooling/validation-code.test.ts',
      `import assert from 'node:assert/strict'
export const check = (code: string) => assert.equal(code, 'dsh-learn/invalid-input')`,
    ],
  ] as const
  for (const [file, code] of allowed) {
    assert.deepEqual(await rulesFor(file, code), [], file)
  }
})

test('a Host feature can import another feature only through its public index', async () => {
  const file = 'packages/learn/src/host/reading/storage/lessons.ts'
  assert.ok(
    (await rulesFor(file, `export { listCourses } from '../../library/service.ts'\n`)).includes(
      'learn/import-boundaries',
    ),
  )
  assert.deepEqual(
    await rulesFor(file, `export { listCourses } from '../../library/index.ts'\n`),
    [],
  )
})

test('browser code can import shared source and public package types', async () => {
  assert.deepEqual(
    await rulesFor(
      'packages/learn/src/client/a.ts',
      `export type { Issue } from 'dsh-learn/types'\n`,
    ),
    [],
  )
  assert.deepEqual(
    await rulesFor('packages/learn/src/client/a.ts', `export { TOKEN } from '../shared/a.ts'\n`),
    [],
  )
})

test('shared modules may import across shared folders', async () => {
  assert.deepEqual(
    await rulesFor(
      'packages/learn/src/shared/library/input.ts',
      `export { limit } from '../reading/text.ts'\n`,
    ),
    [],
  )
})

test('Client presentation uses hooks and hooks use the feature API', async () => {
  const positives = [
    ['course-list.tsx', `export { useCourseList } from './use-course-list.ts'\n`],
    ['course-list.tsx', `export { CourseRow } from './course-row.tsx'\n`],
    ['use-course-list.ts', `export { listCourses } from './api.ts'\n`],
  ] as const
  for (const [file, code] of positives) {
    assert.deepEqual(await rulesFor(`packages/learn/src/client/library/${file}`, code), [], file)
  }
})

test('Host composition, adapters and storage can import their permitted collaborators', async () => {
  const positives = [
    ['index.ts', `export { readSnapshot } from './library/storage/course-list.ts'\n`],
    ['index.ts', `export { DshLearnService } from './rpc.ts'\n`],
    ['rpc.ts', `export { listCourses } from './library/index.ts'\n`],
    ['library/tools/course-list.ts', `export { listCourses } from '../service.ts'\n`],
    ['library/storage/course-list.ts', `export type { Snapshot } from '../model.ts'\n`],
    ['library/storage/course-list.ts', `export type { CourseListStore } from '../service.ts'\n`],
    ['library/service.ts', `export { sectionFor } from './model.ts'\n`],
    ['library/service/list-courses.ts', `export { sectionFor } from '../model/course-order.ts'\n`],
    [
      'library/storage/course-list.ts',
      `export type { CourseListStore } from '../service/list-courses.ts'\n`,
    ],
    ['library/storage/course-list.ts', `export { readRecords } from '../../storage/records.ts'\n`],
    ['index.ts', `export { recoverStore } from './storage/recovery/startup.ts'\n`],
    ['storage/recovery/startup.ts', `export { readRecords } from '../records.ts'\n`],
    ['types.ts', `export type { ListCoursesRequest } from './types/library.ts'\n`],
    ['types/library.ts', `export type { CourseId } from './common.ts'\n`],
    ['library/service.ts', `export type { ListCoursesRequest } from '../types.ts'\n`],
  ] as const
  for (const [file, code] of positives) {
    assert.deepEqual(await rulesFor(`packages/learn/src/host/${file}`, code), [], file)
  }
})

test('the length of a file is no lint error', async () => {
  const long = `export const value = true\n${'// comment\n'.repeat(500)}`
  assert.deepEqual(await rulesFor('packages/learn/src/host/reading/model.ts', long), [])
})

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

test('private state, generated output, dependencies and installed skills are not linted', async () => {
  for (const path of [
    '.local/a.ts',
    'lib/client.js',
    'packages/learn/lib/client.js',
    'coverage/a.js',
    '.agents/skills/a.ts',
    '.scratch/a.ts',
    'node_modules/vendor/index.js',
    'packages/learn/node_modules/vendor/index.js',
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

const jsdocLength = 'jsdoc-length/require-jsdoc'
const jsdocPublic = 'jsdoc/require-jsdoc'
const maintainedHelper = 'tests/fixtures/rpc/documentation.ts'
const generatedHelper = 'packages/protocol-build-only/lib/types/documentation.ts'

function documentationFixture(opening: string, closing: string, additions = 18) {
  return [
    opening,
    '  let count = 0',
    '',
    '  // The blank and comment are part of the callable span.',
    ...Array<string>(additions).fill('  count += 1'),
    '  return count',
    closing,
  ].join('\n')
}

const longDeclaration = documentationFixture('export function count() {', '}')
const documentedDeclaration = `/**
 * Use a straight-line 24-line callable to exercise JSDoc presence without adding branches.
 * @returns The total after the 18 fixed increments.
 */\n${longDeclaration}`

test.each([
  ['23 physical lines', maintainedHelper, documentationFixture('function count() {', '}', 17), []],
  [
    '24 physical lines',
    maintainedHelper,
    documentationFixture('function count() {', '}'),
    [jsdocLength],
  ],
  [
    '25 physical lines with a multiline signature',
    maintainedHelper,
    documentationFixture('function count(\n  seed = 0,\n) {', '}', 17),
    [jsdocLength],
  ],
  [
    'bound arrow in a maintained script',
    'scripts/documentation.ts',
    documentationFixture('const count = () => {', '}'),
    [jsdocLength],
  ],
  [
    'assigned function expression',
    maintainedHelper,
    documentationFixture('let count: () => number\ncount = function () {', '}'),
    [jsdocLength],
  ],
  [
    'default-exported arrow',
    maintainedHelper,
    documentationFixture('export default () => {', '}'),
    [jsdocLength],
  ],
  [
    'object method value',
    maintainedHelper,
    documentationFixture('const counters = {\n  count() {', '}\n}'),
    [jsdocLength],
  ],
  [
    'internal class method',
    maintainedHelper,
    documentationFixture('class Counter {\n  private count() {', '}\n}'),
    [jsdocLength],
  ],
  [
    'short public declaration',
    maintainedHelper,
    'export function count() { return 1 }',
    [jsdocPublic],
  ],
  ['long public declaration', maintainedHelper, longDeclaration, [jsdocLength, jsdocPublic]],
  ['one useful block for both rules', maintainedHelper, documentedDeclaration, []],
  ['generated path', generatedHelper, longDeclaration, []],
  ['unbound call callback', maintainedHelper, documentationFixture('visit(() => {', '})'), []],
  [
    'unbound return callback',
    maintainedHelper,
    documentationFixture(
      '/** @returns A deferred counter so constructing the operation does not allocate slots. */\nfunction init() {\n  return () => {',
      '}\n}',
    ),
    [],
  ],
  [
    'aggregate class size',
    maintainedHelper,
    [
      'class Counter {',
      ...Array.from({ length: 24 }, (_, i) => `  read${String(i)}() { return ${String(i)} }`),
      '}',
    ].join('\n'),
    [],
  ],
  [
    'type-only declarations',
    maintainedHelper,
    [
      'interface Counter {',
      ...Array.from({ length: 24 }, (_, i) => `  read${String(i)}(): number`),
      '}',
    ].join('\n'),
    [],
  ],
  [
    'documented long declaration still over the complexity limit',
    maintainedHelper,
    documentedDeclaration.replace(
      '  return count',
      [
        ...Array.from({ length: 10 }, (_, i) => `  if (count === ${String(i)}) return 0`),
        '  return count',
      ].join('\n'),
    ),
    ['complexity'],
  ],
] as const)(
  'applies the project JSDoc and complexity policy: %s',
  async (_label, filePath, code, rules) => {
    const [result] = await eslint.lintText(code, { filePath })
    assert.ok(result, filePath)
    assert.equal(result.fatalErrorCount, 0, filePath)
    const findings = result.messages.filter(
      ({ ruleId }) => ruleId === jsdocLength || ruleId === jsdocPublic || ruleId === 'complexity',
    )
    assert.deepEqual(findings.map(({ ruleId }) => ruleId).sort(), [...rules].sort())
    for (const finding of findings) {
      assert.equal(finding.severity, 2)
      assert.equal(finding.fix, undefined)
      assert.equal(finding.suggestions, undefined)
    }
  },
)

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
