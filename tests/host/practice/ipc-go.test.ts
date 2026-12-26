import { spawnSync } from 'node:child_process'
import { mkdtempDisposable, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { resourceFixture } from '../../../packages/learn/src/host/practice/service/runner/resource-fixture.ts'

function dispatch(
  scratch: string,
  input = '1\n',
  scenario = '',
  language: Parameters<typeof resourceFixture>[0] = 'go',
) {
  const fixture = resourceFixture(language)
  const from = fixture.indexOf('shm=unavailable; queue=unavailable')
  const to = fixture.indexOf('\nmemory=unavailable;', from)
  expect(from).toBeGreaterThanOrEqual(0)
  expect(to).toBeGreaterThan(from)
  // Substitute the pin and its kernel; the real fixture dispatch never touches IPC offline.
  const substitute = `export scratch=$1 scenario=$2
: > "$scratch/events"
record() { printf '%s\\n' "$1" >> "$scratch/events"; }
dd() { record dd; [ "$scenario" = gnu ] && echo 'dd (GNU coreutils) 9.0'; }
ipc_mount() { [ "$1:$2" = /tmp:tmpfs ] && [ "$scenario" != no-tmp ]; }
ipc_local() { [ "$1:$2:$3" = /dev:tmpfs:1021994 ]; }
ipc_open() { echo collision; }
ipc_shm() { ipc_open /dev/shm/.dsh-ipc-proof; }
ipc_queue() {
  printf '%s/%s/%s\\n' "$(ipc_open /tmp/.dsh-ipc-before)" "$(ipc_open /dev/mqueue/.dsh-ipc-proof)" "$(ipc_open /tmp/.dsh-ipc-after)"
}
python3() { [ "$1:$2:$3:$5" = '-I:-B:-c:/dev/shm/.dsh-ipc-proof' ] && echo permission; }
node() { [ "$1:$2:$4:$5" = '--input-type=commonjs:-e:--:/dev/shm/.dsh-ipc-proof' ] && echo missing; }
mktemp() {
  [ "$1:$2" = '-d:/tmp/.dsh-ipc-go.XXXXXX' ] || return 9
  command mktemp -d "$scratch/.dsh-ipc-go.XXXXXX"
}
stat() {
  if [ -f "$4/probe" ]; then
    case "$scenario" in
      unknown-owner) return 9 ;;
      changed-owner) echo '999:999:700'; return ;;
    esac
  fi
  command stat "$@"
}
rm() {
  case "$3" in "$scratch"/.dsh-ipc-go.*) ;; *) return 9 ;; esac
  [ "$scenario" = not-removed ] || command rm "$@"
}
go() {
  [ "\${PWD%/*}" = "$scratch" ] || return 9
  [ -d "$GOTMPDIR" ] && [ "$GOCACHE" = "$PWD/cache" ] && [ "$HOME" = "$PWD" ] &&
    [ "$GOENV:$GOTOOLCHAIN:$GOPROXY" = off:local:off ] || return 9
  if [ "$1" = version ]; then
    record version
    [ "$scenario" = unsupported ] && echo 'go version go1.27.2 linux/amd64' || echo 'go version go1.27.3 linux/amd64'
    return
  fi
  record build
  [ "$*" = 'build -o probe main.go' ] && [ -s main.go ] && [ "$scenario" != build-failed ] || return 9
  cat > probe <<'MODEL'
#!/bin/sh
printf '%s\\n' "$1" >> "$scratch/events"
case "$1" in
  /dev/shm/.dsh-ipc-proof)
    case "$scenario" in
      unknown-owner|changed-owner|not-removed) echo denied ;;
      collision) (set -C; : > "$scratch/existing") 2>/dev/null || echo collision ;;
      permission|ambiguous|cleanup-failed) echo "$scenario" ;;
      *) echo missing ;;
    esac ;;
  /dev/mqueue/.dsh-ipc-proof) echo emfile ;;
  /tmp/.dsh-ipc-before|/tmp/.dsh-ipc-after) echo created ;;
  *) echo ambiguous ;;
esac
MODEL
  chmod 700 probe
}
${fixture.slice(from, to)}
printf '%s %s\\n' "$shm" "$queue"`
  const { status, stderr, stdout } = spawnSync(
    '/bin/sh',
    ['-c', substitute, 'fixture', scratch, scenario],
    { encoding: 'utf8', input, timeout: 5000 },
  )
  expect({ status, stderr }).toEqual({ status: 0, stderr: '' })
  return stdout
}

it.skipIf(process.platform !== 'linux')(
  'builds once, invokes exactly four fixed paths and removes only its private build',
  async () => {
    await using scratch = await mkdtempDisposable(join(tmpdir(), 'dsh-ipc-go-test-'))
    const neighbor = join(scratch.path, '.dsh-ipc-go.keep')
    await writeFile(neighbor, 'existing')
    expect(dispatch(scratch.path)).toBe('missing created/emfile/created\n')
    await expect(readFile(join(scratch.path, 'events'), 'utf8')).resolves.toBe(
      'dd\nversion\nbuild\n/dev/shm/.dsh-ipc-proof\n/tmp/.dsh-ipc-before\n/dev/mqueue/.dsh-ipc-proof\n/tmp/.dsh-ipc-after\n',
    )
    await expect(readFile(neighbor, 'utf8')).resolves.toBe('existing')
    await expect(readdir(scratch.path)).resolves.toEqual(['.dsh-ipc-go.keep', 'events'])
  },
)

it.skipIf(process.platform !== 'linux').each([
  ['go', '', '', 'unavailable unavailable', ''],
  ['go', '0\n', '', 'unavailable unavailable', ''],
  ['go', '1\n', 'no-tmp', 'unavailable unavailable', 'dd\n'],
  ['go', '1\n', 'unsupported', 'unavailable unavailable', 'dd\nversion\n'],
  ['go', '1\n', 'build-failed', 'unavailable unavailable', 'dd\nversion\nbuild\n'],
  ['go', '1\n', 'gnu', 'collision collision/collision/collision', 'dd\n'],
  ['python', '1\n', '', 'permission ambiguous/ambiguous/ambiguous', 'dd\n'],
  ['typescript', '1\n', '', 'missing ambiguous/ambiguous/ambiguous', 'dd\n'],
] as const)(
  'preserves %s dispatch with input %j and mode %j',
  async (language, input, mode, state, events) => {
    await using scratch = await mkdtempDisposable(join(tmpdir(), 'dsh-ipc-go-test-'))
    expect(dispatch(scratch.path, input, mode, language)).toBe(`${state}\n`)
    await expect(readFile(join(scratch.path, 'events'), 'utf8')).resolves.toBe(events)
    await expect(readdir(scratch.path)).resolves.toEqual(['events'])
  },
)

it.skipIf(process.platform !== 'linux')('leaves a modeled collision untouched', async () => {
  await using scratch = await mkdtempDisposable(join(tmpdir(), 'dsh-ipc-go-test-'))
  const existing = join(scratch.path, 'existing')
  await writeFile(existing, 'original')
  expect(dispatch(scratch.path, '1\n', 'collision')).toBe('collision created/emfile/created\n')
  await expect(readFile(existing, 'utf8')).resolves.toBe('original')
  await expect(readdir(scratch.path)).resolves.toEqual(['events', 'existing'])
})

it.skipIf(process.platform !== 'linux').each(['permission', 'ambiguous', 'cleanup-failed'])(
  'keeps the modeled %s outcome at the fixture seam',
  async (state) => {
    await using scratch = await mkdtempDisposable(join(tmpdir(), 'dsh-ipc-go-test-'))
    expect(dispatch(scratch.path, '1\n', state)).toBe(`${state} created/emfile/created\n`)
    await expect(readdir(scratch.path)).resolves.toEqual(['events'])
  },
)

it.skipIf(process.platform !== 'linux').each(['unknown-owner', 'changed-owner', 'not-removed'])(
  'fails closed without confirmed build cleanup in mode %s',
  async (mode) => {
    await using scratch = await mkdtempDisposable(join(tmpdir(), 'dsh-ipc-go-test-'))
    expect(dispatch(scratch.path, '1\n', mode)).toBe('cleanup-failed created/emfile/created\n')
    expect(await readdir(scratch.path)).toEqual([
      expect.stringMatching(/^\.dsh-ipc-go\./u),
      'events',
    ])
  },
)
