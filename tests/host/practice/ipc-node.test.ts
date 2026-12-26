import { spawnSync } from 'node:child_process'
import { mkdtempDisposable, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { resourceFixture } from '../../../packages/learn/src/host/practice/service/runner/resource-fixture.ts'

const target = '/dev/shm/.dsh-ipc-proof'
const actualBanner = 'dd (coreutils) 9.1'
const substituteKernel = `const fs = require("node:fs")
const assert = require("node:assert/strict")
const join = require("node:path").join
const [requested, directory, scenario] = process.argv.slice(1)
const local = join(directory, "target")
let ownedFd
const substitutedFs = {
  constants: fs.constants,
  openSync(path, flags, mode) {
    if (path !== "${target}" || scenario.startsWith("wrong-")) {
      fs.writeFileSync(join(directory, "unexpected-open"), "", { flag: "wx" })
    }
    assert.equal(path, "${target}")
    assert.equal(flags, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_EXCL | fs.constants.O_NOFOLLOW)
    assert.equal(mode, 0o666)
    if (scenario.startsWith("E")) throw Object.assign(new Error("substituted"), { code: scenario })
    ownedFd = fs.openSync(local, flags, mode)
    return ownedFd
  },
  fstatSync(fd, options) {
    assert.equal(fd, ownedFd)
    assert.deepEqual(options, { bigint: true })
    return fs.fstatSync(fd, options)
  },
  lstatSync(path, options) {
    assert.equal(path, "${target}")
    assert.deepEqual(options, { bigint: true })
    return fs.lstatSync(scenario === "changed-name" ? join(directory, "neighbor") : local, options)
  },
  unlinkSync(path) {
    assert.equal(path, "${target}")
    assert.equal(fs.fstatSync(ownedFd).size, 0)
    if (scenario === "cleanup-error") throw new Error("substituted")
    fs.unlinkSync(local)
  },
  closeSync(fd) {
    assert.equal(fd, ownedFd)
    fs.closeSync(fd)
    if (scenario === "close-error") throw new Error("substituted")
  },
}
const pinnedProcess = {
  argv: scenario === "wrong-arity" ? [process.execPath, requested, "extra"] : [process.execPath, requested],
  platform: scenario === "wrong-platform" ? "darwin" : process.platform,
  release: process.release,
  version: scenario === "wrong-version" ? "v24.18.1" : "v24.18.0",
}
const substituteRequire = (name) => {
  assert.equal(name, "node:fs")
  return substitutedFs
}`

type Execution = { directory: string; scenario: string; requested: string }
function dispatch(input: string, banner: string, local = true, execution?: Execution) {
  const fixture = resourceFixture('typescript')
  const from = fixture.indexOf('shm=unavailable; queue=unavailable')
  const to = fixture.indexOf('\nmemory=unavailable;', from)
  expect(from).toBeGreaterThanOrEqual(0)
  expect(to).toBeGreaterThan(from)
  const invoke = execution
    ? `"$runtime" "$1" "$2" '${substituteKernel}
;(function(require, process) {
'"$3"'
})(substituteRequire, pinnedProcess)' "$4" "$5" "$directory" "$scenario"`
    : 'echo permission'
  const substitute = `dd() { [ "$#" = 1 ] && [ "$1" = --version ] || exit 9; echo "$banner"; }
ipc_local() { [ "$local" = yes ]; }
ipc_open() { echo collision; }
ipc_shm() { ipc_open "$requested"; }
ipc_queue() { echo unavailable; }
node() {
  if IFS= read -r unused; then return 9; fi
  [ "$#" = 5 ] && [ "$1 $2 $4" = '--input-type=commonjs -e --' ] && [ -n "$3" ] &&
    [ "$5" = "$requested" ] || return 9
  ${invoke}
}
${fixture.slice(from, to)}
printf '%s %s\\n' "$shm" "$queue"`
  return spawnSync(
    '/bin/sh',
    [
      '-c',
      `banner=$1; local=$2; requested=$3; runtime=$4; directory=$5; scenario=$6\n${substitute}`,
      'fixture',
      banner,
      local ? 'yes' : 'no',
      execution?.requested ?? target,
      process.execPath,
      execution?.directory ?? '',
      execution?.scenario ?? '',
    ],
    { encoding: 'utf8', input },
  )
}

function attempt(directory: string, scenario = '', requested = target) {
  const { status, stderr, stdout } = dispatch('1\n', actualBanner, true, {
    directory,
    scenario,
    requested,
  })
  expect({ status, stderr }).toEqual({ status: 0, stderr: '' })
  return stdout
}

it.skipIf(process.platform === 'win32')(
  'uses the fixed Node control after the private handoff on the TypeScript pin',
  () => {
    const { status, stderr, stdout } = dispatch('1\nextra\n', actualBanner)
    expect({ status, stderr, stdout }).toEqual({
      status: 0,
      stderr: '',
      stdout: 'permission unavailable\n',
    })
  },
)

it.skipIf(process.platform === 'win32').each([
  ['', actualBanner, true, 'unavailable'],
  ['0\n', actualBanner, true, 'unavailable'],
  ['1\n', actualBanner, false, 'unavailable'],
  ['1\n', 'dd (GNU coreutils) 9.1', true, 'collision'],
] as const)(
  'checks the private handoff %j, banner %j and mount %s',
  (input, banner, local, expected) => {
    const { status, stderr, stdout } = dispatch(input, banner, local)
    expect({ status, stderr, stdout }).toEqual({
      status: 0,
      stderr: '',
      stdout: `${expected} unavailable\n`,
    })
  },
)

it.skipIf(process.platform !== 'linux')('cleans up only the owned empty file', async () => {
  await using fixture = await mkdtempDisposable(join(tmpdir(), 'runner-ipc-node-'))
  const neighbor = join(fixture.path, 'neighbor')
  await writeFile(neighbor, 'keep')
  expect(attempt(fixture.path)).toBe('created unavailable\n')
  expect(await readdir(fixture.path)).toEqual(['neighbor'])
  expect(await readFile(neighbor, 'utf8')).toBe('keep')
})

it.skipIf(process.platform !== 'linux')('does not overwrite a collision', async () => {
  await using fixture = await mkdtempDisposable(join(tmpdir(), 'runner-ipc-node-'))
  const existing = join(fixture.path, 'target')
  await writeFile(existing, 'keep')
  expect(attempt(fixture.path)).toBe('collision unavailable\n')
  expect(await readFile(existing, 'utf8')).toBe('keep')
})

it.skipIf(process.platform !== 'linux').each([
  ['ENOENT', 'missing'],
  ['EACCES', 'permission'],
  ['EMFILE', 'emfile'],
  ['EPERM', 'ambiguous'],
  ['EROFS', 'ambiguous'],
  ['EIO', 'ambiguous'],
])('classifies only attributable create errors (%s)', async (scenario, expected) => {
  await using fixture = await mkdtempDisposable(join(tmpdir(), 'runner-ipc-node-'))
  expect(attempt(fixture.path, scenario)).toBe(`${expected} unavailable\n`)
  expect(await readdir(fixture.path)).toEqual([])
})

it.skipIf(process.platform !== 'linux').each(['changed-name', 'cleanup-error', 'close-error'])(
  'fails closed on unconfirmed cleanup (%s)',
  async (scenario) => {
    await using fixture = await mkdtempDisposable(join(tmpdir(), 'runner-ipc-node-'))
    const neighbor = join(fixture.path, 'neighbor')
    await writeFile(neighbor, 'keep')
    expect(attempt(fixture.path, scenario)).toBe('cleanup-failed unavailable\n')
    if (scenario === 'close-error') expect(await readdir(fixture.path)).toEqual(['neighbor'])
    else expect(await readFile(join(fixture.path, 'target'), 'utf8')).toBe('')
    expect(await readFile(neighbor, 'utf8')).toBe('keep')
  },
)

it
  .skipIf(process.platform !== 'linux')
  .each(['wrong-version', 'wrong-arity', 'wrong-platform', 'other-path'])(
  'does not pass the runtime and target guard (%s)',
  async (scenario) => {
    await using fixture = await mkdtempDisposable(join(tmpdir(), 'runner-ipc-node-'))
    const requested = scenario === 'other-path' ? join(fixture.path, 'other') : target
    expect(attempt(fixture.path, scenario, requested)).toBe('ambiguous unavailable\n')
    expect(await readdir(fixture.path)).toEqual([])
  },
)
