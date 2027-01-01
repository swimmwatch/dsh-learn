import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'

import { afterAll, test } from 'vitest'

import {
  assertIsolated,
  findForbiddenReferences,
  parseLaunchUrl,
  standEnv,
  standLayout,
} from '../../scripts/stand/layout.ts'

const temp = mkdtempSync(join(tmpdir(), 'dsh-learn-stand-test-'))
afterAll(() => {
  rmSync(temp, { recursive: true, force: true })
})

const ownerHome = join(temp, 'owner')
const ownerDsh = join(ownerHome, '.dsh')
const inherited = {
  PATH: '/usr/bin',
  LANG: 'en_US.UTF-8',
  HOME: ownerHome,
  DSH_HOME: ownerDsh,
  DSH_PROFILE_DIR: join(ownerDsh, 'profiles', 'web'),
  DSH_WEB_URL: 'http://127.0.0.1:3080',
  DSH_SESSION_ID: 'owner-session',
  OPENAI_API_KEY: 'fake-owner-key',
  DEEPSEEK_API_KEY: 'fake-owner-key',
  NODE_OPTIONS: '--report-directory=/owner',
  npm_config_registry: 'https://owner.example/',
}

const inside = (parent: string, child: string): boolean => {
  const path = relative(parent, child)
  return path !== '' && !path.startsWith('..') && !path.includes(':')
}

test('every stand path lies under the stand root', () => {
  const root = join(temp, 'stand')
  const layout = standLayout(root)
  for (const [key, path] of Object.entries(layout)) {
    if (key !== 'root') assert.ok(inside(root, path), `${key}: ${path}`)
  }
})

test('the stand environment replaces owner homes and drops inherited Harness and provider values', () => {
  const layout = standLayout(join(temp, 'stand'))
  const env = standEnv(layout, inherited)
  assert.equal(env.DSH_HOME, layout.home)
  assert.equal(env.DSH_AGENTS_HOME, layout.agentsHome)
  assert.equal(env.HOME, layout.osHome)
  assert.equal(env.USERPROFILE, layout.osHome)
  assert.equal(env.XDG_CONFIG_HOME, join(layout.osHome, '.config'))
  assert.equal(env.PATH, '/usr/bin')
  assert.equal(env.LANG, 'en_US.UTF-8')
  for (const key of [
    'DSH_PROFILE_DIR',
    'DSH_WEB_URL',
    'DSH_SESSION_ID',
    'OPENAI_API_KEY',
    'DEEPSEEK_API_KEY',
    'NODE_OPTIONS',
    'npm_config_registry',
  ]) {
    assert.equal(env[key], undefined, key)
  }
  assert.ok(!Object.values(env).some((value) => value.includes(ownerDsh)))
})

test('only the exact existing native reading witness is forwarded to the fixture launcher', () => {
  const layout = standLayout(join(temp, 'stand'))
  const selection = {
    DSH_LEARN_STEP6_CONTINUE_READING: 'russian-design-batch',
    DSH_LEARN_DESIGN_READING_WITNESS: 'native-material-only',
    DSH_LEARN_RUSSIAN_DESIGN_PORT: '43180',
  }
  const pass = standEnv(layout, { ...inherited, ...selection }, 'russian-reading')
  for (const [key, value] of Object.entries(selection)) assert.equal(pass[key], value)
  for (const key of Object.keys(selection)) {
    const refused = standEnv(
      layout,
      { ...inherited, ...selection, [key]: 'other' },
      'russian-reading',
    )
    for (const field of Object.keys(selection)) assert.equal(refused[field], undefined)
  }
  assert.equal(pass.DSH_SESSION_ID, undefined)
  assert.equal(pass.OPENAI_API_KEY, undefined)
  for (const variant of [undefined, 'russian-reading-with-reread', 'source-reread']) {
    const unselected = standEnv(layout, { ...inherited, ...selection }, variant)
    for (const field of Object.keys(selection)) assert.equal(unselected[field], undefined)
  }
})

test('the isolation guard accepts a separate stand root', () => {
  const layout = standLayout(join(temp, 'stand'))
  assert.doesNotThrow(() => {
    assertIsolated(layout, standEnv(layout, inherited), [ownerDsh])
  })
})

test('the isolation guard refuses a stand root inside the owner Harness home', () => {
  const layout = standLayout(join(ownerDsh, 'stand'))
  assert.throws(
    () => {
      assertIsolated(layout, standEnv(layout, inherited), [ownerDsh])
    },
    { message: /resolves into a forbidden root/ },
  )
})

test('the isolation guard refuses an environment that points at the owner home', () => {
  const layout = standLayout(join(temp, 'stand'))
  const env = { ...standEnv(layout, inherited), DSH_HOME: ownerDsh }
  assert.throws(
    () => {
      assertIsolated(layout, env, [ownerDsh])
    },
    { message: /DSH_HOME/ },
  )
})

test('composed configuration is scanned for forbidden paths', () => {
  const dump = `- id: credentials\n  config:\n    path: ${ownerDsh}/.credentials.yaml\n- id: ok\n`
  assert.deepEqual(findForbiddenReferences(dump, [ownerDsh]), [
    `    path: ${ownerDsh}/.credentials.yaml`,
  ])
  assert.deepEqual(findForbiddenReferences('- id: ok\n', [ownerDsh]), [])
})

test('the launch URL is read from the dsh web startup line', () => {
  const log = 'booting\ndsh web: http://127.0.0.1:43180/?token=fake-token\nready\n'
  assert.equal(parseLaunchUrl(log)?.href, 'http://127.0.0.1:43180/?token=fake-token')
  assert.equal(parseLaunchUrl('booting\n'), undefined)
})
