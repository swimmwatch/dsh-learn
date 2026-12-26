/**
 * Run dsh for a stand: `node serve.ts <stand root> -- <dsh> <args...>`. It gives dsh the stand
 * environment, writes its output to a new log with the login token blanked, keeps the login
 * URL only in run/launch-url and exits with the exit code of dsh. It imports only layout.ts,
 * so the lasting stand runs a copy of both from its own root.
 */
import { spawn } from 'node:child_process'
import { mkdirSync, openSync, writeFileSync, writeSync } from 'node:fs'
import { join } from 'node:path'

import {
  parseLaunchUrl,
  redactLaunchToken,
  SAMPLE_RUN_ENV,
  SAMPLE_RUN_FLAG,
  standEnv,
  standLayout,
} from './layout.ts'

const [root, ...launch] = process.argv.slice(2)
const sampleRun = launch[0] === SAMPLE_RUN_FLAG ? launch[1] : undefined
const [separator, command, ...args] = sampleRun === undefined ? launch : launch.slice(2)
if (root === undefined || separator !== '--' || command === undefined) {
  throw new Error('usage: node serve.ts <stand root> -- <dsh> <args...>')
}
const layout = standLayout(root)
for (const dir of [layout.run, layout.logs, layout.workspace]) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
}
const log = join(layout.logs, `stand-${new Date().toISOString().replaceAll(':', '-')}.log`)
// 'wx' refuses an existing file, including a planted symlink.
const fd = openSync(log, 'wx', 0o600)
writeFileSync(join(layout.run, 'current-log'), `${log}\n`, { mode: 0o600 })

const child = spawn(command, args, {
  cwd: layout.workspace,
  env: { ...standEnv(layout, process.env), ...(sampleRun ? { [SAMPLE_RUN_ENV]: sampleRun } : {}) },
  stdio: ['ignore', 'pipe', 'pipe'],
  // eslint-disable-next-line no-restricted-syntax -- Windows starts the dsh .cmd shim only through a shell; the arguments are fixed.
  shell: process.platform === 'win32',
})

let pending = ''
function write(text: string): void {
  pending += text
  const lines = pending.split('\n')
  pending = lines.pop() ?? ''
  for (const line of lines) {
    const url = parseLaunchUrl(line)
    if (url !== undefined)
      writeFileSync(join(layout.run, 'launch-url'), `${url.href}\n`, { mode: 0o600 })
    writeSync(fd, `${redactLaunchToken(line)}\n`)
  }
}
child.stdout.setEncoding('utf8').on('data', write)
child.stderr.setEncoding('utf8').on('data', write)
child.on('close', (code) => {
  if (pending !== '') write('\n')
  process.exitCode = code ?? 1
})
