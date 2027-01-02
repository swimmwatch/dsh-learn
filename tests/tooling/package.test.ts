import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  linkSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { satisfies, subset } from 'semver'
import { test, vi } from 'vitest'
import { parseDocument } from 'yaml'

import * as sourceHost from '../../packages/learn/src/host/index.ts'
import { tryAcquireProfileLock } from '../../packages/learn/src/host/storage/profile-lock.ts'
import { packageProblems, readArchive } from '../../scripts/package-check/archive.ts'
import { BETTER_SIDEBAR_SPEC, DSH_VERSION } from '../../scripts/stand/layout.ts'

const root = new URL('../../', import.meta.url)
const plugin = new URL('packages/learn/', root)
const read = (path: string, base = root): string => readFileSync(new URL(path, base), 'utf8')
const manifest = JSON.parse(read('package.json', plugin)) as {
  name: string
  engines: { dsh: string; node: string }
  exports: unknown
  files: string[]
  dsh: { bundle: { patch: string }; client: { platform: string; inject: string[] } }
}

// Read `engines.node` of each block in the `packages:` section of a pnpm v9 lockfile.
function lockedNodeRanges(packages: string): Map<string, string> {
  const ranges = new Map<string, string>()
  for (const block of packages.split('\n\n')) {
    const name = /^ {2}'?(\S+?)'?:$/m.exec(block)?.[1]
    const range = /^ {4}engines: \{node: '?([^',}]+)'?[,}]/m.exec(block)?.[1]
    if (name !== undefined && range !== undefined) ranges.set(name, range)
  }
  return ranges
}

test('the package targets exactly the verified DSH release and its Node range', () => {
  // A caret on a prerelease would admit later 0.3 releases nobody has verified.
  assert.equal(manifest.engines.dsh, '0.3.0-rc.4')
  assert.equal(manifest.engines.dsh, DSH_VERSION)
  // engines.node of @deepseek-ai/dsh 0.3.0-rc.4.
  assert.equal(manifest.engines.node, '^24.22.3 || >=26.13.1')
})

test('the published protocol inputs match the verified platform and the build-only copy', ({
  onTestFinished,
}) => {
  const workspace = pathToFileURL(`${mkdtempSync(join(tmpdir(), 'dsh-learn-package-'))}${sep}`)
  onTestFinished(() => {
    rmSync(workspace, { recursive: true, force: true })
  })
  // The script replaces its output tree. Other tests read the build's copy in the repository.
  const scriptPath = 'scripts/prepare-rpc-protocol.ts'
  const script = new URL(scriptPath, workspace)
  mkdirSync(new URL('scripts/', workspace))
  copyFileSync(new URL(scriptPath, root), script)
  symlinkSync(
    fileURLToPath(new URL('node_modules/', root)),
    new URL('node_modules', workspace),
    'junction',
  )
  execFileSync(process.execPath, [fileURLToPath(script)])
  const copy = new URL('packages/protocol-build-only/', workspace)

  const { devDependencies } = JSON.parse(read('package.json')) as {
    devDependencies: Record<string, string>
  }
  const protocol = '@deepseek-ai/dsh-typert-protocol'
  const { peerDependencies } = JSON.parse(read('package.json', plugin)) as {
    peerDependencies: Record<string, string>
  }
  assert.equal(peerDependencies[protocol], DSH_VERSION)
  assert.equal(BETTER_SIDEBAR_SPEC, 'dsh-better-sidebar@0.36.0')

  for (const [name, url] of [
    [protocol, import.meta.resolve('@deepseek-ai/dsh-typert-protocol/package.json')],
    [
      '@deepseek-ai/dsh-typert-generator',
      import.meta.resolve('@deepseek-ai/dsh-typert-generator/package.json'),
    ],
    [
      '@deepseek-ai/dsh-api-gateway',
      import.meta.resolve('@deepseek-ai/dsh-api-gateway/package.json'),
    ],
  ] as const) {
    const installed = new URL(url)
    const { version } = JSON.parse(readFileSync(installed, 'utf8')) as { version: string }
    assert.equal(version, DSH_VERSION, name)
    assert.equal(devDependencies[name], DSH_VERSION, name)
  }

  const source = new URL('.', import.meta.resolve('@deepseek-ai/dsh-typert-protocol/package.json'))
  const installedProtocol = read('package.json', source)
  const { dependencies } = JSON.parse(installedProtocol) as { dependencies: Record<string, string> }
  assert.equal(dependencies.zod, '4.6.6')
  assert.equal(read('package.json', copy), installedProtocol)
  const project: unknown = JSON.parse(read('tsconfig.json', copy))
  assert.deepEqual(project, { files: ['lib/types/index.d.ts'] })
  const entries = (base: URL) =>
    readdirSync(new URL('lib/types/', base), { encoding: 'utf8', recursive: true }).sort()
  assert.deepEqual(entries(copy), entries(source))
  for (const path of entries(source).filter((entry) => /\.(?:ts|map|js)$/.test(entry))) {
    assert.equal(read(`lib/types/${path}`, copy), read(`lib/types/${path}`, source), path)
  }
})

test('CI runs one exact Node release inside the package range', () => {
  const versions = [...read('.github/workflows/check.yml').matchAll(/node-version: (\S+)/g)]
  assert.ok(versions.length > 0)
  assert.deepEqual([...new Set(versions.map((match) => match[1]))], ['24.22.3'])
  assert.ok(satisfies('24.22.3', manifest.engines.node))
})

test('every locked package supports the whole Node range of the package', () => {
  const lock = read('pnpm-lock.yaml')
  const packages = lock.slice(lock.indexOf('\npackages:'), lock.indexOf('\nsnapshots:'))
  const ranges = lockedNodeRanges(packages)
  assert.ok(ranges.size > 100, 'the lockfile declares engines')
  const narrower = [...ranges].filter(([, range]) => !subset(manifest.engines.node, range))
  assert.deepEqual(narrower, [])
})

test('the lockfile engine reader finds node ranges in package blocks', () => {
  const packages = [
    '',
    "  '@scope/a@1.0.0':",
    '    resolution: {integrity: sha512-a}',
    "    engines: {node: '>=22'}",
    '',
    '  b@2.0.0:',
    '    resolution: {integrity: sha512-b}',
    "    engines: {node: ^20.19.0 || >=22.12.0, npm: '>=9'}",
    '',
    '  c@3.0.0:',
    '    resolution: {integrity: sha512-c}',
    '',
  ].join('\n')
  assert.deepEqual(
    [...lockedNodeRanges(packages)],
    [
      ['@scope/a@1.0.0', '>=22'],
      ['b@2.0.0', '^20.19.0 || >=22.12.0'],
    ],
  )
})

test('the package uses one package manager with a lockfile', () => {
  const { packageManager } = JSON.parse(read('package.json')) as { packageManager: string }
  assert.match(packageManager, /^pnpm@11\./)
  assert.ok(existsSync(new URL('pnpm-lock.yaml', root)))
  assert.ok(!existsSync(new URL('package-lock.json', root)))
  assert.ok(!existsSync(new URL('yarn.lock', root)))
})

test('the Learn bundle uses unique IDs in the shared Loader entry tree', () => {
  type Entry = { id: string; group?: true; config?: Entry[] }
  const patches = parseDocument(read('cordis.patch.yml', plugin)).toJS() as { insert: Entry[] }[]
  const idsFor = (entry: Entry): string[] => [
    entry.id,
    ...(entry.group ? (entry.config ?? []).flatMap(idsFor) : []),
  ]
  const ids = patches.flatMap(({ insert }) => insert.flatMap(idsFor))
  assert.ok(ids.includes('dsh-learn'))
  assert.equal(new Set(ids).size, ids.length)
  assert.deepEqual(
    ids.filter((id) => id !== 'dsh-learn' && !id.startsWith('dsh-learn-')),
    [],
  )
})

// Failure changes the packed library surface in packages/learn/package.json or src/host/{rpc,types}.ts.
/**
 * Resolve the public runtime and type entries from the extracted archive, not from workspace source.
 * @param archive - Entries in the packed library, before adding test dependencies.
 * @param directory - Disposable parent for extraction and the consumer probe.
 * @param dependencyNames - Dependencies and peers declared by the packed library.
 */
function verifyPackedLibrary(
  archive: Map<string, Buffer>,
  directory: string,
  dependencyNames: string[],
) {
  const mapPath = 'lib/typert.remote-client.d.ts.map'
  const map = archive.get(mapPath)
  assert.ok(map)
  const { sources } = JSON.parse(map.toString('utf8')) as { sources: string[] }
  assert.ok(sources.length > 0)
  for (const source of sources) {
    const target = new URL(source, `https://archive.invalid/${mapPath}`)
    assert.ok(
      archive.has(decodeURIComponent(target.pathname.slice(1))),
      `Missing map source ${source}`,
    )
  }

  const extracted = join(directory, 'dsh-learn')
  for (const [path, bytes] of archive) {
    const dest = new URL(path, pathToFileURL(`${extracted}${sep}`))
    mkdirSync(new URL('.', dest), { recursive: true })
    writeFileSync(dest, bytes)
  }
  // Link straight to installed packages so Windows does not traverse pnpm links through a junction.
  for (const name of dependencyNames) {
    const installed = realpathSync(new URL(`node_modules/${name}`, plugin))
    const destination = join(extracted, 'node_modules', name)
    mkdirSync(dirname(destination), { recursive: true })
    symlinkSync(installed, destination, 'junction')
  }
  execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '--eval',
      `
    import assert from 'node:assert/strict'
    import { TYPERT } from 'dsh-learn/typert'
    import remote from 'dsh-learn/remote'
    import { apply } from 'dsh-learn'
    import 'dsh-learn/types'
      const endpoints = ['dsh-learn/getCourse', 'dsh-learn/getPanelPreferences', 'dsh-learn/getProgram', 'dsh-learn/getResumeTarget', 'dsh-learn/getSource', 'dsh-learn/getStep', 'dsh-learn/listCourses', 'dsh-learn/markStudied', 'dsh-learn/resetDraft', 'dsh-learn/resolveSubmission', 'dsh-learn/saveDraft', 'dsh-learn/saveLastPlace', 'dsh-learn/savePanelPreferences', 'dsh-learn/submitAnswer', 'dsh-learn/watchChanges']
    assert.deepEqual(Object.keys(remote.methods).sort(), endpoints)
    assert.deepEqual(TYPERT.invocations.map(({ namespace, method, mode }) => [namespace, method, mode]), [
       ['dsh-learn', 'getCourse', undefined],
       ['dsh-learn', 'getPanelPreferences', undefined],
       ['dsh-learn', 'getProgram', undefined],
       ['dsh-learn', 'getResumeTarget', undefined],
      ['dsh-learn', 'getSource', undefined],
      ['dsh-learn', 'getStep', undefined],
      ['dsh-learn', 'listCourses', undefined],
       ['dsh-learn', 'markStudied', undefined],
        ['dsh-learn', 'resetDraft', undefined],
        ['dsh-learn', 'resolveSubmission', undefined],
       ['dsh-learn', 'saveDraft', undefined],
       ['dsh-learn', 'saveLastPlace', undefined],
        ['dsh-learn', 'savePanelPreferences', undefined],
        ['dsh-learn', 'submitAnswer', undefined],
      ['dsh-learn', 'watchChanges', 'stream'],
    ])
    assert.equal(typeof apply, 'function')
  `,
    ],
    { cwd: extracted },
  )

  const probe = join(extracted, 'library-client.ts')
  writeFileSync(
    probe,
    `
    import 'dsh-learn/remote'
    import type { TypertClientRemote } from '@deepseek-ai/dsh-typert-protocol'
    import type { ChangeEvent, CourseListPage, CourseView, GapChoice, GapRef, GetSourceRequest, GetStepRequest, LearnMaterialReadTextRequest, MaterialGapView, NativeStepView, SourceView } from 'dsh-learn/types'
    declare const remote: TypertClientRemote
    const materialRead: LearnMaterialReadTextRequest = { view: 'text', courseId: 'course-a', materialId: 'material-a' }
    const reason: MaterialGapView['reason'] = 'source-checks-missing'
    // @ts-expect-error The public reason must remain a closed union in the packed declarations.
    const unknownReason: MaterialGapView['reason'] = 'not-a-gap-reason'
    const choice: GapChoice = 'continue'
    const ref: GapRef = { materialId: 'material-a', materialVersion: 1, resultNumber: 2, gapId: 'gap-1' }
    // @ts-expect-error Missing packed declarations must not weaken these public types to any.
    const unknownChoice: GapChoice = 'accept'
    // @ts-expect-error A reference must identify the exact result, even outside the source checkout.
    const incompleteRef: GapRef = { materialId: 'material-a', materialVersion: 1, gapId: 'gap-1' }
    async function read(stepRequest: GetStepRequest, sourceRequest: GetSourceRequest) {
      const library = remote['dsh-learn']
      const page = await library.listCourses({ section: 'completed', limit: 1 })
      if (page.ok) page.value satisfies CourseListPage
      else if (page.error.code === 'dsh-learn/storage-unavailable') {
        page.error.details.reason satisfies 'route-missing' | 'not-open' | 'read-failed'
      }
      const course = await library.getCourse({ courseId: '51673b19-052a-4b6a-9c25-000000000001' })
      if (course.ok) course.value satisfies CourseView
      else if (course.error.code === 'dsh-learn/course-deleting') {
        course.error.details.lastFailure satisfies string | null
      }
      for await (const event of library.watchChanges({ after: null })) event satisfies ChangeEvent
      const step = await library.getStep(stepRequest)
      if (step.ok) {
        step.value satisfies NativeStepView
        // @ts-expect-error The public step does not expose a stored checksum.
        step.value.checksum
      } else if (step.error.code === 'dsh-learn/invalid-input') {
        step.error.details.issues[0]?.path satisfies string | undefined
      }
      const source = await library.getSource(sourceRequest)
      if (source.ok) {
        source.value satisfies SourceView
        // @ts-expect-error Public file links never expose a server path.
        source.value.files[0]?.relativePath
      }
      // @ts-expect-error A source must identify the published step.
      await library.getSource({ courseId: sourceRequest.courseId, ref: sourceRequest.ref })
      // @ts-expect-error List uses a numeric limit.
      await library.listCourses({ limit: '1' })
      // @ts-expect-error A first stream must say after: null explicitly.
      library.watchChanges({})
      // @ts-expect-error The same-process authoring entry is not Remote.
      library.publishCourseContent({})
      // @ts-expect-error The same-process sign is not Remote.
      library.readSidebarAvailability()
    }
  `,
  )
  execFileSync(
    process.execPath,
    [
      fileURLToPath(import.meta.resolve('typescript/bin/tsc')),
      '--ignoreConfig',
      '--strict',
      '--noEmit',
      '--skipLibCheck',
      '--target',
      'ES2022',
      '--module',
      'NodeNext',
      probe,
    ],
    { cwd: extracted, stdio: 'inherit' },
  )
}

test('the archive has usable library exports, keeps SQLite private and excludes the sample', () => {
  const directory = mkdtempSync(join(tmpdir(), 'dsh-learn-archive-'))
  try {
    const pnpm = process.env.npm_execpath
    assert.ok(pnpm)
    execFileSync(process.execPath, [pnpm, 'pack', '--pack-destination', directory], { cwd: plugin })
    const packed = readdirSync(directory).find((file) => file.endsWith('.tgz'))
    assert.ok(packed)
    const archive = readArchive(readFileSync(join(directory, packed)))
    assert.deepEqual(packageProblems(archive), [])
    assert.ok(
      archive.has('lib/types/shared/input-limits.d.ts'),
      'Missing shared declaration for the public Learn error map',
    )
    const patch = archive.get('cordis.patch.yml')?.toString('utf8')
    assert.ok(patch)
    assert.equal(
      patch,
      `- insert:
    - id: dsh-learn-private
      name: cordis:group
      group: true
      isolate:
        dshLearnProfileStoreLock: true
        storage: true
        storageDomain: true
        storage.backend.sqlite: true
      config:
        - id: dsh-learn
          name: dsh-learn
        - id: dsh-learn-storage
          name: '@deepseek-ai/dsh-storage'
        - id: dsh-learn-sqlite
          name: '@deepseek-ai/dsh-storage-sqlite'
          inject: [dshLearnProfileStoreLock]
          config: !!js ctx.dshLearnProfileStoreLock.sqliteConfig()
        - id: dsh-learn-domain
          name: '@deepseek-ai/dsh-storage-domain'
          config:
            backend: sqlite
`,
    )
    const metadata = archive.get('package.json')?.toString('utf8')
    assert.ok(metadata)
    const { dependencies, peerDependencies } = JSON.parse(metadata) as {
      dependencies: Record<string, string>
      peerDependencies: Record<string, string>
    }
    assert.equal(dependencies['@deepseek-ai/dsh-storage-sqlite'], '0.3.0-rc.4')
    const dependencyNames = Object.keys({ ...dependencies, ...peerDependencies })
    verifyPackedLibrary(archive, directory, dependencyNames)

    const sampleMarkers = [
      'dsh-learn-sample-course-fixture',
      'change-sample',
      'disposable-map-reading-sample',
      'f5b0d12e-bc67-4a81-b800-000000000001',
      'Чтение карты',
      'Север на карте помогает сопоставить направление улицы с направлением движения.',
      'Сверьте направление по стрелке севера, затем найдите ближайший перекрёсток.',
      'Представьте прогулку от библиотеки до парка в незнакомом районе.',
    ]
    const client = archive.get('lib/client.js')
    assert.ok(client, 'Missing lib/client.js')
    assert.doesNotMatch(client.toString('utf8'), /__dshLearnRpcFixture/)
    for (const [path, bytes] of archive) {
      assert.ok(!path.includes('sample-course'), `Disposable fixture file shipped: ${path}`)
      assert.doesNotMatch(path, /rpc-fixture|protocol-build-only/)
      const body = bytes.toString('utf8')
      assert.doesNotMatch(
        body,
        /rpc-fixture|__dshLearnRpcFixture/,
        `RPC fixture shipped in ${path}`,
      )
      // The JavaScript bundle can escape Cyrillic literals instead of preserving UTF-8 text.
      const text = body.replaceAll(/\\u([\da-f]{4})/gi, (_, code: string) =>
        String.fromCharCode(parseInt(code, 16)),
      )
      for (const marker of sampleMarkers) {
        assert.ok(!text.includes(marker), `${path} contains disposable sample marker: ${marker}`)
      }
      if (path === 'lib/client.js' || path.endsWith('.d.ts')) {
        assert.doesNotMatch(
          text,
          /publishCourseContent|readAuthoredCourse/,
          `${path} exposes an internal operation`,
        )
      }
    }
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

test('native SQLite opens only with the Learn lock and preserves pre-open evidence once', async () => {
  type Context = Parameters<typeof sourceHost.apply>[0]
  type CordisPlugin = Parameters<Context['plugin']>[0]
  type Gate = {
    sqliteConfig(): { path: string }
    takeFreshness(): boolean
  }
  const requireLearn = createRequire(new URL('package.json', plugin))
  const sqliteUrl = pathToFileURL(requireLearn.resolve('@deepseek-ai/dsh-storage-sqlite'))
  const requireSqlite = createRequire(sqliteUrl)
  const cordis = pathToFileURL(requireSqlite.resolve('@deepseek-ai/cordis')).href
  const storageUrl = pathToFileURL(requireSqlite.resolve('@deepseek-ai/dsh-storage')).href
  const { Context } = (await import(cordis)) as { Context: new () => Context }
  const { default: storage } = (await import(storageUrl)) as { default: CordisPlugin }
  const sqlite = (await import(sqliteUrl.href)) as CordisPlugin
  const entry = new URL('lib/index.js', plugin).href
  const host = (await import(entry)) as typeof sourceHost
  const home = realpathSync(mkdtempSync(join(tmpdir(), 'dsh SQLite профиль ')))
  const gateKey = 'dshLearnProfileStoreLock'
  const backend = 'storage.backend.sqlite'
  const [patch] = parseDocument(read('cordis.patch.yml', plugin)).toJS() as [
    { insert: [{ isolate: Record<string, true> }] },
  ]
  const root = new Context()
  root.provide(backend, 'foreign backend')
  try {
    const foreign = join(home, 'foreign.sqlite')
    writeFileSync(foreign, '')
    let foreignCalls = 0
    const foreignGate = {
      sqliteConfig() {
        foreignCalls++
        return { path: foreign }
      },
    }
    root.provide(gateKey, foreignGate)
    const verifyRejected = async (
      ctx: Context,
      path: string,
      suffix: string | undefined,
      reopened = false,
    ) => {
      const readiness = ctx.get('dshLearnStoreReadiness') as { wait(): Promise<unknown> }
      assert.equal(await readiness.wait(), 'not-open')
      assert.equal(foreignCalls, 0)
      assert.equal(ctx.get(backend), undefined)
      for (const candidate of ['', '-wal', '-shm', '-journal'])
        assert.equal(
          existsSync(path + candidate),
          candidate === suffix || (reopened && candidate === ''),
        )
      if (suffix !== undefined) assert.equal(statSync(path + suffix).ino, statSync(foreign).ino)
    }
    const holdLock = async (path: string) => {
      const lock = await tryAcquireProfileLock(path)
      assert.equal(lock.status, 'acquired')
      return lock.release
    }
    const linkAlias = (name: string, path: string, suffix: string | undefined) => {
      if (suffix === undefined) return
      if (name === 'hard alias') linkSync(foreign, path + suffix)
      else symlinkSync(foreign, path + suffix, 'file')
    }
    for (const [name, suffix, entry] of [
      ['blocked', undefined, host],
      ['holder', undefined, sourceHost],
      ['remount', undefined, host],
      ['remount alias', undefined, sourceHost],
      ['database alias', '', sourceHost],
      ['hard alias', '', sourceHost],
      ['wal alias', '-wal', sourceHost],
      ['shm alias', '-shm', sourceHost],
      ['journal alias', '-journal', sourceHost],
    ] as const) {
      const blocked = name === 'blocked'
      const dir = join(home, 'profiles', name)
      const path = join(dir, 'dsh-learn', 'courses.sqlite')
      mkdirSync(join(dir, 'dsh-learn'), { recursive: true })
      linkAlias(name, path, suffix)
      const release = blocked ? await holdLock(path) : undefined
      const ctx = Object.keys(patch.insert[0].isolate).reduce(
        (parent, key) => parent.isolate(key),
        root.isolate('profileContext'),
      )
      ctx.provide('profileContext', { home, name, dir })
      const hub = ctx.plugin(storage)
      const mountSqlite = () =>
        ctx.inject([gateKey, 'storage'], (child) => {
          const gate = child.get(gateKey) as Gate
          child.plugin(sqlite, gate.sqliteConfig())
        })
      let consumer = mountSqlite()
      const learn = ctx.plugin(entry)
      const remountSqlite = async () => {
        await consumer.dispose()
        assert.equal(ctx.get(backend), undefined)
        const lateAlias = name === 'remount alias'
        if (lateAlias) symlinkSync(foreign, `${path}-wal`, 'file')
        consumer = mountSqlite()
        if (lateAlias) await verifyRejected(ctx, path, '-wal', true)
        else
          await vi.waitFor(() => {
            assert.ok(ctx.get(backend))
          })
      }
      let gate: Gate | undefined
      try {
        await learn
        assert.ok(ctx.get('dshLearn'))
        if (blocked || suffix !== undefined) {
          await verifyRejected(ctx, path, suffix)
        } else {
          await vi.waitFor(() => {
            assert.ok(ctx.get(backend))
            assert.equal(readFileSync(path).subarray(0, 16).toString('ascii'), 'SQLite format 3\0')
          })
          gate = ctx.get(gateKey) as Gate
          if (name.startsWith('remount')) await remountSqlite()
          assert.equal(gate.takeFreshness(), name === 'holder')
          assert.equal(gate.takeFreshness(), false)
        }
        assert.equal(root.get(backend), 'foreign backend')
      } finally {
        await learn.dispose()
        await consumer.dispose()
        await hub.dispose()
        await release?.()
      }
      if (gate) assert.throws(() => gate.sqliteConfig(), /gate is closed/)
    }
    assert.equal(root.get(gateKey), foreignGate)
    assert.equal(readFileSync(foreign, 'utf8'), '')
    assert.deepEqual(readdirSync(home).sort(), ['foreign.sqlite', 'profiles'])
  } finally {
    rmSync(home, { recursive: true, force: true })
  }
})

test('the product declares its Host, public types, Web client and bundle metadata', () => {
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.deepEqual(manifest.dsh.client.inject, [
    'dsh-better-sidebar',
    '@deepseek-ai/dsh-api-gateway',
  ])
  assert.deepEqual(manifest.exports, {
    '.': { types: './lib/types/host/index.d.ts', default: './lib/index.js' },
    './client': './lib/client.js',
    './types': { types: './lib/types/host/types.d.ts', default: './lib/host-types.js' },
    './typert': { types: './lib/typert.host.d.ts', default: './lib/typert.host.js' },
    './remote': {
      types: './lib/typert.remote-client.d.ts',
      default: './lib/typert.remote-client.js',
    },
    './locale/*.json': './locale/*.json',
    './icon': './icon.svg',
  })
  assert.deepEqual(Object.keys(manifest.exports['.']), ['types', 'default'], 'root export')
  assert.deepEqual(Object.keys(manifest.exports['./types']), ['types', 'default'], './types export')
  for (const file of [
    'lib/index.js',
    'lib/client.js',
    'lib/host-types.js',
    'lib/types/host/index.d.ts',
    'lib/types/host/types.d.ts',
    'lib/types/host/types/material-contracts.d.ts',
    'lib/types/host/types/references.d.ts',
    'lib/types/shared/material-gap-reasons.d.ts',
    'lib/typert.host.js',
    'lib/typert.host.d.ts',
    'lib/typert.remote-client.js',
    'lib/typert.remote-client.d.ts',
    'lib/typert.remote-client.d.ts.map',
    'src/host/rpc.ts',
    'cordis.patch.yml',
    'locale/*.json',
    'icon.svg',
  ]) {
    assert.ok(manifest.files.includes(file), file)
  }
})

test('Plugin Manager metadata exists in English and Russian', () => {
  for (const locale of ['en', 'ru']) {
    const { meta } = JSON.parse(read(`locale/${locale}.json`, plugin)) as {
      meta: { title: string; description: string }
    }
    assert.ok(meta.title.length > 0, locale)
    assert.ok(meta.description.length > 0, locale)
  }
  assert.match(read('icon.svg', plugin), /^<svg [^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
})
