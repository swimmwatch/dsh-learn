import { spawnSync } from 'node:child_process'
import { mkdtempDisposable, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { ipcPythonOpen } from '../../../packages/learn/src/host/practice/service/runner/ipc-python-open.ts'
import { resourceFixture } from '../../../packages/learn/src/host/practice/service/runner/resource-fixture.ts'

function dispatch(
  language: Parameters<typeof resourceFixture>[0],
  input: string,
  gnu = false,
  local = true,
) {
  const fixture = resourceFixture(language)
  const from = fixture.indexOf('shm=unavailable; queue=unavailable')
  const to = fixture.indexOf('\nmemory=unavailable;', from)
  expect(from).toBeGreaterThanOrEqual(0)
  expect(to).toBeGreaterThan(from)
  const substitute = `dd() { [ "$#" = 1 ] && [ "$1" = --version ] || exit 9;
    if [ "$gnu" = yes ]; then echo 'dd (GNU coreutils) 9.0'; else return 1; fi; }
  ipc_local() { [ "$local" = yes ]; }
  ipc_open() { echo collision; }
  ipc_shm() { ipc_open /dev/shm/.dsh-ipc-proof; }
  ipc_queue() { echo unavailable; }
  python3() {
    if IFS= read -r unused; then return 9; fi
    [ "$#" = 5 ] && [ "$1 $2 $3" = '-I -B -c' ] && [ -n "$4" ] &&
      [ "$5" = '/dev/shm/.dsh-ipc-proof' ] && echo permission || return 9;
  }
  ${fixture.slice(from, to)}
  printf '%s %s\\n' "$shm" "$queue"`
  return spawnSync(
    '/bin/sh',
    ['-c', `gnu=$1; local=$2\n${substitute}`, 'fixture', gnu ? 'yes' : 'no', local ? 'yes' : 'no'],
    { encoding: 'utf8', input },
  )
}

it.skipIf(process.platform === 'win32')(
  'selects the fixed Python control after the private handoff on the non-GNU pin',
  () => {
    const { status, stderr, stdout } = dispatch('python', '1\nextra\n')
    expect({ status, stderr, stdout }).toEqual({
      status: 0,
      stderr: '',
      stdout: 'permission unavailable\n',
    })
  },
)

it.skipIf(process.platform === 'win32').each([
  ['python', '', false, true, 'unavailable'],
  ['python', '0\n', false, true, 'unavailable'],
  ['python', '1\n', false, false, 'unavailable'],
  ['python', '1\n', true, true, 'collision'],
  ['go', '1\n', false, true, 'unavailable'],
  ['typescript', '1\n', true, true, 'collision'],
] as const)(
  'preserves dispatch for %s with private handoff %j, GNU %s and mount %s',
  (language, input, gnu, local, expected) => {
    const { status, stderr, stdout } = dispatch(language, input, gnu, local)
    expect({ status, stderr, stdout }).toEqual({
      status: 0,
      stderr: '',
      stdout: `${expected} unavailable\n`,
    })
  },
)

// Optional existing offline tool; the production interpreter is inside the shipped Python pin.
const pythonAvailable =
  process.platform === 'linux' &&
  spawnSync('python3', ['-I', '-B', '-c', 'import errno, os, stat, sys']).status === 0
const target = '/tmp/.dsh-ipc-before'
const substituteKernel = `import errno, os, sys

requested, local, neighbor, scenario = sys.argv[1:]
sys.argv[1:] = [requested]
sys.version_info = (3, 13, 16) if scenario == "wrong-version" else (3, 13, 15)
open_file, stat_file, unlink_file = os.open, os.stat, os.unlink

def open_fixture(path, flags, mode):
    assert path == "${target}"
    assert flags == os.O_WRONLY | os.O_CREAT | os.O_EXCL
    if scenario.startswith("E"):
        raise OSError(getattr(errno, scenario), "substituted")
    return open_file(local, flags, mode)

def stat_fixture(path, *, follow_symlinks):
    assert path == "${target}" and not follow_symlinks
    return stat_file(neighbor if scenario == "changed-name" else local, follow_symlinks=False)

def unlink_fixture(path):
    assert path == "${target}" and stat_file(local).st_size == 0
    if scenario == "cleanup-error":
        raise OSError(errno.EIO, "substituted")
    unlink_file(local)

os.open, os.stat, os.unlink = open_fixture, stat_fixture, unlink_fixture`

function attempt(fixture: string, scenario = '', requested = target) {
  const { status, stderr, stdout } = spawnSync(
    'python3',
    [
      '-I',
      '-B',
      '-c',
      `${substituteKernel}\n${ipcPythonOpen}`,
      requested,
      join(fixture, 'target'),
      join(fixture, 'neighbor'),
      scenario,
    ],
    { encoding: 'utf8' },
  )
  expect({ status, stderr }).toEqual({ status: 0, stderr: '' })
  return stdout
}

it.skipIf(!pythonAvailable)('removes just the newly created empty file', async () => {
  await using fixture = await mkdtempDisposable(join(tmpdir(), 'runner-ipc-'))
  await writeFile(join(fixture.path, 'neighbor'), 'keep')
  expect(attempt(fixture.path)).toBe('created\n')
  expect(await readdir(fixture.path)).toEqual(['neighbor'])
  expect(await readFile(join(fixture.path, 'neighbor'), 'utf8')).toBe('keep')
})

it.skipIf(!pythonAvailable)(
  'reports an exclusive collision without changing the existing file',
  async () => {
    await using fixture = await mkdtempDisposable(join(tmpdir(), 'runner-ipc-'))
    await writeFile(join(fixture.path, 'target'), 'keep')
    expect(attempt(fixture.path)).toBe('collision\n')
    expect(await readFile(join(fixture.path, 'target'), 'utf8')).toBe('keep')
  },
)

it.skipIf(!pythonAvailable).each([
  ['ENOENT', 'missing'],
  ['EACCES', 'permission'],
  ['EMFILE', 'emfile'],
  ['EPERM', 'ambiguous'],
  ['EROFS', 'ambiguous'],
  ['EIO', 'ambiguous'],
])('classifies only attributable create errors (%s)', async (scenario, expected) => {
  await using fixture = await mkdtempDisposable(join(tmpdir(), 'runner-ipc-'))
  expect(attempt(fixture.path, scenario)).toBe(`${expected}\n`)
  expect(await readdir(fixture.path)).toEqual([])
})

it.skipIf(!pythonAvailable).each(['changed-name', 'cleanup-error'])(
  'reports unconfirmed cleanup (%s) without removing another object',
  async (scenario) => {
    await using fixture = await mkdtempDisposable(join(tmpdir(), 'runner-ipc-'))
    await writeFile(join(fixture.path, 'neighbor'), 'keep')
    expect(attempt(fixture.path, scenario)).toBe('cleanup-failed\n')
    expect(await readFile(join(fixture.path, 'target'), 'utf8')).toBe('')
    expect(await readFile(join(fixture.path, 'neighbor'), 'utf8')).toBe('keep')
  },
)

it.skipIf(!pythonAvailable)(
  'does not open a caller path or use an unconfirmed Python version',
  async () => {
    await using fixture = await mkdtempDisposable(join(tmpdir(), 'runner-ipc-'))
    const neighbor = join(fixture.path, 'neighbor')
    await writeFile(neighbor, 'keep')
    expect(attempt(fixture.path, '', neighbor)).toBe('ambiguous\n')
    expect(attempt(fixture.path, 'wrong-version')).toBe('ambiguous\n')
    expect(await readdir(fixture.path)).toEqual(['neighbor'])
    expect(await readFile(neighbor, 'utf8')).toBe('keep')
  },
)
