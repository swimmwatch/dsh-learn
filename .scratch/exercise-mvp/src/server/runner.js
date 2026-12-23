import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { constants } from 'node:fs'
import { chmod, cp, lstat, mkdir, mkdtemp, open, readdir, realpath, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const workspace = join(root, '.runtime')
const profiles = {
  python: {
    image: 'exercism/python-test-runner@sha256:609b6d4d19a0d586dfaeaab3bc50539783b6dd5b41ba8b7e8c7e06ce56bb69f5',
    solution: 'two_fer.py',
  },
  go: {
    image: 'exercism/go-test-runner@sha256:48300a2a3e67faff11b204a21eacafc0910fdeb38e76135e287880dc0a4cd565',
    solution: 'two_fer.go',
  },
  typescript: {
    image: 'exercism/typescript-test-runner@sha256:a9381217f0a91d894d0befd48bb4abcd206998d671496ff01e0d311e414c57a4',
    solution: 'two-fer.ts',
  },
}

const maxOutput = 64 * 1024
const maxReport = 512 * 1024
const wallTimeout = 120_000

async function makeReadable(directory) {
  await chmod(directory, 0o755)
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) await makeReadable(path)
    else if (entry.isFile()) await chmod(path, 0o644)
  }
}

export function validateInput(data) {
  return data && typeof data === 'object' && !Array.isArray(data)
    && typeof data.language === 'string' && Object.hasOwn(profiles, data.language)
    && typeof data.code === 'string'
    && Buffer.byteLength(data.code, 'utf8') <= maxOutput
}

function execute(command, args, timeout) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] })
    let output = ''
    let timedOut = false
    const append = (chunk) => { output = (output + chunk.toString()).slice(-maxOutput) }
    child.stdout.on('data', append)
    child.stderr.on('data', append)
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL') }, timeout)
    child.on('error', (error) => { clearTimeout(timer); reject(error) })
    child.on('close', (code) => {
      clearTimeout(timer)
      resolvePromise({ code, output, timedOut })
    })
  })
}

export async function recoverPreviousJobs() {
  const containers = await execute('docker', [
    'ps', '-a', '--filter', 'label=org.dsh-learn.prototype=exercise-mvp',
    '--format', '{{.ID}} {{.Names}}',
  ], 10_000)
  if (containers.code !== 0 || containers.timedOut) throw new Error('Не удалось проверить старые контейнеры прототипа.')
  for (const line of containers.output.trim().split('\n').filter(Boolean)) {
    const [id, name] = line.split(' ')
    if (!/^[a-f0-9]{12,64}$/.test(id) || !/^dsh-learn-mvp-[0-9a-f-]{36}$/.test(name)) {
      throw new Error('Не удалось безопасно определить контейнер прототипа.')
    }
    const removed = await execute('docker', ['rm', '-f', id], 10_000)
    if (removed.code !== 0 || removed.timedOut) throw new Error('Не удалось удалить старый контейнер прототипа.')
  }
  await mkdir(workspace, { recursive: true, mode: 0o700 })
  if (await realpath(workspace) !== workspace) throw new Error('Неверный путь временного каталога прототипа.')
  for (const entry of await readdir(workspace, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^job-[a-zA-Z0-9]{6}$/.test(entry.name)) continue
    const path = join(workspace, entry.name)
    const info = await lstat(path)
    if (info.uid !== process.getuid() || await realpath(path) !== path) throw new Error('Небезопасный временный каталог.')
    await rm(path, { recursive: true })
  }
}

export function parseReport(value) {
  if (!value || !['pass', 'fail', 'error'].includes(value.status)
      || ![1, 2, 3].includes(value.version)
      || (value.tests != null && !Array.isArray(value.tests))
      || (value.status !== 'error' && value.version > 1 && !Array.isArray(value.tests))) {
    throw new Error('Некорректный отчёт test runner.')
  }
  const text = (value) => typeof value === 'string' ? value.slice(0, 8000) : ''
  const tests = (value.tests ?? []).slice(0, 100).map((test) => {
    if (!test || !['pass', 'fail', 'error'].includes(test.status) || typeof test.name !== 'string') {
      throw new Error('Некорректный результат теста.')
    }
    return { name: text(test.name), status: test.status, message: text(test.message), output: text(test.output) }
  })
  return { status: value.status, message: text(value.message), tests }
}

export async function runExercise(language, code, timeout = wallTimeout) {
  if (!validateInput({ language, code })) throw new Error('Неверный язык или слишком большой код.')
  const profile = profiles[language]
  await mkdir(workspace, { recursive: true, mode: 0o700 })
  const directory = await mkdtemp(join(workspace, 'job-'))
  const input = join(directory, 'input')
  const output = join(directory, 'output')
  const name = `dsh-learn-mvp-${randomUUID()}`
  let started = false
  try {
    await mkdir(input)
    await mkdir(output)
    const passwd = join(directory, 'passwd')
    await writeFile(passwd, `root:x:0:0:root:/root:/bin/sh\nrunner:x:${process.getuid()}:${process.getgid()}:runner:/tmp:/bin/sh\nnobody:x:65534:65534:nobody:/tmp:/bin/sh\n`, { mode: 0o644 })
    await chmod(passwd, 0o644)
    await cp(join(root, 'exercises', language, 'two-fer'), input, { recursive: true })
    await writeFile(join(input, profile.solution), code, { mode: 0o644 })
    await makeReadable(input)
    // The Python runner requires a writable input directory even though tests are supplied by us.
    await chmod(input, 0o777)
    await chmod(output, 0o777)
    const args = [
      'run', '--rm', '--pull=never', '--name', name,
      '--label', 'org.dsh-learn.prototype=exercise-mvp',
      '--network', 'none', '--read-only', '--cap-drop', 'ALL',
      '--security-opt', 'no-new-privileges', '--pids-limit', '256',
      '--cpus', '1', '--memory', '1g', '--memory-swap', '1g',
      '--ulimit', 'fsize=134217728:134217728',
      '--user', `${process.getuid()}:${process.getgid()}`, '--env', 'HOME=/tmp',
      '--tmpfs', '/tmp:rw,exec,nosuid,nodev,size=512m,mode=1777',
      '--mount', `type=bind,src=${passwd},dst=/etc/passwd,readonly`,
      '--mount', `type=bind,src=${input},dst=/solution`,
      '--mount', `type=bind,src=${output},dst=/output`,
      profile.image, 'two-fer', '/solution/', '/output/',
    ]
    started = true
    const result = await execute('docker', args, timeout)
    if (result.timedOut) throw new Error('Время проверки истекло. Проверьте решение на бесконечный цикл.')
    if (result.code !== 0) throw new Error(`Не удалось выполнить проверку. ${result.output.slice(-2000)}`)
    const path = join(output, 'results.json')
    const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
    try {
      const info = await file.stat()
      if (!info.isFile() || info.size > maxReport) throw new Error('Отчёт отсутствует или превышает допустимый размер.')
      return parseReport(JSON.parse(await file.readFile('utf8')))
    } finally {
      await file.close()
    }
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('Docker или отчёт проверки недоступен. Проверьте установку и образ.')
    if (error instanceof SyntaxError) throw new Error('Test runner вернул повреждённый отчёт.')
    throw error
  } finally {
    if (started) await execute('docker', ['rm', '-f', name], 10_000).catch(() => {})
    await rm(directory, { recursive: true, force: true })
  }
}
