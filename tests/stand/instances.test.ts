import assert from 'node:assert/strict'
import { join } from 'node:path'

import { test } from 'vitest'

import {
  archiveFileName,
  assertIsolated,
  forbiddenRoots,
  installedMismatches,
  lastingUnit,
  redactLaunchToken,
  standEnv,
  standInstances,
  standLayout,
  startupProblems,
} from '../../scripts/stand/layout.ts'

const repo = join('/work', 'dsh-learn')
const home = join('/home', 'owner')
const owner = [join(home, '.dsh')]
const instances = standInstances(repo, home)

test('the disposable stand lives in the checkout and the lasting one in the user data directory', () => {
  assert.deepEqual(instances.disposable, {
    name: 'disposable',
    root: join(repo, '.local', 'stand'),
    port: 43180,
    resettable: true,
  })
  assert.deepEqual(instances.lasting, {
    name: 'lasting',
    root: join(home, '.local', 'share', 'dsh-learn-preview'),
    port: 43181,
    resettable: false,
  })
})

test('each stand refuses the other stand, the owner Harness and, for the lasting one, the checkout', () => {
  assert.deepEqual(forbiddenRoots(instances.disposable, instances, owner, repo), [
    ...owner,
    instances.lasting.root,
  ])
  assert.deepEqual(forbiddenRoots(instances.lasting, instances, owner, repo), [
    ...owner,
    instances.disposable.root,
    repo,
  ])
})

test('the isolation guard keeps a disposable layout out of the lasting stand', () => {
  const inside = standLayout(join(instances.lasting.root, 'stand'))
  const forbidden = forbiddenRoots(instances.disposable, instances, owner, repo)
  assert.throws(() => {
    assertIsolated(inside, standEnv(inside, {}), forbidden)
  }, /forbidden root/)
  const own = standLayout(instances.disposable.root)
  assert.doesNotThrow(() => {
    assertIsolated(own, standEnv(own, {}), forbidden)
  })
})

test('the isolation guard keeps the lasting stand out of the checkout', () => {
  const inRepo = standLayout(join(repo, 'preview'))
  assert.throws(() => {
    assertIsolated(
      inRepo,
      standEnv(inRepo, {}),
      forbiddenRoots(instances.lasting, instances, owner, repo),
    )
  }, /forbidden root/)
})

test('an archive is named after its content, so a changed build gets a new install spec', () => {
  assert.equal(archiveFileName('dsh-learn', 'a2ee2b7bf6cb2a58ffff'), 'dsh-learn-a2ee2b7bf6cb.tgz')
})

test('installed files must equal the archive', () => {
  const archive = new Map([
    ['package.json', Buffer.from('{}')],
    ['lib/client.js', Buffer.from('new')],
    ['lib/index.js', Buffer.from('host')],
  ])
  const installed = new Map([
    ['package.json', Buffer.from('{}')],
    ['lib/client.js', Buffer.from('old')],
  ])
  assert.deepEqual(installedMismatches(archive, installed), ['lib/client.js', 'lib/index.js'])
  assert.deepEqual(installedMismatches(archive, new Map(archive)), [])
})

const url = 'dsh web: http://127.0.0.1:43181/?token=fake-secret-token'

test('a start is healthy when dsh is ready and every entry activated', () => {
  assert.deepEqual(startupProblems(`booting\n${url}\n`), [])
})

test('a start without readiness or with an entry that did not activate is unhealthy', () => {
  assert.deepEqual(startupProblems('booting\n'), ['dsh did not report readiness'])
  const log = `dsh: warning: 1 entry did not activate\ndsh-learn (dsh-learn): Error: broken\n${url}\n`
  assert.deepEqual(startupProblems(log), ['dsh: warning: 1 entry did not activate'])
})

test('the login token is blanked in the log without changing its length', () => {
  const log = `booting\n${url}\nready\n`
  const redacted = redactLaunchToken(log)
  assert.equal(redacted.length, log.length)
  assert.ok(!redacted.includes('fake-secret-token'))
  assert.ok(redacted.includes('?token=*****************\n'))
  assert.equal(redactLaunchToken('booting\n'), 'booting\n')
})

test('the lasting stand runs as a user service that starts with the user manager', () => {
  const root = '/home/owner/.local/share/dsh-learn-preview'
  assert.equal(
    lastingUnit(root, 43181, 'dsh'),
    [
      '[Unit]',
      'Description=DSH Learn lasting stand on 127.0.0.1:43181',
      '',
      '[Service]',
      'Type=simple',
      `EnvironmentFile=${root}/run/unit.env`,
      `ExecStart=/usr/bin/env node "${root}/bin/serve.ts" "${root}" -- "dsh" --profile web --no-open --host 127.0.0.1 --port 43181`,
      'UMask=0077',
      'Restart=on-failure',
      'RestartSec=10',
      '',
      '[Install]',
      'WantedBy=default.target',
      '',
    ].join('\n'),
  )
})
