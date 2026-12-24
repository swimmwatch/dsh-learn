// Task 03 only: pinned synthetic fixtures, no arbitrary input or Docker context.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const here = new URL('./', import.meta.url)
const archive = new URL('../experiments/exercism/', here)
const mib = 1024 ** 2
const outputBytes = 32 * 1024
const ownerLabel = 'org.dsh-learn.task03'
const evidence = new URL('run-' + randomUUID() + '/', here)
const config = new URL('empty-docker-config/', evidence)
const cli = ['--config', fileURLToPath(config), '--host', 'unix:///var/run/docker.sock']
const profiles = {
  python: ['609b6d4d19a0d586dfaeaab3bc50539783b6dd5b41ba8b7e8c7e06ce56bb69f5', 'probe.py', 'probe_test.py', 'PY', '65534:65534', 'sh', 15, 512, 64, 2048, []],
  go: ['48300a2a3e67faff11b204a21eacafc0910fdeb38e76135e287880dc0a4cd565', 'probe.go', 'probe_test.go', 'GO', '1000:1000', 'sh', 20, 1024, 64, mib, ['GOCACHE=/home/appuser/.cache/go-build', 'GODEBUG=goindex=0']],
  typescript: ['a9381217f0a91d894d0befd48bb4abcd206998d671496ff01e0d311e414c57a4', 'probe.ts', 'probe.test.ts', 'TS', '65534:65534', 'bash', 40, 1024, 384, 8192, ['NODE_OPTIONS=--max-old-space-size=4096']],
}

// Matches trial.py's three harmless cases. No execution of the historical scripts.
const goTrial = 'package main\n\nimport (\n\t"fmt"\n\t"os"\n)\n\nvar _ = os.Args\n\nfunc main() {\n\tvar n int\n\tfmt.Scan(&n)\n'
const tsTrial = "import { readFileSync } from 'node:fs'\n\nconst n: number = Number(readFileSync(0, 'utf8'))\n"
const trials = {
  python: {
    service: {}, main: 'solution.py',
    build: `python3 -c "import sys; compile(open(sys.argv[1], encoding='utf-8').read(), sys.argv[1], 'exec')" solution.py`,
    run: 'python3 -B solution.py',
    'input-and-helper': ['from helper import double\n\nprint(double(int(input())))\n', { 'helper.py': 'def double(n):\n    return 2 * n\n' }],
    'syntax-error': ["print('a'\n", {}],
    'exit-one': ["print('before')\nraise SystemExit(1)\n", {}],
  },
  go: {
    service: { 'go.mod': 'module solution\n\ngo 1.27\n' }, main: 'solution.go',
    build: 'mkdir /tmp/bin && go build -o /tmp/bin/ .', run: '/tmp/bin/solution',
    'input-and-helper': [goTrial + '\tfmt.Println(double(n))\n}\n', { 'helper.go': 'package main\n\nfunc double(n int) int { return 2 * n }\n' }],
    'syntax-error': [goTrial + '\tfmt.Println("a)\n}\n', {}],
    'exit-one': [goTrial + '\tfmt.Println("before")\n\tos.Exit(1)\n}\n', {}],
  },
  typescript: {
    service: { 'package.json': '{"type":"module"}\n', 'tsconfig.json': '{"extends":"../tsconfig.solutions.json","include":["./**/*.ts"],"exclude":[]}\n' },
    main: 'solution.ts',
    build: `cd .. && node -r ./.pnp.cjs -e 'const p = require.resolve("typescript/lib/tsc.js"); process.argv = [process.argv[0], p, "--noEmit", "-p", "solution/tsconfig.json"]; require(p)'`,
    run: 'node --experimental-transform-types --disable-warning=ExperimentalWarning solution.ts',
    'input-and-helper': [tsTrial + "import { double } from './helper.ts'\nenum Kind { A, B }\nconsole.log(double(n), Kind.B)\n", { 'helper.ts': 'export const double = (n: number): number => 2 * n\n' }],
    'syntax-error': [tsTrial + "console.log('a'\n", {}],
    'exit-one': [tsTrial + "console.log('before')\nprocess.exit(1)\n", {}],
  },
}

function tar(files) {
  const chunks = []
  for (const [name, text] of Object.entries(files)) {
    assert.match(name, /^[a-z][a-z._]*$/)
    const body = Buffer.from(text)
    assert(body.length <= 8192)
    const h = Buffer.alloc(512)
    h.write(name)
    for (const [n, off, width] of [[0o644, 100, 8], [65534, 108, 8], [65534, 116, 8], [body.length, 124, 12], [0, 136, 12]]) {
      h.write(n.toString(8).padStart(width - 1, '0'), off)
    }
    h.fill(32, 148, 156)
    h.write('0', 156)
    h.write('ustar\0' + '00', 257)
    h.write(h.reduce((sum, b) => sum + b, 0).toString(8).padStart(6, '0') + '\0 ', 148)
    chunks.push(h, body, Buffer.alloc((512 - (body.length % 512)) % 512))
  }
  return Buffer.concat([...chunks, Buffer.alloc(1024)])
}

// Bound both stored bytes and reads. An overflow or timeout ends attachment;
// the caller immediately force-removes the exact verified container in finally.
function capture(executable, args, { input = Buffer.alloc(0), ms = 8000, out = 4096, err = 4096, total = out + err } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn(executable, args, { env: {}, stdio: ['pipe', 'pipe', 'pipe'] })
    const data = [Buffer.alloc(out), Buffer.alloc(err)]
    const used = [0, 0]
    let stop = ''
    const abort = (reason) => {
      if (stop) return
      stop = reason
      p.stdout.destroy()
      p.stderr.destroy()
      p.stdin.destroy()
      p.kill('SIGKILL')
    }
    const timer = setTimeout(() => abort('deadline'), ms)
    for (const [i, stream] of [p.stdout, p.stderr].entries()) {
      // read(n) keeps attached pipe reads incremental; at most one overflow byte
      // is examined beyond the configured retained budget.
      stream.on('readable', () => {
        while (!stop) {
          const room = Math.min(data[i].length - used[i], total - used[0] - used[1])
          const b = stream.read(Math.min(stream.readableLength || 1, room + 1))
          if (!b) return
          const retained = Math.min(b.length, room)
          b.copy(data[i], used[i], 0, retained)
          used[i] += retained
          if (b.length > room) return abort(i === 0 ? 'stdout-cap' : 'stderr-cap')
        }
      })
    }
    p.stdin.on('error', () => {})
    p.on('error', (error) => { clearTimeout(timer); reject(error) })
    p.on('close', (code) => {
      clearTimeout(timer)
      resolve({ code, stop, stdout: data[0].subarray(0, used[0]), stderr: data[1].subarray(0, used[1]) })
    })
    p.stdin.end(input)
  })
}

const docker = (args, limits) => capture('/usr/bin/docker', [...cli, ...args], limits)

if (process.argv[2] === '--self-test') {
  const tiny = async (js, limits) => capture(process.execPath, ['-e', js], limits)
  const exact = await tiny("process.stdout.write('1234'); process.stderr.write('12')", { out: 4, err: 3, total: 6 })
  assert(exact.code === 0 && !exact.stop && exact.stdout.length === 4 && exact.stderr.length === 2)
  const report = await tiny("process.stdout.write('12345')", { out: 4 })
  assert(report.stop === 'stdout-cap' && report.stdout.length === 4)
  const combined = await tiny("process.stdout.write('1234', () => process.stderr.write('123'))", { out: 4, err: 4, total: 6 })
  assert(['stdout-cap', 'stderr-cap'].includes(combined.stop) && combined.stdout.length + combined.stderr.length === 6)
  console.log('Bounded capture: exact limit accepted; report and combined stream overflow rejected')
  process.exit(0)
}
assert.equal(process.argv.length, 2, 'Only --self-test is supported')

async function control(args) {
  const result = await docker(args)
  assert(!result.stop && result.code === 0, `Docker ${args.slice(0, 2).join(' ')} failed (exit ${result.code}, ${result.stop || 'no raw diagnostics retained'})`)
  return result.stdout.toString().trim()
}

// Only cgroup counters and counts of the three bounded work directories.
const metrics = `metric_dirs() { for f in "$1" /output /tmp; do printf ' %s %s' "$(du -sk "$f" | cut -f1)" "$(find "$f" | wc -l)"; done; }; metric() { printf '\\nTASK03_METRICS %s %s %s%s\\n' "$(cat /sys/fs/cgroup/memory.peak)" "$(awk '$1=="usage_usec"{print $2}' /sys/fs/cgroup/cpu.stat)" "$(cat /sys/fs/cgroup/pids.peak 2>/dev/null || echo NA)" "$(metric_dirs "$1")" >&2; }; `
const preflight = `set -eu; for x in memory.peak memory.max memory.swap.max cpu.max pids.max cpu.stat; do test -r /sys/fs/cgroup/$x; done; test "$(cat /sys/fs/cgroup/memory.max)" = "$3"; test "$(cat /sys/fs/cgroup/memory.swap.max)" = 0; test "$(cat /sys/fs/cgroup/pids.max)" = 256; read quota period < /sys/fs/cgroup/cpu.max; test "$quota" = "$period"; `
const probeSource = await readFile(new URL('probe.py', archive), 'utf8')
// Empty PATH/environment prevents using default credential helpers or host proxy settings.
await mkdir(evidence, { mode: 0o700 })
await mkdir(config, { mode: 0o700 })
console.log(`Task 03 evidence directory: ${evidence.pathname.split('/').at(-2)}`)
const machine = await control(['info', '--format', '{{.ServerVersion}} {{.OSType}}/{{.Architecture}} cgroup={{.CgroupVersion}} cores={{.NCPU}} ramBytes={{.MemTotal}}'])
assert.match(machine, /^29\.1\.3 linux\/(?:amd64|x86_64) cgroup=2 cores=\d+ ramBytes=\d+$/)
await writeFile(new URL('machine.txt', evidence), machine + '\n', { flag: 'wx' })

async function runCase(lang, mode, testCase) {
  const [digest, sourceName, testName, testKey, user, shell, seconds, ram, outputMiB, reportBytes, vars] = profiles[lang]
  const pin = `exercism/${lang}-test-runner@sha256:${digest}`
  const submission = mode === 'submission'
  const solution = !submission && lang === 'typescript' ? '/opt/test-runner/solution' : '/solution'
  const marker = `TASK03_RUN_${randomUUID()}`
  const memory = ram * mib
  const tag = `${lang}-${mode}-${testCase}`
  const name = `dsh-learn-task03-${randomUUID()}`
  const image = await control(['image', 'inspect', '--format', '{{.ID}} {{.Os}}/{{.Architecture}} {{len .Config.Volumes}} {{if .Config.Healthcheck}}yes{{else}}no{{end}}', pin])
  const imageId = /^((?:sha256:)[a-f0-9]{64}) linux\/amd64 0 no$/.exec(image)?.[1]
  assert(imageId, 'Unexpected pinned image metadata')
  const tmpfs = [`${solution}:rw,noexec,nosuid,nodev,size=16m,nr_inodes=1000,mode=1777`, '/tmp:rw,exec,nosuid,nodev,size=512m,nr_inodes=20000,mode=1777', `/output:rw,noexec,nosuid,nodev,size=${outputMiB}m,nr_inodes=20000,mode=1777`]
  const flags = ['--pull=never', '--platform=linux/amd64', '--interactive', '--network=none', '--ipc=none', '--cgroupns=private', '--init=false', '--no-healthcheck', '--restart=no', '--read-only', '--cap-drop=ALL', '--security-opt=no-new-privileges', '--ulimit=msgqueue=0:0', '--log-driver=none', '--pids-limit=256', '--cpus=1', `--memory=${memory}`, `--memory-swap=${memory}`, `--user=${user}`, '--workdir=/opt/test-runner', '--env=HOME=/tmp', ...vars.map((v) => `--env=${v}`), ...tmpfs.map((v) => `--tmpfs=${v}`), `--entrypoint=${shell}`]
  let input, wrapper, arg
  const old = new URL(`${lang}/${testCase}/`, archive)
  if (submission) {
    const test = new RegExp(`${testKey}_TEST = '''([\\s\\S]*?)'''`).exec(probeSource)?.[1]
    assert(test)
    const files = { [sourceName]: await readFile(new URL(sourceName, old), 'utf8'), [testName]: test }
    if (lang === 'go') files['go.mod'] = 'module probe\n\ngo 1.27\n'
    input = tar(files)
    arg = 'probe'
    wrapper = 'tar -x -C /solution || exit 90; status=0; ' + shell + ' /opt/test-runner/bin/run.sh "$1" /solution/ /output/ 1>&2 || status=$?; metric /solution; test -f /output/results.json; cat /output/results.json; exit "$status"'
  } else {
    const t = trials[lang]
    const [main, helpers] = t[testCase]
    const files = tar({ [t.main]: main, ...t.service, ...helpers })
    input = Buffer.concat([files, Buffer.from('4\n')])
    arg = String(files.length)
    wrapper = `cd ${solution}; head -c "$1" | tar -x || exit 90; ( ${t.build} ) </dev/null 1>&2 || { metric ${solution}; exit 91; }; printf '%s\\n' "$2" >&2; status=0; ${t.run} || status=$?; metric ${solution}; exit "$status"`
  }
  assert(input.length <= 48 * 1024)
  let id
  try {
    id = await control(['container', 'create', '--name', name, '--label', `${ownerLabel}=${name}`, ...flags, pin, '-c', preflight + metrics + wrapper, 'task03', arg, marker, String(memory)])
    assert.match(id, /^[a-f0-9]{64}$/)
    const configured = await control(['container', 'inspect', '--format', `{{.Image}} {{index .Config.Labels "${ownerLabel}"}} {{.Config.User}} {{.HostConfig.NetworkMode}} {{.HostConfig.IpcMode}} {{.HostConfig.CgroupnsMode}} {{.HostConfig.ReadonlyRootfs}} {{.HostConfig.Privileged}} {{len .HostConfig.Binds}} {{len .HostConfig.Devices}} {{len .Mounts}} {{json .HostConfig.Tmpfs}} {{.HostConfig.Memory}} {{.HostConfig.MemorySwap}} {{.HostConfig.NanoCPUs}} {{.HostConfig.PidsLimit}} {{.HostConfig.LogConfig.Type}} {{json .HostConfig.CapDrop}} {{json .HostConfig.SecurityOpt}} {{range .HostConfig.Ulimits}}{{if eq .Name "msgqueue"}}{{.Soft}}:{{.Hard}}{{end}}{{end}}`, id])
    const expectedTmpfs = Object.fromEntries([...tmpfs].sort().map((entry) => entry.split(':')))
    assert(configured === `${imageId} ${name} ${user} none none private true false 0 0 0 ${JSON.stringify(expectedTmpfs)} ${memory} ${memory} 1000000000 256 none ["ALL"] ["no-new-privileges"] 0:0`, 'Container configuration did not match the reviewed boundary')
    const start = performance.now()
    const captured = await docker(['container', 'start', '--attach', '--interactive', id], { input, ms: seconds * 1000, out: submission ? reportBytes : outputBytes, err: outputBytes, total: outputBytes + (submission ? reportBytes : 0) })
    const elapsed = (performance.now() - start) / 1000
    assert(!captured.stop, `${tag}: ${captured.stop}`)
    const state = await control(['container', 'inspect', '--format', '{{.State.Status}} {{.State.ExitCode}} {{.State.OOMKilled}}', id])
    const m = /\nTASK03_METRICS (\d+) (\d+) (\d+|NA) (\d+)\s+(\d+) (\d+)\s+(\d+) (\d+)\s+(\d+)\n$/.exec(captured.stderr.toString())
    assert(m, `${tag}: metric block missing`)
    const [, peakBytes, cpuUs, pidsPeak, ...disk] = m
    assert.equal(state, `exited ${captured.code} false`)
    const facts = { mode, testCase, pin, flags, seconds: elapsed, timeoutSeconds: seconds, outputBytesCap: outputBytes, reportBytesCap: reportBytes, stdoutBytes: captured.stdout.length, stderrBytes: captured.stderr.length, reportBytes: submission ? captured.stdout.length : null, peakBytes: +peakBytes, cpuUs: +cpuUs, pidsPeak: pidsPeak === 'NA' ? null : +pidsPeak, directoryKiBAndEntries: disk.map(Number), exit: captured.code }
    await writeFile(new URL(tag + '.json', evidence), JSON.stringify(facts, null, 2) + '\n', { flag: 'wx' })
    await writeFile(new URL(tag + '.stdout', evidence), captured.stdout, { flag: 'wx' })
    await writeFile(new URL(tag + '.stderr', evidence), captured.stderr, { flag: 'wx' })
    if (submission) {
      const shape = ({ version, status, tests }) => [version, status, tests?.map(({ name: test, status: result }) => [test, result]) ?? tests]
      assert.deepEqual(shape(JSON.parse(captured.stdout)), shape(JSON.parse(await readFile(new URL('results.json', old)))), `${tag}: archived form/order/outcomes differ`)
      if (testCase === 'correct') assert(elapsed <= seconds / 2, `${tag}: exceeds half timer`)
    } else {
      const oldTrial = JSON.parse(await readFile(new URL(`trial/${lang}-${testCase}.json`, archive)))
      const phase = m.input.includes(marker + '\n') ? (captured.code === 0 ? 'run 0' : 'run error') : 'compile'
      assert.equal(phase, oldTrial.outcome, `${tag}: archived phase differs`)
      assert.equal(captured.code, oldTrial.containerExitCode, `${tag}: archived exit differs`)
      assert.equal(captured.stdout.toString(), oldTrial.stdout, `${tag}: archived stdout differs`)
      if (testCase === 'input-and-helper') assert(elapsed <= seconds / 2, `${tag}: exceeds half timer`)
    }
    console.log(JSON.stringify({ case: tag, seconds: elapsed, peakBytes: +peakBytes, cpuUs: +cpuUs, pidsPeak, disk: disk.map(Number), stdout: facts.stdoutBytes, stderr: facts.stderrBytes, report: facts.reportBytes, exit: facts.exit }))
  } finally {
    // Verify ownership even when create returned an ID but the main inspect failed.
    const own = await docker(['container', 'inspect', '--format', `{{.ID}} {{index .Config.Labels "${ownerLabel}"}}`, name])
    const absent = !own.stop && own.code === 1 && own.stderr.toString().trim() === `Error: No such container: ${name}`
    if (!absent) {
      assert(!own.stop && own.code === 0, 'Could not verify cleanup ownership; no further cases started')
      const [found, label] = own.stdout.toString().trim().split(' ')
      assert(label === name && /^[a-f0-9]{64}$/.test(found) && (!id || found === id), 'Cleanup ownership did not match; nothing removed')
      assert.equal(await control(['container', 'rm', '--force', found]), found)
    }
  }
}

// One case at a time; stop on the first mismatch or operational error.
for (const lang of Object.keys(profiles)) {
  for (const which of ['correct', 'wrong', 'syntax-error']) await runCase(lang, 'submission', which)
  for (const which of ['input-and-helper', 'syntax-error', 'exit-one']) await runCase(lang, 'trial', which)
}
