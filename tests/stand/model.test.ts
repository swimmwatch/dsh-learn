import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, test } from 'vitest'
import { parse } from 'yaml'

import {
  copyGatewayKey,
  denyBuilds,
  gatewayArchive,
  gatewayKeyDocument,
} from '../../scripts/stand/model.ts'

const temp = mkdtempSync(join(tmpdir(), 'dsh-learn-model-test-'))
afterAll(() => {
  rmSync(temp, { recursive: true, force: true })
})

// Fake owner credentials: the Gateway key beside other keys, OAuth grants and environment values.
const gatewayKey = 'fake-gateway-key-1111'
const secrets = ['fake-copilot-token-2222', 'fake-deepl-key-3333', 'fake-oauth-access-4444']
const owner = [
  'version: 1',
  'refs:',
  `  GITHUB_COPILOT_OAUTH_TOKEN: ${secrets[0] ?? ''}`,
  `  WORKER_DEEPL_API_KEY: ${secrets[1] ?? ''}`,
  'records:',
  '  client-connection/browser-session:',
  '    kind: grant',
  '    payload:',
  `      access: ${secrets[2] ?? ''}`,
  '  dt-gateway/gateway-key:',
  '    kind: api-key',
  `    key: ${gatewayKey}`,
  '',
].join('\n')

const message = (run: () => unknown): string => {
  try {
    run()
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
  throw new Error('expected a refusal')
}

test('the stand document holds exactly the Gateway key record', () => {
  const document = parse(gatewayKeyDocument(owner)) as unknown
  assert.deepEqual(document, {
    version: 1,
    records: { 'dt-gateway/gateway-key': { kind: 'api-key', key: gatewayKey } },
  })
})

test('a missing or unusable Gateway record is refused without quoting any value', () => {
  const withoutKey = owner.replace(`    key: ${gatewayKey}\n`, '')
  const grant = owner
    .replace('    kind: api-key', '    kind: grant\n    payload: {}')
    .replace(`    key: ${gatewayKey}\n`, '')
  for (const text of [owner.replace('dt-gateway/gateway-key', 'other/key'), withoutKey, grant]) {
    const refusal = message(() => gatewayKeyDocument(text))
    assert.match(refusal, /dt-gateway\/gateway-key/)
    for (const value of [gatewayKey, ...secrets]) assert.ok(!refusal.includes(value), refusal)
  }
})

test('malformed owner credentials are refused without quoting them', () => {
  const refusal = message(() => gatewayKeyDocument(`${owner}  broken: [${gatewayKey}\n`))
  for (const value of [gatewayKey, ...secrets]) assert.ok(!refusal.includes(value), refusal)
})

test('the copy writes one owner-only file and refuses to overwrite an existing one', () => {
  const source = join(temp, 'owner.yaml')
  const target = join(temp, 'stand.yaml')
  writeFileSync(source, owner)
  copyGatewayKey(source, target)
  const copied = readFileSync(target, 'utf8')
  assert.ok(copied.includes(gatewayKey))
  for (const value of secrets) assert.ok(!copied.includes(value))
  if (process.platform !== 'win32') assert.equal(statSync(target).mode & 0o777, 0o600)
  assert.equal(
    message(() => {
      copyGatewayKey(source, target)
    }),
    'the stand already has a credentials file; reset the stand first',
  )
  assert.equal(readFileSync(target, 'utf8'), copied)
  assert.equal(readFileSync(source, 'utf8'), owner)
})

test('the Gateway plugin comes from the archive the owner profile installed', () => {
  const profile = (spec: string): string =>
    JSON.stringify({
      dependencies: { 'dsh-better-sidebar': '0.35.1', '@doubletapp/dsh-dt-gateway': spec },
    })
  assert.equal(
    gatewayArchive(profile('file:/opt/releases/artifacts/doubletapp-dsh-dt-gateway-1.0.0.tgz')),
    '/opt/releases/artifacts/doubletapp-dsh-dt-gateway-1.0.0.tgz',
  )
  assert.match(
    message(() => gatewayArchive(profile('1.0.0'))),
    /installed from an archive/,
  )
  assert.match(
    message(() => gatewayArchive('{"dependencies":{}}')),
    /not installed/,
  )
})

test('install scripts of the Gateway dependencies stay off on the stand', () => {
  const workspace =
    'packages:\n  - .\n\nnodeLinker: hoisted\nallowBuilds:\n  protobufjs: set this to true or false\n'
  assert.deepEqual(parse(denyBuilds(workspace, ['protobufjs'])), {
    packages: ['.'],
    nodeLinker: 'hoisted',
    allowBuilds: { protobufjs: false },
  })
  assert.deepEqual(parse(denyBuilds('packages:\n  - .\n', ['protobufjs'])), {
    packages: ['.'],
    allowBuilds: { protobufjs: false },
  })
})
