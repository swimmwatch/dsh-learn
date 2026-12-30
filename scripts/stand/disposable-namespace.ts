import { type ChildProcess, spawnSync } from 'node:child_process'
import { lstatSync } from 'node:fs'
import { Readable } from 'node:stream'

import { StandOperatorError } from './operator-error.ts'

export const namespaceExecutable = '/usr/bin/setpriv'
const bubblewrap = '/usr/bin/bwrap'
const infoFd = 3
const infoLimit = 4096
const setupTimeout = 5000

/**
 * Use the same PID and mount setup for the probe, installer and detached launcher.
 * @param command Command to become the namespace init.
 * @param args Its unmodified arguments.
 * @param cwd Its canonical working directory.
 * @param mode Attachment and info-channel policy for this invocation.
 * @returns Arguments for the fixed unprivileged namespace executable chain.
 */
export function namespaceArgs(
  command: string,
  args: string[],
  cwd: string,
  mode: 'probe' | 'attached' | 'detached',
): string[] {
  return [
    '--no-new-privs',
    '--',
    bubblewrap,
    '--unshare-pid',
    '--as-pid-1',
    '--new-session',
    '--cap-drop',
    'ALL',
    '--dev-bind',
    '/',
    '/',
    '--proc',
    '/proc',
    '--chdir',
    cwd,
    ...(mode === 'detached' ? [] : ['--die-with-parent']),
    ...(mode === 'attached' ? [] : ['--info-fd', String(infoFd)]),
    '--',
    command,
    ...args,
  ]
}

/**
 * Bubblewrap reports the child in the caller's PID namespace, not the monitor PID.
 * @param info Bounded, complete info frame.
 * @returns Caller-visible PID of the namespace init candidate.
 */
function namespaceChildPid(info: unknown): number {
  if (typeof info !== 'string' || info.length > infoLimit) throw new Error('Invalid namespace info')
  const parsed: unknown = JSON.parse(info)
  if (typeof parsed !== 'object' || parsed === null || !('child-pid' in parsed))
    throw new Error('Missing namespace child PID')
  const pid = parsed['child-pid']
  if (typeof pid !== 'number' || !Number.isSafeInteger(pid) || pid <= 1)
    throw new Error('Invalid namespace child PID')
  return pid
}

function requireTrustedExecutable(path: string): void {
  const executable = lstatSync(path)
  if (executable.uid !== 0 || !executable.isFile())
    throw new Error('Unexpected namespace executable owner')
  if ((executable.mode & 0o6022) !== 0) throw new Error('Unsafe namespace executable mode')
}

/** Prove the installed unprivileged primitive before a child can receive a stand home. */
export function requireNamespace(): void {
  try {
    const uid = process.getuid?.()
    if (uid === undefined || uid === 0) throw new Error('Unexpected namespace caller')
    requireTrustedExecutable(namespaceExecutable)
    requireTrustedExecutable(bubblewrap)
    const check = [
      "const status = require('node:fs').readFileSync('/proc/self/status', 'utf8')",
      `if (process.pid !== 1 || process.getuid() !== ${String(uid)}) process.exitCode = 1`,
      'if (!/^NoNewPrivs:\\t1$/m.test(status) || !/^CapEff:\\t0+$/m.test(status)) process.exitCode = 1',
    ].join('\n')
    const probe = spawnSync(
      namespaceExecutable,
      namespaceArgs(process.execPath, ['-e', check], process.cwd(), 'probe'),
      {
        env: {},
        encoding: 'utf8',
        stdio: ['ignore', 'ignore', 'pipe', 'pipe'],
        timeout: setupTimeout,
        maxBuffer: infoLimit,
      },
    )
    if (probe.error || probe.status !== 0) throw new Error('PID namespace probe failed')
    namespaceChildPid(probe.output[infoFd])
  } catch {
    throw new StandOperatorError(
      'the Linux disposable stand needs unprivileged Bubblewrap PID isolation',
    )
  }
}

/**
 * Accept a bounded complete info frame, leaving caller-owned launch intent on uncertainty.
 * @param child The freshly dispatched detached Bubblewrap monitor.
 * @returns The reported namespace init candidate, not the monitor.
 */
export async function detachedNamespacePid(child: ChildProcess): Promise<number> {
  const pipe = child.stdio[infoFd]
  if (!(pipe instanceof Readable)) throw new Error('Missing namespace info pipe')
  const complete = Promise.withResolvers<string>()
  const fail = () => {
    complete.reject(new Error('Unconfirmed namespace launch'))
  }
  let info = ''
  child.once('error', fail)
  pipe.setEncoding('utf8').on('data', (part: string) => {
    info += part
    if (info.length > infoLimit) fail()
  })
  pipe.once('error', fail).once('end', () => {
    complete.resolve(info)
  })
  const deadline = setTimeout(fail, setupTimeout)
  try {
    const pid = namespaceChildPid(await complete.promise)
    if (pid === child.pid) throw new Error('Namespace monitor is not its init')
    return pid
  } finally {
    clearTimeout(deadline)
    pipe.destroy()
  }
}

/**
 * NSpid, unlike a session or group number, identifies init of this caller's nested PID namespace.
 * @param status Status metadata of the already selected process.
 * @param pid Expected caller-visible PID.
 * @param uid Expected stand owner.
 * @returns Whether every UID and the nested PID 1 mapping match.
 */
export function isNamespaceInit(status: string, pid: number, uid: number | undefined): boolean {
  if (uid === undefined || pid <= 1) return false
  const ids = /^Uid:[\t ]+(\d+)[\t ]+(\d+)[\t ]+(\d+)[\t ]+(\d+)[\t ]*$/mu.exec(status)
  const pids = /^NSpid:[\t ]+(\d+)[\t ]+1[\t ]*$/mu.exec(status)
  if (!ids || pids?.[1] !== String(pid)) return false
  return ids.slice(1).every((id) => id === String(uid))
}
