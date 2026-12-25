import { type EventEmitter, once } from 'node:events'
import type { Readable, Writable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { setTimeout as pause } from 'node:timers/promises'

import * as docker from './docker-check-adapter.ts'
import type { DockerReportDriver } from './docker-engine.ts'
const OBSERVE_MS = 25
const SETTLE_MS = 5_000
type Attached = EventEmitter & { stdin: Writable; stdout: Readable; stderr: Readable }
type Launch = (args: string[], signal: AbortSignal) => Attached
// Docker CLI v29.1.3 RunStart opens Engine attachment and next-exit wait before start.
// Local stream completion cannot detect a truncated Engine frame silently dropped by StdCopy.
export const dockerCheckStart =
  (
    command = docker.runDockerCheckCommand,
    launch: Launch = docker.launchDocker,
  ): DockerReportDriver['startCheck'] =>
  async (target, started, io) => {
    const inspect = () => docker.observeDockerCheck(target, command)
    if ((await inspect())?.status !== 'created') throw new Error('Unconfirmed owned Docker check')
    const cli = new AbortController()
    const { signal } = cli
    const child = launch(['container', 'start', '--attach', '--interactive', target.id], signal)
    const watch = () => setTimeout(cli.abort.bind(cli), SETTLE_MS)
    let watchdog = watch()
    const process = { closed: false }
    const close = once(child, 'close').then(([code]: unknown[]) => {
      process.closed = true
      return code
    })
    const observeExit = async () => {
      let confirmed = false
      for (;;) {
        const wasClosed = process.closed
        const state = await inspect()
        signal.throwIfAborted()
        if (!state || (wasClosed && state.status !== 'exited')) break
        if (!confirmed && state.status !== 'created') {
          confirmed = true
          clearTimeout(watchdog)
          started(!process.closed && state.status === 'running' && state.ipcMode === 'none')
        }
        if (state.status === 'exited') {
          io.exited()
          watchdog = watch()
          return
        }
        await pause(OBSERVE_MS, undefined, { signal })
      }
      throw new Error('Unconfirmed Docker check lifecycle')
    }
    try {
      const [code] = await Promise.all([
        close,
        observeExit(),
        pipeline(io.deferredStdin ?? io.stdin, child.stdin, { signal }),
        docker.collectPipe(child.stdout, io.stdout.bind(io), signal),
        docker.collectPipe(child.stderr, io.stderr.bind(io), signal),
      ])
      const final = await inspect()
      if (final?.status !== 'exited' || final.exitCode !== code || code === 125)
        throw new Error('Unconfirmed final Docker check state')
      return { exitCode: code, oomKilled: final.oomKilled }
    } finally {
      clearTimeout(watchdog)
      cli.abort()
    }
  }
